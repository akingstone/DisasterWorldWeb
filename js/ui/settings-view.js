/* Einstellungen: Formular füllen, Änderungen übernehmen und speichern. */
const SettingsView = {

  init() {
    this.initHeroes();
    this.fillForm();
    for (const id of ["setMaxDice", "setScanCost", "setEnergy", "setSpeed", "setSpeak", "setGrid"]) {
      $(id).addEventListener("change", () => this.apply());
    }
  },

  initHeroes() {
    Heroes.forEach((hero, index) => {
      createElement("option", { value: index, text: `${hero.name} (${hero.robot})` }, $("hero"));
    });
    $("hero").value = String(Game.settings.hero);
    $("hero").addEventListener("change", () => {
      Game.settings.hero = Number($("hero").value);
      SaveGame.save("hero", Game.settings.hero);
      Player.redraw(false);
    });
  },

  /* Der Regler zeigt Tempo (rechts = schnell), gespeichert wird die Wartezeit. */
  invertSpeed(value) {
    return 1850 - value;
  },

  fillForm() {
    const { rules, speed, speak, grid } = Game.settings;
    $("setMaxDice").value = String(rules.maxDice);
    $("setScanCost").value = String(rules.scanCost);
    $("setEnergy").value = String(rules.startEnergy);
    $("setSpeed").value = String(this.invertSpeed(speed));
    $("setSpeak").checked = speak;
    $("setGrid").checked = grid;
  },

  apply() {
    const { settings } = Game;
    // Nur diese drei Werte speichern. Alle anderen Regeln kommen immer aus rules.js.
    const chosen = {
      maxDice: Number($("setMaxDice").value),
      scanCost: Number($("setScanCost").value),
      startEnergy: Number($("setEnergy").value),
    };
    Object.assign(settings.rules, chosen);
    settings.speed = this.invertSpeed(Number($("setSpeed").value));
    settings.speak = $("setSpeak").checked;
    settings.grid = $("setGrid").checked;
    SaveGame.save("rules", chosen);
    SaveGame.save("speed", settings.speed);
    SaveGame.save("speak", settings.speak);
    SaveGame.save("grid", settings.grid);

    MapView.drawMap();
    Player.reset();
    ProgramView.drawDice();
    ProgramView.drawProgram();
  },
};
