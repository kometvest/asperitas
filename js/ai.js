/*
 * AI page — research & development, and FedPSMA.
 * Context radial, category tabs, reasoning workflow, layer highlight, DBTL
 * cycle, the leave-one-domain-out selector, the gain chart and the figure
 * viewer. FedPSMA values come from the manuscript; nothing is simulated.
 */
(() => {
  'use strict';
  const { $, $$ } = window.BX;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const FED = css.getPropertyValue('--ai-fed').trim() || '#cc9124';
  const SURFACE = '#050505';

  const sgn = (v, d = 3) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const num = (v, d = 3) => v.toFixed(d);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const onSeen = (el, fn, threshold = 0.35) => {
    const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold });
    io.observe(el);
  };
  const replay = n => { n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); };

  /* ================= 01 Context radial ================= */
  const CONTEXT = [
    'Species & evolutionary context', 'Genotype–phenotype relationship', 'Cellular & molecular environment',
    'Experimental conditions', 'Gene expression & regulation', 'Protein structure & function',
    'Interactions between components', 'Controls', 'Measurement methods',
    'Statistical evidence', 'Environmental conditions', 'Limitations & uncertainty'
  ];
  function radial() {
    const el = $('#ai-radial');
    const list = $('#ai-radial-list');
    if (!list.children.length) list.innerHTML = CONTEXT.map((c, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(c)}</li>`).join('');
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

  /* ================= 01 Category tabs ================= */
  function tabs() {
    const btns = $$('#ai-cats .ai-cats-nav button');
    const panes = $$('#ai-cats .ai-cat');
    btns.forEach((b, i) => b.addEventListener('click', () => {
      btns.forEach((x, j) => { x.classList.toggle('on', i === j); x.setAttribute('aria-selected', i === j); });
      panes.forEach((p, j) => p.classList.toggle('on', i === j));
    }));
  }

  function stagger() {
    $$('#ai-mech span').forEach((s, i) => { s.style.transitionDelay = `${(0.1 + i * 0.05).toFixed(2)}s`; });
  }

  /* ================= 04 Reasoning workflow ================= */
  const WF = [
    ['Frame', 'Define the problem, its objective, and what will count as an answer.'],
    ['Represent', 'Choose a representation — and change it when another makes the structure visible.'],
    ['Generate', 'Generate candidate hypotheses and solution paths.'],
    ['Test', 'Test each candidate against the evidence and the constraints.'],
    ['Attack', 'Look for counterexamples and contradicting evidence.'],
    ['Verify', 'Check the result through an independent verification step.'],
    ['Calibrate', 'Match the stated confidence to the strength of the evidence.'],
    ['Answer', 'Compose the answer with its evidence and its limits.'],
    ['Stop', 'Stop when the problem’s contract is met — or say that it cannot be.']
  ];
  function workflow() {
    const box = $('#ai-wf');
    const nav = $('.ai-wf-steps', box);
    const big = $('#ai-wf-big'), text = $('#ai-wf-text');
    nav.innerHTML = WF.map(([n]) => `<button aria-selected="false" role="tab" type="button">${n.toUpperCase()}</button>`).join('');
    const btns = $$('button', nav);
    let cur = -1, timer = 0, visible = false, manual = false;
    const set = i => {
      if (i === cur) return;
      cur = i;
      btns.forEach((b, j) => {
        b.classList.toggle('on', j === i);
        b.classList.toggle('done', j < i);
        b.setAttribute('aria-selected', j === i);
      });
      big.textContent = WF[i][0];
      text.textContent = WF[i][1];
      replay(big); replay(text);
    };
    const loop = () => {
      clearTimeout(timer);
      if (!visible || manual || reduce) return;
      timer = setTimeout(() => { set((cur + 1) % WF.length); loop(); }, 2600);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { manual = true; clearTimeout(timer); set(i); }));
    set(0);
    onSeen(box, v => { visible = v; loop(); });
  }

  /* ================= 05 Layer highlight ================= */
  function layers() {
    const steps = $('#ai-steps');
    const lis = $$('li', steps);
    const cards = $$('#ai-layers > div');
    const hl = l => {
      steps.classList.toggle('hl', !!l);
      lis.forEach(li => li.classList.toggle('on', li.dataset.l === l));
      cards.forEach(c => c.classList.toggle('on', c.dataset.l === l));
    };
    [...cards, ...lis].forEach(n => {
      n.addEventListener('mouseenter', () => hl(n.dataset.l));
      n.addEventListener('mouseleave', () => hl(null));
    });
  }

  /* ================= 07 DBTL cycle ================= */
  const DBTL = [
    ['Design', 'AI-assisted literature analysis, biological knowledge retrieval and hypothesis generation.'],
    ['Build', 'Synthetic biology design assistance and experimental planning.'],
    ['Test', 'Assay-linked observations — with controls and negative results kept as data.'],
    ['Learn', 'Results update the biological knowledge representation for the next cycle.']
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

  /* ================= FedPSMA ================= */
  const GAIN = [
    { name: 'C1', sub: 'GE D690 · ¹⁸F', g: 0.057, lo: 0.019, hi: 0.100, base: 0.438, fed: 0.493 },
    { name: 'C2', sub: 'GE D690 · ⁶⁸Ga', g: 0.009, lo: -0.023, hi: 0.038, base: 0.329, fed: 0.337 },
    { name: 'C3', sub: 'TruePoint · ⁶⁸Ga', g: 0.050, lo: 0.021, hi: 0.082, base: 0.426, fed: 0.475 },
    { name: 'C4', sub: 'mCT Flow · ¹⁸F', g: 0.054, lo: 0.034, hi: 0.074, base: 0.539, fed: 0.591 },
    { name: 'Pooled', sub: 'all held-out domains', g: 0.043, lo: 0.027, hi: 0.059, pooled: true }
  ];

  /* Tooltip + row highlight */
  const tip = $('#ai-tip');
  let tipChart = null;
  document.addEventListener('mousemove', e => {
    const hit = e.target.closest && e.target.closest('.hit');
    if (!hit) {
      tip.classList.remove('on');
      if (tipChart) { tipChart.classList.remove('hl'); $$('.row.on', tipChart).forEach(r => r.classList.remove('on')); tipChart = null; }
      return;
    }
    const chart = hit.closest('.ai-chart');
    const row = hit.closest('.row');
    if (tipChart !== chart || !row.classList.contains('on')) {
      if (tipChart) $$('.row.on', tipChart).forEach(r => r.classList.remove('on'));
      tipChart = chart;
      chart.classList.add('hl');
      row.classList.add('on');
      tip.innerHTML = hit.dataset.tip;
    }
    tip.classList.add('on');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = e.clientX + 18, y = e.clientY + 18;
    if (x + tw > window.innerWidth - 10) x = e.clientX - tw - 18;
    if (y + th > window.innerHeight - 10) y = e.clientY - th - 18;
    tip.style.transform = `translate(${x}px, ${y}px)`;
  });
  window.addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });
  const tipHtml = (title, rows) => `<b>${title}</b>` + rows.map(([k, v]) => `<span>${k}<em>${v}</em></span>`).join('');
  const delay = i => `style="transition-delay:${(0.15 + i * 0.12).toFixed(2)}s"`;

  function axis(sx, ticks, y0, y1, fmt) {
    // Thin the labels on narrow plots so they never collide.
    const gap = Math.abs(sx(ticks[1]) - sx(ticks[0]));
    const every = gap < 52 ? Math.ceil(52 / gap) : 1;
    return ticks.filter((_, i) => i % every === 0).map(t => {
      const x = sx(t).toFixed(1);
      return `<line class="grid" x1="${x}" x2="${x}" y1="${y0}" y2="${y1}"></line>` +
        `<text text-anchor="middle" x="${x}" y="${y1 + 20}">${fmt(t)}</text>`;
    }).join('');
  }

  /* Forest plot: point estimate + 95% CI per held-out domain, zero reference. */
  function forest(el) {
    const o = { min: -0.03, max: 0.11, ticks: [-0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.10] };
    const W = el.clientWidth;
    const narrow = W < 620;
    const labW = narrow ? 104 : 190;
    const valW = narrow ? 0 : 170;
    const rowH = narrow ? 70 : 64;
    const top = 6;
    const plotB = top + GAIN.length * rowH;
    const H = plotB + 34;
    const x0 = labW + 8, x1 = W - valW - 14;
    const sx = v => x0 + (v - o.min) / (o.max - o.min) * (x1 - x0);
    let g = axis(sx, o.ticks, top, plotB, t => sgn(t, 2).replace(/^\+0\.00$/, '0'));
    g += `<line class="zero" x1="${sx(0)}" x2="${sx(0)}" y1="${top}" y2="${plotB}"></line>`;
    GAIN.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const col = r.pooled ? '#ffffff' : FED;
      const cx = sx(r.g);
      const mark = r.pooled
        ? `<path class="an an-d" ${delay(i + 1)} d="M${cx} ${y - 10} L${cx + 10} ${y} L${cx} ${y + 10} L${cx - 10} ${y} Z" fill="${col}" stroke="${SURFACE}" stroke-width="2"></path>`
        : `<circle class="an an-d" ${delay(i + 1)} cx="${cx}" cy="${y}" fill="${col}" r="6.5" stroke="${SURFACE}" stroke-width="2"></circle>`;
      const vals = narrow
        ? `<text class="val" text-anchor="middle" x="${cx}" y="${y - 15}">${sgn(r.g)}</text>`
        : `<text class="val" x="${W - valW + 14}" y="${y - 2}">${sgn(r.g)}</text><text class="sub" x="${W - valW + 14}" y="${y + 15}">${sgn(r.lo)} to ${sgn(r.hi)}</text>`;
      const tipRows = [['Gain', sgn(r.g)], ['95% CI', `${sgn(r.lo)} to ${sgn(r.hi)}`]];
      if (r.base != null) tipRows.push(['Single-domain', num(r.base)], ['FedAvg', num(r.fed)]);
      g += `<g class="row">
        <text class="lbl" x="0" y="${y - 2}">${r.name}</text><text class="sub" x="0" y="${y + 15}">${r.sub}</text>
        <line class="an an-x" ${delay(i)} stroke="${col}" stroke-linecap="round" stroke-width="${r.pooled ? 3 : 2}" x1="${sx(r.lo)}" x2="${sx(r.hi)}" y1="${y}" y2="${y}"></line>
        ${mark}${vals}
        <rect class="hit" data-tip="${esc(tipHtml(r.name + (r.pooled ? '' : ' held out'), tipRows))}" height="${rowH}" width="${W}" x="0" y="${y - rowH / 2}"></rect>
      </g>`;
    });
    el.innerHTML = `<svg aria-label="Generalization gain in Dice by held-out domain, with 95% confidence intervals" height="${H}" role="img" viewBox="0 0 ${W} ${H}" width="${W}">${g}</svg>`;
  }
  const GAIN_TABLE = '<details class="ai-table"><summary>Data</summary><table><thead><tr><th>Held-out domain</th><th>Single-domain</th><th>FedAvg</th><th>Gain</th><th>95% CI</th></tr></thead><tbody>' +
    GAIN.map(r => `<tr><td>${r.name}</td><td>${r.base != null ? num(r.base) : '—'}</td><td>${r.fed != null ? num(r.fed) : '—'}</td><td>${sgn(r.g)}</td><td>${sgn(r.lo)} to ${sgn(r.hi)}</td></tr>`).join('') +
    '</tbody></table></details>';
  function renderChart() {
    const el = $('#ch-gain');
    if (!el._plot) {
      el._plot = document.createElement('div');
      el.appendChild(el._plot);
      el.insertAdjacentHTML('beforeend', GAIN_TABLE);
    }
    forest(el._plot);
  }

  /* Leave-one-domain-out selector */
  function initLodo() {
    const src = $('#ai-flow-src');
    const out = $('#ai-flow-out');
    const gainEl = $('#ai-lodo-gain');
    let shown = 0.057, raf = 0;
    const tile = d => `<div class="ai-tile">${d.name}<small>${d.sub}</small></div>`;
    const set = k => {
      const r = GAIN[k];
      $$('.ai-lodo-pick button').forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', i === k); });
      src.innerHTML = GAIN.slice(0, 4).filter((_, i) => i !== k).map(tile).join('');
      out.innerHTML = `${r.name}<small>${r.sub}</small>`;
      $('#ai-lodo-base').textContent = num(r.base);
      $('#ai-lodo-fed').textContent = num(r.fed);
      $('#ai-lodo-ci').textContent = `${sgn(r.lo)} to ${sgn(r.hi)}`;
      const crosses = r.lo <= 0;
      gainEl.classList.toggle('null', crosses);
      $('#ai-lodo-verdict').textContent = crosses
        ? 'No distinguishable improvement — the confidence interval includes zero.'
        : 'Improvement with a confidence interval excluding zero.';
      cancelAnimationFrame(raf);
      const from = shown, to = r.g, t0 = performance.now();
      (function tick(now) {
        const p = Math.min(1, (now - t0) / 600);
        shown = from + (to - from) * (1 - Math.pow(1 - p, 3));
        gainEl.textContent = sgn(shown);
        if (p < 1) raf = requestAnimationFrame(tick);
      })(t0);
    };
    $$('.ai-lodo-pick button').forEach((b, i) => b.addEventListener('click', () => set(i)));
    set(0);
  }

  /* Inline figures + viewer */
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
    radial();
    tabs();
    stagger();
    workflow();
    layers();
    dbtl();
    renderChart();
    initLodo();
    initFigures();
    let rz, lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        radial();
        renderChart();
      }, 150);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
