import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('self-hosted catalogue, admin, images and persistent database', { timeout: 30000 }, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'llaha-smoke-'));
  const reservation = net.createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  const base = 'http://127.0.0.1:' + port;
  const password = 'test-' + crypto.randomUUID();
  let child;
  let cookie;
  let logs = '';

  async function start() {
    child = spawn(process.execPath, ['server.mjs'], {
      cwd: root,
      env: {
        ...process.env, HOST: '127.0.0.1', PORT: String(port),
        PUBLIC_ORIGIN: base, ADMIN_PASSWORD: password,
        DATABASE_PATH: join(directory, 'catalog.sqlite')
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stderr.on('data', chunk => { logs += chunk; });
    await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', code => reject(new Error('Server exited with ' + code + ': ' + logs)));
      child.stdout.on('data', chunk => {
        if (chunk.toString().includes('Llaha is listening')) resolve();
      });
    });
  }

  async function stop() {
    if (child?.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }

  const get = (path, authenticated = false) => fetch(base + path, {
    redirect: 'manual', headers: authenticated ? { Cookie: cookie } : {}
  });
  const post = (path, body, authenticated = false, origin = base) => fetch(base + path, {
    method: 'POST', body, redirect: 'manual',
    headers: { Origin: origin, ...(authenticated ? { Cookie: cookie } : {}) }
  });
  const image = await readFile(join(root, 'dist/assets/llaha-logo-transparent.png'));
  const fields = { name: 'Produkt prove <>&', family: 'Rubineta', usage: 'Lavaman',
    description: 'Përshkrim prove', price: '2500' };
  function form(price = fields.price) {
    const body = new FormData();
    for (const [name, value] of Object.entries({ ...fields, price })) body.set(name, value);
    body.set('photo', new Blob([image], { type: 'image/png' }), 'logo.png');
    return body;
  }

  async function verifyProduct() {
    const response = await get('/api/catalog');
    assert.equal(response.status, 200);
    const products = await response.json();
    const product = products.find(item => item.name === fields.name);
    assert.ok(product);
    assert.equal(product.price, 2500);
    assert.equal(product.usage, fields.usage);
    const photo = await get(product.photo);
    assert.equal(photo.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), image);
  }

  try {
    await start();
    assert.match(await (await get('/')).text(), /hero-transition/);
    assert.match(await (await get('/login')).text(), /name="username"/);
    assert.equal((await get('/.env')).status, 404);
    assert.equal((await get('/data/catalog.sqlite')).status, 404);
    assert.equal((await get('/admin')).headers.get('location'), '/login');
    assert.equal((await post('/admin/shto', form())).headers.get('location'), '/login');
    const wrongLogin = await post('/login', new URLSearchParams({ username: 'admin', password: 'wrong' }));
    assert.equal(wrongLogin.status, 401);
    const login = await post('/login', new URLSearchParams({ username: 'admin', password }));
    assert.equal(login.headers.get('location'), '/admin');
    assert.match(login.headers.get('set-cookie'), /Secure; HttpOnly; SameSite=Strict/);
    cookie = login.headers.get('set-cookie').split(';')[0];
    assert.match(await (await get('/admin/shto', true)).text(), /name="photo"/);
    assert.equal((await post('/admin/shto', form(), true, 'https://other.example')).status, 403);
    assert.equal((await post('/admin/shto', form('-1'), true)).status, 400);
    assert.equal((await post('/admin/shto', form(), true)).headers.get('location'), '/admin?shtuar=1');
    await verifyProduct();
    await post('/logout', new URLSearchParams(), true);
    assert.equal((await get('/admin', true)).headers.get('location'), '/login');
    await stop();
    await start();
    await verifyProduct();
  } finally {
    await stop();
    await rm(directory, { recursive: true, force: true });
  }
});
