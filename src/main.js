/* ═══════════════════════════════════════════
   Bootstrap · wires the DOM to the engine
   ═══════════════════════════════════════════ */
window.MM = window.MM || {};

/* ── tiny synth so the table isn't silent (no asset files) ── */
MM.sfx = {
  on: true,
  ctx: null,
  ensure() {
    if (!this.ctx && window.AudioContext) this.ctx = new AudioContext();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  blip(freq, dur, type, vol) {
    if (!this.on) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol || 0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  },
  dice() { for (let n = 0; n < 4; n++) setTimeout(() => this.blip(180 + Math.random() * 220, 0.07, "square", 0.03), n * 90); },
  step() { this.blip(520, 0.05, "sine", 0.025); },
  cash(up) { this.blip(up ? 780 : 220, 0.16, "triangle", 0.05); },
  jail() { this.blip(140, 0.4, "sawtooth", 0.05); }
};

MM.app = {
  async boot() {
    MM.net.init();
    MM.screens.init();
    MM.panels.init();
    MM.diceUI.init(document.getElementById("dice-tray"));
    MM.deal.init();
    MM.renderer.init(
      document.getElementById("board"),
      document.getElementById("board-wrap"),
      document.getElementById("board-center")
    );
    MM.persist.init();

    this.action = document.getElementById("primary-action");
    this.endTurnBtn = document.getElementById("end-turn-action");
    document.querySelectorAll(".ver-chip").forEach((c) => (c.textContent = MM.VERSION));
    this.bindHome();
    this.bindTable();
    this.bindBus();
    this.bindFriends();

    const relayField = document.getElementById("relay-url");
    if (relayField) relayField.value = MM.net.relayUrl || "";

    /* whoever's OWN connection just dropped won't get a fresh roster
       telling them so — this is the one thing that fires regardless */
    MM.net.onRoster(() => {
      document.getElementById("net-status").hidden = !MM.net.connectionLost;
    });

    const resumed = await this.tryResume();
    if (!resumed) {
      /* a game object exists from the lobby on, so the board has something to show */
      this.newGame("You");
      MM.screens.show("home");

      /* an invite link carries ?room=CODE — hand it straight to the join form */
      const invited = new URLSearchParams(location.search).get("room");
      if (invited) {
        document.getElementById("friends-panel").hidden = false;
        this.setFriendsTab("join");
        document.getElementById("join-code").value = invited.toUpperCase();
      }
    }
  },

  /* ── picking back up after a fully closed tab, not just a dropped
     socket — see net.js's _lastConnect persistence and persist.js's
     state snapshot. Runs once, at boot, before any placeholder game
     exists. Anything that goes wrong here (a stale/incompatible
     snapshot, a room that's since expired) just falls back to the
     normal fresh-game boot rather than risk a broken page load. ── */
  async tryResume() {
    const lastConnect = MM.net.loadLastConnect();

    /* a guest has nothing of its own worth restoring — its MM.state was
       only ever a mirror. Reclaim the seat and let the host (if it's
       still around) catch it up the exact same way any other
       reconnect already does */
    if (lastConnect && lastConnect.role === "guest") {
      try {
        await MM.net.resumeConnection(lastConnect);
      } catch (e) {
        MM.net._clearLastConnect();
        return false;
      }
      this.enterGuestWait();
      return true;
    }

    const snap = MM.persist.load();
    if (!snap || !snap.state || snap.state.phase === MM.PHASES.LOBBY) return false;

    MM.net.applyState(snap.state);

    /* reconnect BEFORE the turn engine restarts — resumeInProgress()
       below can immediately kick off a bot's turn, and a bot proposing
       a trade to a human or asking one to decide something reads
       MM.net.isMine()/sends over MM.net.ws right away. Doing this the
       other way around risks a decision going out — silently, since
       send() no-ops on a socket that isn't open yet — to a connection
       that doesn't exist yet, and hanging forever waiting on it. */
    if (lastConnect && lastConnect.role === "host") {
      try {
        await MM.net.resumeConnection(lastConnect);
      } catch (e) {
        MM.net._clearLastConnect(); /* couldn't get the room back — the restored game still plays on solo-style */
      }
    }

    this.resumeInProgress(MM.state);

    /* whoever's still connected needs the restored state too — this is
       the one direction the existing reconnect-catch-up logic doesn't
       already cover on its own (it watches for OTHER seats reconnecting,
       not this one coming back after being gone itself) */
    if (MM.net.enabled && MM.net.isHost) MM.net.scheduleStateSync();

    MM.screens.mode("game");
    MM.screens.show("table");
    MM.renderer.resize();
    MM.panels.renderAll();
    MM.panels.renderTicker();
    this.syncAction();
    return true;
  },

  /* whatever was mid-flight — a roll, a token still walking, someone
     deciding on a card or an auction — died with the old tab; there's
     nothing left to resolve it, so the safest restart point is the top
     of whoever's turn it already was. TURN_END is the one phase that
     was already cleanly between turns — nextPlayer() picks up exactly
     where the old tab's own pending timer would have. Either way,
     startTurn() (called directly, or via nextPlayer()) re-kicks a
     bot's turn if that's who it is, the same as any other handoff. */
  resumeInProgress(s) {
    MM.turn.busy = false;
    if (s.phase === MM.PHASES.TURN_END) return MM.turn.nextPlayer(s);
    if (s.phase !== MM.PHASES.AWAIT_ROLL) MM.setPhase(s, MM.PHASES.AWAIT_ROLL);
    MM.turn.startTurn(s);
  },

  /* re-run whenever a setting changes in the lobby, or a guest's roster
     changes — `humans` is undefined (solo, seat 0 = the nickname you
     typed) unless a room is live, in which case it's every connected
     seat, host included */
  newGame(nickname) {
    const humans = MM.net.enabled
      ? MM.net.roster.filter((r) => r.connected).map((r) => ({ seat: r.seat, name: r.name }))
      : undefined;
    const wantPlayers = +document.getElementById("set-players").value;
    const settingsPlayers = humans ? Math.max(wantPlayers, humans.length) : wantPlayers;

    const s = MM.createGame({
      nickname: nickname || "You",
      humans,
      settings: {
        players: settingsPlayers,
        startingCash: +document.getElementById("set-cash").value,
        volatility: document.getElementById("set-vol").value,
        botDelay: { casual: 1900, normal: 1300, ruthless: 800 }[document.getElementById("set-skill").value]
      }
    });
    document.getElementById("room-link").value = MM.net.enabled
      ? location.origin + location.pathname + "?room=" + MM.net.roomCode
      : "https://monomoney.io/" + s.room;
    MM.panels.renderRules();
    MM.panels.renderBots();
    MM.panels.renderStatus();
    MM.panels.renderAll();
    MM.panels.renderTicker();
    MM.renderer.invalidate();
    this.syncAction();
    return s;
  },

  /* ── home ───────────────────────────────── */
  bindHome() {
    document.getElementById("join-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.enterLobby();
    });

    document.querySelector('[data-action="quick-3"]').addEventListener("click", () => {
      document.getElementById("set-players").value = "4";
      this.enterLobby();
    });
    document.querySelector('[data-action="quick-1"]').addEventListener("click", () => {
      document.getElementById("set-players").value = "2";
      this.enterLobby();
    });

    document.querySelectorAll('[data-action="show-rules"]').forEach((b) =>
      b.addEventListener("click", () => MM.screens.rulesModal()));
    document.querySelectorAll('[data-action="show-market-intro"]').forEach((b) =>
      b.addEventListener("click", () => MM.screens.marketModal()));
    document.querySelectorAll('[data-action="show-status"]').forEach((b) =>
      b.addEventListener("click", () => MM.screens.statusModal()));
    document.querySelectorAll('[data-action="toggle-sound"]').forEach((b) =>
      b.addEventListener("click", () => {
        MM.sfx.on = !MM.sfx.on;
        document.querySelectorAll('[data-action="toggle-sound"]').forEach((x) => {
          x.textContent = MM.sfx.on ? "🔊" : "🔇";
        });
        if (MM.sfx.on) MM.sfx.blip(660, 0.1);
      }));
  },

  enterLobby() {
    const nick = (document.getElementById("nickname").value || "").trim().slice(0, 14);
    this.newGame(nick || "You");
    MM.screens.mode("lobby");
    MM.screens.show("table");
    MM.sfx.ensure();

    clearInterval(this.lobbyTape);
    this.lobbyTape = setInterval(() => {
      if (MM.state.phase === MM.PHASES.LOBBY) MM.driftMarket(MM.state);
      else clearInterval(this.lobbyTape);
    }, 4500);
  },

  /* ── play with friends ──────────────────── */
  bindFriends() {
    const panel = document.getElementById("friends-panel");

    document.getElementById("friends-toggle").addEventListener("click", () => {
      panel.hidden = !panel.hidden;
    });

    panel.querySelectorAll("[data-friends-tab]").forEach((t) =>
      t.addEventListener("click", () => this.setFriendsTab(t.dataset.friendsTab)));

    document.querySelector('[data-action="create-room"]').addEventListener("click", () => this.createRoom());
    document.querySelector('[data-action="join-room"]').addEventListener("click", () => this.joinRoomFlow());
    document.querySelector('[data-action="leave-room"]').addEventListener("click", () => this.leaveRoom());

    MM.net.onRoster(() => {
      /* the host's own placeholder game reflects the live headcount —
         a joined 4th seat should never sit dim as "not seated" because
         the dropdown still says 2 */
      if (MM.net.enabled && MM.net.isHost && MM.state && MM.state.phase === MM.PHASES.LOBBY) {
        this.newGame(MM.net.myPlayer(MM.state).name);
      }
      this.renderWaitRoom();
    });
  },

  setFriendsTab(name) {
    document.querySelectorAll("[data-friends-tab]").forEach((t) => t.classList.toggle("is-active", t.dataset.friendsTab === name));
    document.querySelectorAll("[data-friends-pane]").forEach((p) => (p.hidden = p.dataset.friendsPane !== name));
  },

  showFriendsError(msg) {
    const el = document.getElementById("friends-error");
    el.textContent = msg;
    el.hidden = false;
  },
  clearFriendsError() {
    document.getElementById("friends-error").hidden = true;
  },

  /* a free relay host (Render's free tier, most likely) can sit asleep
     between games and take a real 30-60s to answer the first connection
     of the day — with no feedback that read as the button just not
     working. This swaps the button's own label for a spinner for exactly
     as long as the connect promise is pending, and says so plainly if
     it's still going a few seconds in rather than leaving it ambiguous. */
  setRoomBtnLoading(btn, loading, loadingText) {
    clearTimeout(btn._mmLoadingTimer);
    if (loading) {
      if (btn.dataset.label === undefined) btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.classList.add("is-loading");
      btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span>${loadingText}`;
      btn._mmLoadingTimer = setTimeout(() => {
        btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span>Still waking the server up…`;
      }, 6000);
    } else {
      btn.disabled = false;
      btn.classList.remove("is-loading");
      btn.textContent = btn.dataset.label ?? btn.textContent;
    }
  },

  /* the relay's reconnect-by-clientId logic — the same mechanism that
     lets a dropped connection reclaim its own seat — has one collision
     case: two tabs/windows on the SAME device share localStorage, so
     they share the browser's clientId too. The second tab isn't a
     reconnect, it's a different person's seat colliding with one
     that's still actively connected, and the relay now rejects that
     outright rather than silently handing the seat over (which used
     to look like chat going nowhere and a "second player's" turn
     playing itself — really just two tabs fighting over one seat). */
  friendlyNetError(reason) {
    return reason === "room-not-found" ? "No room with that code — check it and try again."
      : reason === "already-started" ? "That game already started."
      : reason === "room-full" ? "That room is full."
      : reason === "already-connected-elsewhere" ? "This device is already connected to that room in another tab or window — open the invite link on a different device or browser to add a second real player."
      : reason;
  },

  async createRoom() {
    const nick = (document.getElementById("nickname").value || "").trim().slice(0, 14) || "Host";
    const relay = document.getElementById("relay-url").value.trim();
    this.clearFriendsError();
    const btn = document.querySelector('[data-action="create-room"]');
    this.setRoomBtnLoading(btn, true, "Connecting…");
    try {
      await MM.net.hostRoom(nick, relay);
    } catch (e) {
      this.setRoomBtnLoading(btn, false);
      this.showFriendsError(this.friendlyNetError(e.message));
      return;
    }
    this.setRoomBtnLoading(btn, false);
    this.enterLobby();
  },

  async joinRoomFlow() {
    const nick = (document.getElementById("nickname").value || "").trim().slice(0, 14) || "Player";
    const relay = document.getElementById("relay-url").value.trim();
    const code = (document.getElementById("join-code").value || "").trim().toUpperCase();
    this.clearFriendsError();
    if (!code) return this.showFriendsError("Enter the room code you were sent.");
    const btn = document.querySelector('[data-action="join-room"]');
    this.setRoomBtnLoading(btn, true, "Connecting…");
    try {
      await MM.net.joinRoom(code, nick, relay);
    } catch (e) {
      this.setRoomBtnLoading(btn, false);
      this.showFriendsError(this.friendlyNetError(e.message));
      return;
    }
    this.setRoomBtnLoading(btn, false);
    this.enterGuestWait();
  },

  leaveRoom() {
    MM.net.leave();
    clearInterval(this.lobbyTape);
    this.newGame("You");
    MM.screens.show("home");
  },

  /* a guest sits here from the moment they join until the host actually
     starts the game — no settings to see or touch, just who's at the
     table so far */
  enterGuestWait() {
    MM.screens.mode("guest-wait");
    MM.screens.show("table");
    MM.sfx.ensure();
    this.renderWaitRoom();
    this.syncAction();

    if (this._offWaitWatch) this._offWaitWatch();
    this._offWaitWatch = MM.bus.on("state", () => {
      if (!MM.state || MM.state.phase === MM.PHASES.LOBBY) return;
      this._offWaitWatch();
      this._offWaitWatch = null;
      MM.screens.mode("game");
      MM.renderer.resize();
      MM.panels.renderAll();
      MM.panels.renderTicker();
    });
  },

  renderWaitRoom() {
    if (!MM.net.enabled || MM.net.isHost) return;
    const codeEl = document.getElementById("wait-room-code");
    if (codeEl) codeEl.textContent = MM.net.roomCode || "—";

    const box = document.getElementById("wait-roster");
    if (!box) return;
    box.innerHTML = MM.net.roster.map((r) => `
      <div class="bot-row">
        <div class="avatar" style="--pcolor:${(MM.SEAT_META[r.seat] || MM.SEAT_META[0]).hex}">
          ${r.seat === MM.net.mySeat ? "😀" : (MM.SEAT_META[r.seat] || MM.SEAT_META[0]).avatar}
        </div>
        <div><b>${r.name}${r.seat === MM.net.mySeat ? " (you)" : ""}</b><i>${r.connected ? (r.seat === 0 ? "Host" : "Joined") : "Reconnecting…"}</i></div>
      </div>`).join("");
  },

  /* ── table ──────────────────────────────── */
  bindTable() {
    ["set-players", "set-cash", "set-skill", "set-vol"].forEach((id) => {
      document.getElementById(id).addEventListener("change", () => {
        if (MM.state.phase !== MM.PHASES.LOBBY) return;
        if (MM.net.enabled && !MM.net.isHost) return;
        this.newGame(MM.net.myPlayer(MM.state).name);
      });
    });

    this.action.addEventListener("click", () => this.primary());
    this.endTurnBtn.addEventListener("click", () => MM.net.act("skipTurn"));

    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input, select, textarea")) return;
      if (e.code === "Space" || e.code === "Enter") {
        if (!this.action.disabled && MM.state && MM.state.phase !== MM.PHASES.LOBBY) {
          e.preventDefault();
          this.primary();
        }
      }
    });

    document.querySelector('[data-action="copy-link"]').addEventListener("click", (e) => {
      const field = document.getElementById("room-link");
      navigator.clipboard && navigator.clipboard.writeText(field.value);
      e.target.textContent = "Copied";
      setTimeout(() => (e.target.textContent = "Copy"), 1400);
    });

    document.querySelector('[data-action="bankrupt"]').addEventListener("click", () => {
      if (MM.state.phase === MM.PHASES.LOBBY) return;
      MM.screens.bankruptModal();
    });

    document.querySelector('[data-action="show-dashboard"]').addEventListener("click", () => MM.dashboardUI.open());

    /* the game-over and bankrupt-confirm modals' own buttons are content,
       not fixed controls — catch them by delegation since the modal body
       is rebuilt each time */
    document.addEventListener("click", (e) => {
      if (e.target.closest('[data-action="rematch"]')) {
        this.rematch();
        MM.screens.closeModal();
      }
      if (e.target.closest('[data-action="confirm-bankrupt"]')) {
        MM.net.act("resign");
        MM.screens.closeModal();
      }
    });

    /* Trades isn't a tab-panel anymore — it opens as its own popup — so
       only the two real tabs take part in the switching logic here */
    document.querySelectorAll(".tab[data-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".tab[data-tab]").forEach((t) => t.classList.toggle("is-active", t === tab));
        document.querySelectorAll(".tab-panel").forEach((p) =>
          p.classList.toggle("is-active", p.dataset.panel === tab.dataset.tab));
      });
    });

    document.querySelector('[data-action="open-trades"]').addEventListener("click", () => MM.tradeUI.open());
    document.querySelector('[data-action="open-market"]').addEventListener("click", () => MM.marketUI.openPopup());

    document.getElementById("chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("chat-input");
      const text = input.value.trim();
      if (!text) return;
      MM.net.act("chat", { text });
      input.value = "";
      if (!MM.net.enabled || MM.net.isHost) {
        const bot = MM.state.players.filter((p) => p.bot && p.alive)[0];
        if (bot && MM.state.rng.chance(0.5)) {
          setTimeout(() => MM.chat(MM.state, bot.name, MM.state.rng.pick(MM.BOT_LINES.bigMoney), bot.hex), 900);
        }
      }
    });
  },

  primary() {
    const s = MM.state;
    if (s.phase === MM.PHASES.LOBBY) return this.startGame();
    if (s.phase === MM.PHASES.GAME_OVER) return this.rematch();
    if (s.phase === MM.PHASES.AWAIT_ROLL && MM.net.isMine(MM.currentPlayer(s))) MM.net.act("roll");
    if (s.phase === MM.PHASES.TURN_END && MM.net.isMine(MM.currentPlayer(s))) MM.net.act("confirmTurnEnd");
  },

  rematch() {
    if (MM.net.enabled && !MM.net.isHost) return; /* only the host restarts the table */
    this.newGame(MM.net.myPlayer(MM.state).name);
    MM.screens.mode("lobby");
    this.syncAction();
  },

  startGame() {
    if (MM.net.enabled && !MM.net.isHost) return;
    const s = MM.state;
    MM.net.lockRoom();
    MM.screens.mode("game");
    MM.renderer.resize();
    s.players.filter((p) => p.bot).forEach((p, n) => {
      setTimeout(() => MM.chat(s, p.name, s.rng.pick(MM.BOT_LINES.greet), p.hex), 500 + n * 700);
    });
    MM.turn.begin(s);
  },

  /* ── button label follows the machine ───── */
  syncAction() {
    const s = MM.state;
    const btn = this.action;
    const endBtn = this.endTurnBtn;
    const waitingForHost = MM.net.enabled && !MM.net.isHost;

    if (!s || s.phase === MM.PHASES.LOBBY) {
      btn.textContent = waitingForHost ? "Waiting for host to start…" : "Start Game";
      btn.disabled = waitingForHost;
      endBtn.hidden = true;
      return;
    }
    if (s.phase === MM.PHASES.GAME_OVER) {
      btn.textContent = waitingForHost ? "Waiting for host…" : "Play again";
      btn.disabled = waitingForHost;
      endBtn.hidden = true;
      return;
    }
    const p = MM.currentPlayer(s);
    if (s.phase === MM.PHASES.AWAIT_ROLL) {
      const mine = MM.net.isMine(p);
      btn.textContent = p.bot ? `${p.name} is thinking…` : mine ? (p.jailed ? "Roll for doubles" : "Roll the dice") : `Waiting for ${p.name}…`;
      btn.disabled = !mine;
      /* only the human whose turn it actually is can hop it, and only
         before the dice are down — a bot never needs the option */
      endBtn.hidden = p.bot || !mine;
    } else if (s.phase === MM.PHASES.TURN_END) {
      /* everything this turn is done — nothing left to roll, nothing
         left to decide. Roll the dice's own slot becomes End Turn
         instead of sitting on a disabled "…" for the fixed pace beat,
         so whoever just went can move things along immediately rather
         than wait it out every single turn */
      const mine = MM.net.isMine(p);
      btn.textContent = mine ? "End Turn" : "…";
      btn.disabled = !mine;
      endBtn.hidden = true;
    } else {
      btn.textContent = s.phase === MM.PHASES.ROLLING ? "Rolling…"
        : s.phase === MM.PHASES.MOVING ? "Moving…"
        : s.phase === MM.PHASES.DECIDING ? "Your move…"
        : "…";
      btn.disabled = true;
      endBtn.hidden = true;
    }
  },

  bindBus() {
    MM.bus.on("phase", () => this.syncAction());
    MM.bus.on("turn", () => this.syncAction());
    /* on a guest, "turn"/"phase" can arrive slightly before the debounced
       "state" sync that actually replaces MM.state — this is the backstop
       that leaves the button reading correctly no matter the order */
    MM.bus.on("state", () => this.syncAction());
    MM.bus.on("dice", (d) => {
      MM.sfx.dice();
      /* turn.js already awaited this directly wherever it actually
         rolled — solo, or the host. A guest never runs that code, so
         without this its dice tray would just silently snap straight
         to the final face with no roll at all */
      if (MM.net.enabled && !MM.net.isHost) MM.diceUI.roll(d);
    });
    MM.bus.on("jailed", () => MM.sfx.jail());
    MM.bus.on("moved", () => MM.sfx.step());
    MM.bus.on("cash", (e) => MM.sfx.cash(e.amount > 0));

    /* these two mutate state.chat directly, so only the browser actually
       running the engine may act on them — on a guest they'd just be a
       chat line nobody else's screen ever sees */
    MM.bus.on("pass-go", (p) => {
      if ((MM.net.enabled && !MM.net.isHost) || !p.bot) return;
      if (MM.state.rng.chance(0.35)) MM.chat(MM.state, p.name, MM.state.rng.pick(MM.BOT_LINES.passGo), p.hex);
    });

    MM.bus.on("turn", (p) => {
      if ((MM.net.enabled && !MM.net.isHost) || !p.bot || !p.jailed) return;
      if (MM.state.rng.chance(0.4)) MM.chat(MM.state, p.name, MM.state.rng.pick(MM.BOT_LINES.jail), p.hex);
    });

    MM.bus.on("game-over", (winner) => {
      setTimeout(() => MM.screens.gameOverModal(winner), 500);
    });
  }
};

document.addEventListener("DOMContentLoaded", () => MM.app.boot());
