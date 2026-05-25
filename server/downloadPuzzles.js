// Скрипт для скачивания и импорта Lichess-задач
// Использует встроенный fetch + zstd-codec для распаковки

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { ZstdCodec } = require('zstd-codec');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const BATCH_SIZE = 50;

const WANTED_THEMES = new Set([
  'mateIn1', 'mateIn2', 'mate',
  'fork', 'capturing', 'sacrifice',
  'check', 'doubleCheck', 'discoveredCheck',
  'castling', 'enPassant', 'attackingF2F7',
  'endgame',
  'pin', 'skewer', 'deflection',
  'attraction', 'interference', 'clearance',
  'zugzwang', 'xRayAttack', 'discoveredAttack',
  'opening', 'trap',
]);

const PUZZLE_URL = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const TEMP_FILE = path.join(__dirname, 'temp_puzzles.csv');

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && i + 1 < line.length && line[i + 1] === '"') { cur += '"'; i++; }
      else { inQ = !inQ; }
    } else if (ch === ',' && !inQ) { result.push(cur); cur = ''; }
    else { cur += ch; }
  }
  result.push(cur);
  return result;
}

async function downloadAndDecompress() {
  console.log('Downloading puzzles from Lichess...');
  const response = await fetch(PUZZLE_URL);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  
  const compressed = await response.arrayBuffer();
  console.log(`Downloaded ${(compressed.byteLength / 1024 / 1024).toFixed(1)} MB compressed`);
  
  console.log('Decompressing...');
  const decompressed = await new Promise((resolve, reject) => {
    ZstdCodec.run((binding) => {
      try {
        const simple = new binding.Simple();
        const result = simple.decompress(new Uint8Array(compressed));
        resolve(result);
      } catch (e) {
        reject(e);
      }
    });
  });
  
  console.log(`Decompressed ${(decompressed.length / 1024 / 1024).toFixed(1)} MB`);
  
  // Write decompressed to file
  const content = new TextDecoder().decode(decompressed);
  fs.writeFileSync(TEMP_FILE, content, 'utf8');
  console.log('Saved to', TEMP_FILE);
  return content;
}

async function importFromString(content) {
  const lines = content.split('\n');
  console.log(`Total lines: ${lines.length}`);
  
  let imported = 0;
  let skipped = 0;
  let buffer = [];
  
  const header = lines[0].trim();
  if (!header.startsWith('PuzzleId')) {
    console.log('Warning: unexpected header:', header.slice(0, 50));
  }
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const cols = parseCsvLine(line);
    if (cols.length < 8) continue;
    
    const themes = cols[7].split(',').map(t => t.trim()).filter(Boolean);
    if (!themes.some(t => WANTED_THEMES.has(t))) {
      skipped++;
      continue;
    }
    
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
      await flush(buffer);
      imported += buffer.length;
      buffer = [];
      process.stderr.write(`\rImported: ${imported}, Skipped: ${skipped}`);
    }
    
    if (i % 50000 === 0) {
      process.stderr.write(`\rReading line ${i}/${lines.length}...`);
    }
  }
  
  if (buffer.length > 0) {
    await flush(buffer);
    imported += buffer.length;
  }
  
  console.log(`\nDone! Imported: ${imported}, Skipped: ${skipped}`);
}

async function flush(rows) {
  const client = await pool.connect();
  try {
    for (const r of rows) {
      await client.query(
        `INSERT INTO puzzles (puzzle_id, fen, solution, rating, popularity, nb_plays, themes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (puzzle_id) DO NOTHING`,
        [r.puzzle_id, r.fen, r.solution, r.rating, r.popularity, r.nb_plays, r.themes]
      );
    }
  } finally {
    client.release();
  }
}

async function main() {
  try {
    // Option 1: Download and decompress from Lichess
    // const content = await downloadAndDecompress();
    // await importFromString(content);

    // Option 2: Process a local file
    const localPath = process.argv[2] || TEMP_FILE;
    if (fs.existsSync(localPath)) {
      console.log('Reading local file:', localPath);
      const content = fs.readFileSync(localPath, 'utf8');
      await importFromString(content);
    } else {
      console.log('No local file found, downloading...');
      const content = await downloadAndDecompress();
      await importFromString(content);
    }
  } catch (e) {
    console.error('Error:', e);
    process.exit(1);
  } finally {
    await pool.end();
    // Clean up temp file
    if (fs.existsSync(TEMP_FILE)) {
      try { fs.unlinkSync(TEMP_FILE); } catch {}
    }
  }
}

main();
