const { decompress } = require('@mongodb-js/zstd');
const fs = require('fs');

async function main() {
  const compressed = fs.readFileSync('./lichess_db_puzzle.csv.zst');
  console.log('Compressed size:', (compressed.length / 1024 / 1024).toFixed(1), 'MB');
  console.log('Decompressing...');
  const start = Date.now();
  
  // Use the stream-based decompression
  const { createDecompress } = require('@mongodb-js/zstd');
  const { pipeline } = require('stream/promises');
  const { createReadStream, createWriteStream } = require('fs');
  
  await pipeline(
    createReadStream('./lichess_db_puzzle.csv.zst'),
    createDecompress(),
    createWriteStream('./lichess_db_puzzle.csv')
  );
  
  console.log('Decompressed in', ((Date.now() - start) / 1000).toFixed(1), 's');
  const stat = fs.statSync('./lichess_db_puzzle.csv');
  console.log('Decompressed size:', (stat.size / 1024 / 1024).toFixed(1), 'MB');
}

main().catch(e => console.error('Error:', e.message));
