-- Phase A2b-2: announcements from mission control (the banner, the push broadcast, the Discord post), and the fourth
-- alert switch, "News from mission control".
-- Apply with: npx wrangler d1 migrations apply onesmallclick --remote

-- On by default: everyone who already has alerts on gets it without being asked again (decision 29's "all on").
ALTER TABLE push_subscriptions ADD COLUMN a_news INTEGER NOT NULL DEFAULT 1;

-- Every announcement, and where it went. Kept 90 days (decision 40), pruned by the 00:05 cron.
CREATE TABLE announcements (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  at             INTEGER NOT NULL,
  admin          TEXT NOT NULL,
  reason         TEXT NOT NULL,     -- for the admin log, never shown to players
  level          TEXT NOT NULL,     -- info | warning | celebration
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  banner         INTEGER NOT NULL DEFAULT 0,
  starts_at      INTEGER,           -- the banner's start and end (real ms)
  ends_at        INTEGER,
  taken_down_at  INTEGER,           -- taken down early, or replaced by a newer banner
  taken_down_by  TEXT,
  push           INTEGER NOT NULL DEFAULT 0,
  push_sent      INTEGER,           -- browsers reached so far (the Probe's batches add to it)
  discord        INTEGER NOT NULL DEFAULT 0,
  discord_tone   TEXT
);
CREATE INDEX announcements_by_at ON announcements (at);
