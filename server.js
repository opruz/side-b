import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4000;

const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'text/javascript',
  '.png':  'image/png',
  '.webp': 'image/webp',
};

async function getDeezerPreview(query) {
  const res  = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`);
  const data = await res.json();
  const track = (data.data ?? []).find(t => t.preview);
  return track?.preview ?? null;
}

const server = http.createServer(async (req, res) => {
  // ── API: preview URL ───────────────────────────────────────
  if (req.url === '/api/preview') {
    try {
      let url = await getDeezerPreview('Come As You Are Nirvana');
      if (!url) url = await getDeezerPreview('Smells Like Teen Spirit Nirvana');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ url }));
    } catch (err) {
      console.error('Spotify error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ url: null, error: err.message }));
    }
    return;
  }

  // ── Static files ───────────────────────────────────────────
  let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);

  // Prevent directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext  = path.extname(filePath);
    const mime = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Running at http://localhost:${PORT}`);
});
