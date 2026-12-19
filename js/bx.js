/**
 * Asperitas — editorial motion layer ("bx"). Shared by Biodiversity, Careers
 * and Home. Load after js/main.js (it reuses window.TextScramble).
 *
 * Everything is driven by markup, and missing pieces are simply skipped:
 *   #bx-intro            count-up curtain; when it lifts, <body> gets
 *                        .bx-ready and a `bx:ready` event fires
 *   #bx-hero             sticky hero that scales/fades as the page covers it
 *   .bx-hero-move        drifts up while the hero is covered
 *   .bx-split            text split into letters that rise in after the intro
 *   .bx-fit              font-size fitted to the viewport width
 *                        (data-fit-vh caps it as a fraction of the height)
 *   #bx-ticker           cycles through BX.ticker strings with a scramble
 *   .bx-r                blur-in reveal on scroll
 *   [data-count]         counts up when seen (data-suffix, data-pad)
 *   .bx-scr              mono label that decodes when seen
 *   .bx-elastic          condensed title fitted to its container, stretched
 *                        vertically the further below centre it sits
 *   [data-doc]           PDF download link; shown as "coming soon" while the
 *                        file is not on the server yet
 */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BX = window.BX = window.BX || {};
  // Accent colour, read once from css/bx.css so canvases follow the CSS.
  const ptRaw = getComputedStyle(document.documentElement).getPropertyValue('--bx-point-rgb').trim() || '244, 185, 66';
  const ptRgb = ptRaw.split(',').map(n => parseInt(n, 10));
  Object.assign(BX, {
    $, $$, clamp01, reduceMotion,
    rgb: ptRgb,
    pt: ptRgb.join(','),
    ticker: BX.ticker || null,
    fmtCoord(lat, lon) {
      return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
    },
    loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = src; s.async = true; s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
    },
    // Run fn once the intro curtain has lifted (immediately if it already has).
    whenReady(fn) {
      if (document.body.classList.contains('bx-ready')) fn();
      else document.addEventListener('bx:ready', fn, { once: true });
    }
  });

  // A page restored from the back/forward cache comes back with the exit
  // curtain still down; lift it again.
  window.addEventListener('pageshow', e => {
    if (e.persisted) document.body.classList.add('page-transition-hidden', 'bx-ready');
  });

  /* ---------- Letters + fit ---------- */
  function splitLetters() {
    let delay = 0.25;
    $$('.bx-split').forEach(el => {
      const text = el.textContent.trim();
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', text);
      el.innerHTML = text.split('').map(c => {
        const html = c === ' ' ? '&nbsp;' : c;
        const out = `<span class="ch" aria-hidden="true"><span style="transition-delay:${delay.toFixed(3)}s">${html}</span></span>`;
        delay += 0.045;
        return out;
      }).join('');
    });
  }
  function fitTitles() {
    $$('.bx-fit').forEach(el => {
      const wrapW = Math.min(window.innerWidth - 48, 1800);
      const capVh = parseFloat(el.dataset.fitVh || '0.5');
      const prev = el.style.display;
      el.style.display = 'inline-block';
      el.style.fontSize = '100px';
      const w = el.offsetWidth;
      el.style.display = prev;
      if (w > 0) el.style.fontSize = Math.min(wrapW / w * 100, window.innerHeight * capVh) + 'px';
    });
  }

  /* ---------- Intro curtain ---------- */
  function runIntro() {
    const body = document.body;
    const intro = $('#bx-intro');
    const finish = () => {
      if (intro) intro.classList.add('done');
      body.classList.add('bx-ready');
      document.dispatchEvent(new CustomEvent('bx:ready'));
      setTimeout(() => intro && intro.remove(), 1500);
    };
    if (!intro || reduceMotion) { finish(); return; }
    const countEl = $('#bx-intro-count');
    const bar = $('#bx-intro-bar');
    const dur = Number(intro.dataset.duration || 1000);
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp01((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      if (countEl) countEl.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (bar) bar.style.width = (e * 100) + '%';
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finish, 120);
    })(t0);
  }

  /* ---------- Sticky hero ---------- */
  function heroScroll() {
    const hero = $('#bx-hero');
    if (!hero) return;
    const p = clamp01(window.scrollY / window.innerHeight);
    hero.style.transform = `scale(${(1 - p * 0.08).toFixed(4)})`;
    hero.style.opacity = Math.max(0, 1 - p * 1.4).toFixed(3);
    hero.style.visibility = p >= 1 ? 'hidden' : 'visible';
    $$('.bx-hero-move', hero).forEach(el => { el.style.transform = `translateY(${(-p * 60).toFixed(1)}px)`; });
  }

  function initTicker() {
    const el = $('#bx-ticker');
    if (!el || !Array.isArray(BX.ticker) || !BX.ticker.length || !window.TextScramble) return;
    const sc = new window.TextScramble(el);
    let i = 0;
    setInterval(() => {
      if (document.hidden || window.scrollY > window.innerHeight) return;
      i = (i + 1) % BX.ticker.length;
      const next = typeof BX.ticker[i] === 'function' ? BX.ticker[i]() : BX.ticker[i];
      sc.setText(next);
      sc.run();
    }, Number(el.dataset.interval || 2600));
  }

  /* ---------- Reveals, counters, label scramble ---------- */
  function initReveals() {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.bx-r').forEach(el => io.observe(el));

    const countIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        countIO.unobserve(en.target);
        countUp(en.target);
      });
    }, { threshold: 0.4 });
    $$('[data-count]').forEach(el => countIO.observe(el));

    if (window.TextScramble) {
      const scrIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return;
          scrIO.unobserve(en.target);
          new window.TextScramble(en.target, { revealFromBlank: true }).run();
        });
      }, { threshold: 0.6 });
      $$('.bx-scr').forEach(el => scrIO.observe(el));
    }
  }

  function countUp(el) {
    const to = Number(el.dataset.count);
    const pad = Number(el.dataset.pad || 0);
    const suffix = el.dataset.suffix || '';
    const fmt = n => {
      const s = n.toLocaleString('en-US');
      return (pad ? s.padStart(pad, '0') : s) + (suffix ? `<sup>${suffix}</sup>` : '');
    };
    if (reduceMotion) { el.innerHTML = fmt(to); return; }
    const dur = 1600, t0 = performance.now();
    (function tick(now) {
      const p = clamp01((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.innerHTML = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Scrub: words light up in reading order with scroll ---------- */
  let scrubs = [];
  function initScrub() {
    if (reduceMotion) return;
    scrubs = $$('.bx-scrub');
    scrubs.forEach(el => {
      // Words inside <em> keep their emphasis (serif, accent) as they light up.
      const words = [];
      el.childNodes.forEach(n => {
        const em = n.nodeType === 1 && n.tagName === 'EM';
        (n.textContent || '').trim().split(/\s+/).filter(Boolean).forEach(w => words.push(`<span class="w${em ? ' em' : ''}">${w}</span>`));
      });
      el.innerHTML = words.join(' ');
      el._w = $$('.w', el);
    });
  }
  function updateScrub(el) {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -200 || r.top > vh + 200) return;
    // Starts as the block's top passes 85% of the viewport, done by the time
    // its bottom reaches 55%.
    const p = clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.3));
    const lit = Math.round(p * el._w.length);
    if (el._lit === lit) return;
    el._lit = lit;
    el._w.forEach((w, i) => w.classList.toggle('on', i < lit));
  }

  /* ---------- Elastic condensed titles ---------- */
  let elastics = [];
  function fitElastic(el) {
    el.style.transform = 'none';
    el.style.fontSize = '100px';
    el.style.width = 'auto';
    el.style.display = 'inline-block';
    const w = el.offsetWidth;
    const ps = getComputedStyle(el.parentElement);
    const cw = el.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    let fs = w > 0 ? (cw / w) * 100 : 100;
    fs = Math.min(fs, window.innerHeight * parseFloat(el.dataset.fitVh || '0.42'));
    el.style.fontSize = fs + 'px';
    el._fs = fs;
    el.style.display = 'block';
    el.style.width = '100%';
    el._baseH = el.offsetHeight;
    el._scale = null;
  }
  function updateElastic(el) {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < -400 || r.top > vh + 400) return;
    const dist = (r.top + r.height / 2) - vh / 2;
    const p = clamp01(dist / (vh * 0.8));
    // Serif titles only breathe a little; a hard stretch reads as machine type.
    const range = Number(el.dataset.stretch || 0.22);
    const scale = reduceMotion ? 1 : 1 + range * Math.pow(p, 1.1);
    if (el._scale != null && Math.abs(el._scale - scale) < 0.001) return;
    el._scale = scale;
    el.style.transform = `scaleY(${scale.toFixed(3)})`;
    const extra = (el._baseH || 0) * (scale - 1) / 2;
    el.style.marginTop = `${extra + 32}px`;
    el.style.marginBottom = `${extra + 40 + (el._fs || 0) * 0.14}px`;
  }
  function fitAllElastic() { elastics.forEach(fitElastic); elastics.forEach(updateElastic); scrubs.forEach(updateScrub); }
  BX.refit = () => { fitTitles(); fitAllElastic(); heroScroll(); };

  /* ---------- Boot ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      heroScroll();
      elastics.forEach(updateElastic);
      scrubs.forEach(updateScrub);
    });
  }

  // Technical-brief PDFs are added to assets/docs/ over time. Until a file is
  // there, its link is shown as "coming soon" instead of leading to a 404.
  function initDocs() {
    if (location.protocol === 'file:') return;
    $$('[data-doc]').forEach(a => {
      const soon = () => {
        a.classList.add('is-soon');
        a.setAttribute('aria-disabled', 'true');
        a.addEventListener('click', e => e.preventDefault());
        const m = $('.bx-doc-meta', a);
        if (m) m.textContent = 'Coming soon';
      };
      fetch(a.getAttribute('href'), { method: 'HEAD', cache: 'no-store' })
        .then(r => { if (!r.ok) soon(); })
        .catch(soon);
    });
  }

  function boot() {
    elastics = $$('.bx-elastic');
    initDocs();
    splitLetters();
    initScrub();
    fitTitles();
    heroScroll();
    initTicker();
    initReveals();
    window.addEventListener('scroll', onScroll, { passive: true });
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(BX.refit, 100); });
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(BX.refit);
    fitAllElastic();
    runIntro();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
