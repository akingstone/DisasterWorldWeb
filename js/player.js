/* Programm abspielen: Ausführen, Einzelschritt, Pause. Dazu Nacht, Lösungsvorschlag und Missionsende. */
const Player = {

  results: {},      // letztes Ergebnis je Befehl im laufenden oder letzten Programm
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

  endDay() {
    const hours = Engine.nightHours(Game.state);
    const bonus = Game.state.robots.filter((robot) => robot.bonus > 0).map((robot) => `${Game.hero(robot).name} +${robot.bonus}`);
    const problem = Game.send({ type: "endDay" });
    if (problem) return Panels.log(problem, "err");
    this.clearResults();
    Game.programs.forEach((program) => { program.length = 0; });
    Game.active = 0;
    Game.save();
    const { clock, day, status, rules } = Game.state;
    const clockText = rules.clockOn ? ` Die Uhr rückt ${hours} Stunde(n) vor und steht auf ${clock}.` : "";
    Panels.log(status === "lost" ? `Nacht.${clockText}` : `Nacht.${clockText} Tag ${day} beginnt, jeder Roboter bekommt ${Rules.energyPerDay} Energie.${bonus.length ? ` Für gesparte Würfel gibt es mehr: ${bonus.join(", ")}.` : ""}`);
    App.redraw();
    this.showEndIfOver();
    this.showDisaster();
  },

  /* Morgens: Ist eine Katastrophe ausgebrochen? */
  showDisaster() {
    const { disaster, status } = Game.state;
    if (!disaster || status !== "playing") return;
    const { icon, name } = Disasters.byId(disaster.id);
    Panels.log(`${icon} <strong>${name}!</strong> ${Disasters.text(Game.state)}`, "err");
    Panels.showDisaster();
  },

  finish() {
    const problem = Game.send({ type: "finish" });
    if (problem) return Panels.log(problem, "err");
    App.redraw();
    this.showEndIfOver();
  },

  /* Das Suchen dauert bis zu ein paar Sekunden, und so lange kann die Seite nicht reagieren.
     Das Wartefenster sperrt alle Klicks. Es muss erst gezeichnet sein, bevor die Suche beginnt,
     und bleibt danach noch kurz offen, damit wartende Klicks nicht auf den Knöpfen darunter landen. */
  suggestAndWait() {
    clearTimeout(this.timer);
    $("waitDialog").showModal();
    setTimeout(() => {
      try {
        this.suggest();
      } finally {
        setTimeout(() => $("waitDialog").close(), 100);
      }
    }, 60);
  },

  /* Kostet den Roboter Energie. Solange danach nichts passiert, ist derselbe Vorschlag noch einmal kostenlos. */
  suggest() {
    const { state, active } = Game;
    const waiting = (Game.mission().decisions || []).find((d) => d.first && !state.decisions[d.id]);
    if (waiting) return Panels.log(`Trefft zuerst die Entscheidung „${waiting.title}“.`, "err");
    const isPaid = Game.isHintPaid();
    const trial = Engine.copy(state);
    const problem = isPaid ? null : Engine.apply(trial, { type: "hint", robot: active });
    if (problem) return Panels.log(problem, "err");
    const program = Planner.suggest(trial, active);
    if (program.length === 0 && Planner.holdsBack(state)) {
      return Panels.log("Die Stadt-KI will den Rest erst morgen erledigen. Das kostet nichts. Mit einer eigenen Idee schafft ihr es vielleicht heute noch.");
    }
    if (program.length === 0 && state.rules.maxDice) {
      return Panels.log(`Mit höchstens ${state.rules.maxDice} Würfeln finde ich für diesen Roboter gerade nichts. Das kostet nichts.`);
    }
    if (program.length === 0) return Panels.log("Dieser Roboter kann gerade nichts Sinnvolles tun. Nehmt zuerst einen anderen. Das kostet nichts.");
    const cost = isPaid ? 0 : Rules.hintPrice(state);
    if (!isPaid) Game.send({ type: "hint", robot: active });
    ProgramView.replace(program);
    Panels.log(`Lösungsvorschlag für ${Game.hero().name} liegt im Raster.${cost ? ` <em>(−${cost} Energie)</em>` : ""}`);
    App.redraw(false);
  },

  /* ---------- Ausführen ---------- */

  /* Ergebnis: true, wenn ein Zug läuft */
  startIfNeeded() {
    clearTimeout(this.timer);
    if (Game.state.turn) return true;
    this.clearResults();
    const problem = Game.startTurn();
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
    const code = state.turn.program[state.turn.next];
    const isQuestion = Commands.key(code) === "wenn";                      // „Wenn Prüfen …“: Es zählt, wohin geprüft wird
    MapView.showFocus(Actions.targetOf(state, Game.robot(), Commands.key(isQuestion ? state.turn.program[state.turn.next + 1] : code)));
    const result = Engine.stepTurn(state);
    this.results[result.index] = result;

    const names = Game.program().slice(result.index, result.index + result.size).map((code) => Commands.info(code).side.label);
    const costText = result.cost ? ` <em>(−${result.cost} Energie)</em>` : "";
    Panels.log(`<strong>${names.join(" ")}.</strong> ${result.msg}${costText}`, result.ok ? "ok" : "err", result.index + 1);

    if (!state.turn) this.turnIsOver();
    App.redraw();
  },

  turnIsOver() {
    this.stopTimer();
    MapView.hideFocus();
    Game.settle();
    if (Game.state.status !== "playing") {
      this.timer = setTimeout(() => this.showEndIfOver(), 700);
      return;
    }
    const next = Game.state.robots.find((robot) => !robot.moved);
    if (next) {
      Panels.log(`Jetzt ist ein anderer Roboter dran, zum Beispiel ${Game.hero(next).name}.`);
      this.timer = setTimeout(() => this.select(next.id), Math.max(700, Game.settings.speed));
    } else {
      Panels.log("Alle Roboter waren heute dran. Beendet den Tag 🌙.");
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

  showEndIfOver() {
    if (Game.state.status !== "playing") Panels.showResult();
  },
};
