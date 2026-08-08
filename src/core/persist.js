/* ═══════════════════════════════════════════
   Local snapshot — a fully closed tab shouldn't end the game.

   MM.state only ever lives in whoever's actually running the turn
   engine — solo, or the host. Every reconnect mechanism this app has
   (backoff, the relay's clientId reclaim, the ping/pong heartbeat)
   assumes that tab is still alive somewhere, just disconnected. None
   of it helps if the tab itself gets closed outright, or the browser
   crashes — everything in memory is just gone. This is the net
   beneath all of that: a debounced snapshot to localStorage, restored
   on the next boot before main.js falls back to a fresh placeholder
   game instead.

   A guest's own MM.state is a mirror, not the source of truth — saving
   it would just be wrong the moment the real host does something it
   doesn't know about yet, so this only ever runs for solo play or the
   host. See net.js for the parallel (and separate) piece that lets a
   guest's own browser remember which room to rejoin after a reload.
   ═══════════════════════════════════════════ */
window.MM = window.MM || {};

const SNAPSHOT_KEY = "mm-snapshot-v1";
const SAVE_DEBOUNCE_MS = 800;

MM.persist = {
  _timer: null,

  save(s) {
    if (this._timer) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      try {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
          savedAt: Date.now(),
          state: MM.net.serializeState(s)
        }));
      } catch (e) { /* storage full or blocked — play on without the safety net */ }
    }, SAVE_DEBOUNCE_MS);
  },

  load() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null; /* corrupt JSON, private-mode storage quirks — nothing to resume, not a crash */
    }
  },

  clear() {
    clearTimeout(this._timer);
    this._timer = null;
    try { localStorage.removeItem(SNAPSHOT_KEY); } catch (e) { /* fine, it just won't be there next time either */ }
  },

  init() {
    MM.bus.on("state", () => {
      const s = MM.state;
      if (!s || s.phase === MM.PHASES.LOBBY || s.phase === MM.PHASES.GAME_OVER) return;
      if (MM.net.enabled && !MM.net.isHost) return;
      this.save(s);
    });
    /* the actual, reliable "the game just ended" signal — finishTurn()'s
       GAME_OVER path sets the phase but doesn't itself emit "state", so
       this is the one that's guaranteed to fire */
    MM.bus.on("game-over", () => this.clear());
  }
};
