/* Der gemeinsame Stand des Spiels. Alle UI-Dateien lesen dieses Objekt.

   Jedes Kapitel ist ein eigenes, abgeschlossenes Spiel mit eigenem Spielstand (run):
     { chapter, missions: [ids], heroes, rules, clock, status, results: [je Mission ein Ergebnis], game }
     status: playing, done (geschafft) oder lost (Mitternacht)
   Dazu kommen zwei Spielstände, die für kein Kapitel zählen:
     "tutorial"  die Übungen vor einem Kapitel, next nennt dieses Kapitel
     "test"      eine einzelne Mission zum Ausprobieren

   Von der laufenden Mission (game) werden nur der Anfang (options) und die Ereignisse (events) gespeichert.
   Der Spielzustand (state) lässt sich daraus jederzeit neu berechnen, siehe engine.js.
   Zurücknehmen kann man nichts, damit die Katastrophen-Uhr zählt. */
const Game = {

  runs: SaveGame.load("runs5", {}),   // runs5: Spielstände der alten Karte passen nicht mehr
  key: SaveGame.load("run", ""),      // Kapitelnummer, "tutorial" oder "test"
  state: null,
  selected: -1,                       // ausgewählter Würfel im Programm, -1 = keiner

  settings: {
    rules: { ...Rules.defaults, ...SaveGame.load("rules5", {}) },
    heroes: SaveGame.load("heroes", [0, 1, 2, 3, 4, 5]),
    speed: SaveGame.load("speed", 600),   // Millisekunden pro Befehl
    readMissions: SaveGame.load("readMissions", true),     // jede neue Mission vorlesen
    robotCount: Math.max(Rules.minRobots, SaveGame.load("robotCount", Rules.minRobots)),   // gilt für alle Kapitel, die neu beginnen
    grid: SaveGame.load("grid", true),
  },

  /* ---------- Spielstände ---------- */
  get run() { return this.runs[this.key]; },
  get events() { return this.run.game.events; },
  get programs() { return this.run.game.programs; },       // ein Programm je Roboter
  get active() { return this.run.game.active; },           // Roboter, der gerade programmiert wird
  set active(robotId) { this.run.game.active = robotId; },
  isTest() { return this.key === "test"; },
  isTutorial() { return this.key === "tutorial"; },

  /* Beim Öffnen der Seite. Ergebnis: false, wenn es noch keinen Spielstand gab */
  load() {
    delete this.runs["0"];             // früher war das Tutorial ein eigenes Kapitel 0
    if (this.open(this.key)) return true;
    this.startTest("t1");              // nur damit hinter der Kapitelübersicht schon eine Karte liegt
    return false;
  },

  /* Spielstand öffnen. Ein laufender Zug wird dabei zu Ende gerechnet. */
  open(key) {
    try {
      const { game, status, results } = this.runs[key];
      const isOld = game.options.version !== Rules.version;
      this.key = String(key);
      this.selected = -1;
      if (isOld && status === "playing") {      // Die Regeln sind neu: Die laufende Mission beginnt von vorn
        this.startMission();
        return true;
      }
      this.state = Engine.replay(game.options, game.events);
      if (isOld) this.state.status = results[results.length - 1].status;
      this.settle();
      return true;
    } catch {
      return false;      // noch kein (passender) Spielstand
    }
  },

  startChapter(chapterNr) {
    delete this.runs.tutorial;
    this.newRun(String(chapterNr), chapterNr, Missions.inChapter(chapterNr).map((mission) => mission.id));
  },

  /* Die Übungen vor einem Kapitel. Danach beginnt das Kapitel selbst, siehe App.goOn */
  startTutorial(chapterNr) {
    this.newRun("tutorial", 0, Missions.chapter(chapterNr).tutorials, this.settings.robotCount, chapterNr);
  },

  startTest(missionId, robotCount) {
    this.newRun("test", Missions.byId(missionId).chapter, [missionId], robotCount);
  },

  setRobotCount(count) {
    this.settings.robotCount = count;
    SaveGame.save("robotCount", count);
  },

  /* Regeln und Figuren gelten für das ganze Kapitel */
  newRun(key, chapter, missions, robotCount = this.settings.robotCount, next = null) {
    const rules = { ...this.settings.rules };
    if (chapter === 0) Object.assign(rules, { clockOn: false, hintCost: 0 });     // im Tutorial darf man üben
    this.key = key;
    this.runs[key] = { chapter, next, missions, heroes: this.settings.heroes.slice(0, robotCount), rules, clock: 0, status: "playing", results: [], game: null };
    this.startMission();
  },

  /* Die nächste Mission des Kapitels. Die Uhr läuft weiter. */
  startMission() {
    const { run } = this;
    const options = {
      missionId: run.missions[run.results.length],
      robots: run.heroes,
      seed: 1 + Math.floor(Math.random() * 1e9),
      rules: run.rules,
      clock: run.clock,
      version: Rules.version,
    };
    run.game = { options, events: [], programs: run.heroes.map(() => []), active: 0 };
    this.state = Engine.createState(options);
    this.selected = -1;
    this.save();
  },

  save() {
    SaveGame.save("runs5", this.runs);
    SaveGame.save("run", this.key);
  },

  /* ---------- Ereignisse ---------- */

  /* Ergebnis: null oder ein Text, warum es nicht geht */
  send(event) {
    const problem = Engine.apply(this.state, event);
    if (!problem) {
      this.events.push(event);
      this.settle();
    }
    return problem;
  },

  /* Der Zug wird schon beim Start gespeichert. Neu laden macht ihn also nicht ungeschehen. */
  startTurn() {
    const program = this.program().slice();
    const problem = Engine.startTurn(this.state, this.active, program);
    if (!problem) {
      this.events.push({ type: "turn", robot: this.active, program });
      this.save();
    }
    return problem;
  },

  /* Ist die Mission vorbei? Dann das Ergebnis einmal festhalten. */
  settle() {
    const { run, state } = this;
    const isNew = run.missions[run.results.length] === state.missionId;
    if (state.status !== "playing" && isNew) {
      run.results.push({
        id: state.missionId, status: state.status, days: state.day,
        solved: this.mission().tasks.length - Engine.openTasks(state).length, tasks: this.mission().tasks.length,
        hours: state.clock - run.clock, ...state.stats,
        robots: state.robots.map((robot) => ({ ...robot.stats })),
      });
      run.clock = state.clock;
      if (state.status === "lost") run.status = "lost";
      else if (run.results.length === run.missions.length) run.status = "done";
    }
    this.save();
  },

  /* ---------- Nachschlagen ---------- */
  mission() { return Missions.byId(this.state.missionId); },
  robot() { return this.state.robots[this.active]; },
  hero(robot = this.robot()) { return Heroes[robot.hero]; },
  program() { return this.programs[this.active]; },

  /* Hat dieser Roboter den Lösungsvorschlag schon bezahlt, und danach ist nichts passiert? */
  isHintPaid() {
    const last = this.events[this.events.length - 1];
    return Boolean(last) && last.type === "hint" && last.robot === this.active;
  },

  /* 1 Punkt je gelöster Aufgabe in diesem Kapitel */
  points(run = this.run) { return run.results.reduce((sum, result) => sum + result.solved, 0); },

  /* So viel Energie braucht das Programm höchstens (Dann- und Sonst-Teil zählen beide) */
  programCost() {
    const program = this.program();
    const { size } = Commands.parse(program);
    const loops = [];
    let cost = 0;
    for (let index = 0; index < program.length; index += size[index]) {
      const code = program[index];
      const { times } = Commands.info(code).side;
      if (times) loops.push(times);
      else if (Commands.key(code) === "schleifenende") loops.pop();
      else {
        const object = size[index] === 2 ? program[index + 1] : null;
        cost += Rules.energyCost(code, this.state.rules, this.hero(), object) * loops.reduce((product, n) => product * n, 1);
      }
    }
    return cost;
  },
};
