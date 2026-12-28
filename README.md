# Nur Move Transport – Web Sitesi & Backend

**Nur Move Transport** (Umzüge • Transporte • Kurierdienst) için sadeleştirilmiş, kullanıcı dostu; **WhatsApp** ve **E-posta (SMTP)** entegreli web projesi.

## Proje Yapısı

```text
nur-move-transport/
├── server.js             # Node.js + Express backend (statik dosyalar + /api/*)
├── api/index.js          # Vercel Serverless giriş noktası
├── lib/
│   ├── config.js         # .env ayarlarını okur
│   ├── mailer.js         # Nodemailer (SMTP) + opsiyonel WhatsApp Cloud API
│   └── store.js          # Gelen taleplerin yedek kaydı (inquiries.json)
├── public/
│   ├── index.html        # Sade tek formlu web sitesi
│   ├── js/config.js      # Statik mod için varsayılan iletişim ayarları
│   ├── js/app.js         # WhatsApp & E-posta form mantığı
│   └── images/           # Markaya özel yerel görseller
├── .env.example          # Ortam değişkenleri şablonu
└── vercel.json           # Vercel deployment ayarı
```

## 1. Yerelde Çalıştırma

```bash
npm install
copy .env.example .env
node server.js
```

Tarayıcıdan `http://localhost:3000` adresini açın.

## 2. WhatsApp ve E-posta Ayarları (`.env`)

`.env` dosyasını açıp kendi bilgilerinizi girin:

- **WHATSAPP_NUMBER**: Başında `+` ve boşluk olmadan ülke koduyla yazın (örn: `491701234567`).
- **E-posta (SMTP)**: E-posta sağlayıcınızın (IONOS, Strato, All-In-kl, Gmail App Password, Zoho vb.) SMTP bilgilerini `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_TO` alanlarına yazın.

## 3. İnternete Yükleme (Deployment)

1. Projeyi GitHub'a yükleyin.
2. [vercel.com](https://vercel.com) üzerinden **Add New Project** ile bağlayın (`vercel.json` hazır).
3. **Settings -> Environment Variables** kısmına `.env.example` içindeki değişkenleri ekleyin.
4. Deploy edin ve alan adınızı bağlayın.
