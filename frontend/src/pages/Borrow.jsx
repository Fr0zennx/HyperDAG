import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import FloatingLines from '../components/animations/FloatingLines';
import { 
  BanknotesIcon, 
  ArrowDownIcon, 
  ShieldCheckIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';
import {
  useCollateralManager,
  useLendingPool,
  useUserPosition,
  useUserBalances,
  useTokenApproval,
} from '../hooks';
import { parseErrorMessage } from '../utils/helpers';
import { formatTokenAmount, formatPercentage, formatUSD } from '../utils/formatters';
import { PROTOCOL_CONSTANTS } from '../utils/constants';

const Borrow = () => {
  const { isConnected } = useAccount();
  const [activeTab, setActiveTab] = useState('collateral'); // collateral, borrow, repay
  const [collateralAmount, setCollateralAmount] = useState('');
  const [borrowAmount, setBorrowAmount] = useState('');
  const [repayAmount, setRepayAmount] = useState('');

  // Hooks
  const { ethBalance, wethBalance, refetchAll: refetchBalances } = useUserBalances();
  
  const {
    collateral,
    collateralValue,
    depositCollateral,
    withdrawCollateral,
    isPending: isCollateralPending,
    isSuccess: collateralSuccess,
    refetchCollateral,
  } = useCollateralManager();

  const {
    currentDebt,
    borrow,
    repay,
    isPending: isLendingPending,
    isSuccess: lendingSuccess,
    refetchDebt,
  } = useLendingPool();

  const {
    needsApproval,
    approve,
    isPending: isApproving,
  } = useTokenApproval('myToken', 'lendingPool');

  const {
    ltv,
    healthFactor,
    maxBorrow,
    healthFactorStatus,
    ltvStatus,
    isAtRisk,
    refetchPosition,
  } = useUserPosition();

  // Handle transaction success
  useEffect(() => {
    if (collateralSuccess || lendingSuccess) {
      toast.success('Transaction successful!');
      refetchCollateral();
      refetchDebt();
      refetchBalances();
      refetchPosition();
      setCollateralAmount('');
      setBorrowAmount('');
      setRepayAmount('');
    }
  }, [collateralSuccess, lendingSuccess]);

  // Handle collateral deposit
  const handleDepositCollateral = async () => {
    try {
      if (!collateralAmount || parseFloat(collateralAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(collateralAmount) > parseFloat(ethBalance)) {
        toast.error('Insufficient ETH balance');
        return;
      }

      await depositCollateral(collateralAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle collateral withdraw
  const handleWithdrawCollateral = async () => {
    try {
      if (!collateralAmount || parseFloat(collateralAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(collateralAmount) > parseFloat(collateral)) {
        toast.error('Insufficient collateral balance');
        return;
      }

      // Check if withdrawal would make position unsafe
      const remainingCollateral = parseFloat(collateral) - parseFloat(collateralAmount);
      const debtValue = parseFloat(currentDebt);
      if (debtValue > 0 && remainingCollateral === 0) {
        toast.error('Cannot withdraw all collateral while having debt');
        return;
      }

      await withdrawCollateral(collateralAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle borrow
  const handleBorrow = async () => {
    try {
      if (!borrowAmount || parseFloat(borrowAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(collateral) === 0) {
        toast.error('Please deposit collateral first');
        return;
      }

      if (parseFloat(borrowAmount) > maxBorrow) {
        toast.error(`Maximum borrowable amount is ${maxBorrow.toFixed(4)} MTK`);
        return;
      }

      await borrow(borrowAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle repay
  const handleRepay = async () => {
    try {
      if (!repayAmount || parseFloat(repayAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(repayAmount) > parseFloat(currentDebt)) {
        toast.error('Repay amount exceeds debt');
        return;
      }

      // Check approval
      if (needsApproval(repayAmount)) {
        toast.error('Please approve MTK first');
        return;
      }

      await repay(repayAmount);
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle approve for repay
  const handleApprove = async () => {
    try {
      if (!repayAmount || parseFloat(repayAmount) <= 0) {
        toast.error('Please enter repay amount first');
        return;
      }

      toast.info('Approving tokens...');
      await approve(repayAmount);
      toast.success('Approval successful!');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Set max amounts
  const setMaxCollateral = () => setCollateralAmount(ethBalance);
  const setMaxWithdraw = () => setCollateralAmount(collateral);
  const setMaxBorrow = () => setBorrowAmount(maxBorrow.toFixed(4));
  const setMaxRepay = () => setRepayAmount(currentDebt);

  if (!isConnected) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4 text-white">Connect Wallet</h2>
          <p className="text-white">Please connect your wallet to access borrowing features</p>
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
        <h1 className="text-4xl font-bold mb-8 text-center text-white">Borrow MTK</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Panel */}
        <div className="lg:col-span-2">
          <Card>
            {/* Tabs */}
            <div className="flex gap-2 mb-6 border-b border-primary/20">
              <button
                className={`pb-2 px-4 font-medium transition-colors ${
                  activeTab === 'collateral'
                    ? 'text-white border-b-2 border-primary'
                    : 'text-white hover:text-white'
                }`}
                onClick={() => setActiveTab('collateral')}
              >
                <ShieldCheckIcon className="w-5 h-5 inline mr-2" />
                Collateral
              </button>
              <button
                className={`pb-2 px-4 font-medium transition-colors ${
                  activeTab === 'borrow'
                    ? 'text-white border-b-2 border-primary'
                    : 'text-white hover:text-white'
                }`}
                onClick={() => setActiveTab('borrow')}
              >
                <ArrowDownIcon className="w-5 h-5 inline mr-2" />
                Borrow
              </button>
              <button
                className={`pb-2 px-4 font-medium transition-colors ${
                  activeTab === 'repay'
                    ? 'text-white border-b-2 border-primary'
                    : 'text-white hover:text-white'
                }`}
                onClick={() => setActiveTab('repay')}
              >
                <BanknotesIcon className="w-5 h-5 inline mr-2" />
                Repay
              </button>
            </div>

            {/* Collateral Tab */}
            {activeTab === 'collateral' && (
              <div className="space-y-6">
                <div className="bg-primary/10 p-4 rounded-lg mb-4">
                  <p className="text-sm text-white">
                    <strong>Deposit ETH as collateral</strong> to borrow MTK. Your collateral will be converted to WETH.
                  </p>
                </div>

                <div>
                  <Input
                    label="Collateral Amount"
                    type="number"
                    placeholder="0.0"
                    value={collateralAmount}
                    onChange={(e) => setCollateralAmount(e.target.value)}
                    rightElement={
                      <span className="text-gray-400 font-mono">ETH</span>
                    }
                  />
                      <div className="flex justify-between mt-2 text-sm">
                    <span className="text-white">
                      Balance: <span className="text-white">{formatTokenAmount(ethBalance, 18, 4)}</span> ETH
                    </span>
                    <button 
                      className="text-white hover:underline font-medium"
                      onClick={setMaxCollateral}
                    >
                      MAX
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="primary"
                    fullWidth
                    size="lg"
                    onClick={handleDepositCollateral}
                    loading={isCollateralPending}
                    disabled={!collateralAmount || isCollateralPending}
                  >
                    {isCollateralPending ? 'Depositing...' : 'Deposit'}
                  </Button>

                  <Button
                    variant="outline"
                    fullWidth
                    size="lg"
                    onClick={handleWithdrawCollateral}
                    loading={isCollateralPending}
                    disabled={!collateralAmount || isCollateralPending || parseFloat(collateral) === 0}
                  >
                    {isCollateralPending ? 'Withdrawing...' : 'Withdraw'}
                  </Button>
                </div>

                <div className="bg-background p-4 rounded-lg">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-white">Current Collateral</span>
                    <span className="font-mono font-semibold text-white">
                      {formatTokenAmount(collateral, 18, 4)} WETH
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white">Collateral Value</span>
                    <span className="font-semibold text-white">
                      {formatUSD(parseFloat(collateralValue))}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Borrow Tab */}
            {activeTab === 'borrow' && (
              <div className="space-y-6">
                {parseFloat(collateral) === 0 ? (
                  <div className="bg-primary/10 border-2 border-primary p-6 rounded-lg text-center">
                    <ExclamationTriangleIcon className="w-12 h-12 text-white mx-auto mb-3" />
                    <p className="text-white font-semibold mb-2">No Collateral Deposited</p>
                    <p className="text-sm text-white">
                      Please deposit collateral first before borrowing.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setActiveTab('collateral')}
                    >
                      Go to Collateral →
                    </Button>
                  </div>
                ) : (
                  <>
                    <div>
                      <Input
                        label="Borrow Amount"
                        type="number"
                        placeholder="0.0"
                        value={borrowAmount}
                        onChange={(e) => setBorrowAmount(e.target.value)}
                        rightElement={
                          <span className="text-gray-400 font-mono">MTK</span>
                        }
                      />
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="text-white">
                          Max Borrowable: <span className="text-white">{formatTokenAmount(maxBorrow.toString(), 18, 4)}</span> MTK
                        </span>
                        <button 
                          className="text-white hover:underline font-medium"
                          onClick={setMaxBorrow}
                        >
                          MAX
                        </button>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      fullWidth
                      size="lg"
                      onClick={handleBorrow}
                      loading={isLendingPending}
                      disabled={!borrowAmount || isLendingPending}
                    >
                      {isLendingPending ? 'Borrowing...' : 'Borrow'}
                    </Button>

                    <div className="bg-primary/10 p-4 rounded-lg">
                      <p className="text-sm text-white">
                        <strong>Borrow APY:</strong> <span className="text-white">{PROTOCOL_CONSTANTS.BORROW_APY}%</span> 
          <br />
                        Interest accrues every block.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Repay Tab */}
            {activeTab === 'repay' && (
              <div className="space-y-6">
                {parseFloat(currentDebt) === 0 ? (
                  <div className="bg-primary/10 border-2 border-primary p-6 rounded-lg text-center">
                    <p className="text-white font-semibold mb-2">No Outstanding Debt</p>
                    <p className="text-sm text-white">
                      You don't have any debt to repay.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <Input
                        label="Repay Amount"
                        type="number"
                        placeholder="0.0"
                        value={repayAmount}
                        onChange={(e) => setRepayAmount(e.target.value)}
                        rightElement={
                          <span className="text-gray-400 font-mono">MTK</span>
                        }
                      />
                      <div className="flex justify-between mt-2 text-sm">
                        <span className="text-white">
                          Current Debt: <span className="text-white">{formatTokenAmount(currentDebt, 18, 4)}</span> MTK
          </span>
                        <button 
                          className="text-white hover:underline font-medium"
                          onClick={setMaxRepay}
                        >
                          MAX
                        </button>
                      </div>
                    </div>

                    {repayAmount && needsApproval(repayAmount) && (
                      <Button
                        variant="secondary"
                        fullWidth
                        size="lg"
                        onClick={handleApprove}
                        loading={isApproving}
                        disabled={isApproving}
                      >
                        {isApproving ? 'Approving...' : 'Approve MTK'}
                      </Button>
                    )}

                    <Button
                      variant="primary"
                      fullWidth
                      size="lg"
                      onClick={handleRepay}
                      loading={isLendingPending}
                      disabled={!repayAmount || isLendingPending || (repayAmount && needsApproval(repayAmount))}
                    >
                      {isLendingPending ? 'Repaying...' : 'Repay'}
                    </Button>

                    <div className="bg-primary/10 p-4 rounded-lg">
                      <p className="text-sm text-white">
                        <strong>Tip:</strong> Repaying debt improves your health factor and reduces liquidation risk.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Info Panel */}
        <div className="space-y-6">
          {/* Health Factor Card */}
          <Card glowColor={healthFactor < 1.2 && healthFactor !== Infinity ? 'pink' : 'primary'}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
              Position Health
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-background rounded-lg">
                <div className="text-white text-sm mb-1">Health Factor</div>
                <div className="text-3xl font-bold text-white">
                  {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
                </div>
                <div className="text-sm mt-1 text-white">{healthFactorStatus.label}</div>
              </div>

              <div className="p-4 bg-background rounded-lg">
                <div className="text-white text-sm mb-1">LTV Ratio</div>
                <div className="text-3xl font-bold text-white">
                  {formatPercentage(ltv)}
                </div>
                <div className="text-sm mt-1 text-white">{ltvStatus.label}</div>
                <div className="w-full bg-gray-700 rounded-full h-2 mt-3">
                  <div
                    className="h-2 rounded-full transition-all bg-primary"
                    style={{ width: `${Math.min(ltv, 100)}%` }}
                  />
                </div>
              </div>

              {isAtRisk && (
                <div className="p-4 bg-primary/10 border-2 border-primary rounded-lg">
                  <p className="text-white font-semibold text-sm flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-5 h-5" />
                    Position at Risk!
                  </p>
                  <p className="text-xs text-white mt-1">
                    Add collateral or repay debt
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Position Summary */}
          <Card>
            <h3 className="text-lg font-bold mb-4 text-white">Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white">Collateral</span>
                <span className="font-mono font-semibold text-white">
                  {formatTokenAmount(collateral, 18, 4)} WETH
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Collateral Value</span>
                <span className="font-semibold text-white">
                  {formatUSD(parseFloat(collateralValue))}
                </span>
              </div>
              <div className="h-px bg-primary/20"></div>
              <div className="flex justify-between">
                <span className="text-white">Borrowed</span>
                <span className="font-mono font-semibold text-white">
                  {formatTokenAmount(currentDebt, 18, 4)} MTK
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Available to Borrow</span>
                <span className="font-mono font-semibold text-white">
                  {formatTokenAmount(maxBorrow.toString(), 18, 4)} MTK
                </span>
              </div>
            </div>
          </Card>

          {/* Protocol Info */}
          <Card>
            <h3 className="text-lg font-bold mb-4 text-white">Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-white">Max LTV</span>
                <span className="font-semibold text-white">{PROTOCOL_CONSTANTS.MAX_LTV}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Liquidation Threshold</span>
                <span className="font-semibold text-white">{PROTOCOL_CONSTANTS.LIQUIDATION_THRESHOLD}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Liquidation Bonus</span>
                <span className="font-semibold text-white">{PROTOCOL_CONSTANTS.LIQUIDATION_BONUS}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Borrow APY</span>
                <span className="font-semibold text-white">{PROTOCOL_CONSTANTS.BORROW_APY}%</span>
              </div>
            </div>
      </Card>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Borrow;



