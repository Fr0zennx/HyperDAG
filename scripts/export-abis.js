const fs = require('fs');
const path = require('path');

// List of contracts to export
const contracts = [
  'MyToken',
  'PriceOracle',
  'CollateralManager',
  'LendingPool',
  'LiquidationManager'
];

// Ensure frontend/src/abis directory exists
const abisDir = path.join(__dirname, '../frontend/src/abis');
if (!fs.existsSync(abisDir)) {
  fs.mkdirSync(abisDir, { recursive: true });
  console.log('✓ Created abis directory');
}

console.log('\n📦 Exporting Contract ABIs...\n');

let successCount = 0;
let failCount = 0;

contracts.forEach(name => {
  try {
    const artifactPath = path.join(__dirname, `../artifacts/contracts/${name}.sol/${name}.json`);
    
    if (!fs.existsSync(artifactPath)) {
      console.error(`✗ ${name}: Artifact not found. Did you compile contracts?`);
      failCount++;
      return;
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const abi = JSON.stringify(artifact.abi, null, 2);
    
    const outputPath = path.join(abisDir, `${name}.json`);
    fs.writeFileSync(outputPath, abi);
    
    console.log(`✓ ${name} ABI exported (${artifact.abi.length} functions)`);
    successCount++;
  } catch (error) {
    console.error(`✗ ${name}: ${error.message}`);
    failCount++;
  }
});

console.log('\n' + '='.repeat(50));
console.log(`✓ Successfully exported: ${successCount}`);
if (failCount > 0) {
  console.log(`✗ Failed: ${failCount}`);
  console.log('\nMake sure to compile contracts first:');
  console.log('  npx hardhat compile');
}
console.log('='.repeat(50) + '\n');

if (successCount > 0) {
  console.log('📁 ABIs saved to: frontend/src/abis/\n');
}








