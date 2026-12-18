// ===== ♟️ Board & Adventure games: all FREE =====
// Four in a Row, Checkers, Logic Grid, Fast Break, Treasure Dungeon.
// Timers check `GS === S` because GS becomes null when the game screen closes.

function pickLevel(title, desc, levels, onPick) {
  openModal(`<h2>${title}</h2><div class="muted">${desc}</div>
    <div class="lvl-list">${levels.map((l, i) => `<button class="band-opt" data-l="${i}"><b>${l.name} · win ${coin} ${l.prize.toLocaleString()}</b><span class="muted" style="margin:0">${l.note}</span></button>`).join("")}</div>
    <div class="modal-actions"><button class="btn btn-ghost" id="lvl-close">Back</button></div>`);
  $("gen-modal-box").querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { closeModals(); onPick(levels[+b.dataset.l]); });
  $("lvl-close").onclick = closeModals;
}
// result: win | lose | draw | over. pay = prize paid now for a win; earned = already paid during play.
function freeEnd(id, { result, pay = 0, earned = 0, lines = [], again, score }) {
  GS.done = true;
  const st = gameState(id);
  st.plays = (st.plays || 0) + 1;
  if (score !== undefined) st.best = Math.max(st.best || 0, score);
  let got = earned;
  if (result === "win" && pay) { got += payBucks(pay, id); st.wins = (st.wins || 0) + 1; confetti(200, "#ffc531"); fanfare(6); }
  else if (result === "lose") beep(150, 0.4, "sawtooth", 0.05);
  persist();
  const [ico, head] = { win: ["🏆", "YOU WIN!"], lose: ["🤖", "The computer wins this time"], draw: ["🤝", "It's a draw!"], over: ["🏁", "Nice run!"] }[result];
  const record = result === "over" ? `Best: ${st.best || 0}` : `You've won ${st.wins || 0} of ${st.plays} games`;
  gsBody(`<div class="gs-intro"><div class="gs-big-ico">${ico}</div><h2>${head}</h2>
    ${lines.map((l) => `<p>${l}</p>`).join("")}
    ${got ? `<div class="gs-chips big"><span>${coin} +${fmt(got)}</span></div>` : ""}
    <p class="muted">${record}</p>
    <div class="btn-row center"><button class="btn big" id="ar-again">Play again</button><button class="btn btn-ghost" id="ar-done">Done</button></div></div>`);
  $("ar-again").onclick = again;
  $("ar-done").onclick = closeGameScreen;
}
function levelsFor(id, extra) {
  const pay = GAME_PAY[id];
  return [
    { name: "Easy", prize: pay.easy, ...extra[0] },
    { name: "Medium", prize: pay.medium, ...extra[1] },
    { name: "Hard", prize: pay.hard, ...extra[2] },
  ];
}

// =================== 🔴 FOUR IN A ROW ===================
const C4_LINES = (() => {
  const L = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [];
    for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr > 5 || cc < 0 || cc > 6) break; cells.push(rr * 7 + cc); }
    if (cells.length === 4) L.push(cells);
  }
  return L;
})();
const C4_ORDER = [3, 2, 4, 1, 5, 0, 6]; // try the middle first
function c4Winner(b) { for (const L of C4_LINES) { const s = b[L[0]]; if (s && s === b[L[1]] && s === b[L[2]] && s === b[L[3]]) return { who: s, line: L }; } return null; }
function c4Drop(b, col) { for (let r = 5; r >= 0; r--) if (!b[r * 7 + col]) return r * 7 + col; return -1; }
function c4Score(b) { // good for the computer (-1) = positive
  let s = 0;
  for (let r = 0; r < 6; r++) s += b[r * 7 + 3] === -1 ? 3 : b[r * 7 + 3] === 1 ? -3 : 0;
  for (const L of C4_LINES) {
    let cpu = 0, me = 0;
    for (const i of L) { if (b[i] === -1) cpu++; else if (b[i] === 1) me++; }
    if (cpu && me) continue;
    s += cpu === 3 ? 5 : cpu === 2 ? 2 : 0;
    s -= me === 3 ? 6 : me === 2 ? 2 : 0;
  }
  return s;
}
function c4Minimax(b, depth, a, beta, cpuTurn) {
  const w = c4Winner(b);
  if (w) return w.who === -1 ? 100000 + depth : -100000 - depth;
  if (depth === 0 || b.every((x) => x)) return c4Score(b);
  let best = cpuTurn ? -Infinity : Infinity;
  for (const col of C4_ORDER) {
    const i = c4Drop(b, col); if (i < 0) continue;
    b[i] = cpuTurn ? -1 : 1;
    const v = c4Minimax(b, depth - 1, a, beta, !cpuTurn);
    b[i] = 0;
    if (cpuTurn) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (a >= beta) break;
  }
  return best;
}
function c4Best(b, depth) {
  let best = -Infinity, moves = [];
  for (const col of C4_ORDER) {
    const i = c4Drop(b, col); if (i < 0) continue;
    b[i] = -1; const v = c4Minimax(b, depth - 1, -Infinity, Infinity, false); b[i] = 0;
    if (v > best) { best = v; moves = [col]; } else if (v === best) moves.push(col);
  }
  return pick(moves);
}
function playFour() {
  pickLevel("🔴 Four in a Row", "Drop discs into the columns. Get 4 in a row across, up and down, or diagonally before the computer does. You go first!",
    levelsFor("four", [{ depth: 2, rand: 0.45, note: "The computer makes mistakes." }, { depth: 4, rand: 0.08, note: "A real challenge." }, { depth: 6, rand: 0, note: "Thinks 6 moves ahead. Good luck!" }]), startFour);
}
function startFour(L) {
  GS = { b: Array(42).fill(0), turn: "me", last: -1, win: null, over: false };
  const S = GS;
  openGameScreen(`🔴 Four in a Row · ${L.name}`, () => GS.done || confirm("Quit this game?"));
  const draw = (msg) => {
    gsStatus(`<span>${L.name}</span><span>Win ${coin} ${L.prize}</span>`);
    gsBody(`<div class="c4">
      <div class="hl-msg">${msg || (GS.turn === "me" ? "Your turn: tap a column" : "🤖 Thinking...")}</div>
      <div class="c4-board">${GS.b.map((v, i) => `<button class="c4-cell" data-c="${i % 7}"><span class="c4-disc ${v === 1 ? "me" : v === -1 ? "cpu" : ""} ${i === GS.last ? "drop" : ""} ${GS.win && GS.win.line.includes(i) ? "win" : ""}"></span></button>`).join("")}</div>
      <div class="c4-key"><span><i class="c4-disc me"></i> You</span><span><i class="c4-disc cpu"></i> Computer</span></div>
    </div>`);
    $("gs-body").querySelectorAll(".c4-cell").forEach((b) => b.onclick = () => tap(+b.dataset.c));
  };
  const end = () => {
    const w = c4Winner(GS.b);
    if (w) {
      GS.win = w; GS.over = true;
      draw(w.who === 1 ? "🎉 Four in a row!" : "🤖 The computer got four in a row.");
      setTimeout(() => GS === S && freeEnd("four", { result: w.who === 1 ? "win" : "lose", pay: L.prize, lines: [w.who === 1 ? `You beat the computer on ${L.name}!` : "Tip: watch for 3 in a row and block it!"], again: playFour }), 1500);
      return true;
    }
    if (GS.b.every((x) => x)) { GS.over = true; draw("The board is full!"); setTimeout(() => GS === S && freeEnd("four", { result: "draw", lines: ["Nobody got four in a row."], again: playFour }), 1200); return true; }
    return false;
  };
  const tap = (col) => {
    if (GS.turn !== "me" || GS.over) return;
    const i = c4Drop(GS.b, col); if (i < 0) return;
    GS.b[i] = 1; GS.last = i; tick();
    if (end()) return;
    GS.turn = "cpu"; draw();
    setTimeout(() => {
      if (GS !== S) return;
      const legal = C4_ORDER.filter((c) => c4Drop(GS.b, c) >= 0);
      const col2 = Math.random() < L.rand ? pick(legal) : c4Best(GS.b, L.depth);
      const j = c4Drop(GS.b, col2);
      GS.b[j] = -1; GS.last = j; beep(500, 0.05, "triangle", 0.05);
      if (end()) return;
      GS.turn = "me"; draw();
    }, 450);
  };
  draw();
}

// =================== ⚫ CHECKERS ===================
// Board squares 0-63 (row * 8 + col). 1 = your piece, 2 = your king, -1 / -2 = the computer's.
function ckDirs(p) { return Math.abs(p) === 2 ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]; }
function ckJumps(b, from, p, cur, caps, path, out) {
  const r = cur >> 3, c = cur & 7;
  let found = false;
  for (const [dr, dc] of ckDirs(p)) {
    const lr = r + 2 * dr, lc = c + 2 * dc;
    if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
    const mid = (r + dr) * 8 + (c + dc), land = lr * 8 + lc, q = b[mid];
    if (!q || Math.sign(q) === Math.sign(p) || caps.includes(mid)) continue;
    if (b[land] && land !== from) continue;
    found = true;
    const ncaps = [...caps, mid], npath = [...path, land];
    if (Math.abs(p) === 1 && (p === 1 ? lr === 0 : lr === 7)) out.push({ from, to: land, caps: ncaps, path: npath }); // becoming a king ends the turn
    else ckJumps(b, from, p, land, ncaps, npath, out);
  }
  if (!found && caps.length) out.push({ from, to: cur, caps, path });
}
function ckMoves(b, side) {
  const jumps = [], steps = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p || Math.sign(p) !== side) continue;
    const r = i >> 3, c = i & 7;
    for (const [dr, dc] of ckDirs(p)) {
      const r1 = r + dr, c1 = c + dc;
      if (r1 >= 0 && r1 <= 7 && c1 >= 0 && c1 <= 7 && !b[r1 * 8 + c1]) steps.push({ from: i, to: r1 * 8 + c1, caps: [], path: [r1 * 8 + c1] });
    }
    ckJumps(b, i, p, i, [], [], jumps);
  }
  return jumps.length ? jumps : steps; // if you can jump, you must
}
function ckApply(b, m) {
  const n = b.slice(), p = n[m.from];
  n[m.from] = 0; m.caps.forEach((i) => { n[i] = 0; });
  const r = m.to >> 3;
  n[m.to] = p === 1 && r === 0 ? 2 : p === -1 && r === 7 ? -2 : p;
  return n;
}
function ckEval(b) { // good for the computer = positive
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p) continue;
    const r = i >> 3, c = i & 7;
    let v = Math.abs(p) === 2 ? 160 : 100;
    if (p === -1) v += r * 4; if (p === 1) v += (7 - r) * 4;
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) v += 4;
    s += p < 0 ? v : -v;
  }
  return s;
}
function ckSearch(b, depth, a, beta, side) {
  const moves = ckMoves(b, side);
  if (!moves.length) return side === -1 ? -100000 - depth : 100000 + depth;
  if (depth === 0) return ckEval(b);
  let best = side === -1 ? -Infinity : Infinity;
  for (const m of moves) {
    const v = ckSearch(ckApply(b, m), depth - 1, a, beta, -side);
    if (side === -1) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (a >= beta) break;
  }
  return best;
}
function ckBest(b, depth) {
  let best = -Infinity, bm = [];
  for (const m of ckMoves(b, -1)) {
    const v = ckSearch(ckApply(b, m), depth - 1, -Infinity, Infinity, 1);
    if (v > best) { best = v; bm = [m]; } else if (v === best) bm.push(m);
  }
  return pick(bm);
}
function playCheckers() {
  pickLevel("⚫ Checkers", "Move diagonally, jump over the computer's pieces to capture them, and reach the far side to get a 👑 King. Take all their pieces (or leave them with no moves) to win!",
    levelsFor("checkers", [{ depth: 2, rand: 0.4, note: "The computer makes mistakes." }, { depth: 4, rand: 0.05, note: "Plays pretty well." }, { depth: 6, rand: 0, note: "Thinks 6 moves ahead!" }]), startCheckers);
}
function startCheckers(L) {
  const b = Array(64).fill(0);
  for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7; if ((r + c) % 2 === 1) b[i] = r < 3 ? -1 : r > 4 ? 1 : 0; }
  GS = { b, sel: -1, turn: "me", quiet: 0, last: null, over: false };
  const S = GS;
  openGameScreen(`⚫ Checkers · ${L.name}`, () => GS.done || confirm("Quit this game?"));
  const draw = (msg) => {
    const moves = GS.turn === "me" && !GS.over ? ckMoves(GS.b, 1) : [];
    const movable = new Set(moves.map((m) => m.from)), targets = new Set(moves.filter((m) => m.from === GS.sel).map((m) => m.to));
    const count = (s) => GS.b.filter((p) => Math.sign(p) === s).length;
    const mustJump = moves[0] && moves[0].caps.length;
    gsStatus(`<span>You ${count(1)}</span><span>🤖 ${count(-1)}</span><span>${coin} ${L.prize}</span>`);
    gsBody(`<div class="ck">
      <div class="hl-msg">${msg || (GS.turn === "me" ? (mustJump ? "You can jump, so you must! 💥" : "Your turn: tap a piece, then a square") : "🤖 Thinking...")}</div>
      <div class="ck-board">${GS.b.map((p, i) => {
        const dark = ((i >> 3) + (i & 7)) % 2 === 1;
        const cls = [dark ? "dk" : "lt", i === GS.sel ? "sel" : "", targets.has(i) ? "tgt" : "", GS.sel < 0 && movable.has(i) ? "can" : "",
          GS.last && (GS.last.from === i || GS.last.to === i) ? "last" : ""].join(" ");
        return `<button class="ck-sq ${cls}" data-i="${i}">${p ? `<span class="ck-pc ${p > 0 ? "me" : "cpu"}">${Math.abs(p) === 2 ? "👑" : ""}</span>` : ""}</button>`;
      }).join("")}</div>
      <div class="muted center">Glowing pieces can move. Move diagonally toward the top. Jump the computer's pieces to capture them. Reach the top row to become a 👑 King, which moves both ways.</div>
    </div>`);
    $("gs-body").querySelectorAll(".ck-sq").forEach((x) => x.onclick = () => tap(+x.dataset.i));
  };
  const finish = (result, text) => {
    GS.over = true; draw(text);
    setTimeout(() => GS === S && freeEnd("checkers", { result, pay: L.prize, lines: [result === "win" ? `You beat the computer on ${L.name}!` : result === "draw" ? "30 moves each with no captures, so it's a draw." : "Tip: keep your back row home as long as you can. It stops the computer from getting Kings!"], again: playCheckers }), 1500);
  };
  const doMove = (m, side) => {
    GS.b = ckApply(GS.b, m); GS.sel = -1; GS.last = m;
    GS.quiet = m.caps.length ? 0 : GS.quiet + 1;
    m.caps.length ? beep(300, 0.12, "square", 0.06) : tick();
    if (!ckMoves(GS.b, -side).length) return finish(side === 1 ? "win" : "lose", side === 1 ? "🎉 The computer can't move!" : "🤖 You have no moves left.");
    if (GS.quiet >= 60) return finish("draw", "It's a draw!");
    GS.turn = side === 1 ? "cpu" : "me";
    draw(side === -1 && m.caps.length ? `🤖 The computer jumped ${m.caps.length} piece${m.caps.length > 1 ? "s" : ""}!` : undefined);
    if (GS.turn === "cpu") setTimeout(cpu, 550);
  };
  const cpu = () => {
    if (GS !== S || GS.over) return;
    const moves = ckMoves(GS.b, -1);
    doMove(Math.random() < L.rand ? pick(moves) : ckBest(GS.b, L.depth), -1);
  };
  const tap = (i) => {
    if (GS.turn !== "me" || GS.over) return;
    const moves = ckMoves(GS.b, 1);
    if (GS.sel >= 0) { const m = moves.find((x) => x.from === GS.sel && x.to === i); if (m) return doMove(m, 1); }
    if (moves.some((x) => x.from === i)) { GS.sel = i; tick(); return draw(); }
    if (Math.sign(GS.b[i]) === 1) { GS.sel = -1; draw(moves[0].caps.length ? "You must jump! Pick a piece that can jump. 💥" : "That piece can't move right now."); }
  };
  draw();
}

// =================== 🕵️ LOGIC GRID ===================
const LG_NAMES = ["Max", "Ava", "Leo", "Zoe", "Sam", "Mia", "Jay", "Lily", "Ben", "Nora"];
const LG_CATS = [
  { key: "jersey", title: "Jersey", vals: [["#3", "#3"], ["#7", "#7"], ["#12", "#12"], ["#23", "#23"]], pos: (v) => `wears jersey ${v[0]}`, neg: (v) => `does not wear jersey ${v[0]}` },
  { key: "sport", title: "Favorite sport", vals: [["basketball", "🏀"], ["soccer", "⚽"], ["baseball", "⚾"], ["hockey", "🏒"]], pos: (v) => `loves ${v[0]} ${v[1]}`, neg: (v) => `does not love ${v[0]} ${v[1]}` },
  { key: "snack", title: "Snack", vals: [["pizza", "🍕"], ["tacos", "🌮"], ["popcorn", "🍿"], ["apples", "🍎"]], pos: (v) => `brought ${v[0]} ${v[1]}`, neg: (v) => `did not bring ${v[0]} ${v[1]}` },
];
function lgPerms(n) { const out = []; const go = (a, rest) => { if (!rest.length) return out.push(a); rest.forEach((x, i) => go([...a, x], rest.filter((_, j) => j !== i))); }; go([], [...Array(n).keys()]); return out; }
function lgTrue(sol, c) { const p = c.a.k < 0 ? c.a.v : sol[c.a.k].indexOf(c.a.v); return (sol[c.b.k][p] === c.b.v) === c.pos; }
function lgCount(n, K, clues, stopAt = 2) {
  const P = lgPerms(n); let count = 0;
  const go = (k, sol) => {
    if (count >= stopAt) return;
    if (k === K) { if (clues.every((c) => lgTrue(sol, c))) count++; return; }
    for (const p of P) {
      const s = [...sol, p];
      if (clues.every((c) => c.a.k >= k + 1 || c.b.k >= k + 1 || lgTrue(s, c))) go(k + 1, s); // prune with clues we can already check
    }
  };
  go(0, []);
  return count;
}
function makeLogicPuzzle(n, K) {
  const names = shuffle(LG_NAMES).slice(0, n);
  const sol = Array.from({ length: K }, () => shuffle([...Array(n).keys()]));
  const all = [];
  for (let bk = 0; bk < K; bk++) for (let bv = 0; bv < n; bv++) {
    for (let p = 0; p < n; p++) all.push({ a: { k: -1, v: p }, b: { k: bk, v: bv } });
    for (let ak = 0; ak < K; ak++) if (ak !== bk) for (let av = 0; av < n; av++) all.push({ a: { k: ak, v: av }, b: { k: bk, v: bv } });
  }
  all.forEach((c) => { c.pos = true; c.pos = lgTrue(sol, c); });
  // mostly "not" clues, some "is" clues: that makes a fun puzzle instead of a list of answers
  const pool = shuffle(all.filter((c) => !c.pos)).concat(shuffle(all.filter((c) => c.pos)).slice(0, n));
  let clues = [];
  for (const c of shuffle(pool)) { clues.push(c); if (lgCount(n, K, clues) === 1) break; }
  for (const c of shuffle(clues.slice())) { const less = clues.filter((x) => x !== c); if (lgCount(n, K, less) === 1) clues = less; } // remove extra clues
  const cats = LG_CATS.slice(0, K).map((cat) => ({ ...cat, vals: cat.vals.slice(0, n) }));
  const text = (c) => {
    const b = cats[c.b.k], bv = b.vals[c.b.v];
    const tail = c.pos ? b.pos(bv) : b.neg(bv);
    return c.a.k < 0 ? `<b>${names[c.a.v]}</b> ${tail}.` : `The kid who ${cats[c.a.k].pos(cats[c.a.k].vals[c.a.v])} ${tail}.`;
  };
  return { names, sol, cats, clues: shuffle(clues).map(text) };
}
function playLogic() {
  pickLevel("🕵️ Logic Grid", "Read the clues and figure out who has which jersey and favorite sport. Tap a box once for ✗ (no) and twice for ✓ (yes).",
    levelsFor("logic", [{ n: 3, K: 2, note: "3 kids · jersey and sport." }, { n: 4, K: 2, note: "4 kids · jersey and sport." }, { n: 4, K: 3, note: "4 kids · jersey, sport AND snack." }]), startLogic);
}
function startLogic(L) {
  const P = makeLogicPuzzle(L.n, L.K);
  const marks = P.cats.map(() => Array.from({ length: L.n }, () => Array(L.n).fill(""))); // marks[k][person][value]
  GS = { mistakes: 0, hints: 0 };
  const S = GS;
  openGameScreen(`🕵️ Logic Grid · ${L.name}`, () => GS.done || confirm("Quit this puzzle?"));
  const prize = () => Math.max(100, L.prize - 100 * (GS.mistakes + GS.hints));
  const plain2 = (h) => h.replace(/<[^>]+>/g, "");
  const set = (k, p, v, m) => {
    marks[k][p][v] = m;
    if (m === "✓") for (let j = 0; j < L.n; j++) { if (j !== v && !marks[k][p][j]) marks[k][p][j] = "✗"; if (j !== p && !marks[k][j][v]) marks[k][j][v] = "✗"; }
  };
  const complete = () => marks.every((g) => g.every((row) => row.filter((x) => x === "✓").length === 1)) && marks.every((g) => [...Array(L.n).keys()].every((v) => g.filter((row) => row[v] === "✓").length === 1));
  const draw = (msg) => {
    gsStatus(`<span>Prize ${coin} ${prize()}</span>`);
    gsBody(`<div class="lg">
      <div class="lg-clues"><div class="lg-head"><b>Clues</b><button class="btn btn-ghost read-btn" id="lg-read">🔊 Read them to me</button></div>
        <ol>${P.clues.map((c) => `<li>${c}</li>`).join("")}</ol></div>
      ${P.cats.map((cat, k) => `<div class="lg-grid-wrap"><div class="lg-title">${cat.title}</div>
        <table class="lg-grid"><tr><th></th>${cat.vals.map((v) => `<th>${v[1]}</th>`).join("")}</tr>
        ${P.names.map((nm, p) => `<tr><th>${nm}</th>${cat.vals.map((_, v) => `<td><button class="lg-cell ${marks[k][p][v] === "✓" ? "yes" : marks[k][p][v] ? "no" : ""}" data-k="${k}" data-p="${p}" data-v="${v}">${marks[k][p][v]}</button></td>`).join("")}</tr>`).join("")}
        </table></div>`).join("")}
      ${msg ? `<div class="hl-msg">${msg}</div>` : ""}
      <div class="btn-row center"><button class="btn big" id="lg-check" ${complete() ? "" : "disabled"}>Check my answer</button><button class="btn btn-ghost" id="lg-hint">💡 Hint (−100)</button><button class="btn btn-ghost" id="lg-clear">Clear</button></div>
      <div class="muted center">Tap a box: once = ✗ (no), twice = ✓ (yes), three times = empty. A ✓ fills in the ✗'s for you. Each wrong check or hint lowers the prize by 100.</div>
    </div>`);
    $("lg-read").onclick = () => say(P.clues.map(plain2).join(" "));
    $("gs-body").querySelectorAll(".lg-cell").forEach((b) => b.onclick = () => {
      const k = +b.dataset.k, p = +b.dataset.p, v = +b.dataset.v, cur = marks[k][p][v];
      if (cur === "✓") marks[k][p][v] = ""; else if (cur === "✗") set(k, p, v, "✓"); else marks[k][p][v] = "✗";
      tick();
      const y = $("gs-body").scrollTop; draw(); $("gs-body").scrollTop = y;
    });
    $("lg-clear").onclick = () => { marks.forEach((g) => g.forEach((row) => row.fill(""))); draw(); };
    $("lg-hint").onclick = () => {
      for (let k = 0; k < L.K; k++) for (let p = 0; p < L.n; p++) {
        const v = P.sol[k][p];
        if (marks[k][p][v] !== "✓" || marks[k][p].some((x, j) => j !== v && x === "✓")) {
          marks[k][p].fill(""); for (let j = 0; j < L.n; j++) if (marks[k][j][v] === "✓") marks[k][j][v] = "";
          set(k, p, v, "✓"); GS.hints++;
          return draw(`💡 ${P.names[p]}: ${P.cats[k].vals[v][0]} ${P.cats[k].vals[v][1]}`);
        }
      }
    };
    $("lg-check").onclick = () => {
      const right = P.names.filter((_, p) => P.cats.every((_, k) => marks[k][p][P.sol[k][p]] === "✓")).length;
      if (right === L.n) return freeEnd("logic", { result: "win", pay: prize(), lines: ["You cracked the case! 🕵️", GS.mistakes + GS.hints ? `(${GS.mistakes} wrong check${GS.mistakes === 1 ? "" : "s"}, ${GS.hints} hint${GS.hints === 1 ? "" : "s"})` : "Perfect: no hints, no mistakes!"], again: playLogic });
      GS.mistakes++; beep(150, 0.3, "sawtooth", 0.05);
      draw(`Not quite! ${right} of ${L.n} kids are all right. Read the clues again.`);
    };
  };
  draw();
}

// =================== 🏃 FAST BREAK ===================
function playFastBreak() {
  const N = 15, pay = GAME_PAY.fastbreak;
  GS = { snake: [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }], dir: { x: 1, y: 0 }, q: [], ball: null, gold: null, balls: 0, golds: 0, started: false, speed: 170, t: null };
  const S = GS;
  openGameScreen("🏃 Fast Break", () => GS.done || !GS.started || confirm("Quit? You keep what you've earned."));
  gsStatus(`<span>🏀 0</span>`);
  gsBody(`<div class="fb">
    <div class="hl-msg" id="fb-msg">Swipe or tap an arrow to start! Grab the 🏀. Don't hit the walls or your own team.</div>
    <canvas id="fb-cv" width="600" height="600"></canvas>
    <div class="fb-pad"><button data-d="up">⬆️</button><button data-d="left">⬅️</button><button data-d="down">⬇️</button><button data-d="right">➡️</button></div>
    <div class="muted center">🏀 = ${coin} ${pay.perBall} · ⭐ golden ball = ${coin} ${pay.gold}. You get faster with every ball!</div>
  </div>`);
  const cv = $("fb-cv"), ctx = cv.getContext("2d"), C = 600 / N;
  const free = () => { let p; do { p = { x: ri(0, N - 1), y: ri(0, N - 1) }; } while (GS.snake.some((s) => s.x === p.x && s.y === p.y) || (GS.ball && GS.ball.x === p.x && GS.ball.y === p.y)); return p; };
  GS.ball = free();
  const emoji = (e, x, y, size = C * 0.8) => { ctx.font = `${size}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e, x * C + C / 2, y * C + C / 2 + 2); };
  const paint = () => {
    ctx.fillStyle = "#c98d4b"; ctx.fillRect(0, 0, 600, 600);
    ctx.strokeStyle = "rgba(0,0,0,.08)"; for (let i = 0; i < N; i++) { ctx.beginPath(); ctx.moveTo(0, i * C); ctx.lineTo(600, i * C); ctx.stroke(); }
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 592, 592); ctx.beginPath(); ctx.moveTo(300, 4); ctx.lineTo(300, 596); ctx.stroke();
    ctx.beginPath(); ctx.arc(300, 300, 70, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
    emoji("🏀", GS.ball.x, GS.ball.y);
    if (GS.gold) emoji("⭐", GS.gold.x, GS.gold.y);
    GS.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? "#ef4444" : i % 2 ? "#1d4ed8" : "#2563eb";
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(s.x * C + 3, s.y * C + 3, C - 6, C - 6, 10); else ctx.rect(s.x * C + 3, s.y * C + 3, C - 6, C - 6); ctx.fill();
      if (i === 0) emoji("😎", s.x, s.y, C * 0.62);
    });
  };
  const turn = (d) => {
    const D = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d];
    if (!D) return;
    const last = GS.q.length ? GS.q[GS.q.length - 1] : GS.dir;
    if (D.x === -last.x && D.y === -last.y) return; // can't turn straight back
    if (GS.q.length < 3) GS.q.push(D);
    if (!GS.started) { GS.started = true; $("fb-msg").textContent = "Go go go!"; step(); }
  };
  const step = () => {
    if (GS !== S || GS.done) return;
    if (GS.q.length) GS.dir = GS.q.shift();
    const h = { x: GS.snake[0].x + GS.dir.x, y: GS.snake[0].y + GS.dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || GS.snake.some((s) => s.x === h.x && s.y === h.y)) return crash();
    GS.snake.unshift(h);
    if (h.x === GS.ball.x && h.y === GS.ball.y) {
      GS.balls++; cha(); GS.speed = Math.max(75, GS.speed - 4); GS.ball = free();
      if (GS.balls % 6 === 0 && !GS.gold) { GS.gold = free(); GS.goldT = 40; }
    } else if (GS.gold && h.x === GS.gold.x && h.y === GS.gold.y) { GS.golds++; GS.gold = null; fanfare(2); }
    else GS.snake.pop();
    if (GS.gold && --GS.goldT <= 0) GS.gold = null;
    gsStatus(`<span>🏀 ${GS.balls}</span>${GS.golds ? `<span>⭐ ${GS.golds}</span>` : ""}<span>${coin} ${GS.balls * pay.perBall + GS.golds * pay.gold}</span>`);
    paint();
    GS.t = setTimeout(step, GS.speed);
  };
  const crash = () => {
    beep(120, 0.5, "sawtooth", 0.06);
    const earned = payBucks(GS.balls * pay.perBall + GS.golds * pay.gold, "fastbreak");
    setTimeout(() => GS === S && freeEnd("fastbreak", { result: "over", earned, score: GS.balls, lines: [`You grabbed ${GS.balls} basketball${GS.balls === 1 ? "" : "s"}${GS.golds ? ` and ${GS.golds} golden ball${GS.golds === 1 ? "" : "s"}` : ""}!`, "Tip: stay away from the walls and plan your turns early."], again: playFastBreak }), 700);
    GS.done = true;
  };
  const key = (e) => { const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" }[e.key]; if (d) { e.preventDefault(); turn(d); } };
  let tx, ty;
  cv.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; e.preventDefault(); }, { passive: false });
  cv.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  $("gs-body").querySelectorAll(".fb-pad [data-d]").forEach((b) => b.onclick = () => turn(b.dataset.d));
  document.addEventListener("keydown", key);
  GS.cleanup = () => { clearTimeout(S.t); document.removeEventListener("keydown", key); };
  paint();
}

// =================== 🗝️ TREASURE DUNGEON ===================
// 11x11 maze floors. Find the 🗝️ key, open the 🚪 door and take the 🪜 stairs down.
// Monsters ask a question: right answer beats them, wrong costs a ❤️. Progress is saved.
const DG = 11, DG_MONSTERS = ["👾", "🕷️", "🐍", "👻", "🦇", "🧟"];
function dgFloor(floor) {
  const N = DG, g = Array(N * N).fill("#"), at = (x, y) => y * N + x;
  const stack = [[1, 1]]; g[at(1, 1)] = ".";
  while (stack.length) { // carve a maze
    const [x, y] = stack[stack.length - 1];
    const nb = shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2]).filter(([nx, ny]) => nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && g[at(nx, ny)] === "#");
    if (!nb.length) { stack.pop(); continue; }
    const [nx, ny, mx, my] = nb[0]; g[at(mx, my)] = "."; g[at(nx, ny)] = "."; stack.push([nx, ny]);
  }
  for (let k = 0; k < 6; k++) { // a few extra openings so there's more than one way around
    const x = ri(1, N - 2), y = ri(1, N - 2);
    if (g[at(x, y)] !== "#") continue;
    const h = g[at(x - 1, y)] === "." && g[at(x + 1, y)] === ".", v = g[at(x, y - 1)] === "." && g[at(x, y + 1)] === ".";
    if (h !== v) g[at(x, y)] = ".";
  }
  const nbrs = (i) => { const x = i % N, y = (i / N) | 0; return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(x + dx, y + dy)).filter((j) => g[j] !== "#"); };
  const bfs = (s, block) => { const d = new Map([[s, 0]]), q = [s]; while (q.length) { const i = q.shift(); for (const j of nbrs(i)) if (!d.has(j) && j !== block) { d.set(j, d.get(i) + 1); q.push(j); } } return d; };
  const start = at(1, 1), dist = bfs(start);
  const deadEnds = [...dist.keys()].filter((i) => i !== start && nbrs(i).length === 1).sort((a, b) => dist.get(b) - dist.get(a));
  if (!deadEnds.length) return dgFloor(floor); // rare: the extra openings removed every dead end, so roll a new floor
  const stairs = deadEnds[0], door = nbrs(stairs)[0];
  g[stairs] = "S"; g[door] = "D"; // the stairs sit behind the door
  const reach = [...bfs(start, door).keys()];
  const free = (min = 2) => { const c = reach.filter((i) => g[i] === "." && dist.get(i) >= min); return c.length ? pick(c) : null; };
  const k = free(4) ?? free(1); if (k != null) g[k] = "K";
  deadEnds.filter((i) => g[i] === ".").slice(0, 3).forEach((i) => { g[i] = "C"; });
  for (let m = 0; m < Math.min(5, 1 + floor); m++) { const i = free(2); if (i != null) g[i] = "M"; }
  if (floor % 2 === 0 || Math.random() < 0.4) { const i = free(2); if (i != null) g[i] = "P"; }
  return { g: g.join(""), pos: start, seen: [] };
}
function dgQuestion(floor) {
  const band = gp().band, lv = (band === "g45" ? 0 : band === "g68" ? 3 : 6) + Math.min(floor, 6);
  const types = lv <= 2 ? ["add", "sub", "mult"] : lv <= 5 ? ["mult", "div", "add", "pattern", "missing"] : lv <= 8 ? ["mult", "div", "pattern", "missing", "frac"] : ["eq", "sq", "pct", "pattern", "mult"];
  const t = pick(types);
  let text, ans, step = 1;
  if (t === "add") { const a = ri(10, 20 + lv * 15), b = ri(5, 15 + lv * 10); text = `${a} + ${b}`; ans = a + b; step = 10; }
  else if (t === "sub") { const a = ri(20, 60 + lv * 20), b = ri(5, a - 5); text = `${a} − ${b}`; ans = a - b; step = 10; }
  else if (t === "mult") { const m = lv < 3 ? 9 : 12, a = ri(2, m), b = ri(2, m); text = `${a} × ${b}`; ans = a * b; step = a; }
  else if (t === "div") { const b = ri(2, 9 + Math.min(lv, 3)); ans = ri(2, 12); text = `${b * ans} ÷ ${b}`; }
  else if (t === "pattern") { const s = ri(1, 10), d = ri(2, 5 + lv); text = `${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, ?`; ans = s + 4 * d; step = d; }
  else if (t === "missing") { const b = ri(2, 9); ans = ri(2, 10); text = `? × ${b} = ${ans * b}`; }
  else if (t === "frac") { const d = pick([2, 3, 4, 5]); ans = ri(2, 12); text = `1/${d} of ${ans * d}`; }
  else if (t === "eq") { const x = ri(2, 15), a = ri(2, 9), b = ri(1, 20); text = `${a}x + ${b} = ${a * x + b}. x = ?`; ans = x; }
  else if (t === "sq") { const n = ri(4, 15); text = `${n}²`; ans = n * n; step = 2 * n; }
  else { const p = pick([10, 20, 25, 50]), base = ri(2, 20) * 20; text = `${p}% of ${base}`; ans = (p * base) / 100; step = 10; }
  const opts = new Set([ans]);
  for (const o of shuffle([1, -1, 2, -2, step, -step, 10, -10, 5])) { if (opts.size >= 4) break; if (ans + o > 0) opts.add(ans + o); }
  return { text: t === "pattern" || t === "eq" || t.includes("missing") ? text : `${text} = ?`, ans, choices: shuffle([...opts]) };
}
function playDungeon() {
  const p = gp(), pay = GAME_PAY.dungeon;
  if (!p.dungeon) p.dungeon = { floor: 1, hearts: 3, key: false, run: 0, map: dgFloor(1) };
  const D = p.dungeon;
  GS = { fight: null, msg: D.floor === 1 && !D.map.seen.length ? "Find the 🗝️ key, open the 🚪 door and take the 🪜 stairs down. Monsters ask questions!" : `Welcome back! You're on floor ${D.floor}.` };
  const S = GS;
  openGameScreen("🗝️ Treasure Dungeon", () => true); // progress is saved, so you can leave any time
  const reveal = () => {
    const x = D.map.pos % DG, y = (D.map.pos / DG) | 0, seen = new Set(D.map.seen);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < DG && yy < DG) seen.add(yy * DG + xx); }
    D.map.seen = [...seen];
  };
  const tileAt = (i) => D.map.g[i];
  const setTile = (i, ch) => { D.map.g = D.map.g.slice(0, i) + ch + D.map.g.slice(i + 1); };
  const ICON = { C: "💰", K: "🗝️", D: "🚪", P: "🧪", S: "🪜" };
  const draw = () => {
    const seen = new Set(D.map.seen);
    gsStatus(`<span>Floor ${D.floor}</span><span>${"❤️".repeat(D.hearts)}</span><span>${D.key ? "🗝️" : ""} ${coin} ${fmt(D.run)}</span>`);
    const f = GS.fight;
    gsBody(`<div class="dg">
      <div class="hl-msg dg-msg">${GS.msg || ""}</div>
      <div class="dg-map">${[...D.map.g].map((ch, i) => {
        if (!seen.has(i)) return `<div class="dg-t fog"></div>`;
        const icon = i === D.map.pos ? "🧒" : ch === "M" ? DG_MONSTERS[i % DG_MONSTERS.length] : ICON[ch] || "";
        return `<div class="dg-t ${ch === "#" ? "wall" : "floor"}" data-i="${i}">${icon}</div>`;
      }).join("")}</div>
      ${f ? `<div class="dg-fight"><div class="dg-fq"><span class="dg-mon">${DG_MONSTERS[f.i % DG_MONSTERS.length]}</span> Answer to beat the monster!<div class="dg-q">${f.q.text}</div></div>
          <div class="dg-choices">${f.q.choices.map((c) => `<button class="q-choice" data-a="${c}">${c}</button>`).join("")}</div>
          <button class="btn btn-ghost read-btn" id="dg-read">🔊 Read it to me</button></div>`
        : `<div class="fb-pad"><button data-d="up">⬆️</button><button data-d="left">⬅️</button><button data-d="down">⬇️</button><button data-d="right">➡️</button></div>`}
      <div class="muted center">💰 treasure · 🗝️ key · 🚪 door · 🪜 stairs · 🧪 potion (+1 ❤️). Each new floor pays a bonus. Your game is saved when you leave.</div>
    </div>`);
    if (f) {
      $("dg-read").onclick = () => say(f.q.text.replace("×", "times").replace("÷", "divided by").replace("−", "minus").replace("?", "what"));
      $("gs-body").querySelectorAll("[data-a]").forEach((b) => b.onclick = () => answer(+b.dataset.a));
    } else {
      $("gs-body").querySelectorAll(".fb-pad [data-d]").forEach((b) => b.onclick = () => move(b.dataset.d));
      $("gs-body").querySelectorAll(".dg-t[data-i]").forEach((t) => t.onclick = () => { // tap a square next to you
        const i = +t.dataset.i, x = i % DG, y = (i / DG) | 0, px = D.map.pos % DG, py = (D.map.pos / DG) | 0;
        if (Math.abs(x - px) + Math.abs(y - py) === 1) move(x > px ? "right" : x < px ? "left" : y > py ? "down" : "up");
      });
    }
  };
  const earn = (n) => { const got = payBucks(n, "dungeon"); D.run = r2(D.run + got); return got; };
  const move = (d) => {
    if (GS !== S || GS.fight || GS.done) return;
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
    const x = D.map.pos % DG + dx, y = ((D.map.pos / DG) | 0) + dy;
    if (x < 0 || y < 0 || x >= DG || y >= DG) return;
    const i = y * DG + x, ch = tileAt(i);
    GS.msg = "";
    if (ch === "#") return;
    if (ch === "M") { GS.fight = { i, q: dgQuestion(D.floor) }; beep(200, 0.2, "square", 0.05); persist(); return draw(); }
    if (ch === "D") { if (!D.key) { GS.msg = "🚪 It's locked. Find the 🗝️ key!"; beep(150, 0.15, "square", 0.04); return draw(); } setTile(i, "."); D.key = false; GS.msg = "🚪 The door creaks open..."; }
    if (ch === "C") { setTile(i, "."); const got = earn(pay.chestBase + pay.chestPerFloor * D.floor); GS.msg = `💰 Treasure! +${coin} ${got}`; cha(); }
    if (ch === "K") { setTile(i, "."); D.key = true; GS.msg = "🗝️ You found the key! Now find the door."; fanfare(1); }
    if (ch === "P") { setTile(i, "."); D.hearts = Math.min(5, D.hearts + 1); GS.msg = "🧪 A potion! +1 ❤️"; cha(); }
    D.map.pos = i;
    if (ch === "S") {
      const got = earn(pay.floorBase + pay.floorPer * D.floor);
      D.floor++; D.best = Math.max(D.best || 0, D.floor); D.map = dgFloor(D.floor);
      gameState("dungeon").best = Math.max(gameState("dungeon").best || 0, D.floor);
      GS.msg = `🪜 Down to floor ${D.floor}! Floor bonus +${coin} ${got}`; fanfare(4); confetti(60, "#ffc531");
    } else if (!GS.msg) tick();
    reveal(); persist(); draw();
  };
  const answer = (a) => {
    const f = GS.fight;
    GS.fight = null;
    if (a === f.q.ans) {
      setTile(f.i, "."); const got = earn(pay.monster);
      GS.msg = `⚔️ You beat it! +${coin} ${got}`; cha();
    } else {
      D.hearts--; beep(120, 0.4, "sawtooth", 0.06);
      GS.msg = `💥 Ouch! ${f.q.text.replace("= ?", "").replace(", ?", "")} → the answer was <b>${f.q.ans}</b>. −1 ❤️`;
      if (D.hearts <= 0) {
        const floor = D.floor, run = D.run;
        p.dungeon = null; persist();
        return freeEnd("dungeon", { result: "over", score: floor, lines: [`You made it to floor ${floor}!`, `This adventure earned ${coin} ${fmt(run)} in all (already added to your O-Bucks).`, "Tip: drink 🧪 potions and take your time on the questions."], again: playDungeon });
      }
    }
    persist(); draw();
  };
  const key = (e) => { const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (d) { e.preventDefault(); move(d); } };
  document.addEventListener("keydown", key);
  GS.cleanup = () => document.removeEventListener("keydown", key);
  reveal(); persist(); draw();
}

registerGame({ id: "dungeon", name: "Treasure Dungeon", kind: "Board", ico: "🗝️", desc: "Explore the dungeon, beat monsters with brain power and dig for treasure. It saves!", play: playDungeon });
registerGame({ id: "logic", name: "Logic Grid", kind: "Board", ico: "🕵️", desc: "Read the clues and figure out who wears which jersey. A detective puzzle!", play: playLogic });
registerGame({ id: "four", name: "Four in a Row", kind: "Board", ico: "🔴", desc: "Drop discs and get 4 in a row before the computer does.", play: playFour });
registerGame({ id: "checkers", name: "Checkers", kind: "Board", ico: "⚫", desc: "The classic. Jump the computer's pieces and get Kings!", play: playCheckers });
registerGame({ id: "fastbreak", name: "Fast Break", kind: "Board", ico: "🏃", desc: "Grab basketballs as your team grows longer and faster. Don't crash!", play: playFastBreak });
