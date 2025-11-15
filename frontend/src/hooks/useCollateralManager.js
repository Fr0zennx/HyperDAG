import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import CollateralManagerABI from '../abis/CollateralManager.json';

/**
 * Hook for interacting with CollateralManager contract
 * Manages collateral deposits and withdrawals (WETH/ETH)
 */
export const useCollateralManager = () => {
  const { address, chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.collateralManager;

  // Read user collateral balance
  const { 
    data: collateralBalance, 
    refetch: refetchCollateral,
    isLoading: isLoadingCollateral 
  } = useReadContract({
    address: contractAddress,
    abi: CollateralManagerABI,
    functionName: 'getCollateralBalance',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Read collateral value in USD
  const { 
    data: collateralValue,
    refetch: refetchValue 
  } = useReadContract({
    address: contractAddress,
    abi: CollateralManagerABI,
    functionName: 'getCollateralValue',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Read total collateral deposited (protocol-wide)
  const { 
    data: totalCollateral,
    refetch: refetchTotal 
  } = useReadContract({
    address: contractAddress,
    abi: CollateralManagerABI,
    functionName: 'getTotalCollateral',
    enabled: !!contractAddress,
  });

  // Read supported collateral tokens
  const { data: supportedTokens } = useReadContract({
    address: contractAddress,
    abi: CollateralManagerABI,
    functionName: 'getSupportedCollaterals',
    enabled: !!contractAddress,
  });

  // Write contract hook
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Deposit collateral (ETH)
  const depositCollateral = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    const wethAddress = CONTRACTS[chainId]?.weth;
    if (!wethAddress) throw new Error('WETH address not found');
    
    return writeContract({
      address: contractAddress,
      abi: CollateralManagerABI,
      functionName: 'depositCollateral',
      args: [wethAddress, parseEther(amount.toString())],
      value: parseEther(amount.toString()), // Send ETH with transaction for WETH wrapping
    });
  };

  // Deposit collateral (token - already have WETH)
  const depositCollateralToken = async (tokenAddress, amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    if (!tokenAddress) throw new Error('Token address required');
    
    return writeContract({
      address: contractAddress,
      abi: CollateralManagerABI,
      functionName: 'depositCollateral',
      args: [tokenAddress, parseEther(amount.toString())],
    });
  };

  // Withdraw collateral
  const withdrawCollateral = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    const wethAddress = CONTRACTS[chainId]?.weth;
    if (!wethAddress) throw new Error('WETH address not found');
    
    return writeContract({
      address: contractAddress,
      abi: CollateralManagerABI,
      functionName: 'withdrawCollateral',
      args: [wethAddress, parseEther(amount.toString())],
    });
  };

  // Withdraw collateral (specific token)
  const withdrawCollateralToken = async (tokenAddress, amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    if (!tokenAddress) throw new Error('Token address required');
    
    return writeContract({
      address: contractAddress,
      abi: CollateralManagerABI,
      functionName: 'withdrawCollateral',
      args: [tokenAddress, parseEther(amount.toString())],
    });
  };

  // Refetch all collateral data
  const refetchAll = () => {
    refetchCollateral();
    refetchValue();
    refetchTotal();
  };

  return {
    // Contract address
    contractAddress,
    
    // Read data (formatted)
    collateralBalance: collateralBalance ? formatEther(collateralBalance) : '0',
    collateralValue: collateralValue ? formatEther(collateralValue) : '0',
    totalCollateral: totalCollateral ? formatEther(totalCollateral) : '0',
    supportedTokens: supportedTokens || [],
    
    // Raw data (for calculations)
    collateralBalanceRaw: collateralBalance || 0n,
    collateralValueRaw: collateralValue || 0n,
    totalCollateralRaw: totalCollateral || 0n,
    
    // Write functions
    depositCollateral,
    depositCollateralToken,
    withdrawCollateral,
    withdrawCollateralToken,
    
    // States
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash,
    
    // Loading states
    isLoadingCollateral,
    
    // Refetch functions
    refetchCollateral,
    refetchValue,
    refetchTotal,
    refetchAll,
  };
};

