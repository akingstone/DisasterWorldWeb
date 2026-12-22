/* Auswahl von Mission und Roboterzahl in der Kopfzeile, dazu das Fenster „Einstellungen“. */
const SettingsView = {

  /* Regel → Eingabefeld */
  ruleSelects: { startEnergy: "setEnergy", scanCost: "setScanCost", loopCost: "setLoopCost", maxDice: "setMaxDice" },
  ruleChecks: { clockOn: "setClock", openMarkers: "setOpenMarkers", abilities: "setAbilities" },

  init() {
    this.initPicks();
    this.fillForm();
    for (const id of [...Object.values(this.ruleSelects), ...Object.values(this.ruleChecks)]) {
      $(id).addEventListener("change", () => this.applyRules());
    }
    for (const id of ["setSpeed", "setSpeak", "setGrid"]) $(id).addEventListener("change", () => this.applyDisplay());
    $("btnResetClock").addEventListener("click", () => {
      SaveGame.save("clocks", {});
      App.restart();
    });
    $("btnResetPoints").addEventListener("click", () => {
      SaveGame.save("results", {});
      Panels.drawPoints();
      this.drawPicks();
    });
  },

  /* ---------- Kopfzeile ---------- */
  initPicks() {
    for (const chapter of GameMap.chapters) {
      const group = createElement("optgroup", { label: chapter.nr ? `Kapitel ${chapter.nr}: ${chapter.title}` : chapter.title }, $("missionPick"));
      Missions.list.filter((mission) => mission.chapter === chapter.nr)
        .forEach((mission) => createElement("option", { value: mission.id }, group));
    }
    for (let n = Rules.minRobots; n <= Rules.maxRobots; n++) createElement("option", { value: n, text: n }, $("robotCount"));
    $("missionPick").addEventListener("change", () => App.startMission($("missionPick").value, Game.state.robots.length));
    $("robotCount").addEventListener("change", () => App.startMission(Game.state.missionId, Number($("robotCount").value)));
  },

  drawPicks() {
    const results = Game.results();
    for (const option of $("missionPick").querySelectorAll("option")) {
      const mission = Missions.byId(option.value);
      const solved = results[mission.id] || 0;
      const mark = solved === mission.tasks.length ? " ✓" : solved ? ` (${solved}/${mission.tasks.length})` : "";
      option.textContent = `${mission.nr}. ${mission.title}${mark}`;
    }
    $("missionPick").value = Game.state.missionId;
    $("robotCount").value = String(Game.state.robots.length);
  },

  /* ---------- Einstellungen ---------- */
  fillForm() {
    const { rules, speed, speak, grid } = Game.settings;
    for (const [rule, id] of Object.entries(this.ruleSelects)) $(id).value = String(rules[rule]);
    for (const [rule, id] of Object.entries(this.ruleChecks)) $(id).checked = rules[rule];
    $("setSpeed").value = String(this.invertSpeed(speed));
    $("setSpeak").checked = speak;
    $("setGrid").checked = grid;
    this.drawHeroPicks();
  },

  /* Welche Figur steuert welchen Roboter? Schon vergebene Figuren werden getauscht. */
  drawHeroPicks() {
    const { heroes } = Game.settings;
    $("heroPicks").innerHTML = "";
    heroes.forEach((heroNr, place) => {
      const label = createElement("label", { class: "setting", text: `Roboter ${place + 1}` }, $("heroPicks"));
      const select = createElement("select", {}, label);
      Heroes.forEach((hero, nr) => createElement("option", { value: nr, text: `${hero.name} (${hero.ability})` }, select));
      select.value = String(heroNr);
      select.addEventListener("change", () => {
        const chosen = Number(select.value);
        heroes[heroes.indexOf(chosen)] = heroNr;
        heroes[place] = chosen;
        SaveGame.save("heroes", heroes);
        this.drawHeroPicks();
        App.restart();
      });
    });
  },

  applyRules() {
    const { rules } = Game.settings;
    for (const [rule, id] of Object.entries(this.ruleSelects)) rules[rule] = Number($(id).value);
    for (const [rule, id] of Object.entries(this.ruleChecks)) rules[rule] = $(id).checked;
    SaveGame.save("rules2", rules);
    App.restart();
  },

  /* Der Regler zeigt Tempo (rechts = schnell), gespeichert wird die Wartezeit. */
  invertSpeed(value) {
    return 1750 - value;
  },

  applyDisplay() {
    const { settings } = Game;
    settings.speed = this.invertSpeed(Number($("setSpeed").value));
    settings.speak = $("setSpeak").checked;
    settings.grid = $("setGrid").checked;
    SaveGame.save("speed", settings.speed);
    SaveGame.save("speak", settings.speak);
    SaveGame.save("grid", settings.grid);
    MapView.drawMap();
    App.redraw(false);
  },
};
