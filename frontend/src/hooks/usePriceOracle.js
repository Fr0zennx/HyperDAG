import { useAccount, useReadContract } from 'wagmi';
import { formatEther, parseEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import PriceOracleABI from '../abis/PriceOracle.json';

/**
 * Hook for interacting with PriceOracle contract
 * Provides real-time token price data
 */
export const usePriceOracle = () => {
  const { chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.priceOracle;
  const myTokenAddress = CONTRACTS[chainId]?.myToken;
  const wethAddress = CONTRACTS[chainId]?.weth;

  // Get MTK price
  const { 
    data: mtkPrice,
    refetch: refetchMtkPrice,
    isLoading: isLoadingMtkPrice 
  } = useReadContract({
    address: contractAddress,
    abi: PriceOracleABI,
    functionName: 'getPrice',
    args: [myTokenAddress],
    enabled: !!contractAddress && !!myTokenAddress,
  });

  // Get WETH price
  const { 
    data: wethPrice,
    refetch: refetchWethPrice,
    isLoading: isLoadingWethPrice 
  } = useReadContract({
    address: contractAddress,
    abi: PriceOracleABI,
    functionName: 'getPrice',
    args: [wethAddress],
    enabled: !!contractAddress && !!wethAddress,
  });

  // Get custom token price
  const useTokenPrice = (tokenAddress) => {
    const { 
      data: price,
      refetch,
      isLoading 
    } = useReadContract({
      address: contractAddress,
      abi: PriceOracleABI,
      functionName: 'getPrice',
      args: [tokenAddress],
      enabled: !!contractAddress && !!tokenAddress,
    });

    return {
      price: price ? formatEther(price) : '0',
      priceRaw: price || 0n,
      refetch,
      isLoading,
    };
  };

  // Calculate token value in USD
  const calculateValueInUSD = (amount, tokenType) => {
    try {
      const amountNum = parseFloat(amount);
      
      switch(tokenType.toLowerCase()) {
        case 'mtk':
          return mtkPrice ? amountNum * parseFloat(formatEther(mtkPrice)) : 0;
        case 'weth':
        case 'eth':
          return wethPrice ? amountNum * parseFloat(formatEther(wethPrice)) : 0;
        default:
          return 0;
      }
    } catch {
      return 0;
    }
  };

  // Convert USD amount to token amount
  const convertUSDToToken = (usdAmount, tokenType) => {
    try {
      const usdNum = parseFloat(usdAmount);
      
      switch(tokenType.toLowerCase()) {
        case 'mtk':
          return mtkPrice ? usdNum / parseFloat(formatEther(mtkPrice)) : 0;
        case 'weth':
        case 'eth':
          return wethPrice ? usdNum / parseFloat(formatEther(wethPrice)) : 0;
        default:
          return 0;
      }
    } catch {
      return 0;
    }
  };

  // Calculate price ratio (MTK/WETH)
  const getPriceRatio = () => {
    try {
      if (!mtkPrice || !wethPrice) return 0;
      return parseFloat(formatEther(mtkPrice)) / parseFloat(formatEther(wethPrice));
    } catch {
      return 0;
    }
  };

  // Refetch all prices
  const refetchAll = () => {
    refetchMtkPrice();
    refetchWethPrice();
  };

  return {
    // Contract address
    contractAddress,
    
    // Prices (formatted - USD with 18 decimals)
    mtkPrice: mtkPrice ? formatEther(mtkPrice) : '0',
    wethPrice: wethPrice ? formatEther(wethPrice) : '0',
    
    // Raw prices (for calculations)
    mtkPriceRaw: mtkPrice || 0n,
    wethPriceRaw: wethPrice || 0n,
    
    // Hook for custom token price
    useTokenPrice,
    
    // Helper functions
    calculateValueInUSD,
    convertUSDToToken,
    getPriceRatio,
    
    // Loading states
    isLoading: isLoadingMtkPrice || isLoadingWethPrice,
    
    // Refetch functions
    refetchAll,
    refetchMtkPrice,
    refetchWethPrice,
  };
};

