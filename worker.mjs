const sections = ['Lavamanë', 'Rubineta', 'Dushe', 'Kabina dushi', 'Aksesorë banje', 'WC dhe bide', 'Pompa uji', 'Depozita', 'Tuba dhe rakorderi', 'Klimatizim', 'Bojlerë'];
const cookieName = '__Host-llaha_admin';
const sessionSeconds = 28800;
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const privateHeaders = { 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' };
const redirect = (location, headers = {}) => new Response(null, {
  status: 303, headers: { ...privateHeaders, ...headers, Location: location }
});
const cookie = (value, age) => cookieName + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age;
const digest = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
const tokenKey = async token => Array.from(await digest(token), byte => byte.toString(16).padStart(2, '0')).join('');

function page(title, body, status = 200) {
  return new Response(`<!doctype html><html lang="sq"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Llaha</title><link rel="icon" href="/assets/llaha-icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/admin.css"><main><a class="home" href="/">Hidrosanitare Llaha</a><h1>${title}</h1>${body}</main></html>`, {
    status, headers: { ...privateHeaders, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" }
  });
}

function login(message = '', status = 200) {
  return page('Hyrja e administratorit', `${message ? '<p role="alert">' + message + '</p>' : ''}
    <form method="post" action="/login"><label>Emri i përdoruesit<input name="username" autocomplete="username" maxlength="80" required></label><label>Fjalëkalimi<input type="password" name="password" autocomplete="current-password" required maxlength="200"></label><button>Hyr</button></form>`, status);
}

function panel(added) {
  return page('Paneli i administratorit', `${added ? '<p role="status">Produkti u shtua në katalog.</p>' : ''}
    <p><a class="button" href="/admin/shto">Shto produkt</a></p>
    <p><a href="/#katalogu">Shiko katalogun</a></p>
    <form method="post" action="/logout"><button class="secondary">Dil</button></form>`);
}

function productForm(message = '', values = {}) {
  const field = name => escape(values[name] ?? '');
  return page('Shto produkt', `${message ? '<p role="alert">' + message + '</p>' : ''}
    <form id="product-form" method="post" action="/admin/shto" enctype="multipart/form-data">
      <label>Emri<input name="name" value="${field('name')}" maxlength="120" required></label>
      <label>Kategoria<input value="Hidrosanitare" readonly></label>
      <label>Seksioni<select name="family" required><option value="">Zgjidh seksionin</option>${sections.map(section => `<option${values.family === section ? ' selected' : ''}>${section}</option>`).join('')}</select></label>
      <label>Funksioni<input name="usage" value="${field('usage')}" maxlength="180" required></label>
      <label>Përshkrimi<textarea name="description" maxlength="2000" rows="5" required>${field('description')}</textarea></label>
      <label>Çmimi në lekë<input type="number" name="price" value="${field('price')}" min="0" max="100000000" step="1" required></label>
      <label>Foto e produktit<input type="file" name="photo" accept="image/*"></label><p id="photo-status" role="status"></p><button>Ruaj produktin</button><a href="/admin">Kthehu te paneli</a>
    </form><script src="/admin-photo.js" defer></script>`, message ? 400 : 200);
}

async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (path === '/api/catalog' && request.method === 'GET') {
    const { results } = await env.CATALOG.prepare('SELECT id, family, name, usage, description, price, photo_type FROM products ORDER BY id DESC').all();
    const demo = await env.ASSETS.fetch(new URL('/catalog.json', url)).then(response => response.json());
    return Response.json([...results.map(({ photo_type, id, ...item }) => ({ ...item, id: 'live-' + id, ...(photo_type ? { photo: '/product-photo/' + id } : {}) })), ...demo], { headers: { 'Cache-Control': 'no-store' } });
  }
  const photoRoute = path.match(/^\/product-photo\/(\d{1,15})$/);
  if (photoRoute && request.method === 'GET') {
    const row = await env.CATALOG.prepare('SELECT photo, photo_type FROM products WHERE id = ?').bind(Number(photoRoute[1])).first();
    if (!row?.photo_type) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(row.photo), {
      headers: { 'Content-Type': row.photo_type, 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' }
    });
  }
  if (!['/login', '/admin', '/admin/shto', '/logout'].includes(path)) return env.ASSETS.fetch(request);
  if (!['GET', 'POST'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
  if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });

  if (path === '/login') {
    if (request.method === 'GET') return login();
    if (!env.ADMIN_PASSWORD) return login('Hyrja nuk është aktivizuar ende.', 503);
    const data = await request.formData();
    const supplied = data.get('password');
    if (typeof supplied !== 'string' || supplied.length > 200) return login('Fjalëkalimi nuk është i saktë.', 401);
    const [expected, candidate] = await Promise.all([digest(env.ADMIN_PASSWORD), digest(supplied)]);
    let mismatch = 0;
    for (let index = 0; index < expected.length; index++) mismatch |= expected[index] ^ candidate[index];
    if (mismatch || data.get('username') !== 'admin') return login('Emri ose fjalëkalimi nuk është i saktë.', 401);
    const token = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    await env.CATALOG.batch([
      env.CATALOG.prepare('DELETE FROM admin_sessions WHERE expires <= ?').bind(now),
      env.CATALOG.prepare('INSERT INTO admin_sessions (token, expires) VALUES (?, ?)').bind(await tokenKey(token), now + sessionSeconds)
    ]);
    return redirect('/admin', { 'Set-Cookie': cookie(token, sessionSeconds) });
  }

  const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-llaha_admin=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const key = token && await tokenKey(token);
  const session = key && await env.CATALOG.prepare('SELECT expires FROM admin_sessions WHERE token = ? AND expires > ?').bind(key, Math.floor(Date.now() / 1000)).first();
  if (!session) return redirect('/login');
  if (request.method === 'GET' && path === '/admin') return panel(url.searchParams.has('shtuar'));
  if (path === '/logout' && request.method === 'POST') {
    await env.CATALOG.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(key).run();
    return redirect('/login', { 'Set-Cookie': cookie('', 0) });
  }
  if (path !== '/admin/shto') return new Response('Method not allowed', { status: 405 });
  if (request.method === 'GET') return productForm();
  const length = Number(request.headers.get('Content-Length'));
  if (length > 1600000) return productForm('Fotoja është shumë e madhe. Zgjidh një foto deri në 1,5 MB.');
  const data = await request.formData();
  const fields = Object.fromEntries(['family', 'name', 'usage', 'description', 'price'].map(name => [name, String(data.get(name) ?? '').trim()]));
  const { family, name, usage, description, price } = fields;
  if (!sections.includes(family) || !name || name.length > 120 || !usage || usage.length > 180 ||
      !description || description.length > 2000 || !/^\d{1,9}$/.test(price) || Number(price) > 100000000) {
    return productForm('Kontrollo fushat dhe çmimin.', fields);
  }
  const file = data.get('photo');
  let photo = null;
  let photoType = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > 1500000) return productForm('Fotoja duhet të jetë deri në 1,5 MB.', fields);
    photo = await file.arrayBuffer();
    const bytes = new Uint8Array(photo);
    const text = new TextDecoder().decode(bytes.subarray(0, 12));
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) photoType = 'image/jpeg';
    else if (bytes[0] === 137 && text.slice(1, 4) === 'PNG') photoType = 'image/png';
    else if (text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP') photoType = 'image/webp';
    else return productForm('Zgjidh një foto JPG, PNG ose WebP.', fields);
  }
  await env.CATALOG.prepare('INSERT INTO products (family, name, usage, description, price, photo, photo_type) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(family, name, usage, description, Number(price), photo, photoType).run();
  return redirect('/admin?shtuar=1');
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return page('Ndodhi një gabim', '<p>Provo përsëri.</p>', 500);
    }
  }
};
