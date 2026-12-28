(function () {
  const state = {
    config: { ...(window.NUR_MOVE_DEFAULT_CONFIG || {}) },
  };

  function buildWhatsAppUrl(text) {
    const number = String(state.config.whatsappNumber || '4917664808339').replace(/\D/g, '');
    const defaultMsg =
      text || 'Hallo Nur Move Transport, ich möchte einen Umzug oder Transport anfragen.';
    return `https://wa.me/${number}?text=${encodeURIComponent(defaultMsg)}`;
  }

  function applyConfigToDom() {
    const cfg = state.config;
    document.querySelectorAll('[data-company-name]').forEach((el) => {
      el.textContent = cfg.companyName;
    });
    document.querySelectorAll('[data-company-phone]').forEach((el) => {
      el.textContent = cfg.contactPhone;
    });
    document.querySelectorAll('[data-company-email]').forEach((el) => {
      el.textContent = cfg.contactEmail;
    });
    document.querySelectorAll('[data-company-address]').forEach((el) => {
      el.textContent = cfg.companyAddress;
    });
    document.querySelectorAll('[data-phone-link]').forEach((el) => {
      el.href = `tel:${String(cfg.contactPhone || '').replace(/[^+\d]/g, '')}`;
    });
    document.querySelectorAll('[data-email-link]').forEach((el) => {
      el.href = `mailto:${cfg.contactEmail}`;
    });
    document.querySelectorAll('[data-wa-link]').forEach((el) => {
      el.href = buildWhatsAppUrl();
    });
  }

  async function loadServerConfig() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok && data.config) {
        state.config = { ...state.config, ...data.config };
        applyConfigToDom();
      }
    } catch (_) {
      // Statischer Fallback bleibt aktiv
    }
  }

  function getFormData() {
    const serviceEl = document.querySelector('input[name="service_type"]:checked');
    const serviceType = serviceEl ? serviceEl.value : 'Umzug';
    const origin = document.getElementById('req-origin').value.trim();
    const destination = document.getElementById('req-destination').value.trim();
    const name = document.getElementById('req-name').value.trim();
    const phone = document.getElementById('req-phone').value.trim();
    const email = document.getElementById('req-email').value.trim();
    const pickupDate = document.getElementById('req-date').value.trim();
    const details = document.getElementById('req-details').value.trim();
    const helpers = document.getElementById('req-helpers').checked;
    const website = document.getElementById('req-website').value.trim();

    const summaryLines = [
      `Leistung: ${serviceType}`,
      `Von: ${origin}`,
      `Nach: ${destination}`,
      pickupDate ? `Wunschtermin: ${pickupDate}` : null,
      `Tragehilfe: ${helpers ? 'Ja' : 'Nein'}`,
      details ? `Beschreibung: ${details}` : null,
    ].filter(Boolean);

    return {
      name,
      phone,
      email,
      website,
      message: summaryLines.join('\n'),
      trip: {
        serviceType,
        origin,
        destination,
        pickupDate,
        helpers,
        sizeLabel: details || serviceType,
      },
    };
  }

  function showFeedback(type, text) {
    const box = document.getElementById('req-feedback');
    box.className = 'p-3.5 rounded-xl text-xs border';
    if (type === 'success') {
      box.classList.add('bg-emerald-500/10', 'border-emerald-500/30', 'text-emerald-300');
    } else if (type === 'warn') {
      box.classList.add('bg-amber-500/10', 'border-amber-500/30', 'text-amber-300');
    } else {
      box.classList.add('bg-red-500/10', 'border-red-500/30', 'text-red-300');
    }
    box.textContent = text;
  }

  function sendViaWhatsApp() {
    const form = document.getElementById('request-form');
    if (!form.reportValidity()) return;

    const data = getFormData();
    const msg = [
      'Hallo Nur Move Transport,',
      `Name: ${data.name}`,
      data.phone ? `Telefon: ${data.phone}` : null,
      data.email ? `E-Mail: ${data.email}` : null,
      '',
      data.message,
    ]
      .filter((x) => x !== null)
      .join('\n');

    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener');
  }

  async function sendViaEmail(e) {
    e.preventDefault();
    const form = document.getElementById('request-form');
    const emailInput = document.getElementById('req-email');
    emailInput.required = true;
    const valid = form.reportValidity();
    emailInput.required = false;
    if (!valid) return;

    const btn = document.getElementById('send-email-btn');
    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Wird gesendet...</span>';

    const payload = getFormData();

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok) {
        showFeedback(data.emailSent ? 'success' : 'warn', data.message);
        form.reset();
        return;
      }

      if (data && data.error) {
        showFeedback('error', data.error);
        return;
      }
      throw new Error('Serverfehler');
    } catch (_) {
      const subject = `Anfrage von ${payload.name} (${payload.trip.origin} → ${payload.trip.destination})`;
      const body = [
        `Name: ${payload.name}`,
        `E-Mail: ${payload.email}`,
        payload.phone ? `Telefon: ${payload.phone}` : null,
        '',
        payload.message,
      ]
        .filter((line) => line !== null)
        .join('\n');
      window.location.href = `mailto:${state.config.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showFeedback('warn', 'Ihr E-Mail-Programm wurde geöffnet.');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }

  function switchLegalTab(tabName) {
    document.querySelectorAll('.legal-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== `legal-${tabName}`);
    });
    document.querySelectorAll('.legal-switch-btn').forEach((btn) => {
      const active = btn.dataset.legalSwitch === tabName;
      btn.classList.toggle('bg-brand-orange', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('bg-brand-black', !active);
      btn.classList.toggle('text-slate-300', !active);
    });
  }

  function openLegalModal(tabName) {
    switchLegalTab(tabName || 'impressum');
    document.getElementById('legalModal').classList.remove('hidden');
  }

  function closeLegalModal() {
    document.getElementById('legalModal').classList.add('hidden');
  }

  function bindEvents() {
    document.getElementById('send-wa-btn').addEventListener('click', sendViaWhatsApp);
    document.getElementById('request-form').addEventListener('submit', sendViaEmail);

    document.querySelectorAll('[data-legal-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openLegalModal(btn.dataset.legalTab));
    });
    document.querySelectorAll('[data-legal-switch]').forEach((btn) => {
      btn.addEventListener('click', () => switchLegalTab(btn.dataset.legalSwitch));
    });
    document.getElementById('legal-modal-close').addEventListener('click', closeLegalModal);
    document.getElementById('legalModal').addEventListener('click', (e) => {
      if (e.target.id === 'legalModal') closeLegalModal();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    applyConfigToDom();
    bindEvents();
    loadServerConfig();
  });
})();
