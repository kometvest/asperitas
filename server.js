const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // Normalize URL path
  // Clean URLs, as on Vercel (cleanUrls): /mission serves mission.html
  let urlPath;
  try { urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]); }
  catch (e) { res.writeHead(400); return res.end('Bad request'); }
  if (urlPath.includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
  if (urlPath.endsWith('.html') && urlPath !== '/404.html') {
    res.writeHead(308, { Location: urlPath.replace(/\/index\.html$/, '/').replace(/\.html$/, '') });
    return res.end();
  }
  let filePath = '.' + urlPath;
  if (filePath === './') {
    filePath = './index.html';
  } else if (!path.extname(filePath)) {
    filePath += '.html';
  }

  // Serve only files inside this folder, and never dotfiles such as .git
  const ROOT_DIR = path.resolve(__dirname);
  const abs = path.resolve(ROOT_DIR, filePath);
  if ((abs !== ROOT_DIR && !abs.startsWith(ROOT_DIR + path.sep)) || abs.split(path.sep).some(part => part.startsWith('.') && part.length > 1)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  filePath = abs;
  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        fs.readFile(path.join(ROOT_DIR, '404.html'), (err404, content404) => {
          res.writeHead(404, { 'Content-Type': 'text/html' });
          res.end(content404 || '<h1>404 Not Found</h1>', 'utf-8');
        });
      } else {
        res.writeHead(500);
        res.end('Server error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff' });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`Asperitas Inc. Redesigned Site Running Local Server`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`Press Ctrl+C to stop the server`);
  console.log(`==================================================\n`);
});
