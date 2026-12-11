CREATE TABLE IF NOT EXISTS games (
  key         TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  pc_id       TEXT,
  pc_slug     TEXT,
  loose       REAL,
  cib         REAL,
  new         REAL,
  item_box    REAL,
  genre       TEXT,
  year        TEXT,
  players     TEXT,
  publisher   TEXT,
  developer   TEXT,
  cover       TEXT,
  pc_img      TEXT,
  nointro     TEXT,
  hidden      INTEGER NOT NULL DEFAULT 0,
  added_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
ALTER TABLE game_meta ADD COLUMN status TEXT;
ALTER TABLE game_meta ADD COLUMN genre TEXT;
ALTER TABLE game_meta ADD COLUMN tries INTEGER NOT NULL DEFAULT 0;
