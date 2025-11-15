import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import LiquidationManagerABI from '../abis/LiquidationManager.json';

/**
 * Hook for interacting with LiquidationManager contract
 * Handles checking liquidatable positions and executing liquidations
 */
export const useLiquidation = () => {
  const { address, chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.liquidationManager;

  // Check if a specific user position is liquidatable
  const useIsLiquidatable = (userAddress) => {
    const { 
      data: isLiquidatable,
      refetch: refetchIsLiquidatable,
      isLoading 
    } = useReadContract({
      address: contractAddress,
      abi: LiquidationManagerABI,
      functionName: 'isLiquidatable',
      args: [userAddress],
      enabled: !!userAddress && !!contractAddress,
    });

    return {
      isLiquidatable: isLiquidatable || false,
      refetch: refetchIsLiquidatable,
      isLoading,
    };
  };

  // Get health factor for a user
  const useHealthFactor = (userAddress) => {
    const { 
      data: healthFactor,
      refetch: refetchHealthFactor,
      isLoading 
    } = useReadContract({
      address: contractAddress,
      abi: LiquidationManagerABI,
      functionName: 'calculateHealthFactor',
      args: [userAddress],
      enabled: !!userAddress && !!contractAddress,
    });

    return {
      healthFactor: healthFactor ? Number(healthFactor) / 100 : 0, // Convert from basis points
      healthFactorRaw: healthFactor || 0n,
      refetch: refetchHealthFactor,
      isLoading,
    };
  };

  // Get liquidation bonus percentage
  const { data: liquidationBonus } = useReadContract({
    address: contractAddress,
    abi: LiquidationManagerABI,
    functionName: 'getLiquidationBonus',
    enabled: !!contractAddress,
  });

  // Get liquidation threshold
  const { data: liquidationThreshold } = useReadContract({
    address: contractAddress,
    abi: LiquidationManagerABI,
    functionName: 'getLiquidationThreshold',
    enabled: !!contractAddress,
  });

  // Get total liquidations count
  const { 
    data: totalLiquidations,
    refetch: refetchTotalLiquidations 
  } = useReadContract({
    address: contractAddress,
    abi: LiquidationManagerABI,
    functionName: 'getTotalLiquidations',
    enabled: !!contractAddress,
  });

  // Write contract hook
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Liquidate a user's position
  const liquidate = async (userAddress, repayAmount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!userAddress) throw new Error('User address required');
    if (!repayAmount || parseFloat(repayAmount) <= 0) throw new Error('Invalid repay amount');
    
    return writeContract({
      address: contractAddress,
      abi: LiquidationManagerABI,
      functionName: 'liquidate',
      args: [userAddress, parseEther(repayAmount.toString())],
    });
  };

  // Calculate liquidation profit
  const calculateLiquidationProfit = (debtAmount) => {
    if (!liquidationBonus || !debtAmount) return '0';
    try {
      const debt = parseFloat(debtAmount);
      const bonus = Number(liquidationBonus) / 100; // Convert from basis points
      return (debt * bonus / 100).toFixed(4);
    } catch {
      return '0';
    }
  };

  // Calculate max liquidation amount (typically 50% of debt)
  const calculateMaxLiquidation = (totalDebt) => {
    if (!totalDebt) return '0';
    try {
      const debt = parseFloat(totalDebt);
      return (debt * 0.5).toFixed(4); // Max 50% can be liquidated at once
    } catch {
      return '0';
    }
  };

  return {
    // Contract address
    contractAddress,
    
    // Hooks for checking positions
    useIsLiquidatable,
    useHealthFactor,
    
    // Protocol parameters
    liquidationBonus: liquidationBonus ? Number(liquidationBonus) / 100 : 10, // Default 10%
    liquidationThreshold: liquidationThreshold ? Number(liquidationThreshold) / 100 : 80, // Default 80%
    totalLiquidations: totalLiquidations ? Number(totalLiquidations) : 0,
    
    // Helper functions
    calculateLiquidationProfit,
    calculateMaxLiquidation,
    
    // Write functions
    liquidate,
    
    // States
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash,
    
    // Refetch functions
    refetchTotalLiquidations,
  };
};

