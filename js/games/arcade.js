// ===== Arcade games (cost 🎟️ tickets, pay O-Bucks) =====

function arcadeStart(id) { if (!spendTicket(GAME_PAY[id].cost)) { toast("You need a 🎟️ ticket"); return false; } gameState(id).plays++; persist(); return true; }
function arcadeEnd(id, title, earned, lines, again) {
  GS.done = true;
  const st = gameState(id);
  st.best = Math.max(st.best || 0, GS.score || 0);
  persist();
  const p = gp();
  gsBody(`<div class="gs-intro"><div class="gs-big-ico">${title.ico}</div><h2>${title.text}</h2>
    ${lines.map((l) => `<p>${l}</p>`).join("")}
    <div class="gs-chips big"><span>${coin} +${fmt(earned)}</span></div>
    <p class="muted">Best: ${st.best} · You have 🎟️ ${p.tickets}</p>
    <div class="btn-row center"><button class="btn big" id="ar-again" ${p.tickets < GAME_PAY[id].cost ? "disabled" : ""}>${p.tickets < GAME_PAY[id].cost ? "Out of tickets" : `Play again (🎟️ ${GAME_PAY[id].cost})`}</button><button class="btn btn-ghost" id="ar-done">Done</button></div></div>`);
  $("ar-again").onclick = again;
  $("ar-done").onclick = closeGameScreen;
}

// ---------- shooting meter (Free Throw + 3-Point) ----------
function meterLoop(onFrame) {
  let raf, last = performance.now();
  const loop = (now) => { const dt = Math.min(50, now - last); last = now; onFrame(dt); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
function courtHTML(extra = "") {
  return `<div class="court">
    <div class="hoop"><div class="board"></div><div class="rim"></div><div class="netx"></div></div>
    <div class="ball-shot" id="ball">🏀</div>
    <div class="shot-msg" id="shot-msg"></div>
    ${extra}
  </div>
  <div class="meter"><div class="zone" id="zone"></div><div class="perfect" id="perfect"></div><div class="needle" id="needle"></div></div>
  <button class="btn big shoot-btn" id="shoot">SHOOT 🏀</button>
  <div class="muted center">Tap SHOOT (or press space) when the white line is in the green.</div>`;
}
function shotAnim(made, swish) {
  const b = $("ball"); if (!b) return;
  b.className = "ball-shot"; void b.offsetWidth; b.classList.add(made ? "make" : "miss");
  const m = $("shot-msg"); m.textContent = made ? (swish ? "SWISH! 💦" : "GOOD! ✅") : pick(["Clank! 🧱", "Off the rim!", "Airball 😬"]);
  m.className = "shot-msg show " + (made ? "good" : "bad");
  made ? cha() : beep(150, 0.2, "sawtooth", 0.04);
}
function makeMeter(cfg) {
  // cfg: { speed() (% per ms), zone() (% width) }
  const M = { pos: 0, dir: 1, zoneAt: 50, lock: false };
  M.newZone = () => {
    const w = cfg.zone();
    M.zoneW = w; M.zoneAt = ri(Math.ceil(w / 2) + 5, Math.floor(95 - w / 2));
    $("zone").style.left = (M.zoneAt - w / 2) + "%"; $("zone").style.width = w + "%";
    $("perfect").style.left = (M.zoneAt - w / 6) + "%"; $("perfect").style.width = (w / 3) + "%";
  };
  M.stop = meterLoop((dt) => {
    if (M.lock) return;
    M.pos += M.dir * cfg.speed() * dt;
    if (M.pos >= 100) { M.pos = 100; M.dir = -1; } if (M.pos <= 0) { M.pos = 0; M.dir = 1; }
    const n = $("needle"); if (n) n.style.left = M.pos + "%";
  });
  M.judge = () => { const off = Math.abs(M.pos - M.zoneAt); return { made: off <= M.zoneW / 2, swish: off <= M.zoneW / 6 }; };
  return M;
}
function bindShoot(fn) {
  $("shoot").onclick = fn;
  const key = (e) => { if (e.code === "Space") { e.preventDefault(); fn(); } };
  document.addEventListener("keydown", key);
  return () => document.removeEventListener("keydown", key);
}

// =================== 🎯 FREE THROW FRENZY ===================
function playFreeThrow() {
  if (!arcadeStart("freethrow")) return;
  const pay = GAME_PAY.freethrow, SHOTS = 10;
  GS = { score: 0, streak: 0, shot: 0, earned: 0 };
  openGameScreen("🎯 Free Throw Frenzy", () => GS.done || confirm("Quit? Your ticket is already used."));
  gsBody(courtHTML());
  const status = () => gsStatus(`<span>Shot ${Math.min(GS.shot + 1, SHOTS)}/${SHOTS}</span><span>🔥 ${GS.streak}</span><span>${coin} ${fmt(GS.earned)}</span>`);
  const M = makeMeter({ speed: () => 0.07 + GS.streak * 0.012, zone: () => Math.max(7, 22 - GS.streak * 2) });
  M.newZone(); status();
  const unbind = bindShoot(() => {
    if (M.lock || GS.done) return;
    M.lock = true;
    const { made, swish } = M.judge();
    shotAnim(made, swish);
    if (made) {
      GS.score++; GS.streak++;
      const amt = pay.perMake + (GS.streak >= 3 ? pay.streakBonus : 0) + (swish ? pay.swish : 0);
      GS.earned = r2(GS.earned + payBucks(amt, "freethrow"));
    } else GS.streak = 0;
    GS.shot++; status();
    setTimeout(() => {
      if (GS.shot >= SHOTS) return end();
      M.newZone(); M.lock = false;
    }, 900);
  });
  GS.cleanup = () => { M.stop(); unbind(); };
  function end() { GS.cleanup(); GS.cleanup = null;
    if (GS.score === SHOTS) { GS.earned = r2(GS.earned + payBucks(pay.perfect, "freethrow")); confetti(120, "#ffc531"); }
    arcadeEnd("freethrow", { ico: "🎯", text: `${GS.score} of ${SHOTS} free throws!` }, GS.earned, [GS.score === SHOTS ? `PERFECT! +${pay.perfect} bonus 🧊` : GS.score >= 9 ? "Ice cold! 🧊" : GS.score >= 6 ? "Nice shooting!" : "Keep practicing your timing!"], playFreeThrow); }
}
registerGame({ id: "freethrow", name: "Free Throw Frenzy", kind: "Arcade", ico: "🎯", desc: "Stop the meter in the green. Streaks shrink the zone and pay more.", play: playFreeThrow });

// =================== 🏀 3-POINT CONTEST ===================
function playThreePoint() {
  if (!arcadeStart("threept")) return;
  const pay = GAME_PAY.threept, RACKS = 5, PER = 5, TIME = 60;
  const SPOTS = ["Left corner", "Left wing", "Top of the key", "Right wing", "Right corner"];
  GS = { score: 0, rack: 0, ball: 0, earned: 0, t0: performance.now() };
  openGameScreen("🏀 3-Point Contest", () => GS.done || confirm("Quit? Your ticket is already used."));
  gsBody(`<div class="tp-info" id="tp-info"></div>` + courtHTML(`<div class="rack" id="rack"></div>`) + `<div class="tp-clock"><div id="tp-bar"></div></div>`);
  const drawRack = () => {
    $("tp-info").innerHTML = `<b>${SPOTS[GS.rack]}</b> · Rack ${GS.rack + 1}/${RACKS}`;
    $("rack").innerHTML = Array.from({ length: PER }, (_, i) => `<span class="${i < GS.ball ? "used" : ""} ${i === PER - 1 ? "money" : ""}">${i === PER - 1 ? "💰" : "🏀"}</span>`).join("");
  };
  const status = () => gsStatus(`<span>⏱️ ${Math.max(0, Math.ceil(TIME - (performance.now() - GS.t0) / 1000))}</span><span>${GS.score} pts</span><span>${coin} ${fmt(GS.earned)}</span>`);
  const M = makeMeter({ speed: () => 0.11 + GS.rack * 0.012, zone: () => (GS.ball === PER - 1 ? 12 : 16) - GS.rack });
  M.newZone(); drawRack(); status();
  const clock = setInterval(() => {
    const left = TIME - (performance.now() - GS.t0) / 1000;
    if ($("tp-bar")) $("tp-bar").style.width = Math.max(0, left / TIME * 100) + "%";
    status();
    if (left <= 0) end();
  }, 200);
  const unbind = bindShoot(() => {
    if (M.lock || GS.done) return;
    M.lock = true;
    const { made, swish } = M.judge();
    shotAnim(made, swish);
    const money = GS.ball === PER - 1;
    if (made) { const pts = money ? 2 : 1; GS.score += pts; GS.earned = r2(GS.earned + payBucks(pts * pay.perPoint, "threept")); }
    GS.ball++;
    if (GS.ball >= PER) { GS.ball = 0; GS.rack++; }
    status();
    setTimeout(() => {
      if (GS.done) return;
      if (GS.rack >= RACKS) return end();
      M.newZone(); drawRack(); M.lock = false;
    }, 450);
  });
  GS.cleanup = () => { M.stop(); unbind(); clearInterval(clock); };
  function end() { if (GS.done) return; GS.cleanup(); GS.cleanup = null; arcadeEnd("threept", { ico: "🏀", text: `${GS.score} points!` }, GS.earned, [`Max is 30. ${GS.rack >= RACKS ? "You finished every rack!" : `You got through ${GS.rack} rack${GS.rack === 1 ? "" : "s"}.`}`], playThreePoint); }
}
registerGame({ id: "threept", name: "3-Point Contest", kind: "Arcade", ico: "🏀", desc: "5 racks, 60 seconds. Money balls count double.", play: playThreePoint });

// =================== 🃏 HIGH-LOW (standard deck of cards) ===================
const SUITS = [["♠", "black"], ["♥", "red"], ["♦", "red"], ["♣", "black"]];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]; // Ace is low (1), King is high (13)
function playingCard(c, hidden = false, cls = "") {
  if (hidden) return `<div class="pc back ${cls}"><span>🏀</span></div>`;
  const [s, col] = SUITS[c.s];
  return `<div class="pc ${col} ${cls}"><div class="pc-c">${RANKS[c.r]}<br>${s}</div><div class="pc-mid">${s}</div><div class="pc-c br">${RANKS[c.r]}<br>${s}</div></div>`;
}
function playHighLow() {
  if (!arcadeStart("higherlower")) return;
  const pay = GAME_PAY.higherlower;
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ r: i % 13, s: Math.floor(i / 13) })));
  GS = { score: 0, earned: 0, cur: deck.pop(), deck };
  openGameScreen("🃏 High-Low", () => GS.done || confirm("Quit? You keep what you've won."));
  const draw = (next, msg) => {
    const nextPay = r2((GS.score + 1) * pay.perStreak);
    gsStatus(`<span>Streak ${GS.score}</span><span>🂠 ${GS.deck.length}</span><span>${coin} ${fmt(GS.earned)}</span>`);
    gsBody(`<div class="hl">
      <div class="hl-card">${playingCard(GS.cur)}<div class="muted">Current card</div></div>
      <div class="hl-vs">→</div>
      <div class="hl-card">${next ? playingCard(next) : playingCard(null, true)}<div class="muted">Next card</div></div>
    </div>
    <div class="hl-msg">${msg || `Will the next card be HIGHER or LOWER? Next right guess pays ${coin} <b>${fmt(nextPay)}</b>`}</div>
    <div class="muted center">Ace is low, King is high. Same number = a tie (no win, no loss).</div>
    <div class="btn-row center" id="hl-btns"><button class="btn big" id="hl-hi">⬆️ Higher</button><button class="btn big btn-ghost" id="hl-lo">⬇️ Lower</button></div>`);
    if (!next) { $("hl-hi").onclick = () => guess(true); $("hl-lo").onclick = () => guess(false); }
    else $("hl-btns").classList.add("hidden");
  };
  const guess = (hi) => {
    const next = GS.deck.pop();
    let msg;
    if (next.r === GS.cur.r) { msg = "🤝 Same number, it's a tie! Your streak is safe."; beep(500, 0.1, "triangle", 0.05); }
    else if ((next.r > GS.cur.r) === hi) {
      GS.score++;
      const got = payBucks(GS.score * pay.perStreak, "higherlower");
      GS.earned = r2(GS.earned + got); cha();
      msg = `✅ Right! <b>+${coin} ${fmt(got)}</b>${GS.score % 5 === 0 ? " 🔥 On fire!" : ""}`;
    } else {
      beep(150, 0.3, "sawtooth", 0.05);
      draw(next, `❌ Wrong! It was ${RANKS[next.r]}.`);
      return setTimeout(() => arcadeEnd("higherlower", { ico: "🃏", text: `Streak of ${GS.score}!` }, GS.earned, ["Tip: if the card is in the middle (like a 7), it's a coin flip. Near the ends, the odds are on your side!"], playHighLow), 1500);
    }
    draw(next, msg);
    setTimeout(() => {
      GS.cur = next;
      if (!GS.deck.length) return arcadeEnd("higherlower", { ico: "🏆", text: "You made it through the whole deck!" }, GS.earned, [`Streak of ${GS.score}!`], playHighLow);
      draw(null);
    }, 1200);
  };
  draw(null);
}
registerGame({ id: "higherlower", name: "High-Low", kind: "Arcade", ico: "🃏", desc: "Higher or lower than the last card? Every right guess in a row pays more.", play: playHighLow });

// =================== 🔢 NUMBER HUNT (1 to 10,000) ===================
function playNumberHunt() {
  if (!arcadeStart("numberhunt")) return;
  const pay = GAME_PAY.numberhunt;
  GS = { secret: ri(1, 10000), lo: 1, hi: 10000, guesses: 0, t0: Date.now(), log: [] };
  openGameScreen("🔢 Number Hunt", () => GS.done || confirm("Quit? Your ticket is already used."));
  const draw = (msg) => {
    gsStatus(`<span>Guesses ${GS.guesses}</span><span>⏱️ ${Math.round((Date.now() - GS.t0) / 1000)}s</span>`);
    gsBody(`<div class="nh">
      <div class="nh-range">It's between <b>${GS.lo.toLocaleString()}</b> and <b>${GS.hi.toLocaleString()}</b></div>
      <div class="nh-bar"><div style="left:${(GS.lo - 1) / 100}%;width:${Math.max(0.6, (GS.hi - GS.lo + 1) / 100)}%"></div></div>
      ${msg ? `<div class="hl-msg">${msg}</div>` : `<div class="muted center">I'm thinking of a number from 1 to 10,000. Fewer guesses and faster = more O-Bucks!</div>`}
      <form class="q-form center" id="nh-form"><input class="q-in" id="nh-in" inputmode="numeric" placeholder="guess" autocomplete="off" /><button class="btn" type="submit">Guess</button></form>
      <div class="nh-log">${GS.log.slice(-8).reverse().map((l) => `<span>${l}</span>`).join("")}</div>
    </div>`);
    $("nh-in").focus();
    $("nh-form").onsubmit = (e) => {
      e.preventDefault();
      const g = Math.round(parseNum($("nh-in").value));
      if (!(g >= 1 && g <= 10000)) return;
      GS.guesses++;
      if (g === GS.secret) return win();
      if (g < GS.secret) { GS.lo = Math.max(GS.lo, g + 1); GS.log.push(`${g.toLocaleString()} ⬆️`); draw(`⬆️ <b>${g.toLocaleString()}</b> is too LOW. Go higher!`); }
      else { GS.hi = Math.min(GS.hi, g - 1); GS.log.push(`${g.toLocaleString()} ⬇️`); draw(`⬇️ <b>${g.toLocaleString()}</b> is too HIGH. Go lower!`); }
      tick();
    };
  };
  const win = () => {
    const secs = Math.round((Date.now() - GS.t0) / 1000);
    const pts = Math.max(0, pay.par - GS.guesses) * pay.perGuess + (secs < pay.fastSecs ? pay.fastBonus : 0);
    GS.score = pts;
    const got = payBucks(pts, "numberhunt");
    confetti(60, "#ffc531"); cha();
    arcadeEnd("numberhunt", { ico: "🎯", text: `Found it! ${GS.secret.toLocaleString()}` }, got, [`${GS.guesses} guesses in ${secs} seconds.`, `Pro tip: always guess the MIDDLE of what's left. That cuts it in half every time, so you can always find it in 14 guesses or fewer!`], playNumberHunt);
  };
  draw();
}
registerGame({ id: "numberhunt", name: "Number Hunt", kind: "Arcade", ico: "🔢", desc: "Find my secret number from 1 to 10,000. Higher or lower?", play: playNumberHunt });

// =================== 🟢 MEMORY LIGHTS (repeat the pattern) ===================
const PADS = [["#22c55e", 392], ["#ef4444", 330], ["#eab308", 262], ["#3b82f6", 196]];
function playMemory() {
  if (!arcadeStart("memory")) return;
  const pay = GAME_PAY.memory;
  GS = { seq: [], step: 0, earned: 0, score: 0, busy: true };
  openGameScreen("🟢 Memory Lights", () => GS.done || confirm("Quit? You keep what you've won."));
  gsBody(`<div class="mem">
    <div class="hl-msg" id="mem-msg">Watch the lights...</div>
    <div class="mem-pads">${PADS.map(([col], i) => `<button class="mem-pad" data-p="${i}" style="--pc:${col}"></button>`).join("")}</div>
    <div class="muted center">Watch the pattern, then tap the same colors in the same order. It gets one longer each round.</div>
  </div>`);
  const status = () => gsStatus(`<span>Length ${GS.seq.length}</span><span>${coin} ${fmt(GS.earned)}</span>`);
  const flash = (i, ms) => { const el = $("gs-body").querySelector(`[data-p="${i}"]`); if (!el) return; el.classList.add("lit"); beep(PADS[i][1], ms / 1000, "triangle", 0.08); setTimeout(() => el && el.classList.remove("lit"), ms); };
  const nextRound = () => {
    GS.seq.push(ri(0, 3)); GS.step = 0; GS.busy = true; status();
    $("mem-msg").textContent = "Watch...";
    const speed = Math.max(260, 600 - GS.seq.length * 25);
    GS.seq.forEach((p, k) => setTimeout(() => flash(p, speed * 0.75), 700 + k * speed));
    setTimeout(() => { GS.busy = false; if ($("mem-msg")) $("mem-msg").textContent = "Your turn!"; }, 700 + GS.seq.length * speed);
  };
  $("gs-body").querySelectorAll(".mem-pad").forEach((b) => b.onclick = () => {
    if (GS.busy || GS.done) return;
    const p = +b.dataset.p;
    flash(p, 200);
    if (p !== GS.seq[GS.step]) {
      GS.busy = true; GS.score = GS.seq.length - 1;
      beep(110, 0.5, "sawtooth", 0.06);
      $("mem-msg").textContent = "❌ Oops!";
      return setTimeout(() => arcadeEnd("memory", { ico: "🟢", text: `You remembered ${GS.seq.length - 1} in a row!` }, GS.earned, [GS.seq.length - 1 >= 10 ? "Incredible memory! 🧠" : "Tip: say the colors out loud as they flash."], playMemory), 900);
    }
    GS.step++;
    if (GS.step === GS.seq.length) {
      GS.busy = true;
      const got = payBucks(GS.seq.length * pay.perLevel, "memory");
      GS.earned = r2(GS.earned + got);
      $("mem-msg").innerHTML = `✅ +${coin} ${fmt(got)}`;
      setTimeout(nextRound, 900);
    }
  });
  setTimeout(nextRound, 400);
}
registerGame({ id: "memory", name: "Memory Lights", kind: "Arcade", ico: "🟢", desc: "Watch the colors light up, then repeat the pattern.", play: playMemory });

// =================== 🎡 SPIN THE WHEEL ===================
function playWheel() {
  const pay = GAME_PAY.wheel;
  if (gp().tickets < pay.cost) { toast(`Spin the Wheel costs 🎟️ ${pay.cost}`); return; }
  GS = { picks: [], spun: false };
  openGameScreen("🎡 Spin the Wheel", () => GS.spun === false || GS.done || confirm("Quit?"));
  const seg = 36;
  const wheel = `<div class="wheel-wrap"><div class="wheel-ptr">▼</div><div class="wheel" id="wheel">${Array.from({ length: 10 }, (_, i) => `<span style="transform:rotate(${i * seg}deg)"><b>${i + 1}</b></span>`).join("")}</div></div>`;
  const draw = () => {
    gsBody(`<div class="wh">
      ${wheel}
      <div class="hl-msg">Pick <b>1 number</b> to win ${coin} <b>${pay.one}</b>, or <b>2 numbers</b> to win ${coin} <b>${pay.two}</b>.</div>
      <div class="wh-nums">${Array.from({ length: 10 }, (_, i) => `<button class="wh-n ${GS.picks.includes(i + 1) ? "on" : ""}" data-n="${i + 1}">${i + 1}</button>`).join("")}</div>
      <div class="btn-row center"><button class="btn big" id="wh-spin" ${GS.picks.length ? "" : "disabled"}>Spin! (🎟️ ${pay.cost})</button></div>
      <div class="muted center">Costs ${pay.cost} ticket${pay.cost === 1 ? "" : "s"}. It's pure luck: 1 number = 1 in 10 chance, 2 numbers = 2 in 10.</div>
    </div>`);
    $("gs-body").querySelectorAll(".wh-n").forEach((b) => b.onclick = () => {
      const n = +b.dataset.n;
      GS.picks = GS.picks.includes(n) ? GS.picks.filter((x) => x !== n) : [...GS.picks, n].slice(-2);
      draw();
    });
    $("wh-spin").onclick = spin;
  };
  const spin = () => {
    if (!arcadeStart("wheel")) return;
    GS.spun = true;
    $("wh-spin").disabled = true;
    $("gs-body").querySelectorAll(".wh-n").forEach((b) => b.disabled = true);
    const result = ri(1, 10);
    const turns = 5 * 360 + (360 - (result - 1) * seg);
    const w = $("wheel");
    w.style.transition = "transform 4s cubic-bezier(.15,.8,.2,1)";
    w.style.transform = `rotate(${turns}deg)`;
    let t = 0; const ticker = setInterval(() => { tick(); if (++t > 30) clearInterval(ticker); }, 120);
    setTimeout(() => {
      const won = GS.picks.includes(result);
      const prize = won ? (GS.picks.length === 1 ? pay.one : pay.two) : 0;
      const got = payBucks(prize, "wheel");
      if (won) { confetti(200, "#ffc531"); fanfare(6); } else beep(150, 0.4, "sawtooth", 0.05);
      GS.score = got;
      arcadeEnd("wheel", { ico: won ? "🎉" : "🎡", text: won ? `It landed on ${result}. YOU WIN!` : `It landed on ${result}.` }, got, [won ? "Lucky spin!" : `You picked ${GS.picks.join(" and ")}. Better luck next time!`], playWheel);
    }, 4300);
  };
  draw();
}
registerGame({ id: "wheel", name: "Spin the Wheel", kind: "Arcade", ico: "🎡", desc: "Pick 1 or 2 numbers from 1 to 10. Win up to 1,000 O-Bucks!", play: playWheel });
