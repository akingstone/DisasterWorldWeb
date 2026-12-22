/* Programm abspielen: Ausführen, Einzelschritt, Pause und Auswertung am Ende. */
const Player = {

  state: null,      // Spielzustand aus der Engine
  index: 0,         // nächster Befehl im Programm
  results: [],      // Ergebnis jedes ausgeführten Befehls
  started: false,   // ein Versuch läuft, auch während einer Pause
  running: false,   // Befehle laufen gerade automatisch
  timer: null,

  /* ---------- Knöpfe ---------- */
  run() {
    this.startIfNeeded();
    this.running = true;
    this.playNext();
  },

  singleStep() {
    this.startIfNeeded();
    this.doStep();
  },

  pause() {
    this.stopTimer();
    Panels.log("Pause. Weiter mit „Ausführen“ oder „Einzelschritt“.");
    ProgramView.drawProgram();
  },

  backToBase() {
    this.reset();
    ProgramView.drawProgram();
    Panels.clearLog();
    Panels.log("Tag: Der Roboter steht auf der Basis. Plant euer Programm!");
  },

  /* ---------- Versuch starten und beenden ---------- */
  startIfNeeded() {
    if (this.started) {
      clearTimeout(this.timer);
      return;
    }
    const hero = Game.hero();
    this.reset();
    this.started = true;
    Panels.clearLog();
    Panels.log(`Nacht: ${hero.robot} von ${hero.name} führt das Programm aus (${Game.program.length} Würfel).`);
  },

  /* Alles zurück auf Anfang: Roboter auf der Basis, volle Energie */
  reset() {
    this.stopTimer();
    this.state = Engine.createState(Game.settings.rules);
    this.index = 0;
    this.results = [];
    this.started = false;
    MapView.hideFocus();
    this.redraw(false);
  },

  /* Das Programm wurde geändert: laufenden oder fertigen Versuch verwerfen */
  cancel() {
    const wasStarted = this.started;
    if (wasStarted || this.results.length > 0) this.reset();
    if (wasStarted) Panels.log("Programm geändert. Der Roboter steht wieder auf der Basis.");
  },

  stopTimer() {
    clearTimeout(this.timer);
    this.running = false;
  },

  /* ---------- Ausführen ---------- */
  playNext() {
    this.doStep();
    if (this.running) this.timer = setTimeout(() => this.playNext(), Game.settings.speed);
  },

  doStep() {
    if (this.index >= Game.program.length) {
      this.finish();
      return;
    }
    const code = Game.program[this.index];
    const { group, side } = Commands.info(code);
    MapView.showFocus(this.state, code);

    const result = Engine.step(this.state, code, Game.settings.rules);
    this.results[this.index] = result;
    this.index++;

    const costText = result.cost ? ` <em>(−${result.cost} Energie)</em>` : "";
    Panels.log(`<strong>${code} ${group.name}: ${side.label}.</strong> ${result.msg}${costText}`, result.ok ? "ok" : "err", this.index);
    this.redraw();

    if (this.index >= Game.program.length) {
      this.running = false;
      this.timer = setTimeout(() => this.finish(), Math.min(Game.settings.speed, 700));
    }
    ProgramView.drawProgram();
  },

  redraw(animate = true) {
    MapView.drawState(this.state);
    MapView.placeRobot(this.state, animate);
    Panels.drawEnergy(this.state.energy);
    Panels.drawMission(Game.mission.check(this.state));
  },

  /* ---------- Auswertung ---------- */
  finish() {
    if (!this.started) return;
    this.stopTimer();
    this.started = false;
    MapView.hideFocus();
    ProgramView.drawProgram();

    const { mission, program } = Game;
    const done = mission.check(this.state);
    const openTasks = mission.tasks.filter((task) => !done[task.id]);
    const errors = this.results.filter((result) => !result.ok).length;

    if (openTasks.length > 0) {
      Panels.log("Nicht alle Aufgaben erledigt. Programm verbessern und nochmal ausführen.", "err");
      Panels.showFailure({ openTasks, errors });
      return;
    }
    const bonus = program.length <= mission.bonus.maxDice;
    const gainedPoints = this.rewardOnce(mission);
    Panels.log(`Mission geschafft!${bonus ? " Mit Bonus-Stern." : ""}`, "ok");
    Panels.showSuccess({ gainedPoints, bonus, errors });
  },

  /* Punkte gibt es pro Mission nur beim ersten Mal. */
  rewardOnce(mission) {
    const key = `solved_${mission.id}`;
    if (SaveGame.load(key, false)) return 0;
    Game.points += mission.reward.points;
    SaveGame.save(key, true);
    SaveGame.save("points", Game.points);
    Panels.drawPoints();
    return mission.reward.points;
  },
};
