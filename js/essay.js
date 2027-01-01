/*
 * Asperitas essays: scroll reveals, parallax, pinned timeline, and the
 * canvas / SVG motion graphics used by library-of-life.html and
 * build-the-library.html. Every module runs only if its element exists.
 * The round button bottom-left pauses all motion (body.es-paused).
 */
(() => {
  document.documentElement.classList.add('es-js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOLD = '#f4b942', INK = '#010101', PAPER = '#f1f0ea', NIGHT = '#0b0d0c';
  const paused = () => document.body.classList.contains('es-paused');

  /* ---------- Animation registry: runs only while visible and not paused ---------- */
  const anims = [];
  const visIO = new IntersectionObserver(es => es.forEach(e => { e.target.__vis = e.isIntersecting; }), { rootMargin: '100px' });
  function animate(el, fn) {
    if (!el) return;
    anims.push({ el, fn });
    visIO.observe(el);
    fn(0, 0); // first frame, also the static frame for reduced motion
  }
  let last = performance.now(), clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused() && !reduce) {
      clock += dt;
      for (const a of anims) if (a.el.__vis) a.fn(clock, dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function canvas2d(cv) {
    const ctx = cv.getContext('2d');
    const s = { w: 0, h: 0, ctx };
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      s.w = r.width; s.h = r.height;
      cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    fit();
    new ResizeObserver(fit).observe(cv);
    return s;
  }

  /* ---------- Pause ---------- */
  const pauseBtn = $('.es-pause');
  if (pauseBtn) {
    if (reduce) document.body.classList.add('es-paused');
    pauseBtn.addEventListener('click', () => {
      const p = document.body.classList.toggle('es-paused');
      pauseBtn.setAttribute('aria-label', p ? 'Play animations' : 'Pause animations');
      pauseBtn.setAttribute('aria-pressed', String(p));
    });
  }

  /* ---------- Reveals ---------- */
  const revIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revIO.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('.es-r, .es-lines, .es-matrix').forEach(el => revIO.observe(el));

  /* ---------- Scroll-linked: progress, parallax, side label, band, timeline ---------- */
  const bar = $('.es-progress');
  const side = $('.es-side');
  const sideTargets = $$('[data-side]');
  const para = $$('[data-speed]');
  const bigs = $$('.es-part-big');
  const bands = $$('.es-band-track');
  const tls = $$('.es-tl');
  let lastY = window.scrollY, vel = 0, bandX = 0;

  function onScroll() {
    const y = window.scrollY, vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = `scaleX(${clamp(y / Math.max(1, max))})`;

    if (side) {
      let cur = null;
      for (const t of sideTargets) { const r = t.getBoundingClientRect(); if (r.top < vh * 0.5 && r.bottom > vh * 0.5) cur = t; }
      if (cur) {
        const [a, b] = cur.dataset.side.split('|');
        const html = `${a}<b>${b || ''}</b>`;
        if (side.innerHTML !== html) side.innerHTML = html;
        side.classList.add('on');
      } else side.classList.remove('on');
    }

    if (!reduce) {
      for (const el of para) {
        const r = el.parentElement.getBoundingClientRect();
        const d = (r.top + r.height / 2 - vh / 2) / vh;
        const sp = parseFloat(el.dataset.speed);
        el.style.transform = `translate3d(0, ${(-d * sp * 100).toFixed(2)}px, 0)${el.dataset.scale ? ` scale(${el.dataset.scale})` : ''}`;
      }
      for (const el of bigs) {
        const r = el.parentElement.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height));
        el.style.transform = el.classList.contains('vert') ? `translate3d(0, ${(p * 120).toFixed(1)}px, 0)` : `translate3d(${(-p * 160).toFixed(1)}px, 0, 0)`;
      }
    }

    for (const tl of tls) {
      const track = $('.es-tl-track', tl), fill = $('.es-tl-bar i', tl);
      if (window.innerWidth <= 800) { track.style.transform = ''; continue; }
      const r = tl.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const dist = track.scrollWidth - window.innerWidth;
      track.style.transform = `translate3d(${(-p * Math.max(0, dist)).toFixed(1)}px, 0, 0)`;
      if (fill) fill.style.width = (p * 100).toFixed(2) + '%';
    }
    vel = lerp(vel, y - lastY, 0.2); lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (bands.length) {
    animate(bands[0].parentElement, (t, dt) => {
      bandX -= (40 + Math.abs(vel) * 6) * dt;
      for (const b of bands) {
        const half = b.scrollWidth / 2;
        if (-bandX > half) bandX += half;
        b.style.transform = `translate3d(${bandX.toFixed(1)}px, 0, 0)`;
      }
      vel *= 0.95;
    });
  }

  /* ---------- Accordion ---------- */
  $$('.es-acc-btn').forEach(btn => btn.addEventListener('click', () => {
    const row = btn.closest('.es-acc-row');
    const open = row.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  }));

  /* ---------- Counters ---------- */
  function countTo(el, to) {
    const from = parseFloat(el.textContent) || 0, suf = el.dataset.suffix || '', t0 = performance.now(), dur = reduce ? 0 : 1400;
    (function step(now) {
      const p = dur ? clamp((now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
      el.textContent = (from + (to - from) * e).toFixed(el.dataset.dec || 0) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const cIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { countTo(e.target, parseFloat(e.target.dataset.count)); cIO.unobserve(e.target); }
  }), { threshold: 0.5 });
  $$('[data-count]').forEach(el => cIO.observe(el));

  /* ---------- Cursor preview ---------- */
  const peekEls = $$('[data-peek]');
  if (peekEls.length && window.matchMedia('(hover: hover)').matches) {
    const peek = document.createElement('div'); peek.className = 'es-peek'; const img = new Image(); img.alt = ''; img.decoding = 'async';
    document.body.appendChild(peek);
    let mx = 0, my = 0, px = 0, py = 0, on = false;
    window.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    peekEls.forEach(el => {
      el.addEventListener('pointerenter', () => { img.src = el.dataset.peek; if (!img.parentNode) peek.appendChild(img); peek.classList.add('on'); on = true; });
      el.addEventListener('pointerleave', () => { peek.classList.remove('on'); on = false; });
    });
    (function follow() {
      px = lerp(px, mx + 150, 0.15); py = lerp(py, my, 0.15);
      if (on) peek.style.left = px + 'px', peek.style.top = py + 'px';
      requestAnimationFrame(follow);
    })();
  }

  /* ---------- Tooltip helper ---------- */
  function tipFor(host) {
    const t = document.createElement('div'); t.className = 'es-tip'; host.appendChild(t);
    return {
      show(x, y, html) { t.innerHTML = html; t.style.left = x + 'px'; t.style.top = y + 'px'; t.classList.add('on'); },
      hide() { t.classList.remove('on'); }
    };
  }

  /* ======================================================================
   * Graphics
   * ==================================================================== */

  /* Cover: drifting DNA letters that part around the pointer */
  const letters = $('#cover-letters');
  if (letters) {
    const c = canvas2d(letters), B = 'ATGC';
    let mx = -999, my = -999;
    letters.parentElement.parentElement.addEventListener('pointermove', e => {
      const r = letters.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    });
    letters.parentElement.parentElement.addEventListener('pointerleave', () => { mx = my = -999; });
    const N = 150, pts = Array.from({ length: N }, (_, i) => ({ s: i / N, b: B[(i * 7 + (i >> 2)) % 4], ox: 0, oy: 0 }));
    animate(letters, t => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      ctx.font = '500 13px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < N; i += (w < 800 ? 2 : 1)) { const p = pts[i];
        const nar = w < 800, x0 = nar ? p.s * w * 1.05 : w * 0.3 + p.s * w * 0.72, amp = h * (nar ? 0.04 : 0.055);
        for (const k of [0, 1]) {
          const ph = p.s * Math.PI * 7 + t * 0.6 + k * Math.PI;
          let x = x0, y = h * (nar ? 0.56 : 0.34) + Math.sin(ph) * amp;
          const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
          if (d < 110) { const f = (110 - d) / 110; x += dx / (d || 1) * f * 40; y += dy / (d || 1) * f * 40; }
          const z = (Math.cos(ph) + 1) / 2;
          ctx.fillStyle = `rgba(1,1,1,${0.08 + z * 0.32})`;
          ctx.fillText(k ? ({ A: 'T', T: 'A', G: 'C', C: 'G' })[p.b] : p.b, x, y);
        }
      }
    });
  }

  /* Cover (dark): world dots that glow one by one */
  const glow = $('#cover-dots');
  if (glow && window.WORLD_DOTS) {
    const c = canvas2d(glow), W = window.WORLD_DOTS, pins = JSON.parse(glow.dataset.pins || '[]');
    const seeds = W.pts.map((_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1);
    animate(glow, t => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      const fit = pins.length && w > 700;
      const s = fit ? Math.min(w / W.w, h / W.h) * 0.92 : Math.max(w / W.w, h / W.h) * 0.95;
      const ox = (w - W.w * s) / 2 + (fit ? 0 : w * 0.08), oy = (h - W.h * s) / 2 + (fit ? h * 0.04 : 0);
      W.pts.forEach((p, i) => {
        const g = pins.length ? 0 : Math.max(0, Math.sin(t * 0.7 + Math.abs(seeds[i]) * 40)) ** 40;
        ctx.fillStyle = g > 0.05 ? `rgba(244,185,66,${0.15 + g * 0.6})` : 'rgba(255,255,255,0.11)';
        ctx.beginPath(); ctx.arc(ox + p[0] * s, oy + p[1] * s, 1.3 + g * 1.6, 0, 6.283); ctx.fill();
      });
      pins.forEach((pin, i) => {
        const x = ox + (pin[0] + 180) / 360 * W.w * s, y = oy + (W.latTop - pin[1]) / (W.latTop - W.latBot) * W.h * s;
        const k = (t * 0.6 + i * 0.27) % 1;
        ctx.strokeStyle = 'rgba(244,185,66,' + (1 - k) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, 5 + k * 22, 0, 6.283); ctx.stroke();
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill();
        if (pin[2] && w > 700) {
          ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#fff';
          const right = pin[3] === 'l';
          ctx.textAlign = right ? 'right' : 'left'; ctx.fillText(pin[2], x + (right ? -12 : 12), y - 10 + (pin[4] || 0)); ctx.textAlign = 'left';
        }
      });
    });
  }

  /* Central dogma: DNA → RNA → protein → trait */
  const dogma = $('#dogma');
  if (dogma) {
    const cv = $('canvas', dogma), c = canvas2d(cv), steps = $$('.es-dogma-step', dogma);
    let active = 0, hold = 0;
    const set = i => { active = i; steps.forEach((s, j) => s.classList.toggle('on', j === i)); };
    steps.forEach((s, i) => { s.addEventListener('pointerenter', () => { set(i); hold = 6; }); s.addEventListener('click', () => { set(i); hold = 8; }); });
    set(0);
    const baseCol = { A: '#010101', T: '#8e928f', G: GOLD, C: '#4f5440' };
    const seq = 'ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG';
    animate(cv, (t, dt) => {
      if (hold > 0) hold -= dt; else if (Math.floor(t / 3) % 4 !== active && t > 0) set(Math.floor(t / 3) % 4);
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      const cy = h / 2, zones = [[0.04, 0.3], [0.36, 0.56], [0.62, 0.8], [0.85, 0.97]];
      const alpha = i => (i === active ? 1 : 0.22);
      // arrows
      ctx.strokeStyle = 'rgba(1,1,1,0.35)'; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const x1 = zones[i][1] * w + 8, x2 = zones[i + 1][0] * w - 8;
        ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.lineTo(x2 - 6, cy - 4); ctx.moveTo(x2, cy); ctx.lineTo(x2 - 6, cy + 4); ctx.stroke();
      }
      // DNA helix
      ctx.globalAlpha = alpha(0);
      const [a0, a1] = zones[0], amp = h * 0.2;
      for (let x = a0 * w, i = 0; x < a1 * w; x += 12, i++) {
        const ph = x * 0.035 + t * 1.6, y1 = cy + Math.sin(ph) * amp, y2 = cy - Math.sin(ph) * amp, z = Math.cos(ph);
        ctx.strokeStyle = baseCol[seq[i % seq.length]]; ctx.lineWidth = 2; ctx.globalAlpha = alpha(0) * (0.35 + 0.4 * (z + 1) / 2);
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        ctx.globalAlpha = alpha(0); ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(x, y1, z > 0 ? 3.2 : 2, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y2, z < 0 ? 3.2 : 2, 0, 6.283); ctx.fill();
      }
      // mRNA strand with codon ticks
      ctx.globalAlpha = alpha(1);
      const [b0, b1] = zones[1];
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = b0 * w; x <= b1 * w; x += 2) { const y = cy + Math.sin(x * 0.05 - t * 2.2) * h * 0.08; x === b0 * w ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK;
      for (let x = b0 * w, i = 0; x <= b1 * w; x += 16, i++) {
        const y = cy + Math.sin(x * 0.05 - t * 2.2) * h * 0.08;
        const ch = seq[(i + Math.floor(t * 3)) % seq.length].replace('T', 'U');
        ctx.fillText(ch, x, y + (i % 2 ? -14 : 20));
      }
      // protein: folding bead chain
      ctx.globalAlpha = alpha(2);
      const [p0, p1] = zones[2], n = 22, fold = (Math.sin(t * 0.8) + 1) / 2;
      let px, py;
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const xl = lerp(p0 * w, p1 * w, s), yl = cy;
        const ang = s * Math.PI * 3.2, rad = h * 0.18 * (1 - s * 0.4);
        const xf = lerp(p0 * w, p1 * w, 0.5) + Math.cos(ang) * rad * 0.8, yf = cy + Math.sin(ang) * rad;
        const x = lerp(xl, xf, fold), y = lerp(yl, yf, fold);
        if (i) { ctx.strokeStyle = 'rgba(1,1,1,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.fillStyle = i % 5 === 0 ? GOLD : INK; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.283); ctx.fill();
        px = x; py = y;
      }
      // trait: a flower that lights up
      ctx.globalAlpha = 1;
      const [q0, q1] = zones[3], fx = lerp(q0 * w, q1 * w, 0.5), fy = cy, on = active === 3 ? 1 : 0.25;
      const gl = ctx.createRadialGradient(fx, fy, 0, fx, fy, h * 0.3);
      gl.addColorStop(0, `rgba(244,185,66,${0.55 * on})`); gl.addColorStop(1, 'rgba(244,185,66,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(fx, fy, h * 0.3, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.25 + on * 0.75;
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * 6.283 + t * 0.25;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(a);
        ctx.fillStyle = k % 2 ? INK : '#4f5440';
        ctx.beginPath(); ctx.ellipse(0, -h * 0.1, h * 0.035, h * 0.09, 0, 0, 6.283); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(fx, fy, h * 0.03, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  /* Read / write / edit glyphs */
  $$('canvas[data-glyph]').forEach(cv => {
    const c = canvas2d(cv), kind = cv.dataset.glyph, B = 'ATGC';
    const dark = !!cv.closest('.dark');
    const fg = dark ? '255,255,255' : '1,1,1';
    const rows = 6, cols = 26;
    const grid = Array.from({ length: rows * cols }, (_, i) => B[(i * 13 + (i >> 3) * 5) % 4]);
    animate(cv, t => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      ctx.font = '500 12px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cw = w / cols, rh = h / (rows + 1);
      if (kind === 'read') {
        const sx = ((t * 0.25) % 1.2 - 0.1) * w;
        grid.forEach((b, i) => {
          const x = (i % cols + 0.5) * cw, y = (Math.floor(i / cols) + 1) * rh, near = Math.abs(x - sx) < cw * 1.5;
          ctx.fillStyle = near ? GOLD : `rgba(${fg},${x < sx ? 0.75 : 0.18})`; ctx.fillText(b, x, y);
        });
        ctx.fillStyle = GOLD; ctx.fillRect(sx - 1, 6, 2, h - 12);
      } else if (kind === 'write') {
        const n = Math.floor((t * 14) % (rows * cols + 20));
        grid.forEach((b, i) => {
          if (i > n) return;
          const x = (i % cols + 0.5) * cw, y = (Math.floor(i / cols) + 1) * rh;
          ctx.fillStyle = i === n ? GOLD : `rgba(${fg},0.75)`; ctx.fillText(b, x, y);
        });
      } else {
        const cyc = (t * 0.5) % 1, target = 3 * cols + 13;
        grid.forEach((b, i) => {
          const x = (i % cols + 0.5) * cw, y = (Math.floor(i / cols) + 1) * rh;
          let ch = b, col = `rgba(${fg},0.35)`;
          if (i === target) { ch = cyc > 0.5 ? 'G' : b; col = cyc > 0.35 ? GOLD : `rgba(${fg},0.9)`; }
          ctx.fillStyle = col; ctx.fillText(ch, x, y);
        });
        const tx = (target % cols + 0.5) * cw, ty = (Math.floor(target / cols) + 1) * rh, open = Math.abs(Math.sin(cyc * Math.PI)) * 10;
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tx - 14, ty - 14 - open); ctx.lineTo(tx + 2, ty); ctx.moveTo(tx - 14, ty + 14 + open); ctx.lineTo(tx + 2, ty); ctx.stroke();
        ctx.strokeRect(tx - cw / 2 - 2, ty - rh / 2, cw + 4, rh);
      }
    });
  });

  /* Sequencing-cost chart (log scale), drawn on view */
  const chart = $('#seq-chart');
  if (chart) {
    const D = [[2001, 95e6], [2002, 70e6], [2003, 46e6], [2004, 30e6], [2005, 22e6], [2006, 14e6], [2007, 9e6], [2008, 1.3e6], [2009, 110e3],
      [2010, 31e3], [2011, 10e3], [2012, 7e3], [2013, 5.5e3], [2014, 4e3], [2015, 1.3e3], [2016, 1.2e3], [2017, 1.1e3], [2018, 1.1e3], [2019, 950], [2020, 700], [2021, 560], [2022, 525]];
    const W = 720, H = 460, L = 70, R = 20, T = 20, Bm = 40;
    const x = yr => L + (yr - 2001) / 21 * (W - L - R);
    const y = v => T + (9 - Math.log10(v)) / (9 - 2) * (H - T - Bm);
    const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
    const moore = []; for (let yr = 2001; yr <= 2022; yr++) moore.push([yr, 95e6 / Math.pow(2, (yr - 2001) / 2)]);
    const ticks = [[1e9, '$1B'], [1e8, '$100M'], [1e7, '$10M'], [1e6, '$1M'], [1e5, '$100K'], [1e4, '$10K'], [1e3, '$1K'], [1e2, '$100']];
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cost to sequence a human genome fell from about 95 million dollars in 2001 to about 500 dollars in 2022.">`;
    ticks.forEach(([v, l]) => { svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="lbl m" x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${l}</text>`; });
    [2001, 2006, 2011, 2016, 2022].forEach(yr => { svg += `<text class="lbl" x="${x(yr)}" y="${H - 14}" text-anchor="middle">${yr}</text>`; });
    svg += `<line class="axis" x1="${L}" x2="${W - R}" y1="${H - Bm}" y2="${H - Bm}"/><line class="axis" x1="${L}" x2="${L}" y1="${T}" y2="${H - Bm}"/>`;
    svg += `<path class="line moore" d="${path(moore)}"/><text class="lbl m" x="${x(2022) - 4}" y="${y(moore[21][1]) - 10}" text-anchor="end">If it had followed Moore's law</text>`;
    svg += `<path class="line main" d="${path(D)}"/>`;
    D.forEach(p => { svg += `<circle class="dot" r="4" cx="${x(p[0])}" cy="${y(p[1])}" data-y="${p[0]}" data-v="${p[1]}"/>`; });
    svg += `<circle class="hot" r="7" cx="${x(2022)}" cy="${y(525)}"/></svg>`;
    chart.insertAdjacentHTML('afterbegin', svg);
    const main = $('.line.main', chart), len = main.getTotalLength();
    main.style.strokeDasharray = len; main.style.strokeDashoffset = reduce ? 0 : len;
    const dots = $$('.dot', chart); dots.forEach(d => { d.style.opacity = reduce ? 1 : 0; d.style.transition = 'opacity 0.4s ease'; });
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (!e.isIntersecting) return; o.disconnect();
      main.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(0.19,1,0.22,1)'; main.style.strokeDashoffset = 0;
      dots.forEach((d, i) => setTimeout(() => { d.style.opacity = 1; }, 300 + i * 80));
    }), { threshold: 0.4 }).observe(chart);
    const tip = tipFor(chart);
    const fmt = v => v >= 1e6 ? `$${(v / 1e6).toFixed(v < 1e7 ? 1 : 0)} million` : v >= 1e3 ? `$${Math.round(v / 1e3)},000`.replace(',000', ',000') : `$${v}`;
    dots.forEach(d => {
      d.addEventListener('pointerenter', () => {
        const r = d.getBoundingClientRect(), h = chart.getBoundingClientRect();
        tip.show(r.left - h.left + r.width / 2, r.top - h.top, `<b>${d.dataset.y}</b> · about ${fmt(+d.dataset.v)}`);
        d.setAttribute('r', 7);
      });
      d.addEventListener('pointerleave', () => { tip.hide(); d.setAttribute('r', 4); });
    });
  }

  /* Dot matrix: described vs undescribed species */
  const mx = $('#matrix');
  if (mx) {
    const dots = Array.from({ length: 100 }, () => mx.appendChild(document.createElement('i')));
    const tabs = $$('[data-matrix]'), num = $('#matrix-num'), lab = $('#matrix-lab');
    const show = (k, label, pct) => {
      dots.forEach((d, i) => { d.style.transitionDelay = (i * 8) + 'ms'; d.classList.toggle('k', i < k); });
      if (num) countTo(num, pct);
      if (lab) lab.textContent = label;
    };
    tabs.forEach(tb => tb.addEventListener('click', () => {
      tabs.forEach(o => o.setAttribute('aria-selected', String(o === tb)));
      show(+tb.dataset.matrix, tb.dataset.label, +tb.dataset.pct);
    }));
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (e.isIntersecting) { o.disconnect(); const tb = tabs[0]; show(+tb.dataset.matrix, tb.dataset.label, +tb.dataset.pct); }
    }), { threshold: 0.4 }).observe(mx);
  }

  /* Sticky loop: Collect → Record → Read → Build */
  const loop = $('#loop');
  if (loop) {
    const svg = $('svg', loop), steps = $$('.es-loop-steps > div', loop);
    const R = 190, C = 260, names = steps.map(s => s.dataset.name);
    let html = `<circle class="ring" cx="${C}" cy="${C}" r="${R}"/><circle class="arc" cx="${C}" cy="${C}" r="${R}" transform="rotate(-90 ${C} ${C})"/>`;
    names.forEach((n, i) => {
      const a = -Math.PI / 2 + i / names.length * Math.PI * 2, x = C + Math.cos(a) * R, y = C + Math.sin(a) * R;
      const tx = C + Math.cos(a) * (R + 46), ty = C + Math.sin(a) * (R + 46);
      html += `<g class="node"><circle cx="${x}" cy="${y}" r="11"/><text class="n" x="${tx}" y="${ty - 10}" text-anchor="middle">0${i + 1}</text><text x="${tx}" y="${ty + 8}" text-anchor="middle">${n}</text></g>`;
    });
    html += `<text class="center" x="${C}" y="${C + 22}" text-anchor="middle">01</text><circle class="orbit" r="4" cx="${C}" cy="${C - R}"/>`;
    svg.setAttribute('viewBox', '0 0 520 520'); svg.innerHTML = html;
    const arc = $('.arc', svg), circ = 2 * Math.PI * R, nodes = $$('.node', svg), center = $('.center', svg), orbit = $('.orbit', svg);
    arc.style.strokeDasharray = circ; arc.style.strokeDashoffset = circ;
    const set = i => {
      steps.forEach((s, j) => s.classList.toggle('on', j === i));
      nodes.forEach((n, j) => n.classList.toggle('on', j <= i));
      arc.style.strokeDashoffset = circ * (1 - (i + 0.001) / (names.length - 1) * 0.75);
      center.textContent = '0' + (i + 1);
    };
    set(0);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => io.observe(s));
    animate(svg, t => {
      const a = -Math.PI / 2 + t * 0.6;
      orbit.setAttribute('cx', C + Math.cos(a) * (R - 26)); orbit.setAttribute('cy', C + Math.sin(a) * (R - 26));
    });
  }

  /* World map: sourcing arcs into the vivarium */
  const map = $('#worldmap');
  if (map && window.WORLD_DOTS) {
    const cv = $('canvas', map), c = canvas2d(cv), W = window.WORLD_DOTS, list = $$('.es-map-list button');
    const proj = (lon, lat) => [(lon + 180) / 360 * W.w, (W.latTop - lat) / (W.latTop - W.latBot) * W.h];
    const hub = proj(127.38, 36.35);
    const src = list.map(b => ({ name: b.textContent.trim(), p: proj(+b.dataset.lon, +b.dataset.lat), note: b.dataset.note, off: Math.random() }));
    let focus = -1, hover = -1;
    list.forEach((b, i) => {
      b.addEventListener('pointerenter', () => { focus = i; list.forEach(o => o.classList.toggle('on', o === b)); });
      b.addEventListener('pointerleave', () => { focus = -1; b.classList.remove('on'); });
      b.addEventListener('focus', () => { focus = i; });
    });
    const tip = tipFor(map);
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect(), s = r.width / W.w, x = (e.clientX - r.left) / s, y = (e.clientY - r.top) / s;
      hover = src.findIndex(o => Math.hypot(o.p[0] - x, o.p[1] - y) < 14);
      if (hover >= 0) tip.show(src[hover].p[0] * s, src[hover].p[1] * s, `<b>${src[hover].name}</b><br>${src[hover].note}`); else tip.hide();
    });
    cv.addEventListener('pointerleave', () => { hover = -1; tip.hide(); });
    const ctrl = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [mx, my - d * 0.35]; };
    const qpt = (a, q, b, t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * q[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * q[1] + t * t * b[1]];
    animate(cv, t => {
      const { ctx, w } = c, s = w / W.w; ctx.clearRect(0, 0, c.w, c.h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (const p of W.pts) { ctx.beginPath(); ctx.arc(p[0] * s, p[1] * s, 1.25, 0, 6.283); ctx.fill(); }
      const sel = hover >= 0 ? hover : focus;
      src.forEach((o, i) => {
        const a = [o.p[0] * s, o.p[1] * s], b = [hub[0] * s, hub[1] * s], q = ctrl(a, b);
        const lit = sel < 0 || sel === i;
        ctx.strokeStyle = lit ? 'rgba(244,185,66,0.55)' : 'rgba(244,185,66,0.12)'; ctx.lineWidth = sel === i ? 2 : 1;
        const prog = reduce ? 1 : clamp(((t * 0.35 + o.off) % 1.6) / 1);
        ctx.beginPath();
        for (let k = 0; k <= 40; k++) { const pt = qpt(a, q, b, k / 40 * Math.min(1, prog + 0.001)); k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]); }
        ctx.stroke();
        if (prog < 1) { const pt = qpt(a, q, b, prog); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.6, 0, 6.283); ctx.fill(); }
        const pulse = (t * 0.8 + o.off) % 1;
        ctx.strokeStyle = `rgba(244,185,66,${(1 - pulse) * (lit ? 0.8 : 0.2)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(a[0], a[1], 4 + pulse * 14, 0, 6.283); ctx.stroke();
        ctx.fillStyle = lit ? GOLD : 'rgba(244,185,66,0.4)'; ctx.beginPath(); ctx.arc(a[0], a[1], 3.5, 0, 6.283); ctx.fill();
      });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hub[0] * s, hub[1] * s, 5, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(hub[0] * s, hub[1] * s, 10 + Math.sin(t * 2) * 2, 0, 6.283); ctx.stroke();
      ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#fff'; ctx.fillText('ASPERITAS · KOREA', hub[0] * s + 14, hub[1] * s - 10);
    });
    const fit = () => { cv.style.height = (cv.getBoundingClientRect().width * W.h / W.w) + 'px'; };
    fit(); window.addEventListener('resize', fit);
  }

  /* Specimen record: tabs + typed fields */
  const rec = $('#record');
  if (rec) {
    const tabs = $$('[data-spec]', rec), imgs = $$('.es-record-img img', rec), dds = $$('dd', rec);
    const DATA = JSON.parse($('script[type="application/json"]', rec).textContent);
    let job = 0;
    const type = async (i) => {
      const my = ++job;
      imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      tabs.forEach((t, j) => t.setAttribute('aria-selected', String(j === i)));
      dds.forEach(d => { d.textContent = ''; d.classList.remove('typing'); });
      for (let k = 0; k < dds.length; k++) {
        const txt = DATA[i][k], d = dds[k];
        if (reduce) { d.textContent = txt; continue; }
        d.classList.add('typing');
        for (let n = 1; n <= txt.length; n++) {
          if (my !== job) return;
          d.textContent = txt.slice(0, n);
          await new Promise(r => setTimeout(r, paused() ? 0 : 14));
        }
        d.classList.remove('typing');
      }
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => type(i)));
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); type(0); } }), { threshold: 0.3 }).observe(rec);
  }

  /* Genome strip: rows of sequence with a lens that annotates genes */
  const gen = $('#genome');
  if (gen) {
    const c = canvas2d(gen), B = 'ATGC', rows = 7;
    const seqs = Array.from({ length: rows }, (_, r) => Array.from({ length: 400 }, (_, i) => B[(i * (r + 3) + (i >> 2) * 7 + r) % 4]).join(''));
    const genes = Array.from({ length: rows }, (_, r) => [[40 + r * 13, 30 + r * 3], [180 + r * 9, 24], [300 - r * 7, 36]]);
    let lx = -999;
    gen.addEventListener('pointermove', e => { lx = e.clientX - gen.getBoundingClientRect().left; });
    gen.addEventListener('pointerleave', () => { lx = -999; });
    animate(gen, t => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      const rh = h / rows, cw = 11; ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      const lens = lx < -100 ? (Math.sin(t * 0.4) * 0.4 + 0.5) * w : lx;
      for (let r = 0; r < rows; r++) {
        const off = (t * (14 + r * 5)) % (cw * 400), y = (r + 0.5) * rh;
        for (let i = 0; i < 400; i++) {
          const x = i * cw - off;
          const xx = x < -cw ? x + cw * 400 : x;
          if (xx > w + cw) continue;
          const inGene = genes[r].some(([s, l]) => i >= s && i < s + l), inLens = Math.abs(xx - lens) < 90;
          if (inGene && inLens) { ctx.fillStyle = 'rgba(244,185,66,0.18)'; ctx.fillRect(xx - cw / 2, y - rh / 2 + 3, cw, rh - 6); }
          ctx.fillStyle = inLens ? (inGene ? GOLD : 'rgba(255,255,255,0.8)') : 'rgba(255,255,255,0.18)';
          ctx.fillText(seqs[r][i], xx, y);
        }
      }
      ctx.strokeStyle = 'rgba(244,185,66,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(lens - 90, 2, 180, h - 4);
      ctx.fillStyle = GOLD; ctx.fillRect(lens - 90, h - 20, 84, 18); ctx.fillStyle = '#010101'; ctx.textAlign = 'left'; ctx.fillText('ANNOTATED', lens - 84, h - 11);
    });
  }

  /* Network: species → trait → molecule → product */
  const net = $('#net');
  if (net) {
    const G = JSON.parse($('script[type="application/json"]', net).textContent);
    const W = 1200, rowH = 64, top = 56, colX = [0, 300, 600, 900], nw = 270, nh = 44;
    const cols = [[], [], [], []];
    G.nodes.forEach(n => cols[n.c].push(n));
    const H = top + Math.max(...cols.map(c => c.length)) * rowH;
    const pos = {};
    cols.forEach((col, ci) => col.forEach((n, i) => { const off = (H - top - col.length * rowH) / 2; pos[n.id] = [colX[ci], top + off + i * rowH]; }));
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${G.label}">`;
    G.heads.forEach((hd, i) => { s += `<text class="col-h" x="${colX[i]}" y="20">${hd}</text>`; });
    G.edges.forEach(([a, b], i) => {
      const p = pos[a], q = pos[b], x1 = p[0] + nw, y1 = p[1] + nh / 2, x2 = q[0], y2 = q[1] + nh / 2, mx = (x1 + x2) / 2;
      s += `<path class="edge" data-a="${a}" data-b="${b}" id="e${i}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
    });
    G.nodes.forEach(n => { const [x, y] = pos[n.id]; s += `<g class="nd" data-id="${n.id}" tabindex="0"><rect x="${x}" y="${y}" width="${nw}" height="${nh}" rx="2"/><text x="${x + 14}" y="${y + 27}">${n.t}</text></g>`; });
    s += '</svg>';
    net.insertAdjacentHTML('afterbegin', s);
    const svg = $('svg', net), edges = $$('.edge', svg), nds = $$('.nd', svg);
    const adj = {}; G.edges.forEach(([a, b]) => { (adj[a] = adj[a] || []).push(b); });
    const chain = id => { const out = new Set([id]); const walk = x => (adj[x] || []).forEach(y => { if (!out.has(y)) { out.add(y); walk(y); } }); walk(id); return out; };
    let lit = [], pulses = [];
    const light = id => {
      const set = chain(id);
      nds.forEach(n => { n.classList.toggle('on', set.has(n.dataset.id)); n.classList.toggle('dim', !set.has(n.dataset.id)); });
      lit = edges.filter(e => set.has(e.dataset.a) && set.has(e.dataset.b));
      edges.forEach(e => e.classList.toggle('on', lit.includes(e)));
      svg.querySelectorAll('.pulse').forEach(p => p.remove());
      pulses = lit.map((e, i) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 4); c.setAttribute('class', 'pulse'); svg.appendChild(c); return { e, c, len: e.getTotalLength(), off: i * 0.2 }; });
    };
    const species = G.nodes.filter(n => n.c === 0).map(n => n.id);
    let auto = 0, idle = 0;
    light(species[0]);
    nds.forEach(n => {
      const go = () => { light(n.dataset.id); idle = 7; };
      n.addEventListener('pointerenter', go); n.addEventListener('focus', go); n.addEventListener('click', go);
    });
    animate(svg, (t, dt) => {
      if (idle > 0) idle -= dt; else if (t > 0 && Math.floor(t / 3.2) !== auto) { auto = Math.floor(t / 3.2); light(species[auto % species.length]); }
      pulses.forEach(p => { const k = ((t * 0.6 + p.off) % 1) * p.len, pt = p.e.getPointAtLength(k); p.c.setAttribute('cx', pt.x); p.c.setAttribute('cy', pt.y); });
    });
  }

  /* DBTL cycle */
  const cyc = $('#cycle');
  if (cyc) {
    const svg = $('svg', cyc), steps = JSON.parse($('script[type="application/json"]', cyc).textContent);
    const C = 260, R = 190, gap = 0.06;
    let s = '';
    steps.forEach((st, i) => {
      const a0 = -Math.PI / 2 + i * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - gap * 2;
      const p0 = [C + Math.cos(a0) * R, C + Math.sin(a0) * R], p1 = [C + Math.cos(a1) * R, C + Math.sin(a1) * R];
      const am = (a0 + a1) / 2, lx = C + Math.cos(am) * (R + 44), ly = C + Math.sin(am) * (R + 44);
      s += `<path class="seg" data-i="${i}" d="M${p0[0]},${p0[1]} A${R},${R} 0 0 1 ${p1[0]},${p1[1]}"/><text class="seg-l" x="${lx}" y="${ly + 5}" text-anchor="middle">${st.t}</text>`;
    });
    s += `<text class="c-t" x="${C}" y="${C - 4}" text-anchor="middle"></text><text class="c-p" x="${C}" y="${C + 28}" text-anchor="middle"></text><circle class="orbit" r="5" fill="${INK}"/>`;
    svg.setAttribute('viewBox', '-40 -40 600 600'); svg.innerHTML = s;
    const segs = $$('.seg', svg), ct = $('.c-t', svg), cp = $('.c-p', svg), orb = $('.orbit', svg);
    let act = -1, hold = 0;
    const set = i => { if (i === act) return; act = i; segs.forEach((g, j) => g.classList.toggle('on', j === i)); ct.textContent = steps[i].t; cp.textContent = steps[i].d; };
    segs.forEach((g, i) => g.addEventListener('pointerenter', () => { set(i); hold = 5; }));
    set(0);
    animate(svg, (t, dt) => {
      if (hold > 0) hold -= dt; else set(Math.floor(t / 2.6) % 4);
      const a = -Math.PI / 2 + t * 0.9;
      orb.setAttribute('cx', C + Math.cos(a) * (R - 34)); orb.setAttribute('cy', C + Math.sin(a) * (R - 34));
    });
  }

  /* Small product graphics */
  $$('canvas[data-gfx]').forEach(cv => {
    const c = canvas2d(cv), kind = cv.dataset.gfx;
    animate(cv, t => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h); ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, w, h);
      if (kind === 'degron') {
        // A switch flips a gene off and it stays off: beads dim one by one behind a travelling tag.
        const n = 18, y = h / 2, p = (t * 0.2) % 1;
        for (let i = 0; i < n; i++) {
          const x = w * 0.12 + i / (n - 1) * w * 0.76, yy = y + Math.sin(i * 0.8 + t) * 10, off = i / (n - 1) < p;
          ctx.fillStyle = off ? 'rgba(255,255,255,0.15)' : '#fff'; ctx.beginPath(); ctx.arc(x, yy, 7, 0, 6.283); ctx.fill();
        }
        const tx = w * 0.12 + p * w * 0.76; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(tx, y - 26, 9, 0, 6.283); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.moveTo(tx, y - 17); ctx.lineTo(tx, y - 6); ctx.stroke();
        ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText('GENE ON', 16, h - 16); ctx.fillStyle = GOLD; ctx.fillText('OFF, AND STAYS OFF', w - 150, h - 16);
      } else if (kind === 'lunar') {
        const cx = w / 2, cy = h * 0.62, r = Math.min(w, h) * 0.5;
        for (let a = 0; a < 360; a += 3) for (let rr = 8; rr < r; rr += 9) {
          const x = cx + Math.cos(a * Math.PI / 180) * rr, y = cy + Math.sin(a * Math.PI / 180) * rr * 0.32;
          if (y < cy - 4) continue;
          const lit = Math.cos((a * Math.PI / 180) - t * 0.3) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(255,255,255,${0.05 + lit * 0.25})`; ctx.fillRect(x, y, 1.4, 1.4);
        }
        const g = (Math.sin(t * 0.6) + 1) / 2, sx = cx, sy = cy - 6, hgt = 30 + g * h * 0.32;
        ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx - 10, sy - hgt / 2, sx, sy - hgt); ctx.stroke();
        [[0.5, -1], [0.75, 1], [0.95, -1]].forEach(([k, d]) => {
          if (k * hgt < 20) return; const ly = sy - hgt * k;
          ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(sx + d * 14, ly, 14, 5, d * -0.5, 0, 6.283); ctx.fill();
        });
      } else if (kind === 'ferment') {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
        const x0 = w * 0.3, x1 = w * 0.7, y0 = h * 0.15, y1 = h * 0.88;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); ctx.stroke();
        const lv = y0 + (y1 - y0) * 0.25;
        ctx.fillStyle = 'rgba(244,185,66,0.12)'; ctx.fillRect(x0 + 1, lv, x1 - x0 - 2, y1 - lv - 1);
        for (let i = 0; i < 26; i++) {
          const k = ((t * (0.15 + (i % 5) * 0.04) + i * 0.137) % 1), x = x0 + 10 + ((i * 53) % (x1 - x0 - 20)), y = y1 - 6 - k * (y1 - lv - 12);
          ctx.strokeStyle = `rgba(244,185,66,${0.9 - k * 0.6})`; ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 3, y, 2 + (i % 3), 0, 6.283); ctx.stroke();
        }
      }
    });
  });
  /* ======================================================================
     Modules for the Biodiversity, Mission and Careers pages
     ====================================================================== */

  /* Cover: a radial tree of life that grows, turns, and lights a lineage under the pointer */
  const tree = $('#cover-tree');
  if (tree) {
    const c = canvas2d(tree), D = 7, CL = JSON.parse(tree.dataset.clades || '[]');
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const nodes = [], leaves = [];
    (function grow(a0, a1, d, parent, clade) {
      const n = { a0, a1, a: (a0 + a1) / 2, d, parent, kids: [], clade };
      nodes.push(n); if (parent) parent.kids.push(n);
      if (d >= D) { leaves.push(n); return; }
      let parts = d === 0 ? (CL.length || 8) : (rnd() < 0.3 ? 3 : 2);
      if (d > 2 && rnd() < 0.12) parts = 1;
      let cur = a0;
      for (let i = 0; i < parts; i++) {
        const span = (a1 - a0) / parts * (0.75 + rnd() * 0.5);
        const end = i === parts - 1 ? a1 : Math.min(a1, cur + span);
        grow(cur, end, d + 1, n, d === 0 ? i : clade); cur = end;
      }
    })(0, Math.PI * 2, 0, null, -1);
    for (let k = 0; k < D + 1; k++) nodes.slice().reverse().forEach(n => { if (n.kids.length) n.a = (n.kids[0].a + n.kids[n.kids.length - 1].a) / 2; });
    let px = -1e4, py = -1e4, hot = null, auto = -9, rot = 0;
    tree.parentElement.addEventListener('pointermove', e => { const r = tree.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
    tree.parentElement.addEventListener('pointerleave', () => { px = py = -1e4; });
    animate(tree, (t, dt) => {
      const { ctx, w, h } = c; ctx.clearRect(0, 0, w, h);
      const narrow = w < 800, cx = narrow ? w * 0.5 : w * 0.7, cy = narrow ? h * 0.69 : h * 0.65;
      const R = Math.min(narrow ? Math.min(w * 0.27, h * 0.13) : Math.min(h * 0.26, w * 0.18), narrow ? 240 : 280), grow = reduce ? 1 : clamp(t / 2.6);
      rot += (dt || 0) * 0.025;
      const rad = d => R * Math.pow(d / D, 0.9), P = (a, r) => [cx + Math.cos(a + rot) * r, cy + Math.sin(a + rot) * r];
      const dx = px - cx, dy = py - cy, pr = Math.hypot(dx, dy);
      if (pr < R * 1.2 && pr > R * 0.12) {
        let ang = Math.atan2(dy, dx) - rot; ang = ((ang % 6.2832) + 6.2832) % 6.2832;
        hot = leaves.reduce((b, l) => Math.abs(l.a - ang) < Math.abs(b.a - ang) ? l : b, leaves[0]);
      } else if (t - auto > 2.2) { auto = t; hot = leaves[Math.floor(Math.random() * leaves.length)]; }
      const path = new Set(); for (let n = hot; n; n = n.parent) path.add(n);
      const lim = grow * D;
      for (const n of nodes) {
        if (!n.kids.length || n.d >= lim) continue;
        const r0 = rad(n.d), r1 = rad(n.d + 1), kids = n.kids;
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(1,1,1,0.2)';
        if (kids.length > 1) { ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.01, r0), kids[0].a + rot, kids[kids.length - 1].a + rot); ctx.stroke(); }
        for (const k of kids) {
          const f = clamp(lim - n.d), a = P(k.a, r0), b = P(k.a, r0 + (r1 - r0) * f), on = path.has(k);
          ctx.strokeStyle = on ? GOLD : 'rgba(1,1,1,0.2)'; ctx.lineWidth = on ? 2 : 1;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          if (on && r0 > 0) { ctx.beginPath(); ctx.arc(cx, cy, r0, Math.min(n.a, k.a) + rot, Math.max(n.a, k.a) + rot); ctx.stroke(); }
        }
      }
      if (grow >= 1) {
        for (const l of leaves) {
          const p = P(l.a, rad(D) + 5), on = l === hot;
          ctx.fillStyle = on ? GOLD : 'rgba(1,1,1,0.3)'; ctx.beginPath(); ctx.arc(p[0], p[1], on ? 4.5 : 1.5, 0, 6.2832); ctx.fill();
        }
        ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.textBaseline = 'middle';
        nodes.filter(n => n.d === 1).forEach((n, i) => {
          const a = n.a + rot, p = [cx + Math.cos(a) * (rad(D) + 22), cy + Math.sin(a) * (rad(D) + 22)];
          const on = hot && hot.clade === i;
          ctx.fillStyle = on ? INK : 'rgba(1,1,1,0.42)'; ctx.textAlign = Math.cos(a) >= 0 ? 'left' : 'right';
          if (!narrow || on) ctx.fillText((CL[i] || '').toUpperCase(), p[0], p[1]);
        });
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 6.2832); ctx.fill();
    });
  }

  /* Chain of custody: a dot travels the route and lights each step */
  $$('.es-chain').forEach(ch => {
    const steps = $$('li', ch), dot = $('.es-chain-dot', ch), fill = $('.es-chain-fill', ch);
    const vert = window.matchMedia('(max-width: 800px)');
    let hold = -1;
    steps.forEach((li, i) => { li.addEventListener('pointerenter', () => { hold = i; }); li.addEventListener('pointerleave', () => { hold = -1; }); });
    animate(ch, t => {
      const n = steps.length, k = hold >= 0 ? hold / (n - 1) : (reduce ? 1 : (t / 16) % 1.08);
      const p = clamp(k) * 100;
      if (vert.matches) { dot.style.top = p + '%'; dot.style.left = ''; fill.style.height = p + '%'; fill.style.width = ''; }
      else { dot.style.left = p + '%'; dot.style.top = ''; fill.style.width = p + '%'; fill.style.height = ''; }
      steps.forEach((li, i) => li.classList.toggle('on', i / (n - 1) <= clamp(k) + 0.001));
    });
  });

  /* Sticky image swap: the row in the middle of the screen (or under the pointer) picks the image */
  $$('.es-swap').forEach(sw => {
    const items = $$('.es-swap-item', sw), figs = $$('.es-swap-vis figure', sw), num = $('.es-swap-num', sw);
    const set = i => {
      items.forEach((o, k) => o.classList.toggle('on', k === i));
      figs.forEach((o, k) => o.classList.toggle('on', k === i));
      if (num) num.textContent = String(i + 1).padStart(2, '0');
    };
    set(0);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(items.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
    items.forEach((it, i) => { io.observe(it); it.addEventListener('pointerenter', () => set(i)); });
  });

  /* Tabs that advance on their own (Careers: how we work) */
  $$('.es-values').forEach(v => {
    const tabs = $$('.es-values-tabs button', v), panes = $$('[data-pane]', v), figs = $$('.es-values-img figure', v);
    let cur = 0, tStart = 0, manual = false;
    const set = i => {
      cur = i; tStart = clock;
      tabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); if (k !== i) $('i', b).style.transform = 'scaleX(0)'; });
      panes.forEach((p, k) => p.classList.toggle('on', k === i));
      figs.forEach((f, k) => f.classList.toggle('on', k === i));
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => { manual = true; set(i); $('i', b).style.transform = 'scaleX(1)'; }));
    set(0);
    animate(v, t => {
      if (manual) return;
      const k = (t - tStart) / 7;
      $('i', tabs[cur]).style.transform = 'scaleX(' + clamp(k) + ')';
      if (k >= 1) set((cur + 1) % tabs.length);
    });
  });

  /* Local clocks */
  const clocks = $$('[data-tz]');
  if (clocks.length) {
    const fmt = {};
    const tick = () => clocks.forEach(el => {
      const tz = el.dataset.tz;
      fmt[tz] = fmt[tz] || new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      el.textContent = fmt[tz].format(new Date());
    });
    tick(); setInterval(tick, 1000);
  }

  /* Mission cover: a field of species; only a handful have ever been studied */
  const field = $('#cover-field');
  if (field) {
    const c = canvas2d(field), named = JSON.parse(field.dataset.named || '[]');
    let pts = [], lastW = 0, lastH = 0, px = -1e4, py = -1e4;
    field.parentElement.addEventListener('pointermove', e => { const r = field.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
    field.parentElement.addEventListener('pointerleave', () => { px = py = -1e4; });
    const build = (w, h) => {
      pts = []; const gap = w < 800 ? 14 : 18;
      for (let y = gap; y < h; y += gap) for (let x = gap; x < w; x += gap) {
        const j = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, r = j - Math.floor(j);
        pts.push({ x: x + (r - 0.5) * 6, y: y + (((r * 7) % 1) - 0.5) * 6, r });
      }
      const zone = w < 800 ? pts.filter(p => p.x > w * 0.12 && p.x < w * 0.88 && p.y > h * 0.54 && p.y < h * 0.68) : pts.filter(p => (p.x > w * 0.5 && p.x < w * 0.68 && p.y > h * 0.2 && p.y < h * 0.56) || (p.x > w * 0.72 && p.x < w * 0.88 && p.y > h * 0.4 && p.y < h * 0.6));
      named.forEach((nm, i) => { const p = zone[Math.floor(((i * 0.618 + 0.13) % 1) * zone.length)]; if (p) p.name = nm; });
    };
    animate(field, t => {
      const { ctx, w, h } = c;
      if (w !== lastW || h !== lastH) { build(w, h); lastW = w; lastH = h; }
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        if (p.name) continue;
        const near = clamp(1 - Math.hypot(p.x - px, p.y - py) / 160), tw = 0.5 + 0.5 * Math.sin(t * 1.2 + p.r * 50);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.09 + near * 0.55 + tw * 0.05) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.1 + near * 1.4, 0, 6.2832); ctx.fill();
      }
      ctx.font = '500 11px ui-monospace, Menlo, monospace'; ctx.textBaseline = 'middle';
      pts.filter(p => p.name).forEach((p, i) => {
        const k = (t * 0.5 + i * 0.19) % 1;
        ctx.strokeStyle = 'rgba(244,185,66,' + ((1 - k) * 0.9) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 + k * 16, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 6.2832); ctx.fill();
        if (w > 700) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(p.name.toUpperCase(), p.x + 10, p.y); }
      });
    });
  }

  /* Species request form: builds an email, with a live ticket */
  const rq = $('#rq-form');
  if (rq) {
    const out = k => $('[data-rq="' + k + '"]'), chips = $('#rq-chips'), spIn = $('#rq-species-in');
    const species = [];
    const ref = 'ASP-RQ-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 900) + 100);
    $('#rq-ref').textContent = ref;
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const val = n => {
      const list = rq.querySelectorAll('[name="' + n + '"]');
      if (!list.length) return '';
      if (list[0].type === 'checkbox') return Array.from(list).filter(x => x.checked).map(x => x.value).join(', ');
      return (list[0].value || '').trim();
    };
    const drawChips = () => {
      chips.innerHTML = species.map((s, i) => '<span class="es-chip">' + esc(s) + '<button type="button" aria-label="Remove ' + esc(s) + '" data-i="' + i + '">×</button></span>').join('');
    };
    const F = { need: 'need', qty: 'qty', stage: 'stage', purpose: 'purpose', dest: 'dest', time: 'time' };
    const sync = () => {
      Object.keys(F).forEach(k => { const el = out(k), v = val(F[k]); if (el) { el.textContent = v || '—'; el.classList.toggle('set', !!v); } });
      const sp = out('species'); sp.textContent = species.join(', ') || '—'; sp.classList.toggle('set', species.length > 0);
      const who = [val('name'), val('org')].filter(Boolean).join(' · '), wo = out('who'); wo.textContent = who || '—'; wo.classList.toggle('set', !!who);
    };
    const add = s => { s = s.trim(); if (s && species.indexOf(s) < 0) { species.push(s); drawChips(); sync(); } };
    spIn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(spIn.value); spIn.value = ''; } });
    spIn.addEventListener('blur', () => { if (spIn.value.trim()) { add(spIn.value); spIn.value = ''; } });
    chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { species.splice(+b.dataset.i, 1); drawChips(); sync(); } });
    rq.addEventListener('input', sync); rq.addEventListener('change', sync); sync();
    $$('[data-request]').forEach(b => b.addEventListener('click', () => {
      add(b.dataset.request);
      rq.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }));
    rq.addEventListener('submit', e => {
      e.preventDefault();
      if (spIn.value.trim()) { add(spIn.value); spIn.value = ''; }
      const email = val('email'), err = $('#rq-err');
      const bad = !species.length ? 'Add at least one species.' : (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Enter a valid email address.' : '');
      err.textContent = bad; if (bad) return;
      const lines = ['Reference: ' + ref, 'Need: ' + (val('need') || '-'), 'Species: ' + species.join(', '), 'Quantity / sex ratio: ' + (val('qty') || '-'),
        'Life stage: ' + (val('stage') || '-'), 'Purpose: ' + (val('purpose') || '-'), 'Destination: ' + (val('dest') || '-'), 'Timeline: ' + (val('time') || '-'), '',
        'Name: ' + (val('name') || '-'), 'Organization: ' + (val('org') || '-'), 'Email: ' + email, '', val('notes')];
      location.href = 'mailto:business@asperitas.bio?subject=' + encodeURIComponent('Species request ' + ref) + '&body=' + encodeURIComponent(lines.join('\n'));
      $('#rq-done').hidden = false;
    });
  }

})();
