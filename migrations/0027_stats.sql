-- Phase A3a (prompts 232-233): the /admin Stats tab. Decisions 63-66 (docs/plan.md "A3a").
-- Apply with: npx wrangler d1 migrations apply onesmallclick --remote   (or --local for npm run dev)

-- Play time (decision 63): active milliseconds per device per UTC day, added by the Probe. A minute is active when an
-- action (a THRUST batch, a buy, a prestige, a caught comet) came in the 2 minutes before it. Kept 90 days (decision 65):
-- the daily cron sets it back to 0 on older rows; the day's totals are kept for good in stats_daily.
ALTER TABLE daily_km ADD COLUMN active_ms INTEGER NOT NULL DEFAULT 0;
-- (Retention looks up daily_km by device: daily_km_by_device, from 0008, already does that.)

-- Taps and active time per UTC hour, crew-wide (the busiest hours). No player in it.
CREATE TABLE hourly_activity (
  hour      TEXT PRIMARY KEY,           -- YYYY-MM-DDTHH (UTC)
  taps      INTEGER NOT NULL DEFAULT 0,
  active_ms INTEGER NOT NULL DEFAULT 0
);

-- Where each device came from (decision 64): first touch, saved in the browser at its first visit and sent with
-- /api/session until stored. source: tiktok, instagram, reddit, x, youtube, discord, crew, direct, other, or the
-- `?from=` value as given (letters, digits and dashes). referrer: the referring site's host only, never the full address.
CREATE TABLE device_sources (
  device_id  TEXT PRIMARY KEY,
  source     TEXT NOT NULL,
  referrer   TEXT,
  kind       TEXT,                       -- phone, tablet or desktop (coarse, from the browser at the first visit)
  installed  INTEGER NOT NULL DEFAULT 0, -- 1 once it has opened as the installed app
  first_at   INTEGER NOT NULL            -- epoch ms
);
CREATE INDEX device_sources_by_source ON device_sources (source);

-- The day's crew-wide totals (decision 65: kept for good), written by the 00:05 UTC cron for the day before.
CREATE TABLE stats_daily (
  day     TEXT PRIMARY KEY,               -- YYYY-MM-DD (UTC)
  data    TEXT NOT NULL,                  -- JSON: shared/stats.ts DayTotals
  made_at INTEGER NOT NULL
);
