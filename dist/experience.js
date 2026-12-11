(() => {
  'use strict';
  const menu = document.querySelector('#navigation');
  const toggle = document.querySelector('.menu-toggle');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const closing = new Map();
  const header = document.querySelector('.header');
  function updateHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', updateHeader, {passive: true});
  updateHeader();

  function syncScrollLock() {
    document.body.classList.toggle('modal-open', !!document.querySelector('dialog[open]'));
  }

  function setMenuState(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Mbyll menunë' : 'Hap menunë');
  }

  function open(dialog) {
    const pending = closing.get(dialog);
    if (pending) {
      window.clearTimeout(pending.timer);
      closing.delete(dialog);
    }
    if (!dialog.hasAttribute('open')) dialog.showModal();
    syncScrollLock();
    if (dialog === menu) setMenuState(true);
    if (motionPreference.matches) {
      dialog.classList.add('is-open');
      return;
    }
    // Paint the transparent starting state before the fade.
    dialog.getBoundingClientRect();
    window.requestAnimationFrame(() => {
      if (dialog.hasAttribute('open') && !closing.has(dialog)) dialog.classList.add('is-open');
    });
  }

  function close(dialog, after) {
    if (!dialog.hasAttribute('open')) {
      after?.();
      return;
    }
    if (closing.has(dialog)) return;
    dialog.classList.remove('is-open');
    if (dialog === menu) setMenuState(false);

    const finish = () => {
      closing.delete(dialog);
      if (dialog.hasAttribute('open')) dialog.close();
      syncScrollLock();
      after?.();
    };
    if (motionPreference.matches) finish();
    else closing.set(dialog, {timer: window.setTimeout(finish, 245), finish});
  }

  window.LlahaMotion = {open, close};
  toggle.onclick = () => {
    if (menu.hasAttribute('open') && !closing.has(menu)) close(menu);
    else open(menu);
  };

  menu.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const hash = link.getAttribute('href');
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      close(menu, () => {
        target.scrollIntoView({block:'start'});
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({preventScroll:true});
        window.history.replaceState(null, '', hash);
      });
    });
  });

  const galleryCategories = document.querySelector('.gallery-categories');
  const galleryOpen = document.querySelector('#gallery-open');
  const galleries = [...galleryCategories.querySelectorAll('button')].map(button => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    return {button, panel, photos: [...panel.querySelectorAll('[data-showroom-photo]')]};
  });
  const photoDialog = document.querySelector('#photo-dialog');
  const photoFrame = photoDialog.querySelector('.photo-frame');
  const enlargedPhoto = photoFrame.querySelector('img');
  const photoCaption = photoDialog.querySelector('.photo-caption');
  let activeGallery;
  let selectedPhoto = 0;
  let galleryPage = 0;
  const pageSize = 6;
  const pagination = document.querySelector('#gallery-pagination');

  function renderGalleryPage() {
    const {photos, panel} = activeGallery;
    const start = galleryPage * pageSize;
    photos.forEach((photo, index) => { photo.hidden = index < start || index >= start + pageSize; });
    pagination.innerHTML = `<span role="status">${start + 1}–${Math.min(start + pageSize, photos.length)} nga ${photos.length} foto</span><div>${Array.from({length: Math.ceil(photos.length / pageSize)}, (_, index) => `<button type="button" data-gallery-page="${index}" aria-label="Faqja ${index + 1}" aria-controls="${panel.id}" ${index === galleryPage ? 'aria-current="page"' : ''}>${index + 1}</button>`).join('')}</div>`;
  }
  pagination.addEventListener('click', event => {
    const button = event.target.closest('[data-gallery-page]');
    if (!button) return;
    galleryPage = Number(button.dataset.galleryPage);
    renderGalleryPage();
    pagination.querySelector('[aria-current="page"]').focus({preventScroll: true});
    activeGallery.panel.scrollIntoView({block: 'start'});
  });

  function selectGallery(gallery) {
    activeGallery = gallery;
    galleryPage = 0;
    galleries.forEach(({button, panel}) => {
      const active = panel === gallery.panel;
      panel.hidden = !active;
      button.setAttribute('aria-pressed', String(active));
    });
    galleryOpen.querySelector('span').textContent = `Shfleto fotot (${gallery.photos.length})`;
    renderGalleryPage();
  }

  function galleryFromHash() {
    const id = window.location?.hash.slice(1);
    return galleries.find(({panel}) => panel.id === id || panel.getAttribute('aria-labelledby') === id);
  }

  function showPhoto(index) {
    const {photos} = activeGallery;
    selectedPhoto = (index + photos.length) % photos.length;
    const link = photos[selectedPhoto];
    const thumbnail = link.querySelector('img');
    const width = Number(thumbnail.getAttribute('width'));
    const height = Number(link.dataset.visibleHeight || thumbnail.getAttribute('height'));
    photoFrame.style.setProperty('--photo-ratio', String(width / height));
    enlargedPhoto.src = link.getAttribute('href');
    enlargedPhoto.alt = thumbnail.alt;
    photoCaption.textContent = `${link.querySelector('span').textContent.trim()} · ${selectedPhoto + 1} / ${photos.length}`;
  }

  galleries.forEach(gallery => {
    const count = document.createElement('small');
    count.textContent = gallery.photos.length;
    gallery.button.append(count);
    gallery.button.addEventListener('click', () => selectGallery(gallery));
    gallery.photos.forEach((link, index) => {
      link.addEventListener('click', event => {
        if (event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showPhoto(index);
        open(photoDialog);
      });
    });
  });
  window.LlahaGallery = {
    show(id) {
      const gallery = galleries.find(item => item.panel.id === id);
      if (!gallery) return;
      selectGallery(gallery);
      document.querySelector('#galeria').scrollIntoView({block: 'start'});
    }
  };
  selectGallery(galleryFromHash() || galleries[0]);
  galleryCategories.hidden = false;
  galleryOpen.hidden = false;
  galleryOpen.onclick = () => {
    showPhoto(0);
    open(photoDialog);
  };
  window.addEventListener('hashchange', () => {
    const gallery = galleryFromHash();
    if (!gallery) return;
    selectGallery(gallery);
    galleryCategories.scrollIntoView({block:'start'});
  });
  photoDialog.querySelector('.photo-previous').onclick = () => showPhoto(selectedPhoto - 1);
  photoDialog.querySelector('.photo-next').onclick = () => showPhoto(selectedPhoto + 1);
  photoDialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showPhoto(selectedPhoto + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('close', () => {
    const pending = closing.get(dialog);
    if (pending) {
      window.clearTimeout(pending.timer);
      closing.delete(dialog);
    }
    dialog.classList.remove('is-open');
    if (dialog === menu) setMenuState(false);
    syncScrollLock();
  }));

  motionPreference.addEventListener('change', () => {
    if (!motionPreference.matches) return;
    for (const pending of [...closing.values()]) {
      window.clearTimeout(pending.timer);
      pending.finish();
    }
  });
})();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('section-arrival');
      sectionObserver.unobserve(entry.target);
    }
  }, { threshold: .25 });
  document.querySelectorAll('.collections-heading, .section-heading, .showroom-info').forEach(section => sectionObserver.observe(section));
}

(() => {
  const hero = document.querySelector('[data-hero]');
  if (!hero) return;

  const frames = [...hero.querySelectorAll('.hero-frame')];
  const controls = hero.querySelector('.hero-select');
  const buttons = [...controls.querySelectorAll('button')];
  const caption = hero.querySelector('[data-hero-caption]');
  let active = 0;
  let request = 0;

  controls.hidden = false;
  buttons.forEach((button, index) => {
    button.addEventListener('click', async () => {
      const latest = ++request;
      if (index === active) {
        caption.textContent = button.dataset.caption;
        return;
      }
      const frame = frames[index];
      if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
      try {
        await frame.decode();
      } catch {
        if (latest === request) caption.textContent = 'Pamja nuk u ngarkua.';
        return;
      }
      if (latest !== request) return;
      frames[active].classList.remove('is-current');
      frames[active].setAttribute('aria-hidden', 'true');
      buttons[active].setAttribute('aria-pressed', 'false');
      frame.classList.add('is-current');
      frame.removeAttribute('aria-hidden');
      button.setAttribute('aria-pressed', 'true');
      caption.textContent = button.dataset.caption;
      active = index;
    });
  });
})();
