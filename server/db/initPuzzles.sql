-- Таблица для задач из Lichess
CREATE TABLE IF NOT EXISTS puzzles (
  id          SERIAL PRIMARY KEY,
  puzzle_id   TEXT UNIQUE NOT NULL,
  fen         TEXT NOT NULL,
  solution    TEXT NOT NULL,           -- UCI moves separated by space, e.g. "d1d8 e8d8 e1e8"
  rating      INTEGER DEFAULT 1500,
  popularity  INTEGER DEFAULT 50,
  nb_plays    INTEGER DEFAULT 0,
  themes      TEXT[] DEFAULT '{}'     -- {'mate', 'fork', 'pin', ...}
);

-- Прогресс пользователя по задачам
CREATE TABLE IF NOT EXISTS user_puzzle_progress (
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  puzzle_id   INTEGER REFERENCES puzzles(id) ON DELETE CASCADE,
  solved      BOOLEAN DEFAULT FALSE,
  mistakes    INTEGER DEFAULT 0,
  solved_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, puzzle_id)
);
