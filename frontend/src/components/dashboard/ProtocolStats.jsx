import { useEffect } from 'react';
import Card from '../common/Card';
import LoadingSpinner from '../common/LoadingSpinner';
import { useProtocolStats } from '../../hooks';
import { formatUSD, formatPercentage, formatCompactNumber } from '../../utils/formatters';
import { REFRESH_INTERVALS } from '../../utils/constants';

/**
 * ProtocolStats Component
 * Displays protocol-wide statistics (TVL, utilization, APY, etc.)
 */
const ProtocolStats = () => {
  const {
    tvl,
    totalLiquidity,
    totalBorrowed,
    totalCollateral,
    availableLiquidity,
    utilizationRate,
    borrowAPY,
    depositAPY,
    isLoading,
    refetchAll,
  } = useProtocolStats();

  // Auto-refresh every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchAll();
    }, REFRESH_INTERVALS.PROTOCOL_STATS);

    return () => clearInterval(interval);
  }, [refetchAll]);

  if (isLoading) {
    return (
      <Card className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Total Value Locked */}
      <Card glowColor="primary" className="hover:scale-105 transition-transform">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-white text-sm font-medium">Total Value Locked</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {formatUSD(tvl)}
          </div>
          <p className="text-xs text-white">
            Liquidity + Collateral
          </p>
        </div>
      </Card>

      {/* Total Supplied */}
      <Card glowColor="blue" className="hover:scale-105 transition-transform">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-white text-sm font-medium">Total Supplied</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {formatCompactNumber(parseFloat(totalLiquidity))} MTK
          </div>
          <p className="text-xs text-white">
            Available: <span className="text-white">{formatCompactNumber(parseFloat(availableLiquidity))}</span> MTK
          </p>
        </div>
      </Card>

      {/* Total Borrowed */}
      <Card glowColor="pink" className="hover:scale-105 transition-transform">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-white text-sm font-medium">Total Borrowed</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {formatCompactNumber(parseFloat(totalBorrowed))} MTK
          </div>
          <p className="text-xs text-white">
            Collateral: <span className="text-white">{formatCompactNumber(parseFloat(totalCollateral))}</span> WETH
          </p>
        </div>
      </Card>

      {/* Utilization Rate */}
      <Card className="hover:scale-105 transition-transform">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-white text-sm font-medium">Utilization Rate</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {formatPercentage(utilizationRate)}
          </div>
          <div className="mt-3">
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(utilizationRate, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* APY Rates */}
      <Card glowColor="primary" className="md:col-span-2">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
          APY Rates
        </h3>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <div className="text-white text-sm mb-2">Deposit APY</div>
            <div className="text-2xl font-bold text-white">
              {formatPercentage(depositAPY)}
            </div>
            <p className="text-xs text-white mt-1">
              Earn by supplying MTK
            </p>
          </div>
          <div>
            <div className="text-white text-sm mb-2">Borrow APY</div>
            <div className="text-2xl font-bold text-white">
              {formatPercentage(borrowAPY)}
            </div>
            <p className="text-xs text-white mt-1">
              Cost of borrowing MTK
            </p>
          </div>
        </div>
      </Card>

      {/* Market Info */}
      <Card glowColor="blue" className="md:col-span-2">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-white">
          Market Overview
        </h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-white text-xs mb-1">Liquidity</div>
            <div className="text-lg font-semibold text-white">
              {formatCompactNumber(parseFloat(totalLiquidity))}
            </div>
            <div className="text-xs text-white">MTK</div>
          </div>
          <div>
            <div className="text-white text-xs mb-1">Borrowed</div>
            <div className="text-lg font-semibold text-white">
              {formatCompactNumber(parseFloat(totalBorrowed))}
            </div>
            <div className="text-xs text-white">MTK</div>
          </div>
          <div>
            <div className="text-white text-xs mb-1">Available</div>
            <div className="text-lg font-semibold text-white">
              {formatCompactNumber(parseFloat(availableLiquidity))}
            </div>
            <div className="text-xs text-white">MTK</div>
          </div>
        </div>

        {/* Health Indicator */}
        <div className="mt-4 p-3 bg-background rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-white">Protocol Health</span>
            <span className="font-semibold text-white">
              {utilizationRate < 70 ? 'Healthy' :
               utilizationRate < 85 ? 'Moderate' :
               'High Risk'}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ProtocolStats;

