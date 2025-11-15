# Hook Kullanım Örnekleri

Bu dosya, oluşturulan custom hook'ların gerçek dünya senaryolarında nasıl kullanılacağını gösterir.

## 🎯 Senaryo 1: Basit Yatırım (Deposit) İşlemi

```javascript
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useLendingPool, useTokenApproval, useUserBalances } from '../hooks';
import { parseErrorMessage } from '../utils/helpers';
import Button from '../components/common/Button';
import Input from '../components/common/Input';

const SimpleDeposit = () => {
  const [amount, setAmount] = useState('');
  const { mtkBalance } = useUserBalances();
  const { 
    needsApproval, 
    approve, 
    isPending: isApproving 
  } = useTokenApproval('myToken', 'lendingPool');
  
  const { 
    currentDeposit, 
    deposit, 
    isPending: isDepositing,
    isSuccess,
    refetchDeposit 
  } = useLendingPool();

  const handleDeposit = async () => {
    try {
      // Validate amount
      if (!amount || parseFloat(amount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      // Check if approval needed
      if (needsApproval(amount)) {
        toast.info('Approving tokens...');
        await approve(amount);
        toast.success('Approval successful!');
      }

      // Deposit
      toast.info('Depositing...');
      await deposit(amount);
      toast.success('Deposit successful!');
      
      // Refresh data
      await refetchDeposit();
      setAmount('');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4">
      <h2>Deposit MTK</h2>
      <p>Your Balance: {mtkBalance} MTK</p>
      <p>Current Deposit: {currentDeposit} MTK</p>
      
      <Input
        type="text"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Amount to deposit"
      />
      
      <Button
        onClick={handleDeposit}
        disabled={isApproving || isDepositing}
        isLoading={isApproving || isDepositing}
      >
        {isApproving ? 'Approving...' : isDepositing ? 'Depositing...' : 'Deposit'}
      </Button>
    </div>
  );
};

export default SimpleDeposit;
```

## 🎯 Senaryo 2: Teminatlı Borçlanma (Collateralized Borrowing)

```javascript
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { 
  useCollateralManager, 
  useLendingPool, 
  useUserPosition,
  useTokenApproval 
} from '../hooks';
import { parseErrorMessage } from '../utils/helpers';

const BorrowWithCollateral = () => {
  const [collateralAmount, setCollateralAmount] = useState('');
  const [borrowAmount, setBorrowAmount] = useState('');
  
  // Get hooks
  const {
    depositCollateral,
    isPending: isDepositingCollateral
  } = useCollateralManager();
  
  const {
    borrow,
    isPending: isBorrowing
  } = useLendingPool();
  
  const {
    collateral,
    debt,
    maxBorrow,
    healthFactor,
    healthFactorStatus,
    ltv,
    refetchPosition
  } = useUserPosition();

  // Step 1: Deposit Collateral
  const handleDepositCollateral = async () => {
    try {
      if (!collateralAmount || parseFloat(collateralAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      await depositCollateral(collateralAmount);
      toast.success('Collateral deposited!');
      await refetchPosition();
      setCollateralAmount('');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  // Step 2: Borrow
  const handleBorrow = async () => {
    try {
      if (!borrowAmount || parseFloat(borrowAmount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
      }

      if (parseFloat(borrowAmount) > maxBorrow) {
        toast.error(`Maximum borrowable amount is ${maxBorrow.toFixed(4)} MTK`);
        return;
      }

      await borrow(borrowAmount);
      toast.success('Borrowed successfully!');
      await refetchPosition();
      setBorrowAmount('');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      {/* Position Overview */}
      <div className="bg-gray-100 p-4 rounded-lg">
        <h3>Your Position</h3>
        <p>Collateral: {collateral} WETH</p>
        <p>Debt: {debt} MTK</p>
        <p>LTV: {ltv.toFixed(2)}%</p>
        <p className={healthFactorStatus.color}>
          Health Factor: {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
          ({healthFactorStatus.label})
        </p>
        <p>Max Borrow: {maxBorrow.toFixed(4)} MTK</p>
      </div>

      {/* Deposit Collateral */}
      <div>
        <h3>Step 1: Deposit Collateral</h3>
        <input
          type="text"
          value={collateralAmount}
          onChange={(e) => setCollateralAmount(e.target.value)}
          placeholder="ETH amount"
        />
        <button
          onClick={handleDepositCollateral}
          disabled={isDepositingCollateral}
        >
          {isDepositingCollateral ? 'Depositing...' : 'Deposit Collateral'}
        </button>
      </div>

      {/* Borrow */}
      <div>
        <h3>Step 2: Borrow MTK</h3>
        <input
          type="text"
          value={borrowAmount}
          onChange={(e) => setBorrowAmount(e.target.value)}
          placeholder="MTK amount"
        />
        <button
          onClick={handleBorrow}
          disabled={isBorrowing || maxBorrow === 0}
        >
          {isBorrowing ? 'Borrowing...' : 'Borrow'}
        </button>
        <p className="text-sm text-gray-600">
          Max: {maxBorrow.toFixed(4)} MTK
        </p>
      </div>
    </div>
  );
};

export default BorrowWithCollateral;
```

## 🎯 Senaryo 3: Liquidation (Tasfiye) Arayüzü

```javascript
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useLiquidation, useUserBalances } from '../hooks';
import { parseErrorMessage } from '../utils/helpers';
import { isValidAddress } from '../utils/helpers';

const LiquidationInterface = () => {
  const [targetAddress, setTargetAddress] = useState('');
  const [repayAmount, setRepayAmount] = useState('');
  
  const {
    useIsLiquidatable,
    useHealthFactor,
    liquidate,
    liquidationBonus,
    calculateLiquidationProfit,
    isPending
  } = useLiquidation();
  
  const { mtkBalance } = useUserBalances();
  
  // Check if address is liquidatable
  const { isLiquidatable, isLoading: checkingLiquidation } = 
    useIsLiquidatable(targetAddress);
  const { healthFactor, isLoading: loadingHealth } = 
    useHealthFactor(targetAddress);

  const handleLiquidate = async () => {
    try {
      if (!targetAddress || !isValidAddress(targetAddress)) {
        toast.error('Please enter a valid address');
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

      await liquidate(targetAddress, repayAmount);
      toast.success('Liquidation successful!');
      
      const profit = calculateLiquidationProfit(repayAmount);
      toast.success(`You earned ${profit} MTK as liquidation bonus!`);
      
      setTargetAddress('');
      setRepayAmount('');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  const profit = repayAmount ? calculateLiquidationProfit(repayAmount) : '0';

  return (
    <div className="space-y-4">
      <h2>Liquidation Interface</h2>
      
      <div>
        <p>Your MTK Balance: {mtkBalance}</p>
        <p>Liquidation Bonus: {liquidationBonus}%</p>
      </div>

      {/* Target Address Input */}
      <div>
        <label>Target Address</label>
        <input
          type="text"
          value={targetAddress}
          onChange={(e) => setTargetAddress(e.target.value)}
          placeholder="0x..."
        />
      </div>

      {/* Position Info */}
      {targetAddress && isValidAddress(targetAddress) && (
        <div className="bg-gray-100 p-4 rounded-lg">
          <h3>Position Info</h3>
          {loadingHealth || checkingLiquidation ? (
            <p>Loading...</p>
          ) : (
            <>
              <p>Health Factor: {healthFactor.toFixed(2)}</p>
              <p>Status: {isLiquidatable ? '🔴 Liquidatable' : '🟢 Healthy'}</p>
            </>
          )}
        </div>
      )}

      {/* Liquidation Action */}
      {isLiquidatable && (
        <div>
          <label>Repay Amount (MTK)</label>
          <input
            type="text"
            value={repayAmount}
            onChange={(e) => setRepayAmount(e.target.value)}
            placeholder="Amount to repay"
          />
          
          {repayAmount && (
            <div className="bg-green-100 p-2 rounded mt-2">
              <p>Expected Profit: {profit} MTK ({liquidationBonus}% bonus)</p>
            </div>
          )}
          
          <button
            onClick={handleLiquidate}
            disabled={isPending}
            className="mt-2"
          >
            {isPending ? 'Liquidating...' : 'Liquidate Position'}
          </button>
        </div>
      )}
    </div>
  );
};

export default LiquidationInterface;
```

## 🎯 Senaryo 4: Dashboard - Protokol İstatistikleri

```javascript
import { useEffect } from 'react';
import { useProtocolStats, useUserPosition } from '../hooks';
import { formatUSD, formatPercentage } from '../utils/formatters';
import { REFRESH_INTERVALS } from '../utils/constants';

const ProtocolDashboard = () => {
  const {
    totalLiquidity,
    totalBorrowed,
    totalCollateral,
    tvl,
    utilizationRate,
    borrowAPY,
    depositAPY,
    refetchAll: refetchStats
  } = useProtocolStats();

  const {
    deposit,
    debt,
    collateral,
    totalValue,
    healthFactor,
    healthFactorStatus,
    refetchPosition
  } = useUserPosition();

  // Auto-refresh every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchStats();
      refetchPosition();
    }, REFRESH_INTERVALS.PROTOCOL_STATS);

    return () => clearInterval(interval);
  }, [refetchStats, refetchPosition]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Protocol Stats */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">Protocol Statistics</h2>
        
        <div className="space-y-3">
          <div>
            <p className="text-gray-600">Total Value Locked</p>
            <p className="text-3xl font-bold">{formatUSD(tvl)}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600">Total Liquidity</p>
              <p className="text-xl font-semibold">{totalLiquidity} MTK</p>
            </div>
            <div>
              <p className="text-gray-600">Total Borrowed</p>
              <p className="text-xl font-semibold">{totalBorrowed} MTK</p>
            </div>
          </div>

          <div>
            <p className="text-gray-600">Total Collateral</p>
            <p className="text-xl font-semibold">{totalCollateral} WETH</p>
          </div>

          <div>
            <p className="text-gray-600">Utilization Rate</p>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div 
                className="bg-blue-600 h-2.5 rounded-full" 
                style={{ width: `${utilizationRate}%` }}
              />
            </div>
            <p className="text-sm mt-1">{formatPercentage(utilizationRate)}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600">Deposit APY</p>
              <p className="text-green-600 font-semibold">{formatPercentage(depositAPY)}</p>
            </div>
            <div>
              <p className="text-gray-600">Borrow APY</p>
              <p className="text-red-600 font-semibold">{formatPercentage(borrowAPY)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* User Position */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">Your Position</h2>
        
        <div className="space-y-3">
          <div>
            <p className="text-gray-600">Total Position Value</p>
            <p className="text-3xl font-bold">{formatUSD(totalValue)}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600">Deposits</p>
              <p className="text-xl font-semibold">{deposit} MTK</p>
            </div>
            <div>
              <p className="text-gray-600">Collateral</p>
              <p className="text-xl font-semibold">{collateral} WETH</p>
            </div>
          </div>

          <div>
            <p className="text-gray-600">Debt</p>
            <p className="text-xl font-semibold text-red-600">{debt} MTK</p>
          </div>

          <div className={`p-4 rounded-lg ${
            healthFactorStatus.status === 'safe' ? 'bg-green-100' :
            healthFactorStatus.status === 'warning' ? 'bg-yellow-100' :
            'bg-red-100'
          }`}>
            <p className="text-gray-600">Health Factor</p>
            <p className={`text-2xl font-bold ${healthFactorStatus.color}`}>
              {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
            </p>
            <p className="text-sm mt-1">{healthFactorStatus.label}</p>
          </div>

          {debt !== '0' && healthFactor < 1.5 && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <p className="text-yellow-700">
                ⚠️ Your position's health factor is low. Consider adding more collateral or repaying debt.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProtocolDashboard;
```

## 🎯 Senaryo 5: Çoklu Hook Kullanımı - Tam İş Akışı

```javascript
import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import {
  useLendingPool,
  useTokenApproval,
  useCollateralManager,
  useUserBalances,
  useUserPosition,
  usePriceOracle
} from '../hooks';
import { parseErrorMessage } from '../utils/helpers';

const CompleteWorkflow = () => {
  const { isConnected } = useAccount();
  const [activeStep, setActiveStep] = useState(0);

  // All hooks
  const { mtkBalance, ethBalance, refetchAll: refetchBalances } = useUserBalances();
  const { approve, needsApproval, isPending: isApproving } = useTokenApproval('myToken', 'lendingPool');
  const { deposit, isPending: isDepositing } = useLendingPool();
  const { depositCollateral, isPending: isDepositingCollateral } = useCollateralManager();
  const { borrow, isPending: isBorrowing } = useLendingPool();
  const { refetchPosition } = useUserPosition();
  const { mtkPrice, wethPrice } = usePriceOracle();

  // Workflow steps
  const steps = [
    { id: 0, title: 'Approve MTK', completed: false },
    { id: 1, title: 'Deposit MTK', completed: false },
    { id: 2, title: 'Deposit Collateral', completed: false },
    { id: 3, title: 'Borrow MTK', completed: false },
  ];

  // Step handlers
  const handleStep = async (step) => {
    try {
      switch(step) {
        case 0:
          await approve('1000');
          toast.success('Approval successful!');
          setActiveStep(1);
          break;
        case 1:
          await deposit('100');
          toast.success('Deposit successful!');
          setActiveStep(2);
          break;
        case 2:
          await depositCollateral('0.1');
          toast.success('Collateral deposited!');
          setActiveStep(3);
          break;
        case 3:
          await borrow('50');
          toast.success('Borrowed successfully!');
          break;
      }
      
      // Refresh all data
      await refetchBalances();
      await refetchPosition();
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  if (!isConnected) {
    return <div>Please connect your wallet</div>;
  }

  const isProcessing = isApproving || isDepositing || isDepositingCollateral || isBorrowing;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Complete DeFi Workflow</h1>

      {/* Balances */}
      <div className="bg-gray-100 p-4 rounded-lg mb-6">
        <h2 className="font-semibold mb-2">Your Balances</h2>
        <p>ETH: {ethBalance}</p>
        <p>MTK: {mtkBalance}</p>
        <p className="text-sm text-gray-600 mt-2">
          MTK Price: ${mtkPrice} | WETH Price: ${wethPrice}
        </p>
      </div>

      {/* Workflow Steps */}
      <div className="space-y-4">
        {steps.map((step) => (
          <div 
            key={step.id}
            className={`p-4 border-2 rounded-lg ${
              activeStep === step.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
            }`}
          >
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold">
                  {step.id + 1}. {step.title}
                </h3>
              </div>
              
              {activeStep === step.id && (
                <button
                  onClick={() => handleStep(step.id)}
                  disabled={isProcessing}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {isProcessing ? 'Processing...' : 'Execute'}
                </button>
              )}
              
              {activeStep > step.id && (
                <span className="text-green-600">✓ Completed</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Success Message */}
      {activeStep > 3 && (
        <div className="mt-6 p-4 bg-green-100 border border-green-400 rounded-lg">
          <p className="text-green-800 font-semibold">
            🎉 Workflow completed successfully! You've used all major features of the protocol.
          </p>
        </div>
      )}
    </div>
  );
};

export default CompleteWorkflow;
```

## 💡 Önemli İpuçları

1. **Her zaman try-catch kullanın**: Blockchain işlemleri beklenmedik hatalar üretebilir
2. **Loading durumlarını gösterin**: Kullanıcı deneyimi için çok önemli
3. **Toast bildirimlerini kullanın**: Kullanıcıya geri bildirim verin
4. **Verileri refetch edin**: İşlem tamamlandığında UI'ı güncelleyin
5. **Validasyon yapın**: İşlem göndermeden önce değerleri kontrol edin
6. **Gas fee'leri için ETH kontrolü**: Kullanıcının gas için yeterli ETH'si olduğundan emin olun

## 🧪 Test Etme

Hook'ları test etmek için:

```javascript
// Test component
const HookTester = () => {
  const lendingPool = useLendingPool();
  const collateral = useCollateralManager();
  const position = useUserPosition();
  
  console.log('LendingPool:', lendingPool);
  console.log('Collateral:', collateral);
  console.log('Position:', position);
  
  return <div>Check console for hook data</div>;
};
```

Bu örnekleri kullanarak hook'larınızı projede kolayca entegre edebilirsiniz!

