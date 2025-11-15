# Flow Diagrams

Visual representation of key flows in the Lending-Borrowing Protocol.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USERS / DAPP                            │
│  (Depositors, Borrowers, Liquidators)                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ├───────────────┬──────────────┬──────────────┐
                             │               │              │              │
                             ▼               ▼              ▼              ▼
                    ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
                    │   MyToken   │  │CollateralMgr│  │ LendingPool │  │ Liquidation │
                    │   (ERC20)   │  │             │  │             │  │   Manager   │
                    └─────────────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
                                            │                 │                 │
                                            └────────┬────────┴─────────────────┘
                                                     │
                                                     ▼
                                             ┌─────────────┐
                                             │PriceOracle  │
                                             │             │
                                             └─────────────┘
```

## Flow 1: Liquidity Provider Deposits

```
┌──────────┐                                    ┌──────────────┐
│  User    │                                    │ LendingPool  │
└────┬─────┘                                    └──────┬───────┘
     │                                                  │
     │ 1. approve(LendingPool, amount)                │
     ├──────────────────────────────────────┐         │
     │                                       │         │
     │                            ┌──────────▼──────┐ │
     │                            │     MyToken     │ │
     │                            │   (ERC20)       │ │
     │                            └─────────────────┘ │
     │                                                 │
     │ 2. deposit(amount)                             │
     ├─────────────────────────────────────────────────►
     │                                                 │
     │                                    ┌────────────▼─────────┐
     │                                    │ transferFrom(user,   │
     │                                    │  LendingPool, amt)   │
     │                                    └──────────────────────┘
     │                                                 │
     │                                    ┌────────────▼─────────┐
     │                                    │ deposits[user] += amt│
     │                                    │ lastUpdate = now     │
     │                                    └──────────────────────┘
     │                                                 │
     │ ✓ Deposit successful                           │
     │◄────────────────────────────────────────────────┤
     │                                                 │
     │ (Earning 3% APY automatically)                 │
```

## Flow 2: Borrowing Against Collateral

```
┌──────────┐              ┌──────────────┐              ┌──────────────┐              ┌──────────────┐
│  User    │              │CollateralMgr │              │ LendingPool  │              │ PriceOracle  │
└────┬─────┘              └──────┬───────┘              └──────┬───────┘              └──────┬───────┘
     │                            │                             │                             │
     │ 1. depositCollateral()    │                             │                             │
     ├────────────────────────────►                            │                             │
     │                            │                             │                             │
     │                   ┌────────▼────────┐                   │                             │
     │                   │ Store collateral│                   │                             │
     │                   │ balances        │                   │                             │
     │                   └─────────────────┘                   │                             │
     │                            │                             │                             │
     │ 2. borrow(amount)          │                             │                             │
     ├────────────────────────────┼─────────────────────────────►                            │
     │                            │                             │                             │
     │                            │  3. getCollateralValue()   │                             │
     │                            │◄────────────────────────────┤                             │
     │                            │                             │                             │
     │                            │  4. getPrice(token)         │                             │
     │                            ├─────────────────────────────┼─────────────────────────────►
     │                            │                             │                             │
     │                            │  5. return price            │                             │
     │                            │◄────────────────────────────┼─────────────────────────────┤
     │                            │                             │                             │
     │                            │  6. return collateralValue │                             │
     │                            ├─────────────────────────────►                            │
     │                            │                             │                             │
     │                            │                    ┌────────▼────────┐                   │
     │                            │                    │ Check LTV ≤ 70% │                   │
     │                            │                    │ If OK, transfer │                   │
     │                            │                    │ tokens to user  │                   │
     │                            │                    └─────────────────┘                   │
     │                            │                             │                             │
     │ ✓ Borrow successful                                    │                             │
     │◄────────────────────────────────────────────────────────┤                             │
     │                            │                             │                             │
     │ (Paying 5% APY interest)   │                             │                             │
```

## Flow 3: Liquidation

```
┌───────────┐          ┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│Liquidator │          │ Liquidation  │          │CollateralMgr │          │ LendingPool  │
└─────┬─────┘          │   Manager    │          └──────┬───────┘          └──────┬───────┘
      │                └──────┬───────┘                 │                         │
      │                       │                         │                         │
      │ 1. Check liquidatable│                         │                         │
      ├───────────────────────►                        │                         │
      │                       │                         │                         │
      │                       │  2. getCurrentDebt()   │                         │
      │                       ├─────────────────────────┼─────────────────────────►
      │                       │                         │                         │
      │                       │  3. getCollateralValue()│                         │
      │                       ├─────────────────────────►                        │
      │                       │                         │                         │
      │                       │  4. Calculate LTV       │                         │
      │                ┌──────▼──────┐                 │                         │
      │                │ if LTV > 80%│                 │                         │
      │                │ liquidatable│                 │                         │
      │                └─────────────┘                 │                         │
      │                       │                         │                         │
      │ 5. liquidate()        │                         │                         │
      ├───────────────────────►                        │                         │
      │                       │                         │                         │
      │          ┌────────────▼──────────┐             │                         │
      │          │ Transfer repay amount │             │                         │
      │          │ from liquidator       │             │                         │
      │          └───────────────────────┘             │                         │
      │                       │                         │                         │
      │                       │  6. Reduce debt        │                         │
      │                       ├─────────────────────────┼─────────────────────────►
      │                       │                         │                         │
      │                       │  7. Seize collateral   │                         │
      │                       ├─────────────────────────►                        │
      │                       │     (with 10% bonus)   │                         │
      │                       │                         │                         │
      │          ┌────────────▼──────────┐             │                         │
      │          │Transfer collateral to │             │                         │
      │          │liquidator (+10% bonus)│             │                         │
      │          └───────────────────────┘             │                         │
      │                       │                         │                         │
      │ ✓ Liquidation done   │                         │                         │
      │◄──────────────────────┤                         │                         │
      │                       │                         │                         │
```

## Flow 4: Interest Accrual Over Time

```
Time ────────────────────────────────────────────────────►

     Borrow         +30 days          +60 days         Repay
        │               │                 │              │
        ▼               ▼                 ▼              ▼
    Principal       Interest           Interest      Full Debt
     $1000          accrued            accrued        $1025
                    +$12.33            +$12.33
                    ─────────          ─────────
                    $1012.33           $1024.66

Formula at each point:
Interest = Principal × Rate × TimeElapsed / (365 days × 10000)
         = 1000 × 500 × (30 days in seconds) / (365 days × 10000)
         ≈ $12.33

Current Debt = Principal + Accrued Interest
```

## Flow 5: State Changes During Operations

### Deposit
```
Before:
┌─────────────────────────────────┐
│ User Balance:     1000 MTK      │
│ Pool Balance:     5000 MTK      │
│ User Deposit:     0 MTK         │
│ Total Deposits:   5000 MTK      │
└─────────────────────────────────┘
                │
                │ deposit(1000)
                ▼
After:
┌─────────────────────────────────┐
│ User Balance:     0 MTK         │
│ Pool Balance:     6000 MTK      │
│ User Deposit:     1000 MTK      │
│ Total Deposits:   6000 MTK      │
└─────────────────────────────────┘
```

### Borrow
```
Before:
┌─────────────────────────────────┐
│ Collateral:       2 WETH ($4000)│
│ Pool Balance:     6000 MTK      │
│ User Borrow:      0 MTK         │
│ Total Borrows:    1000 MTK      │
└─────────────────────────────────┘
                │
                │ borrow(2000)
                │ (50% LTV)
                ▼
After:
┌─────────────────────────────────┐
│ Collateral:       2 WETH ($4000)│
│ Pool Balance:     4000 MTK      │
│ User Borrow:      2000 MTK      │
│ Total Borrows:    3000 MTK      │
└─────────────────────────────────┘
```

## LTV Calculation Examples

### Healthy Position (50% LTV)
```
┌──────────────────────────────┐
│ Collateral: $4000            │
│ Debt:       $2000            │
│ LTV:        50%  ✓ SAFE     │
│ Can borrow: $800 more        │
└──────────────────────────────┘
```

### At Maximum LTV (70%)
```
┌──────────────────────────────┐
│ Collateral: $4000            │
│ Debt:       $2800            │
│ LTV:        70%  ⚠️  MAX     │
│ Can borrow: $0               │
└──────────────────────────────┘
```

### Liquidatable Position (>80%)
```
┌──────────────────────────────┐
│ Collateral: $4000            │
│ Debt:       $3200            │
│ LTV:        80%  ❌ DANGER   │
│ Status:     LIQUIDATABLE     │
└──────────────────────────────┘
```

## Liquidation Bonus Calculation

```
Liquidator repays: $500

Step 1: Calculate value with bonus
    Value = $500 × 110% = $550

Step 2: Convert to collateral
    WETH price = $2000
    Collateral seized = $550 / $2000 = 0.275 WETH

Result:
    Liquidator pays:    $500 in MTK
    Liquidator gets:    0.275 WETH ($550)
    Liquidator profit:  $50 (10%)
```

## Interest Rate Impact

```
Scenario: Borrow $1000 for different periods

┌─────────────┬──────────────┬──────────────┐
│   Period    │   Interest   │  Total Debt  │
├─────────────┼──────────────┼──────────────┤
│   30 days   │    $4.11     │   $1004.11   │
│   90 days   │   $12.33     │   $1012.33   │
│  180 days   │   $24.66     │   $1024.66   │
│  365 days   │   $50.00     │   $1050.00   │
└─────────────┴──────────────┴──────────────┘

Formula: Interest = Principal × 5% × (Days/365)
```

## Pool Utilization

```
High Utilization (80%):
┌────────────────────────────────┐
│ Total Deposits:  $10,000       │
│ Total Borrows:   $8,000        │
│ Available:       $2,000        │
│ Utilization:     80%           │
│                                 │
│ ████████████████████░░░░░░░░░  │
│                                 │
│ Status: High demand, consider  │
│         increasing rates       │
└────────────────────────────────┘

Low Utilization (20%):
┌────────────────────────────────┐
│ Total Deposits:  $10,000       │
│ Total Borrows:   $2,000        │
│ Available:       $8,000        │
│ Utilization:     20%           │
│                                 │
│ █████░░░░░░░░░░░░░░░░░░░░░░░░  │
│                                 │
│ Status: Low demand, consider   │
│         decreasing rates       │
└────────────────────────────────┘
```

## Complete User Journey

```
Day 1: Liquidity Provider
    ↓ Deposit 5000 MTK
    Start earning 3% APY

Day 1: Borrower
    ↓ Deposit 2 WETH collateral ($4000)
    ↓ Borrow 2000 MTK (50% LTV)
    Using borrowed funds...

Day 30: Interest Accrues
    Depositor earned: ~$12.33
    Borrower owes: ~$2008.22

Day 45: Price Drop!
    WETH drops to $1400
    Collateral now: $2800
    LTV now: 72% (still safe)

Day 46: Price Continues to Drop
    WETH drops to $1200
    Collateral now: $2400
    LTV now: 84% ❌ LIQUIDATABLE!

Day 46: Liquidator Acts
    ↓ Repays $500 of borrower's debt
    ↓ Receives 0.458 WETH ($550 worth)
    ↓ Profit: $50 (10% bonus)

Result:
    Borrower's collateral reduced
    Borrower's LTV improved to safe levels
    Protocol remains solvent
    Liquidator earned profit
```

## Contract Interaction Matrix

```
┌────────────────────┬──────┬────────┬──────────┬────────┬────────────┐
│     Function       │ User │MyToken │Collateral│Lending │Liquidation │
│                    │      │        │  Manager │  Pool  │  Manager   │
├────────────────────┼──────┼────────┼──────────┼────────┼────────────┤
│ Deposit Liquidity  │  ✓   │   ✓    │    -     │   ✓    │     -      │
│ Deposit Collateral │  ✓   │   -    │    ✓     │   -    │     -      │
│ Borrow            │  ✓   │   ✓    │    ✓     │   ✓    │     -      │
│ Repay             │  ✓   │   ✓    │    -     │   ✓    │     -      │
│ Liquidate         │  ✓   │   ✓    │    ✓     │   ✓    │     ✓      │
│ Check Health      │  ✓   │   -    │    ✓     │   ✓    │     ✓      │
└────────────────────┴──────┴────────┴──────────┴────────┴────────────┘

Legend: ✓ = Contract involved  - = Not involved
```

---

These diagrams illustrate the key flows and interactions within the Lending-Borrowing Protocol. For code-level details, see [ARCHITECTURE.md](ARCHITECTURE.md).

