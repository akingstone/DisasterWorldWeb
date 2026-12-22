/* Programm abspielen: Ausführen, Einzelschritt, Pause. Dazu Nacht, Rückgängig und Auswertung. */
const Player = {

  results: {},      // letztes Ergebnis je Würfel im laufenden oder letzten Programm
  shown: -1,        // Roboter, zu dem diese Ergebnisse gehören
  running: false,   // Befehle laufen gerade automatisch
  timer: null,

  /* ---------- Knöpfe ---------- */
  run() {
    if (!this.startIfNeeded()) return;
    this.running = true;
    this.playNext();
  },

  singleStep() {
    if (this.startIfNeeded()) this.doStep();
  },

  pause() {
    this.stopTimer();
    Panels.log("Pause. Weiter mit „Ausführen“ oder „Einzelschritt“.");
    App.redraw();
  },

  undo() {
    this.stopTimer();
    const last = Game.events[Game.events.length - 1];
    const wasRunning = Boolean(Game.state.turn);
    Game.undo();
    // Das Programm liegt danach wieder im Raster und kann verbessert werden
    if (!wasRunning && last && last.type === "turn") {
      Game.active = last.robot;
      Game.programs[last.robot] = last.program.slice();
    }
    this.clearResults();
    Game.save();
    Panels.log(wasRunning ? "Zug abgebrochen." : "Letzten Schritt zurückgenommen.");
    App.redraw(false);
  },

  endDay() {
    const open = Engine.openTasks(Game.state).length;
    const problem = Game.send({ type: "endDay" });
    if (problem) return Panels.log(problem, "err");
    this.clearResults();
    Game.programs = Game.programs.map(() => []);
    Game.active = 0;
    Game.save();
    const { clock, day, status, rules } = Game.state;
    const clockText = rules.clockOn ? ` ${open} Aufgabe(n) offen: Die Uhr steht auf ${clock}.` : "";
    Panels.log(status === "lost" ? `Nacht.${clockText}` : `Nacht.${clockText} Tag ${day} beginnt, jeder Roboter bekommt ${Rules.energyPerDay} Energie.`);
    App.redraw();
    this.showEndIfOver();
  },

  finish() {
    const problem = Game.send({ type: "finish" });
    if (problem) return Panels.log(problem, "err");
    App.redraw();
    this.showEndIfOver();
  },

  suggest() {
    const { state, active } = Game;
    const waiting = (Game.mission().decisions || []).find((d) => d.first && !state.decisions[d.id]);
    if (waiting) return Panels.log(`Trefft zuerst die Entscheidung „${waiting.title}“.`, "err");
    const program = Planner.suggest(state, active);
    if (program.length === 0) return Panels.log("Dieser Roboter hat heute nichts mehr zu tun. Nehmt einen anderen.");
    ProgramView.replace(program);
    Panels.log(`Lösungsvorschlag für ${Game.hero().name} liegt im Raster.`);
  },

  /* ---------- Ausführen ---------- */

  /* Ergebnis: true, wenn ein Zug läuft */
  startIfNeeded() {
    clearTimeout(this.timer);
    if (Game.state.turn) return true;
    this.clearResults();
    const problem = Engine.startTurn(Game.state, Game.active, Game.program());
    if (problem) {
      Panels.log(problem, "err");
      return false;
    }
    this.shown = Game.active;
    Panels.log(`${Game.hero().name} fährt los (${Game.program().length} Würfel).`);
    return true;
  },

  playNext() {
    this.doStep();
    if (this.running) this.timer = setTimeout(() => this.playNext(), Game.settings.speed);
  },

  doStep() {
    const { state } = Game;
    MapView.showFocus(Game.robot());
    const result = Engine.stepTurn(state);
    this.results[result.index] = result;

    const { group, side } = Commands.info(result.code);
    const costText = result.cost ? ` <em>(−${result.cost} Energie)</em>` : "";
    Panels.log(`<strong>${group.name}: ${side.label}.</strong> ${result.msg}${costText}`, result.ok ? "ok" : "err", result.index + 1);

    if (!state.turn) this.turnIsOver();
    App.redraw();
  },

  turnIsOver() {
    this.stopTimer();
    MapView.hideFocus();
    Game.record({ type: "turn", robot: Game.active, program: Game.program().slice() });
    if (Game.state.status !== "playing") {
      this.timer = setTimeout(() => this.showEndIfOver(), 700);
      return;
    }
    const next = Game.state.robots.find((robot) => !robot.moved);
    if (next) {
      const name = Game.hero(next).name;
      Panels.log(`Jetzt ist ein anderer Roboter dran, zum Beispiel ${name}.`);
      this.timer = setTimeout(() => this.select(next.id), Math.max(700, Game.settings.speed));
    } else {
      Panels.log("Alle Roboter waren heute dran. Beendet den Tag 🌙 oder nehmt einen Zug zurück ↶.");
    }
  },

  /* Anderen Roboter auswählen */
  select(robotId) {
    clearTimeout(this.timer);
    if (Game.state.turn) return;
    Game.active = robotId;
    Game.selected = -1;
    Game.save();
    App.redraw(false);
  },

  stopTimer() {
    clearTimeout(this.timer);
    this.running = false;
  },

  clearResults() {
    this.results = {};
    this.shown = -1;
    MapView.hideFocus();
  },

  /* ---------- Auswertung ---------- */
  showEndIfOver() {
    if (Game.state.status === "playing") return;
    const gained = Game.saveResult();
    Panels.drawPoints();
    Panels.showResult(gained);
  },
};
