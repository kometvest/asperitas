/*
 * AI pages: the header statement that lights up as it scrolls, the learning
 * loop on the index, and the small explainers on the detail pages (kinds of
 * paper, a gene construct, inputs to predictions). Missing pieces are skipped.
 */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seenWatch = (el, fn, threshold = 0.3) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold }).observe(el);

  /* ---------- Header statement: grey words turn white as the page scrolls ---------- */
  const state = $('.ax-state');
  if (state) {
    const tail = $('[data-words]', state);
    if (tail) {
      tail.innerHTML = tail.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
      const words = $$('.w', tail);
      const paint = () => {
        const r = state.getBoundingClientRect(), vh = innerHeight;
        const p = reduce ? 1 : clamp((vh * 0.92 - r.top) / (vh * 0.55));
        const n = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('lit', i < n));
      };
      addEventListener('scroll', paint, { passive: true });
      addEventListener('resize', paint);
      paint();
    }
  }

  /* ---------- The loop: a dot runs through the four areas, then back to the start ---------- */
  const loop = $('.ax-loop-fig');
  if (loop) {
    const row = $('.ax-loop-row', loop), items = $$('li', row);
    const svg = $('.ax-loop-svg', loop);
    let fwd, ret, dot, L1 = 0, L2 = 0, xs = [], seen = false, t0 = 0, raf = 0;
    const NS = 'http://www.w3.org/2000/svg';
    const build = () => {
      const box = loop.getBoundingClientRect();
      if (!box.width || getComputedStyle(svg).display === 'none') return false;
      xs = items.map(li => li.getBoundingClientRect().left - box.left);
      const y = 0, x0 = xs[0], x1 = xs[xs.length - 1] + (box.width - xs[xs.length - 1]) * 0.75, yb = box.height - 8;
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = '';
      fwd = document.createElementNS(NS, 'path'); fwd.setAttribute('d', `M${x0} ${y} H${x1}`);
      ret = document.createElementNS(NS, 'path'); ret.setAttribute('class', 'ret');
      ret.setAttribute('d', `M${x1} ${y} V${yb - 12} Q${x1} ${yb} ${x1 - 12} ${yb} H${x0 + 12} Q${x0} ${yb} ${x0} ${yb - 12} V${y}`);
      dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '4');
      svg.append(fwd, ret, dot);
      L1 = fwd.getTotalLength(); L2 = ret.getTotalLength();
      return true;
    };
    const T1 = 9000, T2 = 3200;
    const frame = now => {
      raf = 0;
      if (!seen || !dot) return;
      if (!t0) t0 = now;
      const t = (now - t0) % (T1 + T2);
      let pt, x;
      if (t < T1) { const k = t / T1; pt = fwd.getPointAtLength(k * L1); x = pt.x; }
      else { const k = (t - T1) / T2; pt = ret.getPointAtLength(k * L2); x = -1; }
      dot.setAttribute('cx', pt.x.toFixed(1)); dot.setAttribute('cy', pt.y.toFixed(1));
      items.forEach((li, i) => li.classList.toggle('on', x >= xs[i] - 2 && (i === items.length - 1 || x < xs[i + 1] - 2)));
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && seen && !reduce) raf = requestAnimationFrame(frame); };
    if (build()) {
      new ResizeObserver(() => build()).observe(loop);
      if (reduce) items[0].classList.add('on');
      seenWatch(loop, v => { seen = v; start(); }, 0.2);
    }
  }

  /* ---------- A picker that cycles until someone picks ---------- */
  function picker(root, btnSel, panelSel, every = 6500, onSet) {
    const btns = $$(btnSel, root), panels = panelSel ? $$(panelSel, root) : [];
    if (!btns.length) return;
    let cur = 0, auto = !reduce, seen = false;
    const set = i => {
      cur = i;
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      panels.forEach((p, k) => p.classList.toggle('on', k === i));
      if (onSet) onSet(i);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { auto = false; set(i); }));
    seenWatch(root, v => { seen = v; });
    setInterval(() => { if (auto && seen && !document.hidden) set((cur + 1) % btns.length); }, every);
    set(0);
  }

  /* kinds of paper */
  $$('.ad-types').forEach(root => picker(root, '.ad-types-list button', '.ad-type'));

  /* gene construct */
  $$('.ad-construct').forEach(root => {
    const h = $('.ad-construct-txt h3', root), p = $('.ad-construct-txt p', root);
    const parts = $$('.part', root);
    parts.forEach(g => { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); g.dispatchEvent(new Event('click')); } }); });
    picker(root, '.part', null, 5200, i => { h.textContent = parts[i].dataset.name; p.textContent = parts[i].dataset.text; });
  });

  /* inputs → predictions: every input feeds each prediction */
  $$('.ad-io').forEach(root => {
    const ins = $$('.ad-io-in li', root), outs = $$('.ad-io-out li', root), mid = $('.ad-io-mid', root);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mid.appendChild(svg);
    let paths = [], cur = 0, seen = false;
    const draw = () => {
      const m = mid.getBoundingClientRect();
      if (!m.width || m.height < 100) { svg.innerHTML = ''; paths = []; return; }
      svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
      const yc = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 - m.top; };
      let html = '';
      outs.forEach((o, j) => ins.forEach(i => {
        const a = yc(i), b = yc(o), w = m.width;
        html += `<path data-o="${j}" d="M0 ${a.toFixed(1)} C${(w * 0.5).toFixed(1)} ${a.toFixed(1)} ${(w * 0.5).toFixed(1)} ${b.toFixed(1)} ${w} ${b.toFixed(1)}"/>`;
      }));
      svg.innerHTML = html;
      paths = $$('path', svg);
      set(cur);
    };
    const set = j => {
      cur = j;
      outs.forEach((o, k) => o.classList.toggle('on', k === j));
      paths.forEach(p => p.classList.toggle('on', +p.dataset.o === j));
    };
    new ResizeObserver(draw).observe(root);
    seenWatch(root, v => { seen = v; });
    outs.forEach((o, k) => o.addEventListener('mouseenter', () => set(k)));
    if (!reduce) setInterval(() => { if (seen && !document.hidden && !root.matches(':hover')) set((cur + 1) % outs.length); }, 2400);
    draw();
  });
})();
