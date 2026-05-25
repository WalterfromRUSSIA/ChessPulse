// Импорт Lichess-задач в PostgreSQL
// Использование: zstd -dc lichess_db_puzzle.csv.zst | node importPuzzles.js
// Или:          node importPuzzles.js < lichess_db_puzzle.csv

const { Pool } = require('pg');
const path = require('path');
const readline = require('readline');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const BATCH_SIZE = 100;

const WANTED_THEMES = new Set([
  'mateIn1', 'mateIn2', 'mate', 'fork', 'capturing', 'sacrifice',
  'check', 'doubleCheck', 'discoveredCheck', 'castling', 'enPassant',
  'attackingF2F7', 'endgame', 'pin', 'skewer', 'deflection',
  'attraction', 'interference', 'clearance', 'zugzwang', 'xRayAttack',
  'discoveredAttack', 'opening', 'trap',
  'queenRookEndgame', 'pawnEndgame', 'knightEndgame', 'bishopEndgame',
  'rookEndgame', 'queenEndgame',
]);

let buffer = [];
let total = 0;
let imported = 0;
let skipped = 0;

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
let isHeader = true;

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && i + 1 < line.length && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

async function flush() {
  if (buffer.length === 0) return;
  try {
    const client = await pool.connect();
    try {
      for (const r of buffer) {
        await client.query(
          `INSERT INTO puzzles (puzzle_id, fen, solution, rating, popularity, nb_plays, themes)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (puzzle_id) DO NOTHING`,
          [r.puzzle_id, r.fen, r.solution, r.rating, r.popularity, r.nb_plays, r.themes]
        );
      }
      imported += buffer.length;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error('Insert error:', e.message);
  }
  buffer = [];
  process.stderr.write(`\rImported: ${imported}, Skipped: ${skipped}`);
}

rl.on('line', async (line) => {
  if (isHeader) { isHeader = false; return; }
  if (!line.trim()) return;

  const cols = parseCsvLine(line);
  if (cols.length < 8) return;

  const themes = cols[7].split(',').map(t => t.trim()).filter(Boolean);
  if (!themes.some(t => WANTED_THEMES.has(t))) {
    skipped++;
    return;
  }

  total++;
  buffer.push({
    puzzle_id: cols[0],
    fen: cols[1],
    solution: cols[2],
    rating: parseInt(cols[3]) || 1500,
    popularity: parseInt(cols[5]) || 50,
    nb_plays: parseInt(cols[6]) || 0,
    themes: themes,
  });

  if (buffer.length >= BATCH_SIZE) {
    await flush();
  }
});

rl.on('close', async () => {
  await flush();
  console.log(`\nDone! Processed: ${total}, Imported: ${imported}, Skipped: ${skipped}`);
  await pool.end();
});

rl.on('error', (e) => {
  console.error('Read error:', e.message);
  process.exit(1);
});
