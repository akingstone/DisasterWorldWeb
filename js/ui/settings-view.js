/* Das Fenster „Einstellungen“: Regeln, Figuren, Anzeige und das Testen einzelner Missionen. */
const SettingsView = {

  /* Regel → Eingabefeld */
  ruleSelects: { startEnergy: "setEnergy", scanCost: "setScanCost", hintCost: "setHintCost", hintMax: "setHintMax", maxDice: "setMaxDice" },
  ruleChecks: { clockOn: "setClock", clockPerTask: "setClockPerTask", openMarkers: "setOpenMarkers", abilities: "setAbilities" },

  init() {
    this.fillForm();
    this.initTest();
    for (const id of [...Object.values(this.ruleSelects), ...Object.values(this.ruleChecks)]) {
      $(id).addEventListener("change", () => this.applyRules());
    }
    this.initReset();
    for (const id of ["setSpeed", "setReadMissions", "setGrid"]) $(id).addEventListener("change", () => this.applyDisplay());
  },

  fillForm() {
    const { rules, speed, readMissions, grid } = Game.settings;
    for (const [rule, id] of Object.entries(this.ruleSelects)) $(id).value = String(rules[rule]);
    for (const [rule, id] of Object.entries(this.ruleChecks)) $(id).checked = rules[rule];
    $("setSpeed").value = String(this.invertSpeed(speed));
    $("setReadMissions").checked = readMissions;
    $("setGrid").checked = grid;
    this.drawHeroPicks();
  },

  /* Einzelne Mission ausprobieren. Das zählt für kein Kapitel. */
  initTest() {
    for (const chapter of [{ nr: 0 }, ...Missions.chapters]) {
      const group = createElement("optgroup", { label: chapter.nr ? `Kapitel ${chapter.nr}: ${chapter.title}` : "Tutorial" }, $("testMission"));
      for (const mission of Missions.inChapter(chapter.nr)) {
        createElement("option", { value: mission.id, text: `${Missions.label(mission)} ${mission.title}` }, group);
      }
    }
    for (let n = Rules.minRobots; n <= Rules.maxRobots; n++) createElement("option", { value: n, text: `${n} Roboter` }, $("testRobots"));
    $("testRobots").value = String(Game.settings.robotCount);
    for (const { id, icon, name, hour } of Disasters.list) createElement("option", { value: id, text: `${icon} ${name} (${hour} Uhr)` }, $("testDisaster"));
    $("btnTest").addEventListener("click", () => {
      Game.startTest($("testMission").value, Number($("testRobots").value), $("testDisaster").value || null);
      $("settingsDialog").close();
      App.beginMission();
    });
  },

  /* Welche Figur steuert welchen Roboter? Schon vergebene Figuren werden getauscht. */
  drawHeroPicks() {
    const { heroes } = Game.settings;
    $("heroPicks").innerHTML = "";
    heroes.forEach((heroNr, place) => {
      const label = createElement("label", { class: "setting", text: `Roboter ${place + 1}` }, $("heroPicks"));
      const select = createElement("select", {}, label);
      Heroes.forEach((hero, nr) => createElement("option", { value: nr, text: `${hero.name} (${Panels.abilityText(hero)})` }, select));
      select.value = String(heroNr);
      select.addEventListener("change", () => {
        const chosen = Number(select.value);
        heroes[heroes.indexOf(chosen)] = heroNr;
        heroes[place] = chosen;
        SaveGame.save("heroes", heroes);
        this.drawHeroPicks();
      });
    });
  },

  applyRules() {
    const { rules } = Game.settings;
    for (const [rule, id] of Object.entries(this.ruleSelects)) rules[rule] = Number($(id).value);
    for (const [rule, id] of Object.entries(this.ruleChecks)) rules[rule] = $(id).checked;
    SaveGame.save("rules6", rules);
  },

  /* Das ganze Spiel auf Anfang: Spielstände, Statistik, Roboterzahl, Regeln, Figuren und Anzeige.
     Das lässt sich nicht zurücknehmen, deshalb fragt der Knopf nach. */
  initReset() {
    const ask = (isAsking) => {
      $("btnReset").hidden = isAsking;
      $("resetQuestion").hidden = !isAsking;
    };
    $("btnReset").addEventListener("click", () => {
      ask(true);
      $("btnResetNo").focus();
    });
    $("btnResetNo").addEventListener("click", () => ask(false));
    $("settingsDialog").addEventListener("close", () => ask(false));
    $("btnResetYes").addEventListener("click", () => {
      SaveGame.clear();
      location.reload();
    });
  },

  /* Der Regler zeigt Tempo (rechts = schnell), gespeichert wird die Wartezeit. */
  invertSpeed(value) {
    return 1750 - value;
  },

  applyDisplay() {
    const { settings } = Game;
    settings.speed = this.invertSpeed(Number($("setSpeed").value));
    settings.readMissions = $("setReadMissions").checked;
    settings.grid = $("setGrid").checked;
    SaveGame.save("speed", settings.speed);
    SaveGame.save("readMissions", settings.readMissions);
    SaveGame.save("grid", settings.grid);
    MapView.drawMap();
    App.redraw(false);
  },
};
