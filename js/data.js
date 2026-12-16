// ===== Owen's Card Quest: teams & players =====
// Everything is generated from a fixed seed, so the same league appears every time.

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEAMS_RAW = [
  // city, name, abbreviation, primary color, secondary color
  ["Atlanta", "Firebirds", "ATL", "#d62828", "#fcbf49"],
  ["Boston", "Brawlers", "BOS", "#1b7f3b", "#f1f1f1"],
  ["Brooklyn", "Bridges", "BKN", "#222222", "#bfbfbf"],
  ["Charlotte", "Stingers", "CHA", "#1aa3a3", "#5b2a86"],
  ["Chicago", "Blizzard", "CHI", "#c8102e", "#111111"],
  ["Cleveland", "Ironmen", "CLE", "#6f263d", "#ffb81c"],
  ["Dallas", "Outlaws", "DAL", "#0050b5", "#c0c0c0"],
  ["Denver", "Summit", "DEN", "#0e2240", "#fec524"],
  ["Detroit", "Motors", "DET", "#1d42ba", "#e03a3e"],
  ["San Francisco", "Fog", "SF", "#3a5a78", "#ffc72c"],
  ["Houston", "Orbit", "HOU", "#e35205", "#1c1c1c"],
  ["Indiana", "Racers", "IND", "#002d62", "#fdbb30"],
  ["Los Angeles", "Stars", "LAS", "#552583", "#fdb927"],
  ["Los Angeles", "Waves", "LAW", "#00a3e0", "#ed174c"],
  ["Memphis", "Blues", "MEM", "#3b5998", "#9fc4e7"],
  ["Miami", "Riptide", "MIA", "#00b2a9", "#ff6f91"],
  ["Milwaukee", "Lumberjacks", "MIL", "#2c5234", "#eee1c6"],
  ["Minnesota", "Frost", "MIN", "#236192", "#9ea2a2"],
  ["New Orleans", "Gators", "NO", "#0c6b3f", "#c8a165"],
  ["New York", "Empire", "NY", "#1d428a", "#f58426"],
  ["Oklahoma City", "Storm", "OKC", "#007ac1", "#ef3b24"],
  ["Orlando", "Galaxy", "ORL", "#3d1f8a", "#00d1ff"],
  ["Philadelphia", "Liberty", "PHI", "#006bb6", "#ed174c"],
  ["Phoenix", "Scorpions", "PHX", "#e56020", "#1d1160"],
  ["Portland", "Pioneers", "POR", "#2b5d34", "#e03a3e"],
  ["Sacramento", "Gold Rush", "SAC", "#b4975a", "#3a2e5f"],
  ["San Antonio", "Rattlers", "SA", "#8a8d8f", "#111111"],
  ["Toronto", "Northmen", "TOR", "#a6192e", "#e8e8e8"],
  ["Salt Lake City", "Peaks", "SLC", "#002b5c", "#f9a01b"],
  ["Washington", "Eagles", "WAS", "#002b5c", "#e31837"],
];

const FIRST_NAMES = ["Marcus","Jalen","Tyrese","DeShawn","Andre","Malik","Isaiah","Jordan","Trey","Darius","Cameron","Elijah","Xavier","Brandon","Kendrick","Terrance","Jamal","Devin","Caleb","Micah","Zion","Quentin","Reggie","Tobias","Nikolai","Luka","Mateo","Bennett","Grayson","Owen","Cole","Austin","Derrick","Lamar","Rashad","Cedric","Dante","Kobe","Myles","Kai","Theo","Rafael","Hugo","Sven","Dmitri","Omari","Jabari","Keegan","Wesley","Nolan","Damon","Felix","Gavin","Hollis","Ivan","Jasper","Kofi","Leon","Marco","Nate","Otis","Pierce","Rocco","Silas","Tariq","Vince","Wade","Yusuf","Zeke","Bryce","Corey","Desmond"];
const LAST_NAMES = ["Washington","Carter","Holloway","Brooks","Fontaine","Okafor","Reyes","Mitchell","Sanders","Whitfield","Vance","Petrovic","Larkin","Dupree","Hayes","Kingsley","Ellison","Montgomery","Banks","Crawford","Abernathy","Diallo","Nwosu","Sorensen","Castillo","Mercer","Thornton","Blackwood","Ashby","Calloway","Drummond","Everett","Fairchild","Granger","Hollins","Ingram","Jefferson","Kessler","Lockhart","Maddox","Novak","Ortega","Pruitt","Quarles","Rhodes","Stanton","Tillman","Underwood","Valdez","Winslow","Yates","Zeller","Barksdale","Coleman","Dawkins","Easton","Fletcher","Gaines","Harlow","Iverson","Jennings","Kowalski","Lindqvist","Moreau","Nakamura","Osei","Pennington","Ruiz","Strickland","Tate","Upshaw","Voss","Wilder","Bellamy","Cruz","Dalton","Fischer","Greer","Haddad","Kruger"];
const POSITIONS = ["PG", "SG", "SF", "PF", "C"];

// Player tiers. "level" drives how often a player shows up on valuable cards.
const PLAYER_TIERS = [
  { key: "bench",     label: "Bench",      count: 5 },
  { key: "starter",   label: "Starter",    count: 3 },
  { key: "rookie",    label: "Rookie",     count: 2 },
  { key: "star",      label: "Star",       count: 1 },
  { key: "superstar", label: "Superstar",  count: 1 },
];
const PLAYERS_PER_TEAM = PLAYER_TIERS.reduce((s, t) => s + t.count, 0); // 12

function buildLeague() {
  const rand = mulberry32(20261216);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const used = new Set();
  const teams = [];
  const players = [];

  TEAMS_RAW.forEach(([city, name, abbr, c1, c2], ti) => {
    const team = { id: ti, city, name, abbr, c1, c2, playerIds: [] };
    teams.push(team);
    let n = 0;
    PLAYER_TIERS.forEach((tier) => {
      for (let i = 0; i < tier.count; i++) {
        let full;
        do { full = pick(FIRST_NAMES) + " " + pick(LAST_NAMES); } while (used.has(full));
        used.add(full);
        const base = { bench: 6, starter: 12, rookie: 10, star: 21, superstar: 28 }[tier.key];
        const ppg = +(base + rand() * 5).toFixed(1);
        const p = {
          id: players.length,
          teamId: ti,
          name: full,
          tier: tier.key,
          tierLabel: tier.label,
          pos: POSITIONS[n % 5],
          number: Math.floor(rand() * 55) + 0,
          ppg,
          rpg: +(2 + rand() * (tier.key === "superstar" ? 9 : 7)).toFixed(1),
          apg: +(1 + rand() * (tier.key === "superstar" ? 8 : 5)).toFixed(1),
          slot: n,
          stars: { bench: 1, starter: 2, rookie: 3, star: 4, superstar: 5 }[tier.key],
          // 0..1: how good this player is compared with others at the same level
          form: 0,
        };
        // mostly scoring, plus a little for rebounds + assists, so players rarely tie
        p.form = Math.min(1, Math.max(0, 0.8 * (p.ppg - base) / 5 + 0.2 * ((p.rpg + p.apg) % 3) / 3));
        players.push(p);
        team.playerIds.push(p.id);
        n++;
      }
    });
  });
  return { teams, players };
}

const LEAGUE = buildLeague();
