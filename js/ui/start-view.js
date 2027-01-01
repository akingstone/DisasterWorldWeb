/* Die Startseite: Intro und Charakterwahl. Sie erscheint vor dem ersten Spiel und über die Kapitelübersicht.
   Bilder: images/heroes/kim.jpg (Porträt) und kim-robot.jpg (Roboter), für die anderen genauso. */
const StartView = {

  team: [],           // Nummern der gewählten Held:innen in der Reihenfolge des Antippens
  introTimer: 0,

  /* Platzhalter, bis es ein Video gibt */
  scenes: [
    "Dr. Sinclair ruft euch in ihr Labor.",
    "Euer Auftrag: Baut die Welt da draußen wieder auf.",
    "Jeder Charakter bekommt einen eigenen Roboter.",
  ],
  sceneTime: 3500,    // Millisekunden pro Szene

  init() {
    $("introRobots").innerHTML = Heroes.map((hero) => `<img src="${this.image(hero, "-robot")}" alt="">`).join("");
    $("btnIntro").addEventListener("click", () => this.playIntro());
    $("btnIntroAgain").addEventListener("click", () => this.playIntro());
    $("btnIntroSkip").addEventListener("click", () => this.closeIntro());
    $("btnTeam").addEventListener("click", () => this.finish());
    // Ohne Team geht es nicht weiter. Beim zweiten Esc schließt Chrome trotz „cancel“, deshalb auch die Taste abfangen
    $("startDialog").addEventListener("cancel", (event) => event.preventDefault());
    $("startDialog").addEventListener("keydown", (event) => { if (event.key === "Escape") event.preventDefault(); });
  },

  show() {
    Player.stopTimer();
    stopSpeaking();
    this.team = Game.hasTeam() ? Game.team() : [];
    this.drawHeroes();
    this.drawTeam();
    this.showIntro(!SaveGame.load("seenIntro", false));
    $("chapterDialog").close();
    if (!$("startDialog").open) $("startDialog").showModal();
    $("startScroll").scrollTop = 0;
  },

  finish() {
    Game.setTeam(this.team);
    SettingsView.fillForm();
    this.closeIntro();
    $("startDialog").close();
    ChapterView.show();
  },

  image(hero, kind = "") {
    return `images/heroes/${hero.name.toLowerCase()}${kind}.jpg`;
  },

  /* ---------- Intro ---------- */
  showIntro(isOpen) {
    clearInterval(this.introTimer);
    $("intro").hidden = !isOpen;
    $("introAgain").hidden = isOpen;
    $("btnIntro").hidden = false;
    $("introText").textContent = "Euer Auftrag von der Professorin";
    $("introNote").textContent = "Hier kommt später das Intro-Video";
    $("introBar").style.width = "0";
  },

  playIntro() {
    this.showIntro(true);
    $("btnIntro").hidden = true;
    $("btnIntroSkip").focus();
    $("startScroll").scrollTop = 0;
    const start = Date.now();
    const draw = () => {
      const time = Date.now() - start;
      const scene = Math.floor(time / this.sceneTime);
      if (scene >= this.scenes.length) return this.closeIntro();
      $("introText").textContent = this.scenes[scene];
      $("introNote").textContent = `Szene ${scene + 1} von ${this.scenes.length}`;
      $("introBar").style.width = `${(100 * time) / (this.sceneTime * this.scenes.length)}%`;
    };
    draw();
    this.introTimer = setInterval(draw, 100);
  },

  closeIntro() {
    this.showIntro(false);
    SaveGame.save("seenIntro", true);
  },

  /* ---------- Charaktere ---------- */
  drawHeroes() {
    $("heroCards").innerHTML = "";
    Heroes.forEach((hero, nr) => {
      const card = createElement("article", { class: "hero", style: `--c:${hero.color}` }, $("heroCards"));
      const pick = createElement("button", {
        class: "hero-pick",
        html: `<span class="hero-picture"><img src="${this.image(hero)}" alt=""><span class="hero-tick" aria-hidden="true"></span></span>
               <span class="hero-info"><span class="hero-name">${hero.name}</span>${this.abilities(hero)}</span>`,
      }, card);
      pick.addEventListener("click", () => this.toggle(nr));
      createElement("button", { class: "hero-bio", text: "Biografie lesen", "aria-label": `Biografie von ${hero.name} lesen` }, card)
        .addEventListener("click", () => this.showBiography(hero));
    });
  },

  /* Kostenlose Würfel und besondere Bewegung, mit denselben Zeichen und Farben wie die Code-Würfel */
  abilities({ free, moves, moveIcon, color }) {
    if (!Game.settings.rules.abilities) return "";
    const row = (dice, text) => `<span class="ability"><span class="ability-dice" aria-hidden="true">${dice}</span>${text}</span>`;
    const die = (icon, background) => `<b style="--g:${background}">${icon}</b>`;
    const rows = free.map((names) => {
      const sides = Commands.codes(names).map((code) => Commands.info(code));
      return row(sides.map(({ group, side }) => die(side.icon, group.color)).join(""), sides.map(({ side }) => side.label).join(" "));
    });
    if (moves) rows.push(row(die(moveIcon, color), moves[0].toUpperCase() + moves.slice(1)));
    return rows.join("");
  },

  toggle(nr) {
    if (this.team.includes(nr)) this.team = this.team.filter((other) => other !== nr);
    else if (this.team.length < Rules.maxRobots) this.team = [...this.team, nr];
    this.drawTeam();
  },

  /* Häkchen auf den Karten und die Leiste unten */
  drawTeam() {
    document.querySelectorAll("#heroCards .hero").forEach((card, nr) => {
      const isChosen = this.team.includes(nr);
      card.classList.toggle("chosen", isChosen);
      card.querySelector(".hero-pick").setAttribute("aria-pressed", isChosen);
    });
    $("teamFaces").innerHTML = this.faces(this.team, Rules.maxRobots);
    const missing = Rules.minRobots - this.team.length;
    $("teamText").textContent = missing > 0 ? `Wählt noch ${missing}`
      : this.team.length < Rules.maxRobots ? `${this.team.length} sind dabei. Mehr geht auch.` : "Alle sind dabei.";
    $("btnTeam").disabled = missing > 0;
  },

  /* Runde Bilder des Teams, freie Plätze gestrichelt */
  faces(team, places = team.length) {
    return Array.from({ length: places }, (_, place) => {
      const hero = Heroes[team[place]];
      return hero ? `<span class="face" style="--c:${hero.color}"><img src="${this.image(hero)}" alt=""></span>` : `<span class="face free"></span>`;
    }).join("");
  },

  showBiography(hero) {
    $("bioDialog").style.setProperty("--c", hero.color);
    $("bioPictures").innerHTML = ["", "-robot"].map((kind) => `<img src="${this.image(hero, kind)}" alt="">`).join("");
    $("bioName").textContent = hero.name;
    $("bioText").innerHTML = "";
    const text = Biographies[hero.name].trim() || "Die Biografie folgt noch.";
    for (const part of text.split(/\n\s*\n/)) createElement("p", { text: part }, $("bioText"));
    $("bioAbilities").innerHTML = this.abilities(hero);
    $("bioDialog").showModal();
    $("bioDialog").scrollTop = 0;
  },
};
