const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Lending-Borrowing Protocol", function () {
  let myToken, weth, priceOracle, collateralManager, lendingPool, liquidationManager;
  let owner, depositor, borrower, liquidator;

  beforeEach(async function () {
    [owner, depositor, borrower, liquidator] = await ethers.getSigners();

    // Deploy MyToken
    const MyToken = await ethers.getContractFactory("MyToken");
    myToken = await MyToken.deploy();

    // Deploy MockWETH
    const MockWETH = await ethers.getContractFactory("MockWETH");
    weth = await MockWETH.deploy();

    // Deploy PriceOracle
    const PriceOracle = await ethers.getContractFactory("PriceOracle");
    priceOracle = await PriceOracle.deploy();

    // Deploy CollateralManager
    const CollateralManager = await ethers.getContractFactory("CollateralManager");
    collateralManager = await CollateralManager.deploy(await priceOracle.getAddress());

    // Deploy LendingPool
    const LendingPool = await ethers.getContractFactory("LendingPool");
    lendingPool = await LendingPool.deploy(
      await myToken.getAddress(),
      await collateralManager.getAddress(),
      await priceOracle.getAddress()
    );

    // Deploy LiquidationManager
    const LiquidationManager = await ethers.getContractFactory("LiquidationManager");
    liquidationManager = await LiquidationManager.deploy(
      await lendingPool.getAddress(),
      await collateralManager.getAddress(),
      await priceOracle.getAddress(),
      await myToken.getAddress()
    );

    // Setup
    await priceOracle.setPrice(await myToken.getAddress(), ethers.parseEther("1"));
    await priceOracle.setPrice(await weth.getAddress(), ethers.parseEther("2000"));
    await collateralManager.setLendingPool(await lendingPool.getAddress());
    await collateralManager.setLiquidationManager(await liquidationManager.getAddress());
    await lendingPool.setLiquidationManager(await liquidationManager.getAddress());
    await collateralManager.addSupportedToken(await myToken.getAddress());
    await collateralManager.addSupportedToken(await weth.getAddress());
    await liquidationManager.addLiquidatableToken(await weth.getAddress());

    // Distribute tokens
    await myToken.mint(depositor.address, ethers.parseEther("10000"));
    await myToken.mint(borrower.address, ethers.parseEther("1000"));
    await myToken.mint(liquidator.address, ethers.parseEther("10000"));
    await weth.mint(borrower.address, ethers.parseEther("10"));
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await myToken.name()).to.equal("MyToken");
      expect(await myToken.symbol()).to.equal("MTK");
    });

    it("Should have correct initial configuration", async function () {
      expect(await lendingPool.borrowInterestRate()).to.equal(500);
      expect(await lendingPool.depositInterestRate()).to.equal(300);
      expect(await collateralManager.MAX_LTV_PERCENT()).to.equal(70);
    });
  });

  describe("PriceOracle", function () {
    it("Should set and get prices correctly", async function () {
      const price = await priceOracle.getPrice(await myToken.getAddress());
      expect(price).to.equal(ethers.parseEther("1"));
    });

    it("Should revert when getting price for unset token", async function () {
      const randomAddress = "0x0000000000000000000000000000000000000001";
      await expect(priceOracle.getPrice(randomAddress))
        .to.be.revertedWith("Price not set for this token");
    });
  });

  describe("Liquidity Provision", function () {
    it("Should allow deposits", async function () {
      const depositAmount = ethers.parseEther("1000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      expect(await lendingPool.deposits(depositor.address)).to.equal(depositAmount);
      expect(await lendingPool.totalDeposits()).to.equal(depositAmount);
    });

    it("Should allow withdrawals", async function () {
      const depositAmount = ethers.parseEther("1000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      const withdrawAmount = ethers.parseEther("500");
      await lendingPool.connect(depositor).withdraw(withdrawAmount);

      expect(await lendingPool.deposits(depositor.address)).to.equal(depositAmount - withdrawAmount);
    });

    it("Should revert withdrawal if insufficient balance", async function () {
      const withdrawAmount = ethers.parseEther("500");
      await expect(lendingPool.connect(depositor).withdraw(withdrawAmount))
        .to.be.revertedWith("Insufficient deposit balance");
    });
  });

  describe("Collateral Management", function () {
    it("Should allow collateral deposits", async function () {
      const collateralAmount = ethers.parseEther("1");
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      expect(await collateralManager.collateralBalances(borrower.address, await weth.getAddress()))
        .to.equal(collateralAmount);
    });

    it("Should calculate collateral value correctly", async function () {
      const collateralAmount = ethers.parseEther("2"); // 2 WETH = $4000
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      const collateralValue = await collateralManager.getCollateralValue(borrower.address);
      expect(collateralValue).to.equal(ethers.parseEther("4000"));
    });

    it("Should allow collateral withdrawals if no debt", async function () {
      const collateralAmount = ethers.parseEther("1");
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      const withdrawAmount = ethers.parseEther("0.5");
      await collateralManager.connect(borrower).withdrawCollateral(await weth.getAddress(), withdrawAmount);

      expect(await collateralManager.collateralBalances(borrower.address, await weth.getAddress()))
        .to.equal(ethers.parseEther("0.5"));
    });
  });

  describe("Borrowing", function () {
    beforeEach(async function () {
      // Provide liquidity
      const depositAmount = ethers.parseEther("5000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      // Deposit collateral
      const collateralAmount = ethers.parseEther("2"); // 2 WETH = $4000
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);
    });

    it("Should allow borrowing with sufficient collateral", async function () {
      const borrowAmount = ethers.parseEther("2000"); // 50% LTV
      await lendingPool.connect(borrower).borrow(borrowAmount);

      expect(await lendingPool.borrows(borrower.address)).to.equal(borrowAmount);
    });

    it("Should revert borrowing if exceeds LTV", async function () {
      const borrowAmount = ethers.parseEther("3000"); // 75% LTV (exceeds 70%)
      await expect(lendingPool.connect(borrower).borrow(borrowAmount))
        .to.be.revertedWith("Exceeds maximum LTV ratio");
    });

    it("Should revert borrowing without collateral", async function () {
      const borrowAmount = ethers.parseEther("1000");
      await expect(lendingPool.connect(depositor).borrow(borrowAmount))
        .to.be.revertedWith("No collateral deposited");
    });

    it("Should accrue interest on borrows", async function () {
      const borrowAmount = ethers.parseEther("1000");
      await lendingPool.connect(borrower).borrow(borrowAmount);

      // Advance time by 365 days
      await time.increase(365 * 24 * 60 * 60);

      const debt = await lendingPool.getCurrentDebt(borrower.address);
      const expectedInterest = ethers.parseEther("50"); // 5% of 1000
      
      // Allow 1% margin for rounding
      expect(debt).to.be.closeTo(borrowAmount + expectedInterest, ethers.parseEther("10"));
    });
  });

  describe("Repayment", function () {
    beforeEach(async function () {
      // Setup: provide liquidity, deposit collateral, and borrow
      const depositAmount = ethers.parseEther("5000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      const collateralAmount = ethers.parseEther("2");
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      const borrowAmount = ethers.parseEther("2000");
      await lendingPool.connect(borrower).borrow(borrowAmount);
    });

    it("Should allow repayment", async function () {
      const repayAmount = ethers.parseEther("1000");
      await myToken.connect(borrower).approve(await lendingPool.getAddress(), repayAmount);
      await lendingPool.connect(borrower).repay(repayAmount);

      const remainingDebt = await lendingPool.getCurrentDebt(borrower.address);
      expect(remainingDebt).to.be.closeTo(ethers.parseEther("1000"), ethers.parseEther("1"));
    });

    it("Should allow full repayment", async function () {
      const debt = await lendingPool.getCurrentDebt(borrower.address);
      await myToken.connect(borrower).approve(await lendingPool.getAddress(), debt);
      await lendingPool.connect(borrower).repay(debt);

      expect(await lendingPool.borrows(borrower.address)).to.equal(0);
    });
  });

  describe("Liquidation", function () {
    beforeEach(async function () {
      // Setup: provide liquidity, deposit collateral, and borrow
      const depositAmount = ethers.parseEther("5000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      const collateralAmount = ethers.parseEther("2"); // 2 WETH = $4000
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      const borrowAmount = ethers.parseEther("2800"); // 70% LTV
      await lendingPool.connect(borrower).borrow(borrowAmount);
    });

    it("Should not be liquidatable at healthy LTV", async function () {
      const isLiquidatable = await liquidationManager.isLiquidatable(borrower.address);
      expect(isLiquidatable).to.be.false;
    });

    it("Should be liquidatable when price drops", async function () {
      // Drop WETH price from $2000 to $1100 (collateral = $2200, debt = $2800+, LTV > 80%)
      await priceOracle.setPrice(await weth.getAddress(), ethers.parseEther("1100"));

      const isLiquidatable = await liquidationManager.isLiquidatable(borrower.address);
      expect(isLiquidatable).to.be.true;
    });

    it("Should allow liquidation with bonus", async function () {
      // Drop price to make position liquidatable
      await priceOracle.setPrice(await weth.getAddress(), ethers.parseEther("1100"));

      const liquidateAmount = ethers.parseEther("500");
      await myToken.connect(liquidator).approve(await liquidationManager.getAddress(), liquidateAmount);

      const wethBefore = await weth.balanceOf(liquidator.address);
      await liquidationManager.connect(liquidator).liquidate(
        borrower.address,
        liquidateAmount,
        await weth.getAddress()
      );
      const wethAfter = await weth.balanceOf(liquidator.address);

      // Liquidator should receive collateral with 10% bonus
      expect(wethAfter).to.be.gt(wethBefore);
    });
  });

  describe("Interest Calculation", function () {
    it("Should calculate borrow interest correctly", async function () {
      const depositAmount = ethers.parseEther("5000");
      await myToken.connect(depositor).approve(await lendingPool.getAddress(), depositAmount);
      await lendingPool.connect(depositor).deposit(depositAmount);

      const collateralAmount = ethers.parseEther("2");
      await weth.connect(borrower).approve(await collateralManager.getAddress(), collateralAmount);
      await collateralManager.connect(borrower).depositCollateral(await weth.getAddress(), collateralAmount);

      const borrowAmount = ethers.parseEther("1000");
      await lendingPool.connect(borrower).borrow(borrowAmount);

      // Advance time by 30 days
      await time.increase(30 * 24 * 60 * 60);

      const interest = await lendingPool.calculateBorrowInterest(borrower.address);
      const expectedInterest = ethers.parseEther("4.1095890"); // ~1000 * 0.05 * (30/365)
      
      expect(interest).to.be.closeTo(expectedInterest, ethers.parseEther("0.1"));
    });
  });

  describe("Access Control", function () {
    it("Should only allow owner to set prices", async function () {
      await expect(
        priceOracle.connect(borrower).setPrice(await myToken.getAddress(), ethers.parseEther("2"))
      ).to.be.reverted;
    });

    it("Should only allow owner to add supported tokens", async function () {
      const randomToken = "0x0000000000000000000000000000000000000001";
      await expect(
        collateralManager.connect(borrower).addSupportedToken(randomToken)
      ).to.be.reverted;
    });
  });
});

