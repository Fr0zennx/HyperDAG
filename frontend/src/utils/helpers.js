import { ERROR_MESSAGES } from './constants';

/**
 * Parse error message from contract
 * @param {Error} error
 * @returns {string}
 */
export const parseErrorMessage = (error) => {
  const errorString = error?.message || error?.toString() || '';
  
  // Check for known error patterns
  for (const [key, value] of Object.entries(ERROR_MESSAGES)) {
    if (errorString.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  // Check for revert reasons
  if (errorString.includes('revert')) {
    const revertMatch = errorString.match(/revert (.+?)(?:"|$)/);
    if (revertMatch) return revertMatch[1];
  }
  
  // User rejected transaction
  if (errorString.includes('user rejected') || errorString.includes('User denied')) {
    return 'Transaction was cancelled';
  }
  
  // Insufficient gas
  if (errorString.includes('insufficient funds for gas')) {
    return 'Insufficient ETH for gas fees';
  }
  
  // Default message
  return 'Transaction failed. Please try again.';
};

/**
 * Wait for transaction with retries
 * @param {Promise} txPromise
 * @param {number} maxRetries
 * @returns {Promise}
 */
export const waitForTransaction = async (txPromise, maxRetries = 3) => {
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      const tx = await txPromise;
      return await tx.wait();
    } catch (error) {
      retries++;
      if (retries >= maxRetries) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * retries));
    }
  }
};

/**
 * Calculate max borrowable amount
 * @param {bigint} collateralValue - In USD with 18 decimals
 * @param {bigint} currentDebt - In token wei
 * @param {number} maxLTV - Max LTV percentage
 * @returns {bigint}
 */
export const calculateMaxBorrow = (collateralValue, currentDebt, maxLTV = 70) => {
  const maxBorrowValue = (collateralValue * BigInt(maxLTV)) / 100n;
  const availableToBorrow = maxBorrowValue > currentDebt ? maxBorrowValue - currentDebt : 0n;
  return availableToBorrow;
};

/**
 * Calculate LTV ratio
 * @param {bigint} debt - Debt amount
 * @param {bigint} collateralValue - Collateral value
 * @returns {number}
 */
export const calculateLTV = (debt, collateralValue) => {
  if (!collateralValue || collateralValue === 0n) return 0;
  return Number((debt * 100n) / collateralValue);
};

/**
 * Calculate liquidation profit
 * @param {string} repayAmount - Amount to repay (formatted)
 * @param {number} bonus - Liquidation bonus percentage
 * @returns {string}
 */
export const calculateLiquidationProfit = (repayAmount, bonus = 10) => {
  const amount = parseFloat(repayAmount);
  return ((amount * bonus) / 100).toFixed(4);
};

/**
 * Debounce function
 * @param {Function} func
 * @param {number} wait
 * @returns {Function}
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Check if address is valid
 * @param {string} address
 * @returns {boolean}
 */
export const isValidAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

/**
 * Get contract addresses for current chain
 * @param {number} chainId
 * @param {object} contracts
 * @returns {object|null}
 */
export const getContractAddresses = (chainId, contracts) => {
  return contracts[chainId] || null;
};

/**
 * Calculate interest earned
 * @param {bigint} principal
 * @param {number} apy
 * @param {number} timeElapsed - in seconds
 * @returns {bigint}
 */
export const calculateInterest = (principal, apy, timeElapsed) => {
  const SECONDS_PER_YEAR = 31536000n;
  const interest = (principal * BigInt(apy * 100) * BigInt(timeElapsed)) / 
                   (SECONDS_PER_YEAR * 10000n);
  return interest;
};

/**
 * Sleep/delay function
 * @param {number} ms
 * @returns {Promise}
 */
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Copy to clipboard
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy:', error);
    return false;
  }
};

/**
 * Get explorer URL for transaction
 * @param {number} chainId
 * @param {string} txHash
 * @returns {string}
 */
export const getExplorerUrl = (chainId, txHash) => {
  const explorers = {
    1337: null, // Localhost has no explorer
    11155111: `https://sepolia.etherscan.io/tx/${txHash}`,
    // Add BlockDAG explorer when available
  };
  
  return explorers[chainId] || '#';
};


