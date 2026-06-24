# BudgetBuddy — Deployment Guide (Render + Atlas, free for 6 months)

## Overview

- **Web service:** Render free tier
- **Database:** MongoDB Atlas free M0
- **Keep-alive:** UptimeRobot/cron-job.org pinging `/health` every 10 min
- **Cost:** $0

The `/health` endpoint pings MongoDB on every call, so a scheduled uptime ping
keeps the Render service warm AND prevents the Atlas free cluster from
auto-pausing after 30 days of inactivity.

---

## 1. MongoDB Atlas

1. Create a free M0 cluster at cloud.mongodb.com
2. Database Access → add a user (username + password)
3. Network Access → add IP `0.0.0.0/0` (lets Render connect from anywhere)
4. Connect → Drivers → copy the connection string into `MONGO_URI`

## 2. Push to GitHub

```bash
git init
git add .
git commit -m "BudgetBuddy"
git branch -M main
git remote add origin https://github.com/<you>/budgetbuddy.git
git push -u origin main
```

`.env` is gitignored — your secrets stay local.

## 3. Render

1. render.com → New → Web Service → connect your repo
2. Render auto-detects `render.yaml`. Otherwise set:
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
3. Add environment variables in the dashboard:
   - `MONGO_URI` — your Atlas string
   - `GROQ_API_KEY` — your Groq key
   - `SESSION_SECRET` — any long random string (or let render.yaml generate it)
4. Deploy. Note your URL, e.g. `https://budgetbuddy.onrender.com`

## 4. Seed the production database (once)

Run locally, pointed at the production DB:

```bash
MONGO_URI="<your-atlas-uri>" npm run seed
```

Loads 1,200+ records. Login: james@northeastern.edu / demo1234

## 5. Keep-alive pinger (the 6-month trick)

1. Sign up free at uptimerobot.com (or cron-job.org)
2. New monitor → HTTP(s)
3. URL: `https://budgetbuddy.onrender.com/health`
4. Interval: every 10 minutes
5. Save

This single ping keeps Render awake (no 15-min sleep) and keeps a live Atlas
connection (no 30-day pause). Both stay free and active the whole semester.

## 6. Verify

- Visit your URL — the app loads
- Visit `/health` — returns `{ "status": "ok", "time": "..." }`
- Log in, add a transaction, check the AI coach works in production

## Caveats

- Render free tier ~750 instance-hours/month covers one always-on service.
- Watch for Atlas's 7-day "cluster will pause" warning email as a safety net.
- Free-tier terms change; check Render's free-tier page before relying on it.
