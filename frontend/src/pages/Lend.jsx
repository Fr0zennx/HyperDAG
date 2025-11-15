import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import FloatingLines from '../components/animations/FloatingLines';
import { ArrowDownTrayIcon, ArrowUpTrayIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { 
  useLendingPool, 
  useTokenApproval, 
  useUserBalances, 
  useProtocolStats 
} from '../hooks';
import { parseErrorMessage } from '../utils/helpers';
import { formatTokenAmount } from '../utils/formatters';
import { PROTOCOL_CONSTANTS } from '../utils/constants';

const Lend = () => {
  const { isConnected } = useAccount();
  const [activeTab, setActiveTab] = useState('deposit');
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');

  // Hooks
  const { mtkBalance, refetchMtkBalance } = useUserBalances();
  
  const {
    allowance,
    needsApproval,
    approve,
    isPending: isApproving,
    isSuccess: approveSuccess,
    refetchAllowance,
  } = useTokenApproval('myToken', 'lendingPool');

  const {
    currentDeposit,
    deposit,
    withdraw,
    isPending: isTransacting,
    isSuccess: txSuccess,
    refetchDeposit,
  } = useLendingPool();

  const {
    totalLiquidity,
    availableLiquidity,
    depositAPY,
    refetchLiquidity,
  } = useProtocolStats();

  // Handle transaction success
  useEffect(() => {
    if (txSuccess) {
      toast.success('Transaction successful!');
      refetchDeposit();
      refetchMtkBalance();
      refetchLiquidity();
      setDepositAmount('');
      setWithdrawAmount('');
    }
  }, [txSuccess, refetchDeposit, refetchMtkBalance, refetchLiquidity]);

  // Handle approval success
  useEffect(() => {
    if (approveSuccess) {
      toast.success('Token approval successful!');
      refetchAllowance();
    }
  }, [approveSuccess, refetchAllowance]);

  // Handle deposit
  const handleDeposit = async () => {
    try {
      if (!depositAmount || parseFloat(depositAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(depositAmount) > parseFloat(mtkBalance)) {
        toast.error('Insufficient balance');
        return;
      }

      // Check if approval needed
      if (needsApproval(depositAmount)) {
        toast.error('Please approve MTK first');
        return;
      }

      await deposit(depositAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle withdraw
  const handleWithdraw = async () => {
    try {
      if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(withdrawAmount) > parseFloat(currentDeposit)) {
        toast.error('Insufficient deposited balance');
        return;
      }

      await withdraw(withdrawAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle approve
  const handleApprove = async () => {
    try {
      if (!depositAmount || parseFloat(depositAmount) <= 0) {
        toast.error('Please enter deposit amount first');
        return;
      }

      toast.info('Approving tokens...');
      await approve(depositAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Set max amount
  const setMaxDeposit = () => {
    setDepositAmount(mtkBalance);
  };

  const setMaxWithdraw = () => {
    setWithdrawAmount(currentDeposit);
  };

  // Calculate interest earned (simple estimation)
  const calculateInterestEarned = () => {
    const principal = parseFloat(currentDeposit) || 0;
    const apy = PROTOCOL_CONSTANTS.DEPOSIT_APY / 100;
    // Rough estimate for display
    return (principal * apy * 0.1).toFixed(4); // 10% of annual
  };

  // Check if approval is sufficient
  const isApprovalSufficient = depositAmount ? !needsApproval(depositAmount) : false;

  if (!isConnected) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4 text-primary">Connect Wallet</h2>
          <p className="text-primary">Please connect your wallet to access lending features</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      {/* Background Animation */}
      <div className="fixed inset-0 z-0 opacity-30">
        <FloatingLines
          linesGradient={['#444444', '#333333', '#222222']}
          enabledWaves={['top', 'middle', 'bottom']}
          lineCount={[6, 10, 12]}
          lineDistance={[7, 6, 5]}
          bendRadius={4.0}
          bendStrength={-0.3}
          interactive={true}
          parallax={true}
          parallaxStrength={0.1}
          animationSpeed={0.6}
          mixBlendMode="screen"
        />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8 text-center text-primary">Lend MTK</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Panel */}
        <div className="lg:col-span-2">
          <Card>
            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-primary/20">
              <button
                className={`pb-2 px-4 font-medium transition-colors ${
                  activeTab === 'deposit'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-gray-400 hover:text-primary'
                }`}
                onClick={() => setActiveTab('deposit')}
              >
                <ArrowDownTrayIcon className="w-5 h-5 inline mr-2" />
                Deposit
              </button>
              <button
                className={`pb-2 px-4 font-medium transition-colors ${
                  activeTab === 'withdraw'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-gray-400 hover:text-primary'
                }`}
                onClick={() => setActiveTab('withdraw')}
              >
                <ArrowUpTrayIcon className="w-5 h-5 inline mr-2" />
                Withdraw
              </button>
            </div>

            {/* Deposit Tab */}
            {activeTab === 'deposit' && (
              <div className="space-y-6">
                <div>
                  <Input
                    label="Amount to Deposit"
                    type="number"
                    placeholder="0.0"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    rightElement={
                      <span className="text-gray-400 font-mono">MTK</span>
                    }
                  />
                  <div className="flex justify-between mt-2 text-sm">
                    <span className="text-primary">
                      Balance: <span className="text-white">{formatTokenAmount(mtkBalance, 18, 2)}</span> MTK
                    </span>
                    <button 
                      className="text-primary hover:underline font-medium"
                      onClick={setMaxDeposit}
                    >
                      MAX
                    </button>
                  </div>
                </div>

                {/* Approval Status */}
                {depositAmount && (
                  <div className={`p-4 rounded-lg border-2 ${
                    isApprovalSufficient 
                      ? 'border-primary bg-primary/10' 
                      : 'border-primary bg-primary/10'
                  }`}>
                    <div className="flex items-center gap-2">
                      {isApprovalSufficient ? (
                        <>
                          <CheckCircleIcon className="w-5 h-5 text-primary" />
                          <span className="text-primary font-medium">
                            Approval Sufficient
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-primary font-medium">
                            Approval Required
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-primary mt-1">
                      Current Allowance: <span className="text-white">{formatTokenAmount(allowance, 18, 2)}</span> MTK
                    </p>
                  </div>
                )}

                {/* Approve Button */}
                {!isApprovalSufficient && depositAmount && (
                  <Button 
                    variant="primary" 
                    fullWidth 
                    size="lg"
                    onClick={handleApprove}
                    loading={isApproving}
                    disabled={isApproving}
                  >
                    {isApproving ? 'Approving...' : 'Approve MTK'}
                  </Button>
                )}
                
                {/* Deposit Button */}
                <Button 
                  variant={isApprovalSufficient ? "primary" : "outline"}
                  fullWidth 
                  size="lg"
                  onClick={handleDeposit}
                  loading={isTransacting}
                  disabled={!isApprovalSufficient || !depositAmount || isTransacting}
                >
                  {isTransacting ? 'Depositing...' : 'Deposit'}
                </Button>

                {/* Info */}
                <div className="bg-primary/10 p-4 rounded-lg">
                  <p className="text-sm text-primary">
                    <strong>Tip:</strong> You'll earn <span className="text-white">{depositAPY}%</span> APY on your deposits. 
                    Interest accrues automatically!
                  </p>
                </div>
              </div>
            )}

            {/* Withdraw Tab */}
            {activeTab === 'withdraw' && (
              <div className="space-y-6">
                <div>
                  <Input
                    label="Amount to Withdraw"
                    type="number"
                    placeholder="0.0"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    rightElement={
                      <span className="text-gray-400 font-mono">MTK</span>
                    }
                  />
                  <div className="flex justify-between mt-2 text-sm">
                    <span className="text-primary">
                      Deposited: <span className="text-white">{formatTokenAmount(currentDeposit, 18, 2)}</span> MTK
                    </span>
                    <button 
                      className="text-primary hover:underline font-medium"
                      onClick={setMaxWithdraw}
                    >
                      MAX
                    </button>
                  </div>
                </div>

                {/* Withdraw Warning */}
                {withdrawAmount && parseFloat(withdrawAmount) > parseFloat(availableLiquidity) && (
                  <div className="bg-primary/10 border-2 border-primary p-4 rounded-lg">
                    <p className="text-primary font-medium">Insufficient Pool Liquidity</p>
                    <p className="text-sm text-primary mt-1">
                      Available: <span className="text-white">{formatTokenAmount(availableLiquidity, 18, 2)}</span> MTK
                    </p>
                  </div>
                )}

                <Button 
                  variant="primary" 
                  fullWidth 
                  size="lg"
                  onClick={handleWithdraw}
                  loading={isTransacting}
                  disabled={!withdrawAmount || isTransacting || parseFloat(withdrawAmount) <= 0}
                >
                  {isTransacting ? 'Withdrawing...' : 'Withdraw'}
                </Button>

                {/* Info */}
                <div className="bg-primary/10 p-4 rounded-lg">
                  <p className="text-sm text-primary">
                    <strong>Note:</strong> You can withdraw your deposit + earned interest 
                    at any time, subject to pool liquidity.
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Info Panel */}
        <div className="space-y-6">
          <Card glowColor="blue">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-primary">
              Your Position
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-primary">Deposited</span>
                <span className="font-mono font-semibold text-white">
                  {formatTokenAmount(currentDeposit, 18, 4)} MTK
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-primary">Interest Earned</span>
                <span className="font-mono font-semibold text-white">
                  +{calculateInterestEarned()} MTK
                </span>
              </div>
              <div className="h-px bg-primary/20 my-2"></div>
              <div className="flex justify-between items-center">
                <span className="text-primary font-medium">Total Value</span>
                <span className="font-mono font-bold text-lg text-white">
                  {(parseFloat(currentDeposit) + parseFloat(calculateInterestEarned())).toFixed(4)} MTK
                </span>
              </div>
            </div>

            {parseFloat(currentDeposit) === 0 && (
              <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                <p className="text-sm text-primary text-center">
                  Start earning <span className="text-white">{depositAPY}%</span> APY by depositing MTK!
                </p>
              </div>
            )}
          </Card>

          <Card glowColor="pink">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-primary">
              Pool Info
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-primary">Deposit APY</span>
                <span className="font-bold text-lg text-white">{depositAPY}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-primary">Total Liquidity</span>
                <span className="font-mono text-white">
                  {formatTokenAmount(totalLiquidity, 18, 2)} MTK
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-primary">Available</span>
                <span className="font-mono text-white">
                  {formatTokenAmount(availableLiquidity, 18, 2)} MTK
                </span>
              </div>
            </div>

            {/* Pool Health Indicator */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-primary mb-1">
                <span>Pool Utilization</span>
                <span className="text-white">
                  {totalLiquidity > 0 
                    ? ((1 - parseFloat(availableLiquidity) / parseFloat(totalLiquidity)) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ 
                    width: `${totalLiquidity > 0 
                      ? ((1 - parseFloat(availableLiquidity) / parseFloat(totalLiquidity)) * 100)
                      : 0}%` 
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Wallet Info */}
          <Card>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-primary">
              Wallet Balance
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-primary">MTK Balance</span>
                <span className="font-mono font-semibold text-white">
                  {formatTokenAmount(mtkBalance, 18, 2)} MTK
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Lend;



