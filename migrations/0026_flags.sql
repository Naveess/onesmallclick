-- Phase A2c: the Flags queue, Report name and the name blocklist (docs/plan.md "A2c").
-- Apply with: npx wrangler d1 migrations apply onesmallclick --remote

-- Things for mission control to look at. Nothing happens to a player because of a flag: an admin decides.
-- One open flag per subject: the same thing again adds to `count` and moves `last_at`.
CREATE TABLE flags (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  kind         TEXT NOT NULL,     -- name-report | tap-cap | network | fast-climb | turnstile
  subject      TEXT NOT NULL,     -- what it's about: a player key, or for 'network' the day and the network's hash
  player_key   TEXT,              -- the player it's about (null for 'network': its players are in the evidence)
  name         TEXT,              -- their name when flagged (a reported name stays readable after a rename)
  evidence     TEXT NOT NULL,     -- JSON, by kind (shared/flags.ts FlagEvidence)
  count        INTEGER NOT NULL DEFAULT 1,
  first_at     INTEGER NOT NULL,
  last_at      INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'open', -- open | dismissed | acted
  closed_at    INTEGER,
  closed_by    TEXT,
  action       TEXT               -- what was done: dismiss | warn | timeout | hide | ban
);
CREATE UNIQUE INDEX flags_open ON flags (kind, subject) WHERE status = 'open';
CREATE INDEX flags_by_status ON flags (status, last_at DESC);
CREATE INDEX flags_by_player ON flags (player_key, last_at DESC);

-- Who reported which name (one report per reporter per name). Kept with the flags (1 year).
CREATE TABLE name_reports (
  reporter   TEXT NOT NULL,       -- the reporting account's key (a:<id>)
  name       TEXT NOT NULL,
  player_key TEXT NOT NULL,
  at         INTEGER NOT NULL,
  PRIMARY KEY (reporter, name)
);
CREATE INDEX name_reports_by_reporter ON name_reports (reporter, at);

-- Words no name may contain (generated or typed in /admin). Edited in /admin › Flags.
CREATE TABLE name_blocklist (
  word     TEXT PRIMARY KEY,      -- lower-case letters and digits
  added_at INTEGER NOT NULL,
  added_by TEXT NOT NULL
);

-- New devices and accounts per network per day, for the 'network' flag. The network is a per-day HMAC (as for the
-- daily caps), never the address. Kept 7 days.
CREATE TABLE net_signups (
  day        INTEGER NOT NULL,    -- UTC day number
  net_hash   TEXT NOT NULL,
  player_key TEXT NOT NULL,
  at         INTEGER NOT NULL,
  PRIMARY KEY (day, net_hash, player_key)
);

-- Failed bot checks (Turnstile) per device per day, for the 'turnstile' flag. Kept 7 days.
CREATE TABLE turnstile_fails (
  day       INTEGER NOT NULL,
  device_id TEXT NOT NULL,
  count     INTEGER NOT NULL,
  PRIMARY KEY (day, device_id)
);
