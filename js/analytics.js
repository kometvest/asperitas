/**
 * Asperitas — visitor analytics with cookie consent.
 *
 * Microsoft Clarity (heatmaps of where people click and scroll, and where they
 * leave) loads only after the visitor accepts analytics cookies. On a first
 * visit a small banner asks; the choice is kept in localStorage for a year.
 * Anything with [data-cookie-settings] (footer, privacy policy) reopens it.
 *
 * Loaded in <head> on every page. Project ID from clarity.microsoft.com;
 * disclosed in privacy-policy.html (section 3). Nothing loads on localhost,
 * so local testing does not pollute the data (the banner still shows).
 */
(function () {
  'use strict';
  var CLARITY_ID = 'zy6tufdd3m';
  var KEY = 'asperitas-consent';      // { v: 'granted' | 'denied', t: timestamp }
  var MAX_AGE = 365 * 24 * 3600 * 1000;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:';

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && (c.v === 'granted' || c.v === 'denied') && Date.now() - c.t < MAX_AGE) return c.v;
    } catch (e) { /* storage blocked or bad JSON: ask again */ }
    return null;
  }
  function save(v) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) { /* private mode */ }
  }

  var loaded = false;
  function loadClarity() {
    if (loaded || local || !CLARITY_ID) return;
    loaded = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
    window.clarity('consent');
  }
  // Withdrawing consent: tell Clarity to stop and clear its cookies.
  function stopClarity() {
    if (loaded && typeof window.clarity === 'function') window.clarity('consent', false);
  }

  var CSS = '' +
    '.ck{position:fixed;left:24px;bottom:24px;z-index:99990;width:min(400px,calc(100vw - 32px));' +
    'padding:22px 22px 20px;background:#0c0c0c;color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:14px;' +
    'box-shadow:0 24px 60px rgba(0,0,0,.45);font-family:"Helvetica Now Text","Helvetica Neue",Helvetica,Arial,sans-serif;' +
    'opacity:0;transform:translateY(16px);transition:opacity .45s ease,transform .7s cubic-bezier(.19,1,.22,1);}' +
    '.ck.on{opacity:1;transform:none;}' +
    '.ck-k{display:block;margin-bottom:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;' +
    'font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#f4b942;}' +
    '.ck p{margin:0;font-size:14px;line-height:1.55;color:rgba(255,255,255,.78);}' +
    '.ck p a{color:#fff;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(255,255,255,.4);}' +
    '.ck p a:hover{text-decoration-color:#f4b942;}' +
    '.ck-row{display:flex;gap:10px;margin-top:18px;}' +
    '.ck-row button{flex:1;padding:12px 16px;border-radius:999px;font-weight:600;font-size:13px;line-height:1;font-family:inherit;cursor:pointer;' +
    'transition:background .25s ease,color .25s ease,border-color .25s ease;}' +
    '.ck-no{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.3);}' +
    '.ck-no:hover{border-color:#fff;}' +
    '.ck-yes{background:#fff;color:#0a0a0a;border:1px solid #fff;}' +
    '.ck-yes:hover{background:#f4b942;border-color:#f4b942;}' +
    '.ck button:focus-visible{outline:2px solid #f4b942;outline-offset:2px;}' +
    'button[data-cookie-settings]{background:none;border:0;padding:0;cursor:pointer;font:inherit;}' +
    '.footer-legal-links button[data-cookie-settings]{font-size:13px;line-height:inherit;color:rgba(255,255,255,.55);transition:color .2s ease;}' +
    '.footer-legal-links button[data-cookie-settings]:hover{color:#fff;}' +
    '@media (max-width:560px){.ck{left:16px;bottom:16px;}}' +
    '@media (prefers-reduced-motion:reduce){.ck{transition:opacity .3s ease;transform:none;}}';

  var el = null;
  function close() {
    if (!el) return;
    var node = el; el = null;
    node.classList.remove('on');
    setTimeout(function () { node.remove(); }, 500);
  }
  function choose(v) {
    save(v);
    if (v === 'granted') loadClarity(); else stopClarity();
    close();
  }
  // Styles go in on every page, not only when the banner opens, so the footer's
  // "Cookie Settings" button is styled even after a choice has been made.
  function addCss() {
    if (document.getElementById('ck-css')) return;
    var st = document.createElement('style');
    st.id = 'ck-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function open() {
    if (el) return;
    addCss();
    el = document.createElement('div');
    el.className = 'ck';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'Cookie consent');
    el.innerHTML =
      '<span class="ck-k">Cookies</span>' +
      '<p>We use analytics cookies to see how people use this site, so we can improve it. ' +
      'Nothing is used for advertising. <a href="privacy-policy.html#cookies">Privacy Policy</a></p>' +
      '<div class="ck-row"><button class="ck-no" type="button">Decline</button>' +
      '<button class="ck-yes" type="button">Accept</button></div>';
    el.querySelector('.ck-no').addEventListener('click', function () { choose('denied'); });
    el.querySelector('.ck-yes').addEventListener('click', function () { choose('granted'); });
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.classList.add('on'); }); });
  }

  window.AsperitasConsent = { open: open };

  var choice = read();
  if (choice === 'granted') loadClarity();

  function ready() {
    addCss();
    // Every "Cookie settings" control on the page reopens the banner.
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookie-settings]');
      if (!t) return;
      e.preventDefault();
      open();
    });
    // Ask once the page has settled, so it does not compete with the intro.
    if (!choice) setTimeout(open, 1400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
