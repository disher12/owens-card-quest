// ===== Reading & puzzle games: Scouting Report, Spelling Bee Hoops, Code Breaker =====

// =================== 📋 SCOUTING REPORT (reading) ===================
const SR_HOBBIES = ["building model rockets", "drawing comic books", "fishing with his grandpa", "playing chess at the library", "swimming at the city pool", "fixing old bikes", "playing the drums", "writing songs on his guitar"];
const SR_CHALLENGES = [
  { id: "cut", text: (n) => `In seventh grade, ${n} tried out for the school team, but the coach did not pick him.`, short: "he did not make the school team" },
  { id: "short", text: (n) => `For years, ${n} was the shortest player on every team he joined.`, short: "he was the shortest player on his team" },
  { id: "hurt", text: (n) => `The summer before high school, ${n} broke his wrist and could not play for three months.`, short: "he broke his wrist" },
  { id: "shy", text: (n) => `${n} was so shy that he never asked his teammates to pass him the ball.`, short: "he was too shy to ask for the ball" },
  { id: "lost", text: (n) => `His first team lost every single game, and some kids laughed at them.`, short: "his first team lost every game" },
];
const SR_ACTIONS = [
  { trait: "determined", text: () => `So every morning before school, he shot 100 free throws in his driveway, even when it snowed.`, short: "shot 100 free throws every morning", why: "he kept practicing every single day, even in the snow" },
  { trait: "patient", text: () => `He spent a whole year practicing dribbling with his left hand, one slow drill at a time.`, short: "practiced dribbling with his left hand for a year", why: "he worked on one skill slowly for a whole year without rushing" },
  { trait: "brave", text: () => `He started playing pickup games against older, bigger kids at the park, even though he lost almost every game at first.`, short: "played against older, bigger kids at the park", why: "he played against bigger kids even though it was scary and he kept losing" },
  { trait: "kind", text: () => `He also helped coach his little sister's team, and teaching younger kids made him understand the game better.`, short: "helped coach his little sister's team", why: "he spent his time helping younger kids" },
  { trait: "curious", text: () => `He watched videos of great players and wrote every new move he wanted to learn in a notebook.`, short: "wrote down moves from videos in a notebook", why: "he kept looking for new things to learn" },
];
const SR_BAD_TRAITS = ["lazy", "bossy", "careless", "rude", "selfish", "grumpy"];
const SR_VOCAB = {
  g45: [
    ["nervous", "Before his first real game, he was so nervous that his hands were shaking.", "worried or scared", ["very hungry", "really fast", "sleepy"]],
    ["exhausted", "After practice he was so exhausted that he fell asleep on the bus ride home.", "very tired", ["very excited", "angry", "hungry"]],
    ["confident", "By the end of the season, he felt confident enough to take the last shot.", "sure he could do it", ["afraid", "bored", "confused"]],
    ["improve", "His coach told him, \"Little by little, you will improve.\"", "get better", ["get worse", "give up", "move away"]],
    ["rival", "His team's biggest rival came from the next town over.", "a team you compete against", ["a best friend", "a coach", "a fan"]],
    ["admire", "Today, kids in his town admire him and wear his jersey to school.", "look up to", ["feel sorry for", "laugh at", "forget about"]],
  ],
  g68: [
    ["persevered", "Even when he wanted to quit, he persevered and kept showing up to the gym.", "kept going even though it was hard", ["complained loudly", "changed his mind", "rested for a while"]],
    ["reluctant", "At first he was reluctant to shoot, so he passed the ball away every time.", "not wanting to do something", ["eager", "very skilled", "angry"]],
    ["relentless", "His coach called his effort relentless because he never stopped working.", "never stopping or giving up", ["lazy", "noisy", "careful"]],
    ["humble", "Even after winning awards, he stayed humble and thanked his teammates first.", "not bragging about yourself", ["proud and boastful", "very tall", "nervous"]],
    ["meticulous", "He was meticulous about his shooting form, checking every detail on video.", "very careful about small details", ["messy", "quick", "forgetful"]],
  ],
  hs: [
    ["tenacious", "Scouts described him as tenacious, a player who refused to let go of any loose ball.", "persistent and determined", ["timid", "unpredictable", "indifferent"]],
    ["ambivalent", "He felt ambivalent about leaving home: excited for the chance, but sad to go.", "having mixed feelings", ["completely certain", "furious", "uninterested"]],
    ["diligent", "His diligent study of game film gave him an edge over more talented players.", "careful and hardworking", ["careless", "secretive", "lucky"]],
    ["candid", "In a candid interview, he admitted that he almost quit the sport twice.", "open and honest", ["rehearsed", "angry", "short"]],
    ["magnanimous", "Even in defeat, he was magnanimous, praising the opponent who had beaten him.", "generous and forgiving", ["bitter", "arrogant", "silent"]],
  ],
};
const POS_NAME = { PG: "point guard", SG: "shooting guard", SF: "small forward", PF: "power forward", C: "center" };
const OTHER_CITIES = ["Seattle", "Kansas City", "San Diego", "Pittsburgh", "Nashville", "Omaha", "Tampa", "Albuquerque", "Buffalo", "St. Louis"];

function makeStory(d) {
  const band = d <= 5 ? "g45" : d <= 10 ? "g68" : "hs";
  const p = randPlayer((x) => x.stars >= 2), t = LEAGUE.teams[p.teamId], n = first(p);
  const home = pick(OTHER_CITIES), hobby = pick(SR_HOBBIES), ch = pick(SR_CHALLENGES), act = pick(SR_ACTIONS);
  const [vw, vs, vmean, vwrong] = pick(SR_VOCAB[band]);
  const startAge = ri(9, 13);
  const S = {
    home: `${p.name} grew up in ${home}.`,
    hobby: `As a kid, he spent most afternoons ${hobby}.`,
    start: `He did not start playing basketball until he was ${startAge}.`,
    ch: ch.text(n), vocab: vs, act: act.text(),
    now: `Today, ${n} plays ${POS_NAME[p.pos]} for the ${t.city} ${t.name}. He scores about ${p.ppg} points a game.`,
    end: band === "hs" ? `When reporters ask about his journey, ${n} says the hard years taught him more than any trophy ever could.` : d >= 3 ? `He says the hard times made him a better player.` : "",
  };
  const paras = [[S.home, S.hobby, d >= 2 ? S.start : ""], [S.ch, S.vocab], [S.act], [S.now, S.end]].map((ps) => ps.filter(Boolean));
  const passage = `<h3 class="sr-title">📋 Scouting Report: ${esc(p.name)}</h3>` + paras.map((ps) => `<p>${ps.join(" ")}</p>`).join("");
  const ev = (s) => `“${s}”`;
  const mc = (right, wrongs) => { const all = shuffle([right, ...wrongs.slice(0, 3)]); return { choices: all, answer: all.indexOf(right) }; };
  const Q = [];
  Q.push({ id: "home", ...mc(home, shuffle(OTHER_CITIES.filter((c) => c !== home)).concat([t.city])), text: `Where did ${n} grow up?`, evidence: ev(S.home), explain: [`Look at the very first sentence.`, `It says he grew up in ${home}. (${t.city} is where his team plays now, which is different!)`] });
  Q.push({ id: "hobby", ...mc(hobby, shuffle(SR_HOBBIES.filter((h) => h !== hobby))), text: `What did ${n} do most afternoons as a kid?`, evidence: ev(S.hobby), explain: [`Find the sentence about "afternoons."`, `It says he spent most afternoons ${hobby}.`] });
  Q.push({ id: "seq", ...mc(act.short, shuffle(SR_ACTIONS.filter((a) => a !== act)).map((a) => a.short)), text: `What did ${n} do after ${ch.short}?`, evidence: ev(S.act), explain: [`First find the problem: ${ch.short}.`, `The next paragraph tells what he did about it: he ${act.short}.`] });
  Q.push({ id: "trait", ...mc(act.trait, shuffle(SR_ACTIONS.filter((a) => a.trait !== act.trait).map((a) => a.trait)).slice(0, 1).concat(shuffle(SR_BAD_TRAITS).slice(0, 2))), text: `Which word BEST describes ${n}?`, evidence: ev(S.act), explain: [`The story never uses the word "${act.trait}." You have to figure it out from what he DID.`, `He ${act.short}. That shows he is ${act.trait}, because ${act.why}.`] });
  Q.push({ id: "vocab", ...mc(vmean, vwrong), text: `In the story, what does the word <b>"${vw}"</b> mean?`, evidence: ev(vs), explain: [`Read the sentence with "${vw}" and look for clues around it.`, `"${vw}" means ${vmean}.`] });
  Q.push({ id: "main", ...mc(`how ${n} worked hard after ${ch.short}`, [`${n}'s favorite hobby, ${hobby}`, `what the city of ${home} is like`, `the rules of basketball`]), text: `What is this story MOSTLY about?`, evidence: ev(S.ch + " " + S.act), explain: [`The main idea is what the WHOLE story is about, not just one detail.`, `Most of the story is about a problem (${ch.short}) and how he worked to get better.`] });
  Q.push({ id: "num", ...mc(String(p.ppg), [String(r2(p.ppg + 3.5)), String(Math.max(2, r2(p.ppg - 4.2))), String(p.number)]), text: `About how many points does ${n} score per game?`, evidence: ev(S.now), explain: [`Find the last paragraph about what he does today.`, `It says he scores about ${p.ppg} points a game. (${p.number} is his jersey number!)`] });
  if (band === "hs") Q.push({ id: "purpose", ...mc("to show a problem he had to overcome", ["to explain the rules of basketball", "to describe his hometown", "to make the reader laugh"]), text: `Why does the author include the sentence about how ${ch.short}?`, evidence: ev(S.ch), explain: [`Ask: how does this sentence help the story?`, `It sets up a struggle. The rest of the story shows him overcoming it.`] });
  return { passage, words: wordCount(passage), qs: shuffle(Q) };
}
function scoutGen(d, ctx) {
  const R = ctx.round;
  let fresh = false;
  if (!R.story || !R.story.qs.length || (!ctx.second && R.used >= 3)) { R.story = makeStory(d); R.used = 0; fresh = true; }
  const q0 = R.story.qs.shift();
  if (!ctx.second) R.used++;
  const q = { ...q0, type: "choice", passage: R.story.passage, sub: "story" };
  q.choices = q.choices.map((c) => esc(c));
  // first question on a new story: give time to read it (or listen to it)
  q.minTime = fresh ? Math.min(25, R.story.words * 0.12) : 2;
  q.speak = fresh ? plain(R.story.passage) + ". " + plain(q.text) : null;
  return q;
}
registerGame({ id: "scouting", name: "Scouting Report", kind: "Learning", ico: "📋",
  desc: "Read a player's story, then answer questions to sign him.",
  how: "Read each player's story. Tap 🔊 to hear it while you follow along. Then answer 3 questions to sign him. The story stays on screen, so you can look back!",
  gen: scoutGen });

// =================== 🐝 SPELLING BEE HOOPS ===================
// word (with - between syllables) | sentence. Grouped by difficulty.
const SPELL = [
  { min: 1, max: 2, words: ["be-cause|I stayed inside because it was raining.", "friend|My best friend sits next to me.", "a-gain|Can you shoot it again?", "peo-ple|So many people came to the game.", "re-al-ly|That was a really good pass.", "be-fore|Wash your hands before dinner.", "laugh|The joke made everyone laugh.", "e-nough|Do we have enough players?", "a-round|He ran around the court.", "e-ven-ing|We practice in the evening.", "o-ther|Pass it to the other team.", "thought|I thought we would win."] },
  { min: 3, max: 3, words: ["dif-fer-ent|Each card has a different color.", "prob-a-bly|It will probably rain later.", "beau-ti-ful|What a beautiful sunset.", "be-lieve|I believe we can win.", "fa-vor-ite|Blue is my favorite color.", "min-ute|Wait one minute, please.", "an-swer|Raise your hand to answer.", "spe-cial|This card is very special.", "through|The ball went through the hoop.", "bas-ket-ball|Let's play basketball after school.", "build-ing|The tall building has a gym on top.", "ques-tion|Can I ask a question?"] },
  { min: 4, max: 5, words: ["neigh-bor|Our neighbor has a hoop in her driveway.", "Feb-ru-ar-y|My birthday is in February.", "li-brar-y|I borrowed a book from the library.", "sur-prise|The party was a surprise.", "sen-tence|Write a complete sentence.", "sep-a-rate|Put the cards in separate piles.", "though|He played even though he was tired.", "cal-en-dar|Mark the game on the calendar.", "ex-er-cise|Exercise makes your heart strong.", "tem-per-a-ture|The temperature dropped below zero.", "knowl-edge|Reading gives you knowledge.", "re-ceive|Did you receive my letter?", "def-i-nite-ly|We will definitely be there.", "res-tau-rant|We ate at a pizza restaurant."] },
  { min: 6, max: 8, words: ["ac-com-mo-date|The gym can accommodate a thousand fans.", "con-science|His conscience told him to tell the truth.", "guar-an-tee|There is no guarantee we will win.", "mis-chie-vous|The mischievous puppy hid my shoe.", "em-bar-rass|Don't embarrass me in front of my friends.", "nec-es-sar-y|Is it necessary to wear a jersey?", "oc-ca-sion|A championship is a special occasion.", "rhythm|Dribble the ball with a steady rhythm.", "priv-i-lege|It is a privilege to play for this team.", "ex-ag-ger-ate|Don't exaggerate how many points you scored."] },
  { min: 9, max: 10, words: ["mil-len-ni-um|A millennium is one thousand years.", "main-te-nance|The court is closed for maintenance.", "per-se-ver-ance|Perseverance means not giving up.", "re-con-nais-sance|The scouts went on a reconnaissance mission.", "sil-hou-ette|We saw his silhouette against the lights.", "ques-tion-naire|Fill out the questionnaire before tryouts.", "sur-veil-lance|The arena has surveillance cameras.", "in-oc-u-late|Doctors inoculate people against disease."] },
  { min: 11, max: 13, words: ["con-sci-en-tious|She is a conscientious student who never misses homework.", "li-ai-son|He works as a liaison between the team and the fans.", "en-tre-pre-neur|An entrepreneur started the card shop.", "ac-qui-esce|The coach would not acquiesce to the demand.", "bu-reau-cra-cy|The bureaucracy slowed down the new stadium.", "pneu-mo-nia|He missed the season with pneumonia.", "ren-dez-vous|The teams set a rendezvous point at the airport.", "on-o-mat-o-poe-ia|Swish is an example of onomatopoeia."] },
  { min: 14, max: 16, words: ["id-i-o-syn-cra-sy|Tapping the ball twice is his idiosyncrasy.", "bour-geois|The novel criticizes bourgeois values.", "sac-ri-le-gious|Fans thought trading the star was sacrilegious.", "mne-mon-ic|A mnemonic helps you remember the planets.", "con-nois-seur|He is a connoisseur of rare cards.", "ap-o-cry-phal|The story about the 100-point game is apocryphal.", "chi-ar-o-scu-ro|The painting uses dramatic chiaroscuro.", "sesqui-pe-da-li-an|His sesquipedalian vocabulary impressed the judges."] },
];
function spellGen(d, ctx) {
  const group = SPELL.find((g) => d >= g.min && d <= g.max) || SPELL[SPELL.length - 1];
  const used = ctx.round.usedWords || (ctx.round.usedWords = new Set());
  let pickW; for (let i = 0; i < 20; i++) { pickW = pick(group.words); if (!used.has(pickW)) break; }
  used.add(pickW);
  const [syl, sentence] = pickW.split("|");
  const word = syl.replace(/-/g, "");
  const blanked = sentence.replace(new RegExp(word, "i"), "_____");
  const canSpeak = "speechSynthesis" in window;
  const sayIt = () => say(`Spell: ${word}. ${sentence} ${word}.`, 0.85);
  return {
    type: "text", answer: word, minTime: 1, speak: `Spell: ${word}. ${sentence} ${word}.`,
    visual: `<div class="bee">🐝🏀</div><div class="letters">${word.split("").map(() => "<span></span>").join("")}</div><div class="muted center">${word.length} letters</div>`,
    text: canSpeak ? `Listen, then spell the word.<div class="bee-sent">“${esc(blanked)}”</div>` : `Unscramble and spell: <b>${shuffle(word.split("")).join(" ").toUpperCase()}</b><div class="bee-sent">“${esc(blanked)}”</div>`,
    answerText: word.toUpperCase(),
    explain: [`It's spelled <b>${word.toUpperCase().split("").join("-")}</b>.`, `Break it into parts: <b>${syl.split("-").join(" · ")}</b>`, `Tip: say each part slowly as you write it.`],
    onShow: () => setTimeout(sayIt, 300),
  };
}
registerGame({ id: "spelling", name: "Spelling Bee Hoops", kind: "Learning", ico: "🐝",
  desc: "Hear a word, spell it right to take the shot.",
  how: "Listen to the word (turn your sound on!), then type how it's spelled. Tap 🔊 to hear it again as many times as you want.",
  gen: spellGen });

// =================== 🔐 CODE BREAKER (escape-room puzzles) ===================
const CODE_WORDS = {
  easy: ["HOOP", "DUNK", "BALL", "TEAM", "SHOT", "PASS", "GAME", "JUMP", "KEY", "LOCK", "DOOR", "CODE", "WIN", "GYM", "NET"],
  mid: ["COURT", "COACH", "LOCKER", "ESCAPE", "REBOUND", "DRIBBLE", "SECRET", "PUZZLE", "TROPHY", "JERSEY"],
  hard: ["CHAMPION", "TREASURE", "MYSTERY", "VICTORY", "OVERTIME", "BUZZERBEATER", "CIPHER", "LABYRINTH"],
};
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const shiftWord = (w, k) => w.split("").map((c) => ABC[(ABC.indexOf(c) + k + 26) % 26]).join("");
function abcStrip(shift = 0, label = "") {
  return `<div class="abc"><div class="abc-row">${ABC.split("").map((c) => `<span>${c}</span>`).join("")}</div>${shift ? `<div class="abc-row coded">${ABC.split("").map((c, i) => `<span>${ABC[(i + shift) % 26]}</span>`).join("")}</div>` : ""}${label ? `<div class="muted center">${label}</div>` : ""}</div>`;
}
const ORD = ["first", "second", "third", "fourth"];
function lockPuzzle(d) {
  const L = d >= 11 ? 4 : 3;
  for (let tries = 0; tries < 60; tries++) {
    const c = Array.from({ length: L }, () => ri(0, 9));
    const clues = [];
    const pairs = []; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) if (i !== j) pairs.push([i, j]);
    clues.push({ t: `The digits add up to ${c.reduce((a, b) => a + b, 0)}.`, f: (x) => x.reduce((a, b) => a + b, 0) === c.reduce((a, b) => a + b, 0) });
    pairs.forEach(([i, j]) => {
      if (c[i] === 2 * c[j] && c[j] > 0) clues.push({ t: `The ${ORD[i]} digit is double the ${ORD[j]} digit.`, f: (x) => x[i] === 2 * x[j] });
      if (c[i] - c[j] > 0 && c[i] - c[j] <= 5) clues.push({ t: `The ${ORD[i]} digit is ${c[i] - c[j]} more than the ${ORD[j]} digit.`, f: (x) => x[i] - x[j] === c[i] - c[j] });
      if (d >= 8 && i < j && c[i] * c[j] > 0) clues.push({ t: `The ${ORD[i]} and ${ORD[j]} digits multiply to ${c[i] * c[j]}.`, f: (x) => x[i] * x[j] === c[i] * c[j] });
    });
    for (let i = 0; i < L; i++) {
      clues.push({ t: `The ${ORD[i]} digit is ${c[i] % 2 ? "odd" : "even"}.`, f: (x) => x[i] % 2 === c[i] % 2 });
      if (c[i] >= 3) clues.push({ t: `The ${ORD[i]} digit is bigger than ${c[i] - ri(1, 2)}.`, f: null, mk(t) { const k = +t.match(/than (\d+)/)[1]; return (x) => x[i] > k; } });
    }
    if (new Set(c).size === L) clues.push({ t: `No digit is used twice.`, f: (x) => new Set(x).size === L });
    clues.forEach((cl) => { if (!cl.f) cl.f = cl.mk(cl.t); });
    let cands = []; for (let n = 0; n < Math.pow(10, L); n++) cands.push(String(n).padStart(L, "0").split("").map(Number));
    const chosen = [];
    const pool = shuffle(clues);
    for (const cl of pool) {
      const next = cands.filter(cl.f);
      if (next.length < cands.length) { chosen.push(cl); cands = next; }
      if (cands.length === 1) break;
    }
    const maxClues = d <= 5 ? 5 : 6;
    if (cands.length === 1 && chosen.length <= maxClues && chosen.length >= 3) {
      const code = c.join("");
      return { text: `🔒 Crack the ${L}-digit lock code. Use ALL the clues:<ul class="clues">${chosen.map((x) => `<li>${x.t}</li>`).join("")}</ul>`,
        type: "text", answer: code, inputHint: `Type the ${L} digits, like ${"1234".slice(0, L)}`, minTime: 4,
        explain: [`Start with the clue that tells you the most, then test numbers that fit.`, `The code is <b>${code}</b>. Check every clue:`, ...chosen.map((x) => `✓ ${x.t}`)] };
    }
  }
  return null;
}
function seqPuzzle(d) {
  let s, rule;
  const a = ri(1, 12);
  if (d <= 1) { const k = ri(2, 5); s = [0, 1, 2, 3, 4].map((i) => a + i * k); rule = `Add ${k} each time.`; }
  else if (d === 2) { const k = ri(3, 11); const down = Math.random() < 0.5; const st = down ? ri(60, 99) : a; s = [0, 1, 2, 3, 4].map((i) => st + (down ? -1 : 1) * i * k); rule = `${down ? "Subtract" : "Add"} ${k} each time.`; }
  else if (d === 3) { const st = ri(1, 5); s = [0, 1, 2, 3, 4].map((i) => st * Math.pow(2, i)); rule = `Double it each time (×2).`; }
  else if (d === 4) { const st = ri(1, 10); s = [st]; for (let i = 1; i < 5; i++) s.push(s[i - 1] + i); rule = `Add 1, then 2, then 3, then 4... (add one more each time).`; }
  else if (d === 5) { const o = ri(1, 3); s = [0, 1, 2, 3, 4].map((i) => (i + o) * (i + o)); rule = `These are square numbers: ${o}×${o}, ${o + 1}×${o + 1}, ${o + 2}×${o + 2}...`; }
  else if (d <= 7) { const up = ri(4, 9), dn = ri(1, 3); s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] + (i % 2 ? up : -dn)); rule = `Two steps that repeat: +${up}, then −${dn}.`; }
  else if (d <= 9) { s = [ri(1, 3), ri(2, 5)]; for (let i = 2; i < 6; i++) s.push(s[i - 1] + s[i - 2]); rule = `Add the two numbers before it (like the Fibonacci sequence).`; }
  else if (d === 10) { const st = ri(2, 6) * 32; s = [0, 1, 2, 3, 4].map((i) => st / Math.pow(2, i)); rule = `Divide by 2 (halve it) each time.`; }
  else if (d <= 12) { const A = ri(1, 3), C = ri(-3, 5); s = [1, 2, 3, 4, 5].map((n) => A * n * n + C); rule = `Rule: ${A === 1 ? "" : A}n² ${C < 0 ? "−" : "+"} ${Math.abs(C)}. The differences go up by ${2 * A} each time.`; }
  else if (d <= 14) { const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41]; const st = ri(0, 6); s = primes.slice(st, st + 5); rule = `These are prime numbers (only divisible by 1 and themselves).`; }
  else { const st = ri(1, 4); s = [0, 1, 2, 3, 4].map((i) => st * Math.pow(-3, i)); rule = `Multiply by −3 each time.`; }
  const show = s.slice(0, -1), ans = s[s.length - 1];
  return { text: `🧩 The keypad shows a pattern. What number comes next?<div class="seq">${show.map((x) => `<span>${x}</span>`).join("")}<span class="q">?</span></div>`, answer: ans, minTime: 2,
    explain: [`Look at how each number changes to get the next one.`, rule, `So the next number is ${ans}.`] };
}
function emojiPuzzle(d) {
  const E = shuffle(["🏀", "👟", "🧢", "🏆", "🔑", "⭐"]).slice(0, 3);
  if (d <= 2) { const v = ri(2, 9), k = ri(2, 4); return { text: `🖼️ Picture code: each picture is a number.<div class="emo">${Array(k).fill(E[0]).join(" + ")} = ${v * k}</div>What is ${E[0]}?`, answer: v, minTime: 2, explain: [`There are ${k} of the same picture adding to ${v * k}.`, `${v * k} ÷ ${k} = ${v}`] }; }
  if (d <= 5) { const a = ri(2, 9), b = ri(2, 9); return { text: `🖼️ Picture code: each picture is a number.<div class="emo">${E[0]} + ${E[0]} = ${2 * a}<br>${E[0]} + ${E[1]} = ${a + b}</div>What is ${E[1]}?`, answer: b, minTime: 3, explain: [`First line: two ${E[0]} = ${2 * a}, so ${E[0]} = ${a}.`, `Second line: ${a} + ${E[1]} = ${a + b}, so ${E[1]} = ${b}.`] }; }
  if (d <= 9) { const a = ri(2, 7), b = ri(2, 9), c = a * b - ri(1, a); return { text: `🖼️ Picture code: each picture is a number.<div class="emo">${E[0]} + ${E[0]} + ${E[0]} = ${3 * a}<br>${E[1]} × ${E[0]} = ${a * b}<br>${E[1]} × ${E[0]} − ${E[2]} = ${c}</div>What is ${E[2]}?`, answer: a * b - c, minTime: 4, explain: [`${E[0]} = ${3 * a} ÷ 3 = ${a}`, `${E[1]} = ${a * b} ÷ ${a} = ${b}`, `${a * b} − ${E[2]} = ${c}, so ${E[2]} = ${a * b - c}`] }; }
  const x = ri(2, 12), y = ri(1, x - 1); return { text: `🖼️ Picture code: each picture is a number.<div class="emo">${E[0]} + ${E[1]} = ${x + y}<br>${E[0]} − ${E[1]} = ${x - y}</div>What is ${E[0]}?`, answer: x, minTime: 4, explain: [`Add the two lines: ${E[0]} + ${E[0]} = ${x + y} + ${x - y} = ${2 * x}`, `So ${E[0]} = ${x}. (And ${E[1]} = ${y}.)`] };
}
const CODE_MAKERS = [
  { id: "seq", min: 1, max: 16, make: seqPuzzle },
  { id: "emoji", min: 1, max: 16, make: emojiPuzzle },
  { id: "lock", min: 2, max: 16, make: lockPuzzle },
  { id: "num", min: 1, max: 4, make() { const w = pick(CODE_WORDS.easy); return { type: "text", answer: w, text: `🔢 Number code: A=1, B=2, C=3 ... Z=26. Decode the secret word:<div class="seq">${w.split("").map((c) => `<span>${ABC.indexOf(c) + 1}</span>`).join("")}</div>`, visual: `<div class="abc"><div class="abc-row">${ABC.split("").map((c, i) => `<span>${c}<small>${i + 1}</small></span>`).join("")}</div></div>`, minTime: 3, explain: [`Find each number under its letter in the alphabet.`, w.split("").map((c) => `${ABC.indexOf(c) + 1}=${c}`).join(", "), `The word is ${w}.`] }; } },
  { id: "shift", min: 2, max: 9, make(d) { const k = d <= 2 ? 1 : d <= 3 ? 2 : d <= 5 ? 3 : ri(3, 7); const w = pick(d <= 4 ? CODE_WORDS.easy : CODE_WORDS.mid); const enc = shiftWord(w, k); return { type: "text", answer: w, text: `🔐 Secret code: every letter was moved <b>${k} spot${k > 1 ? "s" : ""} forward</b> in the alphabet. Move each one back to decode:<div class="seq code">${enc.split("").map((c) => `<span>${c}</span>`).join("")}</div>`, visual: abcStrip(k, `Top row = real letter, bottom row = coded letter`), minTime: 3, explain: [`Find each coded letter in the bottom row, then read the real letter above it.`, enc.split("").map((c, i) => `${c}→${w[i]}`).join(", "), `The word is ${w}.`] }; } },
  { id: "shift2", min: 8, max: 14, make(d) { const k = ri(2, 12); const w = pick(d <= 11 ? CODE_WORDS.mid : CODE_WORDS.hard); const enc = shiftWord(w, k); return { type: "text", answer: w, text: `🕵️ A shift code, but you don't know the shift! Clue: the first letter is really <b>${w[0]}</b>. Decode:<div class="seq code">${enc.split("").map((c) => `<span>${c}</span>`).join("")}</div>`, visual: abcStrip(0), minTime: 4, explain: [`${w[0]} became ${enc[0]}, so the shift is ${k}.`, `Move every letter back ${k}: ${enc.split("").map((c, i) => `${c}→${w[i]}`).join(", ")}`, `The word is ${w}.`] }; } },
  { id: "atbash", min: 11, max: 16, make() { const w = pick(CODE_WORDS.hard); const enc = w.split("").map((c) => ABC[25 - ABC.indexOf(c)]).join(""); return { type: "text", answer: w, text: `🪞 Mirror code: A↔Z, B↔Y, C↔X ... (the alphabet flipped). Decode:<div class="seq code">${enc.split("").map((c) => `<span>${c}</span>`).join("")}</div>`, visual: `<div class="abc"><div class="abc-row">${ABC.split("").map((c) => `<span>${c}</span>`).join("")}</div><div class="abc-row coded">${ABC.split("").reverse().map((c) => `<span>${c}</span>`).join("")}</div></div>`, minTime: 4, explain: [`Each letter swaps with its mirror: position n ↔ position 27 − n.`, enc.split("").map((c, i) => `${c}→${w[i]}`).join(", "), `The word is ${w}.`] }; } },
];
registerGame({ id: "codes", name: "Code Breaker", kind: "Puzzle", ico: "🔐", star: "🧩 Escape room",
  desc: "Crack lock codes, secret messages and patterns.",
  how: "Escape-room style puzzles: crack lock codes from clues, decode secret messages, and figure out number patterns.",
  gen: (d, ctx) => { let q = null; for (let i = 0; i < 10 && !q; i++) q = fromMakers(CODE_MAKERS)(d, ctx); return q; } });
