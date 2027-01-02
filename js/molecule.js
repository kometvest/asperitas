/* Backbone viewer for a real protein structure: drag to turn, auto-spin when idle.
   Coordinates come from a PDB entry, reduced to C-alpha traces plus the ligand atoms. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('canvas[data-mol]').forEach(cv => {
    const src = cv.dataset.mol;
    let data = null, rx = -0.35, ry = 0.6, vx = 0, vy = 0, drag = false, lx = 0, ly = 0, raf = 0, on = true;

    fetch(src).then(r => r.json()).then(d => { data = d; draw(); if (!reduce) loop(); }).catch(() => {});

    const dpr = () => Math.min(2, window.devicePixelRatio || 1);
    function size() {
      const r = cv.getBoundingClientRect(), k = dpr();
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
      return { w: r.width, h: r.height, k };
    }
    function rot(p) {
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy;
      const y = p[1] * cx - z * sx, z2 = p[1] * sx + z * cx;
      return [x, y, z2];
    }
    function draw() {
      if (!data) return;
      const { w, h, k } = size(), ctx = cv.getContext('2d');
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const s = Math.min(w, h) * 0.52, ox = w / 2, oy = h / 2;
      const P = p => { const q = rot(p); return [ox + q[0] * s, oy - q[1] * s, q[2]]; };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      data.chains.forEach((ch, ci) => {
        const pts = ch.map(P);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) > s * 0.22) continue;
          const d = (a[2] + b[2]) / 2;
          ctx.strokeStyle = `rgba(255,255,255,${(0.13 + (d + 1) * 0.3).toFixed(3)})`;
          ctx.lineWidth = 1.1 + (d + 1) * 0.9;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
      });
      const lg = data.ligand.map(a => P(a)).map((q, i) => [q[0], q[1], q[2], data.ligand[i][3]]);
      for (let i = 0; i < lg.length; i++) for (let j = i + 1; j < lg.length; j++) {
        const dx = lg[i][0] - lg[j][0], dy = lg[i][1] - lg[j][1];
        if (Math.hypot(dx, dy) > s * 0.05) continue;
        ctx.strokeStyle = 'rgba(244,185,66,0.75)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(lg[i][0], lg[i][1]); ctx.lineTo(lg[j][0], lg[j][1]); ctx.stroke();
      }
      lg.sort((a, b) => a[2] - b[2]).forEach(a => {
        ctx.fillStyle = a[3] === 'N' ? '#7fd4c1' : a[3] === 'CL' ? '#b6e07a' : '#f4b942';
        ctx.globalAlpha = 0.55 + (a[2] + 1) * 0.22;
        ctx.beginPath(); ctx.arc(a[0], a[1], 2.6 + (a[2] + 1) * 1.2, 0, 6.2832); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    function loop() {
      if (!drag) { ry += 0.0024 + vy; rx += vx; vx *= 0.93; vy *= 0.93; }
      rx = Math.max(-1.2, Math.min(1.2, rx));
      draw();
      raf = on ? requestAnimationFrame(loop) : 0;
    }
    cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = (e.clientX - lx) / 180, dy = (e.clientY - ly) / 180;
      ry += dx; rx += dy; vy = dx * 0.25; vx = dy * 0.25; lx = e.clientX; ly = e.clientY;
      rx = Math.max(-1.2, Math.min(1.2, rx)); draw();
    });
    const end = () => { drag = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    window.addEventListener('resize', draw);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        on = e.isIntersecting && !reduce;
        if (on && !raf) loop(); else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
      }), { threshold: 0.05 }).observe(cv);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; } else if (!document.hidden && on && !raf) loop(); });
  });
})();
