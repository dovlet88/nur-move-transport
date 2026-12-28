const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const INQUIRIES_FILE = process.env.VERCEL
  ? path.join('/tmp', 'nur-move-inquiries.json')
  : path.join(DATA_DIR, 'inquiries.json');

function saveInquiry(inquiry) {
  try {
    const dir = path.dirname(INQUIRIES_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let list = [];
    if (fs.existsSync(INQUIRIES_FILE)) {
      const raw = fs.readFileSync(INQUIRIES_FILE, 'utf8');
      list = JSON.parse(raw);
      if (!Array.isArray(list)) list = [];
    }

    list.unshift(inquiry);
    fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(list.slice(0, 500), null, 2), 'utf8');
    return true;
  } catch (err) {
    console.warn('Hinweis: Anfrage konnte nicht lokal gespeichert werden:', err.message);
    return false;
  }
}

module.exports = {
  saveInquiry,
};
