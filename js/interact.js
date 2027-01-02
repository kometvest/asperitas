/* Shared micro-interactions: magnetic buttons, pointer light on cards,
   photo drift, image wipes and caption reveals. Uses the individual
   `translate` / `scale` properties so it never overrides existing transforms. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const css = `
  .ix-mag { transition: translate 0.5s cubic-bezier(0.19, 1, 0.22, 1); }
  .ix-sheen { position: absolute; inset: 0; z-index: 1; pointer-events: none; border-radius: inherit; opacity: 0; transition: opacity 0.5s ease;
    background: radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), var(--ix-c, rgba(255, 255, 255, 0.13)), transparent 60%); }
  .ix-lit:hover > .ix-sheen { opacity: 1; }
  .ix-zoom img { transition: scale 1.2s cubic-bezier(0.19, 1, 0.22, 1), translate 1.2s cubic-bezier(0.19, 1, 0.22, 1); }
  .ix-zoom:hover img { scale: 1.045; }
  .ix-wipe { clip-path: inset(0 0 100% 0); transition: clip-path 1.2s cubic-bezier(0.77, 0, 0.18, 1); }
  .ix-wipe.ix-in { clip-path: inset(0 0 0 0); }
  .ix-cap { opacity: 0; translate: 0 10px; transition: opacity 0.8s ease 0.25s, translate 0.8s cubic-bezier(0.19, 1, 0.22, 1) 0.25s; }
  .ix-cap.ix-in { opacity: 1; translate: 0 0; }
  .ix-drift img, img.ix-drift { transition: translate 1.6s cubic-bezier(0.19, 1, 0.22, 1); }
  @media print { .ix-wipe, .ix-cap { clip-path: none; opacity: 1; translate: none; } }`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* Magnetic buttons: they lean a few pixels toward the pointer */
  if (fine && !reduce) {
    $$('.es-btn, .dm-discover, .rs-btn, .ca-btn, .ca-team a, .st-btn, .ar-share button, .ar-share a, .es-more').forEach(el => {
      el.classList.add('ix-mag');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * Math.min(14, r.width * 0.08);
        const y = ((e.clientY - r.top) / r.height - 0.5) * Math.min(10, r.height * 0.2);
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* Pointer light: a soft glow follows the pointer across cards */
  const lum = c => { const m = c.match(/\d+(\.\d+)?/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
  const bgOf = el => { for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const l = lum(getComputedStyle(n).backgroundColor); if (l !== null) return l; } return 1; };
  if (fine && !reduce) {
    $$('.dt-card, .dt-feat, .ai-duo-card, .es-card, .es-lineage, .es-office, .es-product, .es-swap-item, .st-cat-tile, .st-tile, .dm-slide, .ld-card, .ca-team a').forEach(el => {
      el.classList.add('ix-lit');
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      const sh = document.createElement('span');
      sh.className = 'ix-sheen';
      sh.setAttribute('aria-hidden', 'true');
      if (bgOf(el) > 0.55) sh.style.setProperty('--ix-c', 'rgba(244, 185, 66, 0.16)');
      el.appendChild(sh);
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      });
    });
  }

  /* Photos in cards zoom in slightly on hover */
  $$('.es-lineage, .es-office, .es-tl-item, .es-card, .dt-card, .ar-img, .es-swap-vis, .nr-row-img, .dm-slide, .dm-prog, .dt-plat-img, .es-product').forEach(el => { if (el.querySelector('img')) el.classList.add('ix-zoom'); });

  /* Large photos drift gently with the pointer */
  if (fine && !reduce) {
    $$('.ix-pointer, .es-fig .es-media, .dt-figure, .ar-hero-img, .dm-prog-media, .dt-plat-img').forEach(box => {
      const img = box.querySelector('img');
      if (!img) return;
      img.classList.add('ix-drift');
      const amt = box.classList.contains('ix-pointer') ? 22 : 12;
      box.addEventListener('pointermove', e => {
        const r = box.getBoundingClientRect();
        img.style.translate = `${(((e.clientX - r.left) / r.width) - 0.5) * -amt}px ${(((e.clientY - r.top) / r.height) - 0.5) * -amt * 0.6}px`;
      });
      box.addEventListener('pointerleave', () => { img.style.translate = ''; });
    });
  }

  /* Images wipe open and captions rise as they enter the screen */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ix-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    const vh = window.innerHeight;
    $$('.es-fig .es-media, .dt-figure > img, .dt-figure .dt-fig-img, .ar-img, .dm-prog-media, .dt-plat-img, .es-media').forEach(el => {
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add('ix-wipe'); io.observe(el);
    });
    $$('.es-cap, .dt-figure figcaption, .ar-img figcaption, .es-fig figcaption').forEach(el => {
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add('ix-cap'); io.observe(el);
    });
  }
})();
