const hre = require("hardhat");

/**
 * Script to setup and configure an already deployed protocol
 * Update the addresses below with your deployed contract addresses
 */

const ADDRESSES = {
  myToken: "YOUR_MYTOKEN_ADDRESS",
  priceOracle: "YOUR_PRICE_ORACLE_ADDRESS",
  collateralManager: "YOUR_COLLATERAL_MANAGER_ADDRESS",
  lendingPool: "YOUR_LENDING_POOL_ADDRESS",
  liquidationManager: "YOUR_LIQUIDATION_MANAGER_ADDRESS",
  weth: "YOUR_WETH_ADDRESS" // Or deploy MockWETH if testing
};

async function main() {
  console.log("=== Setting up Lending-Borrowing Protocol ===\n");

  const [owner] = await hre.ethers.getSigners();
  console.log("Owner address:", owner.address, "\n");

  // Get contract instances
  const priceOracle = await hre.ethers.getContractAt("PriceOracle", ADDRESSES.priceOracle);
  const collateralManager = await hre.ethers.getContractAt("CollateralManager", ADDRESSES.collateralManager);
  const liquidationManager = await hre.ethers.getContractAt("LiquidationManager", ADDRESSES.liquidationManager);

  console.log("1. Setting token prices...");
  
  // Set MyToken price ($1)
  const myTokenPrice = hre.ethers.parseEther("1");
  console.log("Setting MyToken price to $1...");
  await priceOracle.setPrice(ADDRESSES.myToken, myTokenPrice);
  console.log("✓ MyToken price set");

  // Set WETH price ($2000)
  const wethPrice = hre.ethers.parseEther("2000");
  console.log("Setting WETH price to $2000...");
  await priceOracle.setPrice(ADDRESSES.weth, wethPrice);
  console.log("✓ WETH price set\n");

  console.log("2. Adding supported collateral tokens...");
  
  // Add MyToken as collateral
  console.log("Adding MyToken as collateral...");
  await collateralManager.addSupportedToken(ADDRESSES.myToken);
  console.log("✓ MyToken added");

  // Add WETH as collateral
  console.log("Adding WETH as collateral...");
  await collateralManager.addSupportedToken(ADDRESSES.weth);
  console.log("✓ WETH added\n");

  console.log("3. Configuring liquidatable tokens...");
  
  // Add MyToken as liquidatable
  console.log("Adding MyToken as liquidatable...");
  await liquidationManager.addLiquidatableToken(ADDRESSES.myToken);
  console.log("✓ MyToken added");

  // Add WETH as liquidatable
  console.log("Adding WETH as liquidatable...");
  await liquidationManager.addLiquidatableToken(ADDRESSES.weth);
  console.log("✓ WETH added\n");

  console.log("4. Verifying configuration...");
  
  // Verify prices
  const myTokenPriceCheck = await priceOracle.getPrice(ADDRESSES.myToken);
  const wethPriceCheck = await priceOracle.getPrice(ADDRESSES.weth);
  console.log(`MyToken price: $${hre.ethers.formatEther(myTokenPriceCheck)}`);
  console.log(`WETH price: $${hre.ethers.formatEther(wethPriceCheck)}`);

  // Verify collateral support
  const myTokenSupported = await collateralManager.supportedTokens(ADDRESSES.myToken);
  const wethSupported = await collateralManager.supportedTokens(ADDRESSES.weth);
  console.log(`MyToken collateral supported: ${myTokenSupported}`);
  console.log(`WETH collateral supported: ${wethSupported}`);

  // Verify liquidatable tokens
  const myTokenLiquidatable = await liquidationManager.isLiquidatableToken(ADDRESSES.myToken);
  const wethLiquidatable = await liquidationManager.isLiquidatableToken(ADDRESSES.weth);
  console.log(`MyToken liquidatable: ${myTokenLiquidatable}`);
  console.log(`WETH liquidatable: ${wethLiquidatable}\n`);

  console.log("========================================");
  console.log("Protocol setup completed successfully!");
  console.log("========================================\n");

  console.log("Next steps:");
  console.log("1. Provide initial liquidity to the lending pool");
  console.log("2. Monitor oracle prices regularly");
  console.log("3. Set up liquidation monitoring");
  console.log("4. Test with small amounts first");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

