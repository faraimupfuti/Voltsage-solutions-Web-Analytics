# Panel — self-hosted web analytics

A privacy-friendly, self-hosted analytics platform for your own sites (VoltSage,
Citadel, BioSynth, Precision Health, Afrogenomics, VaultBet, etc.), built to run
on Render.

## What it does

- Pageview + custom event tracking via a ~2KB script tag (no cookies, no consent banner needed)
- Real-time active visitor count
- Sessions, bounce rate, avg. session duration
- Top pages, referrers, UTM campaigns
- Country / device / browser / OS breakdown
- Goal / conversion tracking
- Multi-site — every property you own lives in one dashboard

## What it deliberately doesn't do

This isn't a literal Google Analytics clone — nobody outside Google can replicate
their ML-based predictive metrics or ad-network identity graph, and you don't need
those for your own sites anyway. This covers the ~95% of GA that people actually
use day to day, self-hosted and under your control.

## Architecture

```
tracker/script.js     <- embedded on each tracked site, posts events to the API
server/               <- Express + Postgres ingestion & query API
dashboard/            <- Next.js dashboard (the thing you actually look at)
render.yaml           <- one-click Render Blueprint deploying all three
```

Visitor identity is a daily-rotating hash of IP + user-agent + a server-side
salt — never raw IP, never a cookie. That's what lets the tracker skip a
cookie consent banner under most privacy regimes (same approach Plausible/Umami use).

## Local development

```bash
# 1. Postgres (or point DATABASE_URL at any Postgres instance)
docker run -d --name analytics-pg -e POSTGRES_PASSWORD=password -e POSTGRES_DB=analytics -p 5432:5432 postgres:16

# 2. API
cd server
cp .env.example .env      # edit DATABASE_URL if needed
npm install
npm run migrate           # creates tables
npm start                 # http://localhost:4000

# 3. Dashboard (new terminal)
cd dashboard
cp .env.example .env
npm install
npm run dev                # http://localhost:3000
```

Open http://localhost:3000/setup once to create your admin login, then
http://localhost:3000/login. Add a property, and you'll get an install snippet like:

```html
<script defer src="http://localhost:4000/tracker.js" data-site="YOUR_SITE_KEY"></script>
```

Drop that into the `<head>` of any site you want to track (Next.js: add it in
`app/layout.jsx` via `next/script`, or a plain `<script>` tag for static sites).

Track custom events (signups, form submits, whatever matters for a given site) from anywhere on the page:

```js
window.analytics.track('signup_completed', { plan: 'pro' });
```

## Deploying to Render

1. Push this repo to GitHub.
2. In the Render dashboard: **New > Blueprint**, point it at the repo. Render reads
   `render.yaml` and provisions the database, API, and dashboard together.
3. Once deployed, visit `https://<your-dashboard>.onrender.com/setup` to create your admin login.
4. Add each of your sites as a property and copy its install snippet.

### Two things worth knowing before you rely on this daily

- **Free Postgres expires after 30 days** and is deleted with no recovery —
  fine for testing this out, not fine for anything you actually want to keep.
  Bump `plan: free` to `plan: basic-256mb` (~$6/mo) under `databases` in
  `render.yaml` before you trust it with real data.
- **Free web services spin down after 15 minutes idle** and take ~1 minute to
  wake back up. For the dashboard that just means a slow first load. For the
  API it means the *first* pageview on a quiet site might arrive a minute
  late (the browser's `sendBeacon` call still succeeds, it just waits on the
  cold start). Bump `analytics-api`'s plan to `starter` if that's a problem.
- If the dashboard can't reach the API after the first deploy (network error
  on login), check the dashboard service's environment settings for
  `NEXT_PUBLIC_API_URL` — it should be `https://analytics-api-xxxx.onrender.com`.
  If it's missing or wrong, set it manually and trigger **Manual Deploy > Clear
  build cache & deploy** (Next.js bakes this value in at build time, so a
  plain restart won't pick up a changed value).

## Extending it

Ideas that fit naturally into this schema if you want to go further:
funnels (multi-step event sequences), cohort retention, A/B test tagging via
custom event props, or piping `events` into a scheduled export for
longer-term storage once Postgres grows large.
