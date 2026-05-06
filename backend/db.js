'use strict';
/* ═══════════════════════════════════════════════
   db.js — Database layer
   • Uses PostgreSQL when DATABASE_URL is set (Railway)
   • Falls back to JSON files for local development
   ═══════════════════════════════════════════════ */
const fs   = require('fs');
const path = require('path');

let pool = null;

if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  pool.query(`
    CREATE TABLE IF NOT EXISTS kv (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `).then(() => console.log('PostgreSQL connected ✓'))
    .catch(e => { console.error('PostgreSQL error:', e.message); pool = null; });
}

const DIR    = path.join(__dirname, '../data');
const fRead  = f => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch { return []; } };
const fWrite = (f, d) => fs.writeFileSync(path.join(DIR, f), JSON.stringify(d, null, 2));

function isPg() { return !!pool; }

async function pgGet(key) {
  const r = await pool.query('SELECT value FROM kv WHERE key=$1', [key]);
  return r.rows.length ? JSON.parse(r.rows[0].value) : [];
}
async function pgSet(key, val) {
  await pool.query(
    'INSERT INTO kv(key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=$2',
    [key, JSON.stringify(val)]
  );
}

module.exports = {
  users:      async () => isPg() ? pgGet('users') : fRead('users.json'),
  deals:      async () => isPg() ? pgGet('deals') : fRead('deals.json'),
  saveUsers:  async d  => isPg() ? pgSet('users', d) : fWrite('users.json', d),
  saveDeals:  async d  => isPg() ? pgSet('deals', d) : fWrite('deals.json', d),
  nextDealId: async () => {
    const deals = isPg() ? await pgGet('deals') : fRead('deals.json');
    const ids   = deals.map(d => parseInt(d.id.replace('D','')) || 0);
    return 'D' + String((ids.length ? Math.max(...ids) : 0) + 1).padStart(3,'0');
  },
  seedIfEmpty: async () => {
    const users = isPg() ? await pgGet('users') : fRead('users.json');
    if (users.length) return;
    const crypto = require('crypto');
    const salt   = crypto.randomBytes(16);
    const key    = crypto.pbkdf2Sync('Admin@KidsBook2025', salt, 100000, 32, 'sha256');
    const hash   = `pbkdf2$sha256$100000$${salt.toString('base64')}$${key.toString('hex')}`;
    const admin  = { id:'u1', name:'Admin', email:'admin@kidsbook.com', passHash:hash,
                     role:'admin', initials:'AD', color:'#e8593c', status:'active',
                     channel:'All', phone:'', createdAt: new Date().toISOString().slice(0,10) };
    isPg() ? await pgSet('users', [admin]) : fWrite('users.json', [admin]);
    console.log('Admin seeded ✓');
  }
};
