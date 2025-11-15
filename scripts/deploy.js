const hre = require("hardhat");

async function main() {
  console.log("Starting deployment of Lending-Borrowing Protocol...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString(), "\n");

  // 1. Deploy MyToken
  console.log("1. Deploying MyToken...");
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const myToken = await MyToken.deploy();
  await myToken.waitForDeployment();
  const myTokenAddress = await myToken.getAddress();
  console.log("✓ MyToken deployed to:", myTokenAddress, "\n");

  // 2. Deploy PriceOracle
  console.log("2. Deploying PriceOracle...");
  const PriceOracle = await hre.ethers.getContractFactory("PriceOracle");
  const priceOracle = await PriceOracle.deploy();
  await priceOracle.waitForDeployment();
  const priceOracleAddress = await priceOracle.getAddress();
  console.log("✓ PriceOracle deployed to:", priceOracleAddress, "\n");

  // Set initial prices (1 MTK = $1, 1 WETH = $2000)
  console.log("Setting initial prices...");
  await priceOracle.setPrice(myTokenAddress, hre.ethers.parseEther("1")); // $1
  console.log("✓ MyToken price set to $1");
  
  // Note: Add WETH address for your network
  // For testing, you can deploy a mock WETH or use a testnet WETH address
  // await priceOracle.setPrice(WETH_ADDRESS, hre.ethers.parseEther("2000")); // $2000
  console.log();

  // 3. Deploy CollateralManager
  console.log("3. Deploying CollateralManager...");
  const CollateralManager = await hre.ethers.getContractFactory("CollateralManager");
  const collateralManager = await CollateralManager.deploy(priceOracleAddress);
  await collateralManager.waitForDeployment();
  const collateralManagerAddress = await collateralManager.getAddress();
  console.log("✓ CollateralManager deployed to:", collateralManagerAddress, "\n");

  // Add MyToken as supported collateral
  console.log("Adding MyToken as supported collateral...");
  await collateralManager.addSupportedToken(myTokenAddress);
  console.log("✓ MyToken added as collateral\n");

  // 4. Deploy LendingPool
  console.log("4. Deploying LendingPool...");
  const LendingPool = await hre.ethers.getContractFactory("LendingPool");
  const lendingPool = await LendingPool.deploy(
    myTokenAddress,
    collateralManagerAddress,
    priceOracleAddress
  );
  await lendingPool.waitForDeployment();
  const lendingPoolAddress = await lendingPool.getAddress();
  console.log("✓ LendingPool deployed to:", lendingPoolAddress, "\n");

  // Set LendingPool address in CollateralManager
  console.log("Configuring CollateralManager...");
  await collateralManager.setLendingPool(lendingPoolAddress);
  console.log("✓ LendingPool address set in CollateralManager\n");

  // 5. Deploy LiquidationManager
  console.log("5. Deploying LiquidationManager...");
  const LiquidationManager = await hre.ethers.getContractFactory("LiquidationManager");
  const liquidationManager = await LiquidationManager.deploy(
    lendingPoolAddress,
    collateralManagerAddress,
    priceOracleAddress,
    myTokenAddress
  );
  await liquidationManager.waitForDeployment();
  const liquidationManagerAddress = await liquidationManager.getAddress();
  console.log("✓ LiquidationManager deployed to:", liquidationManagerAddress, "\n");

  // Set LiquidationManager address in CollateralManager and LendingPool
  console.log("Configuring LiquidationManager...");
  await collateralManager.setLiquidationManager(liquidationManagerAddress);
  console.log("✓ LiquidationManager address set in CollateralManager");
  
  await lendingPool.setLiquidationManager(liquidationManagerAddress);
  console.log("✓ LiquidationManager address set in LendingPool");
  
  // Add MyToken as liquidatable
  await liquidationManager.addLiquidatableToken(myTokenAddress);
  console.log("✓ MyToken added as liquidatable token\n");

  // Print deployment summary
  console.log("========================================");
  console.log("DEPLOYMENT SUMMARY");
  console.log("========================================");
  console.log("MyToken:             ", myTokenAddress);
  console.log("PriceOracle:         ", priceOracleAddress);
  console.log("CollateralManager:   ", collateralManagerAddress);
  console.log("LendingPool:         ", lendingPoolAddress);
  console.log("LiquidationManager:  ", liquidationManagerAddress);
  console.log("========================================\n");

  console.log("Deployment completed successfully!");
  console.log("\nNext steps:");
  console.log("1. Verify contracts on block explorer (if applicable)");
  console.log("2. Add additional collateral tokens (e.g., WETH)");
  console.log("3. Test the protocol with small amounts first");
  console.log("4. Set up monitoring for liquidations");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

