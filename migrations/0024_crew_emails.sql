-- Phase 8d-1 (prompt 159): crew emails' consent and the send record.
-- Opt-in only, never pre-ticked (decision 22); existing accounts are asked once in the game (decision 25).

-- 1 once the player said yes; 0 for no, unsubscribed, or never asked.
ALTER TABLE accounts ADD COLUMN email_updates INTEGER NOT NULL DEFAULT 0;
-- When it last changed, and where: name-picker, account, home-card, unsubscribe.
ALTER TABLE accounts ADD COLUMN email_updates_at INTEGER;
ALTER TABLE accounts ADD COLUMN email_updates_source TEXT;
-- When the player answered or closed the question (the name picker, or the home card). NULL: still to ask.
ALTER TABLE accounts ADD COLUMN email_updates_asked_at INTEGER;

-- Every change of mind, for the record of consent (kept until the account is deleted).
CREATE TABLE email_consent (
  account_id TEXT NOT NULL,
  at         INTEGER NOT NULL,
  updates    INTEGER NOT NULL,  -- 1 opted in, 0 opted out
  source     TEXT NOT NULL
);
CREATE INDEX email_consent_by_account ON email_consent (account_id, at);

-- One row per account per mission per kind (halfway, burn, arrival), so nobody gets the same email twice (8d-2).
CREATE TABLE email_sends (
  account_id TEXT NOT NULL,
  mission_id INTEGER NOT NULL,
  kind       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'queued', -- queued, sent, failed, skipped
  queued_at  INTEGER NOT NULL,
  sent_at    INTEGER,
  PRIMARY KEY (account_id, mission_id, kind)
);
CREATE INDEX email_sends_by_status ON email_sends (status, mission_id, kind);
