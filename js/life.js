/**
 * Asperitas — living hero fields. Fills every .bx-hero-field with something
 * that grows instead of a static pattern. data-bio picks the organism:
 *
 *   mycelium  hyphae branch in from the edges and lean toward the pointer;
 *             a click germinates new spores (default)
 *   roots     the same growth, drawn down from the top edge by gravity
 *   neural    sparser hyphae whose branch points become nodes that signal
 *             to each other (the AI page: biology becoming knowledge)
 *   cells     soft-membraned cells drift, crowd, and divide; the pointer
 *             pushes them aside
 *   plankton  drifting plankton that light up where the water is disturbed
 *             (by the pointer, or by a slow passing wave)
 *
 * Load after js/bx.js. It pauses while the hero is off screen or the tab is
 * hidden, and draws one still, fully grown frame for reduced motion.
 */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const v = (name, d) => css.getPropertyValue(name).trim() || d;
  const GOLD = v('--bx-point-rgb', '244, 185, 66');
  const BIO = v('--bx-bio-rgb', '143, 230, 196');
  const BONE = '236, 232, 220';
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  // One soft glow, pre-rendered per colour, then stamped wherever light is.
  const sprites = {};
  function sprite(c) {
    if (sprites[c]) return sprites[c];
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${c}, 1)`);
    gr.addColorStop(0.18, `rgba(${c}, 0.55)`);
    gr.addColorStop(0.5, `rgba(${c}, 0.12)`);
    gr.addColorStop(1, `rgba(${c}, 0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return (sprites[c] = s);
  }

  function Field(host) {
    const mode = host.dataset.bio || 'mycelium';
    const hero = host.closest('.bx-hero') || host.parentElement;
    const trail = document.createElement('canvas');
    const glow = document.createElement('canvas');
    trail.className = 'lf-trail';
    glow.className = 'lf-glow';
    host.append(trail, glow);
    const tc = trail.getContext('2d');
    const gc = glow.getContext('2d');
    const ptr = { x: -1e4, y: -1e4, on: false, last: 0 };
    let W = 0, H = 0, sim = null, t = 0;

    function stamp(c, x, y, size, alpha) {
      if (alpha <= 0.01) return;
      gc.globalAlpha = Math.min(1, alpha);
      gc.drawImage(sprite(c), x - size / 2, y - size / 2, size, size);
    }

    /* ---------- Hyphae: mycelium, roots, neural ---------- */
    function hyphae(kind) {
      const tips = [], nodes = [], signals = [];
      const neural = kind === 'neural', roots = kind === 'roots';
      const MAX = neural ? 150 : 280;
      let phase = 'grow', clock = 0;

      function spawn(x, y, a, gen) {
        if (tips.length >= MAX) return;
        const r = Math.random();
        tips.push({
          x, y, a, gen,
          life: (roots ? rand(0.3, 0.9) * H / 1.5 : rand(180, 460)) * Math.pow(roots ? 0.82 : 0.78, gen),
          w: Math.max(0.35, (roots ? 1.9 : 1.5) - gen * 0.26),
          c: r < 0.16 ? GOLD : r < 0.42 ? BIO : BONE
        });
      }
      function seed() {
        if (roots) {
          const n = Math.max(5, Math.round(W / 220));
          for (let i = 0; i < n; i++) spawn((i + rand(0.2, 0.8)) / n * W, -6, Math.PI / 2 + rand(-0.35, 0.35), 0);
          return;
        }
        const n = neural ? 7 : Math.max(8, Math.round((W + H) / 260));
        for (let i = 0; i < n; i++) {
          const e = i % 4;
          if (e === 0) spawn(rand(0, W), -6, Math.PI / 2 + rand(-0.6, 0.6), 0);
          else if (e === 1) spawn(W + 6, rand(0, H), Math.PI + rand(-0.6, 0.6), 0);
          else if (e === 2) spawn(rand(0, W), H + 6, -Math.PI / 2 + rand(-0.6, 0.6), 0);
          else spawn(-6, rand(0, H), rand(-0.6, 0.6), 0);
        }
      }
      function germinate(x, y, n) {
        for (let i = 0; i < n; i++) spawn(x, y, rand(0, TAU), 1);
        if (neural) nodes.push({ x, y, ph: rand(0, TAU), r: 3.2 });
      }

      return {
        init() { tc.clearRect(0, 0, W, H); tips.length = nodes.length = signals.length = 0; phase = 'grow'; clock = 0; seed(); },
        germinate,
        step() {
          clock++;
          if (phase === 'fade') {
            tc.globalCompositeOperation = 'destination-out';
            tc.fillStyle = 'rgba(0, 0, 0, 0.035)';
            tc.fillRect(0, 0, W, H);
            tc.globalCompositeOperation = 'source-over';
            for (const n of nodes) n.r *= 0.97;
            if (clock > 150) this.init();
            return;
          }
          const len = neural ? 2.1 : roots ? 1.5 : 1.4;
          tc.lineCap = 'round';
          for (let i = tips.length - 1; i >= 0; i--) {
            const p = tips[i];
            const ox = p.x, oy = p.y;
            p.a += rand(-0.2, 0.2);
            if (roots) p.a += angDiff(p.a, Math.PI / 2) * 0.035;
            if (ptr.on) {
              const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy);
              if (d < 340) p.a += angDiff(p.a, Math.atan2(dy, dx)) * 0.06 * (1 - d / 340);
            }
            p.x += Math.cos(p.a) * len;
            p.y += Math.sin(p.a) * len;
            p.life--;
            tc.strokeStyle = `rgba(${p.c}, ${p.c === BONE ? 0.26 : 0.42})`;
            tc.lineWidth = p.w;
            tc.beginPath();
            tc.moveTo(ox, oy);
            tc.lineTo(p.x, p.y);
            tc.stroke();
            if (p.gen < 6 && Math.random() < (roots ? 0.017 : neural ? 0.011 : 0.013)) {
              spawn(p.x, p.y, p.a + (Math.random() < 0.5 ? -1 : 1) * rand(0.35, 0.95), p.gen + 1);
              if (neural) nodes.push({ x: p.x, y: p.y, ph: rand(0, TAU), r: rand(1.6, 3) });
            }
            const out = p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30;
            if (out || p.life <= 0) {
              if (neural && !out) nodes.push({ x: p.x, y: p.y, ph: rand(0, TAU), r: rand(1.4, 2.4) });
              tips.splice(i, 1);
            }
          }
          if (neural && nodes.length > 4 && Math.random() < 0.08) {
            const a = nodes[(Math.random() * nodes.length) | 0];
            let best = null, bd = 1e9;
            for (let k = 0; k < 12; k++) {
              const b = nodes[(Math.random() * nodes.length) | 0];
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              if (b !== a && d > 40 && d < 220 && d < bd) { bd = d; best = b; }
            }
            if (best) signals.push({ a, b: best, k: 0 });
          }
          if (!tips.length && phase === 'grow') { phase = 'hold'; clock = 0; }
          if (phase === 'hold' && clock > 420) { phase = 'fade'; clock = 0; }
        },
        draw() {
          for (const p of tips) {
            stamp(p.c === BONE ? GOLD : p.c, p.x, p.y, neural ? 22 : 16, 0.55);
          }
          if (neural) {
            for (const n of nodes) stamp(GOLD, n.x, n.y, n.r * 9, 0.22 + 0.2 * Math.sin(t * 2.2 + n.ph));
            gc.globalAlpha = 1;
            for (let i = signals.length - 1; i >= 0; i--) {
              const s = signals[i];
              s.k += 0.018;
              const x = s.a.x + (s.b.x - s.a.x) * s.k, y = s.a.y + (s.b.y - s.a.y) * s.k;
              gc.strokeStyle = `rgba(${BIO}, ${0.16 * Math.sin(Math.PI * Math.min(1, s.k))})`;
              gc.lineWidth = 0.8;
              gc.beginPath();
              gc.moveTo(s.a.x, s.a.y);
              gc.lineTo(s.b.x, s.b.y);
              gc.stroke();
              stamp(BIO, x, y, 18, 0.9);
              if (s.k >= 1) signals.splice(i, 1);
            }
          }
        }
      };
    }

    /* ---------- Cells ---------- */
    function cells() {
      const list = [];
      let cap = 0;
      const make = (x, y, r) => ({
        x, y, r, rt: rand(26, 58), vx: rand(-0.2, 0.2), vy: rand(-0.2, 0.2),
        p1: rand(0, TAU), p2: rand(0, TAU), nx: rand(-0.25, 0.25), ny: rand(-0.25, 0.25),
        org: Array.from({ length: 4 }, () => [rand(0, TAU), rand(0.35, 0.75)])
      });
      function divide(c) {
        if (list.length >= cap) return;
        const a = rand(0, TAU), r = c.r * 0.72;
        const d = make(c.x + Math.cos(a) * r * 0.5, c.y + Math.sin(a) * r * 0.5, r);
        c.r = r;
        c.x -= Math.cos(a) * r * 0.5;
        c.y -= Math.sin(a) * r * 0.5;
        c.vx -= Math.cos(a) * 0.4; c.vy -= Math.sin(a) * 0.4;
        d.vx += Math.cos(a) * 0.4; d.vy += Math.sin(a) * 0.4;
        list.push(d);
      }
      return {
        init() {
          list.length = 0;
          cap = Math.max(16, Math.min(44, Math.round(W * H / 30000)));
          const n = Math.round(cap * 0.6);
          for (let i = 0; i < n; i++) { const c = make(rand(0, W), rand(0, H), 0); c.r = c.rt * rand(0.6, 1); list.push(c); }
        },
        germinate(x, y) {
          for (const c of list) if (Math.hypot(c.x - x, c.y - y) < c.r) { divide(c); return; }
          if (list.length < cap) list.push(make(x, y, 4));
        },
        step() {
          for (let i = 0; i < list.length; i++) {
            const a = list[i];
            for (let j = i + 1; j < list.length; j++) {
              const b = list[j];
              const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r + 8;
              if (d < m) {
                const f = (m - d) / m * 0.08;
                a.vx -= dx / d * f; a.vy -= dy / d * f;
                b.vx += dx / d * f; b.vy += dy / d * f;
              }
            }
            if (ptr.on) {
              const dx = a.x - ptr.x, dy = a.y - ptr.y, d = Math.hypot(dx, dy) || 1;
              if (d < 170) { a.vx += dx / d * 0.12 * (1 - d / 170); a.vy += dy / d * 0.12 * (1 - d / 170); }
            }
            a.vx += rand(-0.02, 0.02); a.vy += rand(-0.02, 0.02);
            a.vx *= 0.96; a.vy *= 0.96;
            a.x += a.vx; a.y += a.vy;
            const pad = a.r;
            if (a.x < -pad) a.x = W + pad; else if (a.x > W + pad) a.x = -pad;
            if (a.y < -pad) a.y = H + pad; else if (a.y > H + pad) a.y = -pad;
            a.r += (a.rt - a.r) * 0.004;
            if (a.r > a.rt * 0.94 && Math.random() < 0.0012) divide(a);
          }
          // Keep the dish from filling up: the oldest give way.
          if (list.length >= cap && Math.random() < 0.004) list.shift();
        },
        draw() {
          tc.clearRect(0, 0, W, H);
          for (const c of list) {
            const N = 44;
            tc.beginPath();
            for (let k = 0; k <= N; k++) {
              const th = k / N * TAU;
              const rr = c.r * (1 + 0.05 * Math.sin(3 * th + c.p1 + t * 0.9) + 0.03 * Math.sin(5 * th - t * 1.3 + c.p2));
              const x = c.x + Math.cos(th) * rr, y = c.y + Math.sin(th) * rr;
              k ? tc.lineTo(x, y) : tc.moveTo(x, y);
            }
            tc.fillStyle = `rgba(${BIO}, 0.035)`;
            tc.fill();
            tc.strokeStyle = `rgba(${BONE}, 0.3)`;
            tc.lineWidth = 1;
            tc.stroke();
            tc.strokeStyle = `rgba(${BONE}, 0.08)`;
            tc.beginPath();
            tc.arc(c.x, c.y, c.r * 0.86, 0, TAU);
            tc.stroke();
            const nx = c.x + c.nx * c.r, ny = c.y + c.ny * c.r, nr = c.r * 0.3;
            tc.fillStyle = `rgba(${GOLD}, 0.12)`;
            tc.strokeStyle = `rgba(${GOLD}, 0.45)`;
            tc.beginPath();
            tc.arc(nx, ny, nr, 0, TAU);
            tc.fill();
            tc.stroke();
            tc.fillStyle = `rgba(${BONE}, 0.35)`;
            for (const [a, d] of c.org) {
              tc.beginPath();
              tc.arc(c.x + Math.cos(a + t * 0.1) * c.r * d, c.y + Math.sin(a + t * 0.1) * c.r * d, 1.3, 0, TAU);
              tc.fill();
            }
            stamp(GOLD, nx, ny, nr * 5, 0.25);
          }
        }
      };
    }

    /* ---------- Plankton ---------- */
    function plankton() {
      const list = [];
      return {
        init() {
          list.length = 0;
          const n = Math.max(200, Math.min(650, Math.round(W * H / 2600)));
          for (let i = 0; i < n; i++) list.push({ x: rand(0, W), y: rand(0, H), z: rand(0.3, 1), ph: rand(0, TAU), lum: 0, c: Math.random() < 0.8 ? BIO : GOLD });
        },
        germinate(x, y) {
          for (const p of list) if (Math.hypot(p.x - x, p.y - y) < 220) p.lum = 1;
        },
        step() {
          // With no pointer, a slow wave passes through and sets the water alight.
          const wave = ptr.on ? null : ((t * 0.11) % 1.5 - 0.25) * W;
          for (const p of list) {
            p.x += (Math.sin(p.y * 0.004 + t * 0.25 + p.ph) * 0.35 + 0.12) * p.z;
            p.y += (Math.cos(p.x * 0.003 + t * 0.2) * 0.25 - 0.12) * p.z;
            if (p.x > W + 10) p.x = -10; else if (p.x < -10) p.x = W + 10;
            if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
            if (ptr.on) {
              const d = Math.hypot(p.x - ptr.x, p.y - ptr.y);
              if (d < 130) p.lum = Math.max(p.lum, 1 - d / 160);
            } else if (wave !== null) {
              const wx = wave + Math.sin(p.y * 0.012 + t * 0.6) * 60;
              if (Math.abs(p.x - wx) < 26) p.lum = Math.max(p.lum, 0.6 + 0.4 * p.z);
            }
            if (Math.random() < 0.0004) p.lum = Math.max(p.lum, 0.6);
            p.lum *= 0.988;
          }
        },
        draw() {
          tc.clearRect(0, 0, W, H);
          for (const p of list) {
            tc.fillStyle = `rgba(${BONE}, ${0.12 + 0.2 * p.z})`;
            tc.beginPath();
            tc.arc(p.x, p.y, 0.6 + p.z, 0, TAU);
            tc.fill();
            if (p.lum > 0.02) stamp(p.c, p.x, p.y, 14 + 44 * p.z * p.lum, p.lum);
          }
        }
      };
    }

    const MODES = {
      mycelium: () => hyphae('mycelium'),
      roots: () => hyphae('roots'),
      neural: () => hyphae('neural'),
      cells,
      plankton
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = host.clientWidth, h = host.clientHeight;
      if (w === W && h === H && sim) return;
      W = w; H = h;
      [trail, glow].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      tc.setTransform(dpr, 0, 0, dpr, 0, 0);
      gc.setTransform(dpr, 0, 0, dpr, 0, 0);
      sim = (MODES[mode] || MODES.mycelium)();
      sim.init();
      if (reduce) still();
    }
    function frame() {
      gc.clearRect(0, 0, W, H);
      sim.draw();
      gc.globalAlpha = 1;
    }
    // Reduced motion: grow it out of sight, then show one finished frame.
    function still() {
      for (let i = 0; i < 700; i++) { t += 1 / 60; sim.step(); }
      frame();
    }

    hero.addEventListener('pointermove', e => {
      const r = host.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      ptr.on = true;
      const now = performance.now();
      if (mode !== 'cells' && mode !== 'plankton' && now - ptr.last > 700) {
        ptr.last = now;
        if (Math.random() < 0.5) sim.germinate(ptr.x, ptr.y, 1);
      }
    });
    hero.addEventListener('pointerleave', () => { ptr.on = false; });
    hero.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      const r = host.getBoundingClientRect();
      sim.germinate(e.clientX - r.left, e.clientY - r.top, 5);
      if (reduce) frame();
    });

    resize();
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 150); });
    if (reduce) return;
    (function loop() {
      requestAnimationFrame(loop);
      if (document.hidden || window.scrollY > window.innerHeight * 1.05) return;
      t += 1 / 60;
      sim.step();
      frame();
    })();
  }

  function boot() { document.querySelectorAll('.bx-hero-field').forEach(Field); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
