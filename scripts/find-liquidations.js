const hre = require("hardhat");

/**
 * Script to find liquidatable positions
 * Useful for running a liquidation bot
 */

const ADDRESSES = {
  lendingPool: "YOUR_LENDING_POOL_ADDRESS",
  liquidationManager: "YOUR_LIQUIDATION_MANAGER_ADDRESS",
};

// List of borrowers to check (in production, you'd get this from events)
const BORROWERS_TO_CHECK = [
  // Add borrower addresses here
  // "0x...",
];

async function findLiquidations() {
  console.log("=== Scanning for Liquidatable Positions ===\n");

  const liquidationManager = await hre.ethers.getContractAt(
    "LiquidationManager",
    ADDRESSES.liquidationManager
  );
  const lendingPool = await hre.ethers.getContractAt(
    "LendingPool",
    ADDRESSES.lendingPool
  );

  const liquidatablePositions = [];

  for (const borrower of BORROWERS_TO_CHECK) {
    try {
      // Check if borrower has debt
      const debt = await lendingPool.getCurrentDebt(borrower);
      
      if (debt === 0n) {
        continue; // Skip borrowers with no debt
      }

      // Check if liquidatable
      const isLiquidatable = await liquidationManager.isLiquidatable(borrower);
      
      if (isLiquidatable) {
        const ltv = await liquidationManager.getCurrentLTV(borrower);
        const healthFactor = await liquidationManager.getHealthFactor(borrower);

        liquidatablePositions.push({
          borrower,
          debt: hre.ethers.formatEther(debt),
          ltv: ltv.toString(),
          healthFactor: healthFactor.toString()
        });

        console.log("🚨 Liquidatable Position Found!");
        console.log(`  Borrower: ${borrower}`);
        console.log(`  Debt: ${hre.ethers.formatEther(debt)} MTK`);
        console.log(`  LTV: ${ltv}%`);
        console.log(`  Health Factor: ${healthFactor}\n`);
      }
    } catch (error) {
      console.error(`Error checking ${borrower}:`, error.message);
    }
  }

  if (liquidatablePositions.length === 0) {
    console.log("✓ No liquidatable positions found\n");
  } else {
    console.log(`Found ${liquidatablePositions.length} liquidatable position(s)\n`);
  }

  return liquidatablePositions;
}

async function main() {
  if (BORROWERS_TO_CHECK.length === 0) {
    console.log("⚠️  No borrowers configured to check");
    console.log("Add borrower addresses to BORROWERS_TO_CHECK array in the script\n");
    console.log("To get all borrowers, you can:");
    console.log("1. Query Borrow events from LendingPool");
    console.log("2. Maintain an off-chain database of borrowers");
    console.log("3. Use a subgraph to index protocol data");
    return;
  }

  await findLiquidations();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

