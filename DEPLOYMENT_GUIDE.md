# Deployment Guide

Bu rehber, Lending-Borrowing protokolünü BlockDAG veya başka bir EVM uyumlu ağa nasıl deploy edeceğinizi açıklar.

## Ön Gereksinimler

1. Node.js ve npm kurulu olmalı
2. Hardhat kurulumu için gerekli bağımlılıklar

```bash
npm install
```

## 1. Yerel Test Ağında Deployment

### Adım 1: Local Hardhat Node Başlatın

Terminal 1'de:
```bash
npx hardhat node
```

### Adım 2: Kontratları Deploy Edin

Terminal 2'de:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### Adım 3: Örnek Kullanımı Test Edin

```bash
npx hardhat run scripts/example-usage.js --network localhost
```

## 2. BlockDAG Ağına Deployment

### Adım 1: Ağ Yapılandırması

`hardhat.config.js` dosyasını düzenleyin:

```javascript
networks: {
  blockdag: {
    url: "BLOCKDAG_RPC_URL",
    accounts: ["YOUR_PRIVATE_KEY"],
    chainId: CHAIN_ID
  }
}
```

### Adım 2: Deploy

```bash
npx hardhat run scripts/deploy.js --network blockdag
```

## 3. Deployment Sonrası Yapılandırma

### A. Fiyat Oracle'ını Ayarlayın

```javascript
// PriceOracle kontratından
await priceOracle.setPrice(myTokenAddress, ethers.parseEther("1")); // 1 MTK = $1
await priceOracle.setPrice(wethAddress, ethers.parseEther("2000")); // 1 WETH = $2000
```

### B. Teminat Tokenlerini Ekleyin

```javascript
// CollateralManager kontratından
await collateralManager.addSupportedToken(wethAddress);
await collateralManager.addSupportedToken(myTokenAddress);
```

### C. Liquidatable Tokenleri Ekleyin

```javascript
// LiquidationManager kontratından
await liquidationManager.addLiquidatableToken(wethAddress);
await liquidationManager.addLiquidatableToken(myTokenAddress);
```

## 4. Kontrat Adresleri

Deploy sonrası aşağıdaki adresleri kaydedin:

| Kontrat | Adres |
|---------|-------|
| MyToken | `0x...` |
| PriceOracle | `0x...` |
| CollateralManager | `0x...` |
| LendingPool | `0x...` |
| LiquidationManager | `0x...` |

## 5. Güvenlik Kontrolleri

Deploy öncesi:
- [ ] Private key'ler güvenli bir şekilde saklanıyor
- [ ] Kontratlar audit edildi
- [ ] Test ağında kapsamlı testler yapıldı
- [ ] Tüm parametreler doğru ayarlandı
- [ ] Owner adresi doğru

Deploy sonrası:
- [ ] Kontrat adresleri doğrulandı
- [ ] İlk token fiyatları ayarlandı
- [ ] Teminat tokenleri eklendi
- [ ] Liquidatable tokenler ayarlandı
- [ ] Test işlemleri başarılı

## 6. Monitoring ve Maintenance

### Fiyat Güncellemeleri

Oracle fiyatlarını düzenli olarak güncelleyin:

```javascript
await priceOracle.setPrice(tokenAddress, newPrice);
```

### Faiz Oranı Ayarları

Piyasa koşullarına göre faiz oranlarını güncelleyin:

```javascript
await lendingPool.setInterestRates(newBorrowRate, newDepositRate);
```

### Liquidation Monitoring

Liquidatable pozisyonları kontrol edin:

```javascript
const isLiquidatable = await liquidationManager.isLiquidatable(borrowerAddress);
const healthFactor = await liquidationManager.getHealthFactor(borrowerAddress);
```

## 7. Acil Durum Prosedürleri

### Kontrat Durdurma

Kritik bir güvenlik sorunu durumunda:

1. Yeni borçlanmaları durdurmak için faiz oranlarını çok yüksek yapın
2. Fiyat oracle'ını güncellemeden önce iki kez kontrol edin
3. Büyük miktarlardaki işlemleri izleyin

### Owner Yetkilerini Transfer Etme

```javascript
await contract.transferOwnership(newOwnerAddress);
```

## 8. Testnet Adresleri (Örnek)

### Ethereum Sepolia
- MyToken: `0x...`
- PriceOracle: `0x...`
- CollateralManager: `0x...`
- LendingPool: `0x...`
- LiquidationManager: `0x...`

## 9. Kullanıcı Arayüzü Entegrasyonu

Frontend entegrasyonu için:

```javascript
import { ethers } from 'ethers';

// Contract instance
const lendingPool = new ethers.Contract(
  LENDING_POOL_ADDRESS,
  LendingPoolABI,
  signer
);

// Deposit
await myToken.approve(LENDING_POOL_ADDRESS, amount);
await lendingPool.deposit(amount);

// Borrow
await lendingPool.borrow(amount);
```

## 10. Sık Sorulan Sorular

**S: Deployment maliyeti nedir?**
C: Gas fiyatlarına bağlı olarak değişir, ancak tüm kontratlar için yaklaşık 5-10 milyon gas gerekir.

**S: Oracle fiyatları ne sıklıkla güncellenmeli?**
C: Yüksek volatilite dönemlerinde saatte bir, normal koşullarda günde birkaç kez.

**S: LTV oranları değiştirilebilir mi?**
C: Şu anki versiyonda sabit (%70 max LTV, %80 liquidation threshold). Değiştirmek için kontratın yeniden deploy edilmesi gerekir.

## Destek

Sorularınız için issue açabilir veya iletişime geçebilirsiniz.

