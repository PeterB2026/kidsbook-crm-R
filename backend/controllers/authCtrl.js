'use strict';
const crypto = require('crypto');
const jwt    = require('jsonwebtoken');
const DB     = require('../db');

const SECRET = () => process.env.JWT_SECRET || 'dev-secret-change-in-production';

function hashPassword(plain) {
  const salt = crypto.randomBytes(16);
  const key  = crypto.pbkdf2Sync(plain, salt, 100000, 32, 'sha256');
  return `pbkdf2$sha256$100000$${salt.toString('base64')}$${key.toString('hex')}`;
}

function verifyPassword(plain, stored) {
  try {
    const [,,iters,saltB64,hex] = stored.split('$');
    const salt = Buffer.from(saltB64, 'base64');
    const key  = crypto.pbkdf2Sync(plain, salt, parseInt(iters), 32, 'sha256');
    return crypto.timingSafeEqual(key, Buffer.from(hex, 'hex'));
  } catch { return false; }
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required' });

  const users = await DB.users();
  const user  = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

  await new Promise(r => setTimeout(r, 200));

  if (!user || !verifyPassword(password, user.passHash))
    return res.status(401).json({ error: 'Incorrect email or password' });
  if (user.status !== 'active')
    return res.status(403).json({ error: 'Account deactivated — contact admin' });

  const payload = { id:user.id, name:user.name, role:user.role,
                    email:user.email, initials:user.initials, color:user.color };
  const token   = jwt.sign(payload, SECRET(), { expiresIn: '8h' });
  res.json({ token, user: { ...payload, channel: user.channel } });
}

module.exports = { login, hashPassword };
