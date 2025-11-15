# Hook Testing Guide

Bu rehber, oluşturulan custom hook'ların nasıl test edileceğini adım adım gösterir.

## 🚀 Ön Hazırlık

### 1. Hardhat Node'u Başlatın
```bash
# Terminal 1
npx hardhat node
```

### 2. Contract'ları Deploy Edin
```bash
# Terminal 2
npx hardhat run scripts/deploy.js --network localhost
```

Contract adreslerini kopyalayın ve `frontend/src/utils/constants.js` dosyasına yapıştırın.

### 3. ABI'ları Export Edin
```bash
node scripts/export-abis.js
```

### 4. Frontend'i Başlatın
```bash
cd frontend
npm run dev
```

### 5. MetaMask'ı Yapılandırın
- Network: Localhost 8545
- RPC URL: http://127.0.0.1:8545
- Chain ID: 1337
- Hardhat'ten bir private key import edin

## 🧪 Test Senaryoları

### Test 1: Temel Veri Okuma

**Amaç:** Hook'ların contract'lardan veri okuyabildiğini doğrulama

**Kod:**
```javascript
// Test component oluşturun: frontend/src/pages/HookTest.jsx
import { useProtocolStats, useUserBalances, usePriceOracle } from '../hooks';

const HookTest = () => {
  const stats = useProtocolStats();
  const balances = useUserBalances();
  const prices = usePriceOracle();

  return (
    <div className="p-6">
      <h1>Hook Test Page</h1>
      
      <div className="mt-4">
        <h2>Protocol Stats</h2>
        <pre>{JSON.stringify({
          totalLiquidity: stats.totalLiquidity,
          totalBorrowed: stats.totalBorrowed,
          tvl: stats.tvl,
        }, null, 2)}</pre>
      </div>

      <div className="mt-4">
        <h2>User Balances</h2>
        <pre>{JSON.stringify({
          eth: balances.ethBalance,
          mtk: balances.mtkBalance,
        }, null, 2)}</pre>
      </div>

      <div className="mt-4">
        <h2>Prices</h2>
        <pre>{JSON.stringify({
          mtk: prices.mtkPrice,
          weth: prices.wethPrice,
        }, null, 2)}</pre>
      </div>
    </div>
  );
};

export default HookTest;
```

**Beklenen Sonuç:**
- Tüm veriler başarıyla yüklenmeli
- Fiyatlar 0'dan büyük olmalı
- Wallet bağlıysa balance'lar görünmeli

### Test 2: Token Approval

**Adımlar:**
1. MTK token mint edin (Hardhat console'da)
```javascript
npx hardhat console --network localhost

const MyToken = await ethers.getContractFactory("MyToken");
const myToken = await MyToken.attach("YOUR_MTK_ADDRESS");
await myToken.mint("YOUR_WALLET_ADDRESS", ethers.parseEther("10000"));
```

2. Approval test component'i:
```javascript
import { useTokenApproval } from '../hooks';
import { toast } from 'react-hot-toast';

const ApprovalTest = () => {
  const {
    balance,
    allowance,
    approve,
    isPending,
    isSuccess
  } = useTokenApproval('myToken', 'lendingPool');

  const handleApprove = async () => {
    try {
      await approve('1000');
      toast.success('Approval successful!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div>
      <p>Balance: {balance} MTK</p>
      <p>Allowance: {allowance} MTK</p>
      <button onClick={handleApprove} disabled={isPending}>
        Approve 1000 MTK
      </button>
      {isSuccess && <p>✓ Approved!</p>}
    </div>
  );
};
```

**Beklenen Sonuç:**
- MetaMask açılmalı
- Transaction confirm edilmeli
- Allowance artmalı

### Test 3: Deposit İşlemi

**Kod:**
```javascript
import { useState } from 'react';
import { useLendingPool, useTokenApproval } from '../hooks';
import { toast } from 'react-hot-toast';

const DepositTest = () => {
  const [amount, setAmount] = useState('100');
  const { 
    currentDeposit, 
    deposit, 
    isPending 
  } = useLendingPool();
  
  const { 
    needsApproval, 
    approve 
  } = useTokenApproval('myToken', 'lendingPool');

  const handleDeposit = async () => {
    try {
      if (needsApproval(amount)) {
        toast.info('Approving...');
        await approve(amount);
      }
      
      toast.info('Depositing...');
      await deposit(amount);
      toast.success('Deposit successful!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div>
      <p>Current Deposit: {currentDeposit} MTK</p>
      <input 
        value={amount} 
        onChange={(e) => setAmount(e.target.value)} 
      />
      <button onClick={handleDeposit} disabled={isPending}>
        Deposit
      </button>
    </div>
  );
};
```

**Beklenen Sonuç:**
- İki transaction (approve + deposit) veya bir transaction (deposit)
- Current deposit artmalı
- Balance azalmalı

### Test 4: Collateral ve Borrow

**Kod:**
```javascript
import { useState } from 'react';
import { 
  useCollateralManager, 
  useLendingPool, 
  useUserPosition 
} from '../hooks';
import { toast } from 'react-hot-toast';

const CollateralBorrowTest = () => {
  const [collateralAmount, setCollateralAmount] = useState('0.1');
  const [borrowAmount, setBorrowAmount] = useState('50');
  
  const { depositCollateral } = useCollateralManager();
  const { borrow } = useLendingPool();
  const { 
    collateral, 
    debt, 
    maxBorrow, 
    healthFactor 
  } = useUserPosition();

  const handleDepositCollateral = async () => {
    try {
      await depositCollateral(collateralAmount);
      toast.success('Collateral deposited!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleBorrow = async () => {
    try {
      await borrow(borrowAmount);
      toast.success('Borrowed!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div>
      <h2>Position</h2>
      <p>Collateral: {collateral} WETH</p>
      <p>Debt: {debt} MTK</p>
      <p>Max Borrow: {maxBorrow.toFixed(4)} MTK</p>
      <p>Health Factor: {healthFactor === Infinity ? '∞' : healthFactor.toFixed(2)}</p>

      <div className="mt-4">
        <input 
          value={collateralAmount} 
          onChange={(e) => setCollateralAmount(e.target.value)} 
        />
        <button onClick={handleDepositCollateral}>
          Deposit Collateral
        </button>
      </div>

      <div className="mt-4">
        <input 
          value={borrowAmount} 
          onChange={(e) => setBorrowAmount(e.target.value)} 
        />
        <button onClick={handleBorrow}>
          Borrow
        </button>
      </div>
    </div>
  );
};
```

**Beklenen Sonuç:**
- Collateral artmalı
- Borrow sonrası debt artmalı
- Health factor hesaplanmalı

### Test 5: Liquidation Check

**Kod:**
```javascript
import { useState } from 'react';
import { useLiquidation } from '../hooks';

const LiquidationTest = () => {
  const [address, setAddress] = useState('');
  const { 
    useIsLiquidatable, 
    useHealthFactor 
  } = useLiquidation();
  
  const { isLiquidatable } = useIsLiquidatable(address);
  const { healthFactor } = useHealthFactor(address);

  return (
    <div>
      <input 
        placeholder="Address to check"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
      
      {address && (
        <div>
          <p>Health Factor: {healthFactor.toFixed(2)}</p>
          <p>Liquidatable: {isLiquidatable ? '🔴 Yes' : '🟢 No'}</p>
        </div>
      )}
    </div>
  );
};
```

## ✅ Test Checklist

### Hook Test Checklist

- [ ] **useProtocolStats**
  - [ ] TVL hesaplanıyor
  - [ ] Total liquidity okunuyor
  - [ ] Total borrowed okunuyor
  - [ ] Utilization rate hesaplanıyor

- [ ] **useUserBalances**
  - [ ] ETH balance okunuyor
  - [ ] MTK balance okunuyor
  - [ ] WETH balance okunuyor
  - [ ] Allowance'lar okunuyor

- [ ] **usePriceOracle**
  - [ ] MTK fiyatı okunuyor
  - [ ] WETH fiyatı okunuyor
  - [ ] USD hesaplamaları çalışıyor

- [ ] **useTokenApproval**
  - [ ] Allowance okunuyor
  - [ ] Approve fonksiyonu çalışıyor
  - [ ] needsApproval kontrolü çalışıyor
  - [ ] Transaction pending/success state'leri çalışıyor

- [ ] **useLendingPool**
  - [ ] Current deposit okunuyor
  - [ ] Current debt okunuyor
  - [ ] Deposit fonksiyonu çalışıyor
  - [ ] Withdraw fonksiyonu çalışıyor
  - [ ] Borrow fonksiyonu çalışıyor
  - [ ] Repay fonksiyonu çalışıyor

- [ ] **useCollateralManager**
  - [ ] Collateral balance okunuyor
  - [ ] Collateral value (USD) okunuyor
  - [ ] Deposit collateral çalışıyor (ETH)
  - [ ] Withdraw collateral çalışıyor

- [ ] **useUserPosition**
  - [ ] LTV hesaplanıyor
  - [ ] Health factor hesaplanıyor
  - [ ] Max borrow hesaplanıyor
  - [ ] Risk durumları doğru (isAtRisk, isLiquidatable)
  - [ ] Status helper'lar çalışıyor

- [ ] **useLiquidation**
  - [ ] isLiquidatable kontrolü çalışıyor
  - [ ] Health factor okunuyor
  - [ ] Liquidation fonksiyonu çalışıyor
  - [ ] Profit hesaplamaları doğru

## 🐛 Common Issues & Solutions

### Issue 1: "Contract not found for this network"
**Çözüm:** 
- Chain ID'yi kontrol edin (1337 olmalı)
- `constants.js`'de contract adresleri doğru girilmiş mi?

### Issue 2: "User rejected transaction"
**Çözüm:**
- Normal - kullanıcı transaction'ı iptal etti
- Hata yönetimi eklendi mi kontrol edin

### Issue 3: "Insufficient funds"
**Çözüm:**
- Token mint edin
- Gas için yeterli ETH var mı?

### Issue 4: Data loading infinite
**Çözüm:**
- Contract adresleri doğru mu?
- ABI'lar export edildi mi?
- Hardhat node çalışıyor mu?

### Issue 5: "Unauthorized" error
**Çözüm:**
- Token approve edilmemiş
- `useTokenApproval` hook'unu kullanın

## 📊 Test Sonuçları Tablosu

Testlerinizi takip etmek için:

| Hook | Test Durumu | Notlar |
|------|-------------|--------|
| useProtocolStats | ⬜ | |
| useUserBalances | ⬜ | |
| usePriceOracle | ⬜ | |
| useTokenApproval | ⬜ | |
| useLendingPool | ⬜ | |
| useCollateralManager | ⬜ | |
| useUserPosition | ⬜ | |
| useLiquidation | ⬜ | |

Legend: ⬜ Pending | ⏳ Testing | ✅ Pass | ❌ Fail

## 🎯 İleri Seviye Test

### Auto-refresh Test
```javascript
useEffect(() => {
  const interval = setInterval(() => {
    refetchAll();
  }, 10000); // Her 10 saniye

  return () => clearInterval(interval);
}, []);
```

### Multiple Transactions Test
```javascript
const handleMultipleOps = async () => {
  await deposit('100');
  await depositCollateral('0.5');
  await borrow('50');
  // Tüm işlemler sırayla tamamlanmalı
};
```

### Error Recovery Test
```javascript
try {
  await borrow('999999'); // Çok yüksek miktar
} catch (error) {
  console.log('Expected error:', error);
  // Error handling çalışmalı
}
```

## 🎓 Best Practices

1. **Her zaman try-catch kullanın**
2. **Loading state'leri gösterin**
3. **Error messages user-friendly olmalı**
4. **Success feedback verin (toast)**
5. **Data'yı transaction sonrası refetch edin**
6. **Validasyonları frontend'de yapın**
7. **Gas estimation'ı kullanıcıya gösterin**

Happy Testing! 🚀

