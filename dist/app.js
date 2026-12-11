const products = [
  {id:'HL-001', name:'Rubinet lavamani', category:'Hidrosanitare', icon:'faucet', summary:'Rubineta për lavamanë banjoje', description:'Në showroom mund të krahasoni rubineta me lartësi, forma dhe finitura të ndryshme.'},
  {id:'HL-002', name:'Lavaman oval', category:'Hidrosanitare', icon:'basin', summary:'Lavamanë për vendosje mbi banak', description:'Shihni nga afër format dhe përmasat e lavamanëve për banjën tuaj.'},
  {id:'HL-003', name:'WC e varur', category:'Hidrosanitare', icon:'toilet', summary:'Pajisje sanitare për montim në mur', description:'Në showroom mund të shihni pajisje sanitare dhe të pyesni për mënyrën e montimit.'},
  {id:'HL-004', name:'Sistem dushi', category:'Hidrosanitare', icon:'shower', summary:'Kolona, koka dushi dhe aksesorë', description:'Krahasoni kolonat e dushit, kokat fikse dhe dushet e dorës në ekspozitë.'},
  {id:'HL-009', name:'Kabina dushi', category:'Hidrosanitare', icon:'shower', summary:'Xham transparent, mat dhe profile të zeza'},
  {id:'HL-010', name:'Aksesorë banje', category:'Hidrosanitare', icon:'shower', summary:'Mbajtëse, varëse, rafte dhe sete banjoje'}
];

const collectionTitles = {'HL-001': 'Rubineta', 'HL-002': 'Lavamanë', 'HL-003': 'Sanitare', 'HL-004': 'Dushe'};

const productPhotos = {
  'HL-001': 'showroom-faucet-01.webp',
  'HL-002': 'showroom-detail-01.webp',
  'HL-003': 'showroom-sanitary-02.webp',
  'HL-004': 'showroom-detail-08.webp',
  'HL-009': 'showroom-cabin-01.webp',
  'HL-010': 'showroom-accessory-02.webp'
};
const productGalleries = {'HL-001':'faucet-photos', 'HL-002':'basin-photos', 'HL-003':'sanitary-photos', 'HL-004':'shower-photos', 'HL-009':'cabin-photos', 'HL-010':'accessory-photos'};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let category = 'Të gjitha';

function normalized(text) {
  return text.toLocaleLowerCase('sq').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function productIcon(product) {
  return `<svg aria-hidden="true"><use href="assets/icons.svg#${product.icon}"></use></svg>`;
}

function render() {
  const query = normalized($('#search').value.trim());
  const matches = products.filter(product =>
    (category === 'Të gjitha' || product.category === category) &&
    normalized(product.name + ' ' + product.category + ' ' + product.summary).includes(query)
  );
  $('#results-count').textContent = `${matches.length} ${matches.length === 1 ? 'lloj produkti' : 'lloje produktesh'}`;
  $('#empty-state').hidden = matches.length > 0;
  $('#product-grid').innerHTML = matches.map(product => `
    <article class="product-card">
      <button type="button" class="product-open" data-detail="${product.id}">
        <span class="product-visual">${productPhotos[product.id]
          ? `<img src="assets/${productPhotos[product.id]}" alt="" loading="lazy" decoding="async">`
          : productIcon(product)}</span>
        <span class="collection-number" aria-hidden="true">${String(products.indexOf(product) + 1).padStart(2, '0')}</span>
        <span class="product-info">
          <span class="product-category">${product.category}</span>
          <strong>${collectionTitles[product.id] || product.name}</strong>
          <span class="product-summary">${product.summary}</span>
          ${productGalleries[product.id] ? `<span class="collection-count">${document.querySelectorAll('#' + productGalleries[product.id] + ' [data-showroom-photo]').length} foto · Shiko koleksionin</span>` : ''}
        </span>
      </button>
    </article>`).join('');
}

function filter(value) {
  category = value;
  $$('[data-filter]').forEach(button => {
    const active = button.dataset.filter === value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $$('.category-card').forEach(button => {
    if (button.dataset.category === value) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  render();
}

function openDialog(dialog) {
  if (window.LlahaMotion) {
    window.LlahaMotion.open(dialog);
    return;
  }
  dialog.showModal();
  dialog.classList.add('is-open');
  document.body.classList.add('modal-open');
}

function closeDialog(dialog) {
  if (window.LlahaMotion) {
    window.LlahaMotion.close(dialog);
    return;
  }
  dialog.close();
  dialog.classList.remove('is-open');
  document.body.classList.remove('modal-open');
}

function detail(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  if (productGalleries[id] && window.LlahaGallery) {
    window.LlahaGallery.show(productGalleries[id]);
    return;
  }
  $('#product-detail').innerHTML = `
    <div class="detail-layout">
      <div class="detail-visual">${productIcon(product)}</div>
      <div class="detail-body">
        <span class="product-category">${product.category}</span>
        <h2>${product.name}</h2>
        <p>${product.description}</p>
      </div>
    </div>`;
  openDialog($('#product-dialog'));
}

document.addEventListener('click', event => {
  const detailButton = event.target.closest('[data-detail]');
  if (detailButton) detail(detailButton.dataset.detail);

  const categoryButton = event.target.closest('[data-category]');
  if (categoryButton) {
    event.preventDefault();
    $('#search').value = '';
    filter(categoryButton.dataset.category);
    $('#katalogu').scrollIntoView({block:'start'});
  }
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) filter(filterButton.dataset.filter);
});

$('#search').addEventListener('input', render);
$('#reset-filters').onclick = () => {
  $('#search').value = '';
  filter('Të gjitha');
};
$('.search-trigger').onclick = () => {
  filter('Të gjitha');
  $('#katalogu').scrollIntoView({block:'start'});
  $('#search').focus({preventScroll:true});
};

$$('dialog').forEach(dialog => {
  $('.dialog-close', dialog).onclick = () => closeDialog(dialog);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(dialog);
  });
});

let catalogItems = [];
const escapeCatalog = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const priceLabel = item => Number.isFinite(item.price)
  ? new Intl.NumberFormat('sq-AL').format(item.price) + ' lekë' + (item.demo ? ' (demo)' : '')
  : 'Çmimi në dyqan';
let catalogLimit = 12;
function catalogRender() {
  const query = normalized($('#search').value.trim());
  const matches = catalogItems.filter(item =>
    (category === 'Të gjitha' || item.family === category) &&
    normalized(`${escapeCatalog(item.name)} ${escapeCatalog(item.family)} ${escapeCatalog(item.description)} ${item.usage ?? ""} ${item.category}`).includes(query)
  );
  $('#results-count').textContent = `${matches.length} ${matches.length === 1 ? 'artikull' : 'artikuj'}`;
  $('#empty-state').hidden = matches.length > 0;
  $('#product-grid').innerHTML = matches.slice(0, catalogLimit).map(item => `
    <article class="product-card">
      <button type="button" class="product-open" data-catalog-item="${escapeCatalog(item.id)}" aria-label="Shiko ${escapeCatalog(item.name)}">
        <span class="product-visual">${item.photo ? `<img src="${escapeCatalog(item.photo)}" alt="" loading="lazy" decoding="async">` : productIcon({icon:"faucet"})}</span>
        <span class="product-info">
          <span class="product-category">${escapeCatalog(item.family)}</span>
          <strong>${escapeCatalog(item.name)}</strong>
          <span class="product-summary">${escapeCatalog(item.description)}</span>
          <span class="item-meta">${escapeCatalog(priceLabel(item))}</span>
        </span>
      </button>
    </article>`).join('');
  $('#catalog-more').hidden = matches.length <= catalogLimit;
}
render = catalogRender;
function showCatalogItem(id) {
  const item = catalogItems.find(entry => entry.id === id);
  if (!item) return;
  $('#product-detail').innerHTML = `
    <div class="catalog-detail">
      ${item.photo ? `<img src="${escapeCatalog(item.photo)}" alt="${escapeCatalog(item.description)}">` : ""}
      <div class="catalog-detail-copy">
        <span class="product-category">${escapeCatalog(item.family)}</span>
        <h2>${escapeCatalog(item.name)}</h2>
        <p>${escapeCatalog(item.description)}</p>
        <dl>${item.usage ? `<div><dt>Funksioni</dt><dd>${escapeCatalog(item.usage)}</dd></div>` : ""}<div><dt>Marka</dt><dd>${escapeCatalog(item.brand || "Konfirmohet sipas modelit")}</dd></div><div><dt>Çmimi</dt><dd>${escapeCatalog(priceLabel(item))}</dd></div></dl>
        <a href="tel:+355696260753">Pyet për këtë artikull</a>
      </div>
    </div>`;
  openDialog($('#product-dialog'));
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-catalog-item]');
  if (button) showCatalogItem(button.dataset.catalogItem);
});
$('#catalog-more').onclick = () => { catalogLimit += 12; catalogRender(); };
fetch('/api/catalog').then(response => response.ok ? response : fetch('catalog.json'))
  .then(response => {
    if (!response.ok) throw new Error('Katalogu nuk u ngarkua');
    return response.json();
  })
  .then(items => {
    catalogItems = items;
    filter(category);
  })
  .catch(() => {
    $('#results-count').textContent = 'Katalogu nuk u ngarkua. Rifresko faqen.';
  });
