(function () {
  'use strict';
  const config = window.SOSBI_CONFIG || {};
  const M = window.SOSBI_MODEL, V = window.SOSBI_VIEW;
  const previewMode = new URLSearchParams(location.search).get('sosbi-preview') === '1';
  let cleanup, lastData;
  const isLive = M.isLive;
  function safeUrl(value, image) {
    if (!value) return '';
    try {
      const url = new URL(value, document.baseURI);
      if (url.protocol === 'https:' || url.protocol === 'http:' && url.origin === location.origin || !image && ['mailto:', 'tel:'].includes(url.protocol) || url.protocol === 'file:' && location.protocol === 'file:' && !value.includes(':')) return value;
    } catch (_) {}
    return '';
  }
  function fields(root, record) {
    const values = new Map(record.fields.map(f => [f.key, f.value]));
    if (record.id === 'contact') {
      values.set('email', M.EMAIL);
      values.set('phones', [values.get('phone1'), values.get('phone2')].filter(Boolean).join(' | '));
      values.set('emailLink', 'mailto:' + M.EMAIL);
    }
    [root, ...root.querySelectorAll('[data-cms-field], [data-cms-attr]')].forEach(node => {
      if (node.closest('[data-cms-id]') !== root) return;
      if (values.has(node.dataset.cmsField)) {
        const original = node.textContent;
        node.textContent = (original.match(/^\s*/)?.[0] || '') + values.get(node.dataset.cmsField).trim() + (original.match(/\s*$/)?.[0] || '');
      }
      if (!node.dataset.cmsAttr) return;
      const [key, attr] = node.dataset.cmsAttr.split(':');
      if (!values.has(key) || !['src', 'href'].includes(attr)) return;
      const value = safeUrl(values.get(key), attr === 'src');
      if (value) { node.setAttribute(attr, value); node.hidden = false; }
      else if (attr === 'src') node.src = 'images/logo.webp';
      else { node.removeAttribute('href'); node.hidden = true; }
      if (attr === 'src') { const title = record.fields.find(f => f.key === 'name' || f.label === 'Título'); if (title) node.alt = title.value; }
    });
    root.querySelectorAll('.reveal').forEach(node => node.classList.add('active'));
    root.classList.add('active');
  }
  function eventControls(list) {
    const carousel = document.getElementById('upcomingEventsCarousel');
    if (!carousel) return;
    const count = list.querySelectorAll('[data-cms-item="events"]').length;
    const dots = carousel.querySelector('.carousel-indicators'); dots.replaceChildren();
    for (let i = 0; i < count; i++) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.bsTarget = '#upcomingEventsCarousel'; button.dataset.bsSlideTo = String(i); button.setAttribute('aria-label', 'Ver evento ' + (i + 1));
      if (!i) { button.className = 'active'; button.setAttribute('aria-current', 'true'); } dots.appendChild(button);
    }
    carousel.querySelectorAll('.carousel-control-prev, .carousel-control-next, .carousel-indicators').forEach(node => node.classList.toggle('cms-hidden', count < 2));
    if (window.bootstrap) bootstrap.Carousel.getOrCreateInstance(carousel, { ride: false, interval: 5000, touch: true }).pause();
  }
  function render(data) {
    if (!data || data.version !== 2 || !Array.isArray(data.records)) throw new Error('Contenido no válido');
    lastData = data; const byId = new Map(data.records.map(r => [r.id, r]));
    document.querySelectorAll('[data-cms-list]').forEach(list => {
      const section = list.dataset.cmsList;
      if (section === 'events' && window.bootstrap) bootstrap.Carousel.getInstance(document.getElementById('upcomingEventsCarousel'))?.pause();
      [...list.children].filter(node => node.dataset.cmsItem || node.dataset.cmsEmpty).forEach(node => node.remove());
      const markup = V.list(section, data.records), fragment = document.createElement('template');
      fragment.innerHTML = markup || '<p class="cms-empty" data-cms-empty="'+section+'">Próximamente compartiremos novedades.</p>';
      list.appendChild(fragment.content);
      if (section === 'events') eventControls(list);
    });
    const archive = document.getElementById('eventArchive');
    if (archive) {
      const count = M.events(data.records).archive.length;
      archive.hidden = count === 0;
      const counter = document.getElementById('eventArchiveCount'); if (counter) counter.textContent = count;
    }
    document.querySelectorAll('[data-cms-id]').forEach(root => {
      if (root.matches('[data-cms-item]')) return;
      const r = byId.get(root.dataset.cmsId), live = r && isLive(r);
      root.classList.toggle('cms-hidden', !live);
      const container = document.querySelector('[data-cms-container="' + root.dataset.cmsId + '"]');
      if (container) container.classList.toggle('cms-hidden', !live);
      if (live) fields(root, r);
    });
    const email = M.EMAIL;
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      window.SOSBI_CONTACT_EMAIL = email;
      document.querySelectorAll('a[href^="mailto:"]').forEach(a => { if (a.href.includes('sosbi.unam@gmail.com')) a.href = 'mailto:' + email; });
    }
    carousel(); document.dispatchEvent(new CustomEvent('sosbi:content'));
  }
  function carousel() {
    cleanup?.(); const track = document.getElementById('annCarouselTrack'); if (!track) return;
    const view = track.closest('.carousel-overflow'), dots = document.getElementById('carrDots'), prev = document.getElementById('carrPrev'), next = document.getElementById('carrNext');
    const slides = [...track.children], reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0, timer, paused = false;
    let pause = document.getElementById('carrPause');
    if (!pause) { pause = document.createElement('button'); pause.id = 'carrPause'; pause.type = 'button'; pause.className = 'btn btn-sm'; dots?.parentNode.appendChild(pause); }
    view.tabIndex = 0; view.setAttribute('role', 'region'); view.setAttribute('aria-label', 'Anuncios SOSBI');
    const visible = () => innerWidth < 768 ? 1 : innerWidth < 992 ? 2 : 3;
    const pages = () => Math.max(1, slides.length - visible() + 1);
    function go(target) {
      index = Math.max(0, Math.min(target, pages() - 1));
      const gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      track.style.transform = 'translateX(-' + index * ((slides[0]?.getBoundingClientRect().width || 0) + gap) + 'px)';
      dots?.querySelectorAll('button').forEach((node, i) => { node.classList.toggle('active', i === index); node.setAttribute('aria-current', String(i === index)); });
      slides.forEach((slide, i) => { const hidden = i < index || i >= index + visible(); slide.setAttribute('aria-hidden', String(hidden)); slide.inert = hidden; });
    }
    function stop() { clearInterval(timer); }
    function start() { stop(); if (!paused && !reduced && pages() > 1 && !document.hidden && !view.matches(':hover') && !view.contains(document.activeElement)) timer = setInterval(() => go((index + 1) % pages()), 6000); }
    const advance = () => { go((index + 1) % pages()); start(); }, back = () => { go((index - 1 + pages()) % pages()); start(); };
    function layout() {
      dots?.replaceChildren();
      for (let i = 0; i < pages(); i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'carr-dot'; b.setAttribute('aria-label', 'Ver anuncio ' + (i + 1)); b.addEventListener('click', () => { go(i); start(); }); dots?.appendChild(b); }
      [dots, prev, next, pause].forEach(n => n?.classList.toggle('cms-hidden', pages() < 2)); go(index); start();
    }
    const listeners = [];
    function on(node, event, fn, options) { if (!node) return; node.addEventListener(event, fn, options); listeners.push(() => node.removeEventListener(event, fn, options)); }
    on(prev, 'click', back); on(next, 'click', advance);
    pause.textContent = 'Pausar'; pause.setAttribute('aria-pressed', 'false');
    on(pause, 'click', () => { paused = !paused; pause.textContent = paused ? 'Reanudar' : 'Pausar'; pause.setAttribute('aria-pressed', String(paused)); start(); });
    on(view, 'mouseenter', stop); on(view, 'mouseleave', start); on(view, 'focusin', stop); on(view, 'focusout', e => { if (!view.contains(e.relatedTarget)) start(); });
    on(view, 'keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); advance(); } if (e.key === 'ArrowLeft') { e.preventDefault(); back(); } });
    let touch;
    on(view, 'touchstart', e => { touch = [e.touches[0].clientX, e.touches[0].clientY]; stop(); }, { passive: true });
    on(view, 'touchend', e => { if (!touch) return; const dx = touch[0] - e.changedTouches[0].clientX, dy = touch[1] - e.changedTouches[0].clientY; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx > 0 ? advance() : back(); else start(); touch = null; }, { passive: true });
    on(window, 'resize', layout); on(document, 'visibilitychange', () => document.hidden ? stop() : start());
    layout(); cleanup = () => { stop(); listeners.forEach(fn => fn()); };
  }
  async function get(url) {
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), config.timeoutMs || 12000);
    try { const r = await fetch(url, { signal: controller.signal, redirect: 'follow', credentials: 'omit' }); if (!r.ok) throw new Error('Error al cargar contenido'); return await r.json(); } finally { clearTimeout(timeout); }
  }
  async function start() {
    carousel();
    const eventList = document.querySelector('[data-cms-list="events"]');
    if (eventList) eventControls(eventList);
    document.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { if (!img.src.endsWith('/images/logo.webp')) { img.removeAttribute('onerror'); img.src = 'images/logo.webp'; } }, { once: true }));
    let local;
    try { local = await get('data/site-content.json'); } catch (_) {}
    if (previewMode && lastData) return;
    if (!previewMode && config.publicEndpoint) { try { const url = new URL(config.publicEndpoint); url.searchParams.set('api', 'content'); render(await get(url)); return; } catch (error) { console.warn('SOSBI: se muestra el contenido de respaldo.', error.message); } }
    if (local) render(local);
    if (previewMode && window.parent !== window) window.parent.postMessage({type:'sosbi:ready'}, '*');
  }
  window.SOSBI_CONTENT = { render, isLive, safeUrl };
  if (previewMode) window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.type !== 'sosbi:preview') return;
    render(event.data.content);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  setInterval(async () => {
    if (previewMode) return;
    if (config.publicEndpoint) {
      try { const url = new URL(config.publicEndpoint); url.searchParams.set('api', 'content'); render(await get(url)); } catch (_) { if (lastData) render(lastData); }
    } else if (lastData) render(lastData);
  }, 60000);
})();
