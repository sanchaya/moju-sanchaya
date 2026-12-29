CREATE TABLE IF NOT EXISTS rounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL,
  player TEXT NOT NULL,
  at TEXT NOT NULL,      -- when the service got it
  ok INTEGER NOT NULL,   -- both check words right
  items TEXT NOT NULL    -- JSON: [{w, real, tag}]
);
CREATE INDEX IF NOT EXISTS rounds_id_game ON rounds (game, id);
