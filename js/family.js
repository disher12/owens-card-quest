// ===== Owen's Card Quest: family profiles + parent controls =====
// Built-in players. The parent profile is password-locked and has the controls
// to give O-Bucks, tickets and Golden Packs, and to make reward codes for other devices.

const FAMILY = [
  { name: "Owen", band: "g45" },
  { name: "Chloe", band: "hs" },
  { name: "Nathan", band: "g45" },
  { name: "Allison", band: "g45" },
  { name: "Chad", band: "hs", parent: true },
];

// The password is not stored in the code, only a fingerprint of it.
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
const PARENT_HASH = 4007244541121872;
let parentUnlocked = false; // stays unlocked until the page is closed or reloaded

function askParent(why = "Parent password:") {
  if (parentUnlocked) return true;
  const pw = prompt(why);
  if (pw === null) return false;
  if (cyrb53(pw.trim().toLowerCase()) === PARENT_HASH) { parentUnlocked = true; return true; }
  alert("Wrong password.");
  return false;
}
function isParentProfile(p) { return !!(p && p.parent); }

// Make sure every family member has a profile (keeps existing ones and their cards).
function ensureFamily(s) {
  const byName = (n) => Object.values(s.profiles).find((p) => p.name.toLowerCase() === n.toLowerCase());
  FAMILY.forEach((f) => {
    let p = byName(f.name);
    if (!p) { p = newProfile(f.name); p.band = f.band; s.profiles[p.id] = p; }
    if (f.parent) p.parent = true;
  });
  // the app never starts on the locked parent profile
  if (!s.profiles[s.activeId] || s.profiles[s.activeId].parent) s.activeId = byName("Owen").id;
  return s;
}

// Gifts waiting for a player (shown when they start playing)
function sendGift(p, msg) { (p.gifts = p.gifts || []).push(msg); }
function deliverGifts() {
  const p = P();
  if (!p.gifts || !p.gifts.length) return;
  p.gifts.forEach((m) => toast(m));
  p.gifts = [];
  persist();
}

// ---------- giving rewards ----------
function giveReward(p, type, amount, notify = true) {
  amount = Math.round(amount * 100) / 100;
  if (type === "B") { p.bucks = Math.max(0, Math.round((p.bucks + amount) * 100) / 100); p.stats.parentBucks = Math.round(((p.stats.parentBucks || 0) + amount) * 100) / 100; }
  if (type === "T") { p.tickets = Math.max(0, (p.tickets || 0) + Math.round(amount)); }
  if (type === "G") { p.goldenPacks = Math.max(0, (p.goldenPacks || 0) + Math.round(amount)); }
  const what = type === "B" ? `${fmt(Math.abs(amount))} O-Bucks` : type === "T" ? `${Math.abs(Math.round(amount))} 🎟️ ticket${Math.abs(amount) === 1 ? "" : "s"}` : `${Math.abs(Math.round(amount))} Golden Pack${Math.abs(amount) === 1 ? "" : "s"}`;
  if (amount > 0 && notify) sendGift(p, `🎁 Reward from Dad: <b>+${what}</b>!`);
  return what;
}

// ---------- reward codes (for a different device) ----------
// Format: OWEN-B500-K7Q2-X9F   (B = O-Bucks, T = tickets, G = Golden Packs)
const CODE_SALT = "ocq-reward-v1";
const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function codeCheck(name, type, amount, nonce) {
  let n = cyrb53(`${name}|${type}|${amount}|${nonce}|${CODE_SALT}`);
  let s = ""; for (let i = 0; i < 3; i++) { s += B36[n % 36]; n = Math.floor(n / 36); }
  return s;
}
function makeRewardCode(name, type, amount) {
  const N = name.toUpperCase().replace(/[^A-Z]/g, "");
  let nonce = ""; for (let i = 0; i < 4; i++) nonce += B36[Math.floor(Math.random() * 36)];
  return `${N}-${type}${amount}-${nonce}-${codeCheck(N, type, amount, nonce)}`;
}
function redeemRewardCode(raw) {
  const p = P();
  const code = String(raw).toUpperCase().replace(/\s+/g, "");
  const m = code.match(/^([A-Z]+)-([BTG])(\d{1,6})-([A-Z0-9]{4})-([A-Z0-9]{3})$/);
  if (!m) return { ok: false, msg: "That doesn't look like a reward code. Check for typos." };
  const [, N, type, amt, nonce, chk] = m;
  if (codeCheck(N, type, +amt, nonce) !== chk) return { ok: false, msg: "That code isn't valid. Check for typos." };
  if (N !== p.name.toUpperCase().replace(/[^A-Z]/g, "")) return { ok: false, msg: `This code is for ${N[0] + N.slice(1).toLowerCase()}, not ${esc(p.name)}.` };
  p.usedCodes = p.usedCodes || [];
  if (p.usedCodes.includes(nonce)) return { ok: false, msg: "This code was already used." };
  p.usedCodes.push(nonce);
  const what = giveReward(p, type, +amt, false);
  persist(); setBalance();
  return { ok: true, msg: `🎁 Code redeemed: <b>+${what}</b>!` };
}

// ---------- More tab: parent controls or the redeem box ----------
function renderFamilyPanel() {
  const p = P();
  const box = $("family-panel");
  if (!isParentProfile(p)) {
    box.innerHTML = `<div class="panel">
      <h3>🎁 Redeem a reward code</h3>
      <p class="muted">Got a reward code from Dad? Type it here.</p>
      <form class="q-form" id="redeem-form"><input class="q-in wide" id="redeem-in" placeholder="OWEN-B500-XXXX-XXX" autocomplete="off" autocapitalize="characters" spellcheck="false" /><button class="btn" type="submit">Redeem</button></form>
    </div>`;
    $("redeem-form").onsubmit = (e) => {
      e.preventDefault();
      const r = redeemRewardCode($("redeem-in").value);
      toast(r.msg);
      if (r.ok) { $("redeem-in").value = ""; cha(); renderMore(); }
    };
    return;
  }
  const kids = Object.values(save.profiles).filter((x) => x.id !== p.id);
  const all = Object.values(save.profiles);
  box.innerHTML = `<div class="panel parent">
    <h3>👨 Parent controls</h3>
    <p class="muted">Give rewards to anyone who plays on <b>this device</b>. Use a negative number to take some away.</p>
    <div class="pc-list">${all.map((x) => `
      <div class="pc-row">
        <div class="pc-who"><b>${esc(x.name)}</b>${x.id === p.id ? " (you)" : ""}<div class="muted" style="margin:0">${coin} ${fmt(x.bucks)} · 🎟️ ${x.tickets || 0} · 🎁 ${x.goldenPacks || 0} Golden · ${x.cards.length} cards</div></div>
        <div class="pc-acts">
          <input type="number" class="pc-amt" id="amt-${x.id}" placeholder="amount" />
          <button class="btn" data-give="B" data-p="${x.id}">+ O-Bucks</button>
          <button class="btn btn-ghost" data-give="T" data-p="${x.id}">+ 🎟️</button>
          <button class="btn btn-ghost" data-give="G" data-p="${x.id}">+ 🎁 Golden</button>
          <select data-band="${x.id}">${Object.entries(GRADE_BANDS).map(([k, b]) => `<option value="${k}" ${(x.band || "g45") === k ? "selected" : ""}>${b.label}</option>`).join("")}</select>
          ${x.id !== p.id ? `<button class="btn btn-danger" data-reset="${x.id}">Reset</button>` : ""}
        </div>
      </div>`).join("")}
    </div>
    <h3 style="margin-top:16px">📱 Reward code (for another device)</h3>
    <p class="muted">Owen's iPad and Chloe's phone have their own saves. Make a code here, then type it into <b>More → Redeem a reward code</b> on their device. Each code works once.</p>
    <div class="pc-acts">
      <select id="rc-who">${all.filter((x) => !x.parent).map((x) => `<option>${esc(x.name)}</option>`).join("")}</select>
      <select id="rc-type"><option value="B">O-Bucks</option><option value="T">🎟️ Tickets</option><option value="G">🎁 Golden Packs</option></select>
      <input type="number" class="pc-amt" id="rc-amt" placeholder="amount" min="1" />
      <button class="btn" id="rc-make">Make code</button>
    </div>
    <div id="rc-out"></div>
    <div class="btn-row" style="margin-top:16px">
      <button class="btn btn-ghost" id="pc-add">+ Add player</button>
      <button class="btn btn-ghost" id="pc-lock">🔒 Lock and switch to Owen</button>
    </div>
  </div>`;
  box.querySelectorAll("[data-give]").forEach((b) => b.onclick = () => {
    const x = save.profiles[b.dataset.p];
    const amt = parseFloat($("amt-" + x.id).value);
    if (!amt) return toast("Type an amount first");
    const what = giveReward(x, b.dataset.give, amt, x.id !== p.id);
    persist(); setBalance(false);
    toast(`${amt > 0 ? "Gave" : "Took"} ${what} ${amt > 0 ? "to" : "from"} ${esc(x.name)}`);
    renderMore();
  });
  box.querySelectorAll("[data-band]").forEach((s) => s.onchange = () => {
    const x = save.profiles[s.dataset.band];
    gp(x); x.band = s.value; Object.values(x.games).forEach((g) => g.level = 1);
    persist(); toast(`${esc(x.name)}: ${GRADE_BANDS[x.band].label}`);
  });
  box.querySelectorAll("[data-reset]").forEach((b) => b.onclick = () => {
    const x = save.profiles[b.dataset.reset];
    if (!confirm(`Erase ALL of ${x.name}'s cards, O-Bucks and progress on this device?`)) return;
    const fresh = newProfile(x.name); fresh.id = x.id; fresh.band = x.band; fresh.parent = x.parent;
    save.profiles[x.id] = fresh; persist(); toast(`${esc(x.name)} starts fresh`); renderMore();
  });
  $("rc-make").onclick = () => {
    const amt = Math.round(parseFloat($("rc-amt").value));
    if (!(amt > 0) || amt > 999999) return toast("Type an amount from 1 to 999,999");
    const code = makeRewardCode($("rc-who").value, $("rc-type").value, amt);
    $("rc-out").innerHTML = `<div class="rc-code">${code}</div><div class="muted">Write it down or text it. It only works for ${esc($("rc-who").value)}, and only once.</div>`;
  };
  $("pc-add").onclick = () => {
    const name = (prompt("New player's name?") || "").trim().slice(0, 20);
    if (!name) return;
    const np = newProfile(name); save.profiles[np.id] = np; persist(); toast(`Added ${esc(name)}`); renderMore();
  };
  $("pc-lock").onclick = () => {
    parentUnlocked = false;
    save.activeId = Object.values(save.profiles).find((x) => x.name === "Owen").id;
    persist(); afterPlayerChange("🔒 Parent controls locked");
  };
}
