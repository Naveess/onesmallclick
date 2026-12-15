-- Phase S3 (prompts 253-254): crew rewards. Decisions 67-71.
-- Apply with: npx wrangler d1 migrations apply onesmallclick --remote
--
-- A recruit (S2) becomes a rewarded recruit when the new player signs in and plays on 2 UTC days within 14 days of
-- arriving, not from the recruiter's network on any of those days (shared/crewRewards.ts). The recruiter's credits and
-- the new player's welcome boost are inbox gifts (messages, A2b); the milestone cosmetics go in cosmetics_extra (2c).
--   reward: NULL (not decided yet), 'rewarded', 'same-network' (raises a flag instead), 'over-week' (past 5 in 7 days)
ALTER TABLE recruits ADD COLUMN reward TEXT;
ALTER TABLE recruits ADD COLUMN rewarded_at INTEGER;   -- epoch ms, when the reward was decided
ALTER TABLE recruits ADD COLUMN reward_credits INTEGER; -- the recruiter's gift, whole credits
ALTER TABLE recruits ADD COLUMN welcome_at INTEGER;    -- epoch ms, when the new player's welcome boost was sent
CREATE INDEX recruits_rewarded ON recruits (recruiter_key, reward, rewarded_at);

-- Which networks recruiters and their recruits played from, day by day, for the same-network rule. Only players with a
-- recruit row are kept (not everyone), as the same per-day keyed hash as the caps (never the address, and a network
-- can't be followed from one day to the next). Kept 21 days.
CREATE TABLE player_nets (
  day        INTEGER NOT NULL, -- days since 1970 (UTC), as the caps
  player_key TEXT NOT NULL,
  net_hash   TEXT NOT NULL,
  PRIMARY KEY (day, player_key, net_hash)
);
CREATE INDEX player_nets_by_key ON player_nets (player_key, day);
