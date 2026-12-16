// ===== Owen's Card Quest: the app =====

const SAVE_KEY = "ocq-save-v1";
const STARTING_BUCKS = 500;
const $ = (id) => document.getElementById(id);
const round2 = (v) => Math.round(v * 100) / 100;
const coin = `<span class="coin">O</span>`;
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

// ---------------- rewards config ----------------
const TEAM_BONUS = 500;          // complete one team's 12 players
const LEAGUE_BONUS = 25000;      // complete all 30 teams
const SHOWCASE_SLOTS = 3;
const CHEST_RATE = 0.02;         // 2% of showcase value per day
const CHEST_CAP = 250;
const TRADE_COUNT = 5;
const TRADE_BONUS = 1.10;

const MILESTONES = [ // [collection value, reward]
  [100, 5], [500, 20], [1000, 40], [5000, 150], [10000, 300], [50000, 1000], [100000, 2000], [1000000, 15000],
];

const ACHIEVEMENTS = [
  { id: "pack1",    name: "First Rip",      desc: "Open your first pack",         reward: 5,    test: (p) => p.stats.packsOpened >= 1 },
  { id: "pack10",   name: "Pack Rat",       desc: "Open 10 packs",                reward: 15,   test: (p) => p.stats.packsOpened >= 10 },
  { id: "pack50",   name: "Breaker",        desc: "Open 50 packs",                reward: 50,   test: (p) => p.stats.packsOpened >= 50 },
  { id: "pack250",  name: "Box Breaker",    desc: "Open 250 packs",               reward: 200,  test: (p) => p.stats.packsOpened >= 250 },
  { id: "pack1000", name: "Case Breaker",   desc: "Open 1,000 packs",             reward: 750,  test: (p) => p.stats.packsOpened >= 1000 },
  { id: "hitmvp",   name: "MVP Hit",        desc: "Pull an MVP card",             reward: 20,   test: (p) => p.stats.bestTier >= 3 },
  { id: "hitleg",   name: "Legendary!",     desc: "Pull a Legendary card",        reward: 50,   test: (p) => p.stats.bestTier >= 4 },
  { id: "hitgoat",  name: "Hello, GOAT",    desc: "Pull a GOAT card",             reward: 150,  test: (p) => p.stats.bestTier >= 5 },
  { id: "hitgrail", name: "Holy Grail",     desc: "Pull a Grail",                 reward: 2500, test: (p) => p.stats.bestTier >= 6 },
  { id: "gem10",    name: "Gem Mint",       desc: "Get an OSA 10 card",           reward: 50,   test: (p) => p.stats.gem10 },
  { id: "col25",    name: "Collector",      desc: "Collect 25 different players", reward: 25,   test: (p) => uniquePlayers(p) >= 25 },
  { id: "col100",   name: "Scout",          desc: "Collect 100 different players",reward: 100,  test: (p) => uniquePlayers(p) >= 100 },
  { id: "col200",   name: "General Manager",desc: "Collect 200 different players",reward: 400,  test: (p) => uniquePlayers(p) >= 200 },
  { id: "col360",   name: "Commissioner",   desc: "Collect all 360 players",      reward: 5000, test: (p) => uniquePlayers(p) >= LEAGUE.players.length },
  { id: "show3",    name: "On Display",     desc: "Pin 3 cards to your Showcase", reward: 10,   test: (p) => p.showcase.length >= SHOWCASE_SLOTS },
  { id: "trade1",   name: "Trade Up",       desc: "Do your first trade-up",       reward: 10,   test: (p) => p.stats.tradeUps >= 1 },
];

// ---------------- save data (multiple players) ----------------
function newProfile(name) {
  return {
    id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    name,
    bucks: STARTING_BUCKS,
    cards: [],
    stats: { packsOpened: 0, spent: 0, earned: 0, bestPull: null, bestTier: -1, gem10: false, tradeUps: 0, bonuses: 0 },
    claimed: { ach: [], milestones: [], sets: [] },
    showcase: [],
    chestDay: null,
    goldenPacks: 0,       // free Golden Packs waiting to be opened
  };
}
function freshSave() {
  const p = newProfile("Owen");
  return ensureFamily({ version: 2, settings: { sound: true, fast: false }, activeId: p.id, profiles: { [p.id]: p } });
}
const OLD_RARITY = { common: "starter", uncommon: "clutch", rare: "elite", epic: "mvp", goat: "goat", grail: "grail" };
function migrate(s) {
  if (s && s.version === 2) return s;
  if (s && s.version === 1) { // first version: one player
    const save = freshSave();
    const p = save.profiles[save.activeId];
    p.bucks = s.bucks;
    p.cards = (s.cards || []).map((c) => ({ ...c, rarity: OLD_RARITY[c.rarity] || c.rarity, source: c.packPrice }));
    p.stats = { ...p.stats, packsOpened: s.stats.packsOpened, spent: s.stats.spent, earned: s.stats.earned };
    save.settings = { ...save.settings, ...s.settings };
    return save;
  }
  return null;
}
let save = load();
function load() {
  try { const s = migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); if (s) return ensureFamily(upgradeCards(s)); } catch (e) { /* broken save */ }
  return freshSave();
}
// Cards from before card lines existed become Hardwood cards.
function upgradeCards(s) {
  const hw = LINE_BY_KEY.hardwood;
  Object.values(s.profiles).forEach((p) => {
    p.cards = p.cards.filter((c) => LEAGUE.players[c.playerId]).map((c) => {
      if (c.ver !== undefined && c.line && LINE_BY_KEY[c.line]) return c;
      // older cards: keep their value, give them a set number and version
      let line = LINE_BY_KEY[c.line] || hw;
      let e = line.checklist.find((x) => x.playerId === c.playerId);
      if (!e) { line = hw; e = hw.checklist.find((x) => x.playerId === c.playerId); }
      const ver = Math.min(line.parallels.length - 1, Math.max(0, RARITY_BY_KEY[c.rarity] ? RARITY_BY_KEY[c.rarity].index : 0));
      return { ...c, line: line.key, no: e.no, ver, book: c.value, legacy: true };
    });
    // Every achievement gives a free Golden Pack, including ones earned before Golden Packs existed.
    if (p.goldenPacks === undefined) p.goldenPacks = p.claimed.ach.length;
  });
  return s;
}
function persist() { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
const P = () => save.profiles[save.activeId];

// ---------------- sound ----------------
let audio;
function ac() { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function beep(freq, dur = 0.04, type = "square", vol = 0.05, when = 0) {
  if (!save.settings.sound) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    const t = a.currentTime + when;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* no audio */ }
}
function tick() { beep(1400 + Math.random() * 200, 0.025, "square", 0.03); }
function fanfare(rIndex) {
  const scale = [523, 659, 784, 1047, 1319, 1568, 2093];
  scale.slice(0, rIndex + 1).forEach((n, i) => beep(n, 0.25, "triangle", 0.08, i * 0.09));
}
function cha() { beep(880, 0.08, "triangle", 0.08); beep(1320, 0.12, "triangle", 0.08, 0.07); }

// ---------------- UI helpers ----------------
function setBalance(animate = true) {
  $("balance-amount").textContent = fmt(P().bucks);
  $("player-name").textContent = P().name;
  if (animate) { $("balance").classList.add("bump"); setTimeout(() => $("balance").classList.remove("bump"), 200); }
}
const toastQueue = [];
let toastBusy = false;
function toast(msg) { toastQueue.push(msg); if (!toastBusy) nextToast(); }
function nextToast() {
  const t = $("toast");
  if (!toastQueue.length) { toastBusy = false; t.classList.add("hidden"); return; }
  toastBusy = true;
  t.innerHTML = toastQueue.shift();
  t.classList.remove("hidden");
  t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
  setTimeout(nextToast, 2200);
}

let currentView = "packs";
function showView(name) {
  currentView = name;
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === name));
  refreshView();
  window.scrollTo(0, 0);
}
function refreshView() {
  if (currentView === "packs") renderPacks();
  if (currentView === "games") renderGames();
  if (currentView === "album") renderAlbum();
  if (currentView === "box") renderBox();
  if (currentView === "more") renderMore();
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));

function closeModals() { document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden")); }
document.querySelectorAll(".modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModals(); }));
function openModal(html) { $("gen-modal-box").innerHTML = html; $("gen-modal").classList.remove("hidden"); }

// ---------------- collection helpers ----------------
function ownedByPlayer(p = P()) {
  const m = new Map();
  p.cards.forEach((c) => { if (!m.has(c.playerId)) m.set(c.playerId, []); m.get(c.playerId).push(c); });
  return m;
}
// For each line: Map of checklist number -> cards you own of it.
function ownedByLine(p = P()) {
  const m = Object.fromEntries(LINES.map((l) => [l.key, new Map()]));
  p.cards.forEach((c) => {
    const lm = m[c.line];
    if (!lm.has(c.no)) lm.set(c.no, []);
    lm.get(c.no).push(c);
  });
  return m;
}
function uniquePlayers(p = P()) { return new Set(p.cards.map((c) => c.playerId)).size; }
function collectionValue(p = P()) { return p.cards.reduce((s, c) => s + c.value, 0); }
// Grails are trophies: they show in the collection value but don't earn O-Bucks (milestones, chest).
function sellableValue(p = P()) { return p.cards.reduce((s, c) => s + (isGrail(c) ? 0 : c.value), 0); }
function ownedGrailKeys(p = P()) { return new Set(p.cards.filter(isGrail).map((c) => c.line + "#" + c.no)); }

// ---------------- rewards ----------------
function award(amount, msg) {
  const p = P();
  p.bucks = round2(p.bucks + amount);
  p.stats.bonuses = round2((p.stats.bonuses || 0) + amount);
  toast(`${msg} <b style="color:var(--gold)">+${fmt(amount)}</b>`);
}
function checkRewards() {
  const p = P();
  let changed = false;
  ACHIEVEMENTS.forEach((a) => {
    if (!p.claimed.ach.includes(a.id) && a.test(p)) {
      p.claimed.ach.push(a.id); award(a.reward, `🏆 ${a.name}! + a free Golden Pack`); p.goldenPacks = (p.goldenPacks || 0) + 1; changed = true;
    }
  });
  const owned = ownedByPlayer(p);
  LEAGUE.teams.forEach((t) => {
    if (!p.claimed.sets.includes(t.id) && t.playerIds.every((id) => owned.has(id))) {
      p.claimed.sets.push(t.id); award(TEAM_BONUS, `⭐ ${t.name} set complete!`); changed = true;
    }
  });
  const ownedNos = ownedByLine(p);
  LINES.forEach((l) => {
    const id = "set:" + l.key;
    if (!p.claimed.sets.includes(id) && ownedNos[l.key].size === l.size) {
      p.claimed.sets.push(id); award(l.setBonus, `📚 ${l.name} set complete!`); changed = true;
    }
  });
  if (!p.claimed.sets.includes("league") && p.claimed.sets.filter((x) => typeof x === "number").length === LEAGUE.teams.length) {
    p.claimed.sets.push("league"); award(LEAGUE_BONUS, "👑 ENTIRE LEAGUE COMPLETE!"); changed = true;
  }
  const val = sellableValue(p);
  MILESTONES.forEach(([m, r]) => {
    if (!p.claimed.milestones.includes(m) && val >= m) {
      p.claimed.milestones.push(m); award(r, `💰 Collection worth ${fmt(m)}!`); changed = true;
    }
  });
  if (changed) { persist(); setBalance(); }
}

// ---------------- packs ----------------
const LEGENDS_LINE = { key: "legends", name: "Legends Box", tagline: "Cards from every set, best values only.", color: "#d4a017" };
function packLine(pack) { return LINE_BY_KEY[pack.line] || LEGENDS_LINE; }
function renderPacks() {
  const p = P();
  const free = p.goldenPacks || 0;
  const golden = `<button class="pack pack-golden ${!free ? "locked" : ""}" data-golden="1">
      ${free ? `<span class="free-badge">${free} FREE</span>` : ""}
      <div class="pack-brand">★ GOLDEN PACK ★</div>
      <div class="pack-name">45% Grail</div>
      <div class="pack-price">${free ? "FREE" : "🔒"}</div>
      <div class="pack-top">${free ? "Tap to open!" : "Earn one by learning"}</div>
    </button>`;
  $("pack-grid").innerHTML = golden + PACKS.map((pk, i) => {
    const goat = pk.tiers.find((t) => t.key === "goat");
    const line = packLine(pk);
    return `<button class="pack pack-${line.key} ${p.bucks < pk.price ? "locked" : ""}" style="--pc:${line.color}" data-i="${i}">
      <div class="pack-brand">${LINE_LOGOS[line.key] || "✦ LEGENDS ✦"}</div>
      <div class="pack-name">${pk.name.replace(line.name, "").trim() || "All Sets"}</div>
      <div class="pack-price">${coin}${pk.price.toLocaleString()}</div>
      <div class="pack-top">Grail 1 in <b>${pk.tiers[6].oneIn.toLocaleString()}</b></div>
    </button>`;
  }).join("");
  $("pack-grid").querySelectorAll(".pack").forEach((b) => b.addEventListener("click", () => openPackModal(b.dataset.golden ? GOLDEN : PACKS[b.dataset.i])));
}

function oddsText(t) {
  if (t.oneIn) return `1 in ${t.oneIn.toLocaleString()}`;
  const v = t.chance * 100;
  return (v >= 1 ? v.toFixed(0) : v.toFixed(2)) + "%";
}

function openPackModal(pack) {
  const line = packLine(pack);
  const free = pack.golden && (P().goldenPacks || 0) > 0;
  const rows = pack.tiers.map((t, i) => {
    const r = RARITY_BY_KEY[t.key];
    const vers = t.key === "grail" ? ["1/1 autographs from Prestige Ink, Thread Vault and Apex Legacy"]
      : [...new Set(t.pool.map((c) => LINE_BY_KEY[c.line].parallels[c.ver]))];
    const val = t.key === "grail" ? "🏆 Trophy" : `${fmt(Math.min(...t.pool.map((c) => c.book)))} – ${fmt(Math.max(...t.pool.map((c) => c.book)))}`;
    return `<tr><td><span class="rar-dot" style="--rar:${r.color}"></span>${r.label}<div class="odds-par">${esc(vers.join(", "))}</div></td><td>${oddsText(t)}</td><td>${val}</td></tr>`;
  }).join("");
  const can = pack.golden ? free : P().bucks >= pack.price;
  const intro = pack.golden
    ? `The best pack in the game: Legendary, GOAT or a 1-of-1 Grail from any set. Golden Packs can't be bought. You earn them:<ul class="earn-list"><li>🏆 Every achievement</li><li>📚 Every ${GOLDEN_EVERY} good rounds (60%+) in each Learn & Puzzle game</li><li>⭐ Reaching level 5 in a Learn & Puzzle game</li><li>🚪 Escaping the Locker Room (once a week)</li></ul>${free ? `You have <b>${P().goldenPacks} free</b>.` : "You don't have one yet. Go earn one in Games!"}`
    : `${esc(line.tagline)} ${line.size ? line.size + "-card set. " : ""}One card per pack, and you can sell any card except a Grail for its full value.`;
  $("pack-modal-box").innerHTML = `
    <h2>${pack.name}</h2>
    <div class="muted">${intro}</div>
    <table class="odds-table">
      <tr><th>Tier · versions inside</th><th>Odds</th><th>Card value</th></tr>
      ${rows}
    </table>
    <div class="muted">Some cards come OSA graded: a Gem Mint 10 is worth ×2.5, a 9 is ×1.4, and low grades are worth less than ungraded.
      🏆 Grails are 1-of-1 trophies from a shared pool of 180. You can't pull the same Grail twice, and they can't be sold.</div>
    <div class="modal-actions">
      <button class="btn btn-ghost" id="pm-close">Back</button>
      <button class="btn" id="pm-open" ${can ? "" : "disabled"}>${free ? "Open FREE Golden Pack" : pack.golden ? "Earn one in Games" : can ? `Open for ${coin} ${pack.price.toLocaleString()}` : "Not enough O-Bucks"}</button>
    </div>`;
  $("pack-modal").classList.remove("hidden");
  $("pm-close").onclick = closeModals;
  $("pm-open").onclick = () => { closeModals(); startOpening(pack); };
}

// ---------------- new or duplicate? ----------------
// Compares a card with the OTHER cards you own of the same set card (same set + number).
function dupInfo(card, p = P()) {
  const others = p.cards.filter((c) => c.id !== card.id && c.line === card.line && c.no === card.no);
  const same = others.filter((c) => c.ver === card.ver);
  const best = others.slice().sort((x, y) => y.value - x.value)[0];
  if (!others.length) return { kind: "new", others, same, best };
  if (!same.length) return { kind: "newver", others, same, best };
  return { kind: "dup", others, same, best };
}
function dupHTML(card) {
  const d = dupInfo(card);
  const line = lineOf(card);
  if (d.kind === "new") return `<span class="dup-tag new">✨ NEW CARD</span> #${card.no} goes in your ${esc(line.name)} set!`;
  const bestTxt = `Your best: ${esc(parallelName(d.best))} worth ${coin} ${fmt(d.best.value)}`;
  if (d.kind === "newver") return `<span class="dup-tag ver">🆕 NEW VERSION</span> You have #${card.no}, but not as ${esc(parallelName(card))}. ${bestTxt}`;
  return `<span class="dup-tag dup">🔁 DUPLICATE</span> You already have ${d.same.length === 1 ? "this exact card" : d.same.length + " of this exact card"}. ${bestTxt}`;
}

// ---------------- pack opening ----------------
const REEL_LEN = 72;
const WIN_AT = 60;
let opening = null; // { pack, card, skip }

function recordPull(card) {
  const p = P();
  p.cards.push(card);
  const idx = RARITY_BY_KEY[card.rarity].index;
  if (idx > p.stats.bestTier) p.stats.bestTier = idx;
  if (card.grade === 10) p.stats.gem10 = true;
  const best = p.stats.bestPull;
  if (!best || card.value > best.value) p.stats.bestPull = { value: card.value, playerId: card.playerId, rarity: card.rarity };
}

function startOpening(pack) {
  const p = P();
  const free = pack.golden && (p.goldenPacks || 0) > 0;
  if (pack.golden && !free) { toast("Earn a Golden Pack in Games first"); return; }
  if (!free && p.bucks < pack.price) { toast("Not enough O-Bucks"); return; }
  ac(); // unlock audio on the tap
  if (free) p.goldenPacks--;
  else { p.bucks = round2(p.bucks - pack.price); p.stats.spent = round2(p.stats.spent + pack.price); }
  p.stats.packsOpened++;
  const card = openPack(pack, ownedGrailKeys(p));
  recordPull(card); // saved right away so a refresh mid-spin never loses it
  persist(); setBalance();

  opening = { pack, card, skip: false };
  $("opening").classList.remove("hidden");
  $("reveal").classList.add("hidden");
  $("reel-wrap").classList.remove("hidden");
  $("btn-skip").classList.remove("hidden");
  $("opening-title").textContent = pack.name;
  $("opening-bg").style.background = "";
  spinReel(card);
}

function chooseMode(winIdx) {
  if (save.settings.fast) return "normal";
  const r = Math.random();
  if (winIdx >= 4 && r < 0.45) return "bump";      // creeps forward onto the big hit
  if (winIdx <= 3 && r < 0.2) return "popback";    // passes a big one, then pops back
  return "normal";
}

async function spinReel(card) {
  const winIdx = RARITY_BY_KEY[card.rarity].index;
  const mode = chooseMode(winIdx);
  const items = Array.from({ length: REEL_LEN }, reelFiller);
  items[WIN_AT] = card.rarity;
  if (mode === "popback") items[WIN_AT + 1] = Math.random() < 0.7 ? "goat" : "grail"; // the tease
  if (mode === "bump") items[WIN_AT - 1] = "starter";

  const reel = $("reel");
  reel.innerHTML = items.map(reelItemHTML).join("");
  reel.style.transform = "translateX(0px)";
  await nextFrame();

  const kids = reel.children;
  const ITEM = kids[0].offsetWidth;
  const STEP = kids[1].offsetLeft - kids[0].offsetLeft;
  const vw = $("reel-wrap").clientWidth;
  const xFor = (index, offset) => vw / 2 - (index * STEP + ITEM / 2 + offset);
  const edge = ITEM / 2 - 5;

  let lastIdx = -1;
  const onFrame = (x) => {
    const idx = Math.floor((vw / 2 - x) / STEP);
    if (idx !== lastIdx) { lastIdx = idx; tick(); }
  };

  const spinTime = save.settings.fast ? 2200 : 6200;
  let x = 0;
  if (mode === "normal") {
    x = await animate(reel, x, xFor(WIN_AT, (Math.random() - 0.5) * (ITEM - 30)), spinTime, easeOutQuint, onFrame);
  } else if (mode === "popback") {
    x = await animate(reel, x, xFor(WIN_AT + 1, -edge), spinTime, easeOutQuint, onFrame);
    await wait(750);
    x = await animate(reel, x, xFor(WIN_AT, 0), 420, easeOutBack, onFrame);
  } else {
    x = await animate(reel, x, xFor(WIN_AT - 1, edge), spinTime, easeOutQuint, onFrame);
    await wait(900);
    x = await animate(reel, x, xFor(WIN_AT, 0), 700, easeInOut, onFrame);
  }
  if (opening.skip) reel.style.transform = `translateX(${xFor(WIN_AT, 0)}px)`;

  kids[WIN_AT].classList.add("win");
  $("btn-skip").classList.add("hidden");
  await wait(opening.skip ? 150 : 650, true);
  showReveal(card);
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
function wait(ms, ignoreSkip = false) {
  return new Promise((res) => {
    const start = performance.now();
    (function loop() {
      if ((!ignoreSkip && opening && opening.skip) || performance.now() - start >= ms) return res();
      requestAnimationFrame(loop);
    })();
  });
}
function animate(el, from, to, dur, ease, onFrame) {
  return new Promise((res) => {
    const start = performance.now();
    (function loop(now) {
      if (opening && opening.skip) { el.style.transform = `translateX(${to}px)`; return res(to); }
      const p = Math.min(1, (now - start) / dur);
      const x = from + (to - from) * ease(p);
      el.style.transform = `translateX(${x}px)`;
      onFrame(x);
      if (p < 1) requestAnimationFrame(loop); else res(to);
    })(start);
  });
}
const easeOutQuint = (p) => 1 - Math.pow(1 - p, 5);
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

$("btn-skip").onclick = () => { if (opening) opening.skip = true; };

function showReveal(card, title) {
  const r = RARITY_BY_KEY[card.rarity];
  const rv = $("reveal");
  rv.style.setProperty("--rar", r.color);
  $("opening-bg").style.background = `radial-gradient(circle at 50% 50%, ${r.glow}, #05070d 70%), #05070d`;
  $("reveal-rarity").textContent = title || r.label;
  const gradeNote = card.grade ? ` · OSA ${card.grade} ${GRADE_NAMES[card.grade]} (×${GRADE_MULT[card.grade]})` : "";
  $("reveal-sub").textContent = `${lineOf(card).name} #${card.no} · ${parallelName(card)}${gradeNote}`;
  $("reveal-card").innerHTML = cardHTML(card, "lg");
  $("reveal-dup").innerHTML = dupHTML(card);
  $("choice-row").classList.remove("hidden");
  $("after-row").classList.add("hidden");
  $("btn-sell-pull").innerHTML = `Sell for ${coin} ${fmt(sellPrice(card))}`;
  $("btn-sell-pull").classList.toggle("hidden", isGrail(card));
  $("btn-keep-pull").textContent = isGrail(card) ? "🏆 Add to my trophies" : "Keep it";
  rv.classList.remove("hidden");
  fanfare(r.index);
  countUp($("reveal-value"), card.value, r.index >= 3 ? 1400 : 700);
  if (r.index >= 3) confetti([0, 0, 0, 90, 140, 200, 300][r.index], r.color);
}

function countUp(el, target, dur) {
  const start = performance.now();
  (function loop(now) {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = fmt(target * easeOutQuint(p));
    if (p < 1) requestAnimationFrame(loop);
  })(start);
}

function afterChoice(msg) {
  toast(msg);
  checkRewards();
  $("choice-row").classList.add("hidden");
  $("after-row").classList.remove("hidden");
  const pack = opening.pack;
  $("btn-again").classList.toggle("hidden", !pack);
  if (pack) {
    const free = pack.golden && P().goldenPacks > 0;
    const can = pack.golden ? free : P().bucks >= pack.price;
    $("btn-again").disabled = !can;
    $("btn-again").innerHTML = free ? `Open another FREE (${P().goldenPacks} left)` : pack.golden ? "No more Golden Packs" : can ? `Open another ${coin} ${pack.price.toLocaleString()}` : "Not enough O-Bucks";
  }
}
$("btn-sell-pull").onclick = () => { const c = opening.card; const got = sellCard(c.id); afterChoice(`Sold for ${coin} ${fmt(got)}`); };
$("btn-keep-pull").onclick = () => afterChoice("Added to your album! 📒");
$("btn-again").onclick = () => startOpening(opening.pack);
$("btn-done").onclick = () => {
  $("opening").classList.add("hidden"); opening = null; stopConfetti();
  refreshView();
};

// ---------------- confetti ----------------
let confettiParts = [], confettiRunning = false;
function confetti(n, color) {
  const cv = $("confetti");
  cv.width = innerWidth; cv.height = innerHeight;
  const colors = [color, "#ffffff", "#ffc531", color];
  for (let i = 0; i < n; i++) {
    confettiParts.push({
      x: cv.width / 2, y: cv.height / 2,
      vx: (Math.random() - 0.5) * 18, vy: -Math.random() * 18 - 4,
      r: Math.random() * 6 + 3, c: colors[i % colors.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4,
    });
  }
  if (!confettiRunning) { confettiRunning = true; requestAnimationFrame(confettiLoop); }
}
function confettiLoop() {
  const cv = $("confetti"), g = cv.getContext("2d");
  g.clearRect(0, 0, cv.width, cv.height);
  confettiParts.forEach((p) => {
    p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
  });
  confettiParts = confettiParts.filter((p) => p.y < cv.height + 40);
  if (confettiParts.length) requestAnimationFrame(confettiLoop); else confettiRunning = false;
}
function stopConfetti() { confettiParts = []; }

// ---------------- selling ----------------
function removeCard(id) {
  const p = P();
  const i = p.cards.findIndex((c) => c.id === id);
  if (i < 0) return null;
  const [c] = p.cards.splice(i, 1);
  p.showcase = p.showcase.filter((x) => x !== id);
  return c;
}
function sellCard(id, quiet = false) {
  const found = P().cards.find((x) => x.id === id);
  if (!found || isGrail(found)) return 0; // Grails are trophies
  const c = removeCard(id);
  if (!c) return 0;
  const p = P();
  const got = sellPrice(c);
  p.bucks = round2(p.bucks + got);
  p.stats.earned = round2(p.stats.earned + got);
  persist(); setBalance();
  if (!quiet) cha();
  return got;
}

// ---------------- showcase & daily chest ----------------
function chestAmount(p = P()) {
  const val = p.showcase.map((id) => p.cards.find((c) => c.id === id)).filter((c) => c && !isGrail(c)).reduce((s, c) => s + c.value, 0);
  return Math.min(CHEST_CAP, round2(val * CHEST_RATE));
}
function togglePin(id) {
  const p = P();
  if (p.showcase.includes(id)) { p.showcase = p.showcase.filter((x) => x !== id); toast("Removed from Showcase"); }
  else if (p.showcase.length >= SHOWCASE_SLOTS) { toast("Showcase is full (3 cards). Unpin one first."); return; }
  else { p.showcase.push(id); toast("📌 Pinned to your Showcase"); }
  persist(); checkRewards();
}
function renderShowcase() {
  const p = P();
  const slots = [];
  for (let i = 0; i < SHOWCASE_SLOTS; i++) {
    const c = p.cards.find((x) => x.id === p.showcase[i]);
    slots.push(c
      ? `<div class="slot box-item" data-id="${c.id}">${cardHTML(c, "sm")}<div class="copies">${coin} ${fmt(c.value)}</div></div>`
      : `<div class="slot"><div class="empty-slot"><div class="q">📌</div><div>Pin a card from<br>My Cards</div></div></div>`);
  }
  const amt = chestAmount(p);
  const ready = p.chestDay !== today();
  const btn = !p.showcase.length
    ? `<button class="btn" disabled>Pin cards to fill your chest</button>`
    : ready
      ? `<button class="btn btn-sell" id="chest-claim">🎁 Open daily chest: ${coin} ${fmt(amt)}</button>`
      : `<button class="btn" disabled>Chest opened today. Come back tomorrow!</button>`;
  return `<div class="panel showcase">
      <div class="showcase-head"><h3>Showcase</h3><span class="muted">Your 3 pinned cards fill a daily chest with 2% of their value (max ${CHEST_CAP}).</span></div>
      <div class="showcase-slots">${slots.join("")}</div>
      <div class="btn-row center">${btn}</div>
    </div>`;
}
function claimChest() {
  const p = P();
  if (p.chestDay === today() || !p.showcase.length) return;
  const amt = chestAmount(p);
  p.chestDay = today();
  award(amt, "🎁 Daily chest!");
  cha(); persist(); setBalance(); renderAlbum();
}

// ---------------- games (placeholder until mini-games are built) ----------------
// ---------------- album ----------------
let albumMode = "sets";   // "sets" | "teams"
let albumTeam = null;     // team id when looking at one team
let albumSet = null;      // line key when looking at one set
let setFilter = { team: "all", show: "all" };

function renderAlbum() {
  const p = P();
  const owned = ownedByPlayer();
  const byLine = ownedByLine();
  const setsDone = LINES.filter((l) => byLine[l.key].size === l.size).length;
  $("album-summary").innerHTML = `
    <div class="chip"><b>${owned.size} / ${LEAGUE.players.length}</b>Players collected</div>
    <div class="chip"><b>${setsDone} / ${LINES.length}</b>Sets complete</div>
    <div class="chip"><b>${p.cards.length}</b>Cards</div>
    <div class="chip"><b>${coin} ${fmt(collectionValue())}</b>Collection value</div>`;

  const inDetail = albumTeam !== null || albumSet !== null;
  $("album-tabs").classList.toggle("hidden", inDetail);
  $("album-tabs").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.mode === albumMode));
  $("team-grid").classList.add("hidden");
  $("team-detail").classList.add("hidden");

  if (albumSet !== null) { $("showcase-wrap").innerHTML = ""; renderSetDetail(LINE_BY_KEY[albumSet], byLine[albumSet]); return; }
  if (albumTeam !== null) { $("showcase-wrap").innerHTML = ""; renderTeamDetail(albumTeam, owned); return; }

  $("showcase-wrap").innerHTML = renderShowcase();
  $("showcase-wrap").querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", () => openCardModal(el.dataset.id)));
  if ($("chest-claim")) $("chest-claim").onclick = claimChest;

  const grid = $("team-grid");
  grid.classList.remove("hidden");
  if (albumMode === "sets") {
    grid.className = "set-grid";
    grid.innerHTML = LINES.map((l) => {
      const have = byLine[l.key].size;
      const done = have === l.size;
      const value = [...byLine[l.key].values()].flat().reduce((s, c) => s + c.value, 0);
      const range = l.packs.map((pk) => pk.price.toLocaleString()).join(" & ");
      return `<button class="set-tile set-${l.key} ${done ? "complete" : ""}" data-set="${l.key}">
        <div class="set-logo">${LINE_LOGOS[l.key]}</div>
        <div class="set-tag">${esc(l.tagline)}</div>
        <div class="progress"><div style="width:${(have / l.size) * 100}%"></div></div>
        <div class="tcount">${have} / ${l.size} cards${done ? " · COMPLETE 📚" : ` · set bonus ${fmt(l.setBonus)}`}</div>
        <div class="set-meta">Packs: ${range} · You own ${coin} ${fmt(value)}</div>
      </button>`;
    }).join("");
    grid.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => { albumSet = b.dataset.set; setFilter = { team: "all", show: "all" }; renderAlbum(); window.scrollTo(0, 0); }));
  } else {
    grid.className = "team-grid";
    grid.innerHTML = LEAGUE.teams.map((t) => {
      const have = t.playerIds.filter((id) => owned.has(id)).length;
      const done = have === PLAYERS_PER_TEAM;
      return `<button class="team-tile ${done ? "complete" : ""}" style="--c1:${t.c1}" data-t="${t.id}">
        <div class="tcity">${esc(t.city)}</div>
        <div class="tname">${esc(t.name)}</div>
        <div class="progress"><div style="width:${(have / PLAYERS_PER_TEAM) * 100}%"></div></div>
        <div class="tcount">${have} / ${PLAYERS_PER_TEAM}${done ? " · COMPLETE ⭐" : ` · bonus ${TEAM_BONUS}`}</div>
      </button>`;
    }).join("");
    grid.querySelectorAll(".team-tile").forEach((b) => b.addEventListener("click", () => { albumTeam = +b.dataset.t; renderAlbum(); window.scrollTo(0, 0); }));
  }
}
document.querySelectorAll("#album-tabs button").forEach((b) => b.addEventListener("click", () => { albumMode = b.dataset.mode; renderAlbum(); }));

function renderSetDetail(line, ownedNos) {
  const d = $("team-detail");
  d.classList.remove("hidden");
  let entries = line.checklist;
  if (setFilter.team !== "all") entries = entries.filter((e) => LEAGUE.players[e.playerId].teamId === +setFilter.team);
  if (setFilter.show === "owned") entries = entries.filter((e) => ownedNos.has(e.no));
  if (setFilter.show === "missing") entries = entries.filter((e) => !ownedNos.has(e.no));

  const slots = entries.map((e) => {
    const pl = LEAGUE.players[e.playerId];
    const t = LEAGUE.teams[pl.teamId];
    const cards = ownedNos.get(e.no);
    if (!cards) {
      return `<div class="slot chase-slot" data-chase="${e.no}"><div class="empty-slot">
          <div class="slot-no">#${e.no}</div>
          <div class="slot-name">${esc(pl.name)}</div>
          <div class="slot-stars">${starText(pl.stars)}</div>
          <div>${t.abbr} · ${pl.pos} · ${pl.tierLabel}</div>
          <div class="slot-est">Base ${coin} ${fmt(bookValue(line, e.no, 0))}</div>
        </div>${parallelDots(line, new Set())}</div>`;
    }
    const best = cards.slice().sort((a, b) => b.value - a.value)[0];
    const tiers = new Set(cards.map((c) => TIER_KEYS[c.ver]));
    return `<div class="slot box-item" data-id="${best.id}">${cardHTML(best, "sm")}
      ${parallelDots(line, tiers)}
      <div class="copies">${cards.length > 1 ? `×${cards.length} · ` : ""}${coin} ${fmt(best.value)}</div></div>`;
  }).join("");

  // Versions legend: what each version multiplies the base value by
  const legend = line.vers.map((v) => {
    const r = RARITY_BY_KEY[TIER_KEYS[v]];
    const ser = line.serials[v] ? ` · /${line.serials[v]}` : "";
    const parts = v === 6 ? "1-of-1 Grail" : versionParts(line, v).map((p) => `${p.label} ×${p.mult}`).join(" · ") || "Base value";
    const mult = v === 6 ? "" : `×${+versionMult(line, v).toFixed(2)}`;
    return `<div class="legend-row"><span class="rar-dot" style="--rar:${r.color}"></span><b>${esc(line.parallels[v])}</b>
      <span class="muted" style="margin:0">${parts}${v === 6 ? "" : ser}</span><span class="legend-est">${mult}</span></div>`;
  }).join("");

  // Most wanted: the most valuable cards in the set
  const chase = [];
  line.checklist.forEach((e) => [5, 6].filter((v) => v < line.parallels.length).forEach((v) => chase.push({ no: e.no, ver: v, book: bookValue(line, e.no, v) })));
  const wanted = chase.sort((a, b) => b.book - a.book).filter((c, i, arr) => arr.findIndex((x) => x.no === c.no && x.ver === c.ver) === i);
  const topGrails = wanted.filter((c) => c.ver === 6).slice(0, 3);
  const topCards = wanted.filter((c) => c.ver === 5).slice(0, 5);
  const wantedRow = (c) => {
    const pl = playerOf(line, c.no);
    const have = (ownedNos.get(c.no) || []).some((x) => x.ver === c.ver);
    return `<div class="wanted-row" data-chase="${c.no}">
      <span class="w-no">#${c.no}</span>
      <span class="w-name"><b>${esc(pl.name)}</b> <span class="slot-stars">${starText(pl.stars)}</span><br><span class="muted" style="margin:0">${esc(line.parallels[c.ver])}${line.serials[c.ver] ? " /" + line.serials[c.ver] : ""}</span></span>
      <span class="w-val">${coin} ${fmt(c.book)}</span>
      <span class="w-have ${have ? "yes" : ""}">${have ? "✓ HAVE" : "NEED"}</span>
    </div>`;
  };

  d.innerHTML = `
    <div class="team-detail-head">
      <button class="btn btn-ghost" id="album-back">← Sets</button>
      <div><div class="set-logo small set-${line.key}">${LINE_LOGOS[line.key]}</div>
      <div class="muted" style="margin:0">${ownedNos.size} / ${line.size} cards · complete it for ${coin} ${fmt(line.setBonus)}</div></div>
    </div>
    <div class="panel wanted">
      <h3>🎯 Most Wanted</h3>
      ${topGrails.map(wantedRow).join("")}
      ${topCards.map(wantedRow).join("")}
      <div class="muted" style="margin:8px 0 0">Tap any card in the checklist to see every version and what each is worth.</div>
    </div>
    <details class="panel legend"><summary>How values work in this set</summary>
      <div class="muted" style="margin:8px 0">Value = Base value (set + player's ★) × the version's multipliers × serial bonus × OSA grade.
      Serial #1 = ×${FIRST_SERIAL_MULT}, serial matching the jersey number = ×${JERSEY_MATCH_MULT}. OSA 10 = ×2.5, 9 = ×1.4, 8 = ×1, lower grades are worth less.</div>
      ${legend}</details>
    <div class="box-toolbar">
      <select id="set-team"><option value="all">All teams</option>${LEAGUE.teams.map((t) => `<option value="${t.id}" ${+setFilter.team === t.id ? "selected" : ""}>${esc(t.city)} ${esc(t.name)}</option>`).join("")}</select>
      <select id="set-show">
        <option value="all">All cards</option>
        <option value="owned" ${setFilter.show === "owned" ? "selected" : ""}>Have</option>
        <option value="missing" ${setFilter.show === "missing" ? "selected" : ""}>Need</option>
      </select>
    </div>
    <div class="slot-grid">${slots || `<div class="empty-msg">Nothing here.</div>`}</div>`;
  $("album-back").onclick = () => { albumSet = null; renderAlbum(); };
  $("set-team").onchange = (e) => { setFilter.team = e.target.value; renderAlbum(); };
  $("set-show").onchange = (e) => { setFilter.show = e.target.value; renderAlbum(); };
  d.querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", () => openCardModal(el.dataset.id)));
  d.querySelectorAll("[data-chase]").forEach((el) => el.addEventListener("click", () => openChase(line.key, +el.dataset.chase)));
}

// Every version of one set card, with the math for each.
function openChase(lineKey, no) {
  const line = LINE_BY_KEY[lineKey];
  const pl = playerOf(line, no);
  const t = LEAGUE.teams[pl.teamId];
  const owned = P().cards.filter((c) => c.line === lineKey && c.no === no);
  const base = baseValue(line, no);
  const rows = line.vers.map((v) => {
    const r = RARITY_BY_KEY[TIER_KEYS[v]];
    const mine = owned.filter((c) => c.ver === v);
    const math = v === 6 ? "1-of-1 Grail"
      : [`${fmt(base)}`, ...versionParts(line, v).map((p) => `×${p.mult}`)].join(" ");
    return `<div class="chase-row ${mine.length ? "have" : ""}">
      <span class="rar-dot" style="--rar:${r.color}"></span>
      <div class="c-name"><b>${esc(line.parallels[v])}</b>${line.serials[v] ? ` <span class="muted" style="margin:0">/${line.serials[v]}</span>` : ""}
        <div class="muted" style="margin:0">${math}</div></div>
      <div class="c-val">${coin} ${fmt(bookValue(line, no, v))}</div>
      <div class="w-have ${mine.length ? "yes" : ""}">${mine.length ? `✓ ×${mine.length}` : "NEED"}</div>
    </div>`;
  }).join("");
  const preview = { line: lineKey, no, ver: 0, playerId: pl.id, rarity: "starter", serial: null, grade: null };
  openModal(`
    <h2>#${no} ${esc(pl.name)}</h2>
    <div class="muted">${esc(line.name)} · ${esc(t.city)} ${esc(t.name)} · ${pl.pos} · <span class="slot-stars">${starText(pl.stars)}</span> ${pl.tierLabel}</div>
    <div class="chase-preview">${cardHTML(preview, "sm")}</div>
    <div class="muted">Base value <b style="color:var(--gold)">${fmt(base)}</b>. Each version multiplies it. Graded copies and lucky serial numbers are worth even more.</div>
    ${rows}
    <div class="modal-actions"><button class="btn btn-ghost" id="ch-close">Close</button></div>`);
  $("ch-close").onclick = closeModals;
}

function renderTeamDetail(teamId, owned) {
  const t = LEAGUE.teams[teamId];
  const d = $("team-detail");
  d.classList.remove("hidden");
  const slots = t.playerIds.map((pid) => {
    const pl = LEAGUE.players[pid];
    const cards = owned.get(pid);
    if (!cards) {
      return `<div class="slot"><div class="empty-slot"><div class="q">?</div><div class="slot-name">${esc(pl.name)}</div><div>${pl.pos} · ${pl.tierLabel}</div></div></div>`;
    }
    const best = cards.slice().sort((a, b) => b.value - a.value)[0];
    return `<div class="slot box-item" data-id="${best.id}">${cardHTML(best, "sm")}
      <div class="copies">${cards.length > 1 ? `${cards.length} cards · ` : ""}best ${coin} ${fmt(best.value)}</div></div>`;
  }).join("");
  d.innerHTML = `
    <div class="team-detail-head">
      <button class="btn btn-ghost" id="album-back">← Teams</button>
      <div><div class="muted" style="margin:0">${esc(t.city)} · own all 12 players (any set) for ${coin} ${TEAM_BONUS}</div><h2>${esc(t.name)}</h2></div>
    </div>
    <div class="slot-grid">${slots}</div>`;
  $("album-back").onclick = () => { albumTeam = null; renderAlbum(); };
  d.querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", () => openCardModal(el.dataset.id)));
}


// ---------------- card box ----------------
$("box-filter").innerHTML += RARITIES.map((r) => `<option value="${r.key}">${r.label}</option>`).join("");
$("box-sort").onchange = renderBox;
$("box-filter").onchange = renderBox;
$("box-line").innerHTML += LINES.map((l) => `<option value="${l.key}">${l.name}</option>`).join("");
$("box-line").onchange = renderBox;
$("bulk-sell").onclick = () => {
  const p = P();
  const list = p.cards.filter((c) => c.rarity === "starter" && !p.showcase.includes(c.id));
  if (!list.length) return toast("No Starter cards to sell");
  const total = list.reduce((s, c) => s + sellPrice(c), 0);
  if (!confirm(`Sell ${list.length} Starter cards for ${fmt(total)} O-Bucks?`)) return;
  list.forEach((c) => sellCard(c.id, true));
  cha();
  toast(`Sold ${list.length} cards for ${coin} ${fmt(total)}`);
  checkRewards(); renderBox();
};

function renderBox() {
  const p = P();
  const sort = $("box-sort").value, filter = $("box-filter").value, lineF = $("box-line").value;
  let list = p.cards.filter((c) => (filter === "all" || c.rarity === filter) && (lineF === "all" || c.line === lineF));
  if (sort === "value") list.sort((a, b) => b.value - a.value);
  if (sort === "new") list.sort((a, b) => b.pulledAt - a.pulledAt);
  if (sort === "team") list.sort((a, b) => LEAGUE.players[a.playerId].teamId - LEAGUE.players[b.playerId].teamId || b.value - a.value);
  const counts = new Map();
  p.cards.forEach((c) => { const k = c.line + "#" + c.no; counts.set(k, (counts.get(k) || 0) + 1); });
  const total = list.reduce((s, c) => s + c.value, 0);
  $("box-total").innerHTML = `${list.length} cards · worth <b>${fmt(total)}</b> O-Bucks`;
  $("card-grid").innerHTML = list.length
    ? list.map((c) => `<div class="box-item" data-id="${c.id}">${p.showcase.includes(c.id) ? `<span class="pin">📌</span>` : ""}${copyBadge(c, counts)}${cardHTML(c, "sm")}<div class="val">${coin} ${fmt(c.value)}</div></div>`).join("")
    : `<div class="empty-msg">No cards yet. Go rip a pack! 🎁</div>`;
  $("card-grid").querySelectorAll(".box-item").forEach((el) => el.addEventListener("click", () => openCardModal(el.dataset.id)));
}

// Shows exactly how a card's value is built: base x version x serial x grade.
function valueBreakdown(c) {
  const line = lineOf(c);
  if (c.legacy) return `<div class="breakdown"><div class="bd-row total"><span>Value (older card, kept from before)</span><b>${coin} ${fmt(c.value)}</b></div></div>`;
  const pl = LEAGUE.players[c.playerId];
  const rows = [];
  if (c.ver === 6) rows.push([`1-of-1 Grail: ${esc(line.name)} ${starText(pl.stars)}`, fmt(c.book)]);
  else {
    rows.push([`Base value: ${esc(line.name)} ${starText(pl.stars)}`, fmt(baseValue(line, c.no))]);
    versionParts(line, c.ver).forEach((p) => rows.push([esc(p.label), "×" + p.mult]));
  }
  if (c.serialBonus) rows.push([`🎉 ${esc(c.serialBonus.label)}`, "×" + c.serialBonus.mult]);
  if (c.grade) rows.push([`OSA ${c.grade} ${GRADE_NAMES[c.grade]}`, "×" + GRADE_MULT[c.grade]]);
  return `<div class="breakdown">${rows.map(([l, v]) => `<div class="bd-row"><span>${l}</span><b>${v}</b></div>`).join("")}
    <div class="bd-row total"><span>Value</span><b>${coin} ${fmt(c.value)}</b></div></div>`;
}
function ownNote(c) {
  const d = dupInfo(c);
  if (d.kind === "new") return "This is your only copy of this card.";
  const exact = d.same.length ? `${d.same.length} more of this exact version` : "no other copies of this version";
  const better = d.best.value > c.value ? ` Your best copy is worth more (${fmt(d.best.value)}), so this one is safe to sell.` : " This is your best copy.";
  return `You have ${d.others.length} other cop${d.others.length === 1 ? "y" : "ies"} of #${c.no} (${exact}).${better}`;
}
function copyBadge(c, counts) {
  const n = counts.get(c.line + "#" + c.no);
  return n > 1 ? `<span class="copy-badge">×${n}</span>` : "";
}
function sourceText(c) { return c.source === "trade-up" ? "From a trade-up" : c.source === "golden" ? "From a Golden Pack" : `From a ${fmt(c.source)} pack`; }

function openCardModal(id) {
  const p = P();
  const c = p.cards.find((x) => x.id === id);
  if (!c) return;
  const pl = LEAGUE.players[c.playerId];
  const r = RARITY_BY_KEY[c.rarity];
  const pinned = p.showcase.includes(c.id);
  $("card-modal-box").innerHTML = `
    <div style="color:${r.color};font-weight:900;letter-spacing:2px;text-transform:uppercase">${r.label}</div>
    <div class="muted">${esc(lineOf(c).name)} #${c.no} of ${lineOf(c).size} · ${esc(parallelName(c))}${c.serial ? " · " + c.serial : ""}</div>
    ${cardHTML(c, "lg")}
    <div class="detail-stats">
      <div><b>${pl.ppg}</b>PPG</div><div><b>${pl.rpg}</b>RPG</div><div><b>${pl.apg}</b>APG</div>
      <div><b>${c.grade ? "OSA " + c.grade : "Raw"}</b>Grade</div>
    </div>
    ${valueBreakdown(c)}
    <div class="own-note">${ownNote(c)}</div>
    <div class="muted">${sourceText(c)} · ${new Date(c.pulledAt).toLocaleDateString()}</div>
    <div class="modal-actions">
      <button class="btn btn-ghost" id="cm-close">Close</button>
      <button class="btn btn-ghost" id="cm-chase" title="All versions">🔍</button>
      <button class="btn btn-ghost" id="cm-pin">${pinned ? "Unpin" : "📌 Pin"}</button>
      ${isGrail(c) ? `<span class="trophy-tag">🏆 Trophy · can't be sold</span>` : `<button class="btn btn-sell" id="cm-sell">Sell ${coin} ${fmt(sellPrice(c))}</button>`}
    </div>`;
  $("card-modal").classList.remove("hidden");
  $("cm-close").onclick = closeModals;
  $("cm-chase").onclick = () => { closeModals(); openChase(c.line, c.no); };
  $("cm-pin").onclick = () => { togglePin(c.id); closeModals(); refreshView(); };
  let armed = false;
  if ($("cm-sell")) $("cm-sell").onclick = () => {
    if (!armed) { armed = true; $("cm-sell").textContent = "Tap again to sell"; return; }
    const got = sellCard(c.id); closeModals(); toast(`Sold for ${coin} ${fmt(got)}`); checkRewards(); refreshView();
  };
}

// ---------------- trade-up ----------------
// "Extra" cards = every copy of the same set card (same set + number) except your best one, and not pinned.
function extraCards() {
  const p = P();
  const extras = [];
  Object.values(ownedByLine(p)).forEach((byNo) => byNo.forEach((cards) => {
    cards.slice().sort((a, b) => b.value - a.value).slice(1).forEach((c) => { if (!p.showcase.includes(c.id)) extras.push(c); });
  }));
  return extras;
}
function openTradeUp() {
  const extras = extraCards();
  const rows = TIER_KEYS.slice(0, 5).map((key, i) => { // Starter..Legendary can trade up (to GOAT at most)
    const next = RARITY_BY_KEY[TIER_KEYS[i + 1]];
    const r = RARITY_BY_KEY[key];
    const pool = extras.filter((c) => c.rarity === key).sort((a, b) => a.value - b.value);
    const can = pool.length >= TRADE_COUNT;
    const use = pool.slice(0, TRADE_COUNT);
    const total = use.reduce((s, c) => s + c.value, 0);
    return `<div class="trade-row">
      <div><span class="rar-dot" style="--rar:${r.color}"></span><b>${pool.length}</b> extra ${r.label}</div>
      <button class="btn ${can ? "" : "btn-ghost"}" data-tier="${key}" ${can ? "" : "disabled"}>
        ${can ? `5 → 1 ${next.label} worth about ${fmt(roundValue(total * TRADE_BONUS))}` : `Need ${TRADE_COUNT}`}
      </button></div>`;
  }).join("");
  openModal(`
    <h2>Trade-Up</h2>
    <div class="muted">Trade 5 extra cards of one tier for 1 card of the next tier, worth about their total value +10% (you get the real card closest to that value).
    Extras are duplicates of the same set card (your best copy and pinned cards are never used). The 5 lowest-value extras are used, and the new card comes from the set of the best one.</div>
    ${rows}
    <div class="modal-actions"><button class="btn btn-ghost" id="tu-close">Close</button></div>`);
  $("tu-close").onclick = closeModals;
  $("gen-modal-box").querySelectorAll("[data-tier]").forEach((b) => b.onclick = () => doTradeUp(b.dataset.tier));
}
function doTradeUp(key) {
  const pool = extraCards().filter((c) => c.rarity === key).sort((a, b) => a.value - b.value).slice(0, TRADE_COUNT);
  if (pool.length < TRADE_COUNT) return;
  const total = pool.reduce((s, c) => s + c.value, 0);
  const nextKey = TIER_KEYS[TIER_KEYS.indexOf(key) + 1];
  pool.forEach((c) => removeCard(c.id));
  const bestLine = pool.slice().sort((a, b) => b.value - a.value)[0].line;
  const card = tradeUpCard(bestLine, nextKey, roundValue(total * TRADE_BONUS));
  recordPull(card);
  P().stats.tradeUps = (P().stats.tradeUps || 0) + 1;
  persist(); closeModals();
  opening = { pack: null, card, skip: false };
  $("opening").classList.remove("hidden");
  $("reel-wrap").classList.add("hidden");
  $("btn-skip").classList.add("hidden");
  $("opening-title").textContent = "";
  showReveal(card, `Trade-Up: ${RARITY_BY_KEY[nextKey].label}`);
}
$("btn-tradeup").onclick = openTradeUp;

// ---------------- players ----------------
function openPlayers() {
  const rows = Object.values(save.profiles).map((p) => `
    <div class="trade-row ${p.id === save.activeId ? "active-player" : ""}">
      <div><b>${p.parent ? "🔒 " : ""}${esc(p.name)}</b><div class="muted" style="margin:0">${coin} ${fmt(p.bucks)} · ${p.cards.length} cards${p.tickets ? ` · 🎟️ ${p.tickets}` : ""}</div></div>
      <div class="btn-row">
        ${p.id === save.activeId ? `<span class="muted" style="margin:0">Playing</span>` : `<button class="btn" data-switch="${p.id}">Play</button>`}
      </div>
    </div>`).join("");
  openModal(`
    <h2>Who's playing?</h2>
    <div class="muted">Each player has their own O-Bucks, tickets and cards on this device.</div>
    ${rows}
    <div class="modal-actions"><button class="btn btn-ghost" id="pl-close">Close</button></div>`);
  const box = $("gen-modal-box");
  $("pl-close").onclick = closeModals;
  box.querySelectorAll("[data-switch]").forEach((b) => b.onclick = () => {
    const target = save.profiles[b.dataset.switch];
    if (target.parent && !askParent(`Password for ${target.name}'s profile:`)) return;
    save.activeId = target.id; persist(); afterPlayerChange(`Now playing: ${esc(P().name)}`);
  });
}
function afterPlayerChange(msg) {
  closeModals(); albumTeam = null; setBalance(); toast(msg); deliverGifts(); checkRewards(); showView(currentView);
}
$("player-btn").onclick = openPlayers;

// ---------------- more ----------------
function renderMore() {
  const p = P(), s = p.stats;
  const best = s.bestPull ? `${fmt(s.bestPull.value)} · ${esc(LEAGUE.players[s.bestPull.playerId].name)} (${RARITY_BY_KEY[s.bestPull.rarity].label})` : "None yet";
  $("stats").innerHTML = `
    <div class="stat-row"><span>Packs opened</span><b>${s.packsOpened}</b></div>
    <div class="stat-row"><span>O-Bucks spent on packs</span><b>${fmt(s.spent)}</b></div>
    <div class="stat-row"><span>O-Bucks from selling</span><b>${fmt(s.earned)}</b></div>
    <div class="stat-row"><span>O-Bucks from bonuses</span><b>${fmt(s.bonuses || 0)}</b></div>
    <div class="stat-row"><span>O-Bucks from games</span><b>${fmt(s.gameBucks || 0)}</b></div>
    <div class="stat-row"><span>Arcade tickets</span><b>🎟️ ${p.tickets || 0}</b></div>
    <div class="stat-row"><span>Best pull</span><b>${best}</b></div>`;
  const val = collectionValue(p);
  $("achievements").innerHTML =
    ACHIEVEMENTS.map((a) => {
      const done = p.claimed.ach.includes(a.id);
      return `<div class="ach ${done ? "done" : ""}"><span class="ach-ico">${done ? "🏆" : "🔒"}</span><div><b>${a.name}</b><div class="muted" style="margin:0">${a.desc}</div></div><span class="ach-rew">${coin} ${fmt(a.reward)}</span></div>`;
    }).join("") +
    `<h3 style="margin:16px 0 8px">Collection value milestones</h3>` +
    MILESTONES.map(([m, r]) => {
      const done = p.claimed.milestones.includes(m);
      return `<div class="ach ${done ? "done" : ""}"><span class="ach-ico">${done ? "💰" : "🔒"}</span><div><b>Collection worth ${fmt(m)}</b><div class="muted" style="margin:0">${done ? "Reached!" : `Now ${fmt(val)}`}</div></div><span class="ach-rew">${coin} ${fmt(r)}</span></div>`;
    }).join("");
  $("opt-sound").checked = save.settings.sound;
  $("opt-fast").checked = save.settings.fast;
  renderFamilyPanel();
}
$("opt-sound").onchange = (e) => { save.settings.sound = e.target.checked; persist(); };
$("opt-fast").onchange = (e) => { save.settings.fast = e.target.checked; persist(); };
$("btn-export").onclick = () => {
  const blob = new Blob([JSON.stringify(save)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `owens-card-quest-backup-${today()}.json`;
  a.click();
};
$("file-import").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (!askParent("Loading a backup replaces everything. Parent password:")) { e.target.value = ""; return; }
  try {
    const s = migrate(JSON.parse(await f.text()));
    if (!s || !s.profiles) throw new Error();
    const n = Object.keys(s.profiles).length;
    if (!confirm(`Load backup with ${n} player(s)? This replaces everything here now.`)) return;
    save = s; persist(); setBalance(); showView(currentView); toast("Backup loaded!");
  } catch (err) { toast("That file isn't a valid backup"); }
  e.target.value = "";
};

// ---------------- start ----------------
persist();
setBalance(false);
showView("packs");
checkRewards();
deliverGifts();
