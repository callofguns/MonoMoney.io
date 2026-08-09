/* ═══════════════════════════════════════════
   Release ladder
   One entry per update. `status` drives the whole
   build-status UI, so adding a release here is all
   it takes to update what the game reports.
     shipped → playable right now
     next    → being built
     planned → queued
   ═══════════════════════════════════════════ */
window.MM = window.MM || {};

MM.VERSION = "V4.7";

MM.RELEASES = [
  {
    v: "V1", name: "Board & dice", status: "shipped",
    items: [
      "40-tile board with all 8 colour groups, airports, utilities and corners",
      "Two dice with doubles, and three doubles sending you to prison",
      "Turn engine: you play first, three bots play themselves",
      "Token movement, prison cell, bail and the just-passing lane",
      "START salary of $200 every lap",
      "Earnings Tax, Premium Tax and the vacation pot they feed",
      "Hover any tile for its price and full rent ladder",
      "Event log, chat, player balances and the live market tape"
    ]
  },
  {
    v: "V1.1", name: "Blue table & build status", status: "shipped",
    items: [
      "Whole table recoloured to a blue palette",
      "Updates numbered V1, V1.5, V2 instead of phases",
      "Build-status list in the lobby and on the home screen",
      "Tax tiles and player rows fixed after the first round of testing"
    ]
  },
  {
    v: "V1.5", name: "Property & rent", status: "shipped",
    items: [
      "Buy the tile you land on from a deed card showing its full rent ladder",
      "Rent collection, doubled on a completed colour group",
      "Airport rent that scales with how many you hold, utilities that scale with the dice",
      "Houses and hotels, built evenly across a set, shown on the board",
      "Mortgage for half the price, lift it later for 10% more",
      "Auctions when a deed is declined — you bid against the bots",
      "28 Surprise and Treasure cards: moves, fines, repairs, get-out-of-prison",
      "Short of cash? Buildings sell and deeds mortgage automatically before you fold",
      "Bankruptcy hands your whole estate to whoever broke you",
      "Baseline bot buying and building (personalities arrive in V2.5)"
    ]
  },
  {
    v: "V2", name: "The exchange", status: "shipped",
    items: [
      "Buy and sell shares in all five companies from the Market tab",
      "Dividends paid every time you pass START",
      "Price charts: a sparkline per listing, a full chart in the trade panel",
      "Twelve market headlines that move a company or the whole tape",
      "Four insider cards in the decks that move a share price",
      "Fundamentals: airports lift SKY, utilities lift VLT, houses lift BRK, cash in play lifts AUR",
      "Your own orders nudge the price — big trades cost you",
      "Shares sell before deeds get mortgaged when you're short",
      "Portfolio value and dividends folded into net worth"
    ]
  },
  {
    v: "V2.0.1", name: "Changelog order", status: "shipped",
    items: [
      "The update log now reads newest first, oldest at the bottom",
      "What's still being built sits below the line, in the order it'll arrive"
    ]
  },
  {
    v: "V2.5", name: "Bot brains", status: "shipped",
    items: [
      "The Tycoon buys almost anything and pours every spare dollar into buildings — it will sell shares to fund a hotel",
      "The Banker keeps a $500 cushion, buys the fattest dividend and holds it",
      "The Shark pays over the odds to deny you your last tile, and trades the dips",
      "The Wildcard coin-flips its way through both the board and the tape",
      "Bot skill now bites: casual keeps a bigger cushion and second-guesses, ruthless commits",
      "Auction limits follow personality — risk appetite, set-completion and blocking all move the ceiling",
      "Cost basis tracked per holding, so bots take profits and you see your P/L",
      "Bots say something when they do something characteristic"
    ]
  },
  {
    v: "V3", name: "Trades & dashboard", status: "shipped",
    items: [
      "Trades tab: build a bundle of cash, deeds and shares and put it to any bot",
      "Bots value every offer through their own personality — the Banker overpays for yield, the Shark won't hand over a set-completing tile for less than triple",
      "Bots occasionally offer to buy a property from you too, priced by who's asking",
      "Dashboard: a net-worth line for every player, round by round, plus a cash/property/shares/rent breakdown",
      "Game over now ends on a proper screen — final standings, a net-worth chart and a Play again button",
      "Rent collected per player tracked all game, shown on the dashboard"
    ]
  },
  {
    v: "V3.0.1", name: "Slower pace", status: "shipped",
    items: [
      "Every pause in a turn runs ~40% longer — landing on a tile, a bot deciding to buy, staying in prison, the gap before the next player",
      "Bots take longer to act on their turn, scaled by bot skill",
      "The dice tumble for a full second before settling",
      "Tokens now step across the board more slowly",
      "Auction bids and bot card reveals hold a beat longer too"
    ]
  },
  {
    v: "V3.1", name: "Built for phones", status: "shipped",
    items: [
      "The board itself was the problem: it was capped at 320px on a phone regardless of screen size — now it fills the width, sticks to the top of the screen as you scroll, and stays legible on anything from an iPhone SE to a Pro Max",
      "No hover on a touchscreen, so tapping a tile now shows the same price-and-rent card hover does on desktop",
      "Player list, actions and the Market/Properties/Trades tabs now come right after the board — chat and the share link moved below them",
      "Every button, tab and toggle sized up to a real touch target on a touchscreen, independent of screen width",
      "Text inputs no longer trigger iOS's zoom-on-focus",
      "No more 300ms tap delay or the grey flash Android/iOS show on every button press",
      "A widescreen table (net worth, game over) fades at the edge to signal it scrolls sideways, instead of just clipping"
    ]
  },
  {
    v: "V3.2", name: "Know your stock", status: "shipped",
    items: [
      "An ⓘ next to every listing in the Market tab, and another in its trade panel, opens what actually moves that stock",
      "Sector, dividend yield and a plain volatility read (low/medium/high) for all five companies",
      "The fundamental driver behind each price, in plain language — airports for SKY, utilities for VLT, buildings for BRK, cash on hand for AUR, and why TCH has none and runs on headlines alone",
      "Every headline and insider card that can move that specific stock, pulled live from the same data the market runs on — so the explanation can never drift out of sync with the game",
      "A note on order flow and random drift, so the price bar makes sense even on a quiet round"
    ]
  },
  {
    v: "V4", name: "Play with friends", status: "shipped",
    items: [
      "A real \"Play with friends\" — create a room from the home screen and get a code, or join one someone sent you; up to three other people can take the seats bots used to fill",
      "Whoever creates the room runs the actual game, exactly like a solo game always has — everyone else's screen is a live view that sends their roll, buy, bid and trade back to be applied for real",
      "Every decision still shows up as the same familiar deed card, auction bid or trade offer — just on the deciding player's own screen, never anyone else's",
      "A seat's colour is fixed whether a person or a bot ends up sitting in it, so a human taking over the Banker's seat doesn't reshuffle anyone else's identity",
      "Chat, the event log, dice and prices all stay in sync across every connected screen",
      "A dropped connection can rejoin the same room and seat with the same code — the game picks up where it left off",
      "Not yet: a seat that goes quiet doesn't hand itself to a bot — the table just waits",
      "Needs a small relay server of your own to actually connect two devices — one's included in <code>server/</code> with instructions to run or deploy it; it can't work through a sandboxed preview link"
    ]
  },
  {
    v: "V4.1", name: "Trade with anyone", status: "shipped",
    items: [
      "The Trades tab now lists every live player, not just the bots — pick another person at the table and put a deal to them the same way you would a bot",
      "A person actually gets asked, on their own screen — the exact same accept/decline card a bot's own offers already use — instead of a bot's instant, personality-driven yes or no",
      "Proposing shows an immediate \"offer sent\" note since a person's answer isn't instant; the eventual shake-on-it or turn-down lands in the event log for the whole table to see",
      "Connection hiccups from the last update carry over here too — an offer sent while someone's briefly disconnected is held and delivered the moment they're back, not lost",
      "A more reliable reconnect after a dropped connection, and messages sent while someone was briefly offline now arrive once they're back instead of vanishing",
      "The Bankrupt button is smaller and asks you to confirm — resigning is permanent, so it's no longer one accidental tap away"
    ]
  },
  {
    v: "V4.2", name: "A cleaner market", status: "shipped",
    items: [
      "Fixed Max sometimes leaving Buy or Sell greyed out, or trading the wrong amount — the two buttons now have their own Max, one next to Buy for the most you can afford and one next to Sell for everything you hold",
      "The Market tab is now the same board-centred popup as Trades, with a button in its old spot to open it",
      "The scrolling ticker across the top no longer auto-plays a tape — it's a static bar with all five listings, each with its own small line chart, in the same place all game",
      "The event log is gone from the game screen — the board reads cleaner, and chat, dice and prices still update live"
    ]
  },
  {
    v: "V4.3", name: "End turns, mystery bots, a real pause", status: "shipped",
    items: [
      "An End Turn button next to Roll — on your own turn, before you've rolled, you can hop it and pass play on instead",
      "Bots no longer play under their strategy's own name — every game deals them a fresh, random goofy name instead, so the roster doesn't hand you a cheat sheet on how they'll trade or bid",
      "Solo games now actually pause the moment you open Market, Trades, or any other popup — a bot mid-turn holds exactly where it was and picks back up the instant you close it, instead of quietly playing itself out while you're looking elsewhere",
      "Play with friends never pauses this way — other people at the table are relying on the game moving whether or not you have a menu open"
    ]
  },
  {
    v: "V4.4", name: "A friendlier table", status: "shipped",
    items: [
      "Bots are noticeably more willing to trade — every personality's bar for accepting an offer dropped by roughly half, and they'll propose their own trades to you far more often too",
      "A bot still won't hand over the last piece of a set for cheap — the Shark especially — but the penalty for asking is softer than before, so a genuinely fair offer has a real shot",
      "Play with friends: a dropped connection that goes silently dead (common on a free-tier host, or a flaky wifi/NAT) is now actively detected and cleaned up instead of hanging forever with no error",
      "A joined player's own screen now actually shows the dice rolling and the token moving during someone else's turn, instead of sitting still until the next sync snapped everything into place"
    ]
  },
  {
    v: "V4.5", name: "A closed tab isn't game over", status: "shipped",
    items: [
      "Solo and hosted games now save themselves as you play — close the tab, lose power, whatever — and reopening the page picks the same game back up instead of starting a fresh one",
      "If you were hosting a room, everyone still connected gets caught up to where you left off the moment you're back, without them having to do anything",
      "A guest's own closed tab works the same way — reopening the page rejoins the same room and seat, and the host catches you up like any other reconnect",
      "Anything that was genuinely mid-flight when the tab closed (a roll, a move, a pending decision) restarts cleanly at the top of that turn rather than getting stuck"
    ]
  },
  {
    v: "V4.6", name: "Real second players, a fair exchange", status: "shipped",
    items: [
      "Fixed a real exploit: buying then immediately selling the same shares (or the other way around) used to hand you free money off your own price impact — a trade now always executes at the worse of the two prices, so a round trip costs the spread instead of paying it out",
      "Fixed two tabs on the same device silently merging into one seat — testing multiplayer by opening a second tab or window on the same computer looked like a phantom player whose turn played itself and whose chat went nowhere; that's now rejected with a clear message instead of quietly corrupting the room",
      "The End Turn button now takes over the Roll the dice button's own spot the moment a turn is fully resolved, instead of sitting on a disabled placeholder for a fixed beat — click it to move things along immediately rather than wait every turn"
    ]
  },
  {
    v: "V4.7", name: "A visible wait", status: "shipped",
    items: [
      "Create room and Join room now show a spinner and say Connecting… the moment you click — a free relay server can take a real 30-60 seconds to wake up from a cold sleep, and that used to just look like the button doing nothing",
      "Still waiting past a few seconds? The button says so plainly (\"Still waking the server up…\") instead of leaving you guessing whether it's stuck",
      "Either way it lands — a room made, a room joined, or an error like a bad code — the button lets go and goes back to normal on its own"
    ]
  }
];

MM.STATUS_LABEL = { shipped: "Working", next: "Building next", planned: "Planned" };

MM.currentRelease = () => MM.RELEASES.find((r) => r.v === MM.VERSION);
MM.releasesBy = (status) => MM.RELEASES.filter((r) => r.status === status);

/* Reading order for the changelog: what shipped, newest first — then what's
   still coming, in the order it will arrive. RELEASES itself stays in build
   order, so a new entry only ever gets appended in the right place. */
MM.changelog = () => ({
  shipped: MM.releasesBy("shipped").slice().reverse(),
  upcoming: MM.RELEASES.filter((r) => r.status !== "shipped")
});
