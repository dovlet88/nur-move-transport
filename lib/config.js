const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function getPublicConfig() {
  return {
    companyName: process.env.COMPANY_NAME || 'Nur Move Transport',
    contactPhone: process.env.CONTACT_PHONE || '+49 176 64808339',
    contactEmail: process.env.CONTACT_EMAIL || 'vepamoshakov@gmail.com',
    whatsappNumber: (process.env.WHATSAPP_NUMBER || '4917664808339').replace(/\D/g, ''),
    companyAddress: process.env.COMPANY_ADDRESS || 'Albert Schweitzer Str. 17, 35080 Bad Endbach',
  };
}

function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'vepamoshakov@gmail.com',
    to: process.env.MAIL_TO || process.env.CONTACT_EMAIL || 'vepamoshakov@gmail.com',
    sendCustomerConfirmation:
      String(process.env.SEND_CUSTOMER_CONFIRMATION || 'true').toLowerCase() === 'true',
  };
}

function isSmtpConfigured() {
  const smtp = getSmtpConfig();
  return Boolean(
    smtp.host &&
      smtp.host !== 'smtp.example.de' &&
      smtp.user &&
      smtp.pass &&
      smtp.pass !== 'HIER_GMAIL_APP_PASSWORT_EINTRAGEN'
  );
}

function getWhatsAppCloudConfig() {
  return {
    token: process.env.WHATSAPP_CLOUD_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    adminNotifyTo: (process.env.WHATSAPP_ADMIN_NOTIFY_TO || '').replace(/\D/g, ''),
  };
}

function isWhatsAppCloudConfigured() {
  const wa = getWhatsAppCloudConfig();
  return Boolean(wa.token && wa.phoneNumberId && wa.adminNotifyTo);
}

module.exports = {
  getPublicConfig,
  getSmtpConfig,
  isSmtpConfigured,
  getWhatsAppCloudConfig,
  isWhatsAppCloudConfigured,
};
