/**
 * Asperitas — visitor analytics with cookie consent.
 *
 * Microsoft Clarity (heatmaps of where people click and scroll, and where they
 * leave) loads only after the visitor accepts analytics cookies. Every first
 * visit gets a bar along the bottom of the page (Accept / Decline / Settings);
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

  var CSS = '' +
    '.ck{position:fixed;left:0;right:0;bottom:0;z-index:99990;background:#0b0d0c;color:#fff;' +
    'border-top:1px solid rgba(255,255,255,.14);font-family:Helvetica,Arial,sans-serif;' +
    'transform:translateY(100%);transition:transform .8s cubic-bezier(.19,1,.22,1);}' +
    '.ck.on{transform:none;}' +
    '.ck::before{content:"";position:absolute;left:0;top:-1px;height:1px;width:100%;background:#f4b942;' +
    'transform-origin:0 50%;transform:scaleX(0);transition:transform 1.4s cubic-bezier(.19,1,.22,1) .2s;}' +
    '.ck.on::before{transform:scaleX(1);}' +
    '.ck-in{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px 48px;align-items:end;padding:28px 32px 30px;}' +
    '.ck-k{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#f4b942;}' +
    '.ck-k i{width:8px;height:8px;border-radius:50%;background:#f4b942;}' +
    '.ck h2{margin:12px 0 0;font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1.15;color:#fff;}' +
    '.ck p{margin:8px 0 0;max-width:640px;font-size:14px;line-height:1.55;color:rgba(255,255,255,.7);}' +
    '.ck p a{color:#fff;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(255,255,255,.4);}' +
    '.ck p a:hover{text-decoration-color:#f4b942;}' +
    '.ck-row{display:flex;gap:8px;align-items:center;}' +
    '.ck-row button{height:44px;padding:0 22px;border-radius:0;font:500 13px/1 Helvetica,Arial,sans-serif;letter-spacing:.04em;' +
    'text-transform:uppercase;cursor:pointer;transition:background .25s ease,color .25s ease,border-color .25s ease;}' +
    '.ck-set{background:none;border:0;color:rgba(255,255,255,.7);padding:0 14px!important;}' +
    '.ck-set:hover{color:#fff;}' +
    '.ck-set span{display:inline-block;margin-left:8px;transition:transform .4s cubic-bezier(.19,1,.22,1);}' +
    '.ck.open .ck-set span{transform:rotate(45deg);}' +
    '.ck-no{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);}' +
    '.ck-no:hover{border-color:#fff;}' +
    '.ck-yes{background:#fff;color:#0b0d0c;border:1px solid #fff;}' +
    '.ck-yes:hover{background:#f4b942;border-color:#f4b942;}' +
    '.ck-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .6s cubic-bezier(.19,1,.22,1);}' +
    '.ck.open .ck-panel{grid-template-rows:1fr;}' +
    '.ck-panel>div{overflow:hidden;}' +
    '.ck-opts{margin:0 32px;border-top:1px solid rgba(255,255,255,.14);}' +
    '.ck-opt{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:center;padding:18px 0;border-bottom:1px solid rgba(255,255,255,.1);}' +
    '.ck-opt b{display:block;font-size:15px;font-weight:500;}' +
    '.ck-opt span{display:block;margin-top:4px;font-size:13px;line-height:1.5;color:rgba(255,255,255,.6);}' +
    '.ck-always{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.55);}' +
    '.ck-tg{position:relative;width:46px;height:26px;border:1px solid rgba(255,255,255,.4);background:none;cursor:pointer;padding:0;}' +
    '.ck-tg i{position:absolute;left:3px;top:3px;width:18px;height:18px;background:rgba(255,255,255,.6);transition:transform .35s cubic-bezier(.19,1,.22,1),background .25s ease;}' +
    '.ck-tg[aria-checked="true"]{border-color:#f4b942;}' +
    '.ck-tg[aria-checked="true"] i{transform:translateX(20px);background:#f4b942;}' +
    '.ck-save{display:flex;justify-content:flex-end;padding:18px 0 26px;}' +
    '.ck-save button{height:44px;padding:0 22px;border:1px solid #fff;background:#fff;color:#0b0d0c;font:500 13px/1 Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;}' +
    '.ck-save button:hover{background:#f4b942;border-color:#f4b942;}' +
    '.ck button:focus-visible{outline:2px solid #f4b942;outline-offset:2px;}' +
    'button[data-cookie-settings]{background:none;border:0;padding:0;cursor:pointer;font:inherit;}' +
    '.footer-legal-links button[data-cookie-settings]{font-size:13px;line-height:inherit;color:rgba(255,255,255,.55);transition:color .2s ease;}' +
    '.footer-legal-links button[data-cookie-settings]:hover{color:#fff;}' +
    '@media (max-width:768px){.ck-in{grid-template-columns:1fr;padding:22px 20px 20px;gap:18px}.ck h2{font-size:19px}' +
    '.ck-row{flex-wrap:wrap}.ck-row .ck-no,.ck-row .ck-yes{flex:1}.ck-set{order:3;width:100%;text-align:left;padding:0!important;height:36px!important}' +
    '.ck-opts{margin:0 20px}}' +
    '@media (prefers-reduced-motion:reduce){.ck,.ck::before,.ck-panel{transition:none}}';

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
      '<div class="ck-in"><div>' +
      '<span class="ck-k"><i></i>Cookies</span>' +
      '<h2>Help us improve this site</h2>' +
      '<p>We would like to use analytics cookies to see which pages people read and where they leave. ' +
      'They are never used for advertising, and you can change your mind at any time. ' +
      '<a href="privacy-policy#cookies">Privacy Policy</a></p>' +
      '</div><div class="ck-row">' +
      '<button aria-expanded="false" class="ck-set" type="button">Settings<span aria-hidden="true">+</span></button>' +
      '<button class="ck-no" type="button">Decline</button>' +
      '<button class="ck-yes" type="button">Accept all</button>' +
      '</div></div>' +
      '<div class="ck-panel"><div><div class="ck-opts">' +
      '<div class="ck-opt"><div><b>Strictly necessary</b><span>Remembers your cookie choice. The site cannot work without it.</span></div><span class="ck-always">Always on</span></div>' +
      '<div class="ck-opt"><div><b>Analytics</b><span>Microsoft Clarity: anonymous heatmaps of clicks and scrolling, used only to improve the site.</span></div>' +
      '<button aria-checked="' + analytics + '" aria-label="Analytics cookies" class="ck-tg" role="switch" type="button"><i></i></button></div>' +
      '<div class="ck-save"><button type="button">Save choices</button></div>' +
      '</div></div></div>';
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
