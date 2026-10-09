// ---- 03_zext.js ----
// ============================================================
//  Extension layer for the upgrade modules:
//   Hooks   - named events (emit) and value filters (filter) that modules subscribe to
//   addStrings / addText - register localized strings without touching 02_lang.js
//   Timers  - game-time scheduler (replaces wall-clock setTimeout so fast-forward and netplay stay in sync)
//   Flow    - ordered steps between missions (story interlude, armory, ...) ending in the briefing
//   Menus   - extra title/pause menu items contributed by modules
// ============================================================
const Hooks = {
  map: Object.create(null),
  // fn(...args); higher prio runs first. Returns an unsubscribe function.
  on(name, fn, prio = 0) {
    const arr = this.map[name] || (this.map[name] = []);
    const rec = { fn, prio }; arr.push(rec); arr.sort((a, b) => b.prio - a.prio);
    return () => { const i = arr.indexOf(rec); if (i >= 0) arr.splice(i, 1); };
  },
  emit(name, ...args) {
    const arr = this.map[name]; if (!arr) return;
    for (const r of arr.slice()) { try { r.fn(...args); } catch (e) { console.error('hook ' + name, e); } }
  },
  // Each subscriber may return a replacement value; undefined keeps the current one.
  filter(name, value, ...args) {
    const arr = this.map[name]; if (!arr) return value;
    for (const r of arr.slice()) { try { const v = r.fn(value, ...args); if (v !== undefined) value = v; } catch (e) { console.error('filter ' + name, e); } }
    return value;
  },
  has(name) { return !!(this.map[name] && this.map[name].length); },
};

// Localized strings for new content. Keys resolve through t(); objects of the form { k: 'key' } resolve through L().
function addStrings(lang, table) { if (!STR[lang]) STR[lang] = {}; Object.assign(STR[lang], table); }
// Register the same key set for several languages at once: addText({ key: { de: '…', en: '…' }, … })
function addText(table) { for (const k in table) { const v = table[k]; for (const lang in v) addStrings(lang, { [k]: v[lang] }); } }
const hasStr = (k) => !!((STR[G.lang] && STR[G.lang][k] != null) || (STR.en && STR.en[k] != null));

// ---------- game-time timers ----------
const Timers = {
  list: [],
  // Runs fn once after `sec` of game time. Returns a handle with cancel().
  after(sec, fn) { const h = { at: G.time + sec, fn, dead: false, cancel() { this.dead = true; } }; this.list.push(h); return h; },
  run() {
    if (!this.list.length) return;
    const now = G.time, due = [];
    for (let i = this.list.length - 1; i >= 0; i--) { const h = this.list[i]; if (h.dead) { this.list.splice(i, 1); continue; } if (h.at <= now) { due.push(h); this.list.splice(i, 1); } }
    due.sort((a, b) => a.at - b.at);
    for (const h of due) { try { h.fn(); } catch (e) { console.error('timer', e); } }
  },
  clear() { this.list.length = 0; },
};

// ---------- between-mission flow ----------
// Modules register steps: { id, order, when(ctx) -> bool, run(ctx) } where run() switches to its own screen
// and that screen calls Flow.next() when the player is done. When no step is left, the briefing opens.
const Flow = {
  steps: [], queue: [], ctx: null,
  register(step) { this.steps.push(Object.assign({ order: 0, when: () => true }, step)); this.steps.sort((a, b) => a.order - b.order); },
  // kind: 'between' (after a mission, before the next briefing) or 'start' (new campaign, before mission 1)
  begin(kind, ctx = {}) {
    this.ctx = Object.assign({ kind }, ctx);
    this.queue = this.steps.filter((s) => (s.kinds || ['between']).includes(kind));
    this.next();
  },
  next() {
    while (this.queue.length) {
      const s = this.queue.shift();
      let ok = false; try { ok = s.when(this.ctx); } catch (e) { console.error('flow ' + s.id, e); }
      if (ok) { try { s.run(this.ctx); return; } catch (e) { console.error('flow ' + s.id, e); } }
    }
    this.ctx = null; setState('briefing');
  },
  active() { return !!this.ctx; },
};

// ---------- menu contributions ----------
// Items use the Menu item shape ({ label, action, hidden, disabled, hint, value, adjust }) plus `order`:
// title menu orders: continue 10, new 20, coop 30, missions 40, horde 50, options 80, credits 90.
const Menus = {
  title: [], pause: [],
  add(where, item) { this[where].push(item); },
};
