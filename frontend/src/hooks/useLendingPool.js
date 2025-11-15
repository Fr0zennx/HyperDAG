import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import LendingPoolABI from '../abis/LendingPool.json';

/**
 * Hook for interacting with LendingPool contract
 * Provides deposit, withdraw, borrow, and repay functionality
 */
export const useLendingPool = () => {
  const { address, chainId } = useAccount();
  const contractAddress = CONTRACTS[chainId]?.lendingPool;

  // Read current deposit
  const { 
    data: currentDeposit, 
    refetch: refetchDeposit,
    isLoading: isLoadingDeposit 
  } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getCurrentDeposit',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Read current debt
  const { 
    data: currentDebt, 
    refetch: refetchDebt,
    isLoading: isLoadingDebt 
  } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getCurrentDebt',
    args: [address],
    enabled: !!address && !!contractAddress,
  });

  // Read total liquidity
  const { 
    data: totalLiquidity, 
    refetch: refetchLiquidity 
  } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getTotalLiquidity',
    enabled: !!contractAddress,
  });

  // Read total borrowed
  const { 
    data: totalBorrowed,
    refetch: refetchBorrowed 
  } = useReadContract({
    address: contractAddress,
    abi: LendingPoolABI,
    functionName: 'getTotalBorrowed',
    enabled: !!contractAddress,
  });

  // Write contract hook
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Deposit function
  const deposit = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    return writeContract({
      address: contractAddress,
      abi: LendingPoolABI,
      functionName: 'deposit',
      args: [parseEther(amount.toString())],
    });
  };

  // Withdraw function
  const withdraw = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    return writeContract({
      address: contractAddress,
      abi: LendingPoolABI,
      functionName: 'withdraw',
      args: [parseEther(amount.toString())],
    });
  };

  // Borrow function
  const borrow = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    return writeContract({
      address: contractAddress,
      abi: LendingPoolABI,
      functionName: 'borrow',
      args: [parseEther(amount.toString())],
    });
  };

  // Repay function
  const repay = async (amount) => {
    if (!contractAddress) throw new Error('Contract not found for this network');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
    
    return writeContract({
      address: contractAddress,
      abi: LendingPoolABI,
      functionName: 'repay',
      args: [parseEther(amount.toString())],
    });
  };

  // Refetch all data
  const refetchAll = () => {
    refetchDeposit();
    refetchDebt();
    refetchLiquidity();
    refetchBorrowed();
  };

  return {
    // Contract address
    contractAddress,
    
    // Read data (formatted)
    currentDeposit: currentDeposit ? formatEther(currentDeposit) : '0',
    currentDebt: currentDebt ? formatEther(currentDebt) : '0',
    totalLiquidity: totalLiquidity ? formatEther(totalLiquidity) : '0',
    totalBorrowed: totalBorrowed ? formatEther(totalBorrowed) : '0',
    
    // Raw data (for calculations)
    currentDepositRaw: currentDeposit || 0n,
    currentDebtRaw: currentDebt || 0n,
    totalLiquidityRaw: totalLiquidity || 0n,
    totalBorrowedRaw: totalBorrowed || 0n,
    
    // Write functions
    deposit,
    withdraw,
    borrow,
    repay,
    
    // States
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash,
    
    // Loading states
    isLoadingData: isLoadingDeposit || isLoadingDebt,
    
    // Refetch functions
    refetchDeposit,
    refetchDebt,
    refetchLiquidity,
    refetchBorrowed,
    refetchAll,
  };
};

