# DeFi Lending Protocol - Frontend

Modern React frontend for the DeFi Lending-Borrowing Protocol with animated UI, Web3 wallet integration, and full protocol interaction.

## 🎨 Features

- ✅ **Animated UI**: GSAP Shuffle text + OGL Threads background
- ✅ **Web3 Integration**: RainbowKit wallet connection
- ✅ **Multi-Network**: Localhost, Sepolia, BlockDAG
- ✅ **Responsive Design**: Mobile-first approach
- ✅ **Real-time Updates**: Live protocol data
- 🚧 **4 Main Modules**: Dashboard, Lending, Borrowing, Liquidation

## 📦 Installation

```bash
cd frontend
npm install
```

## 🔧 Configuration

### 1. Environment Variables

Create `.env` file:

```env
VITE_WALLETCONNECT_PROJECT_ID=your_project_id
VITE_ENABLE_TESTNET=true
```

Get your WalletConnect Project ID from: https://cloud.walletconnect.com/

### 2. Contract Addresses

Update `src/utils/constants.js` with your deployed contract addresses:

```javascript
export const CONTRACTS = {
  1337: { // Localhost
    myToken: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    // ... other addresses
  }
};
```

### 3. Contract ABIs

The frontend needs contract ABIs. There are two ways to add them:

#### Option A: Copy from Hardhat Artifacts (Recommended)

```bash
# From project root
node scripts/export-abis.js
```

Create `scripts/export-abis.js` in project root:

```javascript
const fs = require('fs');
const path = require('path');

const contracts = ['MyToken', 'LendingPool', 'CollateralManager', 'LiquidationManager', 'PriceOracle'];

contracts.forEach(name => {
  const artifact = require(`./artifacts/contracts/${name}.sol/${name}.json`);
  const abi = JSON.stringify(artifact.abi, null, 2);
  
  fs.writeFileSync(
    path.join(__dirname, `frontend/src/abis/${name}.json`),
    abi
  );
  console.log(`✓ Exported ${name} ABI`);
});
```

#### Option B: Manual Copy

Copy ABI arrays from `artifacts/contracts/[ContractName].sol/[ContractName].json` to `frontend/src/abis/[ContractName].json`

## 🚀 Development

```bash
npm run dev
```

Open http://localhost:3000

## 🏗️ Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── animations/      # Shuffle & Threads
│   │   ├── common/         # Reusable UI components
│   │   ├── dashboard/      # Dashboard components (TO DO)
│   │   ├── lending/        # Lending module (TO DO)
│   │   ├── borrowing/      # Borrowing module (TO DO)
│   │   ├── liquidation/    # Liquidation module (TO DO)
│   │   └── layout/         # Header, Footer
│   ├── hooks/              # Custom React hooks (TO DO)
│   ├── pages/              # Main pages (Home ✅, Lend ✅, Borrow 🚧, Liquidate 🚧)
│   ├── utils/              # Helper functions ✅
│   ├── config/             # Wagmi configuration ✅
│   ├── abis/               # Contract ABIs
│   ├── App.jsx             # Main app component ✅
│   ├── main.jsx            # Entry point ✅
│   └── index.css           # Global styles ✅
├── public/
├── index.html              # HTML template ✅
├── package.json            # Dependencies ✅
├── tailwind.config.js      # Tailwind configuration ✅
├── vite.config.js          # Vite configuration ✅
└── README.md              # This file ✅
```

## 📝 Current Status

### ✅ Completed
- Project setup & configuration
- Animation components (Shuffle, Threads)
- Common UI components (Card, Button, Input, LoadingSpinner)
- Layout components (Header, Footer)
- Utility functions (formatters, helpers, constants)
- Wagmi + RainbowKit configuration
- Home page with animated hero
- Lend page (basic structure)
- Responsive design foundation

### 🚧 To Be Completed

#### 1. Custom Hooks (`src/hooks/`)

Create these hooks to interact with smart contracts:

- `useProtocolStats.js` - Fetch TVL, total deposits, borrows, utilization
- `useUserBalances.js` - Get user's ETH, MTK, WETH balances
- `useTokenApproval.js` - Handle token approvals
- `useLendingPool.js` - Deposit, withdraw, get interest
- `useCollateralManager.js` - Deposit/withdraw collateral
- `useLiquidation.js` - Check and execute liquidations
- `useTimeTravel.js` - Testing helper (localhost only)

**Example Hook Structure**:

```javascript
// src/hooks/useLendingPool.js
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { parseEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import LendingPoolABI from '../abis/LendingPool.json';

export const useLendingPool = () => {
  const { address, chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.lendingPool;

  const { data: userDeposit } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getCurrentDeposit',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  const { writeContract, isPending } = useWriteContract();

  const deposit = async (amount) => {
    return writeContract({
      address: contractAddress,
      abi: LendingPoolABI,
      functionName: 'deposit',
      args: [parseEther(amount)],
    });
  };

  return {
    userDeposit,
    deposit,
    isDepositing: isPending,
  };
};
```

#### 2. Dashboard Components (`src/components/dashboard/`)

- `ProtocolStats.jsx` - Display TVL, borrows, utilization
- `UserBalances.jsx` - Show user's token balances
- `ApprovalStatus.jsx` - Token approval indicators

#### 3. Lending Components (`src/components/lending/`)

- `LendingModule.jsx` - Main lending container
- `DepositForm.jsx` - Deposit MTK form
- `WithdrawForm.jsx` - Withdraw MTK form
- `InterestEarned.jsx` - Display earned interest

#### 4. Borrowing Components (`src/components/borrowing/`)

- `BorrowingModule.jsx` - Main borrowing container
- `CollateralForm.jsx` - Deposit WETH collateral
- `BorrowForm.jsx` - Borrow MTK form
- `RepayForm.jsx` - Repay debt form
- `HealthFactor.jsx` - Health factor indicator
- `LTVIndicator.jsx` - LTV progress bar

#### 5. Liquidation Components (`src/components/liquidation/`)

- `LiquidationModule.jsx` - Main liquidation container
- `PositionChecker.jsx` - Check if address is liquidatable
- `LiquidatableList.jsx` - List of liquidatable positions
- `LiquidateForm.jsx` - Execute liquidation

#### 6. Complete Pages

- Finish `Borrow.jsx` with full functionality
- Finish `Liquidate.jsx` with full functionality
- Enhance `Lend.jsx` with real contract interactions
- Update `Home.jsx` with real protocol stats

## 🎯 Implementation Guide

### Step 1: Setup Contracts

1. Deploy contracts to localhost:
   ```bash
   cd ../ # Go to project root
   npx hardhat node # Terminal 1
   npx hardhat run scripts/deploy.js --network localhost # Terminal 2
   ```

2. Copy contract addresses to `frontend/src/utils/constants.js`

3. Export ABIs:
   ```bash
   node scripts/export-abis.js
   ```

### Step 2: Test Wallet Connection

1. Start frontend: `npm run dev`
2. Connect MetaMask to localhost (http://localhost:8545)
3. Import test account from Hardhat node output
4. Verify wallet connection works

### Step 3: Implement Hooks

Start with `useLendingPool.js`:
- Read functions: `getCurrentDeposit`, `totalDeposits`
- Write functions: `deposit`, `withdraw`
- Add error handling and loading states

### Step 4: Build Lending Module

1. Create `DepositForm.jsx`
   - Input for amount
   - Approve MTK button
   - Deposit button
   - Handle transactions

2. Create `WithdrawForm.jsx`
   - Input for amount
   - Max button
   - Withdraw button

3. Update `Lend.jsx` to use new components

### Step 5: Implement Other Modules

Follow similar pattern for Borrowing and Liquidation modules

### Step 6: Add Real-time Updates

Use `useEffect` and `setInterval` to refresh data:

```javascript
useEffect(() => {
  const interval = setInterval(() => {
    refetchData();
  }, 10000); // Every 10 seconds
  
  return () => clearInterval(interval);
}, []);
```

### Step 7: Error Handling

Wrap contract calls with try-catch:

```javascript
try {
  const tx = await deposit(amount);
  toast.success('Deposit successful!');
  await tx.wait();
  refetchBalances();
} catch (error) {
  const message = parseErrorMessage(error);
  toast.error(message);
}
```

## 🧪 Testing

### Localhost Testing

1. Start Hardhat node
2. Deploy contracts
3. Connect wallet to localhost
4. Test each feature:
   - Mint test tokens
   - Approve tokens
   - Deposit
   - Borrow
   - Repay
   - Liquidate

### Time Travel (Testing Interest)

Add dev panel for localhost:

```javascript
// src/components/DevPanel.jsx
const DevPanel = () => {
  const { increaseTime } = useTimeTravel();
  
  return (
    <div className="fixed bottom-4 right-4 bg-card p-4 rounded">
      <h3 className="font-bold mb-2">Dev Tools</h3>
      <button onClick={() => increaseTime(86400)}>+1 Day</button>
      <button onClick={() => increaseTime(2592000)}>+30 Days</button>
    </div>
  );
};
```

## 📚 Resources

- [Wagmi Docs](https://wagmi.sh/)
- [RainbowKit Docs](https://www.rainbowkit.com/)
- [GSAP Docs](https://greensock.com/docs/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite Docs](https://vitejs.dev/)

## 🐛 Common Issues

### Issue: "Cannot connect to localhost:8545"
**Solution**: Make sure Hardhat node is running

### Issue: "Contract not deployed"
**Solution**: Deploy contracts first, update addresses in constants.js

### Issue: "Transaction reverted"
**Solution**: Check console for error, ensure sufficient balance/approval

### Issue: "Wallet shows wrong network"
**Solution**: Switch MetaMask to localhost network manually

## 📄 License

MIT

---

**Need Help?** Check the main project README or open an issue on GitHub.








