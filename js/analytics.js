/**
 * Asperitas — visitor analytics (Microsoft Clarity: heatmaps of where people
 * click and scroll, and where they leave). Loaded on every page.
 *
 * Loaded in <head> on every page, as Clarity recommends, so whole visits are
 * recorded. Project ID from clarity.microsoft.com; Clarity is disclosed in
 * privacy-policy.html (section 3). Nothing loads on localhost, so local
 * testing does not pollute the data.
 */
(function () {
  'use strict';
  var CLARITY_ID = 'zy6tufdd3m';
  if (!CLARITY_ID || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:') return;
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_ID);
})();
