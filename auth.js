const crypto = require('crypto');
const { signToken, requireAdmin, readJsonBody } = require('../_lib');

function safeEqual(a, b) {
  const ab = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ authenticated: requireAdmin(req) });
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', 'tc_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    return res.status(200).json({ ok: true });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminLogin = process.env.ADMIN_LOGIN;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminLogin || !adminPassword) {
    return res.status(500).json({ error: 'Serverda ADMIN_LOGIN va ADMIN_PASSWORD sozlanmagan.' });
  }

  const body = readJsonBody(req);
  const login = String(body.login || '').trim();
  const password = String(body.password || '');

  if (!safeEqual(login, adminLogin) || !safeEqual(password, adminPassword)) {
    return res.status(401).json({ error: 'Login yoki parol noto\'g\'ri.' });
  }

  try {
    const token = signToken({ role: 'admin', login, exp: Date.now() + 1000 * 60 * 60 * 12 });
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `tc_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`
    );
    return res.status(200).json({ authenticated: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
