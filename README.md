# 📄 Sözleşme İmzalama Sistemi

SignNow benzeri, öğrencilere sözleşme göndermek ve imzalatmak için tasarlanmış tam sistem.

## 🚀 Kurulum

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

---

## 📦 Vercel'e Deploy

```bash
npm install -g vercel
vercel
```

---

## ⚙️ Environment Variables (.env.local)

```env
# Temel URL (Vercel otomatik ayarlar, local için gerekli)
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# E-posta için Resend (önerilen — resend.com ücretsiz plan var)
RESEND_API_KEY=re_xxxxxxxxxxxx

# VEYA SMTP (nodemailer için)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=sizin@email.com
SMTP_PASS=uygulama-sifresi
```

---

## 📧 E-posta Aktifleştirme

`pages/api/send-contract.js` dosyasında email bölümündeki yorumu kaldırın:

### Option A: Resend (Önerilen)
```bash
npm install resend
```
`pages/api/send-contract.js` içinde `// Option A` bloğunu aktif edin.

### Option B: Nodemailer (SMTP)
```bash
npm install nodemailer
```
`pages/api/send-contract.js` içinde `// Option B` bloğunu aktif edin.

---

## 🗄️ Production Database (Önerilen)

Şu an in-memory store kullanılıyor. Sunucu restart'ta veri silinir.

### Vercel KV (Redis) — En Kolay
```bash
npm install @vercel/kv
```

`lib/contracts.js` içindeki `store` Map'ini şununla değiştirin:
```js
import { kv } from '@vercel/kv'

export async function saveContract(id, data) {
  await kv.set(`contract:${id}`, data)
  await kv.lpush('contracts', id)
}

export async function getContract(id) {
  return await kv.get(`contract:${id}`)
}
```

Vercel dashboard'dan KV store oluşturun ve environment variable'ları bağlayın.

### Supabase (PostgreSQL)
```bash
npm install @supabase/supabase-js
```

---

## 📋 Özellikler

- ✅ Admin paneli (sözleşme gönder, takip et)
- ✅ Öğrenci imzalama sayfası (link ile erişim)
- ✅ İmza çizme alanı (Canvas)
- ✅ Sözleşme içeriği görüntüleme
- ✅ Durum takibi (Beklemede / İmzalandı / Süresi Dolmuş)
- ✅ E-posta gönderme (Resend veya SMTP)
- ✅ 3 farklı sözleşme şablonu
- ✅ Mobil uyumlu (dokunmatik imza)
- ✅ Otomatik yenileme (10 saniyede bir)

---

## 🏗️ Klasör Yapısı

```
├── pages/
│   ├── index.js              # Admin dashboard
│   ├── sign/[id].js          # Öğrenci imzalama sayfası
│   └── api/
│       ├── send-contract.js  # Sözleşme gönder
│       ├── contracts.js      # Tüm sözleşmeleri listele
│       └── contract/[id].js  # Tekil sözleşme (GET/PATCH)
├── lib/
│   └── contracts.js          # Storage + şablonlar
├── components/
│   └── SignatureCanvas.js    # İmza canvas bileşeni
└── styles/
    └── globals.css           # Global stiller
```

---

## ➕ Yeni Sözleşme Şablonu Eklemek

`lib/contracts.js` içindeki `CONTRACT_TEMPLATES` objesine ekleyin:

```js
myTemplate: {
  label: 'Şablon Adı',
  content: (student) => `
    <h2>BAŞLIK</h2>
    <p>Sayın ${student.name}...</p>
  `
}
```
