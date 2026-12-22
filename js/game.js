/* Der gemeinsame Stand des Spiels. Alle UI-Dateien lesen dieses Objekt.

   Gespeichert werden nur der Anfang (options) und die Liste der Ereignisse (events).
   Der Spielzustand (state) lässt sich daraus jederzeit neu berechnen, siehe engine.js.
   So funktioniert auch „Zug zurücknehmen“. */
const Game = {

  options: null,       // { missionId, robots, seed, rules, clock }
  events: [],
  state: null,

  active: 0,           // Roboter, der gerade programmiert wird
  programs: [],        // ein Programm je Roboter, zum Beispiel [["1.4", "3.3"], []]
  selected: -1,        // ausgewählter Würfel im Programm, -1 = keiner

  settings: {
    rules: { ...Rules.defaults, ...SaveGame.load("rules2", {}) },
    heroes: SaveGame.load("heroes", [0, 1, 2, 3, 4, 5]),
    speed: SaveGame.load("speed", 600),   // Millisekunden pro Befehl
    speak: SaveGame.load("speak", false),
    grid: SaveGame.load("grid", true),
  },

  /* ---------- Mission starten und laden ---------- */
  start(missionId, robotCount, seed = 1 + Math.floor(Math.random() * 1e9)) {
    const { chapter } = Missions.byId(missionId);
    this.options = {
      missionId,
      robots: this.settings.heroes.slice(0, robotCount),
      seed,
      rules: { ...this.settings.rules },
      clock: this.chapterClocks()[chapter] || 0,
    };
    this.events = [];
    this.state = Engine.createState(this.options);
    this.active = 0;
    this.selected = -1;
    this.programs = this.options.robots.map(() => []);
    this.save();
  },

  restart(sameSituation = true) {
    this.start(this.state.missionId, this.state.robots.length, sameSituation ? this.options.seed : undefined);
  },

  load() {
    const saved = SaveGame.load("game", null);
    try {
      this.state = Engine.replay(saved.options, saved.events);
      Object.assign(this, saved);
    } catch {
      this.start("m00", Rules.minRobots);      // noch kein (passender) Spielstand
    }
  },

  save() {
    const { options, events, programs, active } = this;
    SaveGame.save("game", { options, events, programs, active });
  },

  /* ---------- Ereignisse ---------- */

  /* Ergebnis: null oder ein Text, warum es nicht geht */
  send(event) {
    const problem = Engine.apply(this.state, event);
    if (!problem) this.record(event);
    return problem;
  },

  record(event) {
    this.events.push(event);
    this.save();
  },

  /* Bricht den laufenden Zug ab oder nimmt das letzte Ereignis zurück */
  undo() {
    if (!this.state.turn) this.events.pop();
    this.state = Engine.replay(this.options, this.events);
    this.save();
  },

  /* ---------- Nachschlagen ---------- */
  mission() { return Missions.byId(this.options.missionId); },
  robot() { return this.state.robots[this.active]; },
  hero(robot = this.robot()) { return Heroes[robot.hero]; },
  program() { return this.programs[this.active]; },

  /* So viel Energie braucht das Programm höchstens (Wenn- und Sonst-Teil zählen beide) */
  programCost() {
    const { rules } = this.state;
    let cost = 0;
    const loops = [];
    const times = () => loops.reduce((product, n) => product * n, 1);
    for (const code of this.program()) {
      if (code === "6.1") {
        const count = loops.pop() || 1;
        cost += (count - 1) * times() * rules.loopCost;
      } else if (code[0] === "6") loops.push(Number(code[2]));
      else cost += Rules.energyCost(code, rules, this.hero()) * times();
    }
    return cost;
  },

  /* ---------- Fortschritt über mehrere Missionen ---------- */

  /* Die Uhr läuft über ein ganzes Kapitel weiter: { Kapitel: Stunde } */
  chapterClocks() { return SaveGame.load("clocks", {}); },

  setChapterClock(hour) {
    SaveGame.save("clocks", { ...this.chapterClocks(), [this.mission().chapter]: hour });
  },

  /* 1 Punkt je gelöster Aufgabe. Gezählt wird das beste Ergebnis je Mission: { m01: 3 } */
  results() { return SaveGame.load("results", {}); },

  points() { return Object.values(this.results()).reduce((sum, n) => sum + n, 0); },

  /* Ergebnis: neu gewonnene Punkte */
  saveResult() {
    const solved = this.mission().tasks.length - Engine.openTasks(this.state).length;
    const before = this.results()[this.state.missionId] || 0;
    if (solved > before) SaveGame.save("results", { ...this.results(), [this.state.missionId]: solved });
    if (this.state.status !== "lost") this.setChapterClock(this.state.clock);
    return Math.max(0, solved - before);
  },
};
