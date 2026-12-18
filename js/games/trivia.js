// ===== 🎬 Movie Trivia (based on the movies) =====
// Each question: [question, right answer, wrong, wrong, wrong]
const TRIVIA = {
  marvel: { name: "Marvel Movies", ico: "🦸", color: "#b91c1c", qs: [
    ["What is the name of Thor's hammer?", "Mjolnir", "Stormbreaker", "Gungnir", "Excalibur"],
    ["What metal is Captain America's shield made of?", "Vibranium", "Adamantium", "Titanium", "Uru"],
    ["What country is Black Panther the king of?", "Wakanda", "Sokovia", "Latveria", "Asgard"],
    ["What is Spider-Man's real name?", "Peter Parker", "Miles Morales", "Scott Lang", "Bruce Banner"],
    ["Who is Thor's adopted brother?", "Loki", "Odin", "Heimdall", "Hela"],
    ["What does Groot always say?", "I am Groot", "We are Groot", "Hulk smash", "Avengers assemble"],
    ["What is the raccoon's name in Guardians of the Galaxy?", "Rocket", "Drax", "Yondu", "Kraglin"],
    ["What color is the Hulk?", "Green", "Red", "Gray", "Purple"],
    ["Which Avenger fights with a bow and arrows?", "Hawkeye", "Black Widow", "Falcon", "War Machine"],
    ["What is Black Widow's real name?", "Natasha Romanoff", "Wanda Maximoff", "Carol Danvers", "Maria Hill"],
    ["What is Captain Marvel's real name?", "Carol Danvers", "Natasha Romanoff", "Hope van Dyne", "Pepper Potts"],
    ["What is the name of Thor's home world?", "Asgard", "Xandar", "Titan", "Vormir"],
    ["What does Thanos want to collect in his gauntlet?", "The Infinity Stones", "Vibranium", "The Tesseract only", "Pym Particles"],
    ["How many Infinity Stones are there?", "Six", "Five", "Seven", "Four"],
    ["Which Infinity Stone was inside the Tesseract?", "Space Stone", "Mind Stone", "Time Stone", "Soul Stone"],
    ["Which Infinity Stone was in Vision's forehead?", "Mind Stone", "Power Stone", "Reality Stone", "Space Stone"],
    ["Which Infinity Stone did Doctor Strange protect in his necklace?", "Time Stone", "Soul Stone", "Mind Stone", "Power Stone"],
    ["What is the name of Tony Stark's AI helper in the early Iron Man movies?", "JARVIS", "FRIDAY", "Ultron", "KAREN"],
    ["In The Avengers (2012), which city do the Avengers defend from the alien invasion?", "New York City", "London", "Los Angeles", "Chicago"],
    ["In Avengers: Endgame, how do the heroes travel back in time?", "Through the Quantum Realm", "With a time machine car", "With the Bifrost", "With a magic portal from Wakanda"],
    ["Who is Ant-Man in the first Ant-Man movie?", "Scott Lang", "Hank Pym", "Peter Quill", "Sam Wilson"],
    ["What does Star-Lord listen to on his cassette tape?", "Awesome Mix Vol. 1", "Hero Hits", "Galaxy Jams", "Space Songs"],
    ["Who is the villain who challenges T'Challa for the throne in Black Panther?", "Killmonger", "Ultron", "Red Skull", "Vulture"],
    ["Who built the evil robot Ultron?", "Tony Stark and Bruce Banner", "Hank Pym", "Thanos", "Shuri"],
    ["Which hero's name is Sam Wilson?", "Falcon", "Hawkeye", "War Machine", "Winter Soldier"],
  ] },
  starwars: { name: "Star Wars Movies", ico: "🌌", color: "#1e3a8a", qs: [
    ["Who is Luke Skywalker's father?", "Darth Vader", "Obi-Wan Kenobi", "Emperor Palpatine", "Han Solo"],
    ["What is the name of Han Solo's ship?", "Millennium Falcon", "Star Destroyer", "X-wing", "Slave I"],
    ["What kind of creature is Chewbacca?", "Wookiee", "Ewok", "Jawa", "Hutt"],
    ["What desert planet did Luke Skywalker grow up on?", "Tatooine", "Hoth", "Endor", "Naboo"],
    ["What is the name of the small green Jedi Master?", "Yoda", "Mace Windu", "Qui-Gon Jinn", "Plo Koon"],
    ["What color is Darth Vader's lightsaber?", "Red", "Blue", "Green", "Purple"],
    ["What color is Yoda's lightsaber?", "Green", "Red", "Blue", "Purple"],
    ["Which droid is short, blue and white, and beeps?", "R2-D2", "C-3PO", "BB-8", "K-2SO"],
    ["Which droid is gold and speaks many languages?", "C-3PO", "R2-D2", "BB-8", "IG-88"],
    ["What is the name of the ice planet in The Empire Strikes Back?", "Hoth", "Tatooine", "Dagobah", "Bespin"],
    ["On which forest moon do the Ewoks live?", "Endor", "Yavin 4", "Naboo", "Kashyyyk"],
    ["What is the giant space station that can destroy planets?", "The Death Star", "The Starkiller", "The Falcon", "The Executor"],
    ["What is the name of the swamp planet where Luke trains with Yoda?", "Dagobah", "Hoth", "Mustafar", "Kamino"],
    ["Which bounty hunter takes Han Solo away frozen in carbonite?", "Boba Fett", "Jango Fett", "Greedo", "Bossk"],
    ["What is the name of the big slug-like gangster on Tatooine?", "Jabba the Hutt", "Watto", "Greedo", "Max Rebo"],
    ["What is the round orange-and-white droid in The Force Awakens?", "BB-8", "R2-D2", "D-O", "Chopper"],
    ["Who are Kylo Ren's parents?", "Han Solo and Leia", "Luke and Rey", "Anakin and Padmé", "Finn and Rose"],
    ["What is the evil Emperor's name?", "Palpatine", "Snoke", "Dooku", "Tarkin"],
    ["What kind of lightsaber does Darth Maul use?", "A double-bladed red lightsaber", "A green lightsaber", "A blue lightsaber", "A white lightsaber"],
    ["Who was Obi-Wan Kenobi's Jedi Master?", "Qui-Gon Jinn", "Yoda", "Mace Windu", "Count Dooku"],
    ["What famous saying do the heroes tell each other?", "May the Force be with you", "Live long and prosper", "To infinity and beyond", "I'll be back"],
    ["Which planet was destroyed by the first Death Star?", "Alderaan", "Tatooine", "Hoth", "Coruscant"],
    ["What did Luke call Obi-Wan when he first met him?", "Ben", "Master Yoda", "Uncle Owen", "Captain"],
    ["On what planet was the clone army made?", "Kamino", "Geonosis", "Naboo", "Dagobah"],
    ["Who blew up the first Death Star?", "Luke Skywalker", "Han Solo", "Princess Leia", "Lando Calrissian"],
  ] },
  potter: { name: "Harry Potter Movies", ico: "🧙", color: "#7c2d12", qs: [
    ["What is the name of Harry's snowy owl?", "Hedwig", "Errol", "Pigwidgeon", "Fawkes"],
    ["Which platform does the Hogwarts Express leave from?", "Platform 9¾", "Platform 7½", "Platform 10", "Platform 3¼"],
    ["Which house is Harry sorted into?", "Gryffindor", "Slytherin", "Ravenclaw", "Hufflepuff"],
    ["Which house is Draco Malfoy in?", "Slytherin", "Gryffindor", "Hufflepuff", "Ravenclaw"],
    ["Which house is Luna Lovegood in?", "Ravenclaw", "Hufflepuff", "Gryffindor", "Slytherin"],
    ["What is Ron's last name?", "Weasley", "Granger", "Longbottom", "Malfoy"],
    ["What is Hermione's last name?", "Granger", "Weasley", "Lovegood", "Potter"],
    ["Who is the headmaster of Hogwarts for most of the movies?", "Albus Dumbledore", "Severus Snape", "Minerva McGonagall", "Horace Slughorn"],
    ["What sport do wizards play on broomsticks?", "Quidditch", "Gobstones", "Wizard chess", "Bludgerball"],
    ["Which small golden ball ends a Quidditch game when it's caught?", "The Golden Snitch", "The Quaffle", "The Bludger", "The Remembrall"],
    ["What shape is Harry's scar?", "A lightning bolt", "A star", "A circle", "An X"],
    ["What spell knocks the wand out of someone's hand?", "Expelliarmus", "Lumos", "Alohomora", "Accio"],
    ["What spell makes a feather float?", "Wingardium Leviosa", "Expecto Patronum", "Stupefy", "Reparo"],
    ["What is the name of Hagrid's giant three-headed dog?", "Fluffy", "Fang", "Norbert", "Buckbeak"],
    ["Who is the Potions teacher in the first movie?", "Severus Snape", "Remus Lupin", "Gilderoy Lockhart", "Quirinus Quirrell"],
    ["What is the name of the wizard bank run by goblins?", "Gringotts", "Ollivanders", "Honeydukes", "Azkaban"],
    ["What is the last name of the family Harry lives with on Privet Drive?", "Dursley", "Weasley", "Black", "Lupin"],
    ["What kind of creature is Dobby?", "A house-elf", "A goblin", "A troll", "A centaur"],
    ["What charm creates a Patronus to protect against Dementors?", "Expecto Patronum", "Expelliarmus", "Avada Kedavra", "Riddikulus"],
    ["What animal is Harry's Patronus?", "A stag", "A wolf", "An owl", "A lion"],
    ["What is the name of the wizard prison?", "Azkaban", "Gringotts", "Nurmengard", "The Burrow"],
    ["Who is Harry's godfather?", "Sirius Black", "Remus Lupin", "Arthur Weasley", "Rubeus Hagrid"],
    ["In which movie does Harry compete in the Triwizard Tournament?", "Goblet of Fire", "Chamber of Secrets", "Order of the Phoenix", "Half-Blood Prince"],
    ["What is the name of the Hippogriff that Harry rides?", "Buckbeak", "Fawkes", "Hedwig", "Aragog"],
    ["What is the name of the wizard village near Hogwarts?", "Hogsmeade", "Diagon Alley", "Godric's Hollow", "Little Whinging"],
  ] },
};
function playTrivia(topicKey) {
  if (!topicKey) return pickTriviaTopic();
  if (!arcadeStart("trivia")) return;
  const pay = GAME_PAY.trivia, T = TRIVIA[topicKey], N = 10, TIME = 15;
  GS = { i: 0, score: 0, earned: 0, qs: shuffle(T.qs).slice(0, N) };
  openGameScreen(`${T.ico} ${T.name} Trivia`, () => GS.done || confirm("Quit? You keep what you've won."));
  const ask = () => {
    if (GS.i >= N && GS.score === N && !GS.bonus) { GS.bonus = true; GS.earned = r2(GS.earned + payBucks(pay.perfect, "trivia")); confetti(120, "#ffc531"); }
    if (GS.i >= N) return arcadeEnd("trivia", { ico: T.ico, text: `${GS.score} of ${N} right!` }, GS.earned, [GS.score === N ? `PERFECT! +${pay.perfect} bonus 🏆` : GS.score >= 9 ? "True superfan! 🏆" : GS.score >= 6 ? "Nice job!" : "Time for a movie marathon? 🍿"], () => playTrivia(topicKey));
    const [q, right, ...wrong] = GS.qs[GS.i];
    const choices = shuffle([right, ...wrong]);
    const t0 = performance.now();
    gsStatus(`<span>${GS.i + 1}/${N}</span><span>✅ ${GS.score}</span><span>${coin} ${fmt(GS.earned)}</span>`);
    gsBody(`<div class="q-wrap">
      <div class="q-timer"><div id="q-timer-bar"></div><span id="q-timer-txt">${TIME}</span></div>
      <div class="q-text">${esc(q)}</div>
      <button class="btn btn-ghost read-btn" id="tv-read">🔊 Read it to me</button>
      <div class="q-choices">${choices.map((c, k) => `<button class="q-choice" data-k="${k}">${esc(c)}</button>`).join("")}</div>
    </div>`);
    $("tv-read").onclick = () => say(q + " " + choices.join(". "));
    let done = false;
    const timer = setInterval(() => {
      const left = Math.max(0, TIME * 1000 - (performance.now() - t0));
      if (!$("q-timer-bar")) return clearInterval(timer);
      $("q-timer-bar").style.width = (left / TIME / 10) + "%";
      $("q-timer-bar").classList.toggle("low", left < TIME * 250);
      $("q-timer-txt").textContent = Math.ceil(left / 1000);
      if (left <= 0) answer(-1);
    }, 100);
    GS.cleanup = () => clearInterval(timer);
    const answer = (k) => {
      if (done) return; done = true; clearInterval(timer);
      const btns = $("gs-body").querySelectorAll(".q-choice");
      const rk = choices.indexOf(right);
      btns[rk].classList.add("right");
      if (k === rk) {
        GS.score++;
        const speed = Math.max(0, 1 - (performance.now() - t0) / (TIME * 1000));
        const got = payBucks(pay.perRight + pay.speedBonus * speed, "trivia");
        GS.earned = r2(GS.earned + got); cha();
      } else { if (k >= 0) btns[k].classList.add("wrong"); beep(150, 0.25, "sawtooth", 0.05); }
      setTimeout(() => { GS.i++; ask(); }, 1300);
    };
    $("gs-body").querySelectorAll(".q-choice").forEach((b) => b.onclick = () => answer(+b.dataset.k));
  };
  ask();
}
function pickTriviaTopic() {
  const pay = GAME_PAY.trivia;
  openModal(`<h2>🎬 Movie Trivia</h2><div class="muted">10 questions, 15 seconds each. Faster answers pay more, and 10/10 pays a ${coin} ${pay.perfect} bonus. Costs 🎟️ ${pay.cost}.</div>
    <div class="trivia-topics">${Object.entries(TRIVIA).map(([k, t]) => `<button class="trivia-topic" data-t="${k}" style="--tc:${t.color}"><span>${t.ico}</span><b>${t.name}</b></button>`).join("")}</div>
    <div class="modal-actions"><button class="btn btn-ghost" id="tv-close">Back</button></div>`);
  $("gen-modal-box").querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { closeModals(); playTrivia(b.dataset.t); });
  $("tv-close").onclick = closeModals;
}
registerGame({ id: "trivia", name: "Movie Trivia", kind: "Arcade", ico: "🎬", desc: "Marvel, Star Wars or Harry Potter. How well do you know the movies?", play: () => playTrivia() });
