# Protocol Architecture

## Overview

This document provides a detailed technical overview of the Lending-Borrowing Protocol architecture, contract interactions, and key mechanisms.

## Contract Hierarchy

```
┌─────────────────────────────────────────────────────────┐
│                     User Interface                       │
│              (Web3 dApp or Direct Calls)                │
└─────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│CollateralMgr│    │ LendingPool │    │Liquidation  │
│             │◄───┤             │◄───┤Manager      │
└──────┬──────┘    └──────┬──────┘    └──────┬──────┘
       │                   │                   │
       └───────────────────┴───────────────────┘
                           │
                           ▼
                   ┌─────────────┐
                   │ PriceOracle │
                   └─────────────┘
```

## Contract Details

### 1. PriceOracle.sol

**Purpose**: Centralized price feed for asset valuation

**Key Functions**:
- `setPrice(address token, uint256 price)`: Owner sets token price
- `getPrice(address token)`: Returns token price in USD (18 decimals)

**Storage**:
```solidity
mapping(address => uint256) private prices;
```

**Notes**:
- Prices are in USD with 18 decimal precision (1e18 = $1)
- Only owner can update prices
- Price must be > 0 for each token

---

### 2. CollateralManager.sol

**Purpose**: Manages user collateral deposits and enforces LTV ratios

**Key Functions**:
- `depositCollateral(address token, uint256 amount)`: Deposit collateral
- `withdrawCollateral(address token, uint256 amount)`: Withdraw collateral (checks LTV)
- `getCollateralValue(address user)`: Calculate total collateral value in USD
- `seizeCollateral(...)`: Allow liquidation manager to seize collateral

**Storage**:
```solidity
mapping(address => bool) public supportedTokens;
mapping(address => mapping(address => uint256)) public collateralBalances; // user => token => amount
mapping(address => address[]) private userTokens; // track tokens per user
```

**Access Control**:
- Owner: Add/remove supported tokens, set pool/liquidation manager addresses
- LiquidationManager: Can seize collateral
- Anyone: Deposit/withdraw their own collateral

**LTV Enforcement**:
- Maximum LTV: 70%
- When withdrawing, ensures remaining collateral maintains LTV ratio
- Formula: `debt ≤ (collateralValue * 70 / 100)`

---

### 3. LendingPool.sol

**Purpose**: Core lending and borrowing functionality with interest accrual

**Key Functions**:
- `deposit(uint256 amount)`: Provide liquidity
- `withdraw(uint256 amount)`: Remove liquidity
- `borrow(uint256 amount)`: Borrow against collateral
- `repay(uint256 amount)`: Repay borrowed amount
- `getCurrentDebt(address user)`: Get debt with accrued interest

**Storage**:
```solidity
mapping(address => uint256) public deposits;
mapping(address => uint256) public borrows;
mapping(address => uint256) public lastDepositUpdate;
mapping(address => uint256) public lastBorrowUpdate;
uint256 public totalDeposits;
uint256 public totalBorrows;
```

**Interest Calculation**:
- Simple interest formula: `Interest = Principal × Rate × Time / (365 days × 10000)`
- Borrow rate: 5% APY (500 basis points)
- Deposit rate: 3% APY (300 basis points)
- Updated on every user interaction

**Borrowing Flow**:
1. User calls `borrow(amount)`
2. Update accrued interest
3. Check liquidity availability
4. Get collateral value from CollateralManager
5. Verify new total debt ≤ 70% of collateral value
6. Transfer tokens to user
7. Update borrow balance and timestamp

---

### 4. LiquidationManager.sol

**Purpose**: Monitor and execute liquidations of unhealthy positions

**Key Functions**:
- `liquidate(address borrower, uint256 repayAmount, address collateralToken)`: Execute liquidation
- `isLiquidatable(address borrower)`: Check if position can be liquidated
- `getCurrentLTV(address borrower)`: Get current LTV percentage
- `getHealthFactor(address borrower)`: Get position health (100 = at threshold)

**Constants**:
```solidity
uint256 public constant LIQUIDATION_THRESHOLD = 80; // 80% LTV
uint256 public constant LIQUIDATION_BONUS = 10; // 10% bonus
```

**Liquidation Flow**:
1. Check if borrower's LTV > 80%
2. Liquidator repays part/all of debt
3. Calculate collateral to seize: `(repayAmount × 110%) converted to collateral token`
4. Transfer collateral from borrower to liquidator (via CollateralManager)
5. Reduce borrower's debt in LendingPool

**Health Factor**:
- Health = 100: Position at liquidation threshold
- Health > 100: Safe position
- Health < 100: Liquidatable position

---

### 5. MyToken.sol

**Purpose**: Main protocol token (lending/borrowing asset)

**Features**:
- Standard ERC20 with 18 decimals
- ERC20Permit for gasless approvals
- Mintable (for testing/demo)

---

## Key Mechanisms

### Interest Accrual

Interest accrues continuously based on time elapsed:

```solidity
function calculateInterest(uint256 principal, uint256 rate, uint256 timeElapsed) internal pure returns (uint256) {
    return (principal * rate * timeElapsed) / (SECONDS_PER_YEAR * RATE_PRECISION);
}
```

**Example**:
- Principal: 1000 MTK
- Rate: 500 (5%)
- Time: 365 days
- Interest: 1000 × 500 × 31536000 / (31536000 × 10000) = 50 MTK

### LTV Calculation

```solidity
LTV = (Total Debt / Collateral Value) × 100
```

**Example**:
- Collateral: 2 WETH @ $2000 = $4000
- Debt: 2800 MTK @ $1 = $2800
- LTV: (2800 / 4000) × 100 = 70%

### Liquidation Bonus Calculation

```solidity
// Repay $500 worth of debt
repayValueUSD = 500e18
valueWithBonus = repayValueUSD × 110 / 100 = 550e18
collateralAmount = valueWithBonus / collateralPrice
```

**Example**:
- Repay: $500
- With 10% bonus: $550
- WETH price: $2000
- Collateral seized: $550 / $2000 = 0.275 WETH

---

## State Transitions

### Deposit Flow
```
User Wallet → approve(LendingPool, amount) → MyToken
User → deposit(amount) → LendingPool
LendingPool → transferFrom(user, LendingPool, amount) → MyToken
LendingPool: deposits[user] += amount
LendingPool: lastDepositUpdate[user] = block.timestamp
```

### Borrow Flow
```
User Wallet → approve(CollateralManager, amount) → WETH
User → depositCollateral(WETH, amount) → CollateralManager
CollateralManager: collateralBalances[user][WETH] += amount

User → borrow(amount) → LendingPool
LendingPool → getCollateralValue(user) → CollateralManager
LendingPool: verify LTV ≤ 70%
LendingPool → transfer(user, amount) → MyToken
LendingPool: borrows[user] += amount
```

### Liquidation Flow
```
Liquidator → approve(LiquidationManager, repayAmount) → MyToken
Liquidator → liquidate(borrower, repayAmount, WETH) → LiquidationManager
LiquidationManager → getCurrentDebt(borrower) → LendingPool
LiquidationManager: verify LTV > 80%
LiquidationManager → transferFrom(liquidator, LendingPool, repayAmount) → MyToken
LiquidationManager → reduceBorrowerDebt(borrower, repayAmount) → LendingPool
LiquidationManager → seizeCollateral(borrower, WETH, seizeAmount, liquidator) → CollateralManager
CollateralManager → transfer(liquidator, seizeAmount) → WETH
```

---

## Security Considerations

### Reentrancy Protection
- State updates before external calls
- Use of `SafeERC20` for token transfers

### Access Control
- Owner-only functions: Price updates, adding tokens
- Role-based: Only LiquidationManager can seize collateral

### Validation
- Non-zero amounts
- Address validity checks
- Sufficient balance checks
- LTV ratio enforcement

### Price Oracle Risks
- Single point of failure (centralized oracle)
- Recommendation: Integrate Chainlink or similar for production

---

## Gas Optimization

### Efficient Storage
- Packed structs (not used currently, but could be)
- Minimal storage writes
- View functions for calculations

### Batch Operations
- Interest updated only on user interaction
- Not every block (saves gas)

---

## Upgrade Path

Current contracts are not upgradeable. For production:

1. Implement proxy pattern (UUPS or Transparent)
2. Add pause functionality for emergencies
3. Time-locked admin operations
4. Multi-sig ownership

---

## Testing Strategy

### Unit Tests
- Individual function correctness
- Edge cases (zero amounts, overflow, etc.)
- Access control

### Integration Tests
- Multi-contract interactions
- Full user flows (deposit → borrow → repay)
- Liquidation scenarios

### Stress Tests
- High utilization scenarios
- Multiple concurrent users
- Large price movements

---

## Monitoring Recommendations

### On-Chain Monitoring
- Track TVL (Total Value Locked)
- Monitor utilization rate
- Alert on high LTV positions
- Watch for unusual transactions

### Off-Chain Services
- Price oracle updater (automated)
- Liquidation bot
- Health factor monitoring
- Interest rate adjuster (based on utilization)

---

## Future Enhancements

1. **Variable Interest Rates**: Based on utilization
2. **Flash Loans**: For arbitrage and liquidations
3. **Governance**: DAO for parameter adjustments
4. **Multi-Asset Borrowing**: Borrow different tokens
5. **LP Tokens**: For depositors (tradeable positions)
6. **Insurance Fund**: Protect against bad debt
7. **Partial Liquidations**: More granular liquidations
8. **Oracle Integration**: Chainlink price feeds

---

## Glossary

- **LTV (Loan-to-Value)**: Ratio of debt to collateral value
- **Health Factor**: Metric indicating position safety
- **Liquidation**: Forced closure of undercollateralized position
- **Collateral**: Assets deposited to secure a loan
- **APY**: Annual Percentage Yield
- **Basis Points**: 1/100 of a percent (100 bp = 1%)

