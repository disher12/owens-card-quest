// ===== 🃏 Card Games: play the computer, win 500 O-Bucks =====
// Uses SUITS, RANKS and playingCard() from arcade.js.

function cardEnd(id, result, lines, again) {
  GS.done = true;
  const pay = GAME_PAY[id], st = gameState(id), p = gp();
  let got = 0;
  if (result === "win") { got = payBucks(pay.win, id); st.wins = (st.wins || 0) + 1; confetti(200, "#ffc531"); fanfare(6); }
  else if (result === "tie" && pay.cost) payTickets(pay.cost); // a tie gives the ticket back
  else beep(150, 0.4, "sawtooth", 0.05);
  persist();
  const [ico, head] = { win: ["🏆", "YOU WIN!"], lose: ["🤖", "The computer wins this time"], tie: ["🤝", pay.cost ? "It's a tie! Your ticket is back." : "It's a tie!"] }[result];
  gsBody(`<div class="gs-intro"><div class="gs-big-ico">${ico}</div><h2>${head}</h2>
    ${lines.map((l) => `<p>${l}</p>`).join("")}
    ${got ? `<div class="gs-chips big"><span>${coin} +${fmt(got)}</span></div>` : ""}
    <p class="muted">You've won ${st.wins || 0} of ${st.plays} games · You have 🎟️ ${p.tickets}</p>
    <div class="btn-row center"><button class="btn big" id="ar-again" ${p.tickets < pay.cost ? "disabled" : ""}>${p.tickets < pay.cost ? "Out of tickets" : pay.cost ? `Play again (🎟️ ${pay.cost})` : "Play again"}</button><button class="btn btn-ghost" id="ar-done">Done</button></div></div>`);
  $("ar-again").onclick = again;
  $("ar-done").onclick = closeGameScreen;
}
const freshDeck = () => shuffle(Array.from({ length: 52 }, (_, i) => ({ r: i % 13, s: Math.floor(i / 13) })));
const isRed = (c) => SUITS[c.s][1] === "red";

// =================== ⚔️ WAR ===================
// Each flip: the higher card wins both (Aces high). On a tie it's WAR: the game stops,
// each side lays 3 cards face down plus a war card, and you tap to reveal the war card.
// A tie on the war card means another war. The winner takes every card, and the
// face-down cards flip over so you can see what you won (Aces glow!).
function playWar() {
  if (!arcadeStart("war")) return;
  const val = (c) => (c.r === 0 ? 14 : c.r + 1);
  const deck = freshDeck();
  GS = { me: deck.slice(0, 26), cpu: deck.slice(26), myWon: 0, cpuWon: 0, pot: { me: [], cpu: [] }, phase: "ready", msg: "", winner: "", wars: 0 };
  openGameScreen("⚔️ War", () => GS.done || confirm("Quit this game?"));

  // one side's cards on the table: small overlapping cards, the newest one big
  const side = (who) => {
    const pot = GS.pot[who];
    if (!pot.length) return `<div class="war-row">${playingCard(null, true)}</div>`;
    const won = GS.winner === who;
    return `<div class="war-row ${pot.length > 1 ? "has-war" : ""}">${pot.map((x, i) => {
      const last = i === pot.length - 1;
      const cls = `${last ? "" : "mini"} ${x.down ? "was-down" : ""} ${won && x.c.r === 0 && GS.phase === "ready" ? "ace-win" : ""}`;
      return playingCard(x.c, x.hidden, cls);
    }).join("")}</div>`;
  };
  const draw = () => {
    gsStatus(`<span>You ${GS.myWon}</span><span>🤖 ${GS.cpuWon}</span><span>🂠 ${GS.me.length} left</span>`);
    const war = GS.phase === "war", over = !GS.me.length && GS.phase === "ready";
    gsBody(`<div class="war ${war ? "at-war" : ""}">
      <div class="war-who">🤖 Computer · won <b>${GS.cpuWon}</b></div>
      ${side("cpu")}
      <div class="hl-msg war-msg"><span>${GS.msg || "Tap Flip! The higher card wins both. Aces are high."}</span></div>
      ${side("me")}
      <div class="war-who">🙂 You · won <b>${GS.myWon}</b></div>
      <div class="war-btns">${war
        ? `<button class="btn big war-go" id="war-reveal">⚔️ Flip the war card!</button>`
        : `<button class="btn big" id="war-flip" ${over ? "disabled" : ""}>Flip</button><button class="btn btn-ghost" id="war-fast" ${over ? "disabled" : ""}>Fast ⏩</button>`}</div>
      <div class="muted center">${war ? "3 cards face down each, then the war card decides it. The winner takes them all!" : `Win more cards than the computer by the end of the deck to win ${coin} ${GAME_PAY.war.win}. Fast ⏩ flips quickly and stops at every war.`}</div>
    </div>`);
    if (war) $("war-reveal").onclick = reveal;
    else { $("war-flip").onclick = () => { flipOnce(); after(); }; $("war-fast").onclick = fast; }
  };
  // decide the newest face-up pair
  const settle = () => {
    const a = GS.pot.me[GS.pot.me.length - 1].c, b = GS.pot.cpu[GS.pot.cpu.length - 1].c;
    const total = GS.pot.me.length + GS.pot.cpu.length;
    if (val(a) === val(b)) {
      GS.wars++;
      if (!GS.me.length) { // out of cards: split what's on the table
        GS.myWon += total / 2; GS.cpuWon += total / 2; GS.phase = "ready"; GS.winner = "";
        GS.msg = `Another tie, but there are no cards left, so you split the ${total} cards.`;
        return;
      }
      const n = Math.min(3, GS.me.length - 1);
      for (let k = 0; k < n; k++) { GS.pot.me.push({ c: GS.me.pop(), hidden: true, down: true }); GS.pot.cpu.push({ c: GS.cpu.pop(), hidden: true, down: true }); }
      GS.pot.me.push({ c: GS.me.pop(), hidden: true }); GS.pot.cpu.push({ c: GS.cpu.pop(), hidden: true });
      GS.phase = "war"; GS.winner = "";
      GS.msg = `⚔️ ${GS.wars > 1 ? "DOUBLE WAR!" : "WAR!"} It's a tie: <b>${RANKS[a.r]}</b> vs <b>${RANKS[b.r]}</b>`;
      return;
    }
    const meWins = val(a) > val(b), who = meWins ? "me" : "cpu";
    [...GS.pot.me, ...GS.pot.cpu].forEach((x) => { x.hidden = false; }); // show what was face down
    if (meWins) GS.myWon += total; else GS.cpuWon += total;
    const aces = GS.pot[meWins ? "me" : "cpu"].concat(GS.pot[meWins ? "cpu" : "me"]).filter((x) => x.c.r === 0).length;
    GS.winner = who; GS.phase = "ready";
    if (GS.wars) GS.msg = meWins ? `🎉 You WIN the war and all <b>${total}</b> cards!${aces ? ` Including ${aces === 1 ? "an Ace" : aces + " Aces"}! 🅰️` : ""}` : `😬 The computer wins the war and all <b>${total}</b> cards.`;
    else GS.msg = meWins ? `✅ You win! ${RANKS[a.r]} beats ${RANKS[b.r]}` : `❌ Computer wins. ${RANKS[b.r]} beats ${RANKS[a.r]}`;
    GS.lastWar = GS.wars; GS.wars = 0;
  };
  const flipOnce = () => {
    if (GS.done || GS.phase !== "ready" || !GS.me.length) return;
    GS.pot = { me: [{ c: GS.me.pop() }], cpu: [{ c: GS.cpu.pop() }] };
    settle();
  };
  const reveal = () => {
    GS.pot.me[GS.pot.me.length - 1].hidden = false; GS.pot.cpu[GS.pot.cpu.length - 1].hidden = false;
    settle(); after();
  };
  const sound = () => {
    if (GS.phase === "war") return beep(220, 0.35, "square", 0.06);
    if (GS.lastWar) { GS.winner === "me" ? (fanfare(3), confetti(60, "#ffc531")) : beep(150, 0.4, "sawtooth", 0.05); GS.lastWar = 0; return; }
    tick();
  };
  const after = () => {
    sound(); draw();
    if (!GS.me.length && GS.phase === "ready") setTimeout(finish, 1600);
  };
  const fast = () => { // flip quickly, but stop at every war so you can see it
    $("war-fast").disabled = $("war-flip").disabled = true;
    const step = () => {
      if (GS.done) return;
      flipOnce(); tick(); draw();
      if (GS.phase === "war" || !GS.me.length) return after();
      setTimeout(step, 140);
    };
    step();
  };
  const finish = () => cardEnd("war", GS.myWon > GS.cpuWon ? "win" : GS.myWon < GS.cpuWon ? "lose" : "tie",
    [`You won ${GS.myWon} cards. The computer won ${GS.cpuWon}.`, "War is all luck. Every game is a fresh start!"], playWar);
  draw();
}

// =================== 🧠 MEMORY MATCH (vs. the computer) ===================
const MM_PAIRS = 8, MM_CPU_MEMORY = 0.55; // chance the computer remembers a card it sees
const MM_SYMBOLS = [["🏀", "Basketball"], ["🏈", "Football"], ["⚾", "Baseball"], ["⚽", "Soccer ball"], ["🎾", "Tennis"], ["🏐", "Volleyball"],
  ["🏒", "Hockey stick"], ["🥅", "Goal net"], ["🏆", "Trophy"], ["👟", "Sneaker"], ["🧢", "Cap"], ["🧤", "Glove"], ["🥊", "Boxing glove"],
  ["🏓", "Ping pong"], ["⛳", "Golf"], ["🛹", "Skateboard"], ["🥇", "Gold medal"], ["🏉", "Rugby ball"], ["⛸️", "Ice skate"], ["🎳", "Bowling"]];
const mmSym = ([e, name]) => `<div class="mm-sym"><span>${e}</span><small>${name}</small></div>`;
function mmFace(pl) {
  const t = LEAGUE.teams[pl.teamId];
  return `<div class="mm-face" style="--c1:${t.c1};--c2:${t.c2}"><b>${initials(pl.name)}</b><span>${esc(pl.name.split(" ").slice(1).join(" "))}</span><i>${"★".repeat(pl.stars)}</i></div>`;
}
function playMemoryMatch() {
  if (!arcadeStart("memmatch")) return;
  // 8 sports pictures, picked from a bigger set so every game looks a little different
  const ids = shuffle(MM_SYMBOLS).slice(0, MM_PAIRS);
  GS = { tiles: shuffle([...ids, ...ids]).map((pid) => ({ pid, open: false, gone: false, who: "" })), flipped: [], turn: "me", busy: false, me: 0, cpu: 0, mem: new Map() };
  openGameScreen("🧠 Memory Match", () => GS.done || confirm("Quit this game?"));
  const see = (i) => { if (Math.random() < MM_CPU_MEMORY) GS.mem.set(i, GS.tiles[i].pid); };
  const draw = (msg) => {
    gsStatus(`<span>You ${GS.me}</span><span>🤖 ${GS.cpu}</span>`);
    gsBody(`<div class="mm">
      <div class="hl-msg">${msg || (GS.turn === "me" ? "Your turn: flip 2 cards" : "🤖 Computer's turn...")}</div>
      <div class="mm-grid">${GS.tiles.map((t, i) => `<button class="mm-tile ${t.open || t.gone ? "open" : ""} ${t.gone ? "gone " + t.who : ""}" data-i="${i}">${t.open || t.gone ? mmSym(t.pid) : "❓"}</button>`).join("")}</div>
      <div class="muted center">Find more matching pairs than the computer to win ${coin} ${GAME_PAY.memmatch.win}. Match a pair and you go again. The computer remembers some cards, so watch closely!</div>
    </div>`);
    $("gs-body").querySelectorAll(".mm-tile").forEach((b) => b.onclick = () => tap(+b.dataset.i));
  };
  const open = (i) => { GS.tiles[i].open = true; GS.flipped.push(i); see(i); tick(); };
  const resolve = (who) => {
    const [x, y] = GS.flipped; GS.flipped = [];
    const match = GS.tiles[x].pid === GS.tiles[y].pid;
    if (match) {
      [x, y].forEach((i) => { GS.tiles[i].gone = true; GS.tiles[i].who = who; GS.tiles[i].open = false; GS.mem.delete(i); });
      GS[who]++;
      who === "me" ? cha() : beep(300, 0.15, "triangle", 0.05);
    } else [x, y].forEach((i) => { GS.tiles[i].open = false; });
    if (GS.me + GS.cpu === MM_PAIRS) {
      draw();
      return setTimeout(() => cardEnd("memmatch", GS.me > GS.cpu ? "win" : GS.me < GS.cpu ? "lose" : "tie", [`You found ${GS.me} pairs. The computer found ${GS.cpu}.`], playMemoryMatch), 900);
    }
    if (!match) GS.turn = who === "me" ? "cpu" : "me";
    draw(match ? (who === "me" ? "✅ A match! Go again." : "🤖 The computer found a match.") : undefined);
    if (GS.turn === "cpu") setTimeout(cpuTurn, 900);
  };
  const tap = (i) => {
    const t = GS.tiles[i];
    if (GS.turn !== "me" || GS.busy || t.open || t.gone || GS.done) return;
    open(i); draw();
    if (GS.flipped.length === 2) { GS.busy = true; setTimeout(() => { if (GS !== S) return; GS.busy = false; resolve("me"); }, 1000); }
  };
  const S = GS;
  const cpuTurn = () => {
    if (GS !== S || GS.done) return;
    const live = (i) => !GS.tiles[i].gone;
    const known = [...GS.mem.entries()].filter(([i]) => live(i));
    const unknown = GS.tiles.map((_, i) => i).filter((i) => live(i) && !GS.mem.has(i));
    let a, b;
    const pair = known.find(([i, pid]) => known.some(([j, q]) => j !== i && q === pid));
    if (pair) { a = pair[0]; b = known.find(([j, q]) => j !== a && q === pair[1])[0]; }
    else {
      a = unknown.length ? pick(unknown) : pick(known)[0];
      const mate = known.find(([j, q]) => j !== a && q === GS.tiles[a].pid);
      const rest = unknown.filter((i) => i !== a);
      b = mate ? mate[0] : rest.length ? pick(rest) : pick(GS.tiles.map((_, i) => i).filter((i) => live(i) && i !== a));
    }
    open(a); draw();
    setTimeout(() => { if (GS !== S || GS.done) return; open(b); draw(); setTimeout(() => GS === S && resolve("cpu"), 1000); }, 700);
  };
  draw();
}

// =================== 🂡 SOLITAIRE (Klondike, draw 1) ===================
function playSolitaire() {
  if (!arcadeStart("solitaire")) return;
  const deck = freshDeck().map((c) => ({ ...c, up: false }));
  const tab = Array.from({ length: 7 }, (_, i) => { const col = deck.splice(0, i + 1); col[i].up = true; return col; });
  GS = { tab, stock: deck, waste: [], found: [[], [], [], []], moves: 0, t0: Date.now() };
  openGameScreen("🂡 Solitaire", () => GS.done || confirm("Give up this game?"));
  const card = (c, attrs) => c.up ? `<div class="sc ${isRed(c) ? "red" : "black"}" ${attrs}><span>${RANKS[c.r]}${SUITS[c.s][0]}</span><b>${SUITS[c.s][0]}</b></div>` : `<div class="sc back" ${attrs}></div>`;
  const slot = (inner, attrs, label = "") => `<div class="sc-slot" ${attrs}>${inner || label}</div>`;
  const canFound = (c) => GS.found[c.s].length === c.r;
  const canTab = (c, col) => { const t = GS.tab[col]; if (!t.length) return c.r === 12; const top = t[t.length - 1]; return top.up && isRed(top) !== isRed(c) && top.r === c.r + 1; };
  const flipTops = () => GS.tab.forEach((t) => { if (t.length && !t[t.length - 1].up) t[t.length - 1].up = true; });
  const won = () => GS.found.every((f) => f.length === 13);
  const canAuto = () => !GS.stock.length && !GS.waste.length && GS.tab.every((t) => t.every((c) => c.up));
  const bestCol = (c, from) => { // prefer a column with cards, then an empty column
    const cols = [0, 1, 2, 3, 4, 5, 6].filter((k) => k !== from && canTab(c, k));
    return cols.find((k) => GS.tab[k].length) ?? cols[0];
  };
  const draw = (shakeKey) => {
    const mins = Math.floor((Date.now() - GS.t0) / 60000);
    gsStatus(`<span>Moves ${GS.moves}</span><span>⏱️ ${mins}m</span>`);
    const w = GS.waste[GS.waste.length - 1];
    gsBody(`<div class="sol">
      <div class="sol-top">
        ${slot(GS.stock.length ? card({ up: false }, "") : "↻", `data-a="stock"`)}
        ${slot(w ? card(w, `data-a="waste"`) : "", "")}
        <div class="sol-gap"></div>
        ${GS.found.map((f, k) => slot(f.length ? card(f[f.length - 1], `data-a="found" data-f="${k}"`) : "", "", `<span class="sc-ghost">${SUITS[k][0]}</span>`)).join("")}
      </div>
      <div class="sol-tab">${GS.tab.map((t, col) => {
        let off = 0;
        const cards = t.map((c, j) => { const html = card(c, `data-a="tab" data-col="${col}" data-j="${j}" style="top:calc(var(--cw) * ${off.toFixed(2)})"`); off += c.up ? 0.42 : 0.18; return html; }).join("");
        return `<div class="sol-col" data-a="empty" data-col="${col}" style="height:calc(var(--cw) * ${(off + 1.4).toFixed(2)})">${cards}</div>`;
      }).join("")}</div>
      <div class="btn-row center">${canAuto() ? `<button class="btn big" id="sol-auto">✨ Auto-finish</button>` : ""}</div>
      <div class="muted center">Tap a card to move it. Build down in alternating colors (red on black). Only a King goes in an empty spot. Move every card up to the 4 suit piles to win ${coin} ${GAME_PAY.solitaire.win}.</div>
    </div>`);
    if (shakeKey) { const el = $("gs-body").querySelector(shakeKey); if (el) el.classList.add("shake"); }
    if ($("sol-auto")) $("sol-auto").onclick = autoFinish;
  };
  const moved = () => { GS.moves++; flipTops(); tick(); if (won()) return finish(); draw(); };
  const autoFinish = () => {
    const step = () => {
      for (let col = 0; col < 7; col++) { const t = GS.tab[col]; const c = t[t.length - 1]; if (c && canFound(c)) { GS.found[c.s].push(t.pop()); GS.moves++; tick(); draw(); return setTimeout(step, 90); } }
      if (won()) finish();
    };
    step();
  };
  const finish = () => { const m = Math.max(1, Math.round((Date.now() - GS.t0) / 60000)); draw(); setTimeout(() => cardEnd("solitaire", "win", [`Cleared in ${GS.moves} moves and ${m} minute${m === 1 ? "" : "s"}!`], playSolitaire), 600); };
  $("gs-body").onclick = (e) => {
    if (GS.done) return;
    const el = e.target.closest("[data-a]"); if (!el) return;
    const a = el.dataset.a;
    if (a === "stock") {
      if (GS.stock.length) { const c = GS.stock.pop(); c.up = true; GS.waste.push(c); }
      else if (GS.waste.length) { GS.stock = GS.waste.reverse().map((c) => ({ ...c, up: false })); GS.waste = []; }
      tick(); return draw();
    }
    if (a === "waste") {
      const c = GS.waste[GS.waste.length - 1];
      if (canFound(c)) { GS.found[c.s].push(GS.waste.pop()); return moved(); }
      const k = bestCol(c, -1);
      if (k !== undefined) { GS.tab[k].push(GS.waste.pop()); return moved(); }
      return draw(`[data-a="waste"]`);
    }
    if (a === "found") {
      const f = GS.found[+el.dataset.f], c = f[f.length - 1];
      const k = bestCol(c, -1);
      if (k !== undefined) { GS.tab[k].push(f.pop()); return moved(); }
      return draw();
    }
    if (a === "tab") {
      const col = +el.dataset.col, j = +el.dataset.j, t = GS.tab[col], c = t[j];
      if (!c.up) return;
      if (j === t.length - 1 && canFound(c)) { GS.found[c.s].push(t.pop()); return moved(); }
      const k = bestCol(c, col);
      if (k !== undefined && !(c.r === 12 && j === 0 && !GS.tab[k].length)) { GS.tab[k].push(...t.splice(j)); return moved(); }
      return draw(`[data-col="${col}"][data-j="${j}"]`);
    }
  };
  draw();
}

// =================== 🏀 CARD BATTLE (your own cards vs. the computer) ===================
const CB_CATS = { pts: ["🏀", "Points", "ppg"], reb: ["🙌", "Rebounds", "rpg"], ast: ["🤝", "Assists", "apg"] };
// Better versions of a card are stronger: +10% for each parallel step (a Grail is +60%), +10% for an OSA 9 or 10.
function cbBoost(c) { return r2(1 + 0.1 * (c.ver || 0) + (c.grade >= 9 ? 0.1 : 0)); }
function cbStat(c, cat) { return Math.round(LEAGUE.players[c.playerId][CB_CATS[cat][2]] * cbBoost(c) * 10) / 10; }
function cbRow(c, cat, attrs = "") {
  const pl = LEAGUE.players[c.playerId], b = cbBoost(c);
  const verName = c.loaner ? "Loaner card" : RARITIES[c.ver].label + (c.grade >= 9 ? ` · OSA ${c.grade}` : "");
  return `<button class="cb-card" ${attrs}>${mmFace(pl)}<div class="cb-info"><b>${esc(pl.name)}</b><span class="muted">${verName}${b > 1 ? ` · <span class="cb-boost">×${b} boost</span>` : ""}</span>
    <div class="cb-stats">${Object.keys(CB_CATS).map((k) => `<span class="${k === cat ? "hot" : ""}">${CB_CATS[k][0]} ${cbStat(c, k)}</span>`).join("")}</div></div></button>`;
}
function playCardBattle() {
  const p = gp();
  let pool = p.cards.slice().sort((a, b) => b.value - a.value).slice(0, 40);
  while (pool.length < 3) { // not enough cards yet: borrow some
    const pl = pick(LEAGUE.players.filter((x) => x.stars <= 2));
    pool.push({ id: "loan" + pool.length, playerId: pl.id, ver: 0, loaner: true });
  }
  GS = { picks: [] };
  openGameScreen("🏀 Card Battle", () => GS.done || !GS.started || confirm("Quit this game?"));
  gsStatus("");
  gsBody(`<div class="cb">
    <div class="hl-msg">Pick 3 of your cards for your team</div>
    <div class="muted center">There are 3 rounds: Points, Rebounds and Assists. Better versions of a card get a boost (+10% for each parallel step, and a Grail is +60%).</div>
    <div class="cb-list">${pool.map((c, i) => cbRow(c, null, `data-i="${i}"`)).join("")}</div>
    <div class="btn-row center cb-go"><button class="btn big" id="cb-go" disabled>Battle!${GAME_PAY.battle.cost ? ` (🎟️ ${GAME_PAY.battle.cost})` : ""}</button></div>
  </div>`);
  $("gs-body").querySelectorAll("[data-i]").forEach((b) => b.onclick = () => {
    const i = +b.dataset.i;
    if (GS.picks.includes(i)) GS.picks = GS.picks.filter((x) => x !== i);
    else if (GS.picks.length < 3) GS.picks.push(i);
    $("gs-body").querySelectorAll("[data-i]").forEach((x) => x.classList.toggle("on", GS.picks.includes(+x.dataset.i)));
    $("cb-go").disabled = GS.picks.length !== 3;
  });
  $("cb-go").onclick = () => startBattle(GS.picks.map((i) => pool[i]));
}
function startBattle(mine) {
  if (!arcadeStart("battle")) return;
  // the computer's team: players with the same star levels as yours, with random versions
  const cpu = mine.map((c) => {
    const st = LEAGUE.players[c.playerId].stars;
    const pl = pick(LEAGUE.players.filter((x) => x.stars === st && !mine.some((m) => m.playerId === x.id)));
    // the computer's versions follow yours, a little lower on average, so better cards help without auto-winning
    return { playerId: pl.id, ver: Math.min(6, Math.max(0, (c.ver || 0) - 1 + ri(0, 1))), cpu: true };
  });
  const cats = shuffle(Object.keys(CB_CATS));
  // the computer plans which card to use each round: usually a smart plan, sometimes a random one
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const scale = { pts: 30, reb: 10, ast: 8 };
  const score = (perm) => perm.reduce((s, ci, r) => s + cbStat(cpu[ci], cats[r]) / scale[cats[r]], 0);
  const plan = Math.random() < 0.6 ? perms.slice().sort((a, b) => score(b) - score(a))[0] : pick(perms);
  GS = { mine, cpu, cats, plan, round: 0, used: [], cpuUsed: [], me: 0, them: 0, started: true };
  const team = (cards, used, who) => `<div class="cb-team ${who}">${cards.map((c, i) => `<div class="cb-mini ${used.includes(i) ? "used" : ""}">${mmFace(LEAGUE.players[c.playerId])}<span>${Object.keys(CB_CATS).map((k) => `${CB_CATS[k][0]}${cbStat(c, k)}`).join(" ")}</span></div>`).join("")}</div>`;
  const draw = () => {
    const cat = cats[GS.round], [ico, name] = CB_CATS[cat];
    gsStatus(`<span>Round ${GS.round + 1}/3</span><span>You ${GS.me}</span><span>🤖 ${GS.them}</span>`);
    gsBody(`<div class="cb">
      <div class="muted center">🤖 The computer's team (you can see them, so plan ahead!)</div>
      ${team(cpu, GS.cpuUsed, "them")}
      <div class="cb-round">Round ${GS.round + 1}: ${ico} <b>${name.toUpperCase()}</b></div>
      <div class="cb-order muted">Rounds: ${cats.map((k, r) => `<span class="${r === GS.round ? "hot" : r < GS.round ? "done" : ""}">${CB_CATS[k][0]} ${CB_CATS[k][1]}</span>`).join(" → ")}</div>
      <div class="hl-msg">Who do you send in? (Each card plays once.)</div>
      <div class="cb-list">${mine.map((c, i) => GS.used.includes(i) ? "" : cbRow(c, cat, `data-m="${i}"`)).join("")}</div>
    </div>`);
    $("gs-body").querySelectorAll("[data-m]").forEach((b) => b.onclick = () => play(+b.dataset.m));
  };
  const play = (i) => {
    const cat = cats[GS.round], ci = plan[GS.round];
    const a = cbStat(mine[i], cat), b = cbStat(cpu[ci], cat);
    GS.used.push(i); GS.cpuUsed.push(ci);
    let msg;
    if (a > b) { GS.me++; msg = "✅ You win the round!"; cha(); } else if (a < b) { GS.them++; msg = "❌ The computer wins the round."; beep(180, 0.25, "sawtooth", 0.05); } else msg = "🤝 A tie round!";
    const pl = (c) => LEAGUE.players[c.playerId];
    gsBody(`<div class="cb">
      <div class="cb-round">${CB_CATS[cat][0]} <b>${CB_CATS[cat][1].toUpperCase()}</b></div>
      <div class="cb-vs">
        <div>${mmFace(pl(mine[i]))}<b>${esc(pl(mine[i]).name)}</b><div class="cb-num ${a >= b ? "win" : ""}">${a}</div><span class="muted">You</span></div>
        <div class="hl-vs">VS</div>
        <div>${mmFace(pl(cpu[ci]))}<b>${esc(pl(cpu[ci]).name)}</b><div class="cb-num ${b >= a ? "win" : ""}">${b}</div><span class="muted">🤖 Computer</span></div>
      </div>
      <div class="hl-msg">${msg}</div>
      <div class="btn-row center"><button class="btn big" id="cb-next">${GS.round < 2 ? "Next round" : "See who won"}</button></div>
    </div>`);
    gsStatus(`<span>Round ${GS.round + 1}/3</span><span>You ${GS.me}</span><span>🤖 ${GS.them}</span>`);
    $("cb-next").onclick = () => {
      GS.round++;
      if (GS.round < 3) return draw();
      cardEnd("battle", GS.me > GS.them ? "win" : GS.me < GS.them ? "lose" : "tie", [`You won ${GS.me} round${GS.me === 1 ? "" : "s"}, the computer won ${GS.them}.`, "Tip: save your best scorer for Points and your best passer for Assists. Better card versions get a boost!"], playCardBattle);
    };
  };
  draw();
}

registerGame({ id: "war", name: "War", kind: "Cards", ico: "⚔️", desc: "Flip against the computer. The higher card wins. Pure luck!", play: playWar });
registerGame({ id: "memmatch", name: "Memory Match", kind: "Cards", ico: "🧠", desc: "Find the matching sports pictures before the computer does.", play: playMemoryMatch });
registerGame({ id: "solitaire", name: "Solitaire", kind: "Cards", ico: "🂡", desc: "The classic. Tap a card to move it. Clear the board to win.", play: playSolitaire });
registerGame({ id: "battle", name: "Card Battle", kind: "Cards", ico: "🏀", desc: "Pick 3 of YOUR cards and beat the computer in Points, Rebounds and Assists.", play: playCardBattle });
