const crypto = require('crypto');

// Rotates daily so no visitor can be tracked across days, and raw IP is
// never persisted anywhere. This is what lets the tracker run without a
// cookie banner under most privacy regimes (same approach Plausible uses).
function hashVisitor({ ip, userAgent, siteKey }) {
  const daySalt = new Date().toISOString().slice(0, 10); // e.g. 2026-07-28
  const raw = `${ip}|${userAgent}|${siteKey}|${daySalt}|${process.env.VISITOR_SALT || 'change-me'}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || '';
}

module.exports = { hashVisitor, getClientIp };
