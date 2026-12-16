// ===== Owen's Card Quest: card lines, card values, packs and odds =====
//
// HOW A CARD'S VALUE WORKS (like real cards)
//   value = Base value (set + player's stars)
//         x Parallel finish
//         x Numbered bonus (/250, /99, /10 ...)
//         x Autograph bonus
//         x Patch / jersey bonus
//         x Serial bonus (#1 of the run, or serial = jersey number)
//         x OSA grade
// Every copy of the same card + version has the same "book value"; only the
// serial bonus and grade make one copy worth more than another.
//
// HOW PACKS WORK
// Each pack uses the odds and value ranges from the reference screenshots.
// The pack rolls a tier (Starter ... Grail), then hands you a REAL card whose
// book value falls inside that tier's range. Which card is tuned (hidden) so a
// pack returns ~89% of its price on average (85% of ~105%).

const TARGET_RETURN = 0.85 * 1.05;

const RARITIES = [
  { key: "starter",   label: "Starter",   color: "#8a94a6", glow: "rgba(160,170,190,.55)" },
  { key: "clutch",    label: "Clutch",    color: "#2ecc71", glow: "rgba(46,204,113,.6)" },
  { key: "elite",     label: "Elite",     color: "#3b8bff", glow: "rgba(59,139,255,.65)" },
  { key: "mvp",       label: "MVP",       color: "#a855f7", glow: "rgba(168,85,247,.7)" },
  { key: "legendary", label: "Legendary", color: "#ff6a2b", glow: "rgba(255,106,43,.8)" },
  { key: "goat",      label: "GOAT",      color: "#ffc531", glow: "rgba(255,197,49,.85)" },
  { key: "grail",     label: "Grail",     color: "#ff3d6e", glow: "rgba(255,61,110,.9)" },
];
const RARITY_BY_KEY = Object.fromEntries(RARITIES.map((r, i) => [r.key, { ...r, index: i }]));
const TIER_KEYS = RARITIES.map((r) => r.key);

// ----- Value multipliers -----
const RUN_MULT = { 250: 1.25, 150: 1.35, 99: 1.5, 75: 1.6, 50: 1.75, 49: 1.75, 25: 2, 10: 3, 5: 4 };
const AUTO_MULT = 2.5;
const RELIC_MULT = { 1: 1.3, 2: 1.6, 3: 2, 4: 2.5 };          // jersey, dual jersey, patch, logo patch
const RELIC_NAME = { 1: "Jersey piece", 2: "Dual jersey", 3: "Patch", 4: "Logo patch" };
const FIRST_SERIAL_MULT = 1.5;   // serial #1 (e.g. 1/25)
const JERSEY_MATCH_MULT = 2;     // serial matches jersey number (e.g. 23/25 for #23)

// ----- The 5 card lines (sets) -----
// versions 0-5 are parallels; version 6 is the 1-of-1 Grail.
// base:   Base-version value for a player with 1..5 stars (null = not in this set)
// finish: the parallel's own multiplier, per version 0-5
// serials: print run per version (null = not numbered)
// autoFrom: first version with an autograph; relic: jersey/patch level per version
const LINES = [
  {
    key: "hardwood", name: "Hardwood", tagline: "The classic base set. Every player in the league.",
    color: "#8b5a2b", setBonus: 1000,
    parallels: ["Base", "Oak", "Cherry", "Walnut", "Hardwood Ink Auto", "Golden Grain Auto"],
    serials: [null, null, 250, 99, 50, 10],
    base: [0.30, 0.36, 0.45, 0.62, 0.85],
    finish: [1, 1.6, 1.9, 2.7, 2.9, 3.3],
    autoFrom: 4, relic: [0, 0, 0, 0, 0, 0],
  },
  {
    key: "courtkings", name: "Court Kings", tagline: "Shiny chrome. Rookies, starters and stars.",
    color: "#64748b", setBonus: 2500,
    parallels: ["Chrome", "Refractor", "Blue Wave", "Purple Shimmer", "Kings Ink Auto", "Gold Crown Auto"],
    serials: [null, null, 150, 75, 25, 5],
    base: [null, 2.4, 2.8, 3.6, 4.8],
    finish: [1, 1.8, 2.3, 3.1, 3.3, 3.75],
    autoFrom: 4, relic: [0, 0, 0, 0, 0, 0],
  },
  {
    key: "prestige", name: "Prestige Ink", tagline: "The autograph line. Signatures start at Blue Ink.",
    color: "#b08d3c", setBonus: 5000,
    parallels: ["Base", "Silver", "Blue Ink Auto", "Purple Ink Auto", "Red Ink Auto", "Gold Ink Auto", "Black Ink Auto"],
    serials: [null, null, 99, 49, 25, 5, 1],
    base: [null, null, 14, 18, 24],
    finish: [1, 1.8, 1, 1.15, 1.5, 1.5],
    autoFrom: 2, relic: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    key: "thread", name: "Thread Vault", tagline: "Game-worn jersey pieces. Patches and patch autos.",
    color: "#1f2937", setBonus: 15000,
    parallels: ["Base", "Jersey Relic", "Dual Relic", "Prime Patch", "Patch Auto", "Logo Patch Auto", "Crest Patch Auto"],
    serials: [null, null, 99, 49, 25, 5, 1],
    base: [null, null, null, 95, 125],
    finish: [1, 1.4, 1.1, 1.3, 1.1, 1],
    autoFrom: 4, relic: [0, 1, 2, 3, 3, 4, 4],
  },
  {
    key: "apex", name: "Apex Legacy", tagline: "Out-of-this-world holo. Superstars only. The 1/1 is a patch auto.",
    color: "#4c1d95", setBonus: 40000,
    parallels: ["Holo", "Prism", "Galaxy", "Nebula", "Cosmic", "Supernova", "Black Hole Patch Auto"],
    serials: [null, null, 49, 25, 10, 5, 1],
    base: [null, null, null, null, 1250],
    finish: [1, 1.2, 1.25, 1.4, 1.2, 1.15],
    autoFrom: 6, relic: [0, 0, 0, 0, 0, 0, 3],
  },
];
// Only sets with a 7th version have a 1-of-1 Grail (Prestige Ink, Thread Vault, Apex Legacy).
LINES.forEach((l, i) => { l.index = i; l.hasGrail = l.parallels.length === 7; l.vers = l.parallels.map((_, v) => v); });
const LINE_BY_KEY = Object.fromEntries(LINES.map((l) => [l.key, l]));
const GRAIL_LINES = LINES.filter((l) => l.hasGrail);

// ----- Checklists: which players are in each set, numbered #1, #2, ... -----
// Team players are stored in order: 5 bench, 3 starters, 2 rookies, 1 star, 1 superstar.
function buildChecklist(slots) {
  const entries = [];
  LEAGUE.teams.forEach((t) => slots.forEach((slot) => entries.push({ no: entries.length + 1, playerId: t.playerIds[slot] })));
  return entries;
}
const ALL_SLOTS = [...Array(PLAYERS_PER_TEAM).keys()];
LINE_BY_KEY.hardwood.checklist   = buildChecklist(ALL_SLOTS);         // 360 cards
LINE_BY_KEY.courtkings.checklist = buildChecklist([5, 8, 9, 10, 11]);  // 150: a starter, 2 rookies, star, superstar
LINE_BY_KEY.prestige.checklist   = buildChecklist([8, 10, 11]);        // 90: a rookie, star, superstar
LINE_BY_KEY.thread.checklist     = buildChecklist([10, 11]);           // 60: star, superstar
LINE_BY_KEY.apex.checklist       = buildChecklist([11]);               // 30: superstars
LINES.forEach((l) => { l.size = l.checklist.length; l.byNo = Object.fromEntries(l.checklist.map((e) => [e.no, e])); });

// ----- Book values -----
const GRAIL_MIN = 50000, GRAIL_MAX = 8040000;

function roundValue(v) {
  if (v >= 100) return Math.round(v);
  return Math.max(0.01, Math.round(v * 100) / 100);
}
function playerOf(line, no) { return LEAGUE.players[line.byNo[no].playerId]; }

// Base value of a set card (its Base version): set + stars, a bit more for better players.
function baseValue(line, no) {
  const p = playerOf(line, no);
  return roundValue(line.base[p.stars - 1] * (0.88 + 0.24 * p.form)); // rounded so the shown math adds up
}
// The pieces that multiply a version's value (shown on the card details).
function versionParts(line, ver) {
  if (ver === 6) return [{ label: "1-of-1 Grail", mult: null }];
  const parts = [];
  if (line.finish[ver] !== 1) parts.push({ label: `${line.parallels[ver]} finish`, mult: line.finish[ver] });
  const run = line.serials[ver];
  if (run && run > 1) parts.push({ label: `Numbered /${run}`, mult: RUN_MULT[run] });
  if (ver >= line.autoFrom) parts.push({ label: "Autograph", mult: AUTO_MULT });
  const rl = line.relic[ver];
  if (rl) parts.push({ label: RELIC_NAME[rl], mult: RELIC_MULT[rl] });
  return parts;
}
function versionMult(line, ver) { return versionParts(line, ver).reduce((m, p) => m * p.mult, 1); }

// 1-of-1 Grails: each set has its own range, better players at the top.
// Hardwood 50K-150K ... Apex Legacy 500K-8.04M.
const GRAIL_RANGE = { prestige: [GRAIL_MIN, 600000], thread: [200000, 2000000], apex: [500000, GRAIL_MAX] };
function grailValue(line, no) {
  const p = playerOf(line, no);
  const [lo, hi] = GRAIL_RANGE[line.key];
  const minStars = line.base.findIndex((b) => b !== null) + 1;
  const span = 5 - minStars + 1;
  const q = Math.min(1, Math.max(0, (p.stars - minStars + p.form) / span)); // 0..1
  return lo * Math.pow(hi / lo, q);
}
// Book value: what this card + version is worth ungraded, without serial bonuses.
function bookValue(line, no, ver) {
  return roundValue(ver === 6 ? grailValue(line, no) : baseValue(line, no) * versionMult(line, ver));
}

// Average serial bonus for a card + version (used for the hidden pack tuning).
function avgSerialBonus(line, no, ver) {
  const run = line.serials[ver];
  if (!run || run === 1) return 1;
  const jersey = playerOf(line, no).number;
  const pFirst = 1 / run, pMatch = jersey >= 1 && jersey <= run && jersey !== 1 ? 1 / run : 0;
  return 1 + pFirst * (FIRST_SERIAL_MULT - 1) + pMatch * (JERSEY_MATCH_MULT - 1);
}

// ----- OSA grading -----
// Like real cards: a Gem Mint 10 is worth a lot more than ungraded ("raw"),
// and low grades are worth less than raw.
const GRADE_MULT = { 10: 2.5, 9: 1.4, 8: 1.0, 7: 0.9, 6: 0.8, 5: 0.7, 4: 0.6, 3: 0.5, 2: 0.45, 1: 0.4 };
const GRADE_WEIGHTS = { 10: 4, 9: 12, 8: 22, 7: 26, 6: 16, 5: 10, 4: 5, 3: 3, 2: 1.5, 1: 0.5 };
const GRADE_NAMES = { 10: "GEM MINT", 9: "MINT", 8: "NM-MT", 7: "NEAR MINT", 6: "EX-MT", 5: "EXCELLENT", 4: "VG-EX", 3: "VERY GOOD", 2: "GOOD", 1: "POOR" };
function gradeChance(ver) { return Math.min(0.6, 0.08 + ver * 0.09); }
const GRADED_AVG = Object.entries(GRADE_WEIGHTS).reduce((s, [g, w]) => s + w * GRADE_MULT[g], 0) /
                   Object.values(GRADE_WEIGHTS).reduce((s, w) => s + w, 0);
function avgGradeMult(ver) { return (1 - gradeChance(ver)) + gradeChance(ver) * GRADED_AVG; }

// ----- Packs: [low, high, chance %] for Starter, Clutch, Elite, MVP, Legendary, GOAT -----
const PACK_TABLE = [
  { price: 1,    line: "hardwood",   name: "Hardwood Retail",     rows: [[0.30, 0.59, 45], [0.60, 0.99, 12], [1, 1.49, 28], [1.50, 2.19, 8], [2.20, 2.99, 3], [3, 20, 4]] },
  { price: 5,    line: "hardwood",   name: "Hardwood Hobby",      rows: [[1.50, 1.99, 18], [2, 4.99, 30], [5, 5.99, 24], [6, 7.49, 16], [7.50, 9.99, 8], [10, 100, 4]] },
  { price: 10,   line: "courtkings", name: "Court Kings Blaster", rows: [[3, 3.99, 20], [4, 9.99, 30], [10, 11.99, 22], [12, 14.99, 10], [15, 19.99, 14], [20, 200, 4]] },
  { price: 25,   line: "courtkings", name: "Court Kings Hobby",   rows: [[9, 10.99, 22], [11, 24.99, 30], [25, 29.99, 22], [30, 37.99, 14], [38, 49.99, 8], [50, 500, 4]] },
  { price: 50,   line: "prestige",   name: "Prestige Ink Hobby",  rows: [[15, 19.99, 18], [20, 49.99, 30], [50, 59.99, 26], [60, 74.99, 9], [75, 99.99, 13], [100, 1000, 4]] },
  { price: 100,  line: "prestige",   name: "Prestige Ink Jumbo",  rows: [[40, 49.99, 25], [50, 99.99, 28], [100, 119.99, 22], [120, 149.99, 13], [150, 199.99, 8], [200, 2000, 4]] },
  { price: 250,  line: "thread",     name: "Thread Vault Hobby",  rows: [[100, 124.99, 26], [125, 249.99, 28], [250, 299.99, 22], [300, 374.99, 8], [375, 499.99, 11], [500, 5000, 5]] },
  { price: 1000, line: "thread",     name: "Thread Vault Elite",  rows: [[450, 549.99, 28], [550, 999.99, 27], [1000, 1200, 22], [1200, 1500, 8], [1500, 2000, 10], [2000, 20000, 5]] },
  { price: 2500, line: "all",        name: "Legends Box",         rows: [[1125, 1375, 28], [1375, 2500, 28], [2500, 3000, 22], [3000, 3750, 8], [3750, 5000, 8], [5000, 50000, 6]] },
];
const GRAIL_ODDS_BASE = 100000; // Grail chance: 1 in (100,000 / pack price), e.g. 1 in 40 for the 2,500 pack

// ----- The shared Grail pool -----
// Every pack's Grail tier pulls from the same pool: the 1-of-1s of Prestige Ink,
// Thread Vault and Apex Legacy, each set equally likely. Grails are keep-only trophies:
// they can't be sold, so they don't count toward a pack's O-Buck return.
const GRAIL_POOL = [];
GRAIL_LINES.forEach((l) => l.checklist.forEach((e) => GRAIL_POOL.push({ line: l.key, no: e.no, ver: 6, book: 0 })));
function isGrail(card) { return card.ver === 6; }
// Pick a Grail you don't own yet (a 1/1 only exists once). null if you own them all.
function pickGrail(ownedKeys) {
  const lines = GRAIL_LINES.filter((l) => l.checklist.some((e) => !ownedKeys.has(l.key + "#" + e.no)));
  if (!lines.length) return null;
  const l = lines[Math.floor(rng() * lines.length)];
  const left = l.checklist.filter((e) => !ownedKeys.has(l.key + "#" + e.no));
  return { line: l.key, no: left[Math.floor(rng() * left.length)].no, ver: 6 };
}

// For each tier, the real cards whose book value fits its range.
// (If a range had no cards, the closest cards are used, so a pull never fails.)
function buildPool(lines, tier) {
  if (tier.key === "grail") { const g = GRAIL_POOL.map((c) => ({ ...c, book: 1, ev: 0 })); g.minBook = 1; return g; }
  const all = [];
  lines.forEach((line) => line.checklist.forEach((e) => {
    [0, 1, 2, 3, 4, 5].forEach((ver) => {
      const book = bookValue(line, e.no, ver);
      all.push({ line: line.key, no: e.no, ver, book, ev: book * avgSerialBonus(line, e.no, ver) * avgGradeMult(ver) });
    });
  }));
  let pool = all.filter((c) => c.book >= tier.min && c.book <= tier.max);
  if (!pool.length) {
    const mid = Math.sqrt(tier.min * tier.max);
    pool = all.sort((a, b) => Math.abs(Math.log(a.book / mid)) - Math.abs(Math.log(b.book / mid))).slice(0, 5);
  }
  pool.minBook = Math.min(...pool.map((c) => c.book));
  return pool;
}
// Cards nearer the bottom of a range come up more often: weight = (book / cheapest) ^ -k
function poolWeight(pool, c, k) { return Math.pow(c.book / pool.minBook, -k); }
function poolAverage(pool, k) {
  let w = 0, s = 0;
  pool.forEach((c) => { const x = poolWeight(pool, c, k); w += x; s += x * c.ev; });
  return s / w;
}
function packAverage(pack, k) { return pack.tiers.reduce((s, t) => s + t.chance * poolAverage(t.pool, k), 0); }

const PACKS = PACK_TABLE.map((def) => {
  const lines = def.line === "all" ? LINES : [LINE_BY_KEY[def.line]];
  const grailChance = def.price / GRAIL_ODDS_BASE;
  const tiers = def.rows.map(([min, max, pctChance], i) => ({ key: TIER_KEYS[i], min, max, chance: (pctChance / 100) * (1 - grailChance) }));
  tiers.push({ key: "grail", min: GRAIL_MIN, max: GRAIL_MAX, chance: grailChance, oneIn: Math.round(GRAIL_ODDS_BASE / def.price) });
  tiers.forEach((t) => { t.pool = buildPool(lines, t); });
  const pack = { ...def, tiers };
  let lo = -20, hi = 30; // find the weighting that hits the target return (capped so packs keep variety)
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (packAverage(pack, mid) / def.price > TARGET_RETURN) lo = mid; else hi = mid;
  }
  pack.k = (lo + hi) / 2;
  pack.tiers.forEach((t) => { t.weights = t.pool.map((c) => poolWeight(t.pool, c, pack.k)); });
  return pack;
});
LINES.forEach((l) => { l.packs = PACKS.filter((p) => p.line === l.key || p.line === "all"); });

// ----- Golden Pack -----
// 10% Legendary, 45% GOAT, 45% Grail. Uses the Legends Box's Legendary and GOAT
// value ranges, so any card from any set in those ranges can come out.
const GOLDEN_PRICE = 10000;
const LEGENDS = PACKS[PACKS.length - 1];
const GOLDEN = {
  golden: true, price: GOLDEN_PRICE, line: "all", name: "Golden Pack",
  tiers: [
    { ...LEGENDS.tiers[4], chance: 0.10 },
    { ...LEGENDS.tiers[5], chance: 0.45 },
    { ...LEGENDS.tiers[6], chance: 0.45, oneIn: null },
  ],
};
GOLDEN.tiers.forEach((t) => { t.weights = t.pool.map(() => 1); }); // every card in the range equally likely


function sellPrice(card) { return card.value; }

const rng = Math.random;
function weightedPick(entries) { // entries: [[item, weight], ...]
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [item, w] of entries) { if ((r -= w) <= 0) return item; }
  return entries[entries.length - 1][0];
}
function rollTier(pack) { return weightedPick(pack.tiers.map((t) => [t, t.chance])); }
function rollGrade(ver) { return rng() > gradeChance(ver) ? null : +weightedPick(Object.entries(GRADE_WEIGHTS)); }

let _cardCounter = 0;
function newId() { return Date.now().toString(36) + "-" + (_cardCounter++).toString(36) + "-" + Math.floor(rng() * 1e6).toString(36); }

// Make a card. rarity = the tier you pulled it in (color of the pull).
function buildCard({ line, no, ver, rarity, grade, source }) {
  const run = line.serials[ver];
  const serialNo = run ? (run === 1 ? 1 : Math.ceil(rng() * run)) : null;
  const jersey = playerOf(line, no).number;
  let serialBonus = null;
  if (run && run > 1 && serialNo === 1) serialBonus = { label: "First off the line (#1)", mult: FIRST_SERIAL_MULT };
  else if (run && run > 1 && serialNo === jersey) serialBonus = { label: `Jersey number match (#${jersey})`, mult: JERSEY_MATCH_MULT };
  const book = bookValue(line, no, ver);
  return {
    id: newId(),
    line: line.key,
    no,
    playerId: line.byNo[no].playerId,
    ver,
    rarity,
    book,
    serial: run ? `${serialNo}/${run}` : null,
    serialBonus,
    grade,
    value: roundValue(book * (serialBonus ? serialBonus.mult : 1) * (grade ? GRADE_MULT[grade] : 1)),
    source, // pack price (number) or "trade-up"
    pulledAt: Date.now(),
  };
}

// ownedGrails: Set of "line#no" Grails this player already has (so a 1/1 is never pulled twice)
function openPack(pack, ownedGrails = new Set()) {
  let tier = rollTier(pack);
  let pick;
  if (tier.key === "grail") {
    pick = pickGrail(ownedGrails);
    if (!pick) tier = pack.tiers[pack.tiers.length - 2]; // owns every Grail: give the tier below
  }
  if (!pick) {
    pick = weightedPick(tier.pool.map((c, i) => [c, tier.weights[i]]));
  }
  const line = LINE_BY_KEY[pick.line || pack.line];
  return buildCard({ line, no: pick.no, ver: pick.ver, rarity: tier.key, grade: isGrailVer(pick.ver) ? null : rollGrade(pick.ver), source: pack.golden ? "golden" : pack.price });
}
function isGrailVer(v) { return v === 6; }

// Trade-up: the card in this set (any version but Grail) whose value is closest to the target.
function tradeUpCard(lineKey, rarity, target) {
  const line = LINE_BY_KEY[lineKey];
  let best = null;
  line.checklist.forEach((e) => [0, 1, 2, 3, 4, 5].forEach((ver) => {
    const d = Math.abs(Math.log(bookValue(line, e.no, ver) / target));
    if (!best || d < best.d || (d === best.d && rng() < 0.5)) best = { no: e.no, ver, d };
  }));
  return buildCard({ line, no: best.no, ver: best.ver, rarity, grade: null, source: "trade-up" });
}

// Card helpers
function lineOf(card) { return LINE_BY_KEY[card.line]; }
function parallelName(card) { return lineOf(card).parallels[card.ver]; }
function hasAuto(card) { return card.ver >= lineOf(card).autoFrom; }
function relicLevel(card) { return lineOf(card).relic[card.ver] || 0; }

// Filler colors for the spinning reel: just for show, more colorful than the real odds.
const REEL_WEIGHTS = [["starter", 30], ["clutch", 22], ["elite", 18], ["mvp", 12], ["legendary", 9], ["goat", 6], ["grail", 3]];
function reelFiller() { return weightedPick(REEL_WEIGHTS); }
