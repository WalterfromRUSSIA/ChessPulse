const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS puzzles (
      id          SERIAL PRIMARY KEY,
      puzzle_id   TEXT UNIQUE NOT NULL,
      fen         TEXT NOT NULL,
      solution    TEXT NOT NULL,
      rating      INTEGER DEFAULT 1500,
      popularity  INTEGER DEFAULT 50,
      nb_plays    INTEGER DEFAULT 0,
      themes      TEXT[] DEFAULT '{}',
      opening     TEXT DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_puzzles_themes ON puzzles USING GIN (themes);
    CREATE INDEX IF NOT EXISTS idx_puzzles_rating ON puzzles (rating);
    CREATE TABLE IF NOT EXISTS user_puzzle_progress (
      user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
      puzzle_id   INTEGER REFERENCES puzzles(id) ON DELETE CASCADE,
      solved      BOOLEAN DEFAULT FALSE,
      mistakes    INTEGER DEFAULT 0,
      solved_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, puzzle_id)
    );
  `);
  console.log('Tables created successfully');
  await pool.end();
}

main().catch(e => { console.error(e.message); process.exit(1); });
