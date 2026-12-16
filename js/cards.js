// ===== Owen's Card Quest: drawing cards =====

function fmt(v) {
  if (v >= 100) return Math.round(v).toLocaleString();
  return v.toFixed(2);
}

function starText(n) { return "★".repeat(n) + '<span class="star-off">' + "★".repeat(5 - n) + "</span>"; }
function initials(name) { return name.split(" ").map((s) => s[0]).join(""); }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

const LINE_LOGOS = { hardwood: "HARDWOOD", courtkings: "♛ COURT KINGS", prestige: "Prestige Ink", thread: "THREAD VAULT", apex: "APEX ✦ LEGACY" };

function relicHTML(level) {
  if (!level) return "";
  if (level === 1) return `<div class="relic"><div class="swatch s1"></div></div>`;
  if (level === 2) return `<div class="relic"><div class="swatch s1"></div><div class="swatch s2"></div></div>`;
  if (level === 3) return `<div class="relic"><div class="swatch patch"></div></div>`;
  return `<div class="relic"><div class="swatch crest"><span>★</span></div></div>`;
}

// Full card face. size: "sm" | "md" | "lg"
function cardHTML(card, size = "md") {
  const p = LEAGUE.players[card.playerId];
  const t = LEAGUE.teams[p.teamId];
  const line = lineOf(card);
  const vk = TIER_KEYS[card.ver];            // the version decides the card's look
  const r = RARITY_BY_KEY[vk];
  const rc = p.tier === "rookie" ? `<span class="rc">RC</span>` : "";
  const star = `<span class="star-badge" title="${p.tierLabel}">${starText(p.stars)}</span>`;
  const serial = card.serial ? `<span class="serial">${card.serial}</span>` : "";
  const auto = hasAuto(card) ? `<div class="autograph"><span>${esc(p.name)}</span></div>` : "";
  const relic = relicHTML(relicLevel(card));

  const face = `
    <div class="card card-${size} line-${line.key} t-${vk} ${auto ? "has-auto" : ""} ${relic ? "has-relic" : ""}" style="--c1:${t.c1};--c2:${t.c2};--rar:${r.color}">
      <div class="card-inner">
        <div class="card-bgfx"></div>
        <div class="card-head">
          <span class="brand">${LINE_LOGOS[line.key]}</span>
          <span class="card-no">#${card.no}</span>
        </div>
        <div class="card-art">
          <div class="jersey"><span class="jersey-team">${t.abbr}</span><span class="jersey-num">${p.number}</span></div>
          ${relic}
          ${auto}
        </div>
        <div class="card-foot">
          <div class="card-name">${esc(p.name)} ${rc}</div>
          <div class="card-stars">${star}</div>
          <div class="card-sub">${p.pos} · ${esc(t.city)} ${esc(t.name)}</div>
          <div class="parallel">${esc(parallelName(card))}</div>
        </div>
        ${serial}
      </div>
      <div class="card-shine"></div>
    </div>`;

  if (!card.grade) return face;
  return `
    <div class="slab slab-${size}">
      <div class="slab-label">
        <div class="slab-brand">OSA</div>
        <div class="slab-info"><b>${esc(p.name)}</b><span>${esc(line.name)} #${card.no} · ${esc(parallelName(card))}</span></div>
        <div class="slab-grade"><span>${GRADE_NAMES[card.grade]}</span><b>${card.grade}</b></div>
      </div>
      ${face}
    </div>`;
}

// Small colored card-back used in the spinning reel.
function reelItemHTML(rarityKey) {
  const r = RARITY_BY_KEY[rarityKey];
  return `<div class="reel-item r-${rarityKey}" style="--rar:${r.color};--glow:${r.glow}"><span>OCQ</span></div>`;
}

// Little row of 7 dots showing which versions of a checklist card you own.
function parallelDots(line, ownedTiers) {
  return `<div class="pdots">${TIER_KEYS.slice(0, line.parallels.length).map((k, i) =>
    `<span class="pdot ${ownedTiers.has(k) ? "on" : ""}" style="--rar:${RARITY_BY_KEY[k].color}" title="${esc(line.parallels[i])}"></span>`).join("")}</div>`;
}
