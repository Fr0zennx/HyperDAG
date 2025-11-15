const hre = require("hardhat");

/**
 * Script to check a user's position in the protocol
 * Useful for monitoring positions and liquidation risks
 */

// Update these addresses
const ADDRESSES = {
  collateralManager: "YOUR_COLLATERAL_MANAGER_ADDRESS",
  lendingPool: "YOUR_LENDING_POOL_ADDRESS",
  liquidationManager: "YOUR_LIQUIDATION_MANAGER_ADDRESS",
};

async function checkPosition(userAddress) {
  console.log("=== Checking Position ===\n");
  console.log("User:", userAddress, "\n");

  // Get contract instances
  const collateralManager = await hre.ethers.getContractAt("CollateralManager", ADDRESSES.collateralManager);
  const lendingPool = await hre.ethers.getContractAt("LendingPool", ADDRESSES.lendingPool);
  const liquidationManager = await hre.ethers.getContractAt("LiquidationManager", ADDRESSES.liquidationManager);

  // Get collateral information
  console.log("--- Collateral ---");
  const collateralValue = await collateralManager.getCollateralValue(userAddress);
  console.log(`Total Collateral Value: $${hre.ethers.formatEther(collateralValue)}`);

  const userTokens = await collateralManager.getUserTokens(userAddress);
  console.log(`Collateral Tokens: ${userTokens.length}`);
  for (let token of userTokens) {
    const balance = await collateralManager.getUserCollateral(userAddress, token);
    console.log(`  - Token: ${token}`);
    console.log(`    Balance: ${hre.ethers.formatEther(balance)}`);
  }
  console.log();

  // Get lending information
  console.log("--- Lending ---");
  const depositBalance = await lendingPool.getCurrentDeposit(userAddress);
  console.log(`Deposit Balance (with interest): ${hre.ethers.formatEther(depositBalance)} MTK`);
  console.log();

  // Get borrowing information
  console.log("--- Borrowing ---");
  const borrowBalance = await lendingPool.getCurrentDebt(userAddress);
  console.log(`Debt (with interest): ${hre.ethers.formatEther(borrowBalance)} MTK`);
  console.log();

  // Calculate LTV and health
  if (borrowBalance > 0n && collateralValue > 0n) {
    console.log("--- Risk Metrics ---");
    
    const currentLTV = await liquidationManager.getCurrentLTV(userAddress);
    console.log(`Current LTV: ${currentLTV}%`);
    
    const isLiquidatable = await liquidationManager.isLiquidatable(userAddress);
    console.log(`Liquidatable: ${isLiquidatable}`);
    
    const healthFactor = await liquidationManager.getHealthFactor(userAddress);
    console.log(`Health Factor: ${healthFactor}`);
    
    if (currentLTV >= 70n) {
      console.log("\n⚠️  WARNING: LTV is at or above maximum borrowing threshold!");
    }
    if (isLiquidatable) {
      console.log("\n❌ CRITICAL: Position is liquidatable!");
    } else {
      console.log("\n✓ Position is healthy");
    }
  } else if (borrowBalance > 0n) {
    console.log("⚠️  WARNING: Has debt but no collateral!");
  }

  console.log("\n========================================");
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log("Usage: npx hardhat run scripts/check-position.js <user-address>");
    console.log("\nExample: npx hardhat run scripts/check-position.js 0x123...");
    process.exit(1);
  }

  const userAddress = args[0];
  
  if (!hre.ethers.isAddress(userAddress)) {
    console.error("Error: Invalid Ethereum address");
    process.exit(1);
  }

  await checkPosition(userAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

