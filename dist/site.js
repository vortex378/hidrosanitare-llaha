/* Hidrosanitare Llaha — storefront behaviour */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const WHATSAPP = '355696260753';
  const ALL = 'Të gjitha';
  const PAGE = 12;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DEPTS = [
    { name: 'Hidrosanitare', image: 'assets/showroom-4.webp', families: ['Lavamanë', 'Rubineta', 'Dushe', 'Kabina dushi', 'WC dhe bide', 'Aksesorë banje'] },
    { name: 'Hidraulike', image: 'assets/llaha-showroom-21.webp', families: ['Pompa uji', 'Depozita', 'Tuba dhe rakorderi'] },
    { name: 'Ngrohje dhe ftohje', image: 'assets/llaha-showroom-03.webp', families: ['Klimatizim', 'Bojlerë'] }
  ];
  const ICONS = {
    'Lavamanë': 'c-basin', 'Rubineta': 'c-faucet', 'Dushe': 'c-shower', 'Kabina dushi': 'c-cabin',
    'WC dhe bide': 'c-toilet', 'Aksesorë banje': 'c-accessory', 'Pompa uji': 'c-pump', 'Depozita': 'c-tank',
    'Tuba dhe rakorderi': 'c-pipe', 'Klimatizim': 'c-ac', 'Bojlerë': 'c-boiler'
  };
  const PICK_TABS = [
    { label: 'Rubineta', families: ['Rubineta'] },
    { label: 'Sanitare', families: ['WC dhe bide', 'Lavamanë'] },
    { label: 'Dushe dhe kabina', families: ['Dushe', 'Kabina dushi'] },
    { label: 'Pompa uji', families: ['Pompa uji', 'Depozita'] },
    { label: 'Klimatizim', families: ['Klimatizim', 'Bojlerë'] }
  ];
  const FINISHES = [
    { key: 'krom', label: 'Krom', sw: 'linear-gradient(135deg,#f7f9fa,#a9b2b9 52%,#eef1f3)', img: 'assets/showroom-faucet-05.webp' },
    { key: 'zi', label: 'E zezë dhe krom', sw: 'linear-gradient(135deg,#4a4e52,#111315 60%,#2c2f32)', img: 'assets/showroom-faucet-07.webp' },
    { key: 'bardhe', label: 'E bardhë dhe krom', sw: 'linear-gradient(135deg,#ffffff,#e3e6e8)', img: 'assets/showroom-faucet-08.webp' },
    { key: 'ar', label: 'Ngjyrë ari', sw: 'linear-gradient(135deg,#f4dca6,#b88a3c 58%,#ead09a)', img: 'assets/showroom-detail-10.webp' }
  ];
  const GALLERY = {
    ekspozita: [
      ['llaha-showroom-01', 'Pamje brenda showroom-it'], ['llaha-showroom-18', 'Lavamanë në ekspozitë'],
      ['llaha-showroom-17', 'Rubineta kromi'], ['showroom-4', 'Brenda showroom-it'], ['showroom-1', 'Kabinë dushi'],
      ['showroom-3', 'Lavamanë dhe pasqyra'], ['showroom-6', 'Kolona dushi'], ['llaha-showroom-23', 'Lavaman i zi'],
      ['llaha-showroom-25', 'Rubineta në ekspozitë'], ['showroom-2', 'Pajisje sanitare'], ['llaha-showroom-20', 'Pajisje sanitare në ekspozitë'],
      ['llaha-showroom-03', 'Kondicionerë muralë'], ['llaha-showroom-06', 'Kondicionerë Hakson'], ['llaha-showroom-19', 'Bojlerë në ekspozitë'],
      ['llaha-showroom-24', 'Hyrja e Llaha']
    ],
    magazina: [
      ['llaha-showroom-30', 'Oborri i magazinës'], ['llaha-showroom-26', 'Materiale në rafte'], ['llaha-showroom-14', 'Depozita dhe materiale'],
      ['llaha-showroom-07', 'Rafte në magazinë'], ['llaha-showroom-29', 'Tuba në bobina'], ['llaha-showroom-02', 'Pompa dhe pajisje hidraulike'],
      ['llaha-showroom-21', 'Pompa uji'], ['llaha-showroom-22', 'Pompa dhe enë presioni'], ['llaha-showroom-28', 'Pamje brenda magazinës'],
      ['llaha-showroom-15', 'Tuba në oborr'], ['llaha-showroom-31', 'Materiale për instalime'], ['llaha-showroom-11', 'Paleta në magazinë'],
      ['llaha-showroom-13', 'Materiale Pestan'], ['llaha-showroom-27', 'Pajisje të paketuara'], ['llaha-showroom-16', 'Automjeti Llaha']
    ]
  };

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = t => String(t || '').toLocaleLowerCase('sq').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const fmt = n => 'Lekë ' + Number(n).toLocaleString('en-US');
  const plural = n => `${n} ${n === 1 ? 'produkt' : 'produkte'}`;
  const deptOf = fam => (DEPTS.find(d => d.families.includes(fam)) || DEPTS[0]).name;
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } }
  };

  let products = [];
  let cart = store.get('llaha-cart', []).filter(l => l && l.id && l.qty > 0);
  const saved = new Set(store.get('llaha-saved', []));
  const filter = { dept: ALL, fam: null, q: '' };
  let shown = PAGE;

  const byId = id => products.find(p => p.id === id);

  /* ---------- Catalogue ---------- */
  async function loadCatalog() {
    let data;
    try {
      const res = await fetch('/api/catalog', { headers: { accept: 'application/json' } });
      if (res.ok && (res.headers.get('content-type') || '').includes('json')) data = await res.json();
    } catch { /* static hosting */ }
    if (!Array.isArray(data)) {
      try { data = await (await fetch('catalog.json')).json(); } catch { data = []; }
    }
    products = data.filter(p => p && p.name).map(p => {
      const price = Number(p.price);
      return {
        id: String(p.id), family: p.family || 'Rubineta', name: String(p.name), description: p.description || '',
        usage: p.usage || '', brand: p.brand || '', photo: p.photo || 'assets/showroom-4.webp',
        price: p.price !== null && p.price !== '' && Number.isFinite(price) && price > 0 ? price : null
      };
    });
  }

  function card(p) {
    const id = esc(p.id);
    return `<article class="card">
      <button class="card-save" type="button" data-save="${id}" aria-pressed="${saved.has(p.id)}" aria-label="Ruaj: ${esc(p.name)}"><svg><use href="#i-heart"/></svg></button>
      <button class="card-media" type="button" data-quick="${id}" aria-label="Pamje e shpejtë: ${esc(p.name)}"><img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy"></button>
      <div class="card-body">
        <span class="card-brand">${esc(p.brand || p.family)}</span>
        <button class="card-name" type="button" data-quick="${id}">${esc(p.name)}</button>
        <div class="card-foot">
          ${p.price ? `<span class="price">${fmt(p.price)}</span>` : `<button class="ask" type="button" data-ask="${id}">Kërko ofertë</button>`}
          <button class="add" type="button" data-add="${id}" aria-label="Shto në shportë: ${esc(p.name)}"><svg><use href="#i-plus"/></svg></button>
        </div>
      </div>
    </article>`;
  }

  function mini(p, extra = '') {
    return `<button class="mini" type="button" data-quick="${esc(p.id)}"><img src="${esc(p.photo)}" alt="" loading="lazy"><span><small>${esc(p.brand || p.family)}</small><b>${esc(p.name)}</b><span>${p.price ? fmt(p.price) : 'Kërko ofertë'}</span></span>${extra}</button>`;
  }

  function matches(p) {
    if (filter.fam && p.family !== filter.fam) return false;
    if (!filter.fam && filter.dept !== ALL && deptOf(p.family) !== filter.dept) return false;
    if (filter.q) {
      const hay = norm([p.name, p.family, p.brand, p.description, p.usage, deptOf(p.family)].join(' '));
      return norm(filter.q).split(/\s+/).every(w => hay.includes(w));
    }
    return true;
  }

  function renderChips() {
    $('[data-dept-chips]').innerHTML = [ALL, ...DEPTS.map(d => d.name)].map(name =>
      `<button type="button" data-chip-dept="${esc(name)}" aria-pressed="${filter.dept === name}">${esc(name)}</button>`).join('');
    const dept = DEPTS.find(d => d.name === filter.dept);
    $('[data-fam-chips]').innerHTML = dept ? dept.families.map(f => {
      const n = products.filter(p => p.family === f).length;
      return `<button type="button" data-chip-fam="${esc(f)}" aria-pressed="${filter.fam === f}">${esc(f)} <span>(${n})</span></button>`;
    }).join('') : '';
  }

  function renderGrid() {
    const list = products.filter(matches);
    $('[data-grid]').innerHTML = list.slice(0, shown).map(card).join('');
    $('[data-grid-empty]').hidden = list.length > 0;
    $('[data-grid-more]').hidden = list.length <= shown;
    const scope = filter.fam || (filter.dept !== ALL ? filter.dept : 'katalogu');
    $('[data-catalog-count]').textContent = filter.q
      ? `${plural(list.length)} për «${filter.q}»`
      : `${plural(list.length)} · ${scope}`;
    renderChips();
  }

  function applyFilter(value, { scroll = true } = {}) {
    filter.q = '';
    const input = $('[data-catalog-search]');
    if (input) input.value = '';
    if (!value || value === ALL) { filter.dept = ALL; filter.fam = null; }
    else if (DEPTS.some(d => d.name === value)) { filter.dept = value; filter.fam = null; }
    else { filter.dept = deptOf(value); filter.fam = value; }
    shown = PAGE;
    renderGrid();
    if (scroll) $('#katalogu').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  function searchCatalog(query) {
    filter.dept = ALL; filter.fam = null; filter.q = query; shown = PAGE;
    const input = $('[data-catalog-search]');
    if (input) input.value = query;
    renderGrid();
    $('#katalogu').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  function renderStatic() {
    const fams = DEPTS.flatMap(d => d.families);
    $('[data-cat-tiles]').innerHTML = fams.map(f =>
      `<a class="cat-tile" href="#katalogu" data-filter="${esc(f)}"><span class="ic"><svg><use href="#${ICONS[f] || 'c-basin'}"/></svg></span>${esc(f)}</a>`).join('');

    const priced = products.filter(p => p.price);
    $('[data-ready-rail]').innerHTML = (priced.length ? priced : products).slice(0, 12).map(card).join('');

    const tabs = PICK_TABS.filter(t => products.some(p => t.families.includes(p.family)));
    $('[data-picks-tabs]').innerHTML = tabs.map((t, i) =>
      `<button type="button" role="tab" aria-selected="${i === 0}" data-pick="${i}">${esc(t.label)}</button>`).join('');
    const showPick = i => {
      const t = tabs[i];
      $$('[data-pick]').forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.pick) === i)));
      $('[data-picks-rail]').innerHTML = products.filter(p => t.families.includes(p.family)).slice(0, 10).map(card).join('');
      $('#picks-rail').scrollLeft = 0;
      updateRail($('#picks-rail'));
    };
    $('[data-picks-tabs]').addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (b) showPick(Number(b.dataset.pick));
    });
    if (tabs.length) showPick(0);

    $('[data-menu-depts]').innerHTML = DEPTS.map((d, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(d.name)}<svg><use href="#i-down"/></svg></summary><div class="sub">
      <a href="#katalogu" data-filter="${esc(d.name)}">Të gjitha: ${esc(d.name)}</a>
      ${d.families.map(f => `<a href="#katalogu" data-filter="${esc(f)}">${esc(f)}</a>`).join('')}</div></details>`).join('');
  }

  /* ---------- Header & mega menu ---------- */
  const header = $('[data-header]');
  const hero = $('[data-hero]');
  const mega = $('[data-mega]');
  const scrim = $('.mega-scrim');
  const megaBtn = $('[data-mega-toggle]');

  function headerState() {
    const over = hero && scrollY < hero.offsetHeight - header.offsetHeight - 8;
    header.classList.toggle('is-over', Boolean(over));
  }

  let megaDept = -1;
  function setMegaDept(i) {
    if (i === megaDept) return;
    megaDept = i;
    const d = DEPTS[i];
    $$('[data-mega-depts] button').forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    $('[data-mega-title]').textContent = d.name;
    $('[data-mega-dept-link]').dataset.filter = d.name;
    $('[data-mega-fams]').innerHTML = d.families.map(f =>
      `<li><a href="#katalogu" data-filter="${esc(f)}">${esc(f)} <small>${products.filter(p => p.family === f).length}</small></a></li>`).join('');
    const picks = products.filter(p => d.families.includes(p.family));
    $('[data-mega-picks]').innerHTML = picks.sort((a, b) => (b.price ? 1 : 0) - (a.price ? 1 : 0)).slice(0, 3).map(p => mini(p)).join('');
    $('[data-mega-img]').src = d.image;
  }

  function renderMega() {
    $('[data-mega-depts]').innerHTML = DEPTS.map((d, i) =>
      `<li><button type="button" data-mega-dept="${i}">${esc(d.name)}<svg><use href="#i-right"/></svg></button></li>`).join('');
    $('[data-mega-depts]').addEventListener('mouseover', e => { const b = e.target.closest('[data-mega-dept]'); if (b) setMegaDept(Number(b.dataset.megaDept)); });
    $('[data-mega-depts]').addEventListener('click', e => { const b = e.target.closest('[data-mega-dept]'); if (b) setMegaDept(Number(b.dataset.megaDept)); });
    setMegaDept(0);
  }

  function openMega(open) {
    if (!mega) return;
    mega.hidden = !open;
    scrim.hidden = !open;
    megaBtn.setAttribute('aria-expanded', String(open));
    header.classList.toggle('mega-open', open);
  }

  /* ---------- Hero ---------- */
  function initHero() {
    if (!hero) return;
    const slides = $$('[data-slide]', hero);
    const copies = $$('[data-copy]', hero);
    const thumbs = $$('[data-goto]', hero);
    const dashes = $$('.hero-dashes i', hero);
    const playBtn = $('[data-hero-play]', hero);
    let index = 0;
    let timer = null;
    let playing = !reduced;

    const go = n => {
      index = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === index));
      copies.forEach((c, i) => { c.classList.toggle('is-active', i === index); c.inert = i !== index; });
      thumbs.forEach((t, i) => t.setAttribute('aria-current', String(i === index)));
      dashes.forEach((d, i) => d.classList.toggle('on', i === index));
      const img = $('img', slides[index]);
      if (img.loading === 'lazy') img.loading = 'eager';
    };
    const schedule = () => { clearInterval(timer); if (playing) timer = setInterval(() => go(index + 1), 7000); };
    const setPlaying = p => {
      playing = p;
      $('use', playBtn).setAttribute('href', p ? '#i-pause' : '#i-play');
      playBtn.setAttribute('aria-label', p ? 'Ndalo' : 'Luaj');
      schedule();
    };

    $('[data-hero-prev]', hero).addEventListener('click', () => { go(index - 1); schedule(); });
    $('[data-hero-next]', hero).addEventListener('click', () => { go(index + 1); schedule(); });
    playBtn.addEventListener('click', () => setPlaying(!playing));
    thumbs.forEach(t => t.addEventListener('click', () => { go(Number(t.dataset.goto)); schedule(); }));
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else schedule(); });

    let startX = null;
    const media = $('.hero-media', hero);
    media.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    media.addEventListener('touchend', e => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); schedule(); }
      startX = null;
    });

    const modeBtns = $$('[data-mode]', hero);
    const setMode = mode => {
      hero.classList.toggle('is-night', mode === 'night');
      hero.classList.toggle('is-day', mode === 'day');
      modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    };
    modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    const h = new Date().getHours();
    setMode(h >= 18 || h < 6 ? 'night' : 'day');

    go(0);
    setPlaying(playing);
  }

  /* ---------- Rails ---------- */
  function updateRail(rail) {
    if (!rail) return;
    const bar = $(`[data-progress="${rail.id}"] i`);
    const max = rail.scrollWidth - rail.clientWidth;
    if (bar) {
      const w = rail.scrollWidth ? Math.min(100, (rail.clientWidth / rail.scrollWidth) * 100) : 100;
      bar.style.width = w + '%';
      bar.style.left = (max > 0 ? (rail.scrollLeft / max) * (100 - w) : 0) + '%';
    }
    const prev = $(`[data-rail-prev="${rail.id}"]`);
    const next = $(`[data-rail-next="${rail.id}"]`);
    if (prev) prev.disabled = rail.scrollLeft <= 2;
    if (next) next.disabled = rail.scrollLeft >= max - 2;
  }

  function initRails() {
    $$('.rail').forEach(rail => {
      rail.addEventListener('scroll', () => requestAnimationFrame(() => updateRail(rail)), { passive: true });
      updateRail(rail);
    });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-rail-prev],[data-rail-next]');
      if (!b) return;
      const rail = document.getElementById(b.dataset.railPrev || b.dataset.railNext);
      rail.scrollBy({ left: (b.dataset.railPrev ? -1 : 1) * rail.clientWidth * 0.85, behavior: reduced ? 'auto' : 'smooth' });
    });
    addEventListener('resize', () => $$('.rail').forEach(updateRail));
  }

  /* ---------- Interactive pieces ---------- */
  function initKit() {
    const kit = $('[data-kit]');
    if (!kit) return;
    const img = $('[data-kit-img]', kit);
    let current = FINISHES[0];
    $('[data-kit-swatches]', kit).innerHTML = FINISHES.map((f, i) =>
      `<button type="button" role="radio" aria-checked="${i === 0}" aria-label="${esc(f.label)}" title="${esc(f.label)}" data-finish="${i}" style="--sw:${f.sw}"></button>`).join('');
    $('[data-kit-swatches]', kit).addEventListener('click', e => {
      const b = e.target.closest('[data-finish]');
      if (!b) return;
      current = FINISHES[Number(b.dataset.finish)];
      $$('[data-finish]', kit).forEach(x => x.setAttribute('aria-checked', String(x === b)));
      $('[data-kit-tag]', kit).textContent = current.label;
      $('[data-kit-finish]', kit).textContent = 'Finitura: ' + current.label;
      img.classList.add('is-fading');
      setTimeout(() => { img.src = current.img; img.onload = () => img.classList.remove('is-fading'); }, 220);
    });
    $('[data-kit-add]', kit).addEventListener('click', () => {
      const items = $$('.kit-list input:checked', kit).map(i => i.value);
      if (!items.length) { toast('Zgjidhni të paktën një pjesë të setit'); return; }
      items.forEach(name => addLine({ id: `kit-${current.key}-${norm(name).replace(/\s+/g, '-')}`, name: `${name} · ${current.label}`, family: 'Set banjoje', photo: current.img, price: null }));
      toast(`Seti (${current.label}) u shtua në shportë`);
    });
  }

  function initCompare() {
    $$('[data-compare]').forEach(c => {
      const input = $('input', c);
      input.addEventListener('input', () => c.style.setProperty('--pos', input.value + '%'));
    });
    const glass = $('[data-glass]');
    if (glass) {
      const img = $('[data-glass-img]', glass);
      $$('[data-glass-src]', glass).forEach(b => b.addEventListener('click', () => {
        $$('[data-glass-src]', glass).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        img.classList.add('is-fading');
        setTimeout(() => { img.src = b.dataset.glassSrc; img.alt = b.dataset.glassAlt; img.onload = () => img.classList.remove('is-fading'); }, 200);
      }));
    }
    $$('[data-project] > button').forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      b.nextElementSibling.hidden = !open;
    }));
  }

  let galleryTab = 'ekspozita';
  let lbIndex = 0;
  function renderGallery(tab = galleryTab) {
    galleryTab = tab;
    $$('[data-gallery-tabs] [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    $('[data-gallery-rail]').innerHTML = GALLERY[tab].map(([file, caption], i) =>
      `<button class="story" type="button" data-lb="${i}"><img src="assets/${file}.webp" alt="${esc(caption)}" loading="lazy"><small>${tab === 'ekspozita' ? 'Ekspozita' : 'Magazina'}</small><b>${esc(caption)}</b></button>`).join('');
    const rail = $('#gallery-rail');
    rail.scrollLeft = 0;
    updateRail(rail);
  }
  function showLightbox(i) {
    const list = GALLERY[galleryTab];
    lbIndex = (i + list.length) % list.length;
    const [file, caption] = list[lbIndex];
    $('[data-lb-img]').src = `assets/${file}.webp`;
    $('[data-lb-img]').alt = caption;
    $('[data-lb-cap]').textContent = `${caption} · ${lbIndex + 1}/${list.length}`;
  }

  /* ---------- Cart & saved ---------- */
  function persist() {
    store.set('llaha-cart', cart);
    store.set('llaha-saved', [...saved]);
    const qty = cart.reduce((s, l) => s + l.qty, 0);
    $$('[data-cart-count]').forEach(b => { b.textContent = qty; });
    $$('[data-saved-count]').forEach(b => { b.textContent = saved.size; b.hidden = saved.size === 0; });
  }

  function addLine(item, qty = 1) {
    const line = cart.find(l => l.id === item.id);
    if (line) line.qty += qty;
    else cart.push({ id: item.id, name: item.name, family: item.family, photo: item.photo, price: item.price || null, qty });
    persist();
    renderCart();
  }

  function renderCart() {
    const body = $('[data-cart-body]');
    const foot = $('[data-cart-foot]');
    if (!cart.length) {
      body.innerHTML = `<div class="empty-state"><svg><use href="#i-bag"/></svg><b>Shporta është bosh</b><span>Shtoni produkte dhe na dërgoni kërkesën.</span><a class="btn btn-outline" href="#katalogu" data-filter="${ALL}">Shfleto katalogun</a></div>`;
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    body.innerHTML = cart.map(l => `<div class="line">
      <img src="${esc(l.photo)}" alt="">
      <div><small>${esc(l.family)}</small><b>${esc(l.name)}</b>
        <div class="qty"><button type="button" data-qty="-1" data-line="${esc(l.id)}" aria-label="Pakëso"><svg><use href="#i-minus"/></svg></button><span>${l.qty}</span><button type="button" data-qty="1" data-line="${esc(l.id)}" aria-label="Shto"><svg><use href="#i-plus"/></svg></button></div>
      </div>
      <div style="text-align:right">${l.price ? `<span class="price">${fmt(l.price * l.qty)}</span>` : '<span class="ask">Ofertë</span>'}<br><button class="icon-btn line-remove" type="button" data-remove="${esc(l.id)}" aria-label="Hiq"><svg><use href="#i-trash"/></svg></button></div>
    </div>`).join('');
    const total = cart.reduce((s, l) => s + (l.price ? l.price * l.qty : 0), 0);
    const unpriced = cart.some(l => !l.price);
    $('[data-cart-total]').textContent = total ? fmt(total) + (unpriced ? ' + ofertë' : '') : 'Sipas ofertës';
  }

  function renderSaved() {
    const list = [...saved].map(byId).filter(Boolean);
    $('[data-saved-body]').innerHTML = list.length ? list.map(p => `<div class="line">
      <img src="${esc(p.photo)}" alt="">
      <div><small>${esc(p.brand || p.family)}</small><b>${esc(p.name)}</b><span class="price">${p.price ? fmt(p.price) : ''}</span></div>
      <div style="display:grid;gap:4px;justify-items:end"><button class="add" type="button" data-add="${esc(p.id)}" aria-label="Shto në shportë"><svg><use href="#i-plus"/></svg></button><button class="icon-btn line-remove" type="button" data-save="${esc(p.id)}" aria-label="Hiq nga të ruajturat"><svg><use href="#i-trash"/></svg></button></div>
    </div>`).join('') : `<div class="empty-state"><svg><use href="#i-heart"/></svg><b>Asnjë produkt i ruajtur</b><span>Shtypni zemrën te produktet që ju pëlqejnë.</span></div>`;
  }

  /* ---------- Dialogs ---------- */
  const openDialog = id => {
    openMega(false);
    const d = document.getElementById(id);
    if (!d || d.open) return;
    if (id === 'cart-drawer') renderCart();
    if (id === 'saved-drawer') renderSaved();
    d.showModal();
  };
  const closeDialogs = () => $$('dialog[open]').forEach(d => d.close());

  function openQuick(id) {
    const p = byId(id);
    if (!p) return;
    const ask = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Përshëndetje Llaha! Dua informacion për: ${p.name} (${p.family}).`)}`;
    $('[data-quick-body]').innerHTML = `<img src="${esc(p.photo)}" alt="${esc(p.name)}">
      <div class="quick-info">
        <span class="card-brand">${esc(p.brand ? p.brand + ' · ' + p.family : p.family)}</span>
        <h2>${esc(p.name)}</h2>
        <p>${esc(p.description)}</p>
        ${p.usage ? `<p class="usage"><b>Përdorimi:</b> ${esc(p.usage)}</p>` : ''}
        ${p.price ? `<span class="price">${fmt(p.price)}</span>` : '<p class="ask-note">Çmimi sipas ofertës</p>'}
        <div class="quick-actions">
          <button class="btn btn-dark" type="button" data-add="${esc(p.id)}"><svg><use href="#i-bag"/></svg>Shto në shportë</button>
          <a class="btn btn-outline" href="${ask}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>Pyet në WhatsApp</a>
          <button class="round-btn" type="button" data-save="${esc(p.id)}" aria-pressed="${saved.has(p.id)}" aria-label="Ruaj"><svg><use href="#i-heart"/></svg></button>
        </div>
      </div>`;
    openDialog('product-dialog');
  }

  let quoteExtra = [];
  function openQuote(extra = []) {
    quoteExtra = extra;
    const lines = [...cart.map(l => `${l.qty} × ${l.name}`), ...extra.filter(p => !cart.some(l => l.id === p.id)).map(p => `1 × ${p.name}`)];
    $('[data-quote-items]').innerHTML = lines.length ? `<b>Produktet</b>${lines.map(l => `<span>${esc(l)}</span>`).join('')}` : '';
    closeDialogs();
    openDialog('quote-dialog');
  }

  function sendQuote(form) {
    const data = new FormData(form);
    const items = [...cart.map(l => `- ${l.qty} × ${l.name} (${l.family})`), ...quoteExtra.filter(p => !cart.some(l => l.id === p.id)).map(p => `- 1 × ${p.name} (${p.family})`)];
    const msg = [
      'Përshëndetje Llaha! Dua një ofertë.', '',
      `Emri: ${data.get('name')}`,
      data.get('phone') ? `Telefoni: ${data.get('phone')}` : '',
      data.get('city') ? `Qyteti: ${data.get('city')}` : '',
      items.length ? '\nProduktet:\n' + items.join('\n') : '',
      data.get('note') ? `\nShënime: ${data.get('note')}` : ''
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  }

  /* ---------- Search ---------- */
  function renderSearch(q) {
    const results = $('[data-search-results]');
    const chips = $('[data-search-chips]');
    const fams = DEPTS.flatMap(d => d.families);
    const nq = norm(q.trim());
    const famHits = nq ? fams.filter(f => norm(f).includes(nq) || norm(deptOf(f)).includes(nq)) : fams.slice(0, 8);
    chips.innerHTML = famHits.map(f => `<button type="button" data-filter="${esc(f)}">${esc(f)}</button>`).join('');
    if (!nq) {
      results.innerHTML = `<div class="search-label">Sugjerime</div>` + products.filter(p => p.price).slice(0, 5).map(p => mini(p)).join('');
      return;
    }
    const hits = products.filter(p => {
      const hay = norm([p.name, p.family, p.brand, p.description, deptOf(p.family)].join(' '));
      return nq.split(/\s+/).every(w => hay.includes(w));
    });
    results.innerHTML = hits.length
      ? `<div class="search-label">${plural(hits.length)}</div>` + hits.slice(0, 8).map(p => mini(p)).join('') +
        (hits.length > 8 ? `<button class="btn btn-outline" style="margin:10px" type="button" data-search-all="${esc(q)}">Shiko të gjitha (${hits.length})</button>` : '')
      : `<p>Nuk gjetëm «${esc(q)}». Provoni “rubinet”, “pompa” ose <button class="ask" type="button" data-open-quote>na kërkoni ofertë</button>.</p>`;
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(text) {
    const t = $('[data-toast]');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ---------- Global events ---------- */
  function initEvents() {
    document.addEventListener('click', e => {
      const t = e.target;
      let el;
      if ((el = t.closest('[data-save]'))) {
        const id = el.dataset.save;
        if (saved.has(id)) saved.delete(id); else saved.add(id);
        $$(`[data-save="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', String(saved.has(id))));
        persist();
        if ($('#saved-drawer').open) renderSaved();
        toast(saved.has(id) ? 'U ruajt te të preferuarat' : 'U hoq nga të ruajturat');
        return;
      }
      if ((el = t.closest('[data-add]'))) {
        const p = byId(el.dataset.add);
        if (!p) return;
        addLine(p);
        el.classList.add('is-done');
        setTimeout(() => el.classList.remove('is-done'), 900);
        toast(`«${p.name}» u shtua në shportë`);
        return;
      }
      if ((el = t.closest('[data-quick]'))) { e.preventDefault(); openQuick(el.dataset.quick); return; }
      if ((el = t.closest('[data-ask]'))) { const p = byId(el.dataset.ask); openQuote(p ? [p] : []); return; }
      if ((el = t.closest('[data-qty]'))) {
        const line = cart.find(l => l.id === el.dataset.line);
        if (line) { line.qty += Number(el.dataset.qty); if (line.qty <= 0) cart = cart.filter(l => l !== line); }
        persist(); renderCart(); return;
      }
      if ((el = t.closest('[data-remove]'))) { cart = cart.filter(l => l.id !== el.dataset.remove); persist(); renderCart(); return; }
      if ((el = t.closest('[data-filter]'))) { e.preventDefault(); closeDialogs(); openMega(false); applyFilter(el.dataset.filter); return; }
      if ((el = t.closest('[data-chip-dept]'))) { applyFilter(el.dataset.chipDept, { scroll: false }); return; }
      if ((el = t.closest('[data-chip-fam]'))) {
        const f = el.dataset.chipFam;
        applyFilter(filter.fam === f ? deptOf(f) : f, { scroll: false });
        return;
      }
      if ((el = t.closest('[data-brand]'))) { searchCatalog(el.dataset.brand); return; }
      if ((el = t.closest('[data-search-all]'))) { closeDialogs(); searchCatalog(el.dataset.searchAll); return; }
      if ((el = t.closest('[data-open-drawer]'))) { closeDialogs(); openDialog(el.dataset.openDrawer); return; }
      if ((el = t.closest('[data-open-search]'))) { openSearch(); return; }
      if ((el = t.closest('[data-open-quote]'))) { openQuote(); return; }
      if ((el = t.closest('[data-close]'))) { el.closest('dialog').close(); return; }
      if ((el = t.closest('[data-mega-toggle]'))) { openMega(mega.hidden); return; }
      if ((el = t.closest('[data-mega-close]'))) { openMega(false); return; }
      if ((el = t.closest('[data-gallery-tab]'))) { e.preventDefault(); renderGallery(el.dataset.galleryTab); $('#galeria').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
      if ((el = t.closest('[data-gallery-tabs] [data-tab]'))) { renderGallery(el.dataset.tab); return; }
      if ((el = t.closest('[data-lb]'))) { showLightbox(Number(el.dataset.lb)); openDialog('lightbox'); return; }
      if ((el = t.closest('[data-lb-prev]'))) { showLightbox(lbIndex - 1); return; }
      if ((el = t.closest('[data-lb-next]'))) { showLightbox(lbIndex + 1); return; }
      if ((el = t.closest('[data-copy-address]'))) { copyAddress(el); return; }
      if (t.closest('.to-top')) { e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
      if (t.tagName === 'DIALOG') t.close();
      if (t.matches('.lightbox figure')) t.closest('dialog').close();
    });

    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); openSearch(); }
      else if (e.key === '/' && !typing && !$('dialog[open]')) { e.preventDefault(); openSearch(); }
      else if (e.key === 'Escape' && !mega.hidden) openMega(false);
      if ($('#lightbox').open) {
        if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
        if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
      }
    });

    const input = $('[data-catalog-search]');
    let deb;
    input.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => { filter.q = input.value.trim(); filter.dept = ALL; filter.fam = null; shown = PAGE; renderGrid(); }, 160);
    });
    $('[data-grid-more]').addEventListener('click', () => { shown += PAGE; renderGrid(); });

    const sInput = $('[data-search-input]');
    sInput.addEventListener('input', () => renderSearch(sInput.value));
    sInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && sInput.value.trim()) { closeDialogs(); searchCatalog(sInput.value.trim()); }
      if (e.key === 'Escape') { e.preventDefault(); $('#search-dialog').close(); }
    });

    $('[data-quote-form]').addEventListener('submit', e => {
      if (e.submitter && e.submitter.value === 'send') sendQuote(e.target);
    });

    addEventListener('scroll', () => requestAnimationFrame(headerState), { passive: true });
    addEventListener('resize', headerState);
  }

  function openSearch() {
    closeDialogs();
    openDialog('search-dialog');
    const input = $('[data-search-input]');
    input.value = '';
    renderSearch('');
    setTimeout(() => input.focus(), 30);
  }

  function copyAddress(btn) {
    const text = 'Hidrosanitare Llaha, Rruga Thoma Kalefi, Elbasan 3001, Shqipëri';
    const done = () => { $('span', btn).textContent = 'U kopjua'; setTimeout(() => { $('span', btn).textContent = 'Kopjo adresën'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => toast(text));
    else toast(text);
  }

  /* ---------- Start ---------- */
  async function start() {
    $$('[data-year]').forEach(y => { y.textContent = new Date().getFullYear(); });
    headerState();
    initHero();
    initEvents();
    initRails();
    initKit();
    initCompare();
    renderGallery('ekspozita');
    persist();
    await loadCatalog();
    renderStatic();
    renderMega();
    renderGrid();
    $$('.rail').forEach(updateRail);
  }

  start();
})();
