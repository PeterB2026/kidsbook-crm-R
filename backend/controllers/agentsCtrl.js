'use strict';
const DB               = require('../db');
const { hashPassword } = require('./authCtrl');

const safe    = ({ passHash, ...u }) => u;
const PALETTE = ['#e8593c','#3b8bd4','#1d9e75','#ba7517','#7c5cbf','#b83a20','#028090'];

async function list(req, res) {
  const users = await DB.users();
  res.json(users.filter(u => u.role === 'sales').map(safe));
}

async function create(req, res) {
  const { name, email, password, phone, channel, color, initials } = req.body || {};
  if (!name || !email || !password)
    return res.status(400).json({ error: 'name, email and password are required' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const users = await DB.users();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    return res.status(409).json({ error: 'Email already registered' });

  const agents   = users.filter(u => u.role === 'sales');
  const autoInit = name.trim().split(/\s+/).map(n => n[0]).join('').toUpperCase().slice(0,2);
  const user = {
    id:        'u' + Date.now(),
    name:      name.trim(),
    email:     email.trim().toLowerCase(),
    passHash:  hashPassword(password),
    role:      'sales',
    initials:  initials || autoInit,
    color:     color    || PALETTE[agents.length % PALETTE.length],
    status:    'active',
    channel:   channel  || 'WhatsApp',
    phone:     phone    || '',
    createdAt: new Date().toISOString().slice(0,10)
  };
  users.push(user);
  await DB.saveUsers(users);
  res.status(201).json(safe(user));
}

async function update(req, res) {
  const users = await DB.users();
  const user  = users.find(u => u.id === req.params.id);
  if (!user)              return res.status(404).json({ error: 'Agent not found' });
  if (user.role==='admin')return res.status(403).json({ error: 'Use /api/admin/profile for admin' });
  const { name, email, phone, channel, color, initials } = req.body || {};
  if (name)     user.name     = name.trim();
  if (email)    user.email    = email.trim().toLowerCase();
  if (phone)    user.phone    = phone.trim();
  if (channel)  user.channel  = channel;
  if (color)    user.color    = color;
  if (initials) user.initials = initials.toUpperCase().slice(0,2);
  await DB.saveUsers(users);
  res.json(safe(user));
}

async function toggle(req, res) {
  const users = await DB.users();
  const user  = users.find(u => u.id === req.params.id);
  if (!user)              return res.status(404).json({ error: 'Agent not found' });
  if (user.role==='admin')return res.status(403).json({ error: 'Cannot toggle admin' });
  user.status = user.status === 'active' ? 'inactive' : 'active';
  await DB.saveUsers(users);
  res.json(safe(user));
}

async function changePassword(req, res) {
  const { password } = req.body || {};
  if (!password || password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  const users = await DB.users();
  const user  = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Agent not found' });
  user.passHash = hashPassword(password);
  await DB.saveUsers(users);
  res.json({ ok: true });
}

async function deleteAgent(req, res) {
  const users = await DB.users();
  const idx   = users.findIndex(u => u.id === req.params.id);
  if (idx === -1)             return res.status(404).json({ error: 'Agent not found' });
  if (users[idx].role==='admin') return res.status(403).json({ error: 'Cannot delete admin' });
  users.splice(idx, 1);
  await DB.saveUsers(users);
  res.json({ ok: true });
}

async function adminProfile(req, res) {
  const users = await DB.users();
  const admin = users.find(u => u.id === req.user.id && u.role === 'admin');
  if (!admin) return res.status(404).json({ error: 'Admin not found' });
  const { name, email, password } = req.body || {};
  if (name)     admin.name  = name.trim();
  if (email)    admin.email = email.trim().toLowerCase();
  if (password) {
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    admin.passHash = hashPassword(password);
  }
  await DB.saveUsers(users);
  res.json(safe(admin));
}

module.exports = { list, create, update, toggle, changePassword, deleteAgent, adminProfile };
