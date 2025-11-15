// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {PriceOracle} from "./PriceOracle.sol";
import {CollateralManager} from "./CollateralManager.sol";

/// @title LendingPool
/// @notice Handles deposits, withdrawals, borrowing, and repayments with interest
contract LendingPool is Ownable {
    using SafeERC20 for IERC20;

    // The token being lent/borrowed (MyToken)
    IERC20 public immutable myToken;

    // Reference to collateral manager
    CollateralManager public collateralManager;

    // Reference to price oracle
    PriceOracle public priceOracle;

    // Reference to liquidation manager
    address public liquidationManager;

    // Interest rates (basis points: 500 = 5%)
    uint256 public borrowInterestRate = 500; // 5% annual
    uint256 public depositInterestRate = 300; // 3% annual
    uint256 public constant RATE_PRECISION = 10000;
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    // Maximum LTV for borrowing
    uint256 public constant MAX_LTV_PERCENT = 70;
    uint256 public constant PERCENT_PRECISION = 100;

    // User deposits (liquidity providers)
    mapping(address => uint256) public deposits;
    mapping(address => uint256) public lastDepositUpdate;

    // User borrows
    mapping(address => uint256) public borrows;
    mapping(address => uint256) public lastBorrowUpdate;

    // Total liquidity tracking
    uint256 public totalDeposits;
    uint256 public totalBorrows;

    // Events
    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event Borrowed(address indexed user, uint256 amount);
    event Repaid(address indexed user, uint256 amount);
    event InterestRatesUpdated(uint256 borrowRate, uint256 depositRate);

    constructor(
        address _myToken,
        address _collateralManager,
        address _priceOracle
    ) Ownable(msg.sender) {
        require(_myToken != address(0), "Invalid token address");
        require(_collateralManager != address(0), "Invalid collateral manager address");
        require(_priceOracle != address(0), "Invalid oracle address");

        myToken = IERC20(_myToken);
        collateralManager = CollateralManager(_collateralManager);
        priceOracle = PriceOracle(_priceOracle);
    }

    /// @notice Set the liquidation manager address
    /// @param _liquidationManager The liquidation manager contract address
    function setLiquidationManager(address _liquidationManager) external onlyOwner {
        require(_liquidationManager != address(0), "Invalid liquidation manager address");
        liquidationManager = _liquidationManager;
    }

    /// @notice Update interest rates
    /// @param _borrowRate New borrow interest rate in basis points
    /// @param _depositRate New deposit interest rate in basis points
    function setInterestRates(uint256 _borrowRate, uint256 _depositRate) external onlyOwner {
        require(_borrowRate <= 10000, "Borrow rate too high"); // Max 100%
        require(_depositRate <= 10000, "Deposit rate too high"); // Max 100%
        require(_borrowRate >= _depositRate, "Borrow rate must be >= deposit rate");

        borrowInterestRate = _borrowRate;
        depositInterestRate = _depositRate;

        emit InterestRatesUpdated(_borrowRate, _depositRate);
    }

    /// @notice Deposit MyToken to provide liquidity
    /// @param amount Amount to deposit
    function deposit(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");

        // Update interest before modifying deposit
        _updateDepositInterest(msg.sender);

        // Transfer tokens from user
        myToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update user's deposit
        deposits[msg.sender] += amount;
        totalDeposits += amount;

        emit Deposited(msg.sender, amount);
    }

    /// @notice Withdraw deposited MyToken
    /// @param amount Amount to withdraw
    function withdraw(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");

        // Update interest before modifying deposit
        _updateDepositInterest(msg.sender);

        uint256 userDeposit = deposits[msg.sender];
        require(userDeposit >= amount, "Insufficient deposit balance");

        // Check liquidity
        uint256 availableLiquidity = myToken.balanceOf(address(this));
        require(availableLiquidity >= amount, "Insufficient liquidity in pool");

        // Update user's deposit
        deposits[msg.sender] -= amount;
        totalDeposits -= amount;

        // Transfer tokens to user
        myToken.safeTransfer(msg.sender, amount);

        emit Withdrawn(msg.sender, amount);
    }

    /// @notice Borrow MyToken against collateral
    /// @param amount Amount to borrow
    function borrow(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");

        // Update interest before modifying borrow
        _updateBorrowInterest(msg.sender);

        // Check liquidity
        uint256 availableLiquidity = myToken.balanceOf(address(this));
        require(availableLiquidity >= amount, "Insufficient liquidity in pool");

        // Get current debt (principal + interest)
        uint256 currentDebt = borrows[msg.sender];
        uint256 newTotalDebt = currentDebt + amount;

        // Get collateral value
        uint256 collateralValue = collateralManager.getCollateralValue(msg.sender);
        require(collateralValue > 0, "No collateral deposited");

        // Calculate maximum borrow amount based on LTV
        uint256 maxBorrowAmount = (collateralValue * MAX_LTV_PERCENT) / PERCENT_PRECISION;
        require(newTotalDebt <= maxBorrowAmount, "Exceeds maximum LTV ratio");

        // Update user's borrow
        borrows[msg.sender] = newTotalDebt;
        totalBorrows += amount;

        // Transfer tokens to user
        myToken.safeTransfer(msg.sender, amount);

        emit Borrowed(msg.sender, amount);
    }

    /// @notice Repay borrowed MyToken
    /// @param amount Amount to repay
    function repay(uint256 amount) external {
        require(amount > 0, "Amount must be greater than zero");

        // Update interest before repayment
        _updateBorrowInterest(msg.sender);

        uint256 currentDebt = borrows[msg.sender];
        require(currentDebt > 0, "No outstanding debt");

        // Repay up to the current debt
        uint256 repayAmount = amount > currentDebt ? currentDebt : amount;

        // Transfer tokens from user
        myToken.safeTransferFrom(msg.sender, address(this), repayAmount);

        // Update user's borrow
        borrows[msg.sender] -= repayAmount;
        totalBorrows -= repayAmount;

        emit Repaid(msg.sender, repayAmount);
    }

    /// @notice Get current debt including accrued interest
    /// @param user User address
    /// @return Current debt amount
    function getCurrentDebt(address user) external view returns (uint256) {
        return _calculateDebtWithInterest(user);
    }

    /// @notice Get current deposit including accrued interest
    /// @param user User address
    /// @return Current deposit amount
    function getCurrentDeposit(address user) external view returns (uint256) {
        return _calculateDepositWithInterest(user);
    }

    /// @notice Calculate accrued interest on borrows
    /// @param user User address
    /// @return Interest amount
    function calculateBorrowInterest(address user) public view returns (uint256) {
        uint256 principal = borrows[user];
        if (principal == 0) return 0;

        uint256 timeElapsed = block.timestamp - lastBorrowUpdate[user];
        if (timeElapsed == 0) return 0;

        // Simple interest: principal * rate * time / (SECONDS_PER_YEAR * RATE_PRECISION)
        uint256 interest = (principal * borrowInterestRate * timeElapsed) / 
            (SECONDS_PER_YEAR * RATE_PRECISION);

        return interest;
    }

    /// @notice Calculate accrued interest on deposits
    /// @param user User address
    /// @return Interest amount
    function calculateDepositInterest(address user) public view returns (uint256) {
        uint256 principal = deposits[user];
        if (principal == 0) return 0;

        uint256 timeElapsed = block.timestamp - lastDepositUpdate[user];
        if (timeElapsed == 0) return 0;

        // Simple interest: principal * rate * time / (SECONDS_PER_YEAR * RATE_PRECISION)
        uint256 interest = (principal * depositInterestRate * timeElapsed) / 
            (SECONDS_PER_YEAR * RATE_PRECISION);

        return interest;
    }

    /// @notice Reduce borrower's debt (called by liquidation manager)
    /// @param borrower The borrower address
    /// @param amount The amount to reduce
    function reduceBorrowerDebt(address borrower, uint256 amount) external {
        require(
            msg.sender == liquidationManager || 
            msg.sender == owner(),
            "Unauthorized"
        );

        _updateBorrowInterest(borrower);
        
        uint256 currentDebt = borrows[borrower];
        require(currentDebt >= amount, "Amount exceeds debt");

        borrows[borrower] -= amount;
        totalBorrows -= amount;
    }

    /// @notice Update borrow interest for a user
    /// @param user User address
    function _updateBorrowInterest(address user) internal {
        if (borrows[user] == 0) {
            lastBorrowUpdate[user] = block.timestamp;
            return;
        }

        uint256 interest = calculateBorrowInterest(user);
        if (interest > 0) {
            borrows[user] += interest;
            totalBorrows += interest;
        }

        lastBorrowUpdate[user] = block.timestamp;
    }

    /// @notice Update deposit interest for a user
    /// @param user User address
    function _updateDepositInterest(address user) internal {
        if (deposits[user] == 0) {
            lastDepositUpdate[user] = block.timestamp;
            return;
        }

        uint256 interest = calculateDepositInterest(user);
        if (interest > 0) {
            deposits[user] += interest;
            totalDeposits += interest;
        }

        lastDepositUpdate[user] = block.timestamp;
    }

    /// @notice Calculate debt with accrued interest
    /// @param user User address
    /// @return Total debt
    function _calculateDebtWithInterest(address user) internal view returns (uint256) {
        uint256 principal = borrows[user];
        if (principal == 0) return 0;

        uint256 interest = calculateBorrowInterest(user);
        return principal + interest;
    }

    /// @notice Calculate deposit with accrued interest
    /// @param user User address
    /// @return Total deposit
    function _calculateDepositWithInterest(address user) internal view returns (uint256) {
        uint256 principal = deposits[user];
        if (principal == 0) return 0;

        uint256 interest = calculateDepositInterest(user);
        return principal + interest;
    }

    /// @notice Get pool utilization rate
    /// @return Utilization rate in basis points
    function getUtilizationRate() external view returns (uint256) {
        if (totalDeposits == 0) return 0;
        return (totalBorrows * RATE_PRECISION) / totalDeposits;
    }

    /// @notice Get available liquidity
    /// @return Available liquidity amount
    function getAvailableLiquidity() external view returns (uint256) {
        return myToken.balanceOf(address(this));
    }
}

