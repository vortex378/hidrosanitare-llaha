import { createServer } from 'node:http';
import { createReadStream, mkdirSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import app from './worker.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(root, 'dist');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const origin = new URL(process.env.PUBLIC_ORIGIN || 'http://localhost:' + port);
const password = process.env.ADMIN_PASSWORD;
const databaseFile = resolve(root, process.env.DATABASE_PATH || 'data/catalog.sqlite');
const maxBodyBytes = 1_600_000;

if (!['http:', 'https:'].includes(origin.protocol) || origin.href !== origin.origin + '/') {
  throw new Error('PUBLIC_ORIGIN must be an origin, such as https://llaha.example.');
}
if (origin.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
  throw new Error('PUBLIC_ORIGIN must use HTTPS outside localhost.');
}
if (!password || password === 'CHANGE_TO_A_NEW_STRONG_PASSWORD' || password.length < 12 || password.length > 200) {
  throw new Error('Set ADMIN_PASSWORD to a new password of 12–200 characters.');
}
if (databaseFile === publicDir || databaseFile.startsWith(publicDir + sep)) {
  throw new Error('DATABASE_PATH must be outside dist/.');
}

process.umask(0o077);
mkdirSync(dirname(databaseFile), { recursive: true });
const db = new DatabaseSync(databaseFile);
db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
db.exec(readFileSync(resolve(root, 'schema.sql'), 'utf8'));
transaction(() => {
  const columns = new Set(db.prepare('PRAGMA table_info(products)').all().map(row => row.name));
  if (!columns.has('photo') && !columns.has('photo_type')) {
    db.exec(readFileSync(resolve(root, 'product-photos.sql'), 'utf8'));
  } else {
    if (!columns.has('photo')) db.exec('ALTER TABLE products ADD COLUMN photo BLOB');
    if (!columns.has('photo_type')) db.exec('ALTER TABLE products ADD COLUMN photo_type TEXT');
  }
});

function transaction(callback) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function statement(sql, parameters = []) {
  const args = parameters.map(value => value instanceof ArrayBuffer ? new Uint8Array(value) : value);
  return {
    bind: (...values) => statement(sql, values),
    all: () => ({ results: db.prepare(sql).all(...args) }),
    first: () => db.prepare(sql).get(...args) ?? null,
    run: () => db.prepare(sql).run(...args)
  };
}

const contentTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2'
};

async function staticAsset(input) {
  const request = input instanceof Request ? input : new Request(input);
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url).pathname); }
  catch { return new Response('Bad request', { status: 400 }); }
  if (pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(part => part.startsWith('.'))) {
    return new Response(null, { status: 404 });
  }
  const file = resolve(publicDir, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(publicDir + sep)) return new Response(null, { status: 404 });
  let info;
  try { info = await stat(file); }
  catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return new Response(null, { status: 404 });
    throw error;
  }
  if (!info.isFile()) return new Response(null, { status: 404 });
  return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file)), {
    headers: {
      'Content-Type': contentTypes[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': String(info.size),
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache'
    }
  });
}

const env = {
  ADMIN_PASSWORD: password,
  CATALOG: { prepare: statement, batch: statements => transaction(() => statements.map(item => item.run())) },
  ASSETS: { fetch: staticAsset }
};

async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      request.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

createServer(async (incoming, outgoing) => {
  try {
    if (!incoming.url?.startsWith('/')) {
      outgoing.writeHead(400).end('Bad request');
      return;
    }
    const method = incoming.method;
    let body;
    if (method !== 'GET' && method !== 'HEAD') {
      if (Number(incoming.headers['content-length']) > maxBodyBytes) {
        incoming.resume();
        outgoing.writeHead(413, { Connection: 'close' }).end('Kërkesa është shumë e madhe.');
        return;
      }
      body = await readBody(incoming);
      if (body === null) {
        outgoing.writeHead(413, { Connection: 'close' }).end('Kërkesa është shumë e madhe.');
        return;
      }
    }
    const headers = new Headers(incoming.headersDistinct ?
      Object.entries(incoming.headersDistinct).flatMap(([name, values]) => values.map(value => [name, value])) :
      incoming.headers);
    const request = new Request(origin.origin + incoming.url, { method, headers, body });
    const response = await app.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body && method !== 'HEAD') await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch (error) {
    if (outgoing.destroyed) return;
    console.error(error);
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(500).end('Ndodhi një gabim.');
  }
}).listen(port, host, () => console.log('Llaha is listening on ' + host + ':' + port + ' for ' + origin.origin));
