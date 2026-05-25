const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://github.com/facebook/zstd/releases/download/v1.5.6/zstd-v1.5.6-win64.zip';
const dest = path.join(__dirname, 'zstd.zip');

https.get(url, (res) => {
  if (res.statusCode === 302 || res.statusCode === 301) {
    https.get(res.headers.location, (res2) => {
      const file = fs.createWriteStream(dest);
      res2.pipe(file);
      file.on('finish', () => { file.close(); console.log('Downloaded zstd.zip'); });
    });
    return;
  }
  const file = fs.createWriteStream(dest);
  res.pipe(file);
  file.on('finish', () => { file.close(); console.log('Downloaded zstd.zip'); });
}).on('error', (e) => console.log('Error:', e.message));
