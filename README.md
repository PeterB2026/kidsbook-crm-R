# KidsBook CRM

Sales management panel for KidsBook coloring book business.

## 🔐 Default Admin Login

| Field    | Value                   |
|----------|-------------------------|
| Email    | `admin@kidsbook.com`    |
| Password | `Admin@KidsBook2025`    |

> Change your password immediately after first login via **⚙️ My Profile** in the sidebar.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create environment file
cp .env.example .env
# Open .env and set a strong JWT_SECRET

# 3. Start
npm start          # production
npm run dev        # development (auto-reload)

# 4. Open browser
# http://localhost:3000
```

---

## 📁 Project Structure

```
kidsbook-crm/
├── backend/
│   ├── controllers/
│   │   ├── agentsCtrl.js    ← Agent CRUD + delete + admin profile
│   │   ├── authCtrl.js      ← Login + PBKDF2-SHA256 hashing
│   │   ├── commCtrl.js      ← Commission calculations
│   │   └── dealsCtrl.js     ← Deal management
│   ├── middleware/
│   │   └── auth.js          ← JWT verify + admin/agent guards
│   ├── routes/
│   │   └── index.js         ← All API routes in one place
│   ├── db.js                ← JSON file database (read/write)
│   └── server.js            ← Express entry point
├── data/
│   ├── users.json           ← Users (admin only by default)
│   └── deals.json           ← Deals (empty by default)
├── frontend/
│   ├── css/
│   │   └── app.css          ← Full design system
│   ├── js/
│   │   ├── api.js           ← API communication layer (IIFE)
│   │   ├── ui.js            ← Shared UI helpers & components
│   │   ├── app.js           ← Boot, auth, navigation, modals
│   │   └── pages.js         ← All page render functions
│   └── index.html           ← Single-page app shell
├── .env.example
├── .gitignore
└── package.json
```

---

## ✨ Features

### Admin
- **Dashboard** — revenue, pipeline, agent leaderboard, alerts
- **All Deals** — filterable table, status updates, deal detail modal
- **Agents** — hire, activate/deactivate, reset password, **delete**
- **Commissions** — approve and mark paid (pending → approved → paid)
- **Design Hub** — upload designs per deal, approve for production
- **Reports** — full monthly breakdown, CSV export
- **WA Scripts** — 8 copy-ready WhatsApp message templates
- **My Profile** — change name, email, password

### Agent
- **Dashboard** — personal KPIs, progress bar, alerts
- **My Deals** — personal deal list with status
- **My Commission** — breakdown + payment timeline
- **Design Review** — view uploaded design, confirm with customer, collect downpayment

---

## 🔌 API Reference

| Method   | Endpoint                        | Auth   | Description              |
|----------|---------------------------------|--------|--------------------------|
| POST     | `/api/auth/login`               | —      | Login                    |
| GET      | `/api/auth/me`                  | ✓      | Current user             |
| PATCH    | `/api/admin/profile`            | Admin  | Update admin profile     |
| GET      | `/api/dashboard`                | ✓      | Dashboard data           |
| GET      | `/api/deals`                    | ✓      | List deals               |
| POST     | `/api/deals`                    | ✓      | Create deal              |
| GET      | `/api/deals/:id`                | ✓      | Deal detail              |
| PATCH    | `/api/deals/:id/status`         | ✓      | Update status            |
| PATCH    | `/api/deals/:id/design`         | ✓      | Upload / approve design  |
| PATCH    | `/api/deals/:id/downpayment`    | ✓      | Confirm downpayment      |
| GET      | `/api/deals/:id/design-image`   | ✓      | Get design image         |
| GET      | `/api/agents`                   | Admin  | List agents              |
| POST     | `/api/agents`                   | Admin  | Create agent             |
| PATCH    | `/api/agents/:id`               | Admin  | Update agent             |
| PATCH    | `/api/agents/:id/toggle`        | Admin  | Activate / deactivate    |
| PATCH    | `/api/agents/:id/password`      | Admin  | Reset agent password     |
| DELETE   | `/api/agents/:id`               | Admin  | Delete agent             |
| GET      | `/api/commissions`              | Admin  | All commissions          |
| GET      | `/api/commissions/my`           | Agent  | My commissions           |
| PATCH    | `/api/commissions/:id/approve`  | Admin  | Approve commission       |
| PATCH    | `/api/commissions/:id/paid`     | Admin  | Mark paid                |
| GET      | `/health`                       | —      | Health check             |

---

## ☁️ Deploy to HTTPS

### Railway / Render
1. Connect your GitHub repo
2. Set environment variables: `JWT_SECRET`, `NODE_ENV=production`, `ALLOWED_ORIGINS`
3. Start command: `node backend/server.js`

### Nginx + VPS
```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;
    ssl_certificate     /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Host $host;
    }
}
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}
```
