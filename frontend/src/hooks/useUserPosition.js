import { useAccount } from 'wagmi';
import { useLendingPool } from './useLendingPool';
import { useCollateralManager } from './useCollateralManager';
import { usePriceOracle } from './usePriceOracle';
import { PROTOCOL_CONSTANTS } from '../utils/constants';

/**
 * Hook for calculating and tracking user's position
 * Provides health factor, LTV, borrowing power, etc.
 */
export const useUserPosition = () => {
  const { address, isConnected } = useAccount();
  
  // Get user data from contracts
  const { 
    currentDeposit, 
    currentDebt,
    currentDepositRaw,
    currentDebtRaw,
    refetchDeposit,
    refetchDebt,
  } = useLendingPool();
  
  const { 
    collateralBalance,
    collateralValue,
    collateralBalanceRaw,
    collateralValueRaw,
    refetchCollateral,
    refetchValue,
  } = useCollateralManager();
  
  const { 
    mtkPrice, 
    wethPrice,
    mtkPriceRaw,
    wethPriceRaw,
    calculateValueInUSD 
  } = usePriceOracle();

  // Calculate total position value in USD
  const calculateTotalValue = () => {
    try {
      const depositValue = calculateValueInUSD(currentDeposit, 'mtk');
      const collateralValueUSD = calculateValueInUSD(collateralBalance, 'weth');
      return depositValue + collateralValueUSD;
    } catch {
      return 0;
    }
  };

  // Calculate debt value in USD
  const calculateDebtValue = () => {
    try {
      return calculateValueInUSD(currentDebt, 'mtk');
    } catch {
      return 0;
    }
  };

  // Calculate Loan-to-Value (LTV) ratio
  const calculateLTV = () => {
    try {
      if (!collateralValueRaw || collateralValueRaw === 0n) return 0;
      if (!currentDebtRaw || currentDebtRaw === 0n) return 0;
      
      // LTV = (Debt Value / Collateral Value) * 100
      const debtValue = calculateValueInUSD(currentDebt, 'mtk');
      const collateralValueUSD = parseFloat(collateralValue);
      
      if (collateralValueUSD === 0) return 0;
      
      const ltv = (debtValue / collateralValueUSD) * 100;
      return Math.min(ltv, 100); // Cap at 100%
    } catch {
      return 0;
    }
  };

  // Calculate Health Factor
  const calculateHealthFactor = () => {
    try {
      if (!currentDebtRaw || currentDebtRaw === 0n) return Infinity; // No debt = infinite health
      if (!collateralValueRaw || collateralValueRaw === 0n) return 0; // No collateral = no health
      
      const collateralValueUSD = parseFloat(collateralValue);
      const debtValue = calculateValueInUSD(currentDebt, 'mtk');
      
      if (debtValue === 0) return Infinity;
      
      // Health Factor = (Collateral Value * Liquidation Threshold) / Debt Value
      const liquidationThreshold = PROTOCOL_CONSTANTS.LIQUIDATION_THRESHOLD / 100;
      const healthFactor = (collateralValueUSD * liquidationThreshold) / debtValue;
      
      return healthFactor;
    } catch {
      return 0;
    }
  };

  // Calculate maximum borrowable amount
  const calculateMaxBorrow = () => {
    try {
      if (!collateralValueRaw || collateralValueRaw === 0n) return 0;
      
      const collateralValueUSD = parseFloat(collateralValue);
      const maxLTV = PROTOCOL_CONSTANTS.MAX_LTV / 100;
      const currentDebtValue = calculateValueInUSD(currentDebt, 'mtk');
      
      // Max Borrow = (Collateral Value * Max LTV) - Current Debt
      const maxBorrowUSD = (collateralValueUSD * maxLTV) - currentDebtValue;
      
      // Convert USD to MTK
      const mtkPriceNum = parseFloat(mtkPrice);
      if (mtkPriceNum === 0) return 0;
      
      return Math.max(maxBorrowUSD / mtkPriceNum, 0);
    } catch {
      return 0;
    }
  };

  // Calculate borrowing power remaining (percentage)
  const calculateBorrowingPower = () => {
    try {
      const maxBorrow = calculateMaxBorrow();
      const currentDebtValue = calculateValueInUSD(currentDebt, 'mtk');
      const mtkPriceNum = parseFloat(mtkPrice);
      
      if (mtkPriceNum === 0) return 0;
      
      const totalBorrowingPower = maxBorrow + (currentDebtValue / mtkPriceNum);
      
      if (totalBorrowingPower === 0) return 0;
      
      return (maxBorrow / totalBorrowingPower) * 100;
    } catch {
      return 0;
    }
  };

  // Check if position is at risk (health factor < 1.2)
  const isAtRisk = () => {
    const healthFactor = calculateHealthFactor();
    return healthFactor !== Infinity && healthFactor < 1.2;
  };

  // Check if position is liquidatable (health factor < 1.0)
  const isLiquidatable = () => {
    const healthFactor = calculateHealthFactor();
    return healthFactor !== Infinity && healthFactor < 1.0;
  };

  // Get health factor status
  const getHealthFactorStatus = () => {
    const healthFactor = calculateHealthFactor();
    
    if (healthFactor === Infinity) return { status: 'safe', color: 'text-success', label: 'No Debt' };
    if (healthFactor >= 1.5) return { status: 'safe', color: 'text-success', label: 'Healthy' };
    if (healthFactor >= 1.2) return { status: 'warning', color: 'text-warning', label: 'Moderate' };
    if (healthFactor >= 1.0) return { status: 'danger', color: 'text-orange-500', label: 'At Risk' };
    return { status: 'critical', color: 'text-danger', label: 'Liquidatable' };
  };

  // Get LTV status
  const getLTVStatus = () => {
    const ltv = calculateLTV();
    const maxLTV = PROTOCOL_CONSTANTS.MAX_LTV;
    
    if (ltv === 0) return { status: 'none', color: 'text-gray-400', label: 'No Position' };
    if (ltv <= maxLTV * 0.7) return { status: 'safe', color: 'text-success', label: 'Safe' };
    if (ltv <= maxLTV * 0.85) return { status: 'warning', color: 'text-warning', label: 'Moderate' };
    if (ltv <= maxLTV) return { status: 'danger', color: 'text-orange-500', label: 'High' };
    return { status: 'critical', color: 'text-danger', label: 'Critical' };
  };

  // Refetch all position data
  const refetchPosition = () => {
    refetchDeposit();
    refetchDebt();
    refetchCollateral();
    refetchValue();
  };

  return {
    // Basic position data
    deposit: currentDeposit,
    debt: currentDebt,
    collateral: collateralBalance,
    
    // Calculated metrics
    totalValue: calculateTotalValue(),
    debtValue: calculateDebtValue(),
    ltv: calculateLTV(),
    healthFactor: calculateHealthFactor(),
    maxBorrow: calculateMaxBorrow(),
    borrowingPower: calculateBorrowingPower(),
    
    // Status checks
    isAtRisk: isAtRisk(),
    isLiquidatable: isLiquidatable(),
    hasPosition: parseFloat(currentDeposit) > 0 || parseFloat(collateralBalance) > 0,
    hasDebt: parseFloat(currentDebt) > 0,
    
    // Status helpers
    healthFactorStatus: getHealthFactorStatus(),
    ltvStatus: getLTVStatus(),
    
    // Protocol limits
    maxLTV: PROTOCOL_CONSTANTS.MAX_LTV,
    liquidationThreshold: PROTOCOL_CONSTANTS.LIQUIDATION_THRESHOLD,
    
    // Refetch function
    refetchPosition,
    
    // Connection status
    isConnected,
  };
};

