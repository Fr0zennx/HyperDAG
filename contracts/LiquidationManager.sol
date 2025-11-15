// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {PriceOracle} from "./PriceOracle.sol";
import {CollateralManager} from "./CollateralManager.sol";
import {LendingPool} from "./LendingPool.sol";

/// @title LiquidationManager
/// @notice Handles liquidation of undercollateralized positions
contract LiquidationManager is Ownable {
    using SafeERC20 for IERC20;

    // Liquidation threshold: 80% LTV
    uint256 public constant LIQUIDATION_THRESHOLD = 80;
    
    // Liquidation bonus: 10%
    uint256 public constant LIQUIDATION_BONUS = 10;
    
    uint256 public constant PERCENT_PRECISION = 100;

    // Contract references
    LendingPool public lendingPool;
    CollateralManager public collateralManager;
    PriceOracle public priceOracle;
    IERC20 public myToken;

    // Supported collateral tokens that can be liquidated
    address[] public liquidatableTokens;
    mapping(address => bool) public isLiquidatableToken;

    // Events
    event Liquidated(
        address indexed liquidator,
        address indexed borrower,
        uint256 repayAmount,
        address collateralToken,
        uint256 collateralSeized
    );
    event LiquidatableTokenAdded(address indexed token);
    event LiquidatableTokenRemoved(address indexed token);

    constructor(
        address _lendingPool,
        address _collateralManager,
        address _priceOracle,
        address _myToken
    ) Ownable(msg.sender) {
        require(_lendingPool != address(0), "Invalid lending pool address");
        require(_collateralManager != address(0), "Invalid collateral manager address");
        require(_priceOracle != address(0), "Invalid oracle address");
        require(_myToken != address(0), "Invalid token address");

        lendingPool = LendingPool(_lendingPool);
        collateralManager = CollateralManager(_collateralManager);
        priceOracle = PriceOracle(_priceOracle);
        myToken = IERC20(_myToken);
    }

    /// @notice Add a token to the liquidatable tokens list
    /// @param token Token address to add
    function addLiquidatableToken(address token) external onlyOwner {
        require(token != address(0), "Invalid token address");
        require(!isLiquidatableToken[token], "Token already added");
        
        liquidatableTokens.push(token);
        isLiquidatableToken[token] = true;
        
        emit LiquidatableTokenAdded(token);
    }

    /// @notice Remove a token from the liquidatable tokens list
    /// @param token Token address to remove
    function removeLiquidatableToken(address token) external onlyOwner {
        require(isLiquidatableToken[token], "Token not in list");
        
        isLiquidatableToken[token] = false;
        
        // Remove from array (expensive operation, but admin only)
        for (uint256 i = 0; i < liquidatableTokens.length; i++) {
            if (liquidatableTokens[i] == token) {
                liquidatableTokens[i] = liquidatableTokens[liquidatableTokens.length - 1];
                liquidatableTokens.pop();
                break;
            }
        }
        
        emit LiquidatableTokenRemoved(token);
    }

    /// @notice Liquidate an undercollateralized position
    /// @param borrower The borrower to liquidate
    /// @param repayAmount The amount of debt to repay
    /// @param collateralToken The collateral token to seize
    function liquidate(
        address borrower,
        uint256 repayAmount,
        address collateralToken
    ) external {
        require(borrower != address(0), "Invalid borrower address");
        require(repayAmount > 0, "Repay amount must be greater than zero");
        require(isLiquidatableToken[collateralToken], "Collateral token not supported");

        // Check if position is liquidatable
        require(isLiquidatable(borrower), "Position is not liquidatable");

        // Get current debt
        uint256 currentDebt = lendingPool.getCurrentDebt(borrower);
        require(currentDebt > 0, "Borrower has no debt");

        // Limit repayment to actual debt
        uint256 actualRepayAmount = repayAmount > currentDebt ? currentDebt : repayAmount;

        // Get borrower's collateral balance for the specified token
        uint256 borrowerCollateral = collateralManager.getUserCollateral(borrower, collateralToken);
        require(borrowerCollateral > 0, "Borrower has no collateral in this token");

        // Calculate collateral to seize (including bonus)
        uint256 collateralToSeize = _calculateCollateralToSeize(
            actualRepayAmount,
            collateralToken
        );

        // Ensure borrower has enough collateral
        require(borrowerCollateral >= collateralToSeize, "Insufficient collateral to seize");

        // Transfer repayment from liquidator to lending pool
        myToken.safeTransferFrom(msg.sender, address(lendingPool), actualRepayAmount);

        // Reduce borrower's debt
        lendingPool.reduceBorrowerDebt(borrower, actualRepayAmount);

        // Seize collateral from borrower and send to liquidator
        collateralManager.seizeCollateral(
            borrower,
            collateralToken,
            collateralToSeize,
            msg.sender
        );

        emit Liquidated(
            msg.sender,
            borrower,
            actualRepayAmount,
            collateralToken,
            collateralToSeize
        );
    }

    /// @notice Check if a borrower's position is liquidatable
    /// @param borrower The borrower address
    /// @return True if liquidatable, false otherwise
    function isLiquidatable(address borrower) public view returns (bool) {
        // Get current debt
        uint256 debt = lendingPool.getCurrentDebt(borrower);
        if (debt == 0) return false;

        // Get collateral value
        uint256 collateralValue = collateralManager.getCollateralValue(borrower);
        if (collateralValue == 0) return true; // No collateral but has debt = liquidatable

        // Calculate LTV: (debt / collateralValue) * 100
        uint256 ltv = (debt * PERCENT_PRECISION) / collateralValue;

        // Liquidatable if LTV exceeds threshold
        return ltv > LIQUIDATION_THRESHOLD;
    }

    /// @notice Get the current LTV ratio for a borrower
    /// @param borrower The borrower address
    /// @return LTV ratio (0-100+)
    function getCurrentLTV(address borrower) external view returns (uint256) {
        uint256 debt = lendingPool.getCurrentDebt(borrower);
        if (debt == 0) return 0;

        uint256 collateralValue = collateralManager.getCollateralValue(borrower);
        if (collateralValue == 0) return type(uint256).max; // Infinite LTV

        return (debt * PERCENT_PRECISION) / collateralValue;
    }

    /// @notice Calculate how much collateral to seize for a repayment amount
    /// @param repayAmount The amount being repaid
    /// @param collateralToken The collateral token to seize
    /// @return The amount of collateral to seize (including bonus)
    function calculateCollateralToSeize(
        uint256 repayAmount,
        address collateralToken
    ) external view returns (uint256) {
        return _calculateCollateralToSeize(repayAmount, collateralToken);
    }

    /// @notice Internal function to calculate collateral to seize
    /// @param repayAmount The amount being repaid
    /// @param collateralToken The collateral token
    /// @return Amount of collateral to seize
    function _calculateCollateralToSeize(
        uint256 repayAmount,
        address collateralToken
    ) internal view returns (uint256) {
        // Get token prices
        uint256 myTokenPrice = priceOracle.getPrice(address(myToken));
        uint256 collateralPrice = priceOracle.getPrice(collateralToken);

        // Calculate repay value in USD (18 decimals)
        uint256 myTokenDecimals = IERC20Metadata(address(myToken)).decimals();
        uint256 repayValueUSD = (repayAmount * myTokenPrice) / (10 ** myTokenDecimals);

        // Add liquidation bonus: repayValueUSD * (100 + bonus) / 100
        uint256 valueWithBonus = (repayValueUSD * (PERCENT_PRECISION + LIQUIDATION_BONUS)) / 
            PERCENT_PRECISION;

        // Convert USD value to collateral token amount
        uint256 collateralDecimals = IERC20Metadata(collateralToken).decimals();
        uint256 collateralAmount = (valueWithBonus * (10 ** collateralDecimals)) / collateralPrice;

        return collateralAmount;
    }

    /// @notice Get list of all liquidatable tokens
    /// @return Array of token addresses
    function getLiquidatableTokens() external view returns (address[] memory) {
        return liquidatableTokens;
    }

    /// @notice Check if a borrower has debt
    /// @param borrower The borrower address
    /// @return True if has debt, false otherwise
    function hasBorrowerDebt(address borrower) external view returns (bool) {
        return lendingPool.getCurrentDebt(borrower) > 0;
    }

    /// @notice Get liquidation health for a borrower (100 = healthy, >80 = liquidatable)
    /// @param borrower The borrower address
    /// @return Health factor (percentage)
    function getHealthFactor(address borrower) external view returns (uint256) {
        uint256 debt = lendingPool.getCurrentDebt(borrower);
        if (debt == 0) return 100; // No debt = healthy

        uint256 collateralValue = collateralManager.getCollateralValue(borrower);
        if (collateralValue == 0) return 0; // No collateral = unhealthy

        // Health factor = (collateralValue / debt) * liquidationThreshold
        // Returns percentage where 100 = at threshold, <100 = liquidatable
        uint256 ratio = (collateralValue * PERCENT_PRECISION) / debt;
        return (ratio * PERCENT_PRECISION) / LIQUIDATION_THRESHOLD;
    }
}

// Interface for ERC20 metadata
interface IERC20Metadata {
    function decimals() external view returns (uint8);
}

