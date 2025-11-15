// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {PriceOracle} from "./PriceOracle.sol";

/// @title CollateralManager
/// @notice Manages user collateral deposits and withdrawals
/// @dev Supports multiple ERC20 tokens as collateral
contract CollateralManager is Ownable {
    using SafeERC20 for IERC20;

    // Maximum Loan-to-Value ratio: 70%
    uint256 public constant MAX_LTV_PERCENT = 70;
    uint256 public constant PERCENT_PRECISION = 100;

    // Price oracle for token valuations
    PriceOracle public priceOracle;

    // Lending pool address (authorized to check collateral)
    address public lendingPool;

    // Liquidation manager address (authorized to seize collateral)
    address public liquidationManager;

    // Supported collateral tokens
    mapping(address => bool) public supportedTokens;

    // User collateral balances: user => token => amount
    mapping(address => mapping(address => uint256)) public collateralBalances;

    // Track which tokens each user has deposited
    mapping(address => address[]) private userTokens;
    mapping(address => mapping(address => bool)) private userHasToken;

    // Events
    event CollateralDeposited(address indexed user, address indexed token, uint256 amount);
    event CollateralWithdrawn(address indexed user, address indexed token, uint256 amount);
    event TokenSupported(address indexed token);
    event TokenUnsupported(address indexed token);
    event LendingPoolSet(address indexed lendingPool);
    event LiquidationManagerSet(address indexed liquidationManager);

    constructor(address _priceOracle) Ownable(msg.sender) {
        require(_priceOracle != address(0), "Invalid oracle address");
        priceOracle = PriceOracle(_priceOracle);
    }

    /// @notice Set the lending pool address
    /// @param _lendingPool The lending pool contract address
    function setLendingPool(address _lendingPool) external onlyOwner {
        require(_lendingPool != address(0), "Invalid lending pool address");
        lendingPool = _lendingPool;
        emit LendingPoolSet(_lendingPool);
    }

    /// @notice Set the liquidation manager address
    /// @param _liquidationManager The liquidation manager contract address
    function setLiquidationManager(address _liquidationManager) external onlyOwner {
        require(_liquidationManager != address(0), "Invalid liquidation manager address");
        liquidationManager = _liquidationManager;
        emit LiquidationManagerSet(_liquidationManager);
    }

    /// @notice Add a token to the supported collateral list
    /// @param token The token address to support
    function addSupportedToken(address token) external onlyOwner {
        require(token != address(0), "Invalid token address");
        require(!supportedTokens[token], "Token already supported");
        require(priceOracle.hasPrice(token), "Token price not set in oracle");
        
        supportedTokens[token] = true;
        emit TokenSupported(token);
    }

    /// @notice Remove a token from the supported collateral list
    /// @param token The token address to remove
    function removeSupportedToken(address token) external onlyOwner {
        require(supportedTokens[token], "Token not supported");
        supportedTokens[token] = false;
        emit TokenUnsupported(token);
    }

    /// @notice Deposit collateral
    /// @param token The token address to deposit
    /// @param amount The amount to deposit
    function depositCollateral(address token, uint256 amount) external {
        require(supportedTokens[token], "Token not supported as collateral");
        require(amount > 0, "Amount must be greater than zero");

        // Transfer tokens from user to this contract
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        // Update user's collateral balance
        collateralBalances[msg.sender][token] += amount;

        // Track token for this user if first deposit
        if (!userHasToken[msg.sender][token]) {
            userTokens[msg.sender].push(token);
            userHasToken[msg.sender][token] = true;
        }

        emit CollateralDeposited(msg.sender, token, amount);
    }

    /// @notice Withdraw collateral
    /// @param token The token address to withdraw
    /// @param amount The amount to withdraw
    function withdrawCollateral(address token, uint256 amount) external {
        require(supportedTokens[token], "Token not supported");
        require(amount > 0, "Amount must be greater than zero");
        require(collateralBalances[msg.sender][token] >= amount, "Insufficient collateral balance");

        // Check if withdrawal would violate LTV ratio
        if (lendingPool != address(0)) {
            uint256 currentDebt = ILendingPool(lendingPool).getCurrentDebt(msg.sender);
            if (currentDebt > 0) {
                // Calculate collateral value after withdrawal
                uint256 collateralValueAfter = _calculateCollateralValueAfterWithdrawal(
                    msg.sender,
                    token,
                    amount
                );

                // Ensure LTV ratio is maintained
                uint256 maxBorrowAmount = (collateralValueAfter * MAX_LTV_PERCENT) / PERCENT_PRECISION;
                require(currentDebt <= maxBorrowAmount, "Withdrawal would violate LTV ratio");
            }
        }

        // Update user's collateral balance
        collateralBalances[msg.sender][token] -= amount;

        // Transfer tokens back to user
        IERC20(token).safeTransfer(msg.sender, amount);

        emit CollateralWithdrawn(msg.sender, token, amount);
    }

    /// @notice Get the total collateral value for a user in USD
    /// @param user The user address
    /// @return The total collateral value in USD (18 decimals)
    function getCollateralValue(address user) external view returns (uint256) {
        return _calculateCollateralValue(user);
    }

    /// @notice Get user's collateral balance for a specific token
    /// @param user The user address
    /// @param token The token address
    /// @return The collateral balance
    function getUserCollateral(address user, address token) external view returns (uint256) {
        return collateralBalances[user][token];
    }

    /// @notice Seize collateral during liquidation (only callable by LiquidationManager)
    /// @param user The user whose collateral to seize
    /// @param token The token to seize
    /// @param amount The amount to seize
    /// @param recipient The address to send the seized collateral to
    function seizeCollateral(
        address user,
        address token,
        uint256 amount,
        address recipient
    ) external {
        require(msg.sender == liquidationManager, "Only liquidation manager can seize collateral");
        require(collateralBalances[user][token] >= amount, "Insufficient collateral to seize");

        collateralBalances[user][token] -= amount;
        IERC20(token).safeTransfer(recipient, amount);
    }

    /// @notice Calculate total collateral value for a user
    /// @param user The user address
    /// @return Total value in USD (18 decimals)
    function _calculateCollateralValue(address user) internal view returns (uint256) {
        uint256 totalValue = 0;
        address[] memory tokens = userTokens[user];

        for (uint256 i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            uint256 balance = collateralBalances[user][token];
            
            if (balance > 0 && supportedTokens[token]) {
                uint256 price = priceOracle.getPrice(token);
                uint256 decimals = IERC20Metadata(token).decimals();
                totalValue += (balance * price) / (10 ** decimals);
            }
        }

        return totalValue;
    }

    /// @notice Calculate collateral value after a hypothetical withdrawal
    /// @param user The user address
    /// @param tokenToWithdraw The token being withdrawn
    /// @param withdrawAmount The amount to withdraw
    /// @return The remaining collateral value in USD (18 decimals)
    function _calculateCollateralValueAfterWithdrawal(
        address user,
        address tokenToWithdraw,
        uint256 withdrawAmount
    ) internal view returns (uint256) {
        uint256 totalValue = 0;
        address[] memory tokens = userTokens[user];

        for (uint256 i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            uint256 balance = collateralBalances[user][token];
            
            // Subtract withdrawal amount if this is the token being withdrawn
            if (token == tokenToWithdraw) {
                balance -= withdrawAmount;
            }
            
            if (balance > 0 && supportedTokens[token]) {
                uint256 price = priceOracle.getPrice(token);
                uint256 decimals = IERC20Metadata(token).decimals();
                totalValue += (balance * price) / (10 ** decimals);
            }
        }

        return totalValue;
    }

    /// @notice Calculate collateral value for a specific user across all their deposits
    /// @param user The user address
    /// @param tokens Array of token addresses to check
    /// @return Total collateral value in USD (18 decimals)
    function calculateCollateralValueForTokens(
        address user,
        address[] calldata tokens
    ) external view returns (uint256) {
        uint256 totalValue = 0;

        for (uint256 i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            uint256 balance = collateralBalances[user][token];
            
            if (balance > 0 && supportedTokens[token]) {
                uint256 price = priceOracle.getPrice(token);
                uint256 decimals = IERC20Metadata(token).decimals();
                totalValue += (balance * price) / (10 ** decimals);
            }
        }

        return totalValue;
    }

    /// @notice Get all tokens deposited by a user
    /// @param user The user address
    /// @return Array of token addresses
    function getUserTokens(address user) external view returns (address[] memory) {
        return userTokens[user];
    }
}

// Interface for ERC20 metadata
interface IERC20Metadata {
    function decimals() external view returns (uint8);
}

// Interface for LendingPool
interface ILendingPool {
    function getCurrentDebt(address user) external view returns (uint256);
}

