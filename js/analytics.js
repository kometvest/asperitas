/**
 * Asperitas — visitor analytics (Microsoft Clarity: heatmaps of where people
 * click and scroll, and where they leave). Loaded on every page.
 *
 * Off until CLARITY_ID is set. To turn it on:
 *   1. Sign in at https://clarity.microsoft.com and add a project for asperitas.bio
 *   2. Copy the project ID (Settings → Overview) into CLARITY_ID below
 *   3. Mention Clarity in privacy-policy.html before publishing
 * Nothing loads on localhost, so local testing does not pollute the data.
 */
(function () {
  'use strict';
  var CLARITY_ID = '';
  if (!CLARITY_ID || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:') return;
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_ID);
})();
