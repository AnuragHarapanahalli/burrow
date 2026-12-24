// The suggestion list under a search field. The address bar and the new tab's search bar both use it, so
// they behave the same: the rest of a site's name is filled in as you type, arrow keys put a row in the
// field, Esc brings back what you typed, × forgets a page or search. (Uses esc() from shared/util.js.)
(function (root) {
  const bareUrl = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/^([^/?#]+)\/$/, '$1');
  const LABEL = { go: 'GO', search: 'FIND', ask: 'ASK', bookmark: '&#9733; SAVED', history: 'PAST', past: 'FIND', tab: 'TAB', site: 'SITE', answer: '=', phrase: 'FIND' };
  const FORGET = ['history', 'past']; // rows that come from your history, so × can remove them
  const MORE_WAIT_MS = 150;            // pause before asking the search engine
  const MAX_ROWS = 12;

  // Text with the parts you typed in bold.
  function mark(text, typed) {
    const words = typed.replace(/^(https?:\/\/)?(www\.)?/i, '').split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return esc(text);
    return String(text).split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, i) => (i % 2 ? `<b>${esc(part)}</b>` : esc(part))).join('');
  }

  class SuggestBox {
    /**
     * input, box: the field and the (empty) list element
     * ask(q) → Promise<{ rows, complete }> (main/suggest.js) · typedRows(q): the rows for what you typed
     * onPick(row) · forget(row) → Promise · names() → { engine, ai }
     * show(), hide(): put the list on screen · off() → true when there should be no list (Ask mode)
     * more(q) → Promise<[phrase]>: the search engine's suggestions, asked 150 ms after you stop typing
     */
    constructor(options) {
      Object.assign(this, { off: () => false }, options);
      this.seq = 0;
      this.reset();
      this.input.addEventListener('input', (e) => this.onInput(e));
      this.input.addEventListener('keydown', (e) => this.onKey(e));
      this.box.addEventListener('mousedown', (e) => {
        e.preventDefault(); // keep the cursor in the field
        const row = e.target.closest('[data-i]');
        if (!row || e.button !== 0) return;
        if (e.target.closest('[data-forget]')) this.remove(Number(row.dataset.i)); else this.pick(Number(row.dataset.i));
      });
    }

    reset() {
      this.seq++;           // answers still on their way are ignored
      this.typed = '';      // what you typed yourself (the field may show more: a completion, or a picked row)
      this.rows = [];       // what the list shows
      this.sel = 0;
      this.found = [];      // the matches for what you typed
      this.complete = null; // { text, url }: "you" → youtube.com
      clearTimeout(this.moreTimer);
      this.moreSeq = (this.moreSeq || 0) + 1;
      this.phrases = [];    // the search engine's suggestions for what you typed
    }
    close() { this.reset(); this.hide(); }

    onInput(e) {
      const v = this.input.value;
      if (!v.trim() || this.off()) { this.close(); return; }
      this.typed = v;
      this.sel = 0;
      // Finish the address only while you're adding letters at the end (so Backspace really removes it).
      this.finish = !/\s/.test(v) && !e?.isComposing && !/^delete/.test(e?.inputType || '')
        && this.input.selectionStart === v.length && this.input.selectionEnd === v.length;
      // The last answers stay for the few milliseconds the new ones take, so nothing flickers.
      this.setComplete(this.complete);
      this.build();
      this.load();
      this.loadMore();
    }
    // The engine is asked only once you pause, and its phrases go below everything else, so the row
    // you're about to pick never moves. A slow or failed answer just leaves the list as it is.
    loadMore() {
      clearTimeout(this.moreTimer);
      if (!this.more) return;
      const q = this.typed.trim();
      const n = ++this.moreSeq;
      this.moreTimer = setTimeout(() => this.more(q).then((list) => {
        if (n !== this.moreSeq || this.box.hidden || this.typed.trim() !== q) return;
        this.phrases = Array.isArray(list) ? list : [];
        this.build();
      }, () => {}), MORE_WAIT_MS);
    }
    load() {
      const n = ++this.seq;
      return this.ask(this.typed.trim()).then((r) => {
        if (n !== this.seq || this.box.hidden) return; // you typed on, or closed the list
        this.found = r?.rows || [];
        if (this.sel === 0) this.setComplete(r?.complete);
        this.build();
      });
    }

    // Show the rest of the address after what you typed, selected, so the next letter replaces it.
    setComplete(c) {
      const fits = this.finish && c && c.text.length > this.typed.length && c.text.toLowerCase().startsWith(this.typed.toLowerCase());
      this.complete = fits ? c : null;
      const value = fits ? this.typed + c.text.slice(this.typed.length) : this.typed;
      if (this.input.value !== value) this.input.value = value;
      if (fits) this.input.setSelectionRange(this.typed.length, value.length);
    }

    // What you typed (or the site it's about to finish) first, so Enter does that; then a quick answer; then the matches.
    build() {
      const q = this.typed.trim();
      const typed = this.typedRows(q);
      if (this.complete) typed.unshift({ kind: 'go', text: bareUrl(this.complete.text), url: this.complete.url });
      const same = this.complete && bareUrl(this.complete.url);
      const rows = [typed[0], ...this.found.filter((r) => r.kind === 'answer' && r.text === q), ...typed.slice(1),
        ...this.found.filter((r) => r.kind !== 'answer' && !(same && r.kind !== 'tab' && bareUrl(r.url) === same))];
      // The engine's phrases (only those that still fit what you typed), without repeating a row above.
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = new Set(rows.map((r) => String(r.text || '').toLowerCase()));
      for (const p of this.phrases) {
        if (rows.length >= MAX_ROWS) break;
        const t = p.toLowerCase();
        if (shown.has(t) || !words.every((w) => t.includes(w))) continue;
        shown.add(t);
        rows.push({ kind: 'phrase', text: p });
      }
      this.rows = rows;
      this.sel = Math.min(this.sel, this.rows.length - 1);
      this.render();
    }

    render() {
      const { engine, ai } = this.names();
      const typed = this.typed.trim();
      this.box.innerHTML = this.rows.map((r, i) => {
        let main;
        if (r.kind === 'go') main = `Go to <b>${esc(r.text)}</b>`;
        else if (r.kind === 'search') main = `Search ${esc(engine)} for <b>${esc(r.text)}</b>`;
        else if (r.kind === 'ask') main = `Ask ${esc(ai)}: <b>${esc(r.text)}</b>`;
        else if (r.kind === 'past') main = `${mark(r.text, typed)}<span class="u">you searched this before</span>`;
        else if (r.kind === 'phrase') main = mark(r.text, typed);
        else if (r.kind === 'answer') main = `<b>${esc(r.value)}</b><span class="u">pick to copy</span>`;
        else main = `${r.kind === 'tab' ? 'Switch to ' : ''}${mark(r.title, typed)}<span class="u">${mark(bareUrl(r.url), typed)}</span>`;
        const x = FORGET.includes(r.kind) ? '<button type="button" class="x" data-forget tabindex="-1" title="Remove from history (Shift+Delete)" aria-label="Remove from history">&times;</button>' : '';
        return `<div class="sg sg-${r.kind}${i === this.sel ? ' sel' : ''}" role="option" id="${this.box.id}-${i}" aria-selected="${i === this.sel}" data-i="${i}">
          <span class="kind pixel">${LABEL[r.kind]}</span><span class="main">${main}</span>${x}</div>`;
      }).join('');
      this.input.setAttribute('aria-activedescendant', `${this.box.id}-${this.sel}`);
      this.show();
    }

    onKey(e) {
      if (this.box.hidden || !this.rows.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.select((this.sel + (e.key === 'ArrowDown' ? 1 : -1) + this.rows.length) % this.rows.length);
      } else if (e.key === 'Escape' && this.sel > 0) {
        e.preventDefault(); // first Esc: back to what you typed; the next one closes
        this.select(0);
      } else if (e.key === 'Delete' && e.shiftKey && FORGET.includes(this.rows[this.sel]?.kind)) {
        e.preventDefault();
        this.remove(this.sel);
      }
    }
    // Highlight a row and put its text in the field, ready to edit.
    select(i) {
      this.sel = i;
      const r = this.rows[i];
      if (i === 0) this.setComplete(this.complete);
      else if (r.kind !== 'answer') {
        this.input.value = r.url ? bareUrl(r.url) : r.text;
        this.input.setSelectionRange(this.input.value.length, this.input.value.length);
      } else this.input.value = this.typed;
      this.render();
    }

    pick(i = this.sel) {
      const q = this.input.value.trim();
      const row = this.rows[i] || (q ? this.typedRows(q)[0] : null);
      this.close();
      if (row) this.onPick(row);
    }
    remove(i) {
      const row = this.rows[i];
      this.select(0);
      return this.forget(row).then(() => this.load());
    }
  }

  root.SuggestBox = SuggestBox;
})(window);
