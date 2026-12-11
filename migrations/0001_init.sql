-- What the owner has of each game (game_id = index in data/games.json slug key)
CREATE TABLE IF NOT EXISTS collection (
  game_key   TEXT PRIMARY KEY,
  cart       INTEGER NOT NULL DEFAULT 0,
  box        INTEGER NOT NULL DEFAULT 0,
  manual     INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Info fetched once per game from ScreenScraper
CREATE TABLE IF NOT EXISTS game_meta (
  game_key    TEXT PRIMARY KEY,
  ss_id       TEXT,
  description TEXT,
  players     TEXT,
  publisher   TEXT,
  developer   TEXT,
  release     TEXT,
  media_json  TEXT,
  fetched_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
