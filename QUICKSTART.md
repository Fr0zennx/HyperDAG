# Quick Start Guide

Get the Lending-Borrowing Protocol up and running in 5 minutes!

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Basic understanding of Ethereum/Solidity

## Installation

```bash
# Clone or navigate to the project
cd Lending-Borrowing

# Install dependencies
npm install
```

## Compile Contracts

```bash
npx hardhat compile
```

Expected output: ✓ Compiled X Solidity files successfully

## Run Tests

```bash
npx hardhat test
```

All tests should pass! ✅

## Deploy Locally

### Terminal 1: Start Local Blockchain
```bash
npx hardhat node
```

This starts a local Ethereum node with 20 test accounts.

### Terminal 2: Deploy Contracts
```bash
npx hardhat run scripts/deploy.js --network localhost
```

**Save the contract addresses!** You'll see output like:
```
MyToken:             0x5FbDB2315678afecb367f032d93F642f64180aa3
PriceOracle:         0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
CollateralManager:   0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
LendingPool:         0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9
LiquidationManager:  0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
```

## Try Example Usage

```bash
npx hardhat run scripts/example-usage.js --network localhost
```

This demonstrates:
1. ✅ Liquidity provision
2. ✅ Collateral deposit
3. ✅ Borrowing
4. ✅ Interest accrual
5. ✅ Repayment
6. ✅ Liquidation

## Interact with Hardhat Console

```bash
npx hardhat console --network localhost
```

```javascript
// Get contract instances
const MyToken = await ethers.getContractFactory("MyToken");
const myToken = await MyToken.attach("YOUR_MYTOKEN_ADDRESS");

// Check balance
const [signer] = await ethers.getSigners();
const balance = await myToken.balanceOf(signer.address);
console.log("Balance:", ethers.formatEther(balance));

// Mint tokens
await myToken.mint(signer.address, ethers.parseEther("1000"));
```

## Common Commands

```bash
# Compile
npx hardhat compile

# Test
npx hardhat test

# Test with coverage
npx hardhat coverage

# Clean build artifacts
npx hardhat clean

# Start local node
npx hardhat node

# Deploy
npx hardhat run scripts/deploy.js --network <network>

# Run example
npx hardhat run scripts/example-usage.js --network <network>

# Check a position
npx hardhat run scripts/check-position.js 0xUSER_ADDRESS --network <network>
```

## Basic Usage Flow

### As a Liquidity Provider

```javascript
// 1. Approve MyToken
await myToken.approve(lendingPoolAddress, amount);

// 2. Deposit
await lendingPool.deposit(amount);

// 3. Earn 3% APY automatically

// 4. Withdraw anytime
await lendingPool.withdraw(amount);
```

### As a Borrower

```javascript
// 1. Approve and deposit collateral
await weth.approve(collateralManagerAddress, collateralAmount);
await collateralManager.depositCollateral(wethAddress, collateralAmount);

// 2. Borrow (up to 70% of collateral value)
await lendingPool.borrow(borrowAmount);

// 3. Pay 5% APY interest

// 4. Repay
await myToken.approve(lendingPoolAddress, repayAmount);
await lendingPool.repay(repayAmount);

// 5. Withdraw collateral
await collateralManager.withdrawCollateral(wethAddress, collateralAmount);
```

### As a Liquidator

```javascript
// 1. Find liquidatable positions
const isLiquidatable = await liquidationManager.isLiquidatable(borrowerAddress);

// 2. If yes, liquidate and earn 10% bonus
await myToken.approve(liquidationManagerAddress, repayAmount);
await liquidationManager.liquidate(
  borrowerAddress,
  repayAmount,
  collateralTokenAddress
);

// 3. Receive collateral + 10% bonus
```

## Troubleshooting

### "Insufficient funds" Error
- Make sure you've minted tokens: `await myToken.mint(yourAddress, amount)`
- Check you're using a funded account

### "Price not set" Error
- Set token prices: `await priceOracle.setPrice(tokenAddress, price)`

### "Token not supported" Error
- Add token as collateral: `await collateralManager.addSupportedToken(tokenAddress)`

### Compilation Errors
- Delete cache and artifacts: `npx hardhat clean`
- Reinstall: `rm -rf node_modules && npm install`

## Project Structure

```
Lending-Borrowing/
├── contracts/              # Smart contracts
│   ├── MyToken.sol
│   ├── PriceOracle.sol
│   ├── CollateralManager.sol
│   ├── LendingPool.sol
│   ├── LiquidationManager.sol
│   └── mocks/
│       └── MockWETH.sol
├── scripts/               # Deployment and utility scripts
│   ├── deploy.js
│   ├── example-usage.js
│   ├── setup-protocol.js
│   ├── check-position.js
│   ├── update-prices.js
│   └── find-liquidations.js
├── test/                  # Test files
│   └── LendingProtocol.test.js
├── README.md             # Main documentation
├── README.tr.md          # Turkish documentation
├── DEPLOYMENT_GUIDE.md   # Deployment guide (TR)
├── ARCHITECTURE.md       # Technical architecture
├── PROJECT_SUMMARY.md    # Project overview
└── QUICKSTART.md        # This file
```

## Next Steps

1. ✅ Run tests to understand the protocol
2. ✅ Deploy locally and try example usage
3. ✅ Read `ARCHITECTURE.md` for technical details
4. ✅ Read `README.md` for complete documentation
5. ✅ Customize for your needs
6. ✅ Deploy to testnet
7. ✅ Get a security audit before mainnet

## Deploy to Testnet (e.g., Sepolia)

### 1. Get Test ETH
- Sepolia Faucet: https://sepoliafaucet.com/

### 2. Configure Network
Edit `hardhat.config.js`:
```javascript
sepolia: {
  url: "YOUR_INFURA_OR_ALCHEMY_URL",
  accounts: ["YOUR_PRIVATE_KEY"]
}
```

### 3. Deploy
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### 4. Verify Contracts
```bash
npx hardhat verify --network sepolia CONTRACT_ADDRESS "CONSTRUCTOR_ARGS"
```

## Resources

- [OpenZeppelin Docs](https://docs.openzeppelin.com/)
- [Hardhat Docs](https://hardhat.org/docs)
- [Ethereum Development](https://ethereum.org/en/developers/)
- [Solidity Docs](https://docs.soliditylang.org/)

## Support

For issues or questions:
1. Check `TROUBLESHOOTING` section above
2. Read the documentation files
3. Review test files for examples
4. Open an issue on GitHub

## Security Warning

⚠️ **This is educational/demo software**
- Not audited
- Use at your own risk
- Test thoroughly before mainnet
- Get professional security audit

---

**Happy Building! 🚀**

