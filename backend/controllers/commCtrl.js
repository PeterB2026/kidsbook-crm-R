'use strict';
const DB = require('../db');

const MIN_DEALS  = 10;
const BONUSES    = [{ min:15, bonus:1000 }, { min:12, bonus:500 }];
const MIX_RULE   = { minSmall:3, minMedium:3, penalty:0.02 };

async function monthlyPayout(agentId) {
  const deals     = await DB.deals();
  const delivered = deals.filter(d => d.agentId===agentId && d.status==='Delivered');
  const tot = delivered.length;
  const sm  = delivered.filter(d => d.books <= 10).length;
  const md  = delivered.filter(d => d.books === 20).length;
  if (tot < MIN_DEALS) {
    return { qualified:false, total:tot, small:sm, medium:md,
             base:0, penalty:0, bonus:0, final:0, nextBonusAt:MIN_DEALS };
  }
  const base      = delivered.reduce((s,d) => s+d.commission, 0);
  const mixOk     = sm>=MIX_RULE.minSmall && md>=MIX_RULE.minMedium;
  const penalty   = mixOk ? 0 : Math.round(base * MIX_RULE.penalty);
  const bonusTier = BONUSES.find(b => tot >= b.min);
  const bonus     = bonusTier ? bonusTier.bonus : 0;
  const nextB     = BONUSES.find(b => tot < b.min);
  return { qualified:true, total:tot, small:sm, medium:md,
           base, penalty, bonus, final:base-penalty+bonus,
           mixOk, nextBonusAt: nextB ? nextB.min : null };
}

async function getMy(req, res) {
  const users = await DB.users();
  const u     = users.find(x => x.id === req.user.id);
  const p     = await monthlyPayout(req.user.id);
  res.json({ ...p, agentId:req.user.id, name:u?u.name:'', initials:u?u.initials:'', color:u?u.color:'' });
}

async function getAll(req, res) {
  const users  = await DB.users();
  const agents = users.filter(u => u.role==='sales');
  const perfs  = await Promise.all(agents.map(async a => {
    const p = await monthlyPayout(a.id);
    return { ...p, agentId:a.id, name:a.name, initials:a.initials, color:a.color };
  }));
  res.json(perfs);
}

async function approve(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  deal.commStatus = 'approved';
  await DB.saveDeals(deals);
  res.json(deal);
}

async function markPaid(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  deal.commStatus = 'paid';
  await DB.saveDeals(deals);
  res.json(deal);
}

module.exports = { getMy, getAll, approve, markPaid, monthlyPayout };
