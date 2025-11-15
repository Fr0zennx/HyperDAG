const hre = require("hardhat");

/**
 * Example script demonstrating full protocol usage
 * This shows: deposit, collateral, borrow, repay, and liquidation scenarios
 */
async function main() {
  console.log("=== Lending-Borrowing Protocol Example Usage ===\n");

  // Get signers
  const [owner, depositor, borrower, liquidator] = await hre.ethers.getSigners();
  
  console.log("Accounts:");
  console.log("Owner:      ", owner.address);
  console.log("Depositor:  ", depositor.address);
  console.log("Borrower:   ", borrower.address);
  console.log("Liquidator: ", liquidator.address, "\n");

  // Deploy contracts (in practice, use already deployed addresses)
  console.log("Deploying contracts...");
  
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const myToken = await MyToken.deploy();
  await myToken.waitForDeployment();
  
  const MockWETH = await hre.ethers.getContractFactory("MockWETH");
  const weth = await MockWETH.deploy();
  await weth.waitForDeployment();
  
  const PriceOracle = await hre.ethers.getContractFactory("PriceOracle");
  const priceOracle = await PriceOracle.deploy();
  await priceOracle.waitForDeployment();
  
  const CollateralManager = await hre.ethers.getContractFactory("CollateralManager");
  const collateralManager = await CollateralManager.deploy(await priceOracle.getAddress());
  await collateralManager.waitForDeployment();
  
  const LendingPool = await hre.ethers.getContractFactory("LendingPool");
  const lendingPool = await LendingPool.deploy(
    await myToken.getAddress(),
    await collateralManager.getAddress(),
    await priceOracle.getAddress()
  );
  await lendingPool.waitForDeployment();
  
  const LiquidationManager = await hre.ethers.getContractFactory("LiquidationManager");
  const liquidationManager = await LiquidationManager.deploy(
    await lendingPool.getAddress(),
    await collateralManager.getAddress(),
    await priceOracle.getAddress(),
    await myToken.getAddress()
  );
  await liquidationManager.waitForDeployment();
  
  console.log("✓ Contracts deployed\n");

  // Setup
  console.log("Setting up protocol...");
  await priceOracle.setPrice(await myToken.getAddress(), hre.ethers.parseEther("1")); // $1
  await priceOracle.setPrice(await weth.getAddress(), hre.ethers.parseEther("2000")); // $2000
  await collateralManager.setLendingPool(await lendingPool.getAddress());
  await collateralManager.setLiquidationManager(await liquidationManager.getAddress());
  await lendingPool.setLiquidationManager(await liquidationManager.getAddress());
  await collateralManager.addSupportedToken(await myToken.getAddress());
  await collateralManager.addSupportedToken(await weth.getAddress());
  await liquidationManager.addLiquidatableToken(await myToken.getAddress());
  await liquidationManager.addLiquidatableToken(await weth.getAddress());
  console.log("✓ Protocol configured\n");

  // Distribute tokens
  console.log("Distributing tokens...");
  const mintAmount = hre.ethers.parseEther("10000");
  await myToken.mint(depositor.address, mintAmount);
  await myToken.mint(borrower.address, hre.ethers.parseEther("1000"));
  await myToken.mint(liquidator.address, mintAmount);
  await weth.mint(borrower.address, hre.ethers.parseEther("10"));
  console.log("✓ Tokens distributed\n");

  // ========================================
  // Scenario 1: Depositor provides liquidity
  // ========================================
  console.log("=== Scenario 1: Liquidity Provider ===");
  const depositAmount = hre.ethers.parseEther("5000");
  await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
  await lendingPool.connect(depositor).deposit(depositAmount);
  console.log(`✓ Depositor provided ${hre.ethers.formatEther(depositAmount)} MTK liquidity\n`);

  // ========================================
  // Scenario 2: Borrower deposits collateral and borrows
  // ========================================
  console.log("=== Scenario 2: Borrower ===");
  
  // Deposit WETH as collateral
  const wethCollateral = hre.ethers.parseEther("2"); // 2 WETH = $4000
  await weth.connect(borrower).approve(await collateralManager.getAddress(), wethCollateral);
  await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), wethCollateral);
  console.log(`✓ Borrower deposited ${hre.ethers.formatEther(wethCollateral)} WETH as collateral`);
  
  // Check collateral value
  const tokens = [await weth.getAddress()];
  const collateralValue = await collateralManager.calculateCollateralValueForTokens(borrower.address, tokens);
  console.log(`  Collateral value: $${hre.ethers.formatEther(collateralValue)}`);
  
  // Borrow MTK (70% LTV = $2800 worth)
  const borrowAmount = hre.ethers.parseEther("2800");
  await lendingPool.connect(borrower).borrow(borrowAmount);
  console.log(`✓ Borrower borrowed ${hre.ethers.formatEther(borrowAmount)} MTK`);
  
  const debt = await lendingPool.getCurrentDebt(borrower.address);
  console.log(`  Current debt: ${hre.ethers.formatEther(debt)} MTK\n`);

  // ========================================
  // Scenario 3: Wait for interest to accrue
  // ========================================
  console.log("=== Scenario 3: Interest Accrual ===");
  console.log("Simulating 30 days passing...");
  await hre.network.provider.send("evm_increaseTime", [30 * 24 * 60 * 60]); // 30 days
  await hre.network.provider.send("evm_mine");
  
  const debtAfterInterest = await lendingPool.getCurrentDebt(borrower.address);
  const interest = debtAfterInterest - debt;
  console.log(`✓ New debt after 30 days: ${hre.ethers.formatEther(debtAfterInterest)} MTK`);
  console.log(`  Interest accrued: ${hre.ethers.formatEther(interest)} MTK\n`);

  // ========================================
  // Scenario 4: Borrower repays part of loan
  // ========================================
  console.log("=== Scenario 4: Partial Repayment ===");
  const repayAmount = hre.ethers.parseEther("1000");
  await myToken.connect(borrower).approve(await lendingPool.getAddress(), repayAmount);
  await lendingPool.connect(borrower).repay(repayAmount);
  console.log(`✓ Borrower repaid ${hre.ethers.formatEther(repayAmount)} MTK`);
  
  const remainingDebt = await lendingPool.getCurrentDebt(borrower.address);
  console.log(`  Remaining debt: ${hre.ethers.formatEther(remainingDebt)} MTK\n`);

  // ========================================
  // Scenario 5: Price drops, position becomes liquidatable
  // ========================================
  console.log("=== Scenario 5: Liquidation ===");
  console.log("Simulating WETH price drop from $2000 to $1100...");
  await priceOracle.setPrice(await weth.getAddress(), hre.ethers.parseEther("1100"));
  
  const isLiquidatable = await liquidationManager.isLiquidatable(borrower.address);
  console.log(`✓ Position liquidatable: ${isLiquidatable}`);
  
  if (isLiquidatable) {
    const healthFactor = await liquidationManager.getHealthFactor(borrower.address);
    console.log(`  Health factor: ${healthFactor.toString()}`);
    
    // Liquidator liquidates position
    const liquidateAmount = hre.ethers.parseEther("500");
    await myToken.connect(liquidator).approve(await liquidationManager.getAddress(), liquidateAmount);
    
    const liquidatorWethBefore = await weth.balanceOf(liquidator.address);
    await liquidationManager.connect(liquidator).liquidate(
      borrower.address,
      liquidateAmount,
      await weth.getAddress()
    );
    const liquidatorWethAfter = await weth.balanceOf(liquidator.address);
    const seized = liquidatorWethAfter - liquidatorWethBefore;
    
    console.log(`✓ Liquidator repaid ${hre.ethers.formatEther(liquidateAmount)} MTK`);
    console.log(`  Liquidator received ${hre.ethers.formatEther(seized)} WETH (with 10% bonus)`);
    
    const finalDebt = await lendingPool.getCurrentDebt(borrower.address);
    console.log(`  Borrower's new debt: ${hre.ethers.formatEther(finalDebt)} MTK\n`);
  }

  // ========================================
  // Scenario 6: Depositor withdraws with interest
  // ========================================
  console.log("=== Scenario 6: Liquidity Provider Withdrawal ===");
  const depositorBalance = await lendingPool.getCurrentDeposit(depositor.address);
  console.log(`Depositor's balance (with interest): ${hre.ethers.formatEther(depositorBalance)} MTK`);
  
  const withdrawAmount = hre.ethers.parseEther("1000");
  await lendingPool.connect(depositor).withdraw(withdrawAmount);
  console.log(`✓ Depositor withdrew ${hre.ethers.formatEther(withdrawAmount)} MTK\n`);

  // Summary
  console.log("=== Summary ===");
  const poolLiquidity = await lendingPool.getAvailableLiquidity();
  const utilization = await lendingPool.getUtilizationRate();
  console.log(`Pool liquidity: ${hre.ethers.formatEther(poolLiquidity)} MTK`);
  console.log(`Utilization rate: ${utilization.toString() / 100}%`);
  console.log("\n✓ Example usage completed successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

