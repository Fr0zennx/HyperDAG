import { useReadContract } from 'wagmi';
import { formatEther } from 'ethers';
import { CONTRACTS, PROTOCOL_CONSTANTS } from '../utils/constants';
import { useAccount } from 'wagmi';
import LendingPoolABI from '../abis/LendingPool.json';
import CollateralManagerABI from '../abis/CollateralManager.json';
import PriceOracleABI from '../abis/PriceOracle.json';

/**
 * Hook for reading protocol-wide statistics
 * Aggregates data from multiple contracts for dashboard display
 */
export const useProtocolStats = () => {
  const { chainId } = useAccount();
  const lendingPoolAddress = CONTRACTS[chainId]?.lendingPool;
  const collateralManagerAddress = CONTRACTS[chainId]?.collateralManager;
  const priceOracleAddress = CONTRACTS[chainId]?.priceOracle;
  const myTokenAddress = CONTRACTS[chainId]?.myToken;
  const wethAddress = CONTRACTS[chainId]?.weth;

  // Lending Pool Stats
  const { 
    data: totalLiquidity, 
    refetch: refetchLiquidity,
    isLoading: isLoadingLiquidity 
  } = useReadContract({
    address: lendingPoolAddress,
    abi: LendingPoolABI,
    functionName: 'getTotalLiquidity',
    enabled: !!lendingPoolAddress,
  });

  const { 
    data: totalBorrowed,
    refetch: refetchBorrowed 
  } = useReadContract({
    address: lendingPoolAddress,
    abi: LendingPoolABI,
    functionName: 'getTotalBorrowed',
    enabled: !!lendingPoolAddress,
  });

  const { 
    data: totalDeposits,
    refetch: refetchDeposits 
  } = useReadContract({
    address: lendingPoolAddress,
    abi: LendingPoolABI,
    functionName: 'getTotalDeposits',
    enabled: !!lendingPoolAddress,
  });

  // Collateral Manager Stats
  const { 
    data: totalCollateral,
    refetch: refetchCollateral 
  } = useReadContract({
    address: collateralManagerAddress,
    abi: CollateralManagerABI,
    functionName: 'getTotalCollateral',
    enabled: !!collateralManagerAddress,
  });

  // Price Oracle - Get token prices
  const { 
    data: mtkPrice,
    refetch: refetchMtkPrice 
  } = useReadContract({
    address: priceOracleAddress,
    abi: PriceOracleABI,
    functionName: 'getPrice',
    args: [myTokenAddress],
    enabled: !!priceOracleAddress && !!myTokenAddress,
  });

  const { 
    data: wethPrice,
    refetch: refetchWethPrice 
  } = useReadContract({
    address: priceOracleAddress,
    abi: PriceOracleABI,
    functionName: 'getPrice',
    args: [wethAddress],
    enabled: !!priceOracleAddress && !!wethAddress,
  });

  // Calculate derived stats
  const calculateTVL = () => {
    try {
      if (!totalLiquidity || !totalCollateral || !mtkPrice || !wethPrice) return 0;
      
      // Convert to USD
      const liquidityUSD = Number(formatEther(totalLiquidity)) * Number(formatEther(mtkPrice));
      const collateralUSD = Number(formatEther(totalCollateral)) * Number(formatEther(wethPrice));
      
      return liquidityUSD + collateralUSD;
    } catch {
      return 0;
    }
  };

  const calculateUtilizationRate = () => {
    try {
      if (!totalLiquidity || !totalBorrowed) return 0;
      if (totalLiquidity === 0n) return 0;
      
      const utilization = (Number(totalBorrowed) / Number(totalLiquidity)) * 100;
      return Math.min(utilization, 100); // Cap at 100%
    } catch {
      return 0;
    }
  };

  const calculateAvailableLiquidity = () => {
    try {
      if (!totalLiquidity || !totalBorrowed) return 0n;
      return totalLiquidity - totalBorrowed;
    } catch {
      return 0n;
    }
  };

  // Refetch all stats
  const refetchAll = () => {
    refetchLiquidity();
    refetchBorrowed();
    refetchDeposits();
    refetchCollateral();
    refetchMtkPrice();
    refetchWethPrice();
  };

  return {
    // Raw values (formatted)
    totalLiquidity: totalLiquidity ? formatEther(totalLiquidity) : '0',
    totalBorrowed: totalBorrowed ? formatEther(totalBorrowed) : '0',
    totalDeposits: totalDeposits ? formatEther(totalDeposits) : '0',
    totalCollateral: totalCollateral ? formatEther(totalCollateral) : '0',
    availableLiquidity: formatEther(calculateAvailableLiquidity()),
    
    // Prices (formatted)
    mtkPrice: mtkPrice ? formatEther(mtkPrice) : '0',
    wethPrice: wethPrice ? formatEther(wethPrice) : '0',
    
    // Calculated metrics
    tvl: calculateTVL(),
    utilizationRate: calculateUtilizationRate(),
    
    // Protocol constants
    borrowAPY: PROTOCOL_CONSTANTS.BORROW_APY,
    depositAPY: PROTOCOL_CONSTANTS.DEPOSIT_APY,
    maxLTV: PROTOCOL_CONSTANTS.MAX_LTV,
    liquidationThreshold: PROTOCOL_CONSTANTS.LIQUIDATION_THRESHOLD,
    liquidationBonus: PROTOCOL_CONSTANTS.LIQUIDATION_BONUS,
    
    // Raw values (for calculations)
    totalLiquidityRaw: totalLiquidity || 0n,
    totalBorrowedRaw: totalBorrowed || 0n,
    totalDepositsRaw: totalDeposits || 0n,
    totalCollateralRaw: totalCollateral || 0n,
    mtkPriceRaw: mtkPrice || 0n,
    wethPriceRaw: wethPrice || 0n,
    
    // Loading states
    isLoading: isLoadingLiquidity,
    
    // Refetch functions
    refetchAll,
    refetchLiquidity,
    refetchBorrowed,
    refetchDeposits,
    refetchCollateral,
  };
};

