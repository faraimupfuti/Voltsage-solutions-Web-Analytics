-- Analytics platform schema
-- Design notes:
--   * visitor_id is a rotating daily hash (ip + user-agent + site salt), never raw IP.
--     No PII is stored, no cookies are required on the tracked site.
--   * events is the single source of truth; sessions/pageviews/bounce rate are
--     all derived from it at query time. Keeps ingestion simple and fast.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sites (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  domain      TEXT NOT NULL,
  site_key    TEXT UNIQUE NOT NULL,       -- public key embedded in the tracking script
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id              BIGSERIAL PRIMARY KEY,
  site_id         INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  session_id      TEXT NOT NULL,
  visitor_id      TEXT NOT NULL,          -- daily-rotating hash, not PII
  event_type      TEXT NOT NULL,          -- 'pageview' | 'custom'
  event_name      TEXT,                   -- set when event_type = 'custom'
  page_path       TEXT,
  page_url        TEXT,
  page_title      TEXT,
  referrer        TEXT,
  referrer_domain TEXT,
  utm_source      TEXT,
  utm_medium      TEXT,
  utm_campaign    TEXT,
  utm_term        TEXT,
  utm_content     TEXT,
  country         TEXT,
  region          TEXT,
  city            TEXT,
  device_type     TEXT,                  -- 'desktop' | 'mobile' | 'tablet'
  browser         TEXT,
  os              TEXT,
  screen_width    INTEGER,
  props           JSONB,                  -- arbitrary custom event properties
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_site_time ON events (site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_site_session ON events (site_id, session_id);
CREATE INDEX IF NOT EXISTS idx_events_site_visitor ON events (site_id, visitor_id);
CREATE INDEX IF NOT EXISTS idx_events_site_type_time ON events (site_id, event_type, created_at DESC);

CREATE TABLE IF NOT EXISTS goals (
  id          SERIAL PRIMARY KEY,
  site_id     INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  match_type  TEXT NOT NULL,             -- 'pageview' | 'event'
  match_value TEXT NOT NULL,             -- path (for pageview) or event_name (for event)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
