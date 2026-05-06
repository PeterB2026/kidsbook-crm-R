'use strict';
require('dotenv').config();

const express   = require('express');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');
const path      = require('path');
const DB        = require('./db');
const routes    = require('./routes');

const app = express();

app.set('trust proxy', 1);

/* ── HTTPS redirect ── */
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] === 'http')
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  next();
});

/* ── Security headers ── */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (process.env.NODE_ENV === 'production')
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

/* ── CORS ── */
const origins = (process.env.ALLOWED_ORIGINS || '*').split(',').map(o => o.trim());
app.use(cors({
  origin: origins[0] === '*' ? '*' : (o, cb) => cb(null, origins.includes(o) || !o),
  methods: ['GET','POST','PATCH','DELETE'],
  allowedHeaders: ['Content-Type','Authorization']
}));

/* ── Body + rate limits ── */
app.use(express.json({ limit: '20mb' }));
app.use('/api/auth/login', rateLimit({ windowMs:15*60*1000, max:10,
  message:{ error:'Too many login attempts. Try again in 15 minutes.' } }));
app.use('/api/', rateLimit({ windowMs:60*1000, max:300,
  message:{ error:'Too many requests.' } }));

/* ── Static frontend ── */
app.use(express.static(path.join(__dirname, '../frontend')));

/* ── API ── */
app.use('/api', routes);

/* ── SPA fallback ── */
app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, '../frontend/index.html')));

/* ── Error handler ── */
app.use((err, req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

/* ── Seed DB then start ── */
DB.seedIfEmpty()
  .then(() => app.listen(PORT, () =>
    console.log(`\n  KidsBook CRM  →  http://localhost:${PORT}\n`)))
  .catch(e => { console.error('Startup error:', e); process.exit(1); });

module.exports = app;
