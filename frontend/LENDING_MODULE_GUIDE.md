# 💰 Lending Module - Kullanım Rehberi

Lending modülü artık tamamen fonksiyonel! Bu rehber, modülün nasıl kullanılacağını adım adım açıklar.

## ✅ Tamamlanan Özellikler

### 1. 🤝 Token Approval (Onay) Sistemi
- ✅ Otomatik approval kontrolü
- ✅ Approval durumu görüntüleme
- ✅ Approve butonu (sadece gerektiğinde görünür)
- ✅ Mevcut allowance gösterimi
- ✅ Success/loading state'leri

### 2. 💸 Deposit (Yatırma) Fonksiyonu
- ✅ MTK yatırma
- ✅ Balance kontrolü
- ✅ MAX butonu (tüm bakiyeyi yatır)
- ✅ Real-time balance update
- ✅ Transaction feedback (toast notifications)
- ✅ APY bilgisi

### 3. 💵 Withdraw (Çekme) Fonksiyonu
- ✅ MTK çekme
- ✅ Deposited balance kontrolü
- ✅ MAX butonu (tüm deposit'i çek)
- ✅ Liquidity check (pool'da yeterli likidite var mı?)
- ✅ Transaction feedback

### 4. 📊 Real-time Data Display
- ✅ Wallet MTK balance
- ✅ Current deposit
- ✅ Interest earned (tahmini)
- ✅ Total liquidity
- ✅ Available liquidity
- ✅ Pool utilization (görsel gösterge)
- ✅ APY rates

## 🚀 Kullanım Senaryoları

### Senaryo 1: İlk Kez Deposit (Tam İş Akışı)

**Başlangıç Durumu:**
- Wallet'te MTK var
- Protocol'de deposit yok
- Approval yok

**Adımlar:**

1. **Lend sayfasına git**
   - URL: `http://localhost:3000/lend`
   - Wallet otomatik bağlanmalı

2. **Deposit miktarı gir**
   ```
   Amount: 100 MTK
   ```
   - Manuel gir veya "MAX" butonuna tıkla

3. **Approval Status kontrol et**
   - Kırmızı/sarı kutu görünür: "Approval Required"
   - Current Allowance gösterilir

4. **Approve MTK butonuna tıkla**
   - MetaMask açılır
   - Transaction onayla
   - "Approving..." görünür
   - Başarılı: "Token approval successful!" toast

5. **Approval Status değişir**
   - Yeşil kutu: "Approval Sufficient ✓"

6. **Deposit butonuna tıkla**
   - "Deposit" butonu aktif olur
   - MetaMask açılır
   - Transaction onayla
   - "Depositing..." görünür
   - Başarılı: "Transaction successful!" toast

7. **Sonuçları gözlemle**
   - Wallet balance azalır
   - "Your Position" panelinde deposit görünür
   - Interest earned hesaplanmaya başlar

### Senaryo 2: Ek Deposit (Approval Mevcut)

**Başlangıç Durumu:**
- Daha önce approve edilmiş
- Allowance yeterli

**Adımlar:**

1. Deposit miktarı gir (50 MTK)
2. Approval Status: "Approval Sufficient ✓" (yeşil)
3. Direkt "Deposit" butonuna tıkla
4. Transaction onayla
5. Balance güncellenir

**Not:** Eğer girilen miktar allowance'dan büyükse, tekrar approve gerekir.

### Senaryo 3: Withdraw (Çekme)

**Başlangıç Durumu:**
- Protocol'de deposit var

**Adımlar:**

1. **"Withdraw" tab'ına geç**
   - İkinci sekme

2. **Withdraw miktarı gir**
   - "Deposited: X MTK" görünür
   - MAX butonu ile tümünü çek

3. **Liquidity kontrolü**
   - Eğer pool'da yeterli likidite yoksa kırmızı uyarı

4. **Withdraw butonuna tıkla**
   - MetaMask açılır
   - Transaction onayla
   - "Withdrawing..." görünür
   - Başarılı: "Transaction successful!" toast

5. **Sonuçları gözlemle**
   - Wallet balance artar
   - Deposit azalır
   - Interest included (faiz dahil)

## 🎨 UI Özellikleri

### Ana Panel (Sol)
- **Tab Navigation:** Deposit / Withdraw geçişi
- **Input Field:** Amount girişi + MAX butonu
- **Approval Status:** Görsel durum göstergesi
  - 🟢 Yeşil: Approval yeterli
  - 🟡 Sarı: Approval gerekli
- **Action Buttons:** 
  - Approve (sadece gerekirse)
  - Deposit/Withdraw
- **Loading States:** Spinner + disabled buttons
- **Info Boxes:** Tips ve uyarılar

### Info Panel (Sağ)

#### 💼 Your Position
- Deposited: Mevcut deposit miktarı
- Interest Earned: Kazanılan faiz (tahmini)
- Total Value: Toplam değer (deposit + interest)
- Empty state: "Start earning X% APY..."

#### 🏦 Pool Info
- Deposit APY: Yıllık getiri oranı
- Total Liquidity: Pool toplam likidite
- Available: Mevcut likidite
- Utilization Bar: Görsel kullanım oranı

#### 👛 Wallet Balance
- MTK Balance: Güncel wallet bakiyesi

## 🔔 Notification (Toast) Mesajları

### Success ✅
- "Token approval successful!"
- "Transaction successful!"

### Info ℹ️
- "Approving tokens..."

### Error ❌
- "Please enter a valid amount"
- "Insufficient balance"
- "Please approve MTK first"
- "Insufficient deposited balance"
- "Insufficient Pool Liquidity"
- Contract hataları (user-friendly)

## 💡 Kullanıcı Dostu Özellikler

### 1. Akıllı Button Logic
```javascript
Approve butonu:
- Sadece approval gerekirse görünür
- Approve sırasında disable + loading

Deposit butonu:
- Approval yoksa disable
- Amount girilmemişse disable
- Transaction sırasında disable + loading
```

### 2. Real-time Updates
- Transaction sonrası otomatik data refresh
- Balance güncellemeleri
- Interest calculations
- Pool statistics

### 3. Validation
- Amount validation (pozitif sayı)
- Balance check (yeterli bakiye)
- Liquidity check (withdraw için)
- Approval check (deposit için)

### 4. Visual Feedback
- Loading spinners
- Color-coded status
- Progress bars
- Glow effects on cards
- Smooth transitions

## 🐛 Sık Karşılaşılan Durumlar

### 1. "Approval Required" Sürekli Görünüyor
**Sebep:** Allowance yeterli değil  
**Çözüm:** Approve butonuna tıkla ve transaction'ı onayla

### 2. "Insufficient balance" Hatası
**Sebep:** Wallet'te yeterli MTK yok  
**Çözüm:** MTK mint et veya daha az miktar gir

### 3. Deposit Butonu Aktif Değil
**Sebep:** Approval eksik veya amount girilmemiş  
**Çözüm:** Önce approve yap, sonra amount gir

### 4. "Insufficient Pool Liquidity"
**Sebep:** Pool'da yeterli token yok (hepsi borrow edilmiş)  
**Çözüm:** Daha az miktar çek veya likidite artana kadar bekle

### 5. Transaction Çok Uzun Sürüyor
**Sebep:** Network congestion veya gas price düşük  
**Çözüm:** MetaMask'ta transaction durumunu kontrol et, gerekirse gas price artır

## 📈 Best Practices

### Kullanıcılar İçin:

1. **İlk Deposit'te Max Approve:**
   - Gelecek deposit'ler için tekrar approve'a gerek kalmaz
   - Gas tasarrufu

2. **Interest Takibi:**
   - Interest sürekli accrues (birikir)
   - Withdraw'da otomatik dahil edilir

3. **Pool Liquidity Kontrolü:**
   - Büyük withdraw'lar öncesi available liquidity'yi kontrol et

4. **Gas Fees:**
   - Approve + Deposit = 2 transaction = 2x gas
   - Planlı approve ile tasarruf

### Geliştiriciler İçin:

1. **Hook Kullanımı:**
   ```javascript
   // Doğru
   const { deposit, isPending } = useLendingPool();
   
   // Button'da
   <Button 
     onClick={() => deposit(amount)}
     disabled={isPending}
     loading={isPending}
   />
   ```

2. **Error Handling:**
   ```javascript
   try {
     await deposit(amount);
     toast.success('Success!');
   } catch (error) {
     toast.error(parseErrorMessage(error));
   }
   ```

3. **Data Refresh:**
   ```javascript
   useEffect(() => {
     if (isSuccess) {
       refetchAll(); // Tüm verileri yenile
     }
   }, [isSuccess]);
   ```

## 🧪 Test Checklist

Test etmek için:

- [ ] Wallet bağlantısı
- [ ] MTK balance görüntüleme
- [ ] Amount input (manuel)
- [ ] MAX butonu (deposit)
- [ ] MAX butonu (withdraw)
- [ ] Approval kontrolü
- [ ] Approve transaction
- [ ] Approval status update
- [ ] Deposit transaction
- [ ] Balance update after deposit
- [ ] Position update
- [ ] Withdraw transaction
- [ ] Balance update after withdraw
- [ ] Loading states
- [ ] Error handling (insufficient balance)
- [ ] Error handling (insufficient liquidity)
- [ ] Toast notifications
- [ ] Pool statistics update
- [ ] Interest calculation display

## 🎯 Sonraki Adımlar

Lending modülü tamamlandı! ✅

**Diğer modüller için:**
- [ ] **Borrow Module:** Collateral deposit, borrowing, repayment
- [ ] **Liquidate Module:** Liquidation interface, health factor tracking
- [ ] **Home/Dashboard:** Protocol overview, user summary

## 📚 İlgili Dökümanlar

- `frontend/src/hooks/README.md` - Hook documentation
- `frontend/src/hooks/EXAMPLES.md` - Usage examples
- `frontend/src/hooks/TESTING_GUIDE.md` - Testing guide
- `FRONTEND_SETUP.md` - Initial setup guide

---

**Tebrikler!** 🎉 Lending modülü production-ready durumda. Kullanıcılar artık güvenle MTK yatırıp çekebilir ve faiz kazanabilir!

