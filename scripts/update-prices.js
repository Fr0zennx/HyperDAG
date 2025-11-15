const hre = require("hardhat");

/**
 * Script to update token prices in the oracle
 * Usage: npx hardhat run scripts/update-prices.js --network <network>
 */

// Update this address after deployment
const PRICE_ORACLE_ADDRESS = "YOUR_PRICE_ORACLE_ADDRESS";

// Define token addresses and their new prices
const PRICE_UPDATES = [
  {
    token: "0x...", // MyToken address
    price: hre.ethers.parseEther("1"), // $1
    symbol: "MTK"
  },
  {
    token: "0x...", // WETH address
    price: hre.ethers.parseEther("2000"), // $2000
    symbol: "WETH"
  }
  // Add more tokens as needed
];

async function main() {
  console.log("=== Updating Oracle Prices ===\n");

  const [owner] = await hre.ethers.getSigners();
  console.log("Updating prices from account:", owner.address);
  console.log("Oracle address:", PRICE_ORACLE_ADDRESS, "\n");

  // Get PriceOracle contract
  const priceOracle = await hre.ethers.getContractAt("PriceOracle", PRICE_ORACLE_ADDRESS);

  // Update each price
  for (const update of PRICE_UPDATES) {
    try {
      console.log(`Updating ${update.symbol}...`);
      console.log(`  Token: ${update.token}`);
      console.log(`  New Price: $${hre.ethers.formatEther(update.price)}`);
      
      const tx = await priceOracle.setPrice(update.token, update.price);
      await tx.wait();
      
      // Verify the update
      const newPrice = await priceOracle.getPrice(update.token);
      console.log(`  ✓ Confirmed: $${hre.ethers.formatEther(newPrice)}\n`);
    } catch (error) {
      console.error(`  ✗ Failed to update ${update.symbol}:`, error.message, "\n");
    }
  }

  console.log("Price update completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

