# Documentation Index

Welcome to the Lending-Borrowing Protocol documentation! This index helps you find the right documentation for your needs.

## 🚀 Getting Started

**New to the project?** Start here:

1. **[QUICKSTART.md](QUICKSTART.md)** - Get up and running in 5 minutes
   - Installation steps
   - Running tests
   - Local deployment
   - Basic commands

2. **[README.md](README.md)** (English) - Complete project overview
   - Features and capabilities
   - Architecture summary
   - Usage examples
   - Security features

3. **[README.tr.md](README.tr.md)** (Turkish) - Tam Türkçe dokümantasyon
   - Proje özellikleri
   - Kullanım örnekleri
   - Teknik detaylar

## 📚 Understanding the Protocol

**Want to understand how it works?**

4. **[ARCHITECTURE.md](ARCHITECTURE.md)** - Deep technical dive
   - Contract hierarchy
   - Detailed function descriptions
   - State transitions
   - Security considerations
   - Interest calculations
   - Liquidation mechanics

5. **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - High-level overview
   - What has been built
   - File structure
   - Statistics and metrics
   - Feature checklist

## 🚢 Deployment

**Ready to deploy?**

6. **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** (Turkish) - Step-by-step deployment
   - Network configuration
   - Deployment steps
   - Post-deployment setup
   - Security checklist
   - Monitoring recommendations

## 📁 File Organization

### Smart Contracts (`/contracts`)

| File | Lines | Purpose |
|------|-------|---------|
| `MyToken.sol` | 18 | Main protocol token (ERC20 + Permit) |
| `PriceOracle.sol` | 41 | Manual price feed oracle |
| `CollateralManager.sol` | 264 | Collateral deposits and management |
| `LendingPool.sol` | 291 | Core lending and borrowing logic |
| `LiquidationManager.sol` | 264 | Liquidation handling |
| `mocks/MockWETH.sol` | 35 | Mock WETH for testing |

### Scripts (`/scripts`)

| File | Purpose | Usage |
|------|---------|-------|
| `deploy.js` | Deploy all contracts | `npx hardhat run scripts/deploy.js` |
| `example-usage.js` | Full protocol demo | `npx hardhat run scripts/example-usage.js` |
| `setup-protocol.js` | Post-deployment config | After deployment |
| `check-position.js` | Monitor user position | `npx hardhat run scripts/check-position.js 0xADDRESS` |
| `update-prices.js` | Update oracle prices | For price feed management |
| `find-liquidations.js` | Find liquidatable positions | Liquidation bot foundation |

### Tests (`/test`)

| File | Purpose | Coverage |
|------|---------|----------|
| `LendingProtocol.test.js` | Complete test suite | All major functions and scenarios |

### Documentation

| File | Language | Target Audience |
|------|----------|-----------------|
| `README.md` | English | Everyone - start here |
| `README.tr.md` | Turkish | Turkish speakers |
| `QUICKSTART.md` | English | New developers |
| `ARCHITECTURE.md` | English | Technical deep dive |
| `DEPLOYMENT_GUIDE.md` | Turkish | DevOps / Deployment |
| `PROJECT_SUMMARY.md` | English | Project managers / Overview |
| `INDEX.md` | English | Navigation (this file) |

### Configuration

| File | Purpose |
|------|---------|
| `package.json` | npm dependencies and scripts |
| `hardhat.config.js` | Hardhat configuration |
| `.gitignore` | Git ignore patterns |
| `.env.example` | Environment variables template |

## 🎯 Documentation by Role

### For Developers

1. Start: [QUICKSTART.md](QUICKSTART.md)
2. Learn: [ARCHITECTURE.md](ARCHITECTURE.md)
3. Test: Run `npx hardhat test`
4. Deploy: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)

### For Auditors

1. Overview: [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
2. Technical: [ARCHITECTURE.md](ARCHITECTURE.md)
3. Tests: `/test/LendingProtocol.test.js`
4. Contracts: All files in `/contracts`

### For Users

1. English: [README.md](README.md) - Usage Examples section
2. Turkish: [README.tr.md](README.tr.md) - Kullanım Örnekleri

### For DevOps

1. [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
2. Scripts in `/scripts`
3. `hardhat.config.js`

## 🔍 Quick Reference

### Key Parameters

```
Maximum LTV:            70%
Liquidation Threshold:  80%
Liquidation Bonus:      10%
Borrow Interest Rate:   5% APY
Deposit Interest Rate:  3% APY
```

### Common Commands

```bash
# Setup
npm install
npx hardhat compile

# Testing
npx hardhat test
npx hardhat coverage

# Deployment
npx hardhat node                          # Terminal 1
npx hardhat run scripts/deploy.js --network localhost  # Terminal 2

# Usage
npx hardhat run scripts/example-usage.js --network localhost
npx hardhat run scripts/check-position.js 0xADDRESS
```

### Contract Interactions

#### Deposit Liquidity
```javascript
myToken.approve(lendingPool, amount);
lendingPool.deposit(amount);
```

#### Borrow
```javascript
collateralToken.approve(collateralManager, collateralAmount);
collateralManager.depositCollateral(collateralToken, collateralAmount);
lendingPool.borrow(borrowAmount);
```

#### Liquidate
```javascript
myToken.approve(liquidationManager, repayAmount);
liquidationManager.liquidate(borrower, repayAmount, collateralToken);
```

## 📖 Learning Path

### Beginner Path
1. Read [README.md](README.md) - Overview
2. Follow [QUICKSTART.md](QUICKSTART.md) - Hands-on
3. Run `example-usage.js` - See it in action
4. Read tests - Understand behavior

### Advanced Path
1. Study [ARCHITECTURE.md](ARCHITECTURE.md) - Deep understanding
2. Review all contracts - Code analysis
3. Read [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) - Complete picture
4. Deploy to testnet - Real experience

### Production Path
1. Complete Advanced Path
2. Follow [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
3. Set up monitoring
4. Get security audit
5. Deploy to mainnet

## 🔗 External Resources

- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Hardhat Documentation](https://hardhat.org/docs)
- [Solidity Documentation](https://docs.soliditylang.org/)
- [Ethereum Development Guide](https://ethereum.org/en/developers/)

## 🆘 Getting Help

### Common Issues

**Can't compile?**
- See QUICKSTART.md > Troubleshooting

**Don't understand how it works?**
- Read ARCHITECTURE.md > Key Mechanisms

**Need deployment help?**
- Follow DEPLOYMENT_GUIDE.md step-by-step

**Want to see it in action?**
- Run `scripts/example-usage.js`

### Support Channels

1. Check relevant documentation file (use this index)
2. Review code comments in contracts
3. Look at test examples
4. Open GitHub issue

## 📊 Project Statistics

- **Smart Contracts**: 6 files (5 main + 1 mock)
- **Total Contract Code**: ~1,062 lines
- **Test Suite**: 364 lines, comprehensive coverage
- **Scripts**: 6 utility scripts, 657 lines
- **Documentation**: 7 files, 1,500+ lines
- **Languages**: Solidity, JavaScript
- **Doc Languages**: English, Turkish

## ✅ Checklist for New Users

- [ ] Read README.md
- [ ] Install dependencies (`npm install`)
- [ ] Compile contracts (`npx hardhat compile`)
- [ ] Run tests (`npx hardhat test`)
- [ ] Deploy locally (`scripts/deploy.js`)
- [ ] Try example usage (`scripts/example-usage.js`)
- [ ] Read ARCHITECTURE.md for details
- [ ] Review smart contract code
- [ ] Understand security considerations
- [ ] Ready to customize!

## 🎨 Customization Guide

Want to modify the protocol?

1. **Change interest rates**: Edit `LendingPool.sol` constructor
2. **Adjust LTV ratios**: Modify constants in `CollateralManager.sol` and `LiquidationManager.sol`
3. **Add new collateral**: Use `addSupportedToken()` function
4. **Change liquidation bonus**: Edit `LIQUIDATION_BONUS` in `LiquidationManager.sol`
5. **Integrate Chainlink**: Replace `PriceOracle.sol` with Chainlink price feeds

## 🏆 Production Readiness

Before mainnet deployment:

- [ ] Complete security audit
- [ ] Replace manual oracle with Chainlink
- [ ] Add pause functionality
- [ ] Implement time locks
- [ ] Multi-sig ownership
- [ ] Test on testnet extensively
- [ ] Set up monitoring
- [ ] Insurance fund
- [ ] Legal review

## 📝 Version History

**v1.0.0** (Current)
- Initial complete implementation
- 5 main contracts
- Full test suite
- Comprehensive documentation
- Deployment scripts
- Example usage

---

**Start here**: [QUICKSTART.md](QUICKSTART.md) 🚀

**Questions?** Check the relevant documentation file above or open an issue.

