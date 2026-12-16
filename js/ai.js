/*
 * AI page. Context radial, layer highlight, DBTL cycle, the FedPSMA
 * held-out-domain selector and the figure viewer. FedPSMA values come from
 * the manuscript; nothing is simulated. Missing pieces are skipped.
 */
(() => {
  'use strict';
  const { $, $$ } = window.BX;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sgn = (v, d = 3) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const num = (v, d = 3) => v.toFixed(d);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const onSeen = (el, fn, threshold = 0.35) => {
    const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold });
    io.observe(el);
  };
  const replay = n => { n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); };

  /* ================= Context radial ================= */
  const CONTEXT = [
    'Species & evolutionary context', 'Genotype–phenotype relationship', 'Cellular & molecular environment',
    'Experimental conditions', 'Gene expression & regulation', 'Protein structure & function',
    'Interactions between components', 'Controls', 'Measurement methods',
    'Statistical evidence', 'Environmental conditions', 'Limitations & uncertainty'
  ];
  function radial() {
    const el = $('#ai-radial');
    const list = $('#ai-radial-list');
    if (list && !list.children.length) list.innerHTML = CONTEXT.map((c, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(c)}</li>`).join('');
    const W = el.clientWidth;
    if (!W) return;
    const H = Math.round(Math.min(620, Math.max(480, W * 0.48)));
    const cx = W / 2, cy = H / 2;
    const rx = Math.min(W * 0.31, 380), ry = H / 2 - 58;
    let g = '';
    CONTEXT.forEach((c, i) => {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 12);
      const cos = Math.cos(a), sin = Math.sin(a);
      const x = cx + cos * rx, y = cy + sin * ry;
      const sx = cx + cos * 92, sy = cy + sin * 60;
      const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
      const tx = x + (anchor === 'middle' ? 0 : cos > 0 ? 16 : -16);
      const ty = anchor === 'middle' ? y + (sin < 0 ? -16 : 42) : y + 5;
      const d = i * 0.07;
      g += `<g class="d">
        <line class="spoke" style="transition-delay:${(0.1 + d).toFixed(2)}s" x1="${sx.toFixed(1)}" x2="${x.toFixed(1)}" y1="${sy.toFixed(1)}" y2="${y.toFixed(1)}"></line>
        <circle class="node" style="transition-delay:${(0.6 + d).toFixed(2)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5"></circle>
        <text class="idx" style="transition-delay:${(0.7 + d).toFixed(2)}s" text-anchor="${anchor}" x="${tx.toFixed(1)}" y="${(ty - 18).toFixed(1)}">${String(i + 1).padStart(2, '0')}</text>
        <text style="transition-delay:${(0.7 + d).toFixed(2)}s" text-anchor="${anchor}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}">${esc(c)}</text>
        <rect fill="transparent" height="48" width="270" x="${(anchor === 'start' ? x - 10 : anchor === 'end' ? x - 260 : x - 135).toFixed(1)}" y="${(anchor === 'middle' ? (sin < 0 ? y - 44 : y - 8) : y - 28).toFixed(1)}"></rect>
      </g>`;
    });
    g += `<ellipse class="core-ring" cx="${cx}" cy="${cy}" rx="92" ry="60"></ellipse>
      <ellipse class="core" cx="${cx}" cy="${cy}" rx="92" ry="60"></ellipse>
      <text class="core-t" text-anchor="middle" x="${cx}" y="${cy - 2}">A scientific claim</text>
      <text class="idx" text-anchor="middle" x="${cx}" y="${cy + 20}">DEPENDS ON</text>`;
    el.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" width="${W}">${g}</svg>`;
  }

  function stagger() {
    $$('#ai-mech span').forEach((s, i) => { s.style.transitionDelay = `${(0.1 + i * 0.05).toFixed(2)}s`; });
  }

  /* ================= Layer highlight ================= */
  function layers() {
    const cards = $$('#ai-layers > div');
    const hl = l => cards.forEach(c => c.classList.toggle('on', c.dataset.l === l));
    cards.forEach(n => {
      n.addEventListener('mouseenter', () => hl(n.dataset.l));
      n.addEventListener('mouseleave', () => hl(null));
    });
  }

  /* ================= DBTL cycle ================= */
  const DBTL = [
    ['Design', 'Literature analysis, knowledge retrieval and hypothesis generation point to what is worth building.'],
    ['Build', 'Design assistance and experimental planning for synthetic biology constructs.'],
    ['Test', 'Experimental results — controls and negative results included — come back as data.'],
    ['Learn', 'Every result updates the biological model for the next cycle.']
  ];
  function dbtl() {
    const el = $('#ai-cycle');
    const S = 440, c = S / 2, r = 168, gap = 0.09;
    const pt = a => [c + Math.cos(a) * r, c + Math.sin(a) * r];
    let g = '';
    DBTL.forEach(([n], i) => {
      const a0 = -Math.PI / 2 + i * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - gap * 2;
      const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
      const am = (a0 + a1) / 2;
      const lx = c + Math.cos(am) * (r + 34), ly = c + Math.sin(am) * (r + 34);
      g += `<path class="arc" d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}"></path>`;
      g += `<text text-anchor="${Math.cos(am) > 0 ? 'start' : 'end'}" x="${lx.toFixed(1)}" y="${(ly + 6).toFixed(1)}">${n}</text>`;
    });
    g += `<text class="mid" id="ai-cyc-mid" text-anchor="middle" x="${c}" y="${c + 46}">D</text>`;
    el.innerHTML = `<svg aria-label="Design, build, test, learn cycle" role="img" viewBox="-70 -10 ${S + 140} ${S + 20}">${g}</svg>`;
    const arcs = $$('.arc', el);
    const name = $('#ai-dbtl-name'), text = $('#ai-dbtl-text'), idx = $('#ai-dbtl-idx'), mid = $('#ai-cyc-mid');
    let cur = -1, timer = 0, visible = false, manual = false;
    const set = i => {
      if (i === cur) return;
      cur = i;
      arcs.forEach((a, j) => a.classList.toggle('on', j === i));
      name.textContent = DBTL[i][0];
      text.textContent = DBTL[i][1];
      idx.textContent = `0${i + 1} / 04`;
      mid.textContent = DBTL[i][0][0];
      replay(name); replay(text);
    };
    const loop = () => {
      clearTimeout(timer);
      if (!visible || manual || reduce) return;
      timer = setTimeout(() => { set((cur + 1) % 4); loop(); }, 3000);
    };
    arcs.forEach((a, i) => a.addEventListener('click', () => { manual = true; clearTimeout(timer); set(i); }));
    set(0);
    onSeen(el, v => { visible = v; loop(); });
  }

  /* ================= FedPSMA: held-out domain selector ================= */
  const GAIN = [
    { name: 'C1', sub: 'GE D690 · ¹⁸F', g: 0.057, lo: 0.019, base: 0.438, fed: 0.493 },
    { name: 'C2', sub: 'GE D690 · ⁶⁸Ga', g: 0.009, lo: -0.023, base: 0.329, fed: 0.337 },
    { name: 'C3', sub: 'TruePoint · ⁶⁸Ga', g: 0.050, lo: 0.021, base: 0.426, fed: 0.475 },
    { name: 'C4', sub: 'mCT Flow · ¹⁸F', g: 0.054, lo: 0.034, base: 0.539, fed: 0.591 }
  ];
  function initLodo() {
    const src = $('#ai-flow-src');
    const out = $('#ai-flow-out');
    const gainEl = $('#ai-lodo-gain');
    const btns = $$('.ai-lodo-pick button');
    let shown = 0.057, raf = 0;
    const tile = d => `<div class="ai-tile">${d.name}<small>${d.sub}</small></div>`;
    const set = k => {
      const r = GAIN[k];
      btns.forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', i === k); });
      src.innerHTML = GAIN.filter((_, i) => i !== k).map(tile).join('');
      out.innerHTML = `${r.name}<small>${r.sub}</small>`;
      $('#ai-lodo-base').textContent = num(r.base);
      $('#ai-lodo-fed').textContent = num(r.fed);
      gainEl.classList.toggle('null', r.lo <= 0);
      cancelAnimationFrame(raf);
      const from = shown, to = r.g, t0 = performance.now();
      (function tick(now) {
        const p = Math.min(1, (now - t0) / 600);
        shown = from + (to - from) * (1 - Math.pow(1 - p, 3));
        gainEl.textContent = sgn(shown);
        if (p < 1) raf = requestAnimationFrame(tick);
      })(t0);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => set(i)));
    set(0);
  }

  /* ================= Figures + viewer ================= */
  function initFigures() {
    const figs = $$('.ai-fig');
    const lb = $('#ai-lb'), img = $('#ai-lb-img'), cap = $('#ai-lb-cap');
    let cur = 0, last = null;
    const show = i => {
      cur = (i + figs.length) % figs.length;
      const f = figs[cur];
      img.classList.remove('show');
      setTimeout(() => {
        img.onload = () => img.classList.add('show');
        img.src = $('img', f).getAttribute('src');
        img.alt = f.dataset.title;
        cap.innerHTML = `<b>${esc(f.dataset.title)}</b>${esc(f.dataset.cap)}`;
        if (img.complete) img.classList.add('show');
      }, lb.classList.contains('open') ? 220 : 0);
    };
    const open = i => {
      last = document.activeElement;
      show(i);
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      $('#ai-lb-close').focus({ preventScroll: true });
    };
    const close = () => {
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (last) last.focus({ preventScroll: true });
    };
    figs.forEach((b, i) => b.addEventListener('click', () => open(i)));
    $('#ai-lb-close').addEventListener('click', close);
    $('#ai-lb-prev').addEventListener('click', () => show(cur - 1));
    $('#ai-lb-next').addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('ai-lb-stage')) close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
    });
  }

  function boot() {
    const run = (sel, fn) => { if ($(sel)) fn(); };
    run('#ai-radial', radial);
    stagger();
    layers();
    run('#ai-cycle', dbtl);
    run('#ai-lodo', initLodo);
    run('#ai-lb', initFigures);
    let rz, lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        run('#ai-radial', radial);
      }, 150);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
