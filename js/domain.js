/*
 * Domain pages (see css/domain.css): film reveal, capability tabs, accordion,
 * and the slow line graphics in the black cards. Graphics run only while on
 * screen, stop when the page's pause button is on, and draw a single still
 * frame when the visitor prefers reduced motion.
 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paused = () => document.body.classList.contains('es-paused');
  const GOLD = '244,185,66';
  const TAU = Math.PI * 2;

  /* ---------- film: inset frame opens to full width ---------- */
  const film = $('.dm-film-box');
  if (film) {
    const v = $('video', film), vb = $('.dm-vbtn', film);
    if (v && reduce) v.pause();
    if (vb && v) {
      const sync = () => { $('span', vb).className = v.paused ? 'i-play' : 'i-pause'; vb.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video'); };
      vb.addEventListener('click', () => { v.paused ? v.play() : v.pause(); sync(); });
      sync();
    }
    const onScroll = () => {
      const r = film.getBoundingClientRect(), vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
      film.style.setProperty('--p', (1 - Math.pow(1 - p, 3)).toFixed(4));
    };
    if (!reduce) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
  }

  /* ---------- capability tabs: advance on their own, stop once the visitor picks one ---------- */
  $$('.dm-cap').forEach(sec => {
    const tabs = $$('.dm-tab', sec), slides = $$('.dm-slide', sec);
    if (!tabs.length) return;
    const DUR = 7000;
    sec.style.setProperty('--dm-dur', DUR / 1000 + 's');
    let cur = 0, timer = 0, auto = !reduce, seen = false;
    const show = (i, fromUser) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === cur;
        t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on));
        if (on) { t.classList.add('rst'); void t.offsetWidth; t.classList.remove('rst'); }
      });
      slides.forEach((s, k) => s.classList.toggle('on', k === cur));
      if (fromUser) { auto = false; tabs.forEach(t => t.style.setProperty('--dm-dur', '0s')); }
      clearTimeout(timer);
      if (auto && seen) timer = setTimeout(() => { if (!paused()) show(cur + 1); else timer = setTimeout(() => show(cur), DUR); }, DUR);
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k, true)));
    sec.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { show(cur + (e.key === 'ArrowRight' ? 1 : -1), true); tabs[cur].focus(); }
    });
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !seen) { seen = true; show(0); } }), { threshold: 0.35 }).observe(sec);
    if (!auto) tabs.forEach(t => t.style.setProperty('--dm-dur', '0s'));
  });

  /* ---------- accordion ---------- */
  $$('.dm-acc-btn').forEach(b => b.addEventListener('click', () => {
    const row = b.closest('.dm-acc-row'), open = !row.classList.contains('open');
    row.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
  }));

  /* ---------- canvas registry ---------- */
  const items = [];
  const io = new IntersectionObserver(es => es.forEach(e => { e.target.__vis = e.isIntersecting; }), { rootMargin: '80px' });
  function add(cv, draw) {
    const ctx = cv.getContext('2d');
    const s = { cv, ctx, w: 0, h: 0, draw, seed: Math.random() * 100 };
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      s.w = r.width; s.h = r.height;
      cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
      paint(s, s.t || 2.5);
    };
    new ResizeObserver(fit).observe(cv);
    io.observe(cv);
    items.push(s);
    fit();
  }
  function paint(s, t) { s.t = t; s.ctx.clearRect(0, 0, s.w, s.h); if (s.w > 2 && s.h > 2) s.draw(s.ctx, s.w, s.h, t, s); }
  let clock = 2.5, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce && !paused()) {
      clock += dt;
      for (const s of items) if (s.cv.__vis) paint(s, clock);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const W = a => `rgba(255,255,255,${a})`, G = a => `rgba(${GOLD},${a})`;
  const rnd = seed => { let x = Math.sin(seed) * 10000; return x - Math.floor(x); };
  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  /* ---------- graphics ---------- */
  const GFX = {
    flow(c, w, h, t) {
      const n = 18;
      for (let i = 0; i < n; i++) {
        const y0 = h * (0.15 + 0.7 * i / (n - 1)), gold = i === 11;
        c.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = y0 + Math.sin(x * 0.012 + t * 0.6 + i * 0.5) * 7 * Math.sin(t * 0.25 + i) + Math.sin(x * 0.03 - t * 0.9 + i) * 2.5;
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = gold ? G(0.9) : W(0.16 + 0.22 * (i % 3 === 0));
        c.lineWidth = gold ? 1.4 : 1; c.stroke();
      }
    },
    converge(c, w, h, t, s) {
      const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
      for (let i = 0; i < 90; i++) {
        const a = rnd(i + s.seed) * TAU, sp = 0.05 + rnd(i * 3.1) * 0.06, ph = (t * sp + rnd(i * 7.7)) % 1;
        const r = R * (1 - ease(ph)) + 6, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const al = Math.sin(ph * Math.PI);
        c.fillStyle = i % 17 === 0 ? G(al) : W(al * 0.7);
        c.fillRect(x - 1, y - 1, 2, 2);
      }
      c.strokeStyle = W(0.35); c.beginPath(); c.arc(cx, cy, 14 + Math.sin(t * 1.2) * 2, 0, TAU); c.stroke();
      c.fillStyle = G(0.9); c.beginPath(); c.arc(cx, cy, 3, 0, TAU); c.fill();
    },
    helix(c, w, h, t) {
      const n = 34, cy = h / 2, A = Math.min(h * 0.28, 70);
      for (let i = 0; i < n; i++) {
        const x = w * (0.08 + 0.84 * i / (n - 1)), ph = i * 0.42 + t * 0.7;
        const y1 = cy + Math.sin(ph) * A, y2 = cy - Math.sin(ph) * A, z = Math.cos(ph);
        c.strokeStyle = W(0.12); c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke();
        c.fillStyle = z > 0 ? W(0.9) : W(0.35); c.beginPath(); c.arc(x, y1, z > 0 ? 2.6 : 1.8, 0, TAU); c.fill();
        c.fillStyle = z < 0 ? G(0.95) : G(0.4); c.beginPath(); c.arc(x, y2, z < 0 ? 2.6 : 1.8, 0, TAU); c.fill();
      }
    },
    mesh(c, w, h, t) {
      const cols = 16, rows = 11, pts = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1), v = j / (rows - 1);
        const dx = Math.sin(v * 3 + t * 0.7) * 6 * Math.sin(t * 0.3), dy = Math.sin(u * 4 + t * 0.9) * 5;
        pts.push([w * (0.08 + 0.84 * u) + dx, h * (0.12 + 0.76 * v) + dy]);
      }
      c.strokeStyle = W(0.22); c.lineWidth = 1; c.beginPath();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const p = pts[j * cols + i];
        if (i < cols - 1) { const q = pts[j * cols + i + 1]; c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
        if (j < rows - 1) { const q = pts[(j + 1) * cols + i]; c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
      }
      c.stroke();
      const k = Math.floor((t * 2) % (cols * rows));
      pts.forEach((p, i) => { c.fillStyle = i === k || i === (k + 61) % pts.length ? G(1) : W(0.5); c.fillRect(p[0] - 1, p[1] - 1, 2, 2); });
    },
    bloom(c, w, h, t) {
      const cx = w / 2, cy = h / 2, M = Math.min(w, h) * 0.46;
      for (let r = 0; r < 7; r++) {
        const ph = ((t * 0.12 + r / 7) % 1), rad = M * ph, n = Math.round(10 + rad * 0.5), al = Math.sin(ph * Math.PI);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + r;
          c.fillStyle = r === 3 ? G(al) : W(al * 0.7);
          c.fillRect(cx + Math.cos(a) * rad - 1, cy + Math.sin(a) * rad - 1, 2, 2);
        }
      }
    },
    wave(c, w, h, t) {
      c.strokeStyle = W(0.1);
      for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, h * i / 6); c.lineTo(w, h * i / 6); c.stroke(); }
      const f = x => h / 2 + Math.sin(x * 0.025 + t * 1.2) * h * 0.13 * (0.6 + 0.4 * Math.sin(x * 0.004 + t * 0.3)) + Math.sin(x * 0.11 - t * 2) * 3;
      c.beginPath(); for (let x = 0; x <= w; x += 3) { x ? c.lineTo(x, f(x)) : c.moveTo(x, f(x)); }
      c.strokeStyle = G(0.9); c.lineWidth = 1.4; c.stroke(); c.lineWidth = 1;
      const x = (t * 60) % w; c.fillStyle = W(1); c.beginPath(); c.arc(x, f(x), 3, 0, TAU); c.fill();
      c.strokeStyle = W(0.35); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    },
    glow(c, w, h, t) {
      const cx = w / 2, cy = h * 0.56, pulse = 0.75 + 0.25 * Math.sin(t * 0.9);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.42 * pulse);
      g.addColorStop(0, 'rgba(120,200,255,0.45)'); g.addColorStop(0.5, 'rgba(120,120,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32, L = Math.min(w, h) * (0.28 + 0.06 * Math.sin(i * 2));
        c.strokeStyle = W(0.55); c.beginPath(); c.moveTo(cx, cy + 40);
        c.quadraticCurveTo(cx + Math.cos(a) * L * 0.5, cy + Math.sin(a) * L * 0.5 + 10, cx + Math.cos(a) * L + Math.sin(t * 0.6 + i) * 3, cy + Math.sin(a) * L);
        c.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const ph = (t * (0.05 + rnd(i) * 0.05) + rnd(i * 9)) % 1;
        const x = cx + (rnd(i * 4) - 0.5) * w * 0.5 + Math.sin(t + i) * 4, y = cy + 20 - ph * h * 0.6;
        c.fillStyle = `rgba(160,210,255,${Math.sin(ph * Math.PI) * 0.8})`; c.fillRect(x, y, 1.6, 1.6);
      }
    },
    circuit(c, w, h, t, s) {
      if (!s.paths || s.pw !== w) {
        s.pw = w; s.paths = [];
        const rows = 7;
        for (let j = 0; j < rows; j++) {
          const y = h * (0.15 + 0.7 * j / (rows - 1)), pts = [[w * 0.06, y]];
          let x = w * 0.06, yy = y;
          while (x < w * 0.9) { x += w * (0.08 + rnd(j * 13 + x) * 0.12); pts.push([x, yy]); if (rnd(x + j) > 0.6) { yy += (rnd(x * 2) > 0.5 ? 1 : -1) * h * 0.06; pts.push([x, yy]); } }
          s.paths.push(pts);
        }
      }
      s.paths.forEach((pts, j) => {
        c.strokeStyle = W(0.22); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        pts.forEach(p => { c.fillStyle = W(0.5); c.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3); });
        let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
        let pos = ((t * 40 + j * 57) % L);
        for (let i = 0; i < seg.length; i++) {
          if (pos <= seg[i]) { const k = pos / seg[i], a = pts[i], b = pts[i + 1]; c.fillStyle = j % 3 === 0 ? G(1) : W(0.95); c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 2.4, 0, TAU); c.fill(); break; }
          pos -= seg[i];
        }
      });
    },
    spectrum(c, w, h, t) {
      const peak = 0.5 + 0.28 * Math.sin(t * 0.35), base = h * 0.82;
      c.strokeStyle = W(0.25); c.beginPath(); c.moveTo(w * 0.06, base); c.lineTo(w * 0.94, base); c.stroke();
      const grad = c.createLinearGradient(w * 0.06, 0, w * 0.94, 0);
      ['#6a5cff', '#3aa0ff', '#38d39f', '#f4d142', '#ff8a3a'].forEach((col, i) => grad.addColorStop(i / 4, col));
      c.beginPath(); c.moveTo(w * 0.06, base);
      for (let x = w * 0.06; x <= w * 0.94; x += 3) { const u = (x - w * 0.06) / (w * 0.88); c.lineTo(x, base - Math.exp(-Math.pow((u - peak) / 0.12, 2)) * h * 0.58); }
      c.lineTo(w * 0.94, base); c.closePath();
      c.globalAlpha = 0.35; c.fillStyle = grad; c.fill(); c.globalAlpha = 1; c.strokeStyle = grad; c.lineWidth = 1.5; c.stroke(); c.lineWidth = 1;
      const px = w * 0.06 + peak * w * 0.88; c.strokeStyle = W(0.5); c.setLineDash([3, 4]); c.beginPath(); c.moveTo(px, base); c.lineTo(px, h * 0.16); c.stroke(); c.setLineDash([]);
    },
    rings(c, w, h, t) {
      const cx = w / 2, cy = h / 2, M = Math.hypot(w, h) * 0.5;
      for (let i = 0; i < 6; i++) {
        const ph = (t * 0.1 + i / 6) % 1;
        c.strokeStyle = i === 2 ? G(1 - ph) : W((1 - ph) * 0.5);
        c.beginPath(); c.arc(cx, cy, ph * M, 0, TAU); c.stroke();
      }
      c.fillStyle = W(0.9); c.beginPath(); c.arc(cx, cy, 3, 0, TAU); c.fill();
    },
    grow(c, w, h, t) {
      const cyc = 14, ph = (t % cyc) / cyc, g = Math.min(1, ph / 0.7), fade = ph > 0.85 ? 1 - (ph - 0.85) / 0.15 : 1;
      const branch = (x, y, a, len, d, k) => {
        if (d > 6 || len < 4) return;
        const p = Math.min(1, Math.max(0, g * 7 - d));
        if (p <= 0) return;
        const x2 = x + Math.cos(a) * len * p, y2 = y + Math.sin(a) * len * p;
        c.strokeStyle = d === 3 && k % 2 ? G(fade) : W(0.6 * fade); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
        if (p >= 1) { branch(x2, y2, a - 0.42 - rnd(d + k) * 0.2, len * 0.72, d + 1, k * 2); branch(x2, y2, a + 0.38 + rnd(d * 3 + k) * 0.2, len * 0.7, d + 1, k * 2 + 1); }
      };
      c.strokeStyle = W(0.25); c.beginPath(); c.moveTo(w * 0.1, h * 0.86); c.lineTo(w * 0.9, h * 0.86); c.stroke();
      branch(w / 2, h * 0.86, -Math.PI / 2, h * 0.2, 0, 1);
    },
    lines(c, w, h, t) {
      const rows = 12, scan = ((t * 0.15) % 1) * rows;
      for (let j = 0; j < rows; j++) {
        const y = h * (0.12 + 0.76 * j / (rows - 1)); let x = w * 0.08;
        while (x < w * 0.9) {
          const len = 12 + rnd(j * 31 + x) * 46; if (x + len > w * 0.92) break;
          const hot = Math.abs(j - scan) < 0.6;
          c.fillStyle = hot ? (rnd(x + j) > 0.75 ? G(0.95) : W(0.85)) : W(0.2);
          c.fillRect(x, y - 2, len, 4); x += len + 7;
        }
      }
    },
    tags(c, w, h, t) {
      const rows = 7, k = Math.floor(t * 0.5);
      for (let j = 0; j < rows; j++) {
        const y = h * (0.16 + 0.68 * j / (rows - 1)); let x = w * 0.08, n = 0;
        while (x < w * 0.9) {
          const len = 16 + rnd(j * 17 + n) * 52; if (x + len > w * 0.92) break;
          const tagged = (j * 5 + n + k) % 7 === 0;
          if (tagged) { c.strokeStyle = (n + j) % 2 ? G(0.95) : W(0.9); c.strokeRect(x - 3, y - 7, len + 6, 14); c.fillStyle = W(0.9); }
          else c.fillStyle = W(0.22);
          c.fillRect(x, y - 2, len, 4); x += len + 12; n++;
        }
      }
    },
    graph(c, w, h, t, s) {
      if (!s.nodes || s.nw !== w) { s.nw = w; s.nodes = Array.from({ length: 26 }, (_, i) => [rnd(i * 3.3 + 1), rnd(i * 7.1 + 2), rnd(i * 5.5)]); }
      const P = s.nodes.map(([u, v, p]) => [w * (0.08 + 0.84 * u) + Math.sin(t * 0.4 + p * 9) * 6, h * (0.1 + 0.8 * v) + Math.cos(t * 0.35 + p * 7) * 6]);
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
        if (d < Math.min(w, h) * 0.3) { c.strokeStyle = W(0.18 * (1 - d / (Math.min(w, h) * 0.3))); c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[j][0], P[j][1]); c.stroke(); }
      }
      const hi = Math.floor(t * 0.6) % P.length;
      P.forEach((p, i) => { c.fillStyle = i === hi ? G(1) : W(0.75); c.beginPath(); c.arc(p[0], p[1], i === hi ? 3.5 : 2, 0, TAU); c.fill(); });
    },
    path(c, w, h, t) {
      const cols = 5, rows = 3, P = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) P.push([w * (0.14 + 0.72 * i / (cols - 1)), h * (0.22 + 0.56 * j / (rows - 1))]);
      const route = [0, 6, 2, 8, 14, 12, 10, 11, 7, 3, 4, 9, 13];
      const pos = (t * 0.9) % route.length, k = Math.floor(pos);
      c.strokeStyle = W(0.12); P.forEach((p, i) => P.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < w * 0.3) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); } }));
      c.strokeStyle = G(0.9); c.lineWidth = 1.4; c.beginPath();
      for (let i = 0; i <= k && i < route.length - 1; i++) {
        const a = P[route[i]], b = P[route[i + 1]], f = i === k ? pos - k : 1;
        if (i === 0) c.moveTo(a[0], a[1]);
        c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
      }
      c.stroke(); c.lineWidth = 1;
      P.forEach((p, i) => { const on = route.indexOf(i) > -1 && route.indexOf(i) <= k; c.fillStyle = on ? G(1) : W(0.6); c.beginPath(); c.arc(p[0], p[1], on ? 3.5 : 2.5, 0, TAU); c.fill(); });
    },
    bars(c, w, h, t) {
      const vals = [0.9, 0.58, 0.26];
      vals.forEach((v, i) => {
        const y = h * (0.28 + i * 0.22), m = v * (0.92 + 0.08 * Math.sin(t * 0.8 + i * 2));
        c.fillStyle = W(0.12); c.fillRect(w * 0.1, y, w * 0.8, 10);
        c.fillStyle = i === 0 ? G(0.95) : W(0.75 - i * 0.2); c.fillRect(w * 0.1, y, w * 0.8 * m, 10);
      });
    },
    sites(c, w, h, t) {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.34;
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + i * TAU / 3, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        c.strokeStyle = W(0.25); c.beginPath(); c.moveTo(x, y); c.lineTo(cx, cy); c.stroke();
        for (let k = 0; k < 9; k++) { c.fillStyle = W(0.55); c.fillRect(x - 10 + (k % 3) * 8, y - 10 + Math.floor(k / 3) * 8, 5, 5); }
        const ph = (t * 0.35 + i / 3) % 1, px = x + (cx - x) * ph, py = y + (cy - y) * ph;
        c.fillStyle = G(Math.sin(ph * Math.PI)); c.beginPath(); c.arc(px, py, 2.6, 0, TAU); c.fill();
      }
      c.strokeStyle = G(0.9); c.beginPath(); c.arc(cx, cy, 9 + Math.sin(t) * 1.5, 0, TAU); c.stroke();
    },
  };
  $$('canvas[data-dm-gfx]').forEach(cv => { const f = GFX[cv.dataset.dmGfx]; if (f) add(cv, f); });

  /* feature icons: a field of small chevrons that turn in slow waves */
  const ICON = (idx) => (c, w, h, t) => {
    const cols = 9, rows = 6, gx = w / (cols + 1), gy = h / (rows + 1), s = Math.min(gx, gy) * 0.28;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = gx * (i + 1), y = gy * (j + 1);
      let a;
      if (idx % 4 === 0) a = Math.sin(t * 0.8 - i * 0.5) * 0.9;
      else if (idx % 4 === 1) a = Math.atan2(h / 2 - y, w / 2 - x) + Math.sin(t * 0.6 + i + j) * 0.2;
      else if (idx % 4 === 2) a = t * 0.4 + (i + j) * 0.35;
      else a = Math.atan2(y - h / 2, x - w / 2) + Math.PI / 2 + Math.sin(t * 0.5) * 0.6;
      const hot = ((i + j * 2 + Math.floor(t * 0.7)) % 11) === 0;
      c.save(); c.translate(x, y); c.rotate(a);
      c.strokeStyle = hot ? G(1) : W(0.7); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-s, -s); c.lineTo(0, 0); c.lineTo(-s, s); c.stroke();
      c.restore();
    }
  };
  $$('canvas[data-dm-icon]').forEach(cv => add(cv, ICON(+cv.dataset.dmIcon)));
})();
