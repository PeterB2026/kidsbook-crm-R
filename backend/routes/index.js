'use strict';
const router      = require('express').Router();
const { authenticate, adminOnly } = require('../middleware/auth');
const auth    = require('../controllers/authCtrl');
const agents  = require('../controllers/agentsCtrl');
const deals   = require('../controllers/dealsCtrl');
const comms   = require('../controllers/commCtrl');
const DB      = require('../db');

/* ── AUTH ── */
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, async (req, res) => {
  const users = await DB.users();
  const user  = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passHash, ...safe } = user;
  res.json(safe);
});

/* ── ADMIN PROFILE ── */
router.patch('/admin/profile', authenticate, adminOnly, agents.adminProfile);

/* ── DEALS ── */
router.get('/deals',                    authenticate, deals.list);
router.get('/deals/:id',                authenticate, deals.detail);
router.post('/deals',                   authenticate, deals.create);
router.patch('/deals/:id/status',       authenticate, deals.updateStatus);
router.patch('/deals/:id/design',       authenticate, deals.uploadDesign);
router.patch('/deals/:id/downpayment',  authenticate, deals.confirmDownpayment);
router.get('/deals/:id/design-image',   authenticate, deals.getDesignImage);

/* ── AGENTS ── */
router.get('/agents',                   authenticate, adminOnly, agents.list);
router.post('/agents',                  authenticate, adminOnly, agents.create);
router.patch('/agents/:id',             authenticate, adminOnly, agents.update);
router.patch('/agents/:id/toggle',      authenticate, adminOnly, agents.toggle);
router.patch('/agents/:id/password',    authenticate, adminOnly, agents.changePassword);
router.delete('/agents/:id',            authenticate, adminOnly, agents.deleteAgent);

/* ── COMMISSIONS ── */
router.get('/commissions/my',              authenticate,            comms.getMy);
router.get('/commissions',                 authenticate, adminOnly, comms.getAll);
router.patch('/commissions/:id/approve',   authenticate, adminOnly, comms.approve);
router.patch('/commissions/:id/paid',      authenticate, adminOnly, comms.markPaid);

/* ── DASHBOARD ── */
router.get('/dashboard', authenticate, async (req, res) => {
  const allDeals = await DB.deals();
  const allUsers = await DB.users();
  const agents   = allUsers.filter(u => u.role==='sales' && u.status==='active');

  if (req.user.role !== 'admin') {
    const mine = allDeals.filter(d => d.agentId === req.user.id);
    const pay  = await comms.monthlyPayout(req.user.id);
    return res.json({
      myDeals:mine.length, myRevenue:mine.reduce((s,d)=>s+d.total,0),
      myComm:pay.final, qualified:pay.qualified, total:pay.total, nextBonusAt:pay.nextBonusAt,
      pending:{
        designReview:mine.filter(d=>d.designStatus==='uploaded').length,
        downpayment: mine.filter(d=>d.designStatus==='approved'&&!d.downPaid).length
      }
    });
  }

  const delivered = allDeals.filter(d=>d.status==='Delivered');
  const perfs     = await Promise.all(agents.map(a => comms.monthlyPayout(a.id)));

  res.json({
    totalRevenue:    allDeals.reduce((s,d)=>s+d.total,0),
    totalDeals:      allDeals.length,
    netProfit:       delivered.reduce((s,d)=>s+d.total,0)
                     - delivered.reduce((s,d)=>s+d.books*80,0)
                     - delivered.filter(d=>d.commStatus==='paid').reduce((s,d)=>s+d.commission,0),
    activeAgents:    agents.length,
    qualifiedAgents: perfs.filter(p=>p.qualified).length,
    pendingComm:     allDeals.filter(d=>d.commStatus==='pending').reduce((s,d)=>s+d.commission,0),
    pipeline:{
      'New':          allDeals.filter(d=>d.status==='New').length,
      'Confirmed':    allDeals.filter(d=>d.status==='Confirmed').length,
      'In Production':allDeals.filter(d=>d.status==='In Production').length,
      'Delivered':    allDeals.filter(d=>d.status==='Delivered').length
    },
    alerts:{
      designPending:allDeals.filter(d=>d.designStatus==='uploaded').length,
      inProduction: allDeals.filter(d=>d.status==='In Production').length,
      delivered:    delivered.length
    }
  });
});

/* ── HEALTH ── */
router.get('/health', (req, res) => res.json({ status:'ok', version:'1.0.0' }));

module.exports = router;
