# BlockDAG için Borç Verme-Alma Protokolü

Teminat yönetimi, faiz tahakkuku ve likidasyona sahip eksiksiz bir DeFi borç verme-alma protokolü.

## Özellikler

- **Yatır & Faiz Kazan**: Kullanıcılar MyToken (MTK) yatırarak %3 yıllık faiz kazanabilir
- **Teminata Karşı Borçlanma**: Yatırılan teminata karşı %5 yıllık faizle MTK borçlanın
- **Çoklu Teminat Desteği**: Teminat olarak birden fazla ERC20 token desteği (MyToken, WETH, vb.)
- **Otomatik Faiz Tahakkuku**: Block timestamp kullanarak zamana dayalı faiz hesaplama
- **Likidayon Sistemi**: Yetersiz teminatlı pozisyonların otomatik likidasyonu
- **Likidayon Teşvikleri**: Likidatörler için %10 bonus
- **Güvenli Mimari**: OpenZeppelin kontratları ve SafeERC20 ile inşa edilmiş

## Mimari

Protokol 5 ana akıllı kontrattan oluşur:

### 1. MyToken.sol
- Permit özellikli ERC20 token (EIP-2612)
- Ana borç verme/alma varlığı
- Sembol: MTK

### 2. PriceOracle.sol
- Owner tarafından kontrol edilen manuel fiyat besleme
- Desteklenen tüm tokenler için USD fiyatları sağlar
- Fiyatlar 18 ondalık hassasiyetle saklanır

### 3. CollateralManager.sol
- Kullanıcı teminat yatırma ve çekmelerini yönetir
- Token başına kullanıcı başına teminat bakiyelerini takip eder
- %70 LTV (Loan-to-Value) oranını uygular
- Likidasyonlar sırasında teminat el koyma işlemini yönetir

### 4. LendingPool.sol
- MyToken yatırmalarını işler (likidite sağlama)
- Teminata karşı borç taleplerini işler
- Zamana dayalı faiz hesaplar (basit faiz)
- Faiz oranları:
  - Borçlanma Oranı: %5 yıllık (500 baz puan)
  - Yatırım Oranı: %3 yıllık (300 baz puan)

### 5. LiquidationManager.sol
- Yetersiz teminatlı pozisyonları izler
- Likidayon eşiği: %80 LTV
- Likidayon bonusu: %10
- Herkes likidayon tetikleyebilir

## Ana Parametreler

| Parametre | Değer | Açıklama |
|-----------|-------|----------|
| Maksimum LTV | %70 | Borçlanma için maksimum kredi-değer oranı |
| Likidayon Eşiği | %80 | Pozisyonların likide edilebileceği LTV |
| Likidayon Bonusu | %10 | Likidatörlere ödenen bonus |
| Borçlanma Faiz Oranı | %5 | Borçlananlara yıllık faiz oranı |
| Yatırım Faiz Oranı | %3 | Yatırımcılara yıllık faiz oranı |

## Kurulum

```bash
# Bağımlılıkları yükle
npm install

# Kontratları derle
npx hardhat compile
```

## Deployment

```bash
# Yerel ağa deploy et
npx hardhat node  # Bir terminalde
npx hardhat run scripts/deploy.js --network localhost  # Başka bir terminalde

# Testnet/mainnet'e deploy et
npx hardhat run scripts/deploy.js --network <ağ-adı>
```

## Kullanım Örnekleri

### Likidite Sağlayıcıları için

```solidity
// 1. MyToken'ı onayla
myToken.approve(lendingPoolAddress, amount);

// 2. Faiz kazanmak için yatır
lendingPool.deposit(amount);

// 3. İstediğin zaman çek
lendingPool.withdraw(amount);
```

### Borçlananlar için

```solidity
// 1. Teminat tokenını onayla
collateralToken.approve(collateralManagerAddress, amount);

// 2. Teminat yatır
collateralManager.depositCollateral(collateralTokenAddress, amount);

// 3. MyToken borçlan (teminat değerinin %70'ine kadar)
lendingPool.borrow(borrowAmount);

// 4. Borcu öde
myToken.approve(lendingPoolAddress, repayAmount);
lendingPool.repay(repayAmount);

// 5. Teminatı çek
collateralManager.withdrawCollateral(collateralTokenAddress, amount);
```

### Likidatörler için

```solidity
// 1. Pozisyonun likide edilebilir olup olmadığını kontrol et
bool canLiquidate = liquidationManager.isLiquidatable(borrowerAddress);

// 2. Geri ödeme için MyToken'ı onayla
myToken.approve(liquidationManagerAddress, repayAmount);

// 3. Likide et ve teminat + %10 bonus al
liquidationManager.liquidate(borrowerAddress, repayAmount, collateralTokenAddress);
```

## Faiz Hesaplama

Faiz basit faiz formülü kullanılarak hesaplanır:

```
Faiz = Ana Para × Oran × Geçen Süre / (365 gün × 10000)
```

Burada:
- `Ana Para`: Borçlanılan veya yatırılan miktar
- `Oran`: Baz puanlarda faiz oranı (500 = %5)
- `Geçen Süre`: Son güncellemeden beri geçen saniye
- `10000`: Baz puanlar için hassasiyet
- `365 gün`: Bir yıldaki saniye

## LTV ve Likidayon

### Kredi-Değer Oranı (LTV) Hesaplama

```
LTV = (Toplam Borç / Teminat Değeri) × 100
```

### Likidayon Koşulları

Bir pozisyon şu durumlarda likide edilebilir:
- LTV > %80
- Borçlunun ödenmemiş borcu var
- Borçlunun el konulacak teminatı var

### Likidayon Süreci

1. Likidatör borçlunun borcunun bir kısmını veya tamamını öder
2. Protokol el konulacak teminatı hesaplar (borç değeri + %10 bonus)
3. Teminat borçludan likidatöre transfer edilir
4. Borçlunun borcu ödenen miktar kadar azaltılır

## Güvenlik Özellikleri

- **SafeERC20**: Tüm token transferleri OpenZeppelin'in SafeERC20'sini kullanır
- **Reentrancy Koruması**: Harici çağrılardan önce durum güncellemeleri
- **Erişim Kontrolü**: Kritik işlemler için sadece owner fonksiyonları
- **LTV Zorlaması**: Aşırı borçlanmayı önler
- **Teminat Kontrolleri**: Çekmelerden önce yeterli teminatı doğrular

## Geliştirme Yol Haritası

- [ ] Flash loan koruması ekle
- [ ] Kullanıma dayalı değişken faiz oranları uygula
- [ ] Protokol ücretleri ekle
- [ ] Yönetişim tokeni oluştur
- [ ] Çoklu imza admin kontrolleri
- [ ] Chainlink oracle entegrasyonu
- [ ] Daha fazla teminat türü desteği
- [ ] Likidayon botları

## Test

```bash
# Testleri çalıştır
npx hardhat test

# Coverage çalıştır
npx hardhat coverage
```

## Kontrat Adresleri (Örnek Deployment)

| Kontrat | Adres |
|---------|-------|
| MyToken | Yakında |
| PriceOracle | Yakında |
| CollateralManager | Yakında |
| LendingPool | Yakında |
| LiquidationManager | Yakında |

## Lisans

MIT License

## Sorumluluk Reddi

Bu eğitim/demo amaçlı bir projedir. Riski size aittir. Mainnet'e gerçek fonlarla deploy etmeden önce her zaman kapsamlı denetimler yapın.

## Destek

Sorular veya sorunlar için lütfen GitHub'da issue açın.

