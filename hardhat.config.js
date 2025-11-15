require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.27",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      evmVersion: "cancun",
    },
  },
  networks: {
    hardhat: {
      chainId: 1337
    },
     //Add BlockDAG network configuration here when available
     blockdag: {
       url: "​https://rpc.awakening.bdagscan.com",
       accounts: ["289c2bd7a4364ceaff3eed5547810969d5f28d4ddbe258f0a9a12d3f899a8aa2"]
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};

