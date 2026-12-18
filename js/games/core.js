// ===== Owen's Card Quest: mini-game engine =====
// Learning games pay O-Bucks + Arcade Tickets. Arcade games cost 1 ticket.
// No daily caps. Harder levels and Challenge questions pay much more, and a wrong
// answer shows "Here's why" and then a Second Chance for half pay.

// ---------- PAY TABLE: adjust payouts here ----------
// perQ:     O-Bucks for each right answer at level 1 (level 5 pays x3, see LEVEL_PAY)
// count:    questions in a round
// tickets:  tickets for a good round (60%+ right). A so-so round (30%+) gets SOSO_TICKETS.
const GAME_PAY = {
  // Learn & Puzzle: a level-1 round with most answers right pays about 100.
  // Higher levels pay more (level 3 about 200, level 5 about 300), plus the Challenge question.
  boxscore:  { perQ: 30,  count: 5,  tickets: 6 },   // word problems pay the most
  scouting:  { perQ: 24,  count: 6,  tickets: 6 },   // reading
  codes:     { perQ: 25,  count: 5,  tickets: 4 },
  map:       { perQ: 20,  count: 6,  tickets: 4 },
  shotclock: { perQ: 12,  count: 10, tickets: 4 },
  cashier:   { perQ: 24,  count: 5,  tickets: 4 },
  rocket:    { perQ: 20,  count: 6,  tickets: 4 },
  spelling:  { perQ: 15,  count: 8,  tickets: 4 },
  wordfind:  { perWord: 8, finish: 45, tickets: 2 }, // per word found + finish bonus (x level pay)
  escape:    { perLock: 50, escapeBonus: 150, tickets: 8, weeklyGoldenPack: true },
  // Arcade (cost tickets, pay O-Bucks). A typical play pays about 100; a great one pays 250+.
  freethrow: { cost: 1, perMake: 10, streakBonus: 10, swish: 10, perfect: 100 }, // perfect = all 10 made
  threept:   { cost: 1, perPoint: 8 },                // 30 points max = 240
  higherlower:{ cost: 1, perStreak: 12 },             // right guess #n pays n x 12 (1st 12, 5th 60, 10th 120)
  numberhunt:{ cost: 1, par: 25, perGuess: 10, fastSecs: 45, fastBonus: 50 }, // (25 - guesses) x 10, +50 if fast
  memory:    { cost: 1, perLevel: 8 },                // finishing a pattern of length n pays n x 8
  wheel:     { cost: 1, one: 1000, two: 500 },        // pick 1 number (1 in 10) or 2 numbers (2 in 10)
  trivia:    { cost: 1, perRight: 10, speedBonus: 10, perfect: 100 }, // +up to 10 for speed, +100 for 10/10
  // Card Games: free to play, pay only for a WIN (set cost above 0 to charge tickets)
  war:       { cost: 0, win: 500 },
  memmatch:  { cost: 0, win: 500 },
  solitaire: { cost: 0, win: 500 },
  battle:    { cost: 0, win: 500 },
  // Board & Adventure: free. label = what the tile shows.
  four:      { cost: 0, easy: 200, medium: 500, hard: 1000, label: "Up to 1,000" },
  checkers:  { cost: 0, easy: 300, medium: 500, hard: 1000, label: "Up to 1,000" },
  logic:     { cost: 0, easy: 250, medium: 500, hard: 800, label: "Up to 800" }, // -100 per wrong check or hint
  fastbreak: { cost: 0, perBall: 8, gold: 40, label: "8 per 🏀" },
  dungeon:   { cost: 0, monster: 10, chestBase: 20, chestPerFloor: 10, floorBase: 50, floorPer: 50, label: "Treasure!" },
};
const SOSO_TICKETS = 2; // tickets for a so-so round (30%+ right)
// Golden Packs (can't be bought): every GOLDEN_EVERY good rounds in each Learn & Puzzle game,
// plus the first time you reach level 5 in a game.
const GOLDEN_EVERY = 10;
const CHALLENGE_MULT = 3;      // the 🔥 Challenge question pays 3x
const SECOND_CHANCE_MULT = 0.5;// right on the Second Chance pays half
const LEVEL_PAY = (level) => 1 + (level - 1) * 0.5; // level 1 = x1 ... level 5 = x3

// ---------- difficulty ----------
// Each player picks a grade band. Inside it each game has levels 1-5 that go up and
// down with how well you play. d (1-16) is the overall difficulty used by question makers.
const GRADE_BANDS = {
  g45: { label: "Grades 4–5", base: 0 },
  g68: { label: "Grades 6–8", base: 5 },
  hs:  { label: "High School / Adult", base: 10 },
};
function gp(p = P()) { // game progress for this player
  if (p.tickets === undefined) p.tickets = 0;
  if (!p.band) p.band = "g45";
  if (!p.games) p.games = {};
  return p;
}
function gameState(id, p = P()) {
  gp(p);
  if (!p.games[id]) p.games[id] = { level: 1, plays: 0, best: 0, earned: 0 };
  return p.games[id];
}
function diffFor(id, p = P()) { return GRADE_BANDS[gp(p).band].base + gameState(id, p).level; }

// ---------- small helpers ----------
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
function frac(n, d) { const g = gcd(n, d) || 1; n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; }
function fracHTML(n, d) { return `<span class="fr"><sup>${n}</sup><sub>${d}</sub></span>`; }
const N = (x) => `<b class="n">${x}</b>`;               // highlighted number in a question
const money = (v) => "$" + (Math.round(v * 100) / 100).toFixed(2);
const r2 = (v) => Math.round(v * 100) / 100;
function plain(html) { const d = document.createElement("div"); d.innerHTML = html; return d.textContent.replace(/\s+/g, " ").trim(); }
function wordCount(html) { return plain(html).split(" ").length; }

// Read aloud (built into the browser)
function say(text, rate = 0.9) {
  if (!("speechSynthesis" in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = rate; u.lang = "en-US";
  speechSynthesis.speak(u);
  return true;
}
function hush() { if ("speechSynthesis" in window) speechSynthesis.cancel(); }

// Answers: numbers accept $, commas, %, fractions (3/4) and mixed numbers (1 1/2).
function parseNum(s) {
  s = String(s).trim().replace(/[$,%]/g, "").replace(/\s+/g, " ");
  let m = s.match(/^(-?\d+) (\d+)\/(\d+)$/);
  if (m) { const w = +m[1]; return w + (w < 0 ? -1 : 1) * (+m[2] / +m[3]); }
  m = s.match(/^(-?\d*\.?\d+)\s*\/\s*(-?\d*\.?\d+)$/);
  if (m) return +m[2] === 0 ? NaN : +m[1] / +m[2];
  s = s.replace(/ /g, "");
  return /^-?\d*\.?\d+$/.test(s) ? parseFloat(s) : NaN;
}
function parsePair(s) {
  const m = String(s).match(/(-?\d+(?:\.\d+)?)\D+?(-?\d+(?:\.\d+)?)/);
  return m ? [+m[1], +m[2]] : null;
}
const normText = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
function checkAnswer(q, raw) {
  if (q.type === "choice") return raw === q.answer;
  if (q.type === "grid") return raw && raw[0] === q.answer[0] && raw[1] === q.answer[1];
  if (q.type === "pair") { const p = parsePair(raw); return !!p && p[0] === q.answer[0] && p[1] === q.answer[1]; }
  if (q.type === "text") return normText(raw) === normText(q.answer) || (q.alts || []).some((a) => normText(a) === normText(raw));
  const v = parseNum(raw);
  return !isNaN(v) && Math.abs(v - q.answer) < (q.tol ?? 0.006);
}
function answerText(q) {
  if (q.answerText) return q.answerText;
  if (q.type === "choice") return q.choices[q.answer];
  if (q.type === "grid" || q.type === "pair") return `(${q.answer[0]}, ${q.answer[1]})`;
  return String(q.answer);
}

// ---------- rewards ----------
function payBucks(amount, gameId) {
  const p = P();
  amount = r2(amount);
  if (amount <= 0) return 0;
  p.bucks = r2(p.bucks + amount);
  p.stats.gameBucks = r2((p.stats.gameBucks || 0) + amount);
  if (gameId) gameState(gameId).earned = r2(gameState(gameId).earned + amount);
  persist(); setBalance();
  return amount;
}
function payTickets(n) { const p = gp(); p.tickets += n; persist(); }
function spendTicket(n = 1) { const p = gp(); if (p.tickets < n) return false; p.tickets -= n; persist(); return true; }

// Counts a good round (60%+) toward a free Golden Pack. Returns a message if one was earned.
function goodRound(id) {
  const p = gp(), st = gameState(id);
  st.good = (st.good || 0) + 1;
  let msg = "";
  if (st.good % GOLDEN_EVERY === 0) { p.goldenPacks = (p.goldenPacks || 0) + 1; msg = `🎁 ${GOLDEN_EVERY} good rounds: FREE Golden Pack!`; }
  persist();
  return msg;
}
function levelFiveCheck(id) {
  const p = gp(), st = gameState(id);
  if (st.level === 5 && !st.lv5) { st.lv5 = true; p.goldenPacks = (p.goldenPacks || 0) + 1; persist(); return "⭐ Level 5 reached: FREE Golden Pack!"; }
  return "";
}

// ---------- the game screen ----------
let GS = null; // current game session
function openGameScreen(title, onQuit) {
  hush();
  $("gs-body").onclick = null; // Solitaire listens on the whole board
  $("game-screen").classList.remove("hidden");
  document.body.classList.add("no-scroll");
  $("gs-title").innerHTML = title;
  $("gs-status").innerHTML = "";
  $("gs-quit").onclick = () => { if (onQuit && onQuit() === false) return; closeGameScreen(); };
}
function closeGameScreen() {
  hush();
  if (GS && GS.cleanup) GS.cleanup();
  GS = null;
  $("game-screen").classList.add("hidden");
  document.body.classList.remove("no-scroll");
  if (currentView === "games") renderGames();
  checkRewards();
}
function gsBody(html) { $("gs-body").innerHTML = html; $("gs-body").scrollTop = 0; }
function gsStatus(html) { $("gs-status").innerHTML = html; }
function ticketHTML(n) { return `<span class="tix">🎟️ ${n}</span>`; }

// ---------- the quiz runner (all learning games use this) ----------
// game: an entry from GAMES with gen(d, ctx) -> question.
// question: { text, type: number|text|choice|pair|grid, answer, choices?, explain: [steps],
//             visual?, speak?, passage?, minTime?, timer?, sub? }
function startQuiz(game, opts = {}) {
  const st = gameState(game.id);
  const pay = opts.pay || GAME_PAY[game.id];
  const level = st.level;
  GS = {
    game, level, d: diffFor(game.id), pay, ctx: { round: {} },
    i: 0, count: opts.count || pay.count, score: 0, earned: 0, wrongRow: 0, log: [],
    challengeDone: !!opts.noChallenge, onFinish: opts.onFinish, opts,
  };
  openGameScreen(`${game.ico} ${game.name}`, () => confirmQuit());
  showIntro();
}
function confirmQuit() {
  if (!GS || GS.done || GS.i === 0) return true;
  return confirm("Quit this round? You keep what you've earned so far, but you won't get the tickets.");
}
function showIntro() {
  const g = GS.game, lv = GS.level;
  const top = r2(GS.pay.perQ * LEVEL_PAY(lv));
  gsBody(`<div class="gs-intro">
    <div class="gs-big-ico">${g.ico}</div>
    <h2>${g.name}</h2>
    <p>${g.how}</p>
    <div class="gs-chips">
      ${GS.opts.mustSolve ? "" : `<span>Level ${lv} of 5 · ${GRADE_BANDS[gp().band].label}</span>`}
      <span>${GS.count} ${GS.opts.mustSolve ? "locks" : "questions"}</span>
      <span>${coin} ${fmt(GS.opts.mustSolve ? GS.pay.perQ : top)} per ${GS.opts.mustSolve ? "lock" : "right answer"}</span>
      ${GS.opts.noChallenge ? "" : `<span>🔥 Challenge pays ×${CHALLENGE_MULT}</span>`}
      <span>🎟️ ${GS.pay.tickets} tickets for 60%+</span>
    </div>
    <p class="muted">Wrong answer? You'll see why, then get a Second Chance for half the reward.</p>
    <button class="btn big" id="gs-go">Start</button>
  </div>`);
  $("gs-go").onclick = () => nextQuestion();
}
function updateQuizStatus() {
  if (GS.opts.status) return GS.opts.status();
  gsStatus(`<span>${Math.min(GS.i + 1, GS.count)}/${GS.count}</span><span>${coin} ${fmt(GS.earned)}</span>`);
}
function nextQuestion() {
  if (GS.i >= GS.count) return GS.opts.finish ? GS.opts.finish() : finishQuiz();
  const last = GS.i === GS.count - 1;
  if (last && !GS.challengeDone) return offerChallenge();
  askNew(false);
}
function offerChallenge() {
  GS.challengeDone = true;
  gsBody(`<div class="gs-intro">
    <div class="gs-big-ico">🔥</div>
    <h2>Challenge Question!</h2>
    <p>The last question is a harder one, worth <b>×${CHALLENGE_MULT}</b> O-Bucks. Even if you miss it, you'll see how it works and get a Second Chance.</p>
    <div class="btn-row center"><button class="btn big" id="gs-ch-yes">Bring it on!</button><button class="btn btn-ghost" id="gs-ch-no">Normal question</button></div>
  </div>`);
  $("gs-ch-yes").onclick = () => askNew(true);
  $("gs-ch-no").onclick = () => askNew(false);
}
function makeQ(challenge, second, sub) {
  const d = Math.min(16, GS.d + (challenge ? 2 : 0));
  const q = GS.game.gen(d, Object.assign(GS.ctx, { sub, second, challenge }));
  q.challenge = challenge; q.second = second; q.d = d;
  return q;
}
function askNew(challenge) { GS.q = makeQ(challenge, false); renderQ(); }

function renderQ() {
  const q = GS.q;
  updateQuizStatus();
  const tag = q.retry ? `<div class="q-tag second">🔁 Keep trying!</div>` : q.second ? `<div class="q-tag second">🔁 Second Chance · half reward</div>` : q.challenge ? `<div class="q-tag fire">🔥 Challenge · ×${CHALLENGE_MULT}</div>` : "";
  let input = "";
  if (q.type === "choice") {
    input = `<div class="q-choices">${q.choices.map((c, i) => `<button class="q-choice" data-c="${i}">${c}</button>`).join("")}</div>`;
  } else if (q.type === "grid") {
    input = gridHTML(q.grid) + `<div class="q-hint muted">Tap the spot on the map.</div>`;
  } else {
    const ph = q.type === "pair" ? "like 3, -2" : q.type === "text" ? "type it here" : "your answer";
    input = `<form class="q-form" id="q-form" autocomplete="off">
      ${q.prefix ? `<span class="q-prefix">${q.prefix}</span>` : ""}
      <input id="q-in" class="q-in ${q.type === "text" ? "wide" : ""}" ${q.type === "number" || !q.type ? 'inputmode="decimal"' : ""} placeholder="${ph}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
      ${q.suffix ? `<span class="q-prefix">${q.suffix}</span>` : ""}
      <button class="btn" type="submit">Check</button></form>
      ${q.inputHint ? `<div class="q-hint muted">${q.inputHint}</div>` : ""}`;
  }
  const timer = q.timer ? `<div class="q-timer"><div id="q-timer-bar"></div><span id="q-timer-txt">${q.timer}</span></div>` : "";
  gsBody(`<div class="q-wrap">
    ${tag}${timer}
    ${q.passage ? `<div class="q-passage">${q.passage}</div>` : ""}
    ${q.visual ? `<div class="q-visual">${q.visual}</div>` : ""}
    <div class="q-text">${q.text}</div>
    <button class="btn btn-ghost read-btn" id="q-read">🔊 Read it to me</button>
    ${input}
    <div class="q-nudge hidden" id="q-nudge"></div>
  </div>`);
  q.shownAt = performance.now();
  $("q-read").onclick = () => say(q.speak || plain((q.passage ? q.passage + " " : "") + q.text + (q.type === "choice" ? " " + q.choices.map((c, i) => `${"ABCD"[i]}. ${plain(c)}.`).join(" ") : "")));
  if (q.type === "choice") $("gs-body").querySelectorAll(".q-choice").forEach((b) => b.onclick = () => submit(+b.dataset.c, b));
  else if (q.type === "grid") wireGrid(q.grid, (pt) => submit(pt));
  else { $("q-form").onsubmit = (e) => { e.preventDefault(); const v = $("q-in").value.trim(); if (v) submit(v); }; setTimeout(() => $("q-in") && $("q-in").focus(), 50); }
  if (q.onShow) q.onShow();
  if (q.timer) startTimer(q);
}
function startTimer(q) {
  const t0 = performance.now(), total = q.timer * 1000;
  stopTimer();
  GS.timerId = setInterval(() => {
    const left = Math.max(0, total - (performance.now() - t0));
    const bar = $("q-timer-bar"); if (!bar) return stopTimer();
    bar.style.width = (left / total * 100) + "%";
    bar.classList.toggle("low", left < total * 0.25);
    $("q-timer-txt").textContent = Math.ceil(left / 1000);
    if (left <= 0) { stopTimer(); submit(null, null, true); }
  }, 100);
}
function stopTimer() { if (GS && GS.timerId) { clearInterval(GS.timerId); GS.timerId = null; } }

function nudge(msg) {
  const n = $("q-nudge"); n.textContent = msg; n.classList.remove("hidden");
  n.style.animation = "none"; void n.offsetWidth; n.style.animation = "";
}
function submit(raw, btn, timedOut = false) {
  const q = GS.q;
  if (GS.locked) return;
  // Anti-mash: answers faster than anyone could read don't count (and aren't wrong).
  const elapsed = (performance.now() - q.shownAt) / 1000;
  const minTime = q.minTime ?? Math.min(8, 1.2 + wordCount(q.text) * 0.08);
  if (!timedOut && elapsed < minTime) return nudge("👀 Whoa, read the whole question first!");
  stopTimer();
  const right = !timedOut && checkAnswer(q, raw);
  GS.log.push({ right, second: q.second, challenge: q.challenge });
  if (right) {
    GS.wrongRow = 0;
    const amt = (q.retry ? 0 : 1) * GS.pay.perQ * (GS.opts.mustSolve ? 1 : LEVEL_PAY(GS.level)) * (q.challenge ? CHALLENGE_MULT : 1) * (q.second ? SECOND_CHANCE_MULT : 1);
    const got = payBucks(amt, GS.game.id);
    GS.earned = r2(GS.earned + got);
    GS.score += q.second ? 0.5 : 1;
    cha();
    if (btn) btn.classList.add("right");
    showRight(got);
  } else {
    GS.wrongRow++;
    beep(180, 0.25, "sawtooth", 0.05);
    if (btn) btn.classList.add("wrong");
    if (q.type === "choice") { const rb = $("gs-body").querySelector(`[data-c="${q.answer}"]`); if (rb) rb.classList.add("right"); }
    setTimeout(() => showWhy(timedOut), q.type === "choice" ? 700 : 150);
  }
}
function showRight(got) {
  GS.locked = true;
  const praise = pick(["Nice!", "Swish!", "Nailed it!", "Buckets!", "Too easy!", "You got it!", "Money!"]);
  const box = document.createElement("div");
  box.className = "q-right";
  box.innerHTML = `✅ ${praise} <b>+${coin} ${fmt(got)}</b>`;
  $("gs-body").querySelector(".q-wrap").appendChild(box);
  updateQuizStatus();
  setTimeout(() => { GS.locked = false; GS.i++; nextQuestion(); }, save.settings.fast ? 700 : 1300);
}
function showWhy(timedOut) {
  const q = GS.q;
  const canSecond = !q.second;
  const retry = !canSecond && GS.opts.mustSolve;
  gsBody(`<div class="q-wrap">
    <div class="why-head">${timedOut ? "⏰ Time's up!" : "❌ Not quite."} The answer is <b>${answerText(q)}</b></div>
    ${q.passage && q.evidence ? `<div class="q-passage small">${q.evidence}</div>` : ""}
    <div class="why-box"><h3>💡 Here's why</h3><ol>${q.explain.map((s) => `<li>${s}</li>`).join("")}</ol>
      ${q.whyVisual || ""}
      <button class="btn btn-ghost read-btn" id="why-read">🔊 Read it to me</button></div>
    <div class="btn-row center"><button class="btn big" id="why-next" disabled>${canSecond ? "🔁 Try a Second Chance" : retry ? "🔁 Try another" : "Next ➜"}</button></div>
    ${canSecond ? `<div class="muted center">A question just like it, for half the reward.</div>` : retry ? `<div class="muted center">The lock stays shut until you crack one. (No O-Bucks for this try, but you'll still escape!)</div>` : ""}
  </div>`);
  $("why-read").onclick = () => say(`The answer is ${plain(answerText(q))}. ` + q.explain.map(plain).join(". "));
  // Make sure the explanation gets read before moving on.
  const wait = Math.min(6, 2 + q.explain.length);
  let left = wait;
  const btn = $("why-next");
  const label = btn.textContent;
  btn.textContent = `${label} (${left})`;
  const t = setInterval(() => { left--; if (!$("why-next")) return clearInterval(t); btn.textContent = left > 0 ? `${label} (${left})` : label; if (left <= 0) { clearInterval(t); btn.disabled = false; } }, 1000);
  btn.onclick = () => {
    hush();
    if (retry) { GS.q = makeQ(q.challenge, true, q.sub); GS.q.retry = true; return renderQ(); }
    if (canSecond) {
      if (GS.wrongRow >= 3) return breather(() => { GS.q = makeQ(q.challenge, true, q.sub); renderQ(); });
      GS.q = makeQ(q.challenge, true, q.sub); renderQ();
    } else { GS.i++; GS.wrongRow >= 3 ? breather(nextQuestion) : nextQuestion(); }
  };
}
function breather(then) {
  GS.wrongRow = 0;
  let left = 6;
  gsBody(`<div class="gs-intro"><div class="gs-big-ico">🧘</div><h2>Take a breath</h2>
    <p>A few misses in a row. Slow down, read carefully, and use 🔊 if it helps. You've got this!</p>
    <div class="gs-count" id="br-count">${left}</div></div>`);
  const t = setInterval(() => { left--; if ($("br-count")) $("br-count").textContent = left; if (left <= 0) { clearInterval(t); then(); } }, 1000);
}
function finishQuiz() {
  GS.done = true;
  const st = gameState(GS.game.id);
  const pct = GS.score / GS.count;
  let tix = pct >= 0.6 ? GS.pay.tickets : pct >= 0.3 ? SOSO_TICKETS : 0;
  if (tix) payTickets(tix);
  st.plays++;
  st.best = Math.max(st.best, Math.round(pct * 100));
  const old = st.level;
  if (pct >= 0.8 && st.level < 5) st.level++;
  if (pct < 0.4 && st.level > 1) st.level--;
  const goldMsgs = [pct >= 0.6 ? goodRound(GS.game.id) : "", levelFiveCheck(GS.game.id)].filter(Boolean);
  persist();
  const lvMsg = st.level > old ? `⬆️ Level up! Now level ${st.level}. Bigger rewards!` : st.level < old ? `Level ${st.level} next time. Build it back up!` : `Staying on level ${st.level}.`;
  const stars = pct >= 0.9 ? "⭐⭐⭐" : pct >= 0.6 ? "⭐⭐" : pct >= 0.3 ? "⭐" : "";
  if (pct >= 0.6) confetti(80, "#ffc531");
  gsBody(`<div class="gs-intro">
    <div class="gs-big-ico">${stars || "💪"}</div>
    <h2>${pct >= 0.9 ? "Amazing round!" : pct >= 0.6 ? "Great job!" : pct >= 0.3 ? "Good effort!" : "Keep practicing!"}</h2>
    <p>${GS.log.filter((l) => l.right && !l.second).length} right first try${GS.log.some((l) => l.right && l.second) ? `, ${GS.log.filter((l) => l.right && l.second).length} on Second Chance` : ""}.</p>
    <div class="gs-chips big"><span>${coin} +${fmt(GS.earned)}</span><span>🎟️ +${tix}</span></div>
    <p>${lvMsg}</p>
    ${goldMsgs.map((m) => `<p class="gold-msg">${m}</p>`).join("")}
    ${goldenProgress(GS.game.id)}
    <div class="btn-row center"><button class="btn big" id="gs-again">Play again</button><button class="btn btn-ghost" id="gs-done">Done</button></div>
  </div>`);
  if (GS.onFinish) GS.onFinish(pct);
  const g = GS.game;
  $("gs-again").onclick = () => startQuiz(g);
  $("gs-done").onclick = closeGameScreen;
}

function goldenProgress(id) { const g = (gameState(id).good || 0) % GOLDEN_EVERY; return `<div class="gold-prog"><span>🎁 Next Golden Pack</span><div><i style="width:${g / GOLDEN_EVERY * 100}%"></i></div><span>${g}/${GOLDEN_EVERY} good rounds</span></div>`; }

// ---------- coordinate grid (Treasure Map) ----------
// grid: { min, max, marks: [{x,y,html}], path: [[x,y],...], tap: true }
function gridHTML(g) {
  const n = g.max - g.min, S = 30, pad = 22, W = n * S + pad * 2;
  const X = (x) => pad + (x - g.min) * S, Y = (y) => pad + (g.max - y) * S;
  let s = `<svg class="map-svg" viewBox="0 0 ${W} ${W}" data-min="${g.min}" data-max="${g.max}">`;
  s += `<rect x="0" y="0" width="${W}" height="${W}" rx="12" class="map-bg"/>`;
  for (let i = g.min; i <= g.max; i++) {
    const axis = i === 0 && g.min < 0;
    s += `<line x1="${X(i)}" y1="${Y(g.min)}" x2="${X(i)}" y2="${Y(g.max)}" class="${i === 0 ? "axis" : "gl"}"/>`;
    s += `<line x1="${X(g.min)}" y1="${Y(i)}" x2="${X(g.max)}" y2="${Y(i)}" class="${i === 0 ? "axis" : "gl"}"/>`;
    if (i !== 0 || !axis) {
      s += `<text x="${X(i)}" y="${Y(Math.max(g.min, 0)) + 14}" class="lbl">${i === 0 && g.min < 0 ? "" : i}</text>`;
      if (i !== 0) s += `<text x="${X(Math.max(g.min, 0)) - 10}" y="${Y(i) + 4}" class="lbl">${i}</text>`;
    }
  }
  if (g.min < 0) { s += `<text x="${X(0) - 8}" y="${Y(0) + 14}" class="lbl">0</text>`; }
  s += `<text x="${X(g.max) - 4}" y="${Y(Math.max(g.min, 0)) - 6}" class="axl">x</text><text x="${X(Math.max(g.min, 0)) + 6}" y="${Y(g.max) + 6}" class="axl">y</text>`;
  if (g.path && g.path.length > 1) s += `<polyline points="${g.path.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ")}" class="map-path"/>`;
  (g.marks || []).forEach((m) => { s += `<text x="${X(m.x)}" y="${Y(m.y) + 7}" class="mark">${m.html}</text>`; });
  if (g.tap) for (let x = g.min; x <= g.max; x++) for (let y = g.min; y <= g.max; y++) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="11" class="hit" data-x="${x}" data-y="${y}"/>`;
  return s + `</svg>`;
}
function wireGrid(g, cb) {
  $("gs-body").querySelectorAll(".hit").forEach((c) => c.addEventListener("click", () => {
    $("gs-body").querySelectorAll(".hit.sel").forEach((h) => h.classList.remove("sel"));
    c.classList.add("sel");
    cb([+c.dataset.x, +c.dataset.y]);
  }));
}

// ---------- the Games tab ----------
const GAMES = []; // filled in by each game file: { id, name, kind, ico, desc, how, gen | play }
function registerGame(g) { GAMES.push(g); }
function renderGames() {
  const p = gp();
  const ORDER = ["boxscore", "scouting", "codes", "escape", "map", "shotclock", "cashier", "rocket", "spelling", "wordfind"];
  const learn = GAMES.filter((g) => g.kind !== "Arcade" && g.kind !== "Cards" && g.kind !== "Board").sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id)), arcade = GAMES.filter((g) => g.kind === "Arcade"), cards = GAMES.filter((g) => g.kind === "Cards"), board = GAMES.filter((g) => g.kind === "Board");
  const tile = (g) => {
    const st = gameState(g.id);
    const pay = GAME_PAY[g.id];
    let foot;
    if (g.kind === "Board") foot = `<span class="gt-cost">FREE</span><span class="gt-pay">🏆 ${pay.label}</span>`;
    else if (g.kind === "Cards") foot = `<span class="gt-cost ${p.tickets < pay.cost ? "no" : ""}">${pay.cost ? `🎟️ ${pay.cost} to play` : "FREE to play"}</span><span class="gt-pay">🏆 Win ${pay.win}</span>`;
    else if (g.kind === "Arcade") foot = `<span class="gt-cost ${p.tickets < pay.cost ? "no" : ""}">🎟️ ${pay.cost} to play</span>`;
    else if (g.id === "escape") foot = `<span class="gt-cost">${escapeWeekNote()}</span>`;
    else foot = `<span class="gt-lv">Lv ${st.level}</span><span class="gt-pay">🎟️ ${pay.tickets}</span><span title="Good rounds toward a free Golden Pack">🎁 ${(st.good || 0) % GOLDEN_EVERY}/${GOLDEN_EVERY}</span>`;
    return `<button class="game-tile ${g.kind === "Board" ? "arcade boardg" : g.kind === "Cards" ? "arcade cardg" : g.kind === "Arcade" ? "arcade" : g.kind === "Puzzle" ? "puzzle" : "learn"} ${g.star ? "starred" : ""}" data-g="${g.id}">
      ${g.star ? `<span class="gt-star">${g.star}</span>` : ""}
      <div class="game-ico">${g.ico}</div>
      <div class="game-kind">${g.kind}</div>
      <div class="game-name">${g.name}</div>
      <div class="game-desc">${g.desc}</div>
      <div class="gt-foot">${foot}</div>
    </button>`;
  };
  $("games-grid").innerHTML = `
    <div class="games-head">
      <div class="gh-chip">🎟️ <b>${p.tickets}</b> tickets</div>
      <div class="gh-chip">🎁 <b>${p.goldenPacks || 0}</b> Golden Packs</div>
      <div class="gh-chip">📚 ${GRADE_BANDS[p.band].label} <button class="link" id="gh-band">change</button></div>
    </div>
    <h2 class="games-sec">📚 Learn & Puzzle <span class="muted">earn O-Bucks + 🎟️ tickets</span></h2>
    <div class="games-grid-inner">${learn.map(tile).join("")}</div>
    <h2 class="games-sec">🎮 Arcade <span class="muted">costs 🎟️, pays O-Bucks</span></h2>
    <div class="games-grid-inner">${arcade.map(tile).join("")}</div>
    <h2 class="games-sec">🃏 Card Games <span class="muted">free · beat the computer, win ${coin} 500</span></h2>
    <div class="games-grid-inner">${cards.map(tile).join("")}</div>
    <h2 class="games-sec">♟️ Board & Adventure <span class="muted">free · longer games</span></h2>
    <div class="games-grid-inner">${board.map(tile).join("")}</div>`;
  $("games-grid").querySelectorAll("[data-g]").forEach((b) => b.onclick = () => launchGame(b.dataset.g));
  $("gh-band").onclick = openBandPicker;
}
function launchGame(id) {
  const g = GAMES.find((x) => x.id === id);
  if (g.kind === "Board") return g.play();
  if (g.kind === "Arcade" || g.kind === "Cards") {
    const cost = GAME_PAY[id].cost;
    if (gp().tickets < cost) { toast("You need a 🎟️ ticket. Play a Learn game to earn some!"); return; }
    return g.play();
  }
  if (g.play) return g.play();
  startQuiz(g);
}
function openBandPicker() {
  const p = gp();
  if (!isParentProfile(p) && !askParent("Ask a parent to change the question level. Parent password:")) return;
  openModal(`<h2>Question level for ${esc(p.name)}</h2>
    <div class="muted">Each game also moves up and down levels 1–5 by itself as you play.</div>
    ${Object.entries(GRADE_BANDS).map(([k, b]) => `<button class="band-opt ${p.band === k ? "on" : ""}" data-b="${k}"><b>${b.label}</b><span class="muted" style="margin:0">${{ g45: "A mix of 4th and 5th grade.", g68: "Middle school: negatives, percents, equations.", hs: "Algebra, geometry, harder reading and codes." }[k]}</span></button>`).join("")}
    <div class="modal-actions"><button class="btn btn-ghost" id="band-close">Close</button></div>`);
  $("gen-modal-box").querySelectorAll("[data-b]").forEach((b) => b.onclick = () => {
    if (p.band !== b.dataset.b) { p.band = b.dataset.b; Object.values(p.games).forEach((s) => s.level = 1); persist(); toast(`Level set to ${GRADE_BANDS[p.band].label}`); }
    closeModals(); renderGames();
  });
  $("band-close").onclick = closeModals;
}
