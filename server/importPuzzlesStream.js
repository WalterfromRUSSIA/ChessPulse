// Импорт Lichess-задач через zstd-codec Streaming.decompressChunks
// Загружает .zst файл, декомпрессит чанками, импортирует в БД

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

async function main() {
  const zstPath = process.argv[2] || path.join(__dirname, 'lichess_db_puzzle.csv.zst');
  
  if (!fs.existsSync(zstPath)) {
    console.log('Downloading .zst file from Lichess...');
    const response = await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const fileStream = fs.createWriteStream(zstPath);
    for await (const chunk of response.body) {
      fileStream.write(chunk);
    }
    await new Promise(resolve => fileStream.close(resolve));
    console.log('Downloaded');
  }
  
  const compressed = fs.readFileSync(zstPath);
  console.log(`Compressed: ${(compressed.length / 1024 / 1024).toFixed(1)} MB`);
  
  let decompressed;
  await new Promise((resolve, reject) => {
    ZstdCodec.run((binding) => {
      try {
        const stream = new binding.Streaming();
        // Попробуем chunks по 10MB
        const chunkSize = 10 * 1024 * 1024;
        const chunks = [];
        for (let i = 0; i < compressed.length; i += chunkSize) {
          chunks.push(new Uint8Array(compressed.slice(i, i + chunkSize)));
        }
        console.log(`Decompressing ${chunks.length} chunks...`);
        const result = stream.decompressChunks(chunks);
        decompressed = result;
        resolve();
      } catch (e) { reject(e); }
    });
  });
  
  console.log(`Decompressed: ${(decompressed.length / 1024 / 1024).toFixed(1)} MB`);
  
  const content = new TextDecoder().decode(decompressed);
  const lines = content.split('\n');
  console.log(`Total lines: ${lines.length}`);
  
  let imported = 0;
  let skipped = 0;
  let buffer = [];
  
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
    }
    
    if (i % 100000 === 0) {
      process.stderr.write(`\rLine ${i}/${lines.length} — Imported: ${imported}, Skipped: ${skipped}`);
    }
  }
  
  if (buffer.length > 0) {
    await flush(buffer);
    imported += buffer.length;
  }
  
  console.log(`\nDone! Imported: ${imported}, Skipped: ${skipped}`);
  await pool.end();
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

main().catch(e => { console.error('Error:', e); process.exit(1); });
