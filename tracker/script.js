/*
 * Self-hosted analytics tracker.
 * Usage: <script defer src="https://YOUR-API.onrender.com/tracker.js" data-site="SITE_KEY"></script>
 * Optional: data-api="https://YOUR-API.onrender.com" if the script is served from elsewhere.
 */
(function () {
  var scriptTag = document.currentScript;
  var SITE_KEY = scriptTag.getAttribute('data-site');
  var API_URL = scriptTag.getAttribute('data-api') || new URL(scriptTag.src).origin;

  if (!SITE_KEY) {
    console.warn('[analytics] missing data-site attribute, tracker not started');
    return;
  }
  if (navigator.doNotTrack === '1') return;

  // Session id lives in sessionStorage only: no cookie, expires when the tab closes.
  var SESSION_KEY = '_an_sid';
  var sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }

  function getUtm(param) {
    return new URLSearchParams(window.location.search).get(param) || undefined;
  }

  function send(payload) {
    var body = JSON.stringify(Object.assign({
      siteKey: SITE_KEY,
      sessionId: sessionId,
    }, payload));

    var url = API_URL + '/api/collect';
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    } else {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
    }
  }

  function trackPageview() {
    send({
      eventType: 'pageview',
      url: window.location.href,
      path: window.location.pathname,
      title: document.title,
      referrer: document.referrer || undefined,
      utmSource: getUtm('utm_source'),
      utmMedium: getUtm('utm_medium'),
      utmCampaign: getUtm('utm_campaign'),
      utmTerm: getUtm('utm_term'),
      utmContent: getUtm('utm_content'),
      screenWidth: window.innerWidth,
    });
  }

  // Public API for custom event tracking: window.analytics.track('signup', {plan: 'pro'})
  window.analytics = {
    track: function (eventName, props) {
      send({
        eventType: 'custom',
        eventName: eventName,
        url: window.location.href,
        path: window.location.pathname,
        screenWidth: window.innerWidth,
        props: props || {},
      });
    },
  };

  trackPageview();

  // SPA support (Next.js, React Router, etc.): patch history so route
  // changes without a full page load still register as pageviews.
  var lastPath = window.location.pathname;
  function checkRouteChange() {
    if (window.location.pathname !== lastPath) {
      lastPath = window.location.pathname;
      trackPageview();
    }
  }
  var pushState = history.pushState;
  history.pushState = function () {
    pushState.apply(history, arguments);
    checkRouteChange();
  };
  window.addEventListener('popstate', checkRouteChange);
})();
