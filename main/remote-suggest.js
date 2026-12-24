// Suggestions from your search engine ("weath" → "weather tomorrow"): the only part of the address
// bar's suggestions that leaves this computer. The rules:
//   • only what you typed is sent, only to the engine you chose, over its own connection: no cookies,
//     no sign-in, nothing from your history or other sites;
//   • never in private windows, never for web addresses or questions for your AI (main.js decides);
//   • a quick answer or nothing: after 1 second Burrow stops waiting, and after 3 failures in a row
//     it leaves that engine alone for 5 minutes. Your own suggestions don't wait for any of this.
// Every engine answers in the same simple form: ["what you typed", ["phrase", "phrase", …]].
const ENDPOINTS = {
  google: 'https://suggestqueries.google.com/complete/search?client=firefox&q=',
  bing: 'https://api.bing.com/osjson.aspx?query=',
  duckduckgo: 'https://duckduckgo.com/ac/?type=list&q=',
  brave: 'https://search.brave.com/api/suggest?q=',
  ecosia: 'https://ac.ecosia.org/autocomplete?type=list&q=',
  startpage: 'https://www.startpage.com/osuggestions?q=',
};
const MAX_BYTES = 64 * 1024;  // a real answer is a few hundred bytes
const MAX_PHRASES = 8;

// The phrases in an answer, or null if it isn't one (anything else is ignored, never shown as it is).
function phrasesFrom(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(data) || !Array.isArray(data[1])) return null;
  const seen = new Set();
  const out = [];
  for (const p of data[1]) {
    if (typeof p !== 'string') continue;
    const t = p.replace(/\s+/g, ' ').trim();
    if (!t || t.length > 120 || /[\u0000-\u001f\u007f<>]/.test(t) || seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push(t);
    if (out.length >= MAX_PHRASES) break;
  }
  return out;
}

class RemoteSuggest {
  /**
   * fetch(url, options) → Response (a session of its own) · preconnect(origin): open a connection without
   * sending anything · now() for the self-test's clock
   */
  constructor({ fetch, preconnect = () => {}, timeoutMs = 1000, failLimit = 3, pauseMs = 5 * 60e3, now = () => Date.now() }) {
    Object.assign(this, { fetch, preconnect, timeoutMs, failLimit, pauseMs, now });
    this.warmAt = {};
    this.endpoints = { ...ENDPOINTS }; // (the self-test points these at a fake service)
    this.reset();
  }
  reset() { this.fails = {}; this.pausedUntil = {}; this.warmAt = {}; }
  paused(engine) { return (this.pausedUntil[engine] || 0) > this.now(); }

  // When you click into a search field: set up the connection to the engine now (finding the server,
  // agreeing on encryption), so the first letters you type get a quick answer. Nothing is sent: no
  // request, no words. At most once a minute per engine.
  warm(engine) {
    const base = this.endpoints[engine];
    if (!base || this.paused(engine) || this.now() - (this.warmAt[engine] || 0) < 60e3) return false;
    this.warmAt[engine] = this.now();
    try { this.preconnect(new URL(base).origin); } catch { /* not worth a fuss */ }
    return true;
  }

  // → the engine's phrases for q, or [] (also when it is slow, down, paused, or answers nonsense).
  async get(engine, q) {
    const base = this.endpoints[engine];
    const text = String(q || '').trim();
    if (!base || !text || text.length > 100 || this.paused(engine)) return [];
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), this.timeoutMs);
    let phrases = null;
    try {
      const res = await this.fetch(base + encodeURIComponent(text), {
        signal: ctl.signal, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const body = await res.text();
        if (body.length <= MAX_BYTES) phrases = phrasesFrom(body);
      }
    } catch { phrases = null; } finally { clearTimeout(timer); }
    if (phrases === null) {
      this.fails[engine] = (this.fails[engine] || 0) + 1;
      if (this.fails[engine] >= this.failLimit) { this.pausedUntil[engine] = this.now() + this.pauseMs; this.fails[engine] = 0; }
      return [];
    }
    this.fails[engine] = 0;
    return phrases;
  }
}

module.exports = { RemoteSuggest, phrasesFrom, ENDPOINTS };
