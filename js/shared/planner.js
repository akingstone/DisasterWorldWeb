/* Findet einen Lösungsweg für eine Mission. Gebraucht für „Lösungsvorschlag“ im Spiel
   und für den Test, dass jede Mission mit jeder Zahl von Robotern lösbar ist.

   Jede Mission nennt in plan() die Aufträge, die gerade noch offen sind, zum Beispiel
     { steps: [["C2", "sammeln material"], ["F4", "abladen material"]] }
   ">A2" heißt: stell dich neben A2 und schau dorthin. Das geht auch mit einer Leitung: ">C2|D2".
   "+A2" heißt: stell dich so hin, dass du dort bauen kannst, siehe Actions.isAtSite.
   Was ein Roboter wegen der Teamregeln nicht darf, meldet die Engine, dann probiert der Planer den nächsten Auftrag.
   Der Planer sucht den kürzesten Weg, macht daraus Code-Würfel und lässt sie von der Engine ausführen.
   Was sich wiederholt, wird am Ende zu einer Schleife (shorten). */
const Planner = {

  maxDays: 10,

  /* ---------- Weg suchen ----------
     Ergebnis: Bewegungs-Würfel vom Roboter zum Ziel oder null */
  route(state, robot, target) {
    const site = target.replace(/^[>+]/, "");
    const isThere = {
      ">": (r) => Engine.isFacing(r, site),
      "+": (r) => Actions.isAtSite(state, r, site),
    }[target[0]] || ((r) => r.at === site);
    const reached = (r) => !Actions.isInTheAir(state, r) && isThere(r);       // im Flug kann die Figur nichts tun
    const queue = [{ at: robot.at, facing: robot.facing, hero: robot.hero, load: robot.load, path: [] }];
    const seen = new Set([robot.at + robot.facing]);

    for (const place of queue) {
      if (reached(place)) return place.path;
      for (const key of ["vor2", "vor", "links", "rechts", "um"]) {
        const next = { ...place, trail: [], path: [...place.path, key] };
        if (!Engine.move(state, next, key).ok) continue;
        if (seen.has(next.at + next.facing)) continue;
        seen.add(next.at + next.facing);
        queue.push(next);
      }
    }
    return null;
  },

  /* ---------- Einen Auftrag ausprobieren ----------
     Ergebnis: { state, program } oder null, wenn der Roboter ihn heute nicht schafft */
  tryJob(state, robotId, job) {
    const trial = Engine.copy(state);
    const robot = trial.robots[robotId];
    const program = [];
    for (const [target, ...commands] of job.steps) {
      if (trial.status === "won") break;
      const path = this.route(trial, robot, target);
      if (!path) return null;
      const part = [...path, ...commands].flatMap((command) => Commands.codes(command));
      if (part.length === 0) continue;
      robot.moved = false;
      if (Engine.startTurn(trial, robotId, part)) return null;
      while (trial.turn) {
        if (!Engine.stepTurn(trial).ok) return null;
      }
      program.push(...part);
    }
    return { state: trial, program };
  },

  /* ---------- Ein ganzer Zug: mehrere Aufträge hintereinander ----------
     quota = höchstens so viele Aufträge, limit = höchstens so viele Würfel (0 = nur die Grenze der Mission)
     holdBack = die Mission heute noch nicht zu Ende bringen, siehe holdsBack
     Die Würfel-Grenze gilt für das fertige Programm mit Schleifen, deshalb ist sie beim Ausprobieren aus. */
  planTurn(state, robotId, quota, backwards, limit = 0, holdBack = false) {
    const maxDice = Math.min(state.rules.maxDice || Infinity, limit || Infinity);
    const fits = (dice) => maxDice === Infinity || this.shorten(state, dice).length <= maxDice;
    let current = { ...state, rules: { ...state.rules, maxDice: 0 } };
    const program = [];
    for (let count = 0; count < quota && current.status === "playing"; count++) {
      let result = null;
      let job = null;
      const jobs = Engine.mission(state).plan(current, current.robots[robotId]);
      for (job of backwards ? jobs.reverse() : jobs) {
        result = this.tryJob(current, robotId, job);
        if (result && fits([...program, ...result.program]) && !(holdBack && this.wouldWin(result.state))) break;
        result = null;
      }
      if (!result) break;
      current = result.state;
      program.push(...result.program);
      if (job.last) break;
    }
    return this.shorten(state, program);
  },

  /* ---------- Wiederholungen durch Schleifen ersetzen ----------
     Ergebnis: dasselbe Programm mit möglichst wenigen Würfeln. Schleifen stecken dabei nie ineinander.
     Gerechnet wird von hinten: best[i] ist die kürzeste Schreibweise ab dem Befehl i. */
  shorten(state, program) {
    if (!Missions.diceGroups(Engine.mission(state)).some((group) => group.type === "loop")) return program;
    const commands = this.splitCommands(program);
    const [end] = Commands.codes("schleifenende");
    const loops = Commands.groups.find((group) => group.type === "loop").sides.filter((side) => side.times);
    const same = (a, b, length) => commands.slice(a, a + length).join() === commands.slice(b, b + length).join();
    const best = [];
    best[commands.length] = [];
    for (let i = commands.length - 1; i >= 0; i--) {
      best[i] = [...commands[i], ...best[i + 1]];
      for (let length = 1; i + 2 * length <= commands.length; length++) {
        let times = 1;
        while (same(i, i + times * length, length) && i + (times + 1) * length <= commands.length) {
          times++;
          const loop = loops.find((side) => side.times === times);
          if (!loop) break;
          const shorter = [...Commands.codes(loop.key), ...commands.slice(i, i + length).flat(), end, ...best[i + times * length]];
          if (shorter.length < best[i].length) best[i] = shorter;
        }
      }
    }
    return best[0];
  },

  /* Programm → Liste der Befehle, „Wenn … Ende“ bleibt ein Stück */
  splitCommands(program) {
    const { size, blocks } = Commands.parse(program);
    const commands = [];
    for (let i = 0; i < program.length;) {
      const next = blocks[i] ? blocks[i].end + 1 : i + size[i];
      commands.push(program.slice(i, next));
      i = next;
    }
    return commands;
  },

  /* ---------- Die ganze Mission ----------
     order = Reihenfolge der Roboter
     quota(place, jobs, waiting) = so viele Aufträge darf der Roboter in diesem Zug übernehmen
     backwards = mit dem letzten Auftrag der Liste anfangen
     limit = so viele Würfel soll ein Programm höchstens haben, siehe planTurn
     withHints = alle Roboter bezahlen für ihr Programm einen Lösungsvorschlag
     Ergebnis: { state, events, days, solved } */
  play(start, order, quota, backwards, limit = 0, withHints = false) {
    const state = Engine.copy(start);
    const events = [];
    const send = (event) => {
      const problem = Engine.apply(state, event);
      if (problem) throw new Error(`${state.missionId}: ${problem}`);
      events.push(event);
    };
    const firstDay = state.day;
    while (state.status === "playing" && state.day - firstDay < this.maxDays) {
      const waiting = order.filter((id) => !state.robots[id].moved);
      waiting.forEach((id, place) => {
        this.openDecisions(state).forEach(send);
        if (state.status !== "playing") return;
        const jobs = Engine.mission(state).plan(state, state.robots[id]).length;
        const mustPay = withHints && !state.robots[id].hinted;
        const ready = mustPay ? Engine.copy(state) : state;
        if (mustPay && Engine.payHint(ready, id)) return;             // dafür reicht die Energie nicht
        const program = this.planTurn(ready, id, quota(place, jobs, waiting.length - place), backwards, limit, withHints && this.holdsBack(state));
        if (program.length === 0) return;
        if (mustPay) send({ type: "hint", robot: id });
        send({ type: "turn", robot: id, program });
      });
      if (state.status === "playing") this.openDecisions(state).forEach(send);
      if (state.status === "playing") send({ type: "endDay" });
    }
    return { state, events, days: state.day - firstDay + 1, solved: state.status === "won" };
  },

  quotas: {
    everything: () => Infinity,
    fair: (place, jobs, waiting) => Math.ceil(jobs / waiting),
  },

  /* Probiert viele Verteilungen aus: erst vier feste, dann mit kurzen Programmen, dann zufällige (höchstens "tries").
     Am besten ist: gelöst, wenige Tage, alle Roboter helfen mit, kein Programm ist viel länger als die anderen. */
  solve(start, order = start.robots.map((r) => r.id), { tries = 40, withHints = false } = {}) {
    const isGood = () => this.isGood(start, best, withHints && this.holdsBack(start) ? 2 : 1);
    let best = null;
    const attempt = (quota, backwards, limit) => {
      const result = this.play(start, order, quota, backwards, limit, withHints);
      result.score = this.score(start, result);
      if (!best || result.score < best.score) best = result;
    };
    for (const backwards of [false, true]) {
      attempt(this.quotas.fair, backwards);
      attempt(this.quotas.everything, backwards);
    }
    for (const limit of [20, 25, 30, 35]) {                        // jeder macht so viel, wie in ein kurzes Programm passt
      for (const backwards of [false, true]) {
        if (!isGood()) attempt(this.quotas.everything, backwards, limit);
      }
    }
    const random = { random: 7 };                                  // immer dieselbe Zufallsfolge
    const until = Date.now() + this.maxTime;
    for (let i = 0; i < tries && !isGood() && Date.now() < until; i++) {
      const numbers = order.map(() => 1 + Math.floor(Engine.randomNumber(random) * 5));
      attempt((place) => numbers[place], i % 2 === 1);
    }
    return best;
  },

  maxTime: 1500,         // Millisekunden für die zufälligen Versuche

  shares(start, { state }) {
    return state.robots
      .filter((robot) => !start.robots[robot.id].moved)
      .map((robot) => robot.stats.actions - start.robots[robot.id].stats.actions);
  },

  goodLength: 25,        // so lange Programme sind in Ordnung, bei längeren sucht der Planer weiter

  /* Würfel im längsten Programm */
  longest: ({ events }) => Math.max(0, ...events.filter((e) => e.type === "turn").map((e) => e.program.length)),

  /* Kleiner ist besser */
  score(start, result) {
    const idle = result.state.robots.filter((robot) => robot.stats.actions === 0).length;
    return (result.solved ? 0 : 1e6) + result.days * 1e4 + idle * 1000 + this.longest(result) + Math.max(0, ...this.shares(start, result));
  },

  /* Gut genug: in so vielen Tagen gelöst, und die Arbeit ist etwa gleich verteilt */
  isGood(start, result, days) {
    const shares = this.shares(start, result);
    const average = shares.reduce((sum, share) => sum + share, 0) / (shares.length || 1);
    if (!result.solved || result.days > days || this.longest(result) > this.goodLength) return false;
    return days > 1 || (Math.max(...shares) <= Math.ceil(average) + 1
      && (average === 0 || Math.min(...shares) > 0));
  },

  /* ---------- Lösungsvorschlag ----------
     Mit eigenen Ideen ist jede Mission an einem Tag zu schaffen. Folgen alle nur den Vorschlägen, dauert sie einen Tag länger:
     Die Stadt-KI plant vorsichtig und lässt am ersten Tag etwas übrig. Hat heute schon jemand selbst geplant,
     hält sie sich nicht zurück. Im Tutorial auch nicht. */
  holdsBack(state) {
    return state.day === 1 && Engine.mission(state).chapter > 0 && state.robots.every((robot) => !robot.moved || robot.hinted);
  },

  /* Ist die Mission nach den Entscheidungen, die noch offen sind, geschafft? */
  wouldWin(state) {
    const trial = Engine.copy(state);
    for (const event of this.openDecisions(trial)) Engine.apply(trial, event);
    return trial.status === "won";
  },

  /* Programm-Vorschlag für den nächsten Zug dieses Roboters, [] wenn er nichts tun muss */
  suggest(state, robotId) {
    const others = state.robots.map((r) => r.id).filter((id) => id !== robotId);
    const { events } = this.solve(state, [robotId, ...others], { withHints: true });
    for (const event of events) {
      if (event.type === "endDay") break;
      if (event.type === "turn" && event.robot === robotId) return event.program;
    }
    return [];
  },

  /* Entscheidungen ohne Würfel, die gerade möglich und noch offen sind */
  openDecisions(state) {
    return (Engine.mission(state).decisions || [])
      .filter((d) => !state.decisions[d.id] && (!d.isOpen || d.isOpen(state)))
      .map((d) => ({ type: "decide", id: d.id, value: d.solution(state), reason: "Lösungsvorschlag" }));
  },
};
