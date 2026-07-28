const { UAParser } = require('ua-parser-js');
const geoip = require('geoip-lite');

function parseUserAgent(uaString) {
  const parser = new UAParser(uaString);
  const result = parser.getResult();
  const deviceType = result.device.type === 'mobile' || result.device.type === 'tablet'
    ? result.device.type
    : 'desktop';
  return {
    deviceType,
    browser: result.browser.name || 'Unknown',
    os: result.os.name || 'Unknown',
  };
}

function parseGeo(ip) {
  const geo = geoip.lookup(ip);
  if (!geo) return { country: null, region: null, city: null };
  return {
    country: geo.country || null,
    region: geo.region || null,
    city: geo.city || null,
  };
}

function parseReferrer(referrer, pageUrl) {
  if (!referrer) return { referrer: null, referrerDomain: null };
  try {
    const refUrl = new URL(referrer);
    const pageDomain = pageUrl ? new URL(pageUrl).hostname : null;
    // Don't count same-site navigations as a referral source
    if (pageDomain && refUrl.hostname === pageDomain) {
      return { referrer: null, referrerDomain: null };
    }
    return { referrer, referrerDomain: refUrl.hostname };
  } catch {
    return { referrer, referrerDomain: null };
  }
}

module.exports = { parseUserAgent, parseGeo, parseReferrer };
