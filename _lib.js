const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const ALLOWED_OPERATORS = ['90', '91', '93', '94', '95', '97', '98', '99', '33', '50', '55', '77', '88'];
const ALLOWED_STATUSES = ['Xitoyda', 'Chegarada', 'Kuryerda', 'Yetkazildi'];

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL yoki SUPABASE_SERVICE_ROLE_KEY env o\'zgaruvchilari sozlanmagan.');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

function getSessionSecret() {
  return process.env.SESSION_SECRET || '';
}

function signToken(payloadObj) {
  const secret = getSessionSecret();
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET kamida 16 ta belgi bo\'lishi kerak.');
  }
  const data = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig || '');
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function requireAdmin(req) {
  const cookies = parseCookies(req);
  const session = verifyToken(cookies.tc_admin_session);
  return Boolean(session && session.role === 'admin');
}

function normalizeUzPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('998') && digits.length === 12) {
    local = digits.slice(3);
  }
  if (local.length !== 9) {
    return { valid: false, error: 'Telefon raqam +998 dan keyin aynan 9 ta raqamdan iborat bo\'lishi shart.' };
  }
  const op = local.slice(0, 2);
  if (!ALLOWED_OPERATORS.includes(op)) {
    return {
      valid: false,
      error: `Noto'g'ri operator kodi (${op}). Ruxsat etilgan kodlar: ${ALLOWED_OPERATORS.join(', ')}.`
    };
  }
  return { valid: true, phone: `+998${local}`, local };
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return {};
}

function generateTrackingCode() {
  const num = crypto.randomInt(100000, 999999);
  return `TC-${num}`;
}

module.exports = {
  ALLOWED_OPERATORS,
  ALLOWED_STATUSES,
  getSupabase,
  signToken,
  verifyToken,
  requireAdmin,
  normalizeUzPhone,
  readJsonBody,
  generateTrackingCode
};
