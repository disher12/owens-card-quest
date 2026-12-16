// ===== Math games: Box Score Detective, Shot Clock Math, Card Shop Cashier, Rocket Fuel =====
// Each maker is { min, max, make(d) } where d is difficulty 1-16:
// 1-5 = grades 4-5, 6-10 = grades 6-8, 11-16 = high school.

function pickMaker(makers, d, ctx) {
  let ok = makers.filter((m) => d >= m.min && d <= m.max);
  if (!ok.length) ok = makers.slice().sort((a, b) => Math.abs((a.min + a.max) / 2 - d) - Math.abs((b.min + b.max) / 2 - d)).slice(0, 2);
  // Second Chance: a question just like the one missed
  if (ctx && ctx.second && ctx.sub) { const same = makers.find((m) => m.id === ctx.sub); if (same) return same; }
  const fresh = ok.filter((m) => m.id !== (ctx && ctx.round.lastSub));
  const m = pick(fresh.length ? fresh : ok);
  if (ctx) ctx.round.lastSub = m.id;
  return m;
}
function fromMakers(makers) {
  return (d, ctx) => { const m = pickMaker(makers, d, ctx); const q = m.make(d); if (q) q.sub = m.id; return q; };
}
function randPlayer(filter) { const list = filter ? LEAGUE.players.filter(filter) : LEAGUE.players; return pick(list); }
function chip(p) { const t = LEAGUE.teams[p.teamId]; return `<div class="q-player" style="--c1:${t.c1};--c2:${t.c2}"><span class="qp-num">${p.number}</span><span><b>${esc(p.name)}</b><br><small>${t.abbr} · ${p.pos} · ${starText(p.stars)}</small></span></div>`; }
const first = (p) => p.name.split(" ")[0];

// =================== 🔎 BOX SCORE DETECTIVE (word problems) ===================
const BOX_MAKERS = [
  { id: "sum3", min: 1, max: 3, make(d) {
    const p = randPlayer(); const g = [ri(6, 30), ri(6, 30), ri(6, 30)];
    const tot = g[0] + g[1] + g[2];
    return { visual: chip(p), text: `${first(p)} scored ${N(g[0])} points in game 1, ${N(g[1])} in game 2, and ${N(g[2])} in game 3. How many points did he score in all three games?`,
      answer: tot, explain: [`"In all" means add them together.`, `${g[0]} + ${g[1]} = ${g[0] + g[1]}`, `${g[0] + g[1]} + ${g[2]} = ${tot}`] };
  } },
  { id: "more", min: 1, max: 4, make(d) {
    const a = randPlayer(), b = randPlayer((x) => x.teamId !== a.teamId);
    if (d <= 2) {
      const x = ri(20, 45), y = ri(5, x - 3);
      return { visual: chip(a), text: `${first(a)} scored ${N(x)} points. ${first(b)} scored ${N(y)} points. How many more points did ${first(a)} score?`,
        answer: x - y, explain: [`"How many more" means subtract: bigger − smaller.`, `${x} − ${y} = ${x - y}`] };
    }
    const h1 = ri(8, 20), h2 = ri(8, 20), z = ri(10, h1 + h2 - 2);
    return { visual: chip(a), text: `${first(a)} scored ${N(h1)} points in the first half and ${N(h2)} in the second half. ${first(b)} scored ${N(z)} points in the whole game. How many more points did ${first(a)} score than ${first(b)}?`,
      answer: h1 + h2 - z, explain: [`Step 1: find ${first(a)}'s total. ${h1} + ${h2} = ${h1 + h2}`, `Step 2: "how many more" means subtract. ${h1 + h2} − ${z} = ${h1 + h2 - z}`] };
  } },
  { id: "times", min: 1, max: 6, make(d) {
    const p = randPlayer();
    let n = d <= 2 ? ri(3, 12) : d <= 3 ? ri(12, 30) : Math.round(p.ppg);
    let g = d <= 2 ? ri(2, 6) : ri(4, 9);
    if (d >= 5) { n = Math.round(p.ppg * 2) / 2; if (n % 1 === 0) n += 0.5; g = ri(2, 6); }
    const ans = r2(n * g);
    return { visual: chip(p), text: `${first(p)} scores ${N(n)} points every game. How many points will he score in ${N(g)} games?`,
      answer: ans, explain: [`The same amount every game means multiply.`, `${n} × ${g} = ${ans}`, d >= 5 ? `Tip: ${Math.floor(n)} × ${g} = ${Math.floor(n) * g}, plus 0.5 × ${g} = ${0.5 * g}. Together: ${ans}` : `You could also add ${n} ${g} times.`] };
  } },
  { id: "split", min: 2, max: 6, make(d) {
    const q = d <= 3 ? 4 : pick([4, 6, 8, 12]); const each = d <= 3 ? ri(5, 25) : ri(12, 40); const tot = q * each;
    const word = q === 4 ? "4 quarters" : `${q} games`;
    return { text: `The team scored ${N(tot)} points in ${N(word)}. They scored the same number of points each ${q === 4 ? "quarter" : "game"}. How many points did they score each ${q === 4 ? "quarter" : "game"}?`,
      answer: each, explain: [`"The same each time" means split it evenly: divide.`, `${tot} ÷ ${q} = ${each}`, `Check: ${each} × ${q} = ${tot} ✓`] };
  } },
  { id: "avg", min: 3, max: 8, make(d) {
    const p = randPlayer(); const n = d <= 4 ? 3 : 4; const avg = ri(12, 30);
    const g = Array.from({ length: n }, () => avg + ri(-8, 8)); const fix = avg * n - g.reduce((a, b) => a + b, 0); g[n - 1] += fix;
    if (g.some((x) => x < 0)) return BOX_MAKERS.find((m) => m.id === "avg").make(d);
    return { visual: chip(p), text: `${first(p)}'s points in his last ${n} games: ${g.map(N).join(", ")}. What is his average (mean) points per game?`,
      answer: avg, explain: [`Average = add them all up, then divide by how many games.`, `${g.join(" + ")} = ${avg * n}`, `${avg * n} ÷ ${n} = ${avg}`] };
  } },
  { id: "twostep", min: 3, max: 7, make(d) {
    const p = randPlayer(); const have = ri(40, 120), left = ri(2, 5), per = ri(12, 28);
    return { visual: chip(p), text: `${first(p)} has scored ${N(have)} points this season. There are ${N(left)} games left. If he scores ${N(per)} points in each of them, how many points will he have at the end of the season?`,
      answer: have + left * per, explain: [`Step 1: points still to come = ${left} × ${per} = ${left * per}`, `Step 2: add what he already has. ${have} + ${left * per} = ${have + left * per}`] };
  } },
  { id: "pct", min: 6, max: 11, make(d) {
    const n = pick([4, 5, 10, 20, 25]); const m = ri(1, n - 1); const pct = m / n * 100;
    const p = randPlayer();
    return { visual: chip(p), text: `${first(p)} took ${N(n)} shots and made ${N(m)}. What percent of his shots did he make?`, suffix: "%",
      answer: pct, explain: [`Percent made = made ÷ taken × 100.`, `${m} ÷ ${n} = ${r2(m / n)}`, `${r2(m / n)} × 100 = ${pct}%`] };
  } },
  { id: "games", min: 6, max: 11, make(d) {
    const p = randPlayer(); const per = ri(15, 32); const goal = ri(8, 20) * 50; const games = Math.ceil(goal / per);
    return { visual: chip(p), text: `${first(p)} wants to reach ${N(goal)} points. He scores about ${N(per)} points a game. What is the fewest games it will take to reach (or pass) ${goal}?`,
      answer: games, explain: [`Divide: ${goal} ÷ ${per} = ${r2(goal / per)}`, Number.isInteger(goal / per) ? `It comes out even, so ${games} games.` : `He can't play part of a game, so round UP to ${games}.`, `Check: ${games} × ${per} = ${games * per}, which is at least ${goal} ✓`] };
  } },
  { id: "pctchange", min: 8, max: 13, make(d) {
    const a = ri(4, 20) * 5; const pc = pick([10, 20, 25, 40, 50, 60]); const up = Math.random() < 0.7; const b = up ? a * (1 + pc / 100) : a * (1 - pc / 100);
    if (!Number.isInteger(b)) return BOX_MAKERS.find((m) => m.id === "pctchange").make(d);
    const p = randPlayer();
    return { visual: chip(p), text: `Last season ${first(p)} had ${N(a)} assists. This season he had ${N(b)}. By what percent did his assists ${up ? "go up" : "go down"}?`, suffix: "%",
      answer: pc, explain: [`Percent change = change ÷ original × 100.`, `Change: ${Math.abs(b - a)}`, `${Math.abs(b - a)} ÷ ${a} = ${r2(Math.abs(b - a) / a)} → ${pc}%`] };
  } },
  { id: "needavg", min: 10, max: 16, make(d) {
    const p = randPlayer(); const g = ri(4, 12), a = ri(15, 28), target = a + ri(1, 3);
    const need = target * (g + 1) - a * g;
    return { visual: chip(p), text: `After ${N(g)} games, ${first(p)} averages ${N(a)} points. How many points must he score in the next game to raise his average to exactly ${N(target)}?`,
      answer: need, explain: [`Total so far: ${a} × ${g} = ${a * g}`, `Total needed after ${g + 1} games: ${target} × ${g + 1} = ${target * (g + 1)}`, `Next game: ${target * (g + 1)} − ${a * g} = ${need}`] };
  } },
  { id: "twothree", min: 11, max: 16, make(d) {
    const threes = ri(2, 9), twos = ri(2, 10), b = twos + threes, pts = 2 * twos + 3 * threes;
    const p = randPlayer();
    return { visual: chip(p), text: `${first(p)} made ${N(b)} baskets, all 2-pointers and 3-pointers, for ${N(pts)} points (no free throws). How many 3-pointers did he make?`,
      answer: threes, explain: [`Let t = 3-pointers, w = 2-pointers. Then t + w = ${b} and 3t + 2w = ${pts}.`, `If all ${b} were 2-pointers: ${2 * b} points.`, `Each 3-pointer adds 1 more point: ${pts} − ${2 * b} = ${threes}. So t = ${threes}.`] };
  } },
  { id: "prob", min: 12, max: 16, make(d) {
    const pc = pick([60, 70, 75, 80, 90]); const both = pc * pc / 100;
    const p = randPlayer();
    return { visual: chip(p), text: `${first(p)} makes ${N(pc + "%")} of his free throws. Each shot is independent. What is the probability he makes BOTH of his next 2 free throws? Answer as a percent.`, suffix: "%",
      answer: both, explain: [`"Both" with independent events means multiply the chances.`, `${pc / 100} × ${pc / 100} = ${r2(both / 100)}`, `${r2(both / 100)} = ${both}%`] };
  } },
];
registerGame({ id: "boxscore", name: "Box Score Detective", kind: "Learning", ico: "🔎", star: "💰 Top pay",
  desc: "Word problems built from your league's players. Pays the most.",
  how: "Read each problem (tap 🔊 to hear it), find the important numbers, and solve it. Word problems pay the most O-Bucks and tickets!",
  gen: fromMakers(BOX_MAKERS) });

// =================== ⏱️ SHOT CLOCK MATH ===================
const SHOT_MAKERS = [
  { id: "mul", min: 1, max: 2, make(d) { const a = ri(2, d === 1 ? 9 : 12), b = ri(2, d === 1 ? 9 : 12); return { text: `${a} × ${b} = ?`, answer: a * b, explain: [`${a} groups of ${b}.`, `${a} × ${b} = ${a * b}`] }; } },
  { id: "div", min: 1, max: 3, make(d) { const b = ri(2, d === 1 ? 9 : 12), a = ri(2, 12); return { text: `${a * b} ÷ ${b} = ?`, answer: a, explain: [`Think: ${b} × what = ${a * b}?`, `${b} × ${a} = ${a * b}, so the answer is ${a}.`] }; } },
  { id: "mul21", min: 3, max: 4, make() { const a = ri(12, 99), b = ri(3, 9); return { text: `${a} × ${b} = ?`, answer: a * b, explain: [`Break ${a} into ${Math.floor(a / 10) * 10} + ${a % 10}.`, `${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}`, `${a % 10} × ${b} = ${(a % 10) * b}`, `Add: ${a * b}`] }; } },
  { id: "add3", min: 2, max: 3, make() { const a = ri(150, 899), b = ri(150, 899), sub = Math.random() < 0.5; const [x, y] = sub ? [Math.max(a, b), Math.min(a, b)] : [a, b]; return { text: `${x} ${sub ? "−" : "+"} ${y} = ?`, answer: sub ? x - y : x + y, explain: [sub ? `Line up the place values and subtract, borrowing when needed.` : `Line up the place values and add, carrying when needed.`, `${x} ${sub ? "−" : "+"} ${y} = ${sub ? x - y : x + y}`] }; } },
  { id: "div31", min: 3, max: 5, make() { const b = ri(3, 9), a = ri(21, 150); return { text: `${a * b} ÷ ${b} = ?`, answer: a, explain: [`Long division: how many ${b}s fit in ${a * b}?`, `${b} × ${a} = ${a * b}`, `So ${a * b} ÷ ${b} = ${a}`] }; } },
  { id: "mul22", min: 4, max: 6, make() { const a = ri(12, 49), b = ri(11, 29); return { text: `${a} × ${b} = ?`, answer: a * b, explain: [`${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}`, `${a} × ${b % 10} = ${a * (b % 10)}`, `Add: ${a * b}`] }; } },
  { id: "fracsame", min: 3, max: 5, make() { const den = pick([4, 5, 6, 8, 10, 12]); const a = ri(1, den - 2), b = ri(1, den - a - 1); return { text: `${fracHTML(a, den)} + ${fracHTML(b, den)} = ?`, inputHint: "Type a fraction like 3/8", answer: (a + b) / den, answerText: `${a + b}/${den}`, explain: [`Same bottom number (denominator)? Just add the tops.`, `${a} + ${b} = ${a + b}, so ${a + b}/${den}`, (a + b) / den !== (a + b) / den ? "" : `Simplest form: ${frac(a + b, den)}`] }; } },
  { id: "fracof", min: 4, max: 6, make() { const den = pick([2, 3, 4, 5, 6, 8]); const num = ri(1, den - 1); const w = den * ri(2, 9); return { text: `What is ${fracHTML(num, den)} of ${w}?`, answer: w / den * num, explain: [`Divide by the bottom: ${w} ÷ ${den} = ${w / den}`, `Multiply by the top: ${w / den} × ${num} = ${w / den * num}`] }; } },
  { id: "dec", min: 5, max: 6, make() { const a = ri(11, 99) / 10, b = ri(11, 99) / 100, add = Math.random() < 0.5; const ans = r2(add ? a + b : a - b); return { text: `${a.toFixed(1)} ${add ? "+" : "−"} ${b.toFixed(2)} = ?`, answer: ans, explain: [`Line up the decimal points: ${a.toFixed(2)} ${add ? "+" : "−"} ${b.toFixed(2)}`, `= ${ans}`] }; } },
  { id: "pow10", min: 5, max: 6, make() { const a = ri(12, 999) / 100, p = pick([10, 100, 1000]); const m = Math.random() < 0.6; const ans = m ? r2(a * p) : a / p; return { text: `${a} ${m ? "×" : "÷"} ${p} = ?`, answer: ans, tol: 0.00001, explain: [`${m ? "×" : "÷"} ${p} moves the decimal point ${String(p).length - 1} place${p > 10 ? "s" : ""} to the ${m ? "right" : "left"}.`, `${a} → ${ans}`] }; } },
  { id: "int", min: 6, max: 8, make() { const a = ri(-20, 20), b = ri(-20, 20), op = pick(["+", "−"]); const ans = op === "+" ? a + b : a - b; const B = b < 0 ? `(${b})` : b; return { text: `${a} ${op} ${B} = ?`, answer: ans, explain: [op === "−" ? `Subtracting a number is the same as adding its opposite: ${a} + ${-b}` : `Adding a negative moves left on the number line.`, `= ${ans}`] }; } },
  { id: "ops", min: 6, max: 9, make() { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 6), e = ri(1, 9); const ans = a + b * c - e; return { text: `${a} + ${b} × ${c} − ${e} = ?`, answer: ans, explain: [`Order of operations: multiply before adding and subtracting.`, `${b} × ${c} = ${b * c}`, `${a} + ${b * c} − ${e} = ${ans}`] }; } },
  { id: "pctof", min: 7, max: 10, make() { const pc = pick([10, 20, 25, 30, 40, 50, 75, 15]); const n = ri(2, 20) * 20; const ans = pc * n / 100; return { text: `${pc}% of ${n} = ?`, answer: ans, explain: [`${pc}% = ${pc / 100}`, `${pc / 100} × ${n} = ${ans}`] }; } },
  { id: "eq1", min: 8, max: 10, make() { const x = ri(-9, 15), a = ri(2, 9), b = ri(-20, 20); const c = a * x + b; return { text: `Solve: ${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${c}. &nbsp;x = ?`, answer: x, explain: [`${b < 0 ? "Add" : "Subtract"} ${Math.abs(b)} on both sides: ${a}x = ${c - b}`, `Divide by ${a}: x = ${x}`] }; } },
  { id: "exp", min: 9, max: 12, make() { const b = pick([2, 3, 5, 10]), m = ri(2, 6), n = ri(2, 6); const mul = Math.random() < 0.5; return { text: mul ? `${b}<sup>${m}</sup> × ${b}<sup>${n}</sup> = ${b}<sup>?</sup>` : `(${b}<sup>${m}</sup>)<sup>${n}</sup> = ${b}<sup>?</sup>`, answer: mul ? m + n : m * n, explain: [mul ? `Same base, multiplying: ADD the exponents.` : `Power of a power: MULTIPLY the exponents.`, mul ? `${m} + ${n} = ${m + n}` : `${m} × ${n} = ${m * n}`] }; } },
  { id: "eq2", min: 11, max: 14, make() { const x = ri(-10, 12), a = ri(3, 9), c = ri(1, a - 1), b = ri(-15, 15), e = a * x + b - c * x; return { text: `Solve: ${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${c}x ${e < 0 ? "−" : "+"} ${Math.abs(e)}. &nbsp;x = ?`, answer: x, explain: [`Subtract ${c}x from both sides: ${a - c}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${e}`, `${b < 0 ? "Add" : "Subtract"} ${Math.abs(b)}: ${a - c}x = ${e - b}`, `Divide by ${a - c}: x = ${x}`] }; } },
  { id: "quad", min: 12, max: 16, make() { const r1 = ri(-6, 6), r2_ = ri(-6, 6); const b = -(r1 + r2_), c = r1 * r2_; const big = Math.max(r1, r2_); return { text: `Solve x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)} = 0. What is the LARGER solution?`, answer: big, explain: [`Find two numbers that multiply to ${c} and add to ${b}: ${-r1} and ${-r2_}.`, `(x ${-r1 < 0 ? "−" : "+"} ${Math.abs(r1)})(x ${-r2_ < 0 ? "−" : "+"} ${Math.abs(r2_)}) = 0`, `x = ${r1} or x = ${r2_}. Larger: ${big}`] }; } },
  { id: "slope", min: 11, max: 15, make() { const m = ri(-4, 4) || 2, x1 = ri(-5, 3), y1 = ri(-5, 5), dx = ri(1, 4); const x2 = x1 + dx, y2 = y1 + m * dx; return { text: `What is the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2})?`, answer: m, explain: [`Slope = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁)`, `(${y2} − ${y1}) ÷ (${x2} − ${x1}) = ${y2 - y1} ÷ ${dx} = ${m}`] }; } },
  { id: "log", min: 14, max: 16, make() { const b = pick([2, 3, 5, 10]), n = ri(2, b === 2 ? 8 : 4); return { text: `log<sub>${b}</sub>(${Math.pow(b, n)}) = ?`, answer: n, explain: [`log<sub>${b}</sub>(x) asks: "${b} to what power equals x?"`, `${b}<sup>${n}</sup> = ${Math.pow(b, n)}, so the answer is ${n}.`] }; } },
];
registerGame({ id: "shotclock", name: "Shot Clock Math", kind: "Learning", ico: "⏱️",
  desc: "Beat the 24-second shot clock on every problem.",
  how: "Solve each problem before the shot clock runs out. Type your answer and press Check (or Enter).",
  gen: (d, ctx) => { const q = fromMakers(SHOT_MAKERS)(d, ctx); q.timer = d >= 11 ? 40 : d >= 6 ? 30 : 24; q.minTime = 0.8; q.explain = q.explain.filter(Boolean); return q; } });

// =================== 🧾 CARD SHOP CASHIER ===================
const SHOP = [["pack of card sleeves", 3, 3.49], ["top loader", 1, 0.89], ["binder", 12, 12.75], ["Hardwood pack", 2, 1.99], ["Court Kings blaster box", 25, 24.99], ["card stand", 4, 4.25], ["team pennant", 8, 7.50], ["foam basketball", 6, 5.75], ["sticker sheet", 2, 1.25], ["storage box", 9, 8.99]];
const BILLS = [5, 10, 20, 50, 100];
function shopItems(n, cents) { return shuffle(SHOP).slice(0, n).map(([name, whole, c]) => ({ name, price: cents ? c : whole })); }
const CASH_MAKERS = [
  { id: "tot2", min: 1, max: 2, make() { const [a, b] = shopItems(2, false); return { text: `A customer buys a ${a.name} for ${N(money(a.price))} and a ${b.name} for ${N(money(b.price))}. What is the total?`, prefix: "$", answer: a.price + b.price, explain: [`Total means add.`, `${money(a.price)} + ${money(b.price)} = ${money(a.price + b.price)}`] }; } },
  { id: "change", min: 1, max: 4, make(d) {
    const cents = d >= 3; const items = shopItems(d >= 3 ? 2 : 1, cents); const tot = r2(items.reduce((s, i) => s + i.price, 0));
    const bill = BILLS.find((b) => b > tot); const ch = r2(bill - tot);
    return { text: `The total is ${N(money(tot))}. The customer pays with a ${N(money(bill))} bill. How much change do you give back?`, prefix: "$", answer: ch,
      explain: [`Change = what they paid − the total.`, `${money(bill)} − ${money(tot)} = ${money(ch)}`, `Check by counting up: ${money(tot)} + ${money(ch)} = ${money(bill)} ✓`] };
  } },
  { id: "tot3", min: 3, max: 5, make() { const items = shopItems(3, true); const tot = r2(items.reduce((s, i) => s + i.price, 0)); return { text: `Ring it up: ${items.map((i) => `${i.name} ${N(money(i.price))}`).join(", ")}. What is the total?`, prefix: "$", answer: tot, explain: [`Add the prices, lining up the decimal points.`, items.map((i) => money(i.price)).join(" + ") + ` = ${money(tot)}`] }; } },
  { id: "qty", min: 4, max: 6, make() { const [a] = shopItems(1, true); const q = ri(3, 8); const tot = r2(a.price * q); return { text: `A customer buys ${N(q)} of the ${a.name}, which costs ${N(money(a.price))} each. What is the total?`, prefix: "$", answer: tot, explain: [`Same price each time: multiply.`, `${money(a.price)} × ${q} = ${money(tot)}`] }; } },
  { id: "off", min: 6, max: 9, make() { const price = ri(4, 40) * 5; const pc = pick([10, 20, 25, 30, 50]); const ans = price * (1 - pc / 100); return { text: `A box of cards costs ${N(money(price))}. Today it's ${N(pc + "% off")}. What is the sale price?`, prefix: "$", answer: ans, explain: [`Discount: ${pc}% of ${money(price)} = ${money(price * pc / 100)}`, `Sale price: ${money(price)} − ${money(price * pc / 100)} = ${money(ans)}`, `Shortcut: pay ${100 - pc}% → ${(100 - pc) / 100} × ${price} = ${money(ans)}`] }; } },
  { id: "tax", min: 7, max: 10, make() { const sub = ri(10, 80) * 2.5; const t = pick([5, 6, 8, 10]); const ans = r2(sub * (1 + t / 100)); return { text: `The order comes to ${N(money(sub))} before tax. Sales tax is ${N(t + "%")}. What is the total with tax?`, prefix: "$", answer: ans, tol: 0.011, explain: [`Tax: ${t}% of ${money(sub)} = ${money(sub * t / 100)}`, `Total: ${money(sub)} + ${money(sub * t / 100)} = ${money(ans)}`] }; } },
  { id: "unit", min: 8, max: 11, make() { const n1 = pick([3, 4, 5]), n2 = pick([8, 10, 12]); const u1 = ri(150, 300) / 100, u2 = r2(u1 - ri(10, 40) / 100); const p1 = r2(n1 * u1), p2 = r2(n2 * u2); const diff = r2(u1 - u2); return { text: `A ${n1}-pack costs ${N(money(p1))}. A ${n2}-pack costs ${N(money(p2))}. How much cheaper per pack is the ${n2}-pack?`, prefix: "$", answer: diff, tol: 0.011, explain: [`Price per pack = price ÷ packs.`, `${money(p1)} ÷ ${n1} = ${money(u1)}`, `${money(p2)} ÷ ${n2} = ${money(u2)}`, `${money(u1)} − ${money(u2)} = ${money(diff)}`] }; } },
  { id: "offtax", min: 10, max: 13, make() { const price = ri(4, 20) * 10; const pc = pick([10, 20, 25]); const t = pick([5, 8, 10]); const ans = r2(price * (1 - pc / 100) * (1 + t / 100)); return { text: `A ${N(money(price))} card is ${N(pc + "% off")}, then ${N(t + "%")} tax is added to the sale price. What do you pay?`, prefix: "$", answer: ans, tol: 0.011, explain: [`Sale price: ${money(price)} × ${(100 - pc) / 100} = ${money(price * (1 - pc / 100))}`, `With tax: × ${1 + t / 100} = ${money(ans)}`] }; } },
  { id: "reverse", min: 11, max: 15, make() { const orig = ri(3, 30) * 10; const pc = pick([20, 25, 40, 50]); const sale = orig * (1 - pc / 100); return { text: `After a ${N(pc + "%")} discount, a card costs ${N(money(sale))}. What was the original price?`, prefix: "$", answer: orig, explain: [`The sale price is ${100 - pc}% of the original.`, `${(100 - pc) / 100} × original = ${money(sale)}`, `Original = ${money(sale)} ÷ ${(100 - pc) / 100} = ${money(orig)}`] }; } },
  { id: "interest", min: 12, max: 16, make() { const P_ = ri(2, 20) * 100; const r = pick([2, 3, 4, 5]); const t = 2; const ans = r2(P_ * Math.pow(1 + r / 100, t)); return { text: `You save ${N(money(P_))} of card-shop profits in an account that earns ${N(r + "%")} interest, compounded once a year. How much is there after ${N(t)} years?`, prefix: "$", answer: ans, tol: 0.011, explain: [`Compound interest: A = P(1 + r)ᵗ`, `${P_} × (1.${String(r).padStart(2, "0")})² = ${money(ans)}`] }; } },
  { id: "breakeven", min: 13, max: 16, make() { const cost = ri(2, 6), sell = cost + ri(2, 6), fixed = (sell - cost) * ri(20, 80); const n = fixed / (sell - cost); return { text: `Your card table at the show costs ${N(money(fixed))}. Each pack costs you ${N(money(cost))} and you sell it for ${N(money(sell))}. How many packs must you sell to break even?`, answer: n, explain: [`Profit per pack: ${money(sell)} − ${money(cost)} = ${money(sell - cost)}`, `Packs needed: ${money(fixed)} ÷ ${money(sell - cost)} = ${n}`] }; } },
];
registerGame({ id: "cashier", name: "Card Shop Cashier", kind: "Learning", ico: "🧾",
  desc: "Run the card shop: totals, change, sales and tax.",
  how: "Customers are lining up! Ring up totals, make change, and figure out sale prices. Type money like 12.50.",
  gen: (d, ctx) => { const q = fromMakers(CASH_MAKERS)(d, ctx); if (q.prefix === "$") q.answerText = money(q.answer); return q; } });

// =================== 🚀 ROCKET FUEL (comparing numbers) ===================
function fracVal(n, d) { return { html: fracHTML(n, d), val: n / d, say: `${n} over ${d}`, bar: true }; }
function decVal(v) { return { html: String(v), val: v, say: String(v) }; }
function distinctVals(list) { const seen = new Set(); return list.filter((c) => { const k = c.val.toFixed(6); if (seen.has(k)) return false; seen.add(k); return true; }); }
function rocketQ(cands, d, mode) {
  cands = distinctVals(cands);
  if (cands.length < 4) return null;
  const four = shuffle(cands).slice(0, 4);
  const want = mode || (Math.random() < 0.6 ? "most" : "least");
  const target = four.reduce((best, c, i) => (want === "most" ? c.val > four[best].val : c.val < four[best].val) ? i : best, 0);
  const sorted = four.slice().sort((a, b) => b.val - a.val);
  const bars = four.every((c) => c.val >= 0 && c.val <= 1) ? `<div class="fuel-bars">${four.map((c) => `<div class="fb"><span>${c.html}</span><div class="fb-tank"><div style="width:${c.val * 100}%"></div></div></div>`).join("")}</div>` : "";
  return { type: "choice", choices: four.map((c) => `<span class="big-num">${c.html}</span>`), answer: target,
    text: want === "most" ? `Which fuel fills the rocket the <b>MOST</b>? (biggest number)` : `Which fuel is the <b>LEAST</b>? (smallest number)`,
    visual: `<div class="rocket">🚀<div class="tank"><div class="fuel" style="height:${ri(20, 70)}%"></div></div></div>`,
    explain: [`Turn each one into a decimal so they're easy to compare:`, four.map((c) => `${c.html} = ${r2(c.val)}`).join(" &nbsp;·&nbsp; "), `From biggest to smallest: ${sorted.map((c) => c.html).join(" > ")}`],
    whyVisual: bars, minTime: 1.5 };
}
const ROCKET_MAKERS = [
  { id: "same", min: 1, max: 2, make(d) { const den = pick([4, 5, 6, 8, 10, 12]); return rocketQ(shuffle([...Array(den - 1).keys()].map((i) => fracVal(i + 1, den))).slice(0, 4), d); } },
  { id: "unit", min: 1, max: 3, make(d) { return rocketQ(shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 4).map((x) => fracVal(1, x)), d); } },
  { id: "half", min: 2, max: 4, make(d) {
    const den = pick([4, 6, 8, 10, 12]); const right = fracVal(den / 2, den);
    const wrong = shuffle([...Array(den - 1).keys()].map((i) => i + 1).filter((n) => n !== den / 2)).slice(0, 3).map((n) => fracVal(n, den));
    const four = shuffle([right, ...wrong]);
    return { type: "choice", choices: four.map((c) => `<span class="big-num">${c.html}</span>`), answer: four.indexOf(right), text: `The tank needs exactly <b>HALF</b>. Which fraction equals ${fracHTML(1, 2)}?`,
      visual: `<div class="rocket">🚀<div class="tank"><div class="fuel" style="height:50%"></div></div></div>`,
      explain: [`Half means the top is half of the bottom.`, `Half of ${den} is ${den / 2}, so ${den / 2}/${den} = 1/2.`], minTime: 1.5 };
  } },
  { id: "unlike", min: 3, max: 6, make(d) { const dens = [2, 3, 4, 5, 6, 8, 10, 12]; return rocketQ(Array.from({ length: 8 }, () => { const den = pick(dens); return fracVal(ri(1, den - 1), den); }), d); } },
  { id: "mixdec", min: 4, max: 7, make(d) { return rocketQ([fracVal(1, 4), fracVal(2, 5), fracVal(3, 4), fracVal(1, 3), fracVal(3, 5), decVal(ri(1, 9) / 10), decVal(ri(11, 99) / 100), decVal(ri(1, 9) / 10)], d); } },
  { id: "pct", min: 6, max: 9, make(d) { return rocketQ([{ html: ri(5, 95) + "%", get val() { return parseFloat(this.html) / 100; } }, { html: ri(5, 95) + "%", get val() { return parseFloat(this.html) / 100; } }, fracVal(ri(1, 4), 5), fracVal(ri(1, 7), 8), decVal(ri(5, 95) / 100), decVal(ri(1, 9) / 10)].map((c) => ({ html: c.html, val: c.val })), d); } },
  { id: "neg", min: 6, max: 9, make(d) { return rocketQ(Array.from({ length: 6 }, () => Math.random() < 0.5 ? decVal(ri(-20, 20)) : decVal(ri(-99, 99) / 10)), d); } },
  { id: "mixed", min: 7, max: 10, make(d) { return rocketQ(Array.from({ length: 6 }, () => { const den = pick([2, 3, 4, 5, 8]); const n = ri(den + 1, den * 3); return { html: fracHTML(n, den), val: n / den }; }).concat([decVal(ri(11, 30) / 10)]), d); } },
  { id: "powers", min: 11, max: 16, make(d) { return rocketQ([[2, 5], [5, 2], [3, 3], [4, 2], [2, 4], [6, 2], [3, 4], [2, 6], [10, 2], [7, 2]].map(([b, e]) => ({ html: `${b}<sup>${e}</sup>`, val: Math.pow(b, e) })).concat([{ html: "√144", val: 12 }, { html: "√81", val: 9 }]), d); } },
  { id: "sci", min: 12, max: 16, make(d) { return rocketQ(Array.from({ length: 6 }, () => { const m = ri(11, 99) / 10, e = ri(-3, 4); return { html: `${m} × 10<sup>${e}</sup>`, val: m * Math.pow(10, e) }; }), d); } },
];
registerGame({ id: "rocket", name: "Rocket Fuel", kind: "Learning", ico: "🚀",
  desc: "Compare fractions, decimals and more to fuel the rocket.",
  how: "Pick the right fuel! Compare fractions, decimals and other numbers. Tip: turn them into decimals to compare.",
  gen: (d, ctx) => { let q = null; for (let i = 0; i < 10 && !q; i++) q = fromMakers(ROCKET_MAKERS)(d, ctx); return q; } });
