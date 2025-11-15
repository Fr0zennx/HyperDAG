import { formatUnits, parseUnits } from 'ethers';

/**
 * Format token amount with decimals
 * @param {string|bigint} amount - Amount in wei
 * @param {number} decimals - Token decimals
 * @param {number} displayDecimals - Number of decimals to display
 * @returns {string}
 */
export const formatTokenAmount = (amount, decimals = 18, displayDecimals = 4) => {
  if (!amount) return '0';
  try {
    const formatted = formatUnits(amount, decimals);
    return parseFloat(formatted).toFixed(displayDecimals);
  } catch (error) {
    console.error('Error formatting token amount:', error);
    return '0';
  }
};

/**
 * Format USD amount
 * @param {string|number} amount
 * @returns {string}
 */
export const formatUSD = (amount) => {
  if (!amount) return '$0.00';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

/**
 * Format percentage
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export const formatPercentage = (value, decimals = 2) => {
  if (value === null || value === undefined) return '0%';
  return `${parseFloat(value).toFixed(decimals)}%`;
};

/**
 * Format address (short version)
 * @param {string} address
 * @param {number} chars - Number of characters to show on each side
 * @returns {string}
 */
export const formatAddress = (address, chars = 4) => {
  if (!address) return '';
  return `${address.substring(0, chars + 2)}...${address.substring(42 - chars)}`;
};

/**
 * Parse token amount to wei
 * @param {string} amount
 * @param {number} decimals
 * @returns {bigint}
 */
export const parseTokenAmount = (amount, decimals = 18) => {
  if (!amount || amount === '') return 0n;
  try {
    return parseUnits(amount, decimals);
  } catch (error) {
    console.error('Error parsing token amount:', error);
    return 0n;
  }
};

/**
 * Format large numbers with K, M, B suffixes
 * @param {number} num
 * @returns {string}
 */
export const formatCompactNumber = (num) => {
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
};

/**
 * Format time duration
 * @param {number} seconds
 * @returns {string}
 */
export const formatDuration = (seconds) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

/**
 * Format APY
 * @param {number} apy
 * @returns {string}
 */
export const formatAPY = (apy) => {
  return `${apy.toFixed(2)}% APY`;
};

/**
 * Validate numeric input
 * @param {string} value
 * @returns {boolean}
 */
export const isValidNumber = (value) => {
  return /^\d*\.?\d*$/.test(value);
};

/**
 * Get health factor color
 * @param {number} healthFactor
 * @returns {string}
 */
export const getHealthFactorColor = (healthFactor) => {
  if (healthFactor >= 100) return 'text-success';
  if (healthFactor >= 80) return 'text-warning';
  return 'text-danger';
};

/**
 * Get LTV color class
 * @param {number} ltv
 * @returns {string}
 */
export const getLTVColor = (ltv) => {
  if (ltv <= 50) return 'bg-success';
  if (ltv <= 70) return 'bg-warning';
  return 'bg-danger';
};


