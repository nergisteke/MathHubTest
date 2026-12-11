/**
 * Local development server for Math Hub. Nothing to install.
 *
 *   npm run dev        → http://localhost:4280
 *
 * It serves the website files and runs the same account API that Azure runs,
 * saving accounts to .data/users.json on this computer (not uploaded to GitHub).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, '.data');
const PORT = Number(process.env.PORT) || 4280;

// A random secret for signing log-in tokens, kept between restarts.
fs.mkdirSync(DATA, { recursive: true });
const secretFile = path.join(DATA, 'dev-secret.txt');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'));
process.env.MATHHUB_SECRET ||= fs.readFileSync(secretFile, 'utf8').trim();
process.env.MATHHUB_DEV_DATA ||= path.join(DATA, 'users.json');
// TEMPORARY, for testing: any username and password logs in. Run with MATHHUB_ANY_LOGIN=0 to turn off.
process.env.MATHHUB_ANY_LOGIN ||= '1';

const { handle } = await import('../api/src/lib/handlers.js');
const { getStore } = await import('../api/src/lib/store.js');
const store = await getStore();

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function readBody(req) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size < 200000) chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString() || 'null'));
      } catch {
        resolve(null);
      }
    });
  });
}

async function api(req, res, url) {
  const route = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
  const body = req.method === 'GET' ? null : await readBody(req);
  const result = await handle(
    { route, method: req.method, body, token: req.headers['x-mathhub-token'], query: Object.fromEntries(url.searchParams) },
    store,
  );
  res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(result.body));
}

function serveFile(res, url) {
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  // Never serve anything outside the project, or the private data folder.
  if (!file.startsWith(ROOT) || file.startsWith(DATA) || file.includes(`${path.sep}.git`)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    try {
      if (url.pathname.startsWith('/api/')) await api(req, res, url);
      else serveFile(res, url);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.writeHead(500).end('Server error');
    }
  })
  .listen(PORT, () => {
    console.log(`\n  Math Hub is running at  http://localhost:${PORT}\n`);
    console.log('  Accounts are saved in .data/users.json on this computer.');
    if (process.env.MATHHUB_ANY_LOGIN === '1') console.log('  Test mode: any username and password logs in.');
    console.log('  Press Ctrl+C to stop.\n');
  });
