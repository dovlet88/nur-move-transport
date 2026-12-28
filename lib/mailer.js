const nodemailer = require('nodemailer');
const {
  getPublicConfig,
  getSmtpConfig,
  isSmtpConfigured,
  getWhatsAppCloudConfig,
  isWhatsAppCloudConfigured,
} = require('./config');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildAdminHtml(inquiry) {
  const trip = inquiry.trip || null;
  const cleanPhone = (inquiry.phone || '').replace(/\D/g, '');
  const waReplyUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        `Hallo ${inquiry.name}, vielen Dank für Ihre Anfrage (${inquiry.referenceId}) bei Nur Move Transport.`
      )}`
    : null;

  return `
    <div style="font-family: Inter, Arial, sans-serif; background:#0A0E17; color:#F8FAFC; padding:24px; border-radius:12px;">
      <h2 style="color:#FF6B00; margin-top:0;">Neue Transport- / Umzugsanfrage (${escapeHtml(inquiry.referenceId)})</h2>
      <p style="color:#94A3B8; font-size:13px;">Eingegangen am ${escapeHtml(inquiry.createdAt)}</p>

      <table style="width:100%; border-collapse:collapse; margin-top:16px; background:#121824; border-radius:8px;">
        <tr><td style="padding:10px; border-bottom:1px solid #26334D; color:#94A3B8;">Name</td><td style="padding:10px; border-bottom:1px solid #26334D;"><strong>${escapeHtml(inquiry.name)}</strong></td></tr>
        <tr><td style="padding:10px; border-bottom:1px solid #26334D; color:#94A3B8;">E-Mail</td><td style="padding:10px; border-bottom:1px solid #26334D;"><a href="mailto:${escapeHtml(inquiry.email)}" style="color:#FF6B00;">${escapeHtml(inquiry.email)}</a></td></tr>
        <tr><td style="padding:10px; border-bottom:1px solid #26334D; color:#94A3B8;">Telefon / WhatsApp</td><td style="padding:10px; border-bottom:1px solid #26334D;">${escapeHtml(inquiry.phone || '-')}</td></tr>
      </table>

      ${
        trip
          ? `<div style="margin-top:18px; padding:14px; background:#1A2234; border-left:4px solid #FF6B00; border-radius:8px;">
              <h3 style="margin:0 0 8px 0; color:#FFFFFF;">Transportdetails (A &rarr; B)</h3>
              <p style="margin:4px 0;"><strong>Abholort (A):</strong> ${escapeHtml(trip.origin || '-')}</p>
              <p style="margin:4px 0;"><strong>Zielort (B):</strong> ${escapeHtml(trip.destination || '-')}</p>
              <p style="margin:4px 0;"><strong>Leistung:</strong> ${escapeHtml(trip.serviceType || '-')}</p>
              <p style="margin:4px 0;"><strong>Umfang / Menge:</strong> ${escapeHtml(trip.sizeLabel || '-')}</p>
              <p style="margin:4px 0;"><strong>Wunschtermin:</strong> ${escapeHtml(trip.pickupDate || '-')}</p>
              <p style="margin:4px 0;"><strong>Tragehilfe gewünscht:</strong> ${trip.helpers ? 'Ja' : 'Nein'}</p>
            </div>`
          : ''
      }

      <div style="margin-top:18px; padding:14px; background:#121824; border:1px solid #26334D; border-radius:8px;">
        <h3 style="margin:0 0 8px 0; color:#FFFFFF;">Nachricht</h3>
        <p style="white-space:pre-wrap; margin:0; color:#E2E8F0;">${escapeHtml(inquiry.message)}</p>
      </div>

      ${
        waReplyUrl
          ? `<p style="margin-top:20px;"><a href="${waReplyUrl}" style="display:inline-block; background:#1FA855; color:#FFFFFF; padding:10px 16px; border-radius:8px; text-decoration:none; font-weight:bold;">Direkt per WhatsApp antworten</a></p>`
          : ''
      }
    </div>
  `;
}

function buildCustomerHtml(inquiry, pub) {
  return `
    <div style="font-family: Inter, Arial, sans-serif; background:#0A0E17; color:#F8FAFC; padding:24px; border-radius:12px;">
      <h2 style="color:#FF6B00; margin-top:0;">Vielen Dank für Ihre Anfrage bei ${escapeHtml(pub.companyName)}</h2>
      <p>Hallo ${escapeHtml(inquiry.name)},</p>
      <p>wir haben Ihre Anfrage unter der Nummer <strong>${escapeHtml(inquiry.referenceId)}</strong> erhalten und melden uns so schnell wie möglich mit einem Angebot bei Ihnen.</p>
      <div style="margin:16px 0; padding:14px; background:#121824; border:1px solid #26334D; border-radius:8px;">
        <p style="margin:0; color:#94A3B8; font-size:13px;">Ihre Angaben:</p>
        <p style="white-space:pre-wrap; margin:8px 0 0 0; color:#E2E8F0;">${escapeHtml(inquiry.message)}</p>
      </div>
      <p style="font-size:13px; color:#94A3B8;">
        Für schnelle Rückfragen erreichen Sie uns auch direkt per WhatsApp unter <strong>+${escapeHtml(pub.whatsappNumber)}</strong> oder telefonisch unter <strong>${escapeHtml(pub.contactPhone)}</strong>.
      </p>
      <p style="margin-bottom:0;">Viele Grüße<br><strong>${escapeHtml(pub.companyName)}</strong></p>
    </div>
  `;
}

async function sendInquiryEmails(inquiry) {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const smtp = getSmtpConfig();
  const pub = getPublicConfig();

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  await transporter.sendMail({
    from: smtp.from,
    to: smtp.to,
    replyTo: inquiry.email,
    subject: `[${inquiry.referenceId}] Neue Anfrage von ${inquiry.name}`,
    html: buildAdminHtml(inquiry),
  });

  if (smtp.sendCustomerConfirmation && inquiry.email) {
    try {
      await transporter.sendMail({
        from: smtp.from,
        to: inquiry.email,
        subject: `Ihre Anfrage (${inquiry.referenceId}) – ${pub.companyName}`,
        html: buildCustomerHtml(inquiry, pub),
      });
    } catch (err) {
      console.warn('Kundenbestätigung konnte nicht gesendet werden:', err.message);
    }
  }

  return { sent: true };
}

async function notifyAdminViaWhatsAppCloud(inquiry) {
  if (!isWhatsAppCloudConfigured()) {
    return { sent: false, reason: 'WHATSAPP_CLOUD_NOT_CONFIGURED' };
  }

  const wa = getWhatsAppCloudConfig();
  const tripText = inquiry.trip
    ? `\nRoute: ${inquiry.trip.origin} -> ${inquiry.trip.destination} (${inquiry.trip.serviceType}, ${inquiry.trip.sizeLabel})`
    : '';

  const textBody = [
    `Neue Anfrage (${inquiry.referenceId})`,
    `Name: ${inquiry.name}`,
    `Tel: ${inquiry.phone || '-'}`,
    `E-Mail: ${inquiry.email}`,
    tripText,
    `Details: ${inquiry.message}`,
  ]
    .filter(Boolean)
    .join('\n');

  const endpoint = `https://graph.facebook.com/v21.0/${wa.phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${wa.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: wa.adminNotifyTo,
      type: 'text',
      text: { body: textBody.slice(0, 4000) },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`WhatsApp Cloud API Fehler (${response.status}): ${errText}`);
  }

  return { sent: true };
}

module.exports = {
  sendInquiryEmails,
  notifyAdminViaWhatsAppCloud,
};
