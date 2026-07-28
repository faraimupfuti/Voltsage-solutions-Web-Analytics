const express = require('express');
const db = require('../db');
const { hashVisitor, getClientIp } = require('../utils/visitor');
const { parseUserAgent, parseGeo, parseReferrer } = require('../utils/parse');

const router = express.Router();

// In-memory site_key -> site_id cache. Sites change rarely, so this avoids
// a DB round trip on every single pageview.
const siteCache = new Map();
let siteCacheLoadedAt = 0;

async function resolveSiteId(siteKey) {
  if (Date.now() - siteCacheLoadedAt > 60_000) {
    const { rows } = await db.query('SELECT id, site_key FROM sites');
    siteCache.clear();
    rows.forEach((r) => siteCache.set(r.site_key, r.id));
    siteCacheLoadedAt = Date.now();
  }
  return siteCache.get(siteKey);
}

// POST /api/collect
// Deliberately tolerant: bad/missing fields never throw, they just get
// stored as null, so a buggy page can't take the whole pipeline down.
router.post('/', async (req, res) => {
  try {
    const {
      siteKey, sessionId, eventType, eventName,
      url, path, title, referrer,
      utmSource, utmMedium, utmCampaign, utmTerm, utmContent,
      screenWidth, props,
    } = req.body || {};

    if (!siteKey || !sessionId) {
      return res.status(400).json({ error: 'siteKey and sessionId required' });
    }

    const siteId = await resolveSiteId(siteKey);
    if (!siteId) return res.status(404).json({ error: 'Unknown site key' });

    const ip = getClientIp(req);
    const ua = req.headers['user-agent'] || '';
    const visitorId = hashVisitor({ ip, userAgent: ua, siteKey });
    const { deviceType, browser, os } = parseUserAgent(ua);
    const geo = parseGeo(ip);
    const ref = parseReferrer(referrer, url);

    await db.query(
      `INSERT INTO events (
        site_id, session_id, visitor_id, event_type, event_name,
        page_path, page_url, page_title, referrer, referrer_domain,
        utm_source, utm_medium, utm_campaign, utm_term, utm_content,
        country, region, city, device_type, browser, os, screen_width, props
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
      [
        siteId, sessionId, visitorId, eventType || 'pageview', eventName || null,
        path || null, url || null, title || null, ref.referrer, ref.referrerDomain,
        utmSource || null, utmMedium || null, utmCampaign || null, utmTerm || null, utmContent || null,
        geo.country, geo.region, geo.city, deviceType, browser, os,
        screenWidth || null, props ? JSON.stringify(props) : null,
      ]
    );

    // 1x1 transparent gif keeps this endpoint usable with <img> beacons too,
    // but we return 204 for the normal fetch()/sendBeacon path.
    res.status(204).end();
  } catch (err) {
    console.error('collect error:', err.message);
    res.status(204).end(); // never let tracking errors surface to the visitor's page
  }
});

module.exports = router;
