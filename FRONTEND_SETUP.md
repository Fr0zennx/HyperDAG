# Frontend Setup & Development Guide

Complete guide to setting up and developing the DeFi Protocol frontend.

## 🚀 Quick Start

### 1. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

```bash
# Create .env file
cp .env.example .env

# Add your WalletConnect Project ID
# Get one from: https://cloud.walletconnect.com/
```

### 3. Export Contract ABIs

**Option A: Using Script (Recommended)**

Create `scripts/export-abis.js` in project root:

```javascript
const fs = require('fs');
const path = require('path');

const contracts = [
  'MyToken',
  'PriceOracle',
  'CollateralManager',
  'LendingPool',
  'LiquidationManager'
];

contracts.forEach(name => {
  try {
    const artifactPath = path.join(__dirname, `../artifacts/contracts/${name}.sol/${name}.json`);
    const artifact = require(artifactPath);
    const abi = JSON.stringify(artifact.abi, null, 2);
    
    const outputPath = path.join(__dirname, `../frontend/src/abis/${name}.json`);
    fs.writeFileSync(outputPath, abi);
    
    console.log(`✓ Exported ${name} ABI`);
  } catch (error) {
    console.error(`✗ Failed to export ${name}:`, error.message);
  }
});

console.log('\n✓ All ABIs exported successfully!');
```

Run it:

```bash
# From project root
node scripts/export-abis.js
```

**Option B: Manual Copy**

For each contract, copy the `abi` array from:
- `artifacts/contracts/[Contract].sol/[Contract].json`

To:
- `frontend/src/abis/[Contract].json`

### 4. Update Contract Addresses

After deploying to localhost, update `frontend/src/utils/constants.js`:

```javascript
export const CONTRACTS = {
  1337: { // Localhost
    myToken: "0x5FbDB...", // Copy from deployment output
    priceOracle: "0xe7f17...",
    collateralManager: "0x9fE46...",
    lendingPool: "0xCf7Ed...",
    liquidationManager: "0xDc64a...",
    weth: "0x..." // MockWETH address
  }
};
```

### 5. Start Development Server

```bash
cd frontend
npm run dev
```

Open http://localhost:3000

## 📋 Complete Development Workflow

### Step 1: Deploy Smart Contracts

```bash
# Terminal 1 - Start Hardhat Node
npx hardhat node

# Terminal 2 - Deploy Contracts
npx hardhat run scripts/deploy.js --network localhost

# Note the contract addresses from output
```

### Step 2: Setup Frontend

```bash
# Terminal 3
cd frontend

# Install dependencies (if not done)
npm install

# Export ABIs
cd ..
node scripts/export-abis.js

# Update addresses in frontend/src/utils/constants.js
# ... (paste addresses from deployment)

# Start frontend
cd frontend
npm run dev
```

### Step 3: Configure MetaMask

1. Open MetaMask
2. Add Network:
   - Network Name: `Localhost 8545`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`

3. Import Test Account:
   - Copy private key from Hardhat node output
   - MetaMask > Import Account > Paste private key

### Step 4: Test the Application

1. **Connect Wallet**
   - Click "Connect Wallet" in header
   - Select MetaMask
   - Approve connection

2. **Mint Test Tokens**
   - Open browser console
   - Run Hardhat console in another terminal:
   ```bash
   npx hardhat console --network localhost
   ```
   - Mint tokens:
   ```javascript
   const MyToken = await ethers.getContractFactory("MyToken");
   const myToken = await MyToken.attach("YOUR_MTK_ADDRESS");
   await myToken.mint("YOUR_WALLET_ADDRESS", ethers.parseEther("10000"));
   ```

3. **Test Lending**
   - Go to "Lend" page
   - Try depositing MTK (will need to implement approve first)

## 🛠️ Implementation Tasks

The frontend is partially implemented. Here's what needs to be done:

### Priority 1: Contract Integration Hooks

Create these files in `frontend/src/hooks/`:

#### `useLendingPool.js`
```javascript
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'ethers';
import { toast } from 'react-hot-toast';
import { CONTRACTS } from '../utils/constants';
import { parseErrorMessage } from '../utils/helpers';
import LendingPoolABI from '../abis/LendingPool.json';

export const useLendingPool = () => {
  const { address, chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.lendingPool;

  // Read current deposit
  const { data: currentDeposit, refetch: refetchDeposit } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getCurrentDeposit',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Read current debt
  const { data: currentDebt, refetch: refetchDebt } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getCurrentDebt',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Write contract hook
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Deposit function
  const deposit = async (amount) => {
    try {
      await writeContract({
        address: contractAddress,
        abi: LendingPoolABI,
        functionName: 'deposit',
        args: [parseEther(amount)],
      });
    } catch (err) {
      toast.error(parseErrorMessage(err));
    }
  };

  // Withdraw function
  const withdraw = async (amount) => {
    try {
      await writeContract({
        address: contractAddress,
        abi: LendingPoolABI,
        functionName: 'withdraw',
        args: [parseEther(amount)],
      });
    } catch (err) {
      toast.error(parseErrorMessage(err));
    }
  };

  // Borrow function
  const borrow = async (amount) => {
    try {
      await writeContract({
        address: contractAddress,
        abi: LendingPoolABI,
        functionName: 'borrow',
        args: [parseEther(amount)],
      });
    } catch (err) {
      toast.error(parseErrorMessage(err));
    }
  };

  // Repay function
  const repay = async (amount) => {
    try {
      await writeContract({
        address: contractAddress,
        abi: LendingPoolABI,
        functionName: 'repay',
        args: [parseEther(amount)],
      });
    } catch (err) {
      toast.error(parseErrorMessage(err));
    }
  };

  return {
    // Read data
    currentDeposit: currentDeposit ? formatEther(currentDeposit) : '0',
    currentDebt: currentDebt ? formatEther(currentDebt) : '0',
    
    // Write functions
    deposit,
    withdraw,
    borrow,
    repay,
    
    // States
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    
    // Refetch
    refetchDeposit,
    refetchDebt,
  };
};
```

Follow similar patterns for:
- `useTokenApproval.js`
- `useCollateralManager.js`
- `useLiquidation.js`
- `useProtocolStats.js`
- `useUserBalances.js`

### Priority 2: Complete Lending Page

Update `frontend/src/pages/Lend.jsx`:

```javascript
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import { useLendingPool } from '../hooks/useLendingPool';
import { useTokenApproval } from '../hooks/useTokenApproval';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';

const Lend = () => {
  const { isConnected } = useAccount();
  const {
    currentDeposit,
    deposit,
    withdraw,
    isPending,
    isSuccess,
    refetchDeposit,
  } = useLendingPool();
  
  const {
    allowance,
    approve,
    isApproving,
    needsApproval,
  } = useTokenApproval('myToken', 'lendingPool');

  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [activeTab, setActiveTab] = useState('deposit');

  useEffect(() => {
    if (isSuccess) {
      toast.success('Transaction successful!');
      refetchDeposit();
      setDepositAmount('');
      setWithdrawAmount('');
    }
  }, [isSuccess]);

  const handleDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    await deposit(depositAmount);
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    await withdraw(withdrawAmount);
  };

  // ... rest of the component
};
```

### Priority 3: Build Dashboard

Create `frontend/src/components/dashboard/ProtocolStats.jsx` and integrate into Home page.

### Priority 4-6: Borrowing, Liquidation, Polish

Follow the IMPLEMENTATION_CHECKLIST.md for remaining tasks.

## 🧪 Testing

### Local Testing Checklist

- [ ] Wallet connects successfully
- [ ] Contract addresses load correctly
- [ ] Can approve MTK for LendingPool
- [ ] Can deposit MTK
- [ ] Balance updates after deposit
- [ ] Can withdraw MTK
- [ ] Interest accrues over time
- [ ] Can deposit collateral (WETH)
- [ ] Can borrow MTK
- [ ] Health factor displays correctly
- [ ] Can repay debt
- [ ] Can withdraw collateral
- [ ] Can check liquidatable positions
- [ ] Can execute liquidation

### Testing with Time Travel

```javascript
// In Hardhat console
await network.provider.send("evm_increaseTime", [86400]); // +1 day
await network.provider.send("evm_mine");
```

Then refresh frontend to see updated interest.

## 📚 Helpful Commands

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## 🐛 Troubleshooting

### "Cannot read properties of undefined (reading 'myToken')"

**Cause**: Contract addresses not set for current network

**Fix**: Update `frontend/src/utils/constants.js` with deployed addresses

### "User rejected the request"

**Cause**: User cancelled transaction in MetaMask

**Fix**: This is normal, no action needed

### "Insufficient funds"

**Cause**: Not enough tokens or ETH for gas

**Fix**: 
- Mint more tokens using Hardhat console
- Ensure wallet has ETH for gas fees

### "Network request failed"

**Cause**: Hardhat node not running

**Fix**: Start Hardhat node in separate terminal

### Styles not applying

**Cause**: Tailwind not compiling properly

**Fix**:
```bash
rm -rf node_modules .next
npm install
npm run dev
```

## 📖 Resources

- **Wagmi Docs**: https://wagmi.sh/
- **RainbowKit**: https://www.rainbowkit.com/
- **Viem**: https://viem.sh/
- **React Query**: https://tanstack.com/query/latest
- **Tailwind CSS**: https://tailwindcss.com/

## 🎯 Next Steps

1. ✅ Complete contract integration hooks
2. ✅ Implement lending module fully
3. ✅ Add dashboard with real data
4. ✅ Build borrowing module
5. ✅ Implement liquidation features
6. ✅ Add error handling and loading states
7. ✅ Test on all features
8. ✅ Deploy to Vercel

Good luck! 🚀

---

**Questions?** Check the main README or IMPLEMENTATION_CHECKLIST.md








