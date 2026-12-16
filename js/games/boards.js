// ===== Board & puzzle games: Treasure Map, Word Find, Escape the Locker Room =====

// =================== 🗺️ TREASURE MAP (coordinates) ===================
const P2 = (x, y) => `(${x}, ${y})`;
function mapWhy(g, path, marks) { return gridHTML({ min: g.min, max: g.max, marks, path }); }
function moveWords(dx, dy) {
  const parts = [];
  if (dy) parts.push(`${dy > 0 ? "up" : "down"} ${Math.abs(dy)}`);
  if (dx) parts.push(`${dx > 0 ? "right" : "left"} ${Math.abs(dx)}`);
  return Math.random() < 0.5 ? parts.join(" and ") : parts.reverse().join(" and ");
}
const MAP_MAKERS = [
  { id: "walk", min: 1, max: 2, make() {
    const g = { min: 0, max: 6, tap: true }; const sx = ri(0, 3), sy = ri(0, 3), dx = ri(1, 3), dy = ri(1, 3);
    g.marks = [{ x: sx, y: sy, html: "🧍" }];
    return { type: "grid", grid: g, answer: [sx + dx, sy + dy], text: `You're the 🧍 at ${P2(sx, sy)}. Walk <b>${moveWords(dx, dy)}</b>. Tap where the treasure is!`,
      explain: [`RIGHT moves along the bottom (x gets bigger).`, `UP moves toward the top (y gets bigger).`, `${P2(sx, sy)} → right ${dx} → up ${dy} → ${P2(sx + dx, sy + dy)}`],
      whyVisual: mapWhy(g, [[sx, sy], [sx + dx, sy], [sx + dx, sy + dy]], [{ x: sx, y: sy, html: "🧍" }, { x: sx + dx, y: sy + dy, html: "💰" }]), minTime: 2 };
  } },
  { id: "plot", min: 2, max: 3, make() {
    const g = { min: 0, max: 7, tap: true, marks: [] }; const x = ri(0, 7), y = ri(0, 7);
    return { type: "grid", grid: g, answer: [x, y], text: `The treasure is buried at <b>${P2(x, y)}</b>. Tap that spot to dig!`,
      explain: [`The FIRST number is how far to go ACROSS (x).`, `The SECOND number is how far to go UP (y).`, `Tip: "Walk across the hall, then up the stairs."`, `Across ${x}, up ${y}.`],
      whyVisual: mapWhy(g, [[0, 0], [x, 0], [x, y]], [{ x, y, html: "💰" }]), minTime: 1.5 };
  } },
  { id: "read", min: 3, max: 4, make() {
    const g = { min: 0, max: 8 }; const x = ri(1, 8), y = ri(1, 8); g.marks = [{ x, y, html: "💰" }];
    return { type: "pair", answer: [x, y], visual: gridHTML(g), text: `What are the coordinates of the 💰? Type them as <b>x, y</b>.`, inputHint: "Across first, then up. Like: 3, 5",
      explain: [`Go straight down from the 💰 to read x: ${x}.`, `Go straight left from the 💰 to read y: ${y}.`, `So it's ${P2(x, y)}.`], whyVisual: mapWhy(g, [[0, 0], [x, 0], [x, y]], g.marks), minTime: 2 };
  } },
  { id: "walk4", min: 4, max: 6, make() {
    const g = { min: -5, max: 5, tap: true }; const sx = ri(-2, 2), sy = ri(-2, 2); let dx = ri(-3, 3) || -2, dy = ri(-3, 3) || -1;
    if (dx > 0 && dy > 0) dy = -dy;
    g.marks = [{ x: sx, y: sy, html: "🧍" }];
    const ex = sx + dx, ey = sy + dy;
    return { type: "grid", grid: g, answer: [ex, ey], text: `You're the 🧍 at ${P2(sx, sy)}. Walk <b>${moveWords(dx, dy)}</b>. Tap where you end up.`,
      explain: [`LEFT makes x smaller (it can go below 0 into negatives).`, `DOWN makes y smaller (below 0 is negative).`, `x: ${sx} ${dx < 0 ? "−" : "+"} ${Math.abs(dx)} = ${ex}, y: ${sy} ${dy < 0 ? "−" : "+"} ${Math.abs(dy)} = ${ey}`, `You land on ${P2(ex, ey)}.`],
      whyVisual: mapWhy(g, [[sx, sy], [ex, sy], [ex, ey]], [{ x: sx, y: sy, html: "🧍" }, { x: ex, y: ey, html: "💰" }]), minTime: 2 };
  } },
  { id: "plot4", min: 4, max: 7, make() {
    const g = { min: -5, max: 5, tap: true, marks: [] }; let x = ri(-5, 5), y = ri(-5, 5); if (x >= 0 && y >= 0) x = -x || -3;
    return { type: "grid", grid: g, answer: [x, y], text: `Dig at <b>${P2(x, y)}</b>. Tap that spot.`,
      explain: [`Start in the middle at (0, 0).`, `x = ${x}: go ${x < 0 ? "LEFT" : "RIGHT"} ${Math.abs(x)}.`, `y = ${y}: go ${y < 0 ? "DOWN" : "UP"} ${Math.abs(y)}.`],
      whyVisual: mapWhy(g, [[0, 0], [x, 0], [x, y]], [{ x, y, html: "💰" }]), minTime: 1.5 };
  } },
  { id: "dist", min: 6, max: 9, make() {
    const g = { min: -6, max: 6 }; const horiz = Math.random() < 0.5; const a = ri(-6, 0), b = ri(1, 6), c = ri(-5, 5);
    const A = horiz ? [a, c] : [c, a], B = horiz ? [b, c] : [c, b]; g.marks = [{ x: A[0], y: A[1], html: "🧍" }, { x: B[0], y: B[1], html: "💰" }];
    return { type: "number", answer: b - a, visual: gridHTML(g), text: `The 🧍 is at ${P2(...A)} and the 💰 is at ${P2(...B)}. How many steps apart are they?`,
      explain: [`They're on the same ${horiz ? "row" : "column"}, so just compare the ${horiz ? "x" : "y"} values.`, `From ${a} to ${b}: ${b} − (${a}) = ${b - a} steps.`, `Crossing 0? Count ${Math.abs(a)} to get to 0, then ${b} more.`], minTime: 2 };
  } },
  { id: "reflect", min: 7, max: 10, make() {
    const g = { min: -6, max: 6, tap: true }; const x = ri(1, 5) * pick([-1, 1]), y = ri(1, 5) * pick([-1, 1]); const ax = Math.random() < 0.5 ? "x" : "y";
    const ans = ax === "x" ? [x, -y] : [-x, y]; g.marks = [{ x, y, html: "🗝️" }];
    return { type: "grid", grid: g, answer: ans, text: `Flip the 🗝️ at ${P2(x, y)} over the <b>${ax}-axis</b> (like a mirror). Tap where it lands.`,
      explain: [`Flipping over the ${ax}-axis keeps ${ax === "x" ? "x" : "y"} the same and makes ${ax === "x" ? "y" : "x"} the opposite.`, `${P2(x, y)} → ${P2(...ans)}`],
      whyVisual: mapWhy(g, [[x, y], ans], [{ x, y, html: "🗝️" }, { x: ans[0], y: ans[1], html: "💰" }]), minTime: 2 };
  } },
  { id: "translate", min: 8, max: 11, make() {
    const x = ri(-6, 6), y = ri(-6, 6), dx = ri(-7, 7) || 4, dy = ri(-7, 7) || -3;
    return { type: "pair", answer: [x + dx, y + dy], text: `A treasure at ${P2(x, y)} slides <b>${moveWords(dx, dy)}</b>. Where is it now? (type x, y)`,
      explain: [`Right/left changes x: ${x} ${dx < 0 ? "−" : "+"} ${Math.abs(dx)} = ${x + dx}`, `Up/down changes y: ${y} ${dy < 0 ? "−" : "+"} ${Math.abs(dy)} = ${y + dy}`], minTime: 2 };
  } },
  { id: "mid", min: 11, max: 14, make() {
    const x1 = ri(-8, 8), y1 = ri(-8, 8), x2 = x1 + 2 * ri(-5, 5), y2 = y1 + 2 * ri(-5, 5);
    return { type: "pair", answer: [(x1 + x2) / 2, (y1 + y2) / 2], text: `Two clues are at ${P2(x1, y1)} and ${P2(x2, y2)}. The treasure is exactly halfway between. Where? (x, y)`,
      explain: [`Midpoint = (average of x's, average of y's).`, `x: (${x1} + ${x2}) ÷ 2 = ${(x1 + x2) / 2}`, `y: (${y1} + ${y2}) ÷ 2 = ${(y1 + y2) / 2}`], minTime: 3 };
  } },
  { id: "pyth", min: 12, max: 16, make() {
    const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]); const x1 = ri(-6, 3), y1 = ri(-6, 3); const sx = pick([1, -1]), sy = pick([1, -1]);
    return { type: "number", answer: c, text: `Straight-line distance from ${P2(x1, y1)} to ${P2(x1 + sx * a, y1 + sy * b)}?`,
      explain: [`Distance = √((Δx)² + (Δy)²)`, `Δx = ${a}, Δy = ${b}`, `√(${a * a} + ${b * b}) = √${c * c} = ${c}`], minTime: 3 };
  } },
];
registerGame({ id: "map", name: "Treasure Map", kind: "Puzzle", ico: "🗺️",
  desc: "Read the map: up, down, left, right, then real coordinates.",
  how: "Follow the directions to find buried treasure. Right and up make numbers bigger. Left and down make them smaller, even below zero!",
  gen: fromMakers(MAP_MAKERS) });

// =================== 🔤 WORD FIND ===================
const WF_THEMES = {
  g45: { "Christmas": ["SANTA", "ELF", "SLEIGH", "GIFT", "STAR", "SNOW", "TREE", "BELLS", "COCOA", "WREATH", "CANDLE", "RUDOLPH", "CAROL", "JOLLY", "COOKIE"],
    "Sports": ["SOCCER", "TENNIS", "HOCKEY", "GOLF", "RUGBY", "SKATE", "BASEBALL", "KARATE", "BOXING", "SWIM", "BOWLING", "SKI"],
    "Basketball": ["HOOP", "DUNK", "PASS", "TEAM", "COURT", "SHOT", "JUMP", "COACH", "SCORE", "GUARD", "NET", "BENCH"],
    "Animals": ["TIGER", "ZEBRA", "HORSE", "SHARK", "EAGLE", "MOOSE", "PANDA", "OTTER", "CAMEL", "SNAKE", "WHALE"],
    "Space": ["PLANET", "ROCKET", "MOON", "STAR", "COMET", "ORBIT", "EARTH", "MARS", "SUN", "ALIEN"],
    "Food": ["PIZZA", "TACO", "BREAD", "APPLE", "MANGO", "PASTA", "BACON", "CHEESE", "GRAPE", "SALAD"],
    "Ocean": ["CORAL", "WAVE", "SHELL", "CRAB", "SQUID", "REEF", "TIDE", "SAND", "SHARK", "BOAT"] },
  g68: { "Christmas": ["REINDEER", "ORNAMENT", "SNOWFLAKE", "STOCKING", "TINSEL", "CHIMNEY", "PRESENTS", "SLEIGH", "WREATH", "ELVES"],
    "Basketball": ["REBOUND", "DRIBBLE", "LAYUP", "JUMPSHOT", "ALLEYOOP", "TIMEOUT", "BACKBOARD", "DUNK", "ASSIST", "BLOCK"],
    "Science": ["ENERGY", "GRAVITY", "MAGNET", "ATOM", "FOSSIL", "VOLCANO", "CLIMATE", "OXYGEN", "PLASMA", "NEUTRON"],
    "Geography": ["CANYON", "DESERT", "GLACIER", "ISLAND", "RIVER", "PLATEAU", "VALLEY", "TUNDRA", "DELTA", "SUMMIT"],
    "Sports": ["REBOUND", "DRIBBLE", "OVERTIME", "PENALTY", "STADIUM", "REFEREE", "TROPHY", "ROOKIE", "TIMEOUT"] },
  hs: { "Christmas": ["MISTLETOE", "POINSETTIA", "NUTCRACKER", "GINGERBREAD", "REINDEER", "ORNAMENT", "SNOWFLAKE", "EGGNOG", "TINSEL", "YULETIDE"],
    "Vocabulary": ["TENACIOUS", "CANDID", "DILIGENT", "LUCID", "VERBOSE", "PRUDENT", "ZEALOUS", "AUDACIOUS", "PRAGMATIC", "ELOQUENT"],
    "Math": ["POLYNOMIAL", "TANGENT", "VECTOR", "MATRIX", "INTEGER", "RADIUS", "PARABOLA", "COSINE", "ASYMPTOTE"],
    "Biology": ["MITOSIS", "ENZYME", "PROTEIN", "GENOME", "NEURON", "CHLOROPLAST", "RIBOSOME", "OSMOSIS"] },
};
function wfSettings(d) {
  if (d <= 1) return { size: 8, words: 6, dirs: [[1, 0], [0, 1]] };
  if (d <= 2) return { size: 9, words: 7, dirs: [[1, 0], [0, 1]] };
  if (d <= 3) return { size: 10, words: 7, dirs: [[1, 0], [0, 1], [1, 1]] };
  if (d <= 5) return { size: 10, words: 8, dirs: [[1, 0], [0, 1], [1, 1], [-1, 0]] };
  if (d <= 10) return { size: 11, words: 8, dirs: [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [1, -1]] };
  return { size: 13, words: 8, dirs: [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [1, -1], [-1, -1], [-1, 1]] };
}
function buildWordGrid(words, size, dirs) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const g = Array.from({ length: size }, () => Array(size).fill(""));
    const placed = [];
    let ok = true;
    for (const w of words.slice().sort((a, b) => b.length - a.length)) {
      let done = false;
      for (let t = 0; t < 200 && !done; t++) {
        const [dx, dy] = pick(dirs), x = ri(0, size - 1), y = ri(0, size - 1);
        const ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
        if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
        let fits = true;
        for (let i = 0; i < w.length; i++) { const c = g[y + dy * i][x + dx * i]; if (c && c !== w[i]) { fits = false; break; } }
        if (!fits) continue;
        for (let i = 0; i < w.length; i++) g[y + dy * i][x + dx * i] = w[i];
        placed.push({ w, x, y, dx, dy }); done = true;
      }
      if (!done) { ok = false; break; }
    }
    if (!ok) continue;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!g[y][x]) g[y][x] = ABC[ri(0, 25)];
    return { g, placed };
  }
  return null;
}
function pickWordFindTheme() {
  const themes = WF_THEMES[gp().band];
  const ICO = { Christmas: "🎄", Sports: "⚽", Basketball: "🏀", Animals: "🦁", Space: "🚀", Food: "🍕", Ocean: "🌊", Science: "🔬", Geography: "🗺️", Vocabulary: "📖", Math: "📐", Biology: "🧬" };
  openModal(`<h2>🔤 Word Find</h2><div class="muted">Pick a theme. Find all the hidden words!</div>
    <div class="trivia-topics">${Object.keys(themes).map((k) => `<button class="trivia-topic" data-t="${k}" style="--tc:#14532d"><span>${ICO[k] || "🔤"}</span><b>${k}</b></button>`).join("")}
    <button class="trivia-topic" data-t="" style="--tc:#4c1d95"><span>🎲</span><b>Surprise me</b></button></div>
    <div class="modal-actions"><button class="btn btn-ghost" id="wf-close">Back</button></div>`);
  $("gen-modal-box").querySelectorAll("[data-t]").forEach((x) => x.onclick = () => { closeModals(); playWordFind(x.dataset.t || null); });
  $("wf-close").onclick = closeModals;
}
function playWordFind(themeArg) {
  const st = gameState("wordfind"), d = diffFor("wordfind"), pay = GAME_PAY.wordfind;
  const band = gp().band; const themes = WF_THEMES[band];
  const theme = themeArg && themes[themeArg] ? themeArg : pick(Object.keys(themes));
  const S = wfSettings(d);
  const words = shuffle(themes[theme].filter((w) => w.length <= S.size)).slice(0, S.words);
  const built = buildWordGrid(words, S.size, S.dirs);
  if (!built) return playWordFind(themeArg);
  const { g, placed } = built;
  const lv = LEVEL_PAY(st.level);
  GS = { game: { id: "wordfind" }, found: new Set(), start: null, earned: 0, t0: Date.now(), theme: themeArg };
  openGameScreen(`🔤 Word Find · ${theme}`, () => GS.found.size === 0 || GS.done || confirm("Quit? You keep what you've earned so far."));
  const cellId = (x, y) => `wf-${x}-${y}`;
  gsBody(`<div class="wf">
    <div class="wf-info muted">Find all ${words.length} words. Tap the FIRST letter, then the LAST letter. ${S.dirs.length > 2 ? "Words can go across, down" + (S.dirs.length > 3 ? ", diagonal or even backwards!" : " or diagonal.") : "Words go across → or down ↓."}</div>
    <div class="wf-grid" style="--n:${S.size}">${g.map((row, y) => row.map((c, x) => `<button class="wf-c" id="${cellId(x, y)}" data-x="${x}" data-y="${y}">${c}</button>`).join("")).join("")}</div>
    <div class="wf-words">${words.map((w) => `<button class="wf-w" data-w="${w}">🔊 ${w}</button>`).join("")}</div>
  </div>`);
  const status = () => gsStatus(`<span>${GS.found.size}/${words.length}</span><span>${coin} ${fmt(GS.earned)}</span>`);
  status();
  $("gs-body").querySelectorAll(".wf-w").forEach((b) => b.onclick = () => say(b.dataset.w.toLowerCase()));
  const cells = (x, y, dx, dy, n) => Array.from({ length: n }, (_, i) => [x + dx * i, y + dy * i]);
  $("gs-body").querySelectorAll(".wf-c").forEach((b) => b.onclick = () => {
    const x = +b.dataset.x, y = +b.dataset.y;
    if (!GS.start) { GS.start = [x, y]; b.classList.add("pick"); return; }
    const [sx, sy] = GS.start; GS.start = null;
    $("gs-body").querySelectorAll(".wf-c.pick").forEach((c) => c.classList.remove("pick"));
    if (sx === x && sy === y) return;
    const ddx = Math.sign(x - sx), ddy = Math.sign(y - sy), len = Math.max(Math.abs(x - sx), Math.abs(y - sy)) + 1;
    if ((x - sx) !== ddx * (len - 1) || (y - sy) !== ddy * (len - 1)) { beep(200, 0.1, "square", 0.03); return; }
    const str = cells(sx, sy, ddx, ddy, len).map(([cx, cy]) => g[cy][cx]).join("");
    const hit = placed.find((p) => !GS.found.has(p.w) && (p.w === str || p.w === str.split("").reverse().join("")) && len === p.w.length);
    if (!hit) { beep(200, 0.1, "square", 0.03); return; }
    GS.found.add(hit.w);
    cells(sx, sy, ddx, ddy, len).forEach(([cx, cy]) => $(cellId(cx, cy)).classList.add("found"));
    $("gs-body").querySelector(`[data-w="${hit.w}"]`).classList.add("done");
    GS.earned = r2(GS.earned + payBucks(pay.perWord * lv, "wordfind"));
    cha(); status();
    if (GS.found.size === words.length) finishWordFind(words.length, lv);
  });
}
function finishWordFind(n, lv) {
  const st = gameState("wordfind"), pay = GAME_PAY.wordfind;
  GS.done = true;
  const secs = Math.round((Date.now() - GS.t0) / 1000);
  const bonus = payBucks(pay.finish * lv, "wordfind");
  GS.earned = r2(GS.earned + bonus);
  payTickets(pay.tickets);
  st.plays++;
  const old = st.level;
  if (secs < n * 25 && st.level < 5) st.level++;
  const goldMsgs = [goodRound("wordfind"), levelFiveCheck("wordfind")].filter(Boolean);
  persist();
  confetti(80, "#22c55e");
  setTimeout(() => gsBody(`<div class="gs-intro"><div class="gs-big-ico">🔤</div><h2>All ${n} words found!</h2>
    <p>Time: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</p>
    <div class="gs-chips big"><span>${coin} +${fmt(GS.earned)}</span><span>🎟️ +${pay.tickets}</span></div>
    <p>${st.level > old ? `⬆️ Fast! Level ${st.level} next time: bigger puzzle, bigger pay.` : `Level ${st.level}. Finish in under ${n * 25} seconds to level up.`}</p>
    ${goldMsgs.map((m) => `<p class="gold-msg">${m}</p>`).join("")}${goldenProgress("wordfind")}
    <div class="btn-row center"><button class="btn big" id="wf-again">Play again</button><button class="btn btn-ghost" id="wf-done">Done</button></div></div>`), 900);
  const theme = GS.theme;
  setTimeout(() => { $("wf-again").onclick = () => playWordFind(theme); $("wf-done").onclick = closeGameScreen; }, 950);
}
registerGame({ id: "wordfind", name: "Word Find", kind: "Puzzle", ico: "🔤",
  desc: "Find 6–8 hidden words: Christmas, sports, animals and more.",
  play: pickWordFindTheme });

// =================== 🚪 ESCAPE THE LOCKER ROOM ===================
function weekKey() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); }
function escapeWeekNote() { return gp().escapeWeek === weekKey() ? "✓ Escaped this week" : "🎁 Golden Pack this week"; }
const ESCAPE_LOCKS = [
  { name: "The Locker Combination", ico: "🔐", from: "codes", makers: () => CODE_MAKERS.filter((m) => m.id === "lock" || m.id === "emoji" || m.id === "shift" || m.id === "num") },
  { name: "The Hidden Key Map", ico: "🗺️", from: "map", makers: () => MAP_MAKERS },
  { name: "The Coach's Riddle", ico: "🔎", from: "boxscore", makers: () => BOX_MAKERS },
];
function playEscape() {
  const pay = GAME_PAY.escape;
  const game = { id: "escape", name: "Escape the Locker Room", ico: "🚪",
    how: "Oh no! You're locked in the locker room before the big game. Solve 3 locks to escape. You must solve each lock to move on, and you can keep trying. You'll see why each time you miss.",
    gen(d, ctx) {
      const lock = ESCAPE_LOCKS[GS.i];
      const dd = Math.min(16, diffFor(lock.from) + (ctx.challenge ? 2 : 0));
      let q = null;
      for (let i = 0; i < 12 && !q; i++) q = fromMakers(lock.makers())(dd, ctx);
      q.lockName = `${lock.ico} Lock ${GS.i + 1}: ${lock.name}`;
      q.text = `<div class="esc-lock">${q.lockName}</div>` + q.text;
      return q;
    } };
  startQuiz(game, { count: 3, noChallenge: true, mustSolve: true, pay: { perQ: pay.perLock, tickets: pay.tickets },
    status: () => gsStatus(`<span>${[0, 1, 2].map((i) => (i < GS.i ? "🔓" : "🔒")).join("")}</span><span>${coin} ${fmt(GS.earned)}</span>`),
    finish: finishEscape });
}
function finishEscape() {
  const p = gp(), pay = GAME_PAY.escape;
  GS.done = true;
  const firstThisWeek = p.escapeWeek !== weekKey();
  const bonus = payBucks(pay.escapeBonus, "escape");
  GS.earned = r2(GS.earned + bonus);
  payTickets(pay.tickets);
  if (firstThisWeek && pay.weeklyGoldenPack) { p.escapeWeek = weekKey(); p.goldenPacks = (p.goldenPacks || 0) + 1; }
  gameState("escape").plays++;
  persist();
  confetti(150, "#ffc531");
  fanfare(5);
  gsBody(`<div class="gs-intro"><div class="gs-big-ico">🚪🏃💨</div><h2>You escaped!</h2>
    <p>The door swings open just in time for tip-off.</p>
    <div class="gs-chips big"><span>${coin} +${fmt(GS.earned)}</span><span>🎟️ +${pay.tickets}</span>${firstThisWeek && pay.weeklyGoldenPack ? `<span>🎁 FREE Golden Pack!</span>` : ""}</div>
    <p class="muted">${firstThisWeek ? "That's this week's Golden Pack. A new escape room unlocks it again next week!" : "You already got this week's Golden Pack. Come back next week for another!"}</p>
    <div class="btn-row center"><button class="btn big" id="esc-again">Play again</button><button class="btn btn-ghost" id="esc-done">Done</button></div></div>`);
  $("esc-again").onclick = playEscape;
  $("esc-done").onclick = closeGameScreen;
}
registerGame({ id: "escape", name: "Escape the Locker Room", kind: "Puzzle", ico: "🚪", star: "🎁 Weekly prize",
  desc: "3 locks: a code, a map and a riddle. Escape for a weekly Golden Pack.",
  play: playEscape });
