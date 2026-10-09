// ---- 10_room.js ----
// ============================================================
//  Multiplayer transport. Two backends with one API:
//   - 'claude': the claude.ai artifact `room` capability (people viewing the artifact right now)
//   - 'local' : a BroadcastChannel loopback between tabs of the same origin (development and tests)
//  Only the presence arm is used: every peer publishes one small JSON object (latest value wins),
//  which works for every viewer level and needs no topic declarations. The game layer (11_net.js)
//  builds sequenced event logs on top of it.
// ============================================================
const ROOM_CODE_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const Room = {
  backend: null, lobby: null, status: 'idle', // idle | probing | ready | none
  _probe: null,
  // Resolve a backend once. Never throws; resolves to true when online play is possible.
  init() {
    if (this._probe) return this._probe;
    this.status = 'probing';
    this._probe = (async () => {
      try {
        if (window.claude && typeof window.claude.use === 'function') {
          const r = await Promise.race([window.claude.use('room'), new Promise((res) => setTimeout(() => res(null), 12000))]);
          if (r) { this.backend = 'claude'; this.lobby = r; this.status = 'ready'; return true; }
        }
      } catch (e) { /* capability unavailable */ }
      if (Room.localAllowed()) { this.backend = 'local'; this.lobby = LocalRoom; this.status = 'ready'; return true; }
      this.status = 'none'; return false;
    })();
    return this._probe;
  },
  // The local loopback is for development: enabled when not inside a claude.ai viewer and BroadcastChannel exists.
  localAllowed() { return typeof BroadcastChannel === 'function' && !window.claude && location.protocol !== 'file:'; },
  available() { return this.status === 'ready'; },
  makeCode() { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; },
  normCode(s) { return String(s || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); },
  // Join a named room for one game. Resolves a handle with presence/peers/onPeers/connected/leave.
  async join(code) {
    if (!this.available()) throw new Error('room unavailable');
    const name = 'kf-' + this.normCode(code);
    if (!ROOM_CODE_RE.test(name)) throw new Error('bad room code');
    return this.lobby.join(name);
  },
};

// ---------- local loopback (BroadcastChannel) ----------
const LocalRoom = {
  _id: null,
  id() { if (!this._id) this._id = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10); return this._id; },
  join(name) {
    const me = this.id();
    const ch = new BroadcastChannel('kfroom:' + name);
    const peers = new Map(); // peer -> {peer, by, isMe, sameTab, kind, guest, presence, updatedAt, seen}
    const listeners = new Set();
    let mine = {}, dirty = true, lastSend = 0, closed = false, snap = Object.freeze([]);
    let pending = { joined: [], left: [], updated: [] }, scheduled = false;
    const mk = (peer, presence, isMe) => Object.freeze({ peer, by: null, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: Object.freeze(presence), updatedAt: Date.now() });
    const flush = () => {
      scheduled = false; if (closed) return;
      snap = Object.freeze(Array.from(peers.values()).map((p) => p.rec));
      const ch2 = { peers: snap, joined: Object.freeze(pending.joined), left: Object.freeze(pending.left), updated: Object.freeze(pending.updated) };
      pending = { joined: [], left: [], updated: [] };
      for (const fn of listeners) { try { fn(ch2); } catch (e) { console.warn(e); } }
    };
    const schedule = () => { if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush); } };
    const upsert = (peer, presence, isMe) => {
      const was = peers.get(peer); const rec = mk(peer, presence, isMe);
      peers.set(peer, { rec, seen: Date.now() });
      (was ? pending.updated : pending.joined).push(rec); schedule();
    };
    const drop = (peer) => { const was = peers.get(peer); if (!was) return; peers.delete(peer); pending.left.push(was.rec); schedule(); };
    const send = () => { if (closed) return; ch.postMessage({ t: 'pres', peer: me, presence: mine }); lastSend = performance.now(); dirty = false; };
    ch.onmessage = (ev) => {
      const m = ev.data; if (!m || m.peer === me || closed) return;
      if (m.t === 'pres') upsert(m.peer, m.presence || {}, false);
      else if (m.t === 'hello') { upsert(m.peer, m.presence || {}, false); send(); }
      else if (m.t === 'bye') drop(m.peer);
      else if (m.t === 'ping') { const p = peers.get(m.peer); if (p) p.seen = Date.now(); else ch.postMessage({ t: 'hello', peer: me, presence: mine }); }
    };
    upsert(me, mine, true);
    ch.postMessage({ t: 'hello', peer: me, presence: mine });
    const tick = setInterval(() => {
      if (closed) return;
      if (dirty && performance.now() - lastSend > 33) send();
      const now = Date.now();
      for (const [pid, p] of peers) if (pid !== me && now - p.seen > 4000) drop(pid);
    }, 33);
    const beat = setInterval(() => { if (!closed) ch.postMessage({ t: 'ping', peer: me }); }, 1000);
    const onUnload = () => { try { ch.postMessage({ t: 'bye', peer: me }); } catch (e) { /* closing */ } };
    window.addEventListener('pagehide', onUnload);
    return Promise.resolve({
      name,
      presence(patch) {
        if (closed) return Promise.reject({ code: 'invalid_argument', message: 'left' });
        const next = Object.assign({}, mine);
        for (const k in patch) { if (patch[k] === null) delete next[k]; else next[k] = patch[k]; }
        if (JSON.stringify(next).length > 4096) return Promise.reject({ code: 'invalid_argument', message: 'presence over 4 KiB' });
        mine = next; dirty = true; upsert(me, mine, true); return Promise.resolve();
      },
      peers() { return snap; },
      onPeers(fn) { listeners.add(fn); Promise.resolve().then(() => { if (!closed) fn({ peers: snap, joined: snap, left: [], updated: [] }); }); return () => listeners.delete(fn); },
      connected() { return !closed; },
      onConnection(fn) { Promise.resolve().then(() => fn(!closed)); return () => {}; },
      leave() { if (closed) return Promise.resolve(); onUnload(); closed = true; clearInterval(tick); clearInterval(beat); window.removeEventListener('pagehide', onUnload); ch.close(); listeners.clear(); return Promise.resolve(); },
    });
  },
};
