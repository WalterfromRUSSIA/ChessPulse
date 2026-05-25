const https = require('https');
const fs = require('fs');
const path = require('path');
const { decompress } = require('@mongodb-js/zstd');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const BATCH_SIZE = 100; // строк на один INSERT

function parseCsvLine(str) {
  const result = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '"') {
      if (inQ && i + 1 < str.length && str[i + 1] === '"') { cur += '"'; i++; }
      else { inQ = !inQ; }
    } else if (ch === ',' && !inQ) { result.push(cur); cur = ''; }
    else { cur += ch; }
  }
  result.push(cur);
  return result;
}

function* bufferLines(buf) {
  let start = 0;
  let skipHeader = true;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === 10) {
      if (skipHeader) { skipHeader = false; start = i + 1; continue; }
      const line = buf.toString('utf8', start, i).trim();
      if (line) yield line;
      start = i + 1;
    }
  }
  if (start < buf.length) {
    const line = buf.toString('utf8', start).trim();
    if (line) yield line;
  }
}

async function flush(rows) {
  if (rows.length === 0) return;
  const client = await pool.connect();
  try {
    // Многорядный INSERT: VALUES (...), (...), ...
    const cols = ['puzzle_id','fen','solution','rating','popularity','nb_plays','themes','opening'];
    const placeholders = rows.map((_, i) => {
      const base = i * cols.length;
      return `(${cols.map((_, j) => `$${base + j + 1}`).join(',')})`;
    }).join(',');
    const values = rows.flatMap(r => cols.map(c => r[c]));
    await client.query(
      `INSERT INTO puzzles (${cols.join(',')})
       VALUES ${placeholders}
       ON CONFLICT (puzzle_id) DO UPDATE SET opening = EXCLUDED.opening`,
      values
    );
  } finally {
    client.release();
  }
}

async function main() {
  const zstPath = path.join(__dirname, 'lichess_db_puzzle.csv.zst');

  if (!fs.existsSync(zstPath)) {
    console.log('Скачивание lichess_db_puzzle.csv.zst...');
    await new Promise((resolve, reject) => {
      const file = fs.createWriteStream(zstPath);
      https.get('https://database.lichess.org/lichess_db_puzzle.csv.zst', (res) => {
        const total = parseInt(res.headers['content-length'] || '0', 10);
        let downloaded = 0;
        res.on('data', (chunk) => { downloaded += chunk.length; });
        res.pipe(file);
        file.on('finish', () => { file.close(); resolve(); });
      }).on('error', reject);
    });
    console.log('Скачивание завершено');
  }

  console.log('Чтение сжатого файла...');
  const compressed = fs.readFileSync(zstPath);
  console.log(`Сжатый: ${(compressed.length / 1024 / 1024).toFixed(1)} MB`);

  console.log('Декомпрессия...');
  const start = Date.now();
  const decompressed = await decompress(compressed);
  console.log(`Декомпрессировано: ${(decompressed.length / 1024 / 1024).toFixed(1)} MB за ${((Date.now() - start) / 1000).toFixed(1)}s`);

  let imported = 0;
  let skipped = 0;
  let total = 0;
  let buffer = [];

  for (const line of bufferLines(decompressed)) {
    total++;
    const cols = parseCsvLine(line);
    // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
    if (cols.length < 8) { skipped++; continue; }

    const themes = cols[7].split(' ').map(t => t.trim()).filter(Boolean);
    if (themes.length === 0) { skipped++; continue; }

    const opening = (cols[9] || '').trim();

    buffer.push({
      puzzle_id: cols[0],
      fen: cols[1],
      solution: cols[2],
      rating: parseInt(cols[3]) || 1500,
      popularity: parseInt(cols[5]) || 50,
      nb_plays: parseInt(cols[6]) || 0,
      themes,
      opening,
    });

    if (buffer.length >= BATCH_SIZE) {
      await flush(buffer);
      imported += buffer.length;
      buffer = [];
      process.stderr.write(`\rВсего: ${total} | Импортировано: ${imported} | Пропущено: ${skipped}`);
    }
  }

  if (buffer.length > 0) {
    await flush(buffer);
    imported += buffer.length;
  }

  console.log(`\nГотово! Всего: ${total}, Импортировано: ${imported}, Пропущено: ${skipped}`);
  await pool.end();

  try { fs.unlinkSync(zstPath); } catch {}
}

main().catch(e => { console.error('Ошибка:', e); process.exit(1); });
