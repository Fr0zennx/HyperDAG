// Contract addresses by chain ID
export const CONTRACTS = {
  1337: { // Localhost Hardhat
    myToken: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    priceOracle: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    collateralManager: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    lendingPool: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
    liquidationManager: "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9",
    weth: "0x0165878A594ca255338adfa4d48449f69242Eb8F"
  },
  // BlockDAG - Update these after deployment
  // chainId: { ... }
  
  // Sepolia - Update these after deployment
  11155111: {
    myToken: "0x...",
    priceOracle: "0x...",
    collateralManager: "0x...",
    lendingPool: "0x...",
    liquidationManager: "0x...",
    weth: "0x..." // Sepolia WETH
  }
};

// Protocol constants
export const PROTOCOL_CONSTANTS = {
  MAX_LTV: 70, // 70%
  LIQUIDATION_THRESHOLD: 80, // 80%
  LIQUIDATION_BONUS: 10, // 10%
  BORROW_APY: 5, // 5%
  DEPOSIT_APY: 3, // 3%
};

// Network configurations
export const SUPPORTED_CHAINS = {
  LOCALHOST: 1337,
  SEPOLIA: 11155111,
  BLOCKDAG: 0 // Update with actual BlockDAG chainId
};

// Token decimals
export const TOKEN_DECIMALS = {
  MTK: 18,
  WETH: 18,
  ETH: 18
};

// Refresh intervals (ms)
export const REFRESH_INTERVALS = {
  BALANCES: 10000, // 10 seconds
  PROTOCOL_STATS: 15000, // 15 seconds
  POSITIONS: 12000 // 12 seconds
};

// Error messages mapping
export const ERROR_MESSAGES = {
  'Insufficient funds': 'You don\'t have enough tokens',
  'Unauthorized': 'Please approve tokens first',
  'Exceeds maximum LTV ratio': 'Borrow amount too high for your collateral',
  'Position is not liquidatable': 'This position is still healthy',
  'Insufficient collateral balance': 'Not enough collateral to withdraw',
  'Insufficient deposit balance': 'Not enough deposited balance',
  'No outstanding debt': 'You don\'t have any debt to repay',
  'Insufficient liquidity in pool': 'Not enough liquidity available',
  'user rejected transaction': 'Transaction was cancelled'
};

// Transaction types for tracking
export const TX_TYPES = {
  APPROVE: 'approve',
  DEPOSIT: 'deposit',
  WITHDRAW: 'withdraw',
  BORROW: 'borrow',
  REPAY: 'repay',
  DEPOSIT_COLLATERAL: 'depositCollateral',
  WITHDRAW_COLLATERAL: 'withdrawCollateral',
  LIQUIDATE: 'liquidate'
};


