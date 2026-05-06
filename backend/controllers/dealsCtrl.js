'use strict';
const DB = require('../db');

const PRICES = { 10: { total:2500, rate:'8%',  comm:200  },
                 20: { total:5000, rate:'10%', comm:500  },
                 30: { total:7500, rate:'15%', comm:1125 } };

function calcDeal(books) {
  const p = PRICES[books] || PRICES[20];
  return { total:p.total, down:p.total*0.5, commission:p.comm, commRate:p.rate };
}

async function list(req, res) {
  let deals = await DB.deals();
  if (req.user.role !== 'admin') deals = deals.filter(d => d.agentId === req.user.id);
  const { status, commStatus } = req.query;
  if (status)     deals = deals.filter(d => d.status     === status);
  if (commStatus) deals = deals.filter(d => d.commStatus === commStatus);
  res.json(deals);
}

async function detail(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  if (req.user.role !== 'admin' && deal.agentId !== req.user.id)
    return res.status(403).json({ error: 'Access denied' });
  res.json(deal);
}

async function create(req, res) {
  const { customer, phone, books, notes, agentId } = req.body || {};
  if (!customer || !phone) return res.status(400).json({ error: 'Customer name and phone are required' });
  const bks  = parseInt(books) || 20;
  const c    = calcDeal(bks);
  const deal = {
    id:             await DB.nextDealId(),
    agentId:        req.user.role === 'admin' ? (agentId || req.user.id) : req.user.id,
    customer:       customer.trim(),
    phone:          phone.trim(),
    books:          bks,
    total:          c.total,
    down:           c.down,
    downPaid:       false,
    designStatus:   'pending',
    designImage:    null,
    designFileName: null,
    status:         'New',
    notes:          (notes || '').trim(),
    commission:     c.commission,
    commRate:       c.commRate,
    commStatus:     'pending',
    date:           new Date().toISOString().slice(0,10)
  };
  const deals = await DB.deals();
  deals.push(deal);
  await DB.saveDeals(deals);
  res.status(201).json(deal);
}

async function updateStatus(req, res) {
  const { status } = req.body || {};
  const VALID = ['New','Confirmed','In Production','Delivered','Cancelled'];
  if (!VALID.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  deal.status = status;
  await DB.saveDeals(deals);
  res.json(deal);
}

async function uploadDesign(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  const { designImage, designFileName, designStatus } = req.body || {};
  if (designImage)   { deal.designImage = '[image]'; }
  if (designFileName){ deal.designFileName = designFileName; }
  if (designStatus)  { deal.designStatus  = designStatus; }
  await DB.saveDeals(deals);
  res.json(deal);
}

async function confirmDownpayment(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  deal.downPaid = true;
  await DB.saveDeals(deals);
  res.json(deal);
}

async function getDesignImage(req, res) {
  const deals = await DB.deals();
  const deal  = deals.find(d => d.id === req.params.id);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  res.json({ designImage: deal.designImageData || null, designFileName: deal.designFileName });
}

module.exports = { list, detail, create, updateStatus, uploadDesign, confirmDownpayment, getDesignImage };
