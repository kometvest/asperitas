/*
 * AI page — FedPSMA. Charts, the domain matrix, the leave-one-domain-out
 * selector, the figure viewer. Every value below is taken from the FedPSMA
 * manuscript; nothing is simulated.
 */
(() => {
  'use strict';
  const { $, $$ } = window.BX;
  const css = getComputedStyle(document.documentElement);
  const FED = css.getPropertyValue('--ai-fed').trim() || '#cc9124';
  const CTX = css.getPropertyValue('--ai-ctx').trim() || '#6e6e6a';
  const SURFACE = '#050505';

  const sgn = (v, d = 3) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const num = (v, d = 3) => v.toFixed(d);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  /* ---------------- Data ---------------- */
  const GAIN = [
    { name: 'C1', sub: 'GE D690 · ¹⁸F', g: 0.057, lo: 0.019, hi: 0.100, base: 0.438, fed: 0.493 },
    { name: 'C2', sub: 'GE D690 · ⁶⁸Ga', g: 0.009, lo: -0.023, hi: 0.038, base: 0.329, fed: 0.337 },
    { name: 'C3', sub: 'TruePoint · ⁶⁸Ga', g: 0.050, lo: 0.021, hi: 0.082, base: 0.426, fed: 0.475 },
    { name: 'C4', sub: 'mCT Flow · ¹⁸F', g: 0.054, lo: 0.034, hi: 0.074, base: 0.539, fed: 0.591 },
    { name: 'Pooled', sub: 'all held-out domains', g: 0.043, lo: 0.027, hi: 0.059, pooled: true }
  ];
  const SIZE = [
    { name: 'Small', sub: 'median 116 mm² · n = 36', g: 0.050, lo: 0.018, hi: 0.082 },
    { name: 'Medium', sub: 'median 1,203 mm² · n = 37', g: 0.030, lo: 0.009, hi: 0.048 },
    { name: 'Large', sub: 'median 7,356 mm² · n = 36', g: 0.039, lo: 0.029, hi: 0.051 }
  ];
  const SEEN = [
    { name: 'Single-domain', seen: 0.463, seenSd: 0.012, held: 0.433, heldSd: 0.015 },
    { name: 'Centralized', seen: 0.504, seenSd: 0.009, held: 0.452, heldSd: 0.015 },
    { name: 'FedAvg', seen: 0.504, seenSd: 0.006, held: 0.474, heldSd: 0.006, em: true }
  ];
  const CORR = [
    { name: 'C1', r: -0.045 }, { name: 'C2', r: -0.369 }, { name: 'C3', r: -0.480 }, { name: 'C4', r: -0.058 }
  ];
  const ERR = [
    { name: 'Centralized', fp: 777, fpSd: 131, fn: 1710, fnSd: 36 },
    { name: 'FedAvg', fp: 591, fpSd: 98, fn: 1770, fnSd: 79, em: true },
    { name: 'Single-domain', sub: 'on other domains', fp: 1033, fpSd: 149, fn: 1783, fnSd: 31 }
  ];
  const TCGA = [
    { name: 'Single centre', v: 0.659, sd: 0.018 },
    { name: 'Centralized', v: 0.775, sd: 0.042 },
    { name: 'FedAvg', v: 0.771, sd: 0.004, em: true },
    { name: 'Leave-one-centre-out FedAvg', v: 0.758, sd: 0.006, em: true },
    { name: 'Independent Flower implementation', v: 0.775, sd: null }
  ];

  /* ---------------- Tooltip + row highlight ---------------- */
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

  /* ---------------- SVG helpers ---------------- */
  const svgWrap = (w, h, label, inner) =>
    `<svg aria-label="${esc(label)}" height="${h}" role="img" viewBox="0 0 ${w} ${h}" width="${w}">${inner}</svg>`;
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

  /* Forest plot: point estimate + 95% CI per row, zero reference. */
  function forest(el, rows, o) {
    const W = el.clientWidth;
    const narrow = W < 620;
    const labW = narrow ? 104 : 190;
    const valW = narrow ? 0 : 170;
    const rowH = narrow ? 70 : 66;
    const top = 6;
    const plotB = top + rows.length * rowH;
    const H = plotB + 34;
    const x0 = labW + 8, x1 = W - valW - 14;
    const sx = v => x0 + (v - o.min) / (o.max - o.min) * (x1 - x0);
    let g = axis(sx, o.ticks, top, plotB, t => sgn(t, 2).replace(/^\+0\.00$/, '0'));
    g += `<line class="zero" x1="${sx(0)}" x2="${sx(0)}" y1="${top}" y2="${plotB}"></line>`;
    rows.forEach((r, i) => {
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
    el.innerHTML = svgWrap(W, H, o.label, g);
  }

  /* Dumbbell: seen-domain vs held-out-domain Dice per training arm. */
  function dumbbell(el) {
    const W = el.clientWidth;
    const labW = W < 520 ? 104 : 130;
    const rowH = 64, top = 8;
    const plotB = top + SEEN.length * rowH;
    const H = plotB + 34;
    const min = 0.40, max = 0.53;
    const x0 = labW + 8, x1 = W - 30;
    const sx = v => x0 + (v - min) / (max - min) * (x1 - x0);
    let g = axis(sx, [0.40, 0.43, 0.46, 0.49, 0.52], top, plotB, t => t.toFixed(2));
    SEEN.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      g += `<g class="row">
        <text class="lbl" x="0" y="${y + 5}">${r.name}</text>
        <line class="an an-x" ${delay(i)} stroke="rgba(255,255,255,0.3)" stroke-width="2" x1="${sx(r.held)}" x2="${sx(r.seen)}" y1="${y}" y2="${y}"></line>
        <circle class="an an-d" ${delay(i + 1)} cx="${sx(r.seen)}" cy="${y}" fill="${CTX}" r="7" stroke="${SURFACE}" stroke-width="2"></circle>
        <circle class="an an-d" ${delay(i + 1)} cx="${sx(r.held)}" cy="${y}" fill="${FED}" r="7" stroke="${SURFACE}" stroke-width="2"></circle>
        <text class="val" text-anchor="middle" x="${sx(r.seen)}" y="${y - 15}">${num(r.seen)}</text>
        <text class="val" text-anchor="middle" x="${sx(r.held)}" y="${y - 15}">${num(r.held)}</text>
        <rect class="hit" data-tip="${esc(tipHtml(r.name, [['Seen domains', `${num(r.seen)} ± ${num(r.seenSd)}`], ['Held-out domain', `${num(r.held)} ± ${num(r.heldSd)}`]]))}" height="${rowH}" width="${W}" x="0" y="${y - rowH / 2}"></rect>
      </g>`;
    });
    el.innerHTML = `<div class="ai-legend"><span><i style="background:${CTX}"></i>Seen domains</span><span><i style="background:${FED}"></i>Held-out domain</span></div>` +
      svgWrap(W, H, 'Macro Dice on seen and held-out domains by training arm', g);
  }

  /* Study-level r within each domain (all negative). */
  function corr(el) {
    const W = el.clientWidth;
    const labW = 56, rowH = 46, top = 30;
    const plotB = top + CORR.length * rowH;
    const H = plotB + 34;
    const min = -0.6, max = 0.1;
    const x0 = labW + 8, x1 = W - 20;
    const sx = v => x0 + (v - min) / (max - min) * (x1 - x0);
    let g = `<text class="sub" x="0" y="12">Study-level r within each domain</text>`;
    g += axis(sx, [-0.6, -0.4, -0.2, 0], top, plotB, t => (t === 0 ? '0' : sgn(t, 1)));
    g += `<line class="zero" x1="${sx(0)}" x2="${sx(0)}" y1="${top}" y2="${plotB}"></line>`;
    CORR.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const xa = sx(r.r), xb = sx(0);
      g += `<g class="row">
        <text class="lbl" x="0" y="${y + 5}">${r.name}</text>
        <rect class="an an-r" ${delay(i)} fill="${FED}" height="14" rx="2" width="${(xb - xa).toFixed(1)}" x="${xa.toFixed(1)}" y="${y - 7}"></rect>
        <text class="val" text-anchor="end" x="${xa - 8}" y="${y + 4}">${sgn(r.r)}</text>
        <rect class="hit" data-tip="${esc(tipHtml(r.name, [['Study-level r', sgn(r.r)]]))}" height="${rowH}" width="${W}" x="0" y="${y - rowH / 2}"></rect>
      </g>`;
    });
    el.innerHTML = svgWrap(W, H, 'Study-level correlation between lesion area and Dice, per domain', g);
  }

  /* False-positive and false-negative area, two panels on one shared scale. */
  function errors(el) {
    const W = el.clientWidth;
    const labW = W < 520 ? 108 : 132;
    const rowH = 42, panelGap = 40;
    const max = 2000;
    const x0 = labW + 8, x1 = W - 56;
    const sx = v => x0 + v / max * (x1 - x0);
    let g = '';
    let y0 = 0;
    [['fp', 'False-positive area (mm²)'], ['fn', 'False-negative area (mm²)']].forEach(([key, title], p) => {
      const top = y0 + 26;
      const plotB = top + ERR.length * rowH;
      g += `<text class="sub" x="0" y="${y0 + 12}">${title}</text>`;
      g += axis(sx, [0, 500, 1000, 1500, 2000], top, plotB, t => t.toLocaleString('en-US'));
      ERR.forEach((r, i) => {
        const y = top + i * rowH + rowH / 2;
        const v = r[key], sd = r[key + 'Sd'];
        const col = r.em ? FED : CTX;
        g += `<g class="row">
          <text class="lbl" style="font-size:14px" x="0" y="${y + 5}">${r.name}</text>
          <rect class="an an-l" ${delay(i + p)} fill="${col}" height="14" rx="2" width="${(sx(v) - x0).toFixed(1)}" x="${x0}" y="${y - 7}"></rect>
          <line stroke="#ffffff" stroke-opacity="0.75" stroke-width="1" x1="${sx(v - sd)}" x2="${sx(v + sd)}" y1="${y}" y2="${y}"></line>
          <line stroke="#ffffff" stroke-opacity="0.75" stroke-width="1" x1="${sx(v + sd)}" x2="${sx(v + sd)}" y1="${y - 5}" y2="${y + 5}"></line>
          <text class="val" x="${sx(v + sd) + 8}" y="${y + 4}">${v.toLocaleString('en-US')}</text>
          <rect class="hit" data-tip="${esc(tipHtml(r.name + (r.sub ? ' · ' + r.sub : ''), [[title.replace(' (mm²)', ''), `${v.toLocaleString('en-US')} ± ${sd} mm²`]]))}" height="${rowH}" width="${W}" x="0" y="${y - rowH / 2}"></rect>
        </g>`;
      });
      y0 = plotB + 34 + panelGap;
    });
    el.innerHTML = `<div class="ai-legend"><span><i class="sq" style="background:${FED}"></i>FedAvg</span><span><i class="sq" style="background:${CTX}"></i>Comparison arms</span></div>` +
      svgWrap(W, y0 - panelGap, 'False-positive and false-negative area by training arm, lesion-positive test studies', g);
  }

  /* Fed-TCGA-BRCA concordance index, mean ± SD. */
  function tcga(el) {
    const W = el.clientWidth;
    const narrow = W < 560;
    const labW = narrow ? 150 : 250;
    const rowH = 50, top = 6;
    const plotB = top + TCGA.length * rowH;
    const H = plotB + 34;
    const min = 0.60, max = 0.85;
    const x0 = labW + 8, x1 = W - 54;
    const sx = v => x0 + (v - min) / (max - min) * (x1 - x0);
    let g = axis(sx, [0.60, 0.65, 0.70, 0.75, 0.80, 0.85], top, plotB, t => t.toFixed(2));
    TCGA.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const col = r.em ? FED : CTX;
      const whisk = r.sd == null ? '' :
        `<line class="an an-x" ${delay(i)} stroke="#ffffff" stroke-opacity="0.75" x1="${sx(r.v - r.sd)}" x2="${sx(r.v + r.sd)}" y1="${y}" y2="${y}"></line>
         <line stroke="#ffffff" stroke-opacity="0.75" x1="${sx(r.v - r.sd)}" x2="${sx(r.v - r.sd)}" y1="${y - 5}" y2="${y + 5}"></line>
         <line stroke="#ffffff" stroke-opacity="0.75" x1="${sx(r.v + r.sd)}" x2="${sx(r.v + r.sd)}" y1="${y - 5}" y2="${y + 5}"></line>`;
      const label = narrow ? r.name.replace('Leave-one-centre-out', 'LOCO').replace('Independent Flower implementation', 'Flower (independent)') : r.name;
      g += `<g class="row">
        <text class="lbl" style="font-size:14px" x="0" y="${y + 5}">${label}</text>
        ${whisk}
        <circle class="an an-d" ${delay(i + 1)} cx="${sx(r.v)}" cy="${y}" fill="${col}" r="6.5" stroke="${SURFACE}" stroke-width="2"></circle>
        <text class="val" x="${sx(r.v + (r.sd || 0)) + 10}" y="${y + 4}">${num(r.v)}</text>
        <rect class="hit" data-tip="${esc(tipHtml(r.name, [['C-index', r.sd == null ? num(r.v) : `${num(r.v)} ± ${num(r.sd)}`]]))}" height="${rowH}" width="${W}" x="0" y="${y - rowH / 2}"></rect>
      </g>`;
    });
    el.innerHTML = `<div class="ai-legend"><span><i style="background:${FED}"></i>Federated</span><span><i style="background:${CTX}"></i>Single centre, centralized, reference</span></div>` +
      svgWrap(W, H, 'Fed-TCGA-BRCA concordance index by training configuration', g);
  }

  /* Data tables (the chart's table view). */
  function table(head, rows) {
    return `<details class="ai-table"><summary>Data</summary><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>` +
      rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') + '</tbody></table></details>';
  }
  const TABLES = {
    gain: table(['Held-out domain', 'Single-domain', 'FedAvg', 'Gain', '95% CI'],
      GAIN.map(r => [r.name, r.base != null ? num(r.base) : '—', r.fed != null ? num(r.fed) : '—', sgn(r.g), `${sgn(r.lo)} to ${sgn(r.hi)}`])),
    size: table(['Lesion-area group', 'Median area · studies', 'Gain', '95% CI'],
      SIZE.map(r => [r.name, r.sub, sgn(r.g), `${sgn(r.lo)} to ${sgn(r.hi)}`])),
    seen: table(['Training', 'Seen domains', 'Held-out domain'],
      SEEN.map(r => [r.name, `${num(r.seen)} ± ${num(r.seenSd)}`, `${num(r.held)} ± ${num(r.heldSd)}`])),
    corr: table(['Level', 'r'], [['Domain level (n = 4)', '+0.868'], ['Domain level without C4', '+0.435'], ['Study level, all (n = 327)', '−0.115']]
      .concat(CORR.map(r => [`Study level, ${r.name}`, sgn(r.r)]))),
    err: table(['Training', 'False-positive area', 'False-negative area'],
      ERR.map(r => [r.name + (r.sub ? ' (' + r.sub + ')' : ''), `${r.fp} ± ${r.fpSd} mm²`, `${r.fn.toLocaleString('en-US')} ± ${r.fnSd} mm²`])),
    tcga: table(['Training configuration', 'Concordance index'],
      TCGA.map(r => [r.name, r.sd == null ? num(r.v) : `${num(r.v)} ± ${num(r.sd)}`]))
  };

  const CHARTS = {
    gain: el => forest(el, GAIN, { min: -0.03, max: 0.11, ticks: [-0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.10], label: 'Generalization gain in Dice by held-out domain, with 95% confidence intervals' }),
    size: el => forest(el, SIZE, { min: -0.01, max: 0.09, ticks: [0, 0.02, 0.04, 0.06, 0.08], label: 'Generalization gain in Dice by lesion-area tertile, with 95% confidence intervals' }),
    seen: dumbbell,
    corr,
    err: errors,
    tcga
  };
  function renderCharts() {
    $$('.ai-chart').forEach(el => {
      const key = el.dataset.chart;
      if (!el._plot) {
        el._plot = document.createElement('div');
        el.appendChild(el._plot);
        el.insertAdjacentHTML('beforeend', TABLES[key]);
      }
      CHARTS[key](el._plot);
    });
  }

  /* ---------------- Domain matrix ---------------- */
  function initMatrix() {
    const mx = $('#ai-matrix');
    const cells = $$('.ai-cell', mx);
    const rows = $$('#ai-dom-table tbody tr');
    const totals = { C1: 127, C2: 135, C3: 93, C4: 242 };
    cells.forEach(c => c.style.setProperty('--a', (0.04 + 0.3 * Number(c.dataset.n) / 219).toFixed(3)));
    const setMode = mode => {
      mx.dataset.mode = mode;
      $$('.ai-toggle button').forEach(b => {
        const on = b.dataset.mode === mode;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on);
      });
      cells.forEach(c => {
        $('.tag', c).textContent = c.classList.contains('merged')
          ? `merged → ${c.dataset.dom}`
          : `${c.dataset.dom} · ${totals[c.dataset.dom]} studies`;
      });
    };
    $$('.ai-toggle button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    setMode('raw');
    const hl = dom => {
      mx.classList.toggle('hl', !!dom);
      cells.forEach(c => c.classList.toggle('on', c.dataset.dom === dom));
      rows.forEach(r => r.style.background = r.dataset.dom === dom ? 'rgba(255,255,255,0.05)' : '');
    };
    cells.forEach(c => {
      c.addEventListener('mouseenter', () => { if (mx.dataset.mode === 'dom') hl(c.dataset.dom); });
      c.addEventListener('mouseleave', () => hl(null));
    });
    rows.forEach(r => {
      r.addEventListener('mouseenter', () => { setMode('dom'); hl(r.dataset.dom); });
      r.addEventListener('mouseleave', () => hl(null));
    });
    // Show the merge once, when the matrix first scrolls into view.
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(() => { if (mx.dataset.mode === 'raw') setMode('dom'); }, 1800);
    }, { threshold: 0.6 });
    io.observe(mx);
  }

  /* ---------------- Leave-one-domain-out selector ---------------- */
  function initLodo() {
    const src = $('#ai-flow-src');
    const out = $('#ai-flow-out');
    const gainEl = $('#ai-lodo-gain');
    let shown = 0.057, raf = 0;
    const tile = (d, cls = '') => `<div class="ai-tile ${cls}">${d.name}<small>${d.sub}</small></div>`;
    const set = k => {
      const r = GAIN[k];
      $$('.ai-lodo-pick button').forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', i === k); });
      src.innerHTML = GAIN.slice(0, 4).filter((_, i) => i !== k).map(d => tile(d)).join('');
      out.innerHTML = `${r.name}<small>${r.sub}</small>`;
      $('#ai-lodo-base').textContent = num(r.base);
      $('#ai-lodo-fed').textContent = num(r.fed);
      $('#ai-lodo-ci').textContent = `${sgn(r.lo)} to ${sgn(r.hi)}`;
      const crosses = r.lo <= 0;
      gainEl.classList.toggle('null', crosses);
      $('#ai-lodo-verdict').textContent = crosses
        ? 'No statistically distinguishable improvement — the confidence interval includes zero.'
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

  /* ---------------- Waffle ---------------- */
  function initWaffle() {
    const total = 3360, collapsed = 147;
    const w = $('#ai-waffle');
    let html = '';
    for (let i = 0; i < total; i++) html += i >= total - collapsed ? `<i class="c" style="transition-delay:${(0.3 + (i - total + collapsed) * 0.008).toFixed(3)}s"></i>` : '<i></i>';
    w.innerHTML = html;
  }

  /* ---------------- Figures + viewer ---------------- */
  const FIGS = [
    ['fig-02.png', 'Dataset composition', 'Scanner and radiotracer distributions, annotated lesion areas, and held-out test-set composition.'],
    ['fig-03.png', 'Federated engine validation', 'Performance on the six-centre Fed-TCGA-BRCA benchmark.'],
    ['fig-04.png', 'Training regime performance', 'Heatmap of segmentation performance across acquisition domains, and seen versus held-out domains.'],
    ['fig-05.png', 'Generalization gain', 'Domain-specific Dice improvements with patient-level bootstrap confidence intervals.'],
    ['fig-06.png', 'Lesion burden analysis', 'Domain-level versus study-level correlations, and performance improvements across lesion-area groups.'],
    ['fig-07.png', 'Per-study performance', 'Distributions of individual-study Dice scores across centralized and federated models.'],
    ['fig-08.jpg', 'Representative images', 'Coronal SUV MIPs, expert annotations, centralized and federated predictions — including successful and failed segmentations.', true],
    ['fig-09.png', 'Threshold sensitivity', 'Effect of the decision threshold on Dice and on false-positive predictions.'],
    ['fig-10.png', 'Training stability', 'Validation Dice trajectories across all 42 experiments.']
  ];
  function initFigures() {
    const grid = $('#ai-figs');
    grid.innerHTML = FIGS.map(([f, t, d, wide], i) => `
      <button class="ai-fig bx-r in${wide ? ' wide' : ''}" data-i="${i}" type="button">
        <div class="ai-fig-img"><img alt="Figure ${i + 2}: ${esc(t)}" loading="lazy" src="assets/research/fedpsma/${f}"/></div>
        <div class="ai-fig-cap"><span class="bx-mono">Figure ${String(i + 2).padStart(2, '0')}</span><div><b>${t}</b><p>${d}</p></div></div>
      </button>`).join('');
    // Reveal as they scroll in (added after bx.js observed the page).
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    $$('.ai-fig', grid).forEach(el => { el.classList.remove('in'); io.observe(el); });

    const lb = $('#ai-lb'), img = $('#ai-lb-img'), cap = $('#ai-lb-cap');
    let cur = 0, last = null;
    const show = i => {
      cur = (i + FIGS.length) % FIGS.length;
      const [f, t, d] = FIGS[cur];
      img.classList.remove('show');
      setTimeout(() => {
        img.onload = () => img.classList.add('show');
        img.src = `assets/research/fedpsma/${f}`;
        img.alt = `Figure ${cur + 2}: ${t}`;
        cap.innerHTML = `<b>Figure ${cur + 2} — ${t}</b>${d}`;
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
    $$('.ai-fig', grid).forEach(b => b.addEventListener('click', () => open(Number(b.dataset.i))));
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
    renderCharts();
    initMatrix();
    initLodo();
    initWaffle();
    initFigures();
    let rz, lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; renderCharts(); } }, 150);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
