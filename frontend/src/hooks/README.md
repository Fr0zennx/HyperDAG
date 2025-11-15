# Custom React Hooks Documentation

Bu klasör, DeFi Lending Protocol smart contract'larıyla etkileşim için kullanılan özel React Hook'larını içerir. Tüm hook'lar Wagmi v2 API'sini kullanır.

## 📚 Mevcut Hook'lar

### 1. useLendingPool
**Amaç:** LendingPool contract'ıyla etkileşim - deposit, withdraw, borrow, repay işlemleri

**Kullanım:**
```javascript
import { useLendingPool } from '../hooks';

const MyComponent = () => {
  const {
    currentDeposit,    // Kullanıcının mevcut yatırımı (formatted)
    currentDebt,       // Kullanıcının mevcut borcu (formatted)
    totalLiquidity,    // Protokol toplam likidite
    deposit,           // Yatırım fonksiyonu
    withdraw,          // Çekme fonksiyonu
    borrow,            // Borç alma fonksiyonu
    repay,             // Borç ödeme fonksiyonu
    isPending,         // İşlem bekliyor mu?
    isSuccess,         // İşlem başarılı mı?
    refetchAll,        // Tüm verileri yenile
  } = useLendingPool();

  const handleDeposit = async () => {
    await deposit('100'); // 100 MTK yatır
  };

  return (
    <div>
      <p>Your Deposit: {currentDeposit} MTK</p>
      <button onClick={handleDeposit} disabled={isPending}>
        Deposit
      </button>
    </div>
  );
};
```

### 2. useTokenApproval
**Amaç:** Token onayı (approve) yönetimi

**Kullanım:**
```javascript
import { useTokenApproval } from '../hooks';

const ApproveButton = () => {
  const {
    allowance,           // Mevcut onay miktarı
    balance,             // Token bakiyesi
    needsApproval,       // Onay gerekli mi? (fonksiyon)
    approve,             // Onay fonksiyonu
    approveMax,          // Maksimum onay fonksiyonu
    isPending,           // İşlem bekliyor mu?
  } = useTokenApproval('myToken', 'lendingPool');

  const handleApprove = async () => {
    await approveMax(); // Max onay ver
  };

  return (
    <div>
      <p>Allowance: {allowance} MTK</p>
      <button onClick={handleApprove} disabled={isPending}>
        Approve
      </button>
    </div>
  );
};
```

### 3. useCollateralManager
**Amaç:** Collateral (teminat) yönetimi - WETH/ETH deposit ve withdraw

**Kullanım:**
```javascript
import { useCollateralManager } from '../hooks';

const CollateralComponent = () => {
  const {
    collateralBalance,      // Teminat bakiyesi (formatted)
    collateralValue,        // Teminat değeri (USD)
    depositCollateral,      // Teminat yatırma (ETH)
    withdrawCollateral,     // Teminat çekme
    isPending,
    isSuccess,
  } = useCollateralManager();

  const handleDeposit = async () => {
    await depositCollateral('1'); // 1 ETH yatır
  };

  return (
    <div>
      <p>Collateral: {collateralBalance} WETH</p>
      <p>Value: ${collateralValue}</p>
      <button onClick={handleDeposit} disabled={isPending}>
        Deposit Collateral
      </button>
    </div>
  );
};
```

### 4. useLiquidation
**Amaç:** Liquidation (tasfiye) işlemleri ve kontrolü

**Kullanım:**
```javascript
import { useLiquidation } from '../hooks';

const LiquidationComponent = ({ userAddress }) => {
  const {
    useIsLiquidatable,           // Tasfiye edilebilir mi? (hook)
    useHealthFactor,             // Health factor (hook)
    liquidate,                   // Tasfiye fonksiyonu
    liquidationBonus,            // Tasfiye bonusu %
    calculateLiquidationProfit,  // Kar hesaplama
  } = useLiquidation();

  const { isLiquidatable } = useIsLiquidatable(userAddress);
  const { healthFactor } = useHealthFactor(userAddress);

  const handleLiquidate = async () => {
    await liquidate(userAddress, '50'); // 50 MTK borç öde
  };

  return (
    <div>
      <p>Health Factor: {healthFactor}</p>
      <p>Liquidatable: {isLiquidatable ? 'Yes' : 'No'}</p>
      {isLiquidatable && (
        <button onClick={handleLiquidate}>
          Liquidate Position
        </button>
      )}
    </div>
  );
};
```

### 5. useProtocolStats
**Amaç:** Protokol genelindeki istatistikleri okuma (dashboard için)

**Kullanım:**
```javascript
import { useProtocolStats } from '../hooks';

const Dashboard = () => {
  const {
    totalLiquidity,      // Toplam likidite
    totalBorrowed,       // Toplam borçlanma
    totalCollateral,     // Toplam teminat
    tvl,                 // Total Value Locked (USD)
    utilizationRate,     // Kullanım oranı %
    borrowAPY,           // Borçlanma APY
    depositAPY,          // Yatırım APY
    refetchAll,          // Tüm verileri yenile
  } = useProtocolStats();

  return (
    <div>
      <h2>Protocol Statistics</h2>
      <p>TVL: ${tvl.toFixed(2)}</p>
      <p>Total Liquidity: {totalLiquidity} MTK</p>
      <p>Total Borrowed: {totalBorrowed} MTK</p>
      <p>Utilization: {utilizationRate.toFixed(2)}%</p>
      <p>Borrow APY: {borrowAPY}%</p>
      <p>Deposit APY: {depositAPY}%</p>
    </div>
  );
};
```

### 6. useUserBalances
**Amaç:** Kullanıcının token bakiyelerini ve onaylarını okuma

**Kullanım:**
```javascript
import { useUserBalances } from '../hooks';

const BalanceDisplay = () => {
  const {
    ethBalance,              // ETH bakiyesi
    mtkBalance,              // MTK bakiyesi
    wethBalance,             // WETH bakiyesi
    mtkAllowanceLending,     // MTK onayı (LendingPool)
    hasSufficientBalance,    // Yeterli bakiye var mı? (fonksiyon)
    refetchAll,              // Tüm bakiyeleri yenile
  } = useUserBalances();

  return (
    <div>
      <p>ETH: {ethBalance}</p>
      <p>MTK: {mtkBalance}</p>
      <p>WETH: {wethBalance}</p>
    </div>
  );
};
```

### 7. usePriceOracle
**Amaç:** Token fiyatlarını okuma ve USD hesaplamaları

**Kullanım:**
```javascript
import { usePriceOracle } from '../hooks';

const PriceDisplay = () => {
  const {
    mtkPrice,              // MTK fiyatı (USD)
    wethPrice,             // WETH fiyatı (USD)
    calculateValueInUSD,   // Token değerini USD'ye çevir
    convertUSDToToken,     // USD'yi token'a çevir
    refetchAll,
  } = usePriceOracle();

  const mtkValueInUSD = calculateValueInUSD('100', 'mtk');

  return (
    <div>
      <p>MTK Price: ${mtkPrice}</p>
      <p>WETH Price: ${wethPrice}</p>
      <p>100 MTK = ${mtkValueInUSD}</p>
    </div>
  );
};
```

### 8. useUserPosition
**Amaç:** Kullanıcının pozisyonunu (LTV, health factor, vb.) hesaplama ve takip etme

**Kullanım:**
```javascript
import { useUserPosition } from '../hooks';

const PositionDisplay = () => {
  const {
    deposit,              // Yatırım miktarı
    debt,                 // Borç miktarı
    collateral,           // Teminat miktarı
    totalValue,           // Toplam pozisyon değeri (USD)
    ltv,                  // Loan-to-Value oranı %
    healthFactor,         // Health factor
    maxBorrow,            // Maksimum borçlanabilir miktar
    isAtRisk,             // Risk altında mı?
    isLiquidatable,       // Tasfiye edilebilir mi?
    healthFactorStatus,   // Health factor durumu (color, label)
    ltvStatus,            // LTV durumu
    refetchPosition,      // Pozisyonu yenile
  } = useUserPosition();

  return (
    <div>
      <h2>Your Position</h2>
      <p>Total Value: ${totalValue.toFixed(2)}</p>
      <p>Deposit: {deposit} MTK</p>
      <p>Collateral: {collateral} WETH</p>
      <p>Debt: {debt} MTK</p>
      <p>LTV: {ltv.toFixed(2)}%</p>
      <p className={healthFactorStatus.color}>
        Health Factor: {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}
        ({healthFactorStatus.label})
      </p>
      {isAtRisk && <p className="text-warning">⚠️ Position at risk!</p>}
      {isLiquidatable && <p className="text-danger">🚨 Position liquidatable!</p>}
    </div>
  );
};
```

## 🎯 Önemli Notlar

### 1. Veri Formatları
- **Formatted değerler:** String olarak döner, UI'da göstermek için kullanın (örn: `currentDeposit`)
- **Raw değerler:** BigInt olarak döner, hesaplamalar için kullanın (örn: `currentDepositRaw`)

### 2. İşlem Durumları
Tüm write fonksiyonları (deposit, withdraw, vb.) şu durumları döner:
- `isPending`: İşlem bekliyor (kullanıcı onayladı, blockchain'de bekliyor)
- `isSuccess`: İşlem başarıyla tamamlandı
- `error`: Hata oluştu
- `hash`: Transaction hash

### 3. Refetch Fonksiyonları
Her hook, verileri yenilemek için `refetch` fonksiyonları sağlar:
```javascript
const { refetchAll, refetchDeposit } = useLendingPool();

// İşlem tamamlandığında verileri yenile
useEffect(() => {
  if (isSuccess) {
    refetchAll();
  }
}, [isSuccess]);
```

### 4. Hata Yönetimi
Hook'lar hata fırlatabilir, bunları try-catch ile yakalayın:
```javascript
const handleDeposit = async () => {
  try {
    await deposit('100');
    toast.success('Deposit successful!');
  } catch (error) {
    toast.error(parseErrorMessage(error));
  }
};
```

### 5. Loading Durumları
Hook'lar loading durumları sağlar:
```javascript
const { currentDeposit, isLoadingData } = useLendingPool();

if (isLoadingData) return <LoadingSpinner />;
```

## 🔄 Tipik Kullanım Akışı

### Yatırım (Deposit) Akışı
1. Kullanıcı bakiyesini kontrol et (`useUserBalances`)
2. Token onayını kontrol et (`useTokenApproval.needsApproval`)
3. Gerekirse onay ver (`useTokenApproval.approve`)
4. Yatırım yap (`useLendingPool.deposit`)
5. İşlem tamamlanınca verileri yenile (`refetchAll`)

```javascript
const DepositFlow = () => {
  const [amount, setAmount] = useState('');
  const { mtkBalance } = useUserBalances();
  const { needsApproval, approve, isPending: isApproving } = useTokenApproval('myToken', 'lendingPool');
  const { deposit, isPending: isDepositing, isSuccess } = useLendingPool();

  const handleDeposit = async () => {
    try {
      // 1. Check if approval needed
      if (needsApproval(amount)) {
        await approve(amount);
        toast.success('Approval successful!');
      }
      
      // 2. Deposit
      await deposit(amount);
      toast.success('Deposit successful!');
    } catch (error) {
      toast.error(parseErrorMessage(error));
    }
  };

  return (
    <div>
      <p>Balance: {mtkBalance} MTK</p>
      <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
      <Button 
        onClick={handleDeposit} 
        disabled={isApproving || isDepositing}
      >
        {isApproving ? 'Approving...' : isDepositing ? 'Depositing...' : 'Deposit'}
      </Button>
    </div>
  );
};
```

## 📦 Import Kolaylığı

Tüm hook'ları index.js'den import edebilirsiniz:
```javascript
import {
  useLendingPool,
  useTokenApproval,
  useCollateralManager,
  useLiquidation,
  useProtocolStats,
  useUserBalances,
  usePriceOracle,
  useUserPosition,
} from '../hooks';
```

## 🛠️ Geliştirme İpuçları

1. **Otomatik Yenileme:** React Query kullanarak otomatik yenileme ekleyebilirsiniz
2. **Optimistic Updates:** UI'ı daha responsive yapmak için optimistic updates kullanabilirsiniz
3. **Error Boundaries:** Hata yönetimi için Error Boundary'ler ekleyin
4. **Type Safety:** TypeScript kullanıyorsanız tipleri ekleyin

## 🐛 Debugging

Hook'ları debug etmek için:
```javascript
const data = useLendingPool();
console.log('LendingPool Data:', data);
```

## 📖 Daha Fazla Bilgi

- Wagmi Documentation: https://wagmi.sh/
- Ethers.js Documentation: https://docs.ethers.org/
- React Hooks Best Practices: https://react.dev/reference/react

