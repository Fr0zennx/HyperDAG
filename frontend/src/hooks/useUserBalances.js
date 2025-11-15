import { useAccount, useBalance, useReadContract } from 'wagmi';
import { formatEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import MyTokenABI from '../abis/MyToken.json';

/**
 * Hook for reading user token balances
 * Provides easy access to ETH, MTK, and WETH balances
 */
export const useUserBalances = () => {
  const { address, chainId } = useAccount();
  const myTokenAddress = CONTRACTS[chainId]?.myToken;
  const wethAddress = CONTRACTS[chainId]?.weth;

  // Get ETH balance
  const { 
    data: ethBalance,
    refetch: refetchEthBalance,
    isLoading: isLoadingEth 
  } = useBalance({
    address: address,
    enabled: !!address,
  });

  // Get MTK balance
  const { 
    data: mtkBalance,
    refetch: refetchMtkBalance,
    isLoading: isLoadingMtk 
  } = useReadContract({
    address: myTokenAddress,
    abi: MyTokenABI,
    functionName: 'balanceOf',
    args: [address],
    enabled: !!address && !!myTokenAddress,
  });

  // Get WETH balance
  const { 
    data: wethBalance,
    refetch: refetchWethBalance,
    isLoading: isLoadingWeth 
  } = useReadContract({
    address: wethAddress,
    abi: MyTokenABI, // WETH uses ERC20 interface
    functionName: 'balanceOf',
    args: [address],
    enabled: !!address && !!wethAddress,
  });

  // Get MTK allowance for LendingPool
  const { 
    data: mtkAllowanceLending,
    refetch: refetchMtkAllowanceLending 
  } = useReadContract({
    address: myTokenAddress,
    abi: MyTokenABI,
    functionName: 'allowance',
    args: [address, CONTRACTS[chainId]?.lendingPool],
    enabled: !!address && !!myTokenAddress && !!CONTRACTS[chainId]?.lendingPool,
  });

  // Get WETH allowance for CollateralManager
  const { 
    data: wethAllowanceCollateral,
    refetch: refetchWethAllowanceCollateral 
  } = useReadContract({
    address: wethAddress,
    abi: MyTokenABI,
    functionName: 'allowance',
    args: [address, CONTRACTS[chainId]?.collateralManager],
    enabled: !!address && !!wethAddress && !!CONTRACTS[chainId]?.collateralManager,
  });

  // Get MTK allowance for LiquidationManager
  const { 
    data: mtkAllowanceLiquidation,
    refetch: refetchMtkAllowanceLiquidation 
  } = useReadContract({
    address: myTokenAddress,
    abi: MyTokenABI,
    functionName: 'allowance',
    args: [address, CONTRACTS[chainId]?.liquidationManager],
    enabled: !!address && !!myTokenAddress && !!CONTRACTS[chainId]?.liquidationManager,
  });

  // Helper: Check if user has sufficient balance
  const hasSufficientBalance = (tokenType, amount) => {
    if (!amount) return false;
    
    try {
      const amountFloat = parseFloat(amount);
      
      switch(tokenType.toLowerCase()) {
        case 'eth':
          return ethBalance ? parseFloat(ethBalance.formatted) >= amountFloat : false;
        case 'mtk':
          return mtkBalance ? parseFloat(formatEther(mtkBalance)) >= amountFloat : false;
        case 'weth':
          return wethBalance ? parseFloat(formatEther(wethBalance)) >= amountFloat : false;
        default:
          return false;
      }
    } catch {
      return false;
    }
  };

  // Refetch all balances
  const refetchAll = () => {
    refetchEthBalance();
    refetchMtkBalance();
    refetchWethBalance();
    refetchMtkAllowanceLending();
    refetchWethAllowanceCollateral();
    refetchMtkAllowanceLiquidation();
  };

  return {
    // Contract addresses
    myTokenAddress,
    wethAddress,
    
    // Balances (formatted)
    ethBalance: ethBalance ? ethBalance.formatted : '0',
    mtkBalance: mtkBalance ? formatEther(mtkBalance) : '0',
    wethBalance: wethBalance ? formatEther(wethBalance) : '0',
    
    // Raw balances (for calculations)
    ethBalanceRaw: ethBalance ? ethBalance.value : 0n,
    mtkBalanceRaw: mtkBalance || 0n,
    wethBalanceRaw: wethBalance || 0n,
    
    // Allowances (formatted)
    mtkAllowanceLending: mtkAllowanceLending ? formatEther(mtkAllowanceLending) : '0',
    wethAllowanceCollateral: wethAllowanceCollateral ? formatEther(wethAllowanceCollateral) : '0',
    mtkAllowanceLiquidation: mtkAllowanceLiquidation ? formatEther(mtkAllowanceLiquidation) : '0',
    
    // Raw allowances (for calculations)
    mtkAllowanceLendingRaw: mtkAllowanceLending || 0n,
    wethAllowanceCollateralRaw: wethAllowanceCollateral || 0n,
    mtkAllowanceLiquidationRaw: mtkAllowanceLiquidation || 0n,
    
    // Helper functions
    hasSufficientBalance,
    
    // Loading states
    isLoading: isLoadingEth || isLoadingMtk || isLoadingWeth,
    isLoadingEth,
    isLoadingMtk,
    isLoadingWeth,
    
    // Refetch functions
    refetchAll,
    refetchEthBalance,
    refetchMtkBalance,
    refetchWethBalance,
    refetchMtkAllowanceLending,
    refetchWethAllowanceCollateral,
    refetchMtkAllowanceLiquidation,
  };
};

