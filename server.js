const path = require('path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const {
  getPublicConfig,
  isSmtpConfigured,
  isWhatsAppCloudConfigured,
} = require('./lib/config');
const { saveInquiry } = require('./lib/store');
const { sendInquiryEmails, notifyAdminViaWhatsAppCloud } = require('./lib/mailer');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es gleich erneut oder schreiben Sie uns per WhatsApp.',
  },
});

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function generateReferenceId() {
  const randomPart = Math.floor(100000 + Math.random() * 900000);
  return `NMT-${randomPart}`;
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'nur-move-transport-api',
    smtpConfigured: isSmtpConfigured(),
    whatsappCloudConfigured: isWhatsAppCloudConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/config', (req, res) => {
  res.json({
    ok: true,
    config: getPublicConfig(),
  });
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const message = String(body.message || '').trim();
  const websiteTrap = String(body.website || '').trim(); // Honeypot

  if (websiteTrap) {
    return res.json({ ok: true, referenceId: generateReferenceId(), mode: 'accepted' });
  }

  if (name.length < 2 || name.length > 120) {
    return res.status(400).json({ ok: false, error: 'Bitte geben Sie Ihren Namen an.' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, error: 'Bitte geben Sie eine gültige E-Mail-Adresse an.' });
  }

  if (message.length < 5 || message.length > 4000) {
    return res.status(400).json({
      ok: false,
      error: 'Bitte beschreiben Sie kurz, was von A nach B transportiert werden soll.',
    });
  }

  const inquiry = {
    referenceId: generateReferenceId(),
    createdAt: new Date().toISOString(),
    name,
    email,
    phone,
    message,
    trip: body.trip && typeof body.trip === 'object' ? body.trip : null,
  };

  const saved = saveInquiry(inquiry);

  let emailResult = { sent: false, reason: 'NOT_ATTEMPTED' };
  try {
    emailResult = await sendInquiryEmails(inquiry);
  } catch (err) {
    console.error('E-Mail Versandfehler:', err);
    return res.status(502).json({
      ok: false,
      error: 'Der E-Mail-Server hat einen Fehler gemeldet. Bitte schreiben Sie uns alternativ direkt per WhatsApp.',
      referenceId: inquiry.referenceId,
    });
  }

  if (isWhatsAppCloudConfigured()) {
    notifyAdminViaWhatsAppCloud(inquiry).catch((err) => {
      console.warn('WhatsApp Cloud Benachrichtigung fehlgeschlagen:', err.message);
    });
  }

  return res.json({
    ok: true,
    referenceId: inquiry.referenceId,
    savedLocally: saved,
    emailSent: emailResult.sent,
    mode: emailResult.sent ? 'smtp' : 'demo_saved',
    message: emailResult.sent
      ? `Vielen Dank! Ihre Anfrage (${inquiry.referenceId}) wurde per E-Mail gesendet. Wir melden uns schnellstmöglich.`
      : `Anfrage (${inquiry.referenceId}) wurde gespeichert. Hinweis: Sobald SMTP in .env eingetragen ist, wird sie direkt per E-Mail zugestellt.`,
  });
});

app.use('/api/*', (req, res) => {
  res.status(404).json({ ok: false, error: 'API-Endpunkt nicht gefunden.' });
});

const PORT = Number(process.env.PORT || 3000);
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Nur Move Transport Server läuft auf http://localhost:${PORT}`);
    console.log(`SMTP konfiguriert: ${isSmtpConfigured() ? 'JA' : 'NEIN (Demo-Speichermodus aktiv)'}`);
  });
}

module.exports = app;
