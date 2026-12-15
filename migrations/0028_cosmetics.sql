-- E4b part 2c (prompts 247-248): cosmetics. Apply with: npx wrangler d1 migrations apply onesmallclick --remote
--
-- A stop's cosmetics belong to everyone who helped on the leg that arrived there (mission_crew, like the passport
-- stamps), so they need no table. These two hold the rest:

-- The sky, THRUST trail and probe paint each player has chosen (NULL = the default). player_key is the account
-- ('a:<id>') when signed in, else the device. Moved to the account on sign-in, deleted with the account.
CREATE TABLE cosmetics_in_use (
  player_key TEXT PRIMARY KEY,
  sky        TEXT,
  trail      TEXT,
  paint      TEXT,
  updated_at INTEGER NOT NULL
);

-- Cosmetics given another way (S3's crew rewards, the crew's first Gold, a gift from /admin). source says why.
CREATE TABLE cosmetics_extra (
  player_key TEXT NOT NULL,
  item       TEXT NOT NULL,
  source     TEXT NOT NULL,
  earned_at  INTEGER NOT NULL,
  PRIMARY KEY (player_key, item)
);
