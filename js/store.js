/* Asperitas Store: reveal, filters, search, parallax and wait-list form. */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.st-r').forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 0.07 + 's';
    io.observe(el);
  });
  const hero = document.querySelector('.st-hero');
  requestAnimationFrame(() => hero && hero.classList.add('in'));

  // filters
  const cards = [...document.querySelectorAll('.st-card')];
  const btns = [...document.querySelectorAll('.st-filters button')];
  const empty = document.querySelector('.st-empty');
  let query = '';
  let cat = 'all';
  function apply() {
    let shown = 0;
    cards.forEach((c) => {
      const ok = (cat === 'all' || c.dataset.cat === cat) &&
        (!query || (c.dataset.name + ' ' + c.querySelector('h3').textContent).toLowerCase().includes(query));
      const was = !c.classList.contains('out');
      c.classList.toggle('out', !ok);
      if (ok) {
        shown++;
        if (!was || !reduce) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      }
    });
    if (empty) empty.hidden = shown > 0;
    btns.forEach((b) => {
      const on = b.dataset.filter === cat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
    });
    document.querySelectorAll('.st-nav-links a').forEach((a) => a.classList.toggle('on', a.dataset.jump === cat));
  }
  btns.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.filter; apply(); }));
  document.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', () => { cat = a.dataset.jump; apply(); }));

  // search
  const form = document.querySelector('.st-search');
  const input = form && form.querySelector('input');
  const openBtn = document.querySelector('[data-search]');
  if (form && openBtn) {
    openBtn.addEventListener('click', () => { form.classList.add('open'); input.focus(); });
    form.querySelector('[data-close]').addEventListener('click', () => {
      form.classList.remove('open'); input.value = ''; query = ''; apply();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('shop').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    input.addEventListener('input', () => { query = input.value.trim().toLowerCase(); apply(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && form.classList.contains('open')) form.querySelector('[data-close]').click();
    });
  }

  // parallax on the hero and the feature band
  if (!reduce) {
    const par = [
      [document.querySelector('.st-hero-img img'), 0.18],
      [document.querySelector('.st-feature-img img'), 0.14],
    ].filter((p) => p[0]);
    let tick = false;
    const run = () => {
      tick = false;
      const vh = window.innerHeight;
      par.forEach(([img, k]) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const y = (r.top + r.height / 2 - vh / 2) * -k;
        img.style.translate = `0 ${y - r.height * 0.05}px`;
      });
    };
    window.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  // wait-list: opens the visitor's email app with the request filled in
  const wl = document.getElementById('st-form');
  if (wl) {
    const msg = wl.querySelector('.st-form-msg');
    wl.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = wl.querySelector('input').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        msg.textContent = 'Please enter a valid email address.';
        msg.className = 'st-form-msg err';
        return;
      }
      const body = `Please let me know when the Asperitas Store opens.\n\nEmail: ${v}`;
      window.location.href = 'mailto:business@asperitas.bio?subject=' + encodeURIComponent('Store wait list') + '&body=' + encodeURIComponent(body);
      msg.textContent = 'Your email app should open with the request ready. Send it and you are on the list.';
      msg.className = 'st-form-msg ok';
    });
  }
})();
