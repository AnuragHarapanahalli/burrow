// Address-bar suggestions that always work: everything here comes from this computer (open tabs,
// bookmarks, history, your past searches, a built-in list of well-known sites, and quick answers),
// so it is instant, works offline, and sends nothing anywhere.
const { ENGINES } = require('./url');
const { siteHost } = require('../shared/util');
const { answer } = require('./answers');
const POPULAR = require('./popular');

const LIMIT = 7;
const MAX = { tab: 2, past: 3, site: 2, perHost: 3 }; // so one kind (or one site) can't fill the list

const wordsOf = (s) => String(s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const bare = (url) => String(url || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// "dsa sheet striver" from a search engine's results address, else ''.
const ENGINE_HOSTS = new Set(Object.values(ENGINES).map((e) => siteHost(e.url)));
function searchIn(url) {
  const host = siteHost(url);
  if (!ENGINE_HOSTS.has(host) && !/^google\.[a-z.]+$/.test(host)) return '';
  const u = new URL(url);
  if (!/^\/(search|do\/search|sp\/search|html)?\/?$/.test(u.pathname)) return '';
  return (u.searchParams.get('q') || u.searchParams.get('query') || '').replace(/\s+/g, ' ').trim();
}

// What a page looks like for matching. Kept per history entry, so typing stays fast with a full history.
const parsed = new WeakMap();
function look(item) {
  const old = parsed.get(item);
  if (old && old.url === item.url && old.title === item.title) return old;
  const b = bare(item.url);
  const cut = b.search(/[/?#]/);
  const host = (cut < 0 ? b : b.slice(0, cut)).toLowerCase();
  const path = cut < 0 ? '' : safeDecode(b.slice(cut)).toLowerCase();
  const p = {
    url: item.url, title: item.title, host, bare: (host + path),
    labels: host.split('.'), titleWords: wordsOf(item.title), pathWords: wordsOf(path),
    all: `${host}${path} ${String(item.title || '').toLowerCase()}`, search: searchIn(item.url),
  };
  parsed.set(item, p);
  return p;
}

// How well a page matches what you typed: 0 = not at all. Every word has to appear somewhere; the
// start of the site's name counts most, then the title, then the rest of the address.
function matchPage(p, typed, words) {
  if (typed.length > 1 && p.bare.startsWith(typed)) return 110;
  let sum = 0;
  for (const w of words) {
    if (p.host.startsWith(w)) sum += 100;
    else if (p.labels.some((l) => l.startsWith(w))) sum += 80;
    else if (p.titleWords.some((t) => t.startsWith(w))) sum += 60;
    else if (p.pathWords.some((t) => t.startsWith(w))) sum += 40;
    else if (p.all.includes(w)) sum += 20;
    else return 0;
  }
  return sum / words.length;
}
// Often and recently: up to 60 points, so a page you live in beats a slightly better match you saw once.
const habit = (visits, last, now) => Math.min(40, 8 * Math.log2(1 + (visits || 0))) + 20 / (1 + Math.max(0, now - (last || 0)) / 864e5 / 3);

/**
 * q: what you typed. from: { history, bookmarks, tabs, isPrivate, now }
 * → rows, best first: { kind, … } where kind is
 *   answer { text, value } · tab { id, title, url } · past { text } · bookmark | history | site { title, url }
 * Private windows get no history, bookmarks or past searches: only their own tabs, known sites and answers.
 */
function suggest(q, { history = [], bookmarks = [], tabs = [], isPrivate = false, now = Date.now() } = {}) {
  const text = String(q || '').trim().slice(0, 200);
  const typed = bare(text).toLowerCase();
  const words = text.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').split(/\s+/).filter(Boolean);
  if (!typed || !words.length) return [];

  const found = [];
  const visitedHosts = new Set();
  const past = new Map(); // past search (lower case) → { text, visits, last }

  for (const t of tabs) {
    const m = /^https?:/i.test(t.url || '') ? matchPage(look(t), typed, words) : 0;
    if (m) found.push({ score: m + 45, host: look(t).host, key: bare(t.url), row: { kind: 'tab', id: t.id, title: t.title || t.url, url: t.url } });
  }
  if (!isPrivate) {
    for (const b of bookmarks) {
      const p = look(b);
      const m = matchPage(p, typed, words);
      if (m) found.push({ score: m + 35, host: p.host, key: bare(b.url), row: { kind: 'bookmark', title: b.title || b.url, url: b.url } });
    }
    for (const h of history) {
      const p = look(h);
      if (p.search) {
        // A results page: suggest the search itself, not its long address.
        const k = p.search.toLowerCase();
        const s = past.get(k);
        if (s) { s.visits += h.visits; s.last = Math.max(s.last, h.last); } else past.set(k, { text: p.search, visits: h.visits, last: h.last });
        continue;
      }
      const m = matchPage(p, typed, words);
      if (!m) continue;
      visitedHosts.add(p.host);
      const home = m >= 100 && p.bare === p.host ? 10 : 0; // the front page, when you type a site's name
      found.push({ score: m + habit(h.visits, h.last, now) + home, host: p.host, key: bare(h.url), row: { kind: 'history', title: h.title || h.url, url: h.url } });
    }
    const lower = text.toLowerCase().replace(/\s+/g, ' ');
    for (const [k, s] of past) {
      if (k === lower) continue; // that's the "Search for…" row already
      const pw = wordsOf(k);
      const m = k.startsWith(lower) ? 90 : words.every((w) => pw.some((x) => x.startsWith(w))) ? 60 : 0;
      if (m) found.push({ score: m + habit(s.visits, s.last, now), row: { kind: 'past', text: s.text } });
    }
  }
  if (words.length === 1) {
    for (const [address, name] of POPULAR) {
      const host = address.replace(/^www\./, '');
      if (!host.startsWith(typed) && !name.toLowerCase().startsWith(typed)) continue;
      found.push({ score: 70 + (visitedHosts.has(host) ? 40 : 0), host, key: host, row: { kind: 'site', title: name, url: `https://${address}/` } });
    }
  }

  // The same page open in a tab, bookmarked and in history: the tab wins, as high up as the best of them.
  for (const t of found) if (t.row.kind === 'tab') for (const f of found) if (f.key === t.key && f.score >= t.score) t.score = f.score + 1;
  found.sort((a, b) => b.score - a.score); // (equal scores keep their order: well-known sites are listed best-known first)
  const out = [];
  const value = answer(text);
  if (value) out.push({ kind: 'answer', text, value });
  const seen = new Set();
  const count = {};
  for (const f of found) {
    if (out.length >= LIMIT) break;
    const { kind } = f.row;
    if (f.key && seen.has(f.key)) continue; // an open tab, a bookmark and history can be the same page: best one only
    if ((count[kind] || 0) >= (MAX[kind] || LIMIT)) continue;
    if (f.host && (count['@' + f.host] || 0) >= MAX.perHost) continue;
    if (f.key) seen.add(f.key);
    count[kind] = (count[kind] || 0) + 1;
    if (f.host) count['@' + f.host] = (count['@' + f.host] || 0) + 1;
    out.push(f.row);
  }
  return out;
}

// The rest of an address while you type it: "you" → { text: 'youtube.com', url }. Only for sites you
// really use (3 visits, or a bookmark); after a "/", for pages you've been to twice. Null otherwise.
function complete(q, { history = [], bookmarks = [], isPrivate = false, now = Date.now() } = {}) {
  const raw = String(q || '');
  if (isPrivate || !raw || raw.length > 200 || /\s/.test(raw)) return null;
  const prefix = /^(https?:\/\/)?(www\.)?/i.exec(raw)[0];
  const typed = raw.slice(prefix.length).toLowerCase();
  if (!typed) return null;
  let best = null;
  if (typed.includes('/')) {
    for (const h of history) {
      const p = look(h);
      const text = bare(h.url);
      if (h.visits < 2 || p.search || text.length <= typed.length || !text.toLowerCase().startsWith(typed)) continue;
      const score = habit(h.visits, h.last, now);
      if (!best || score > best.score) best = { score, text, url: h.url };
    }
  } else {
    const sites = new Map(); // host → how much you use it
    const add = (item, visits, last) => {
      const p = look(item);
      if (!p.host.startsWith(typed) || p.host === typed) return;
      const s = sites.get(p.host) || { visits: 0, last: 0, origin: new URL(item.url).origin };
      s.visits += visits;
      s.last = Math.max(s.last, last || 0);
      sites.set(p.host, s);
    };
    for (const h of history) add(h, h.visits, h.last);
    for (const b of bookmarks) add(b, 3, b.created);
    for (const [host, s] of sites) {
      const score = s.visits >= 3 ? habit(s.visits, s.last, now) : 0;
      if (score && (!best || score > best.score)) best = { score, text: host, url: s.origin + '/' };
    }
  }
  return best && { text: prefix + best.text, url: best.url };
}

module.exports = { suggest, complete, searchIn };
