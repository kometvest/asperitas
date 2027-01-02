/**
 * Asperitas — visitor analytics with cookie consent.
 *
 * Microsoft Clarity (heatmaps of where people click and scroll, and where they
 * leave) loads only after the visitor accepts analytics cookies. Every first
 * visit gets a small specimen-label card bottom left (Accept / Decline / Settings);
 * the choice is kept in localStorage for a year.
 * Anything with [data-cookie-settings] (footer, privacy policy) reopens it.
 *
 * Loaded in <head> on every page. Project ID from clarity.microsoft.com;
 * disclosed in privacy-policy.html (section 3). Nothing loads on localhost,
 * so local testing does not pollute the data (the banner still shows).
 */
(function () {
  'use strict';
  var CLARITY_ID = 'zy6tufdd3m';
  var KEY = 'asperitas-consent-v2';   // { v: 'granted' | 'denied', t: timestamp }; v2 asks everyone once more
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

  var F = 'Helvetica,Arial,sans-serif', M = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  var CSS = '' +
    '.ck{position:fixed;left:24px;bottom:24px;z-index:99990;width:min(440px,calc(100vw - 48px));background:#f1f0ea;color:#010101;' +
    'border:1px solid #010101;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:' + F + ';' +
    'opacity:0;transform:translateY(40px) rotate(-1.5deg);transform-origin:0 100%;' +
    'transition:opacity .6s ease,transform .9s cubic-bezier(.19,1,.22,1);}' +
    '.ck.on{opacity:1;transform:none;}' +
    '.ck-top{display:flex;justify-content:space-between;gap:12px;padding:10px 14px;border-bottom:1px solid #010101;' +
    'font:500 10px/1.2 ' + M + ';letter-spacing:.08em;text-transform:uppercase;}' +
    '.ck-top b{font-weight:500;color:#8a6a1c;}' +
    '.ck-body{display:grid;grid-template-columns:64px minmax(0,1fr);gap:16px;padding:18px 14px 16px;}' +
    '.ck-fern{width:64px;height:96px;}' +
    '.ck-fern path{fill:none;stroke:#010101;stroke-width:1;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;' +
    'transition:stroke-dashoffset 1.6s cubic-bezier(.65,0,.35,1);}' +
    '.ck.on .ck-fern path{stroke-dashoffset:0;}' +
    '.ck-fern path:nth-child(n+2){transition-delay:.35s;}' +
    '.ck-fern path:nth-child(n+6){transition-delay:.6s;}' +
    '.ck h2{margin:0;font-size:20px;font-weight:700;letter-spacing:-.02em;line-height:1.15;color:#010101;}' +
    '.ck p{margin:8px 0 0;font-size:13.5px;line-height:1.5;color:rgba(1,1,1,.72);}' +
    '.ck p a{color:#010101;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(1,1,1,.35);}' +
    '.ck p a:hover{text-decoration-color:#010101;}' +
    '.ck-data{margin:0 14px;border-top:1px solid #010101;}' +
    '.ck-data div{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;padding:7px 0;border-bottom:1px dashed rgba(1,1,1,.35);font-size:12.5px;}' +
    '.ck-data dt{font:500 10px/1.6 ' + M + ';letter-spacing:.06em;text-transform:uppercase;color:rgba(1,1,1,.6);}' +
    '.ck-data dd{margin:0;}' +
    '.ck-row{display:flex;gap:8px;align-items:center;padding:14px;}' +
    '.ck-row button,.ck-save button{height:40px;padding:0 18px;border-radius:0;font:600 12px/1 ' + F + ';letter-spacing:.06em;' +
    'text-transform:uppercase;cursor:pointer;transition:background .25s ease,color .25s ease,border-color .25s ease;}' +
    '.ck-set{margin-right:auto;background:none;border:0;color:#010101;padding:0 2px!important;}' +
    '.ck-set span{display:inline-block;margin-left:8px;transition:transform .4s cubic-bezier(.19,1,.22,1);}' +
    '.ck.open .ck-set span{transform:rotate(45deg);}' +
    '.ck-no{background:transparent;color:#010101;border:1px solid #010101;}' +
    '.ck-no:hover{background:#010101;color:#f1f0ea;}' +
    '.ck-yes{background:#010101;color:#f1f0ea;border:1px solid #010101;}' +
    '.ck-yes:hover{background:#f4b942;border-color:#f4b942;color:#010101;}' +
    '.ck-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .6s cubic-bezier(.19,1,.22,1);}' +
    '.ck.open .ck-panel{grid-template-rows:1fr;}' +
    '.ck-panel>div{overflow:hidden;}' +
    '.ck-opts{margin:0 14px;border-top:1px solid #010101;}' +
    '.ck-opt{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:12px 0;border-bottom:1px dashed rgba(1,1,1,.35);}' +
    '.ck-opt b{display:block;font-size:13.5px;font-weight:600;}' +
    '.ck-opt span{display:block;margin-top:3px;font-size:12.5px;line-height:1.45;color:rgba(1,1,1,.65);}' +
    '.ck-always{font:500 10px/1 ' + M + ';letter-spacing:.06em;text-transform:uppercase;color:rgba(1,1,1,.6);}' +
    '.ck-tg{position:relative;width:44px;height:24px;border:1px solid #010101;background:none;cursor:pointer;padding:0;}' +
    '.ck-tg i{position:absolute;left:3px;top:3px;width:16px;height:16px;background:rgba(1,1,1,.35);transition:transform .35s cubic-bezier(.19,1,.22,1),background .25s ease;}' +
    '.ck-tg[aria-checked="true"]{background:#010101;}' +
    '.ck-tg[aria-checked="true"] i{transform:translateX(20px);background:#f4b942;}' +
    '.ck-save{display:flex;justify-content:flex-end;padding:12px 0 14px;}' +
    '.ck-save button{border:1px solid #010101;background:#010101;color:#f1f0ea;}' +
    '.ck-save button:hover{background:#f4b942;border-color:#f4b942;color:#010101;}' +
    '.ck button:focus-visible,.ck a:focus-visible{outline:2px solid #f4b942;outline-offset:2px;}' +
    'button[data-cookie-settings]{background:none;border:0;padding:0;cursor:pointer;font:inherit;}' +
    '.footer-legal-links button[data-cookie-settings]{font-size:13px;line-height:inherit;color:rgba(255,255,255,.55);transition:color .2s ease;}' +
    '.footer-legal-links button[data-cookie-settings]:hover{color:#fff;}' +
    '@media (max-width:480px){.footer-legal-links button[data-cookie-settings]{font-size:12px}}' +
    '@media (max-width:560px){.ck{left:12px;bottom:12px;width:calc(100vw - 24px)}.ck-body{grid-template-columns:44px 1fr;gap:12px}.ck-fern{width:44px;height:70px}' +
    '.ck h2{font-size:18px}.ck-data div{grid-template-columns:84px 1fr}.ck-row{flex-wrap:wrap}.ck-row .ck-no,.ck-row .ck-yes{flex:1}' +
    '.ck-set{order:3;width:100%;text-align:left;height:32px!important}}' +
    '@media (prefers-reduced-motion:reduce){.ck,.ck-panel,.ck-fern path{transition:none}.ck-fern path{stroke-dashoffset:0}}';

  var el = null;
  function close() {
    if (!el) return;
    var node = el; el = null;
    node.classList.remove('on');
    setTimeout(function () { node.remove(); }, 800);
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
    var analytics = read() !== 'denied';
    el = document.createElement('div');
    el.className = 'ck';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'Cookie consent');
    el.innerHTML =
      '<div class="ck-top"><span>Asperitas collection</span><b>Cookies &middot; No. 001</b></div>' +
      '<div class="ck-body"><svg aria-hidden="true" class="ck-fern" viewBox="0 0 64 96"><path pathLength="1" d="M32 94C32 70 31 40 34 6"/><path pathLength="1" d="M32 78C24 74 16 74 8 70"/><path pathLength="1" d="M32 78C40 74 48 73 56 68"/><path pathLength="1" d="M32 62C25 58 18 57 11 52"/><path pathLength="1" d="M32 62C39 57 46 55 53 50"/><path pathLength="1" d="M33 46C27 42 21 40 16 35"/><path pathLength="1" d="M33 46C39 41 44 38 49 33"/><path pathLength="1" d="M33 30C29 27 25 24 22 20"/><path pathLength="1" d="M33 30C37 26 41 23 44 18"/></svg><div>' +
      '<h2>A note on cookies</h2>' +
      '<p>With your permission we use analytics cookies to see which pages people read and where they leave, so we can improve the site. ' +
      '<a href="privacy-policy#cookies">Privacy Policy</a></p>' +
      '</div></div>' +
      '<dl class="ck-data"><div><dt>Type</dt><dd>Analytics (Microsoft Clarity)</dd></div>' +
      '<div><dt>Purpose</dt><dd>Improving this site</dd></div><div><dt>Advertising</dt><dd>Never</dd></div></dl>' +
      '<div class="ck-panel"><div><div class="ck-opts">' +
      '<div class="ck-opt"><div><b>Strictly necessary</b><span>Remembers your cookie choice.</span></div><span class="ck-always">Always on</span></div>' +
      '<div class="ck-opt"><div><b>Analytics</b><span>Anonymous heatmaps of clicks and scrolling.</span></div>' +
      '<button aria-checked="' + analytics + '" aria-label="Analytics cookies" class="ck-tg" role="switch" type="button"><i></i></button></div>' +
      '<div class="ck-save"><button type="button">Save choices</button></div>' +
      '</div></div></div>' +
      '<div class="ck-row">' +
      '<button aria-expanded="false" class="ck-set" type="button">Settings<span aria-hidden="true">+</span></button>' +
      '<button class="ck-no" type="button">Decline</button>' +
      '<button class="ck-yes" type="button">Accept</button>' +
      '</div>';
    var tg = el.querySelector('.ck-tg'), set = el.querySelector('.ck-set');
    set.addEventListener('click', function () {
      var o = el.classList.toggle('open');
      set.setAttribute('aria-expanded', String(o));
    });
    tg.addEventListener('click', function () { tg.setAttribute('aria-checked', String(tg.getAttribute('aria-checked') !== 'true')); });
    el.querySelector('.ck-save button').addEventListener('click', function () { choose(tg.getAttribute('aria-checked') === 'true' ? 'granted' : 'denied'); });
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
    // First visit (or no stored choice): always ask, shortly after the page appears.
    if (!choice) setTimeout(open, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
