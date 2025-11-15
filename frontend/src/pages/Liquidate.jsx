import { useState } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import FloatingLines from '../components/animations/FloatingLines';
import { 
  MagnifyingGlassIcon, 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  BoltIcon
} from '@heroicons/react/24/outline';
import {
  useLiquidation,
  useUserBalances,
  useTokenApproval,
} from '../hooks';
import { parseErrorMessage, isValidAddress } from '../utils/helpers';
import { formatTokenAmount, formatPercentage, formatAddress } from '../utils/formatters';

const Liquidate = () => {
  const { isConnected, address: userAddress } = useAccount();
  const [targetAddress, setTargetAddress] = useState('');
  const [repayAmount, setRepayAmount] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [checkedAddress, setCheckedAddress] = useState(null);

  // Hooks
  const { mtkBalance, refetchMtkBalance } = useUserBalances();
  
  const {
    useIsLiquidatable,
    useHealthFactor,
    liquidate,
    liquidationBonus,
    liquidationThreshold,
    calculateLiquidationProfit,
    calculateMaxLiquidation,
    isPending,
    isSuccess,
    refetchTotalLiquidations,
  } = useLiquidation();

  const {
    needsApproval,
    approve,
    isPending: isApproving,
  } = useTokenApproval('myToken', 'liquidationManager');

  // Check position for entered address
  const { 
    isLiquidatable,
    refetch: refetchLiquidatable,
    isLoading: checkingLiquidatable
  } = useIsLiquidatable(checkedAddress);

  const { 
    healthFactor,
    refetch: refetchHealthFactor,
    isLoading: loadingHealthFactor
  } = useHealthFactor(checkedAddress);

  // Handle check position
  const handleCheckPosition = async () => {
    if (!targetAddress) {
      toast.error('Please enter an address');
      return;
    }

    if (!isValidAddress(targetAddress)) {
      toast.error('Invalid Ethereum address');
      return;
    }

    if (targetAddress.toLowerCase() === userAddress?.toLowerCase()) {
      toast.error('Cannot liquidate your own position');
      return;
    }

    setIsChecking(true);
    setCheckedAddress(targetAddress);
    
    // Refetch data
    await Promise.all([
      refetchLiquidatable(),
      refetchHealthFactor(),
    ]);
    
    setIsChecking(false);
  };

  // Handle liquidation
  const handleLiquidate = async () => {
    try {
      if (!checkedAddress) {
        toast.error('Please check a position first');
        return;
      }

      if (!isLiquidatable) {
        toast.error('Position is not liquidatable');
        return;
      }

      if (!repayAmount || parseFloat(repayAmount) <= 0) {
        toast.error('Please enter a valid repay amount');
        return;
      }

      if (parseFloat(repayAmount) > parseFloat(mtkBalance)) {
        toast.error('Insufficient MTK balance');
        return;
      }

      // Check approval
      if (needsApproval(repayAmount)) {
        toast.error('Please approve MTK first');
        return;
      }

      toast.info('Executing liquidation...');
      await liquidate(checkedAddress, repayAmount);
      
      toast.success('Liquidation successful!');
      const profit = calculateLiquidationProfit(repayAmount);
      toast.success(`You earned ${profit} MTK bonus!`);
      
      refetchMtkBalance();
      refetchTotalLiquidations();
      setTargetAddress('');
      setCheckedAddress(null);
      setRepayAmount('');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Handle approve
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

  // Clear check
  const handleClear = () => {
    setTargetAddress('');
    setCheckedAddress(null);
    setRepayAmount('');
  };

  if (!isConnected) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Card className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4 text-white">Connect Wallet</h2>
          <p className="text-white">Please connect your wallet to access liquidation features</p>
        </Card>
      </div>
    );
  }

  const profit = repayAmount ? calculateLiquidationProfit(repayAmount) : '0';
  const isLoading = isChecking || checkingLiquidatable || loadingHealthFactor;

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
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-4 text-center text-white">Liquidate Positions</h1>
        <p className="text-white text-center mb-8">
          Earn <span className="text-white">{liquidationBonus}%</span> bonus by liquidating undercollateralized positions
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Position Checker */}
            <Card>
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-white">
                <MagnifyingGlassIcon className="w-6 h-6 text-white" />
                Check Position
              </h3>

              <div className="space-y-4">
                <Input
                  label="User Address"
                  type="text"
                  placeholder="0x..."
                  value={targetAddress}
                  onChange={(e) => setTargetAddress(e.target.value)}
                  helper="Enter the address you want to check for liquidation"
                />

                <div className="flex gap-3">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleCheckPosition}
                    loading={isLoading}
                    disabled={!targetAddress || isLoading}
                  >
                    {isLoading ? 'Checking...' : 'Check Position'}
                  </Button>

                  {checkedAddress && (
                    <Button
                      variant="outline"
                      onClick={handleClear}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Position Status */}
            {checkedAddress && !isLoading && (
              <Card className={
                isLiquidatable ? 'border-2 border-primary' : 'border-2 border-primary'
              }>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold mb-1 text-white">Position Status</h3>
                      <p className="text-sm text-white font-mono">
                        {formatAddress(checkedAddress)}
                      </p>
                    </div>
                    {isLiquidatable ? (
                      <div className="flex items-center gap-2 text-white">
                        <ExclamationTriangleIcon className="w-8 h-8" />
                        <span className="font-bold">Liquidatable</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-white">
                        <CheckCircleIcon className="w-8 h-8" />
                        <span className="font-bold">Healthy</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-background rounded-lg">
                      <div className="text-white text-sm mb-1">Health Factor</div>
                      <div className="text-2xl font-bold text-white">
                        {healthFactor.toFixed(2)}
                      </div>
                    </div>

                    <div className="p-4 bg-background rounded-lg">
                      <div className="text-white text-sm mb-1">Threshold</div>
                      <div className="text-2xl font-bold text-white">
                        {formatPercentage(liquidationThreshold)}
                      </div>
                    </div>
                  </div>

                  {!isLiquidatable && (
                    <div className="bg-primary/10 border border-primary p-4 rounded-lg">
                      <p className="text-white text-sm">
                        This position is healthy and cannot be liquidated.
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Liquidation Executor */}
            {checkedAddress && isLiquidatable && (
              <Card glowColor="pink">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-white">
                  <BoltIcon className="w-6 h-6 text-white" />
                  Execute Liquidation
                </h3>

                <div className="space-y-4">
                  <div className="bg-primary/10 border-l-4 border-primary p-4 rounded">
                    <p className="text-sm text-white">
                      <strong>Liquidation Terms:</strong>
                      <br />
                      • You repay part of the borrower's debt
                      <br />
                      • You receive collateral + <span className="text-white">{liquidationBonus}%</span> bonus
                      <br />
                      • Max liquidation: <span className="text-white">50%</span> of total debt
                    </p>
                  </div>

                  <Input
                    label="Repay Amount (MTK)"
                    type="number"
                    placeholder="0.0"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                    rightElement={
                      <span className="text-gray-400 font-mono">MTK</span>
                    }
                    helper={`Your balance: ${formatTokenAmount(mtkBalance, 18, 2)} MTK`}
                  />

                  {repayAmount && (
                    <div className="bg-primary/10 border border-primary p-4 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-white">Expected Profit</span>
                        <span className="text-xl font-bold text-white">
                          +{profit} MTK
                        </span>
                      </div>
                      <p className="text-xs text-white mt-1">
                        <span className="text-white">{liquidationBonus}%</span> liquidation bonus
                      </p>
                    </div>
                  )}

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
                    variant="danger"
                    fullWidth
                    size="lg"
                    onClick={handleLiquidate}
                    loading={isPending}
                    disabled={
                      !repayAmount || 
                      isPending || 
                      (repayAmount && needsApproval(repayAmount))
                    }
                  >
                    {isPending ? 'Liquidating...' : 'Execute Liquidation'}
                  </Button>
                </div>
              </Card>
            )}
          </div>

          {/* Info Panel */}
          <div className="space-y-6">
            {/* Your Balance */}
            <Card>
              <h3 className="text-lg font-bold mb-4 text-white">Your Balance</h3>
              <div className="p-4 bg-background rounded-lg">
                <div className="text-white text-sm mb-1">MTK Balance</div>
                <div className="text-2xl font-bold font-mono text-white">
                  {formatTokenAmount(mtkBalance, 18, 2)}
                </div>
                <div className="text-xs text-white mt-1">Available for liquidation</div>
              </div>
            </Card>

            {/* Liquidation Info */}
            <Card>
              <h3 className="text-lg font-bold mb-4 text-white">Liquidation Info</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-white">Liquidation Bonus</span>
                  <span className="font-semibold text-white">{liquidationBonus}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white">Threshold</span>
                  <span className="font-semibold text-white">{liquidationThreshold}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white">Max Liquidation</span>
                  <span className="font-semibold text-white">50% of debt</span>
                </div>
                <div className="h-px bg-primary/20 my-2"></div>
                <p className="text-xs text-white">
                  Liquidation is triggered when Health Factor {'<'} <span className="text-white">1.0</span>
                  <br />
                  (LTV {'>'} <span className="text-white">{liquidationThreshold}%</span>)
                </p>
              </div>
            </Card>

            {/* How It Works */}
            <Card glowColor="blue">
              <h3 className="text-lg font-bold mb-4 text-white">How It Works</h3>
              <div className="space-y-3 text-sm text-white">
                <div>
                  <strong className="text-white">1. Find Position</strong>
                  <p className="text-xs mt-1 text-white">
                    Enter address to check if it's liquidatable
                  </p>
                </div>
                <div>
                  <strong className="text-white">2. Check Health</strong>
                  <p className="text-xs mt-1 text-white">
                    Health Factor {'<'} <span className="text-white">1.0</span> = Liquidatable
                  </p>
                </div>
                <div>
                  <strong className="text-white">3. Liquidate</strong>
                  <p className="text-xs mt-1 text-white">
                    Repay debt and earn bonus
                  </p>
                </div>
                <div className="mt-4 p-3 bg-primary/10 rounded">
                  <p className="text-xs text-white">
                    <strong>Tip:</strong> Monitor positions with low health factors to catch liquidation opportunities early!
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export default Liquidate;
