import { useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useNavigate } from 'react-router-dom';
import Card from '../common/Card';
import Button from '../common/Button';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
  useLendingPool, 
  useUserPosition, 
  useUserBalances,
  usePriceOracle 
} from '../../hooks';
import { formatTokenAmount, formatUSD, formatPercentage } from '../../utils/formatters';
import { REFRESH_INTERVALS } from '../../utils/constants';

/**
 * UserStats Component
 * Displays user-specific statistics and position
 */
const UserStats = () => {
  const { isConnected } = useAccount();
  const navigate = useNavigate();

  const { mtkBalance, wethBalance } = useUserBalances();
  const { currentDeposit, currentDebt } = useLendingPool();
  const { 
    collateral,
    totalValue,
    debtValue,
    ltv,
    healthFactor,
    maxBorrow,
    healthFactorStatus,
    ltvStatus,
    isAtRisk,
    hasPosition,
    refetchPosition,
  } = useUserPosition();
  const { calculateValueInUSD } = usePriceOracle();

  // Auto-refresh every 12 seconds
  useEffect(() => {
    if (isConnected) {
      const interval = setInterval(() => {
        refetchPosition();
      }, REFRESH_INTERVALS.POSITIONS);

      return () => clearInterval(interval);
    }
  }, [isConnected, refetchPosition]);

  if (!isConnected) {
    return (
      <Card className="text-center py-12">
        <h3 className="text-xl font-bold mb-2 text-white">Connect Your Wallet</h3>
        <p className="text-white mb-6">
          Connect your wallet to view your position and stats
        </p>
      </Card>
    );
  }

  if (!hasPosition && parseFloat(currentDeposit) === 0 && parseFloat(currentDebt) === 0) {
    return (
      <Card className="text-center py-12">
        <h3 className="text-xl font-bold mb-2 text-white">Get Started</h3>
        <p className="text-white mb-6">
          You don't have any active positions yet. Start by depositing or borrowing!
        </p>
        <div className="flex gap-4 justify-center">
          <Button variant="primary" onClick={() => navigate('/lend')}>
            Start Lending
          </Button>
          <Button variant="secondary" onClick={() => navigate('/borrow')}>
            Start Borrowing
          </Button>
        </div>
      </Card>
    );
  }

  const depositValueUSD = calculateValueInUSD(currentDeposit, 'mtk');
  const collateralValueUSD = calculateValueInUSD(collateral, 'weth');

  return (
    <div className="space-y-6">
      {/* Position Overview */}
      <Card glowColor="primary">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold flex items-center gap-2 text-white">
            Your Position Overview
          </h3>
          {isAtRisk && (
            <span className="px-3 py-1 bg-primary/20 text-white rounded-full text-sm font-semibold animate-pulse">
              At Risk
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Value */}
          <div className="p-4 bg-background rounded-lg">
            <div className="text-white text-sm mb-1">Total Value</div>
            <div className="text-2xl font-bold text-white">
              {formatUSD(totalValue)}
            </div>
            <div className="text-xs text-white mt-1">
              Deposits + Collateral
            </div>
          </div>

          {/* Total Debt */}
          <div className="p-4 bg-background rounded-lg">
            <div className="text-white text-sm mb-1">Total Debt</div>
            <div className="text-2xl font-bold text-white">
              {formatUSD(debtValue)}
            </div>
            <div className="text-xs text-white mt-1">
              {formatTokenAmount(currentDebt, 18, 4)} MTK
            </div>
          </div>

          {/* Health Factor */}
          <div className="p-4 bg-background rounded-lg">
            <div className="text-white text-sm mb-1">Health Factor</div>
            <div className="text-2xl font-bold text-white">
              {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
            </div>
            <div className="text-xs text-white mt-1">
              {healthFactorStatus.label}
            </div>
          </div>

          {/* LTV Ratio */}
          <div className="p-4 bg-background rounded-lg">
            <div className="text-white text-sm mb-1">LTV Ratio</div>
            <div className="text-2xl font-bold text-white">
              {formatPercentage(ltv)}
            </div>
            <div className="text-xs text-white mt-1">
              {ltvStatus.label}
            </div>
          </div>
        </div>

        {/* Warning Messages */}
        {isAtRisk && healthFactor < 1.5 && healthFactor !== Infinity && (
          <div className="mt-4 p-4 bg-primary/10 border-l-4 border-primary rounded">
            <p className="text-white font-semibold">Warning: Low Health Factor</p>
            <p className="text-sm text-white mt-1">
              Your position is at risk. Consider adding more collateral or repaying debt to avoid liquidation.
            </p>
          </div>
        )}

        {healthFactor < 1.0 && healthFactor !== Infinity && (
          <div className="mt-4 p-4 bg-primary/10 border-l-4 border-primary rounded">
            <p className="text-white font-semibold">Critical: Position Liquidatable</p>
            <p className="text-sm text-white mt-1">
              Your position can be liquidated! Add collateral or repay debt immediately.
            </p>
          </div>
        )}
      </Card>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Supply Side */}
        <Card glowColor="blue">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
            Supply
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-background rounded-lg">
              <div>
                <div className="text-white text-sm">Deposited MTK</div>
                <div className="font-mono font-semibold text-lg text-white">
                  {formatTokenAmount(currentDeposit, 18, 4)} MTK
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm">Value</div>
                <div className="font-semibold text-white">
                  {formatUSD(depositValueUSD)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-background rounded-lg">
              <div>
                <div className="text-white text-sm">Collateral WETH</div>
                <div className="font-mono font-semibold text-lg text-white">
                  {formatTokenAmount(collateral, 18, 4)} WETH
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm">Value</div>
                <div className="font-semibold text-white">
                  {formatUSD(collateralValueUSD)}
                </div>
              </div>
            </div>

            <Button 
              variant="outline" 
              fullWidth 
              onClick={() => navigate('/lend')}
            >
              Manage Deposits →
            </Button>
          </div>
        </Card>

        {/* Borrow Side */}
        <Card glowColor="pink">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
            Borrow
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-background rounded-lg">
              <div>
                <div className="text-white text-sm">Borrowed</div>
                <div className="font-mono font-semibold text-lg text-white">
                  {formatTokenAmount(currentDebt, 18, 4)} MTK
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm">Value</div>
                <div className="font-semibold text-white">
                  {formatUSD(debtValue)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-background rounded-lg">
              <div>
                <div className="text-white text-sm">Available to Borrow</div>
                <div className="font-mono font-semibold text-lg text-white">
                  {formatTokenAmount(maxBorrow.toString(), 18, 4)} MTK
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm">Max LTV</div>
                <div className="font-semibold text-white">
                  70%
                </div>
              </div>
            </div>

            <Button 
              variant="outline" 
              fullWidth 
              onClick={() => navigate('/borrow')}
            >
              Manage Borrows →
            </Button>
          </div>
        </Card>
      </div>

      {/* Wallet Balances */}
      <Card>
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
          Wallet Balances
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 bg-background rounded-lg text-center">
            <div className="text-white text-xs mb-1">MTK Balance</div>
            <div className="font-mono font-semibold text-white">
              {formatTokenAmount(mtkBalance, 18, 2)}
            </div>
          </div>
          <div className="p-3 bg-background rounded-lg text-center">
            <div className="text-white text-xs mb-1">WETH Balance</div>
            <div className="font-mono font-semibold text-white">
              {formatTokenAmount(wethBalance, 18, 4)}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UserStats;

