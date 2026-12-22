/* Spiellogik ohne Oberfläche.

   Der Spielzustand (state) besteht nur aus einfachen Daten. Man kann ihn mit JSON.stringify()
   speichern oder verschicken. Verändert wird er nur durch Ereignisse:

     { type: "turn",   robot: 0, program: ["1.1", "3.3"] }     ein Roboter führt sein Programm aus
     { type: "base",   robot: 0, at: "D6" }                    Startfeld wählen (Kapitel 4)
     { type: "decide", id: "triage", value: "H4", reason: "…" } Entscheidung ohne Würfel
     { type: "endDay" }                                        Nacht: Uhr und Energie
     { type: "finish" }                                        Mission mit offenen Aufgaben beenden

   Gleicher Anfang + gleiche Ereignisse = gleicher Spielzustand, auch beim 12-seitigen Würfel.
   Darauf können später Mehrspieler, 3D-Karte und AR aufbauen. */
const Engine = {

  directions: ["N", "E", "S", "W"],
  directionNames: { N: "Norden", E: "Osten", S: "Süden", W: "Westen" },
  /* Ein Schritt in jede Richtung: [Spalten, Zeilen] */
  offsets: { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] },

  maxSteps: 2000,        // Sicherung gegen riesige verschachtelte Schleifen

  /* ---------- Neues Spiel ----------
     options: { missionId, robots: [Nummern aus Heroes], seed, rules, clock } */
  createState(options) {
    const mission = Missions.byId(options.missionId);
    const rules = { ...Rules.defaults, ...options.rules };
    const count = options.robots.length;
    const base = GameMap.chapters[mission.chapter].bases[0];
    const state = {
      missionId: mission.id,
      rules,
      random: options.seed || 1,        // Zustand des Zufallsgenerators
      day: 1,
      clock: options.clock || 0,
      status: "playing",                // playing, won, ended (mit offenen Aufgaben) oder lost
      robots: options.robots.map((hero, id) => ({
        id, hero, base, at: base, facing: GameMap.startFacing,
        energy: Rules.startEnergy(rules, count),
        load: [],                       // was der Roboter trägt, zum Beispiel ["rohr"]
        moved: false,                   // war heute schon dran
        commands: 0,                    // ausgeführte Befehle in dieser Mission
        usedAbility: false,
        trail: [base],
      })),
      obstacles: this.lastingObstacles(mission),
      cleared: [],                      // geräumte Felder
      items: [],                        // gefundene Dinge, die auf der Karte liegen
      delivered: {},                    // "F6:rohr" → wie viele wurden hierher gebracht
      placed: {},                       // "F6:rohr" → wie viele liegen hier noch bereit
      stock: {},                        // Gruppenvorrat
      built: [],                        // { id, at }
      decisions: {},
      tasks: {},                        // "1.1" → erledigt?
      turn: null,                       // laufender Zug
    };
    const setup = mission.setup(count, () => this.randomNumber(state));
    state.sources = setup.sources || [];
    state.targets = setup.targets || [];
    state.markers = setup.markers || [];
    state.searches = setup.searches || [];
    state.builds = setup.builds || [];
    // Hindernisse der Mission ersetzen die bleibenden auf demselben Feld
    const extraObstacles = setup.obstacles || [];
    state.obstacles = state.obstacles.filter((o) => !extraObstacles.some((e) => e.at === o.at)).concat(extraObstacles);
    state.extra = setup.extra || {};    // Besonderheiten einer Mission, zum Beispiel das Kartenpaar
    // In Kapitel 2 dürfen Marker offen liegen, dann reicht eine Sequenz.
    if (mission.chapter === 2 && rules.openMarkers) {
      for (const marker of state.markers) if (marker.mayBeOpen) marker.open = true;
    }
    this.checkTasks(state);
    return state;
  },

  lastingObstacles(mission) {
    return GameMap.lastingObstacles
      .filter((o) => o.from <= mission.nr && mission.nr <= o.until)
      .map(({ at, kind }) => ({ at, kind }))
      .filter(({ at }) => {
        const { x, y } = GameMap.toPosition(at);
        return GameMap.isInChapter(x, y, mission.chapter);
      });
  },

  mission(state) {
    return Missions.byId(state.missionId);
  },

  copy(state) {
    return JSON.parse(JSON.stringify(state));
  },

  /* Zufallszahl von 0 bis unter 1. Der Zustand steht im Spielzustand, deshalb ist alles wiederholbar. */
  randomNumber(state) {
    state.random = (state.random + 0x6d2b79f5) | 0;
    let t = state.random;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },

  /* ---------- Ereignisse ----------
     Ergebnis: null oder ein Text, warum das Ereignis nicht möglich ist */
  apply(state, event) {
    if (state.status !== "playing") return "Die Mission ist schon beendet.";
    if (state.turn && event.type !== "turn") return "Ein Roboter ist noch unterwegs.";
    if (event.type === "turn") {
      const problem = this.startTurn(state, event.robot, event.program);
      if (problem) return problem;
      while (state.turn) this.stepTurn(state);
      return null;
    }
    if (event.type === "base") return this.chooseBase(state, event);
    if (event.type === "decide") return this.decide(state, event);
    if (event.type === "endDay") return this.endDay(state);
    if (event.type === "finish") return this.finish(state);
    return "Unbekanntes Ereignis.";
  },

  /* Spielzustand aus Anfang und Ereignissen neu berechnen */
  replay(options, events) {
    const state = this.createState(options);
    for (const event of events) this.apply(state, event);
    return state;
  },

  chooseBase(state, { robot, at }) {
    const figure = state.robots[robot];
    if (!figure || !GameMap.chapters[this.mission(state).chapter].bases.includes(at)) return "Das ist kein Startfeld.";
    if (figure.moved || state.day > 1) return "Der Roboter ist schon losgefahren.";
    Object.assign(figure, { base: at, at, trail: [at] });
    return null;
  },

  decide(state, { id, value, reason }) {
    const decision = (this.mission(state).decisions || []).find((d) => d.id === id);
    if (!decision) return "Diese Entscheidung gibt es hier nicht.";
    if (decision.needsReason && !(reason || "").trim()) return "Begründet eure Entscheidung in einem Satz.";
    const problem = decision.check ? decision.check(state, value) : null;
    if (problem) return problem;
    state.decisions[id] = { value, reason: reason || "" };
    this.checkTasks(state);
    return null;
  },

  /* Nacht: Jede offene Aufgabe stellt die Uhr 1 Stunde vor, danach gibt es neue Energie. */
  endDay(state) {
    this.advanceClock(state, this.openTasks(state).length);
    if (state.status === "lost") return null;
    state.day++;
    for (const robot of state.robots) {
      robot.moved = false;
      robot.energy = Math.min(Rules.maxEnergy, robot.energy + Rules.energyPerDay);
      robot.trail = [robot.at];
    }
    return null;
  },

  finish(state) {
    this.advanceClock(state, this.openTasks(state).length);
    if (state.status !== "lost") state.status = "ended";
    return null;
  },

  advanceClock(state, hours) {
    if (!state.rules.clockOn) return;
    state.clock = Math.min(Rules.midnight, state.clock + hours);
    if (state.clock >= Rules.midnight) state.status = "lost";
  },

  openTasks(state) {
    return this.mission(state).tasks.filter((task) => !state.tasks[task.id]);
  },

  updateTasks(state) {
    for (const task of this.mission(state).tasks) state.tasks[task.id] = Boolean(task.done(state));
  },

  /* Gewonnen ist erst, wenn der laufende Zug zu Ende ist */
  checkTasks(state) {
    this.updateTasks(state);
    if (this.openTasks(state).length === 0) state.status = "won";
  },

  /* ---------- Ein Zug: Programm eines Roboters ---------- */
  startTurn(state, robotId, program) {
    const robot = state.robots[robotId];
    if (state.status !== "playing") return "Die Mission ist schon beendet.";
    if (state.turn) return "Ein Roboter ist noch unterwegs.";
    if (!robot) return "Diesen Roboter gibt es nicht.";
    if (robot.moved) return "Dieser Roboter war heute schon dran.";
    if (!Array.isArray(program) || program.length === 0) return "Das Programm ist leer.";
    if (!program.every((code) => Commands.exists(code) && Commands.info(code).group.chapter <= this.mission(state).chapter)) {
      return "Das Programm enthält Würfel, die es in diesem Kapitel noch nicht gibt.";
    }
    if (state.rules.maxDice && program.length > state.rules.maxDice) return `Höchstens ${state.rules.maxDice} Würfel sind erlaubt.`;
    const { error } = Commands.findBlocks(program);
    if (error) return error;
    robot.trail = [robot.at];
    state.turn = {
      robot: robotId, program: program.slice(),
      next: 0,            // Stelle des nächsten Würfels
      loops: [],          // offene Schleifen: { start, left }
      found: null,        // Ergebnis des letzten Scans: true, false oder null (noch kein Scan)
      steps: 0,
    };
    return null;
  },

  /* Führt genau einen Würfel aus. Ergebnis: { index, code, ok, msg, cost, outage } */
  stepTurn(state) {
    const { turn } = state;
    const robot = state.robots[turn.robot];
    const index = turn.next;
    const code = turn.program[index];
    const group = Number(code[0]);
    turn.next++;
    turn.steps++;

    let result;
    if (turn.steps > this.maxSteps) result = { ok: false, msg: "Das Programm läuft zu lange und wird beendet.", outage: true };
    else if (group >= 5) result = this.control(state, robot, index, code);
    else result = this.pay(state, robot, Rules.energyCost(code, state.rules, Heroes[robot.hero])) || this.act(state, robot, code);

    this.updateTasks(state);
    if (turn.next >= turn.program.length || result.outage) this.endTurn(state, robot);
    return { cost: 0, ...result, index, code };
  },

  /* Zieht Energie ab. Reicht sie nicht, gibt es einen Stromausfall und das Programm bricht ab. */
  pay(state, robot, cost) {
    if (cost <= robot.energy) {
      robot.energy -= cost;
      return null;
    }
    this.advanceClock(state, 1);
    return {
      ok: false, outage: true,
      msg: `Stromausfall! Der Befehl braucht ${cost} Energie, übrig ist ${robot.energy}. Das Programm bricht ab` +
        `${state.rules.clockOn ? " und die Uhr rückt 1 Stunde vor" : ""}.`,
    };
  },

  act(state, robot, code) {
    const [group, side] = code.split(".").map(Number);
    const hero = Heroes[robot.hero];
    robot.commands++;
    let result;
    if (group === 1) result = this.move(state, robot, side);
    else if (group === 2) result = Actions.scan(state, robot, side);
    else if (group === 3) result = Actions.collect(state, robot, side);
    else result = Actions.build(state, robot, side);
    if (result.ok && state.rules.abilities && hero.free === code) robot.usedAbility = true;
    return { ...result, cost: Rules.energyCost(code, state.rules, hero) };
  },

  /* ---------- Bedingungen und Schleifen ---------- */
  control(state, robot, index, code) {
    const { turn } = state;
    const { blocks } = Commands.findBlocks(turn.program);

    if (code === "5.1") {
      if (turn.found) return this.success("Ja, der letzte Scan hat etwas gefunden. Weiter im Wenn-Teil.");
      const { otherwise, end } = blocks[index];
      turn.next = (otherwise >= 0 ? otherwise : end) + 1;
      const text = turn.found === null ? "Es wurde noch nichts gescannt." : "Nein, der letzte Scan hat nichts gefunden.";
      return this.success(`${text} ${otherwise >= 0 ? "Weiter bei „Sonst“." : "Weiter nach „Ende Wenn“."}`);
    }
    if (code === "5.2") {
      // Hierher kommt nur, wer den Wenn-Teil ausgeführt hat: „Sonst“ überspringen
      const block = Object.values(blocks).find((b) => b.otherwise === index);
      turn.next = block.end + 1;
      return this.success("Der Sonst-Teil wird übersprungen.");
    }
    if (code === "5.3") return this.success("Die Bedingung ist zu Ende.");

    if (code !== "6.1") {
      const times = Number(code[2]);
      turn.loops.push({ start: index + 1, left: times - 1 });
      return this.success(`Die Schleife beginnt: ${times} Durchläufe.`);
    }
    const loop = turn.loops[turn.loops.length - 1];
    if (loop.left === 0) {
      turn.loops.pop();
      return this.success("Die Schleife ist zu Ende.");
    }
    const outage = this.pay(state, robot, state.rules.loopCost);
    if (outage) return outage;
    loop.left--;
    turn.next = loop.start;
    return { ...this.success(`Nächster Durchlauf, danach noch ${loop.left}.`), cost: state.rules.loopCost };
  },

  endTurn(state, robot) {
    this.land(state, robot);
    robot.moved = true;
    state.turn = null;
    if (state.status === "playing") this.checkTasks(state);
  },

  success(msg) { return { ok: true, msg }; },
  fail(msg) { return { ok: false, msg }; },

  /* ---------- Gruppe 1: Bewegung ---------- */
  move(state, robot, side) {
    if (side === 2) return this.turnRobot(robot, -1, "Dreht nach links");
    if (side === 3) return this.turnRobot(robot, 1, "Dreht nach rechts");
    if (side === 5) return this.turnRobot(robot, 2, "Dreht sich um");
    if (side === 6) return this.returnToBase(robot);
    return this.drive(state, robot, side === 4 ? 2 : 1);
  },

  turnRobot(robot, quarterTurns, text) {
    robot.facing = this.directions[(this.directions.indexOf(robot.facing) + quarterTurns + 4) % 4];
    return this.success(`${text}, Blick nach ${this.directionNames[robot.facing]}.`);
  },

  returnToBase(robot) {
    robot.at = robot.base;
    robot.facing = GameMap.startFacing;
    robot.trail.push(robot.at);
    return this.success(`Fährt zurück zur Basis (${robot.base}).`);
  },

  drive(state, robot, distance) {
    for (let moved = 0; moved < distance; moved++) {
      const front = this.fieldInFront(robot);
      const problem = this.whyBlocked(state, robot, front);
      if (problem) {
        return this.fail(`Weg blockiert: Vor dem Roboter liegt ${problem}. ` +
          `${moved ? `Nur ${moved} Feld gefahren, ` : ""}der Roboter bleibt auf ${robot.at}.`);
      }
      if (this.needsAbility(state, front)) robot.usedAbility = true;
      robot.at = front;
      robot.trail.push(front);
    }
    const place = GameMap.placeAt(robot.at, this.mission(state));
    return this.success(`Fährt ${distance === 2 ? "zwei Felder" : "ein Feld"} nach ` +
      `${this.directionNames[robot.facing]} auf ${robot.at}${place ? ` (${place.name})` : ""}.`);
  },

  /* Feldname vor dem Roboter, "" außerhalb der Karte */
  fieldInFront(robot) {
    const { x, y } = GameMap.toPosition(robot.at);
    const [dx, dy] = this.offsets[robot.facing];
    return GameMap.toField(x + dx, y + dy);
  },

  obstacleAt(state, field) {
    return state.obstacles.find((obstacle) => obstacle.at === field);
  },

  /* Grund, warum dieser Roboter ein Feld nicht betreten darf, oder null */
  whyBlocked(state, robot, field) {
    if (!field) return "der Rand der Karte";
    const { x, y } = GameMap.toPosition(field);
    if (!GameMap.isInChapter(x, y, this.mission(state).chapter)) return "der Rand der Karte";
    const hero = state.rules.abilities ? Heroes[robot.hero] : {};
    if (hero.flies) return null;
    const terrain = GameMap.terrainAt(x, y);
    if ("BFM".includes(terrain) && !(hero.enters || "").includes(terrain)) return `${GameMap.terrainNames[terrain]} auf ${field}`;
    const obstacle = this.obstacleAt(state, field);
    return obstacle ? `${GameMap.obstacleNames[obstacle.kind]} auf ${field}` : null;
  },

  /* Kann man dieses Feld nur mit einer Fähigkeit betreten? */
  needsAbility(state, field) {
    const { x, y } = GameMap.toPosition(field);
    return "BFM".includes(GameMap.terrainAt(x, y)) || Boolean(this.obstacleAt(state, field));
  },

  /* Kim landet nur auf freien Feldern: sonst zurück zum letzten freien Feld. */
  land(state, robot) {
    if (!state.rules.abilities || !Heroes[robot.hero].flies) return;
    const free = robot.trail.filter((field) => !this.needsAbility(state, field));
    robot.at = free[free.length - 1] || robot.base;
  },
};
