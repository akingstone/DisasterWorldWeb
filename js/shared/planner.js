/* Findet einen Lösungsweg für eine Mission. Gebraucht für „Lösungsvorschlag“ im Spiel
   und für den Test, dass jede Mission mit 2 bis 6 Robotern lösbar ist.

   Jede Mission nennt in plan() die Aufträge, die gerade noch offen sind, zum Beispiel
     { steps: [["G6", "3.3"], ["F6", "3.3"]] }   = fahr nach G6, sammle, fahr nach F6, lade ab
   ">F6" heißt: stell dich neben F6 und schau dorthin. not = dieser Roboter darf es nicht sein.
   Der Planer sucht den kürzesten Weg, macht daraus Code-Würfel und lässt sie von der Engine ausführen. */
const Planner = {

  maxDays: 10,

  /* ---------- Weg suchen ----------
     Ergebnis: Bewegungs-Würfel vom Roboter zum Ziel oder null */
  route(state, robot, target) {
    const isLookingAt = target[0] === ">";
    const field = isLookingAt ? target.slice(1) : target;
    const reached = (r) => (isLookingAt ? Engine.fieldInFront(r) === field : r.at === field);
    const queue = [{ at: robot.at, facing: robot.facing, hero: robot.hero, path: [] }];
    const seen = new Set([robot.at + robot.facing]);

    for (const place of queue) {
      if (reached(place)) return place.path;
      for (const code of ["1.4", "1.1", "1.2", "1.3", "1.5"]) {
        const next = { ...place, trail: [], path: [...place.path, code] };
        if (!Engine.move(state, next, Number(code[2])).ok) continue;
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
    for (const [target, ...codes] of job.steps) {
      if (trial.status === "won") break;
      const path = this.route(trial, robot, target);
      if (!path) return null;
      const part = [...path, ...codes];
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
     quota = höchstens so viele Aufträge */
  planTurn(state, robotId, quota, backwards) {
    let current = state;
    const program = [];
    for (let count = 0; count < quota && current.status === "playing"; count++) {
      let result = null;
      let job = null;
      const jobs = Engine.mission(state).plan(current, current.robots[robotId]);
      for (job of backwards ? jobs.reverse() : jobs) {
        if (job.not === robotId) continue;
        result = this.tryJob(current, robotId, job);
        if (result) break;
      }
      if (!result) break;
      current = result.state;
      program.push(...result.program);
      if (job.last) break;
    }
    return program;
  },

  /* ---------- Die ganze Mission ----------
     fair = Aufträge gleichmäßig verteilen, sonst macht jeder Roboter so viel wie möglich.
     backwards = mit dem letzten Auftrag der Liste anfangen
     order = Reihenfolge der Roboter. Ergebnis: { state, events, days, solved } */
  play(start, order, fair, backwards) {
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
      waiting.forEach((id, index) => {
        this.openDecisions(state).forEach(send);
        if (state.status !== "playing") return;
        const jobs = Engine.mission(state).plan(state, state.robots[id]).length;
        const program = this.planTurn(state, id, fair ? Math.ceil(jobs / (waiting.length - index)) : Infinity, backwards);
        if (program.length > 0) send({ type: "turn", robot: id, program });
      });
      if (state.status === "playing") this.openDecisions(state).forEach(send);
      if (state.status === "playing") send({ type: "endDay" });
    }
    return { state, events, days: state.day - firstDay + 1, solved: state.status === "won" };
  },

  /* Probiert mehrere Verteilungen aus und nimmt die mit den wenigsten Tagen */
  solve(start, order = start.robots.map((r) => r.id)) {
    let best = null;
    for (const [fair, backwards] of [[true, false], [false, false], [true, true], [false, true]]) {
      const result = this.play(start, order, fair, backwards);
      if (!best || (result.solved && (!best.solved || result.days < best.days))) best = result;
      if (best.solved && best.days === 1) break;
    }
    return best;
  },

  /* Programm-Vorschlag für den nächsten Zug dieses Roboters, [] wenn er nichts tun muss */
  suggest(state, robotId) {
    const others = state.robots.map((r) => r.id).filter((id) => id !== robotId);
    const { events } = this.solve(state, [robotId, ...others]);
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
