const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const RANGE_TO_INTERVAL = {
  '24h': '24 hours',
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
};
const RANGE_TO_BUCKET = {
  '24h': 'hour',
  '7d': 'day',
  '30d': 'day',
  '90d': 'week',
};

function sinceClause(range) {
  return RANGE_TO_INTERVAL[range] || RANGE_TO_INTERVAL['7d'];
}
function bucketFor(range) {
  return RANGE_TO_BUCKET[range] || RANGE_TO_BUCKET['7d'];
}

// GET /api/stats/:siteId/overview?range=7d
router.get('/:siteId/overview', async (req, res) => {
  const { siteId } = req.params;
  const range = req.query.range || '7d';
  const interval = sinceClause(range);

  const { rows } = await db.query(
    `WITH filtered AS (
       SELECT * FROM events WHERE site_id = $1 AND created_at >= now() - $2::interval
     ),
     sess AS (
       SELECT session_id,
              COUNT(*) FILTER (WHERE event_type = 'pageview') AS pv_count,
              MIN(created_at) AS started_at,
              MAX(created_at) AS ended_at
       FROM filtered GROUP BY session_id
     )
     SELECT
       (SELECT COUNT(*) FROM filtered WHERE event_type = 'pageview') AS pageviews,
       (SELECT COUNT(DISTINCT visitor_id) FROM filtered) AS unique_visitors,
       (SELECT COUNT(*) FROM sess) AS sessions,
       COALESCE((SELECT COUNT(*)::float FROM sess WHERE pv_count <= 1) / NULLIF((SELECT COUNT(*) FROM sess), 0), 0) AS bounce_rate,
       COALESCE((SELECT AVG(EXTRACT(EPOCH FROM (ended_at - started_at))) FROM sess), 0) AS avg_session_seconds`,
    [siteId, interval]
  );

  const { rows: series } = await db.query(
    `SELECT date_trunc($3, created_at) AS bucket,
            COUNT(*) FILTER (WHERE event_type = 'pageview') AS pageviews,
            COUNT(DISTINCT visitor_id) AS visitors
     FROM events
     WHERE site_id = $1 AND created_at >= now() - $2::interval
     GROUP BY bucket ORDER BY bucket ASC`,
    [siteId, interval, bucketFor(range)]
  );

  res.json({ ...rows[0], timeseries: series });
});

// GET /api/stats/:siteId/pages?range=7d
router.get('/:siteId/pages', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows } = await db.query(
    `SELECT page_path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS visitors
     FROM events
     WHERE site_id = $1 AND event_type = 'pageview' AND created_at >= now() - $2::interval
     GROUP BY page_path ORDER BY views DESC LIMIT 20`,
    [req.params.siteId, sinceClause(range)]
  );
  res.json(rows);
});

// GET /api/stats/:siteId/referrers?range=7d
router.get('/:siteId/referrers', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows } = await db.query(
    `SELECT COALESCE(referrer_domain, 'Direct / None') AS source, COUNT(DISTINCT session_id) AS sessions
     FROM events
     WHERE site_id = $1 AND event_type = 'pageview' AND created_at >= now() - $2::interval
     GROUP BY source ORDER BY sessions DESC LIMIT 20`,
    [req.params.siteId, sinceClause(range)]
  );
  res.json(rows);
});

// GET /api/stats/:siteId/campaigns?range=7d  (UTM breakdown)
router.get('/:siteId/campaigns', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows } = await db.query(
    `SELECT utm_source, utm_medium, utm_campaign, COUNT(DISTINCT session_id) AS sessions
     FROM events
     WHERE site_id = $1 AND created_at >= now() - $2::interval AND utm_source IS NOT NULL
     GROUP BY utm_source, utm_medium, utm_campaign ORDER BY sessions DESC LIMIT 20`,
    [req.params.siteId, sinceClause(range)]
  );
  res.json(rows);
});

// GET /api/stats/:siteId/devices?range=7d
router.get('/:siteId/devices', async (req, res) => {
  const range = req.query.range || '7d';
  const interval = sinceClause(range);
  const [deviceType, browser, os] = await Promise.all([
    db.query(
      `SELECT device_type AS name, COUNT(DISTINCT visitor_id) AS visitors FROM events
       WHERE site_id = $1 AND created_at >= now() - $2::interval GROUP BY device_type ORDER BY visitors DESC`,
      [req.params.siteId, interval]
    ),
    db.query(
      `SELECT browser AS name, COUNT(DISTINCT visitor_id) AS visitors FROM events
       WHERE site_id = $1 AND created_at >= now() - $2::interval GROUP BY browser ORDER BY visitors DESC LIMIT 10`,
      [req.params.siteId, interval]
    ),
    db.query(
      `SELECT os AS name, COUNT(DISTINCT visitor_id) AS visitors FROM events
       WHERE site_id = $1 AND created_at >= now() - $2::interval GROUP BY os ORDER BY visitors DESC LIMIT 10`,
      [req.params.siteId, interval]
    ),
  ]);
  res.json({ deviceType: deviceType.rows, browser: browser.rows, os: os.rows });
});

// GET /api/stats/:siteId/geo?range=7d
router.get('/:siteId/geo', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows } = await db.query(
    `SELECT COALESCE(country, 'Unknown') AS country, COUNT(DISTINCT visitor_id) AS visitors
     FROM events
     WHERE site_id = $1 AND created_at >= now() - $2::interval
     GROUP BY country ORDER BY visitors DESC LIMIT 25`,
    [req.params.siteId, sinceClause(range)]
  );
  res.json(rows);
});

// GET /api/stats/:siteId/custom-events?range=7d
router.get('/:siteId/custom-events', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows } = await db.query(
    `SELECT event_name, COUNT(*) AS count, COUNT(DISTINCT visitor_id) AS unique_visitors
     FROM events
     WHERE site_id = $1 AND event_type = 'custom' AND created_at >= now() - $2::interval
     GROUP BY event_name ORDER BY count DESC LIMIT 20`,
    [req.params.siteId, sinceClause(range)]
  );
  res.json(rows);
});

// GET /api/stats/:siteId/realtime  (active visitors in the last 5 minutes)
router.get('/:siteId/realtime', async (req, res) => {
  const { rows } = await db.query(
    `SELECT COUNT(DISTINCT visitor_id) AS active_visitors
     FROM events WHERE site_id = $1 AND created_at >= now() - interval '5 minutes'`,
    [req.params.siteId]
  );
  const { rows: pages } = await db.query(
    `SELECT page_path, COUNT(DISTINCT visitor_id) AS visitors
     FROM events WHERE site_id = $1 AND event_type = 'pageview' AND created_at >= now() - interval '5 minutes'
     GROUP BY page_path ORDER BY visitors DESC LIMIT 10`,
    [req.params.siteId]
  );
  res.json({ activeVisitors: Number(rows[0].active_visitors), topPages: pages });
});

// --- Goals (conversion tracking) ---

// GET /api/stats/:siteId/goals?range=7d
router.get('/:siteId/goals', async (req, res) => {
  const range = req.query.range || '7d';
  const { rows: goals } = await db.query('SELECT * FROM goals WHERE site_id = $1', [req.params.siteId]);

  const results = await Promise.all(goals.map(async (g) => {
    const column = g.match_type === 'pageview' ? 'page_path' : 'event_name';
    const eventType = g.match_type === 'pageview' ? 'pageview' : 'custom';
    const { rows } = await db.query(
      `SELECT COUNT(DISTINCT session_id) AS conversions
       FROM events
       WHERE site_id = $1 AND event_type = $2 AND ${column} = $3 AND created_at >= now() - $4::interval`,
      [req.params.siteId, eventType, g.match_value, sinceClause(range)]
    );
    return { ...g, conversions: Number(rows[0].conversions) };
  }));

  res.json(results);
});

// POST /api/stats/:siteId/goals
router.post('/:siteId/goals', async (req, res) => {
  const { name, matchType, matchValue } = req.body;
  if (!name || !matchType || !matchValue) return res.status(400).json({ error: 'name, matchType, matchValue required' });
  const { rows } = await db.query(
    'INSERT INTO goals (site_id, name, match_type, match_value) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.params.siteId, name, matchType, matchValue]
  );
  res.status(201).json(rows[0]);
});

router.delete('/:siteId/goals/:goalId', async (req, res) => {
  await db.query('DELETE FROM goals WHERE id = $1 AND site_id = $2', [req.params.goalId, req.params.siteId]);
  res.json({ success: true });
});

module.exports = router;
