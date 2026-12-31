/* Spiellogik ohne Oberfläche.

   Der Spielzustand (state) besteht nur aus einfachen Daten. Man kann ihn mit JSON.stringify()
   speichern oder verschicken. Verändert wird er nur durch Ereignisse:

     { type: "turn",   robot: 0, program: ["1.1", "4.1"] }     ein Roboter führt sein Programm aus
     { type: "base",   robot: 0, at: "C4" }                    Startfeld wählen (Kapitel 4)
     { type: "decide", id: "triage", value: "B2", reason: "…" } Entscheidung ohne Würfel
     { type: "hint",   robot: 0 }                              Lösungsvorschlag bezahlen (wird jedes Mal teurer)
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
     options: { missionId, robots: [Nummern aus Heroes], seed, rules, clock, bonus: [zusätzliche Energie je Roboter],
                 disaster: Katastrophe am ersten Tag, siehe disasters.js } */
  createState(options) {
    const mission = Missions.byId(options.missionId);
    const rules = { ...Rules.defaults, ...options.rules };
    if (rules.maxDice === Rules.diceByChapter) rules.maxDice = (Missions.chapter(mission.chapter) || {}).maxDice || 0;      // Tutorial: keine Grenze
    const count = options.robots.length;
    const base = GameMap.areas[mission.area].bases[0];
    const state = {
      missionId: mission.id,
      rules,
      random: options.seed || 1,        // Zustand des Zufallsgenerators
      day: 1,
      clock: options.clock || 0,
      status: "playing",                // playing, won, ended (mit offenen Aufgaben) oder lost
      robots: options.robots.map((hero, id) => ({
        id, hero, base, at: base, facing: GameMap.startFacing,
        energy: Math.min(Rules.maxEnergy, Rules.startEnergy(rules, count) + ((options.bonus || [])[id] || 0)),
        load: [],                       // was der Roboter trägt, zum Beispiel ["rohr"]
        moved: false,                   // war heute schon dran
        commands: 0,                    // ausgeführte Befehle in dieser Mission
        counts: {},                     // für die Teamregeln: "take:rohr" → wie oft schon
        stats: { actions: 0, energy: 0, fields: 0, dice: 0 },
        usedAbility: false,
        hinted: false,                  // hat heute einen Lösungsvorschlag bekommen
        savedDice: 0,                   // heute mit Schleifen gespart
        bonus: 0,                       // dafür gibt es morgen so viel Energie mehr
        trail: [base],
      })),
      obstacles: this.lastingObstacles(mission),
      cleared: {},                      // geräumte Felder: "A2" → Nummer des Roboters
      items: [],                        // gefundene Dinge, die auf der Karte liegen
      delivered: {},                    // "C2:rohr" → wie viele wurden hierher gebracht
      placed: {},                       // "C2:rohr" → [Nummern der Roboter, die das gebracht haben], noch nicht verbaut
      stock: {},                        // Gruppenvorrat
      built: [],                        // { id, at }
      decisions: {},
      disaster: null,                   // Katastrophe von heute, siehe disasters.js
      nextDisaster: options.disaster || null,
      tasks: {},                        // "1.1" → erledigt?
      turn: null,                       // laufender Zug
      stats: {
        hints: 0, outages: 0,
        loopDice: 0, plainDice: 0,      // Würfel in allen Schleifen, und so viele wären es ohne Schleifen
        savedEnergy: 0,                 // so viel hätten die übersprungenen Teile von Bedingungen gekostet
      },
    };
    state.amounts = MissionTools.amounts(mission, count);     // Mengen für diese Gruppengröße
    const setup = mission.setup(state.amounts, () => this.randomNumber(state), count);
    state.sources = setup.sources || [];
    state.targets = setup.targets || [];
    state.markers = setup.markers || [];
    state.searches = setup.searches || [];
    state.builds = (setup.builds || []).filter((b) => b.max !== 0);        // Menge 0: gibt es erst mit mehr Robotern
    state.limits = setup.limits || [];  // Teamregeln: so viel darf jeder Roboter höchstens
    // Hindernisse der Mission ersetzen die bleibenden auf demselben Feld
    const extraObstacles = setup.obstacles || [];
    state.obstacles = state.obstacles.filter((o) => !extraObstacles.some((e) => e.at === o.at)).concat(extraObstacles);
    state.extra = setup.extra || {};    // Besonderheiten einer Mission, zum Beispiel das Kartenpaar
    // In Kapitel 2 dürfen Marker offen liegen, dann reicht eine Sequenz.
    if (mission.chapter === 2 && rules.openMarkers) {
      for (const marker of state.markers) if (marker.mayBeOpen) marker.open = true;
    }
    Disasters.startDay(state);
    this.checkTasks(state);
    return state;
  },

  lastingObstacles(mission) {
    return GameMap.lastingObstacles
      .filter((o) => o.from <= mission.nr && mission.nr <= o.until)
      .map(({ at, kind }) => ({ at, kind }))
      .filter(({ at }) => {
        const { x, y } = GameMap.toPosition(at);
        return GameMap.isInArea(x, y, mission.area);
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
    if (event.type === "hint") return this.payHint(state, event.robot);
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
    if (!figure || !GameMap.areas[this.mission(state).area].bases.includes(at)) return "Das ist kein Startfeld.";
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
    if (decision.apply) decision.apply(state, value);      // manche Entscheidungen verändern die Mission
    this.checkTasks(state);
    return null;
  },

  /* Ein Lösungsvorschlag kostet den Roboter Energie. Den Vorschlag selbst sucht planner.js. */
  payHint(state, robotId) {
    const robot = state.robots[robotId];
    if (!robot || robot.moved) return "Dieser Roboter war heute schon dran.";
    const cost = Rules.hintPrice(state);
    if (robot.energy < cost) return `Ein Lösungsvorschlag kostet ${cost} Energie. So viel hat der Roboter nicht mehr.`;
    this.spend(robot, cost);
    robot.hinted = true;
    state.stats.hints++;
    return null;
  },

  /* Nacht: Offene Aufgaben stellen die Uhr vor, danach gibt es neue Energie, die Teamregeln beginnen von vorn,
     und am Morgen bricht vielleicht eine Katastrophe aus. */
  endDay(state) {
    this.advanceClock(state, this.nightHours(state));
    if (state.status === "lost") return null;
    state.day++;
    for (const robot of state.robots) {
      robot.moved = false;
      robot.energy = Math.min(Rules.maxEnergy, robot.energy + Rules.energyPerDay + robot.bonus);
      Object.assign(robot, { hinted: false, savedDice: 0, bonus: 0 });
      robot.trail = [robot.at];
    }
    Actions.forgetTeamwork(state);
    Disasters.startDay(state);
    return null;
  },

  finish(state) {
    this.advanceClock(state, this.openTasks(state).length);
    if (state.status !== "lost") state.status = "ended";
    return null;
  },

  nightHours(state) {
    const open = this.openTasks(state).length;
    return state.rules.clockPerTask ? open : Math.min(1, open);
  },

  advanceClock(state, hours) {
    if (!state.rules.clockOn) return;
    const before = state.clock;
    state.clock = Math.min(Rules.midnight, before + hours);
    Disasters.announce(state, before, state.clock);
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
    const allowed = Missions.diceGroups(this.mission(state));
    if (!program.every((code) => Commands.exists(code) && allowed.includes(Commands.info(code).group))) {
      return "Das Programm enthält Würfel, die es in dieser Mission noch nicht gibt.";
    }
    if (state.rules.maxDice && program.length > state.rules.maxDice) return `Höchstens ${state.rules.maxDice} Würfel sind erlaubt.`;
    const { error } = Commands.parse(program);
    if (error) return error;
    robot.trail = [robot.at];
    robot.stats.dice += program.length;
    state.turn = {
      robot: robotId, program: program.slice(),
      next: 0,            // Stelle des nächsten Würfels
      loops: [],          // offene Schleifen: { start, left, useful, rounds }, siehe countLoop
      found: null,        // Ergebnis des letzten Scans: true, false oder null (noch kein Scan)
      steps: 0,
    };
    return null;
  },

  /* Führt genau einen Befehl aus. Er besteht aus 1 bis 6 Würfeln (size), „Wenn“ zum Beispiel reicht bis „Dann“.
     Ergebnis: { index, size, code, ok, msg, cost, outage } */
  stepTurn(state) {
    const { turn } = state;
    const robot = state.robots[turn.robot];
    const index = turn.next;
    const code = turn.program[index];
    const type = Commands.type(code);
    const { size, blocks } = Commands.parse(turn.program);
    turn.next += size[index];
    turn.steps++;

    let result;
    if (turn.steps > this.maxSteps) result = { ok: false, msg: "Das Programm läuft zu lange und wird beendet.", outage: true };
    else if (type === "condition") result = this.condition(state, robot, index, size[index], blocks);
    else if (type === "loop") result = this.loop(state, index);
    else result = this.act(state, robot, code, type === "action" ? turn.program[index + 1] : null);

    this.updateTasks(state);
    if (turn.next >= turn.program.length || result.outage) this.endTurn(state, robot);
    return { cost: 0, ...result, index, size: size[index], code };
  },

  spend(robot, cost) {
    robot.energy -= cost;
    robot.stats.energy += cost;
  },

  /* Reicht die Energie nicht, gibt es einen Stromausfall und das Programm bricht ab. */
  outage(state, robot, cost) {
    this.advanceClock(state, 1);
    state.stats.outages++;
    return {
      ok: false, outage: true,
      msg: `Stromausfall! Der Befehl braucht ${cost} Energie, übrig ist ${robot.energy}. Das Programm bricht ab` +
        `${state.rules.clockOn ? " und die Uhr rückt 1 Stunde vor" : ""}.`,
    };
  },

  /* object = der Was-Würfel hinter einer Aktion */
  act(state, robot, code, object) {
    const key = Commands.key(code);
    const type = Commands.type(code);
    const hero = Heroes[robot.hero];
    const cost = Rules.energyCost(code, state.rules, hero, object);
    if (cost > robot.energy) return this.outage(state, robot, cost);
    this.spend(robot, cost);
    robot.commands++;

    let result;
    if (type === "move") result = this.move(state, robot, key);
    else if (type === "action") result = Actions[key](state, robot, Commands.key(object));
    else result = Actions.build(state, robot, key);

    if (result.ok && type !== "move") robot.stats.actions++;
    if (result.ok && type !== "move" && !result.again && state.turn.loops.length > 0) state.turn.loops[0].useful = true;
    if (result.ok && state.rules.abilities && Rules.isFree(hero, key, object)) robot.usedAbility = true;
    return { ...result, cost };
  },

  /* ---------- Bedingungen und Schleifen ---------- */
  condition(state, robot, index, size, blocks) {
    const { turn } = state;
    const key = Commands.key(turn.program[index]);

    if (key === "wenn") {
      const question = turn.program.slice(index, index + size);
      const check = this.checkIn(question);
      const result = check ? this.act(state, robot, ...check) : this.success(turn.found === null ? "Es wurde noch nichts geprüft oder gescannt."
        : `Beim letzten Prüfen oder Scannen wurde ${turn.found ? "etwas" : "nichts"} gefunden.`);
      if (result.outage) return result;
      const negated = question.some((code) => Commands.key(code) === "nicht");
      const { otherwise, end } = blocks[index];
      let place = "bei „Dann“";
      if (Boolean(turn.found) === negated) {
        this.countSkipped(state, index + size, otherwise >= 0 ? otherwise : end);
        turn.next = (otherwise >= 0 ? otherwise : end) + 1;
        place = otherwise >= 0 ? "bei „Sonst“" : "nach „Ende“";
      }
      return { ...result, msg: `${result.msg} Weiter ${place}.` };
    }
    if (key === "sonst") {
      // Hierher kommt nur, wer den Dann-Teil ausgeführt hat: „Sonst“ überspringen
      const block = Object.values(blocks).find((b) => b.otherwise === index);
      this.countSkipped(state, index + 1, block.end);
      turn.next = block.end + 1;
      return this.success("Der Sonst-Teil wird übersprungen.");
    }
    return this.success("Die Bedingung ist zu Ende.");
  },

  /* Das Prüfen oder Scannen in der Frage hinter „Wenn“: [Aktions-Würfel, Was-Würfel] oder null */
  checkIn(question) {
    return question.length > 1 && Commands.type(question[1]) === "action" ? question.slice(1, 3) : null;
  },

  /* Für die Auswertung: So viel Energie hätte der übersprungene Teil gekostet */
  countSkipped(state, from, to) {
    if (state.turn.found === null) return;
    const hero = Heroes[state.robots[state.turn.robot].hero];
    state.stats.savedEnergy += this.programCost(state.turn.program.slice(from, to), state.rules, hero);
  },

  /* So viel Energie braucht ein Programm höchstens (Dann- und Sonst-Teil zählen beide) */
  programCost(program, rules, hero) {
    return this.sumCommands(program, (code, size, index) => {
      const command = program.slice(index, index + size);
      const [action, object] = (Commands.key(code) === "wenn" && this.checkIn(command)) || command;
      return Rules.energyCost(action, rules, hero, object);
    });
  },

  /* Zählt value(code, size, index) für jeden Befehl zusammen, in Schleifen so oft, wie sie sich wiederholen */
  sumCommands(program, value) {
    const { size } = Commands.parse(program);
    const loops = [];
    let sum = 0;
    for (let index = 0; index < program.length; index += size[index]) {
      const { times } = Commands.info(program[index]).side;
      if (times) loops.push(times);
      else if (Commands.key(program[index]) === "schleifenende") loops.pop();
      else sum += value(program[index], size[index], index) * loops.reduce((product, n) => product * n, 1);
    }
    return sum;
  },

  /* Für die Auswertung: Wie viele Würfel wären es ohne diese Schleife?
     Es zählen nur Durchläufe, in denen etwas geschafft wurde, leere Runden sparen nichts.
     Steckt eine Schleife in einer anderen, zählt die äußere. */
  countLoop(state, robot, loop, end) {
    const body = state.turn.program.slice(loop.start, end);
    const withLoop = body.length + 2;
    const without = loop.rounds * this.sumCommands(body, (code, size) => size);
    if (without <= withLoop) return;
    state.stats.loopDice += withLoop;
    state.stats.plainDice += without;
    robot.savedDice += without - withLoop;
    if (!robot.hinted) robot.bonus = Rules.loopBonus(robot.savedDice);       // für fremde Ideen gibt es nichts
  },

  /* Schleifen kosten keine Energie, nur die Befehle darin. */
  loop(state, index) {
    const { turn } = state;
    const { times } = Commands.info(turn.program[index]).side;
    if (times) {
      turn.loops.push({ start: index + 1, left: times - 1, useful: false, rounds: 0 });
      return this.success(`Die Schleife beginnt: ${times} Durchläufe.`);
    }
    const loop = turn.loops[turn.loops.length - 1];
    if (loop.useful) loop.rounds++;
    loop.useful = false;
    if (loop.left === 0) {
      turn.loops.pop();
      if (turn.loops.length === 0) this.countLoop(state, state.robots[turn.robot], loop, index);
      return this.success("Die Schleife ist zu Ende.");
    }
    loop.left--;
    turn.next = loop.start;
    return this.success(`Nächster Durchlauf, danach noch ${loop.left}.`);
  },

  endTurn(state, robot) {
    this.land(state, robot);
    robot.moved = true;
    state.turn = null;
    if (state.status === "playing") this.checkTasks(state);
  },

  success(msg, more = {}) { return { ok: true, msg, ...more }; },
  fail(msg) { return { ok: false, msg }; },

  /* ---------- Bewegung ---------- */
  move(state, robot, key) {
    if (key === "links") return this.turnRobot(robot, -1, "Dreht nach links");
    if (key === "rechts") return this.turnRobot(robot, 1, "Dreht nach rechts");
    if (key === "um") return this.turnRobot(robot, 2, "Dreht sich um");
    if (key === "basis") return this.returnToBase(state, robot);
    return this.drive(state, robot, key === "vor2" ? 2 : 1);
  },

  turnRobot(robot, quarterTurns, text) {
    robot.facing = this.directions[(this.directions.indexOf(robot.facing) + quarterTurns + 4) % 4];
    return this.success(`${text}, Blick nach ${this.directionNames[robot.facing]}.`);
  },

  returnToBase(state, robot) {
    if (this.isGateClosed(state, robot, robot.base)) {
      return this.fail(`Zur Basis geht es nur durch ein Stadttor. ${this.gateText} Der Roboter bleibt auf ${robot.at}.`);
    }
    robot.at = robot.base;
    robot.facing = GameMap.startFacing;
    robot.trail.push(robot.at);
    return this.success(`Fährt zurück zur Basis (${robot.base}).`);
  },

  drive(state, robot, distance) {
    for (let moved = 0; moved < distance; moved++) {
      const front = this.fieldInFront(robot);
      const problem = this.whyBlocked(state, robot, front, distance === 2 && moved === 0) || this.whyNotAcross(state, robot, front);
      if (problem) {
        return this.fail(`Weg blockiert: Vor dem Roboter liegt ${problem}. ` +
          `${moved ? `Nur ${moved} Feld gefahren, der` : "Der"} Roboter bleibt auf ${robot.at}.`);
      }
      if (this.needsAbility(state, front)) robot.usedAbility = true;
      robot.at = front;
      if (robot.stats) robot.stats.fields++;
      robot.trail.push(front);
    }
    const place = GameMap.placeAt(robot.at, this.mission(state));
    return this.success(`Fährt ${distance === 2 ? "zwei Felder" : "ein Feld"} nach ` +
      `${this.directionNames[robot.facing]} auf ${robot.at}${place ? ` (${place.name})` : ""}.`);
  },

  /* Feldname vor dem Roboter, "" am Rand der Karte und vor der Stadtmauer */
  fieldInFront(robot) {
    const front = this.nextField(robot);
    return front && !GameMap.hasWall(robot.at, front) ? front : "";
  },

  nextField(robot) {
    const { x, y } = GameMap.toPosition(robot.at);
    const [dx, dy] = this.offsets[robot.facing];
    return GameMap.toField(x + dx, y + dy);
  },

  /* Die Leitung (oder der leere Abstand) zwischen dem Roboter und dem Feld vor ihm */
  lineInFront(robot) {
    return GameMap.between(robot.at, this.fieldInFront(robot));
  },

  /* Schaut der Roboter direkt auf dieses Feld oder diese Leitung? */
  isFacing(robot, site) {
    return site === this.fieldInFront(robot) || site === this.lineInFront(robot);
  },

  obstacleAt(state, field) {
    return state.obstacles.find((obstacle) => obstacle.at === field);
  },

  /* Grund, warum dieser Roboter ein Feld nicht betreten darf, oder null. passing = er fährt mit „Zwei Felder“ gleich weiter */
  whyBlocked(state, robot, field, passing = false) {
    if (!field) return this.nextField(robot) ? "die Stadtmauer. Hinein und hinaus geht es nur durch die Tore" : "der Rand der Karte";
    const { x, y } = GameMap.toPosition(field);
    if (!GameMap.isInArea(x, y, this.mission(state).area)) return "der Rand der Karte";
    if (this.isGateClosed(state, robot, field)) return `ein Stadttor. ${this.gateText.slice(0, -1)}`;
    const hero = state.rules.abilities ? Heroes[robot.hero] : {};
    const disaster = Disasters.at(state, field);
    if (disaster) {
      const canCross = hero.flies || (hero.enters || "").includes(disaster.terrain);
      if (canCross && passing) return null;
      return `${disaster.block} auf ${field}. ${canCross ? `${hero.name} darf dort nicht anhalten, kommt aber mit „Zwei Felder“ darüber` : "Das Feld ist heute gesperrt"}`;
    }
    if (hero.flies) return null;
    const terrain = GameMap.terrainAt(x, y);
    if (!this.isDrivable(state, field) && !(hero.enters || "").includes(terrain)) return `${GameMap.terrainNames[terrain]} auf ${field}`;
    const obstacle = this.obstacleAt(state, field);
    return obstacle ? `${GameMap.obstacleNames[obstacle.kind]} auf ${field}` : null;
  },

  /* Über ein gesperrtes Feld geht es nur in einem Zug: Ist auch das Feld dahinter nicht frei, bleibt der Roboter davor stehen. */
  whyNotAcross(state, robot, field) {
    const disaster = Disasters.at(state, field);
    if (!disaster) return null;
    const above = { ...robot, at: field };
    const problem = this.whyBlocked(state, above, this.fieldInFront(above));
    return problem && `${disaster.block} auf ${field}. Dort darf niemand anhalten, und dahinter liegt ${problem}`;
  },

  gateText: "Mit einem Menschen oder Tier lässt es niemanden durch, fahrt außen um die Stadt herum.",

  /* Bleibt das Stadttor auf dem Weg zu diesem Feld zu, weil der Roboter einen Menschen oder ein Tier trägt? */
  isGateClosed(state, robot, field) {
    if (GameMap.isInCity(robot.at) === GameMap.isInCity(field)) return false;
    return this.mission(state).nr <= GameMap.city.openAfter && this.carriesPassenger(robot);
  },

  carriesPassenger(robot) {
    return (robot.load || []).some((kind) => ["mensch", "tier"].includes(Things[kind].what));
  },

  /* Festes Land oder ein fertiger Weg über Berg oder Fluss (siehe GameMap.paths) */
  isDrivable(state, field) {
    const { x, y } = GameMap.toPosition(field);
    if (!"BFM".includes(GameMap.terrainAt(x, y))) return true;
    const path = GameMap.paths.find(({ at }) => at === field);
    if (!path) return false;
    return !path.after || path.after < this.mission(state).nr || state.built.some(({ id }) => id === path.build);
  },

  /* Kann man dieses Feld nur mit einer Fähigkeit betreten? */
  needsAbility(state, field) {
    return !this.isDrivable(state, field) || Boolean(this.obstacleAt(state, field) || Disasters.at(state, field));
  },

  /* Kim landet nur auf freien Feldern: sonst zurück zum letzten freien Feld. */
  land(state, robot) {
    if (!state.rules.abilities || !Heroes[robot.hero].flies) return;
    const free = robot.trail.filter((field) => !this.needsAbility(state, field));
    robot.at = free[free.length - 1] || robot.base;
  },
};
