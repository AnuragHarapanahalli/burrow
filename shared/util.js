// Small helpers used all over Burrow: the main process requires this file; the interface and Burrow's
// own pages load it first, which makes these plain globals there.
(function (root) {
  // Text that is safe inside HTML.
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  // The host of a web address exactly as it is ("www.youtube.com"), '' for anything else. Saved settings
  // (zoom, volume, notes, never sleep) are stored under this.
  const fullHost = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.host : ''; } catch { return ''; } };
  // The same without "www.": for showing, and for counting time per site.
  const siteHost = (url) => fullHost(url).replace(/^www\./, '');
  // A day as 2026-11-19, in local time.
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // Typed text that is an address rather than something to search for.
  const looksLikeUrl = (s) => /^(https?:\/\/|localhost|burrow:\/\/)/i.test(s) || (!/\s/.test(s) && /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(s));

  const api = { esc, pad, fullHost, siteHost, dayKey, looksLikeUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
