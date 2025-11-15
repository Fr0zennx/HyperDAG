import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'ethers';
import { CONTRACTS } from '../utils/constants';
import MyTokenABI from '../abis/MyToken.json';

// Maximum uint256 value for unlimited approval
const MAX_UINT256 = '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';

/**
 * Hook for token approval management
 * @param {string} tokenKey - Key from CONTRACTS (e.g., 'myToken', 'weth')
 * @param {string} spenderKey - Key from CONTRACTS for spender (e.g., 'lendingPool', 'collateralManager')
 */
export const useTokenApproval = (tokenKey, spenderKey) => {
  const { address, chainId } = useAccount();
  const tokenAddress = CONTRACTS[chainId]?.[tokenKey];
  const spenderAddress = CONTRACTS[chainId]?.[spenderKey];

  // Read current allowance
  const { 
    data: allowance, 
    refetch: refetchAllowance,
    isLoading: isLoadingAllowance 
  } = useReadContract({
    address: tokenAddress,
    abi: MyTokenABI,
    functionName: 'allowance',
    args: [address, spenderAddress],
    enabled: !!address && !!tokenAddress && !!spenderAddress,
  });

  // Read token balance
  const { 
    data: balance, 
    refetch: refetchBalance 
  } = useReadContract({
    address: tokenAddress,
    abi: MyTokenABI,
    functionName: 'balanceOf',
    args: [address],
    enabled: !!address && !!tokenAddress,
  });

  // Read token symbol
  const { data: symbol } = useReadContract({
    address: tokenAddress,
    abi: MyTokenABI,
    functionName: 'symbol',
    enabled: !!tokenAddress,
  });

  // Read token decimals
  const { data: decimals } = useReadContract({
    address: tokenAddress,
    abi: MyTokenABI,
    functionName: 'decimals',
    enabled: !!tokenAddress,
  });

  // Write contract hook
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  // Wait for transaction
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  // Check if approval is needed for a specific amount
  const needsApproval = (amount) => {
    if (!allowance || !amount) return true;
    try {
      const amountWei = parseEther(amount.toString());
      return allowance < amountWei;
    } catch {
      return true;
    }
  };

  // Approve function with optional amount (defaults to max)
  const approve = async (amount = null) => {
    if (!tokenAddress || !spenderAddress) {
      throw new Error('Token or spender contract not found for this network');
    }
    
    const approvalAmount = amount ? parseEther(amount.toString()) : MAX_UINT256;
    
    return writeContract({
      address: tokenAddress,
      abi: MyTokenABI,
      functionName: 'approve',
      args: [spenderAddress, approvalAmount],
    });
  };

  // Approve maximum amount (common pattern)
  const approveMax = async () => {
    return approve(null);
  };

  // Check if user has sufficient balance
  const hasSufficientBalance = (amount) => {
    if (!balance || !amount) return false;
    try {
      const amountWei = parseEther(amount.toString());
      return balance >= amountWei;
    } catch {
      return false;
    }
  };

  return {
    // Contract addresses
    tokenAddress,
    spenderAddress,
    
    // Read data (formatted)
    allowance: allowance ? formatEther(allowance) : '0',
    balance: balance ? formatEther(balance) : '0',
    symbol: symbol || tokenKey.toUpperCase(),
    decimals: decimals || 18,
    
    // Raw data (for calculations)
    allowanceRaw: allowance || 0n,
    balanceRaw: balance || 0n,
    
    // Helper functions
    needsApproval,
    hasSufficientBalance,
    
    // Write functions
    approve,
    approveMax,
    
    // States
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash,
    
    // Loading states
    isLoadingAllowance,
    
    // Refetch functions
    refetchAllowance,
    refetchBalance,
  };
};

