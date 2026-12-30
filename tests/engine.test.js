/* Prüft die Spielregeln ohne Browser. Aufruf im Projektordner: node --test tests/ */
const test = require("node:test");
const assert = require("node:assert");
const { GameMap, Commands, Rules, Engine, Missions, Actions, Heroes, Planner } = require("./load-game.js");

function newGame(missionId, options = {}) {
  const { rules, ...others } = options;       // ohne Fähigkeiten, damit die Energie leicht nachzurechnen ist
  return Engine.createState({ missionId, robots: [0, 1], seed: 1, rules: { abilities: false, ...rules }, ...others });
}

/* Führt ein Programm aus Namen aus, zum Beispiel "vor sammeln material", und sammelt die Ergebnisse */
function run(state, robot, names) {
  assert.equal(Engine.startTurn(state, robot, Commands.codes(names)), null);
  const results = [];
  while (state.turn) results.push(Engine.stepTurn(state));
  return results;
}

/* Stellt einen Roboter auf ein Feld, Blick in eine Richtung */
function place(state, robot, at, facing = "E") {
  Object.assign(state.robots[robot], { at, facing });
}

/* Mission 1: aus der Stadt zur Recyclinganlage (C5), Trümmer auf A2 bergen und das Material dort abladen */
const bringMaterial = "um vor2 links vor links vor2 sammeln material um vor2 rechts vor2 bergen material vor abladen material";

const parseError = (names) => Commands.parse(Commands.codes(names)).error;

test("Jeder Würfel hat genau 6 Seiten, jeder Name kommt nur einmal vor", () => {
  assert.equal(Commands.groups.length, 6);
  for (const group of Commands.groups) assert.equal(group.sides.length, 6, group.name);
  const keys = Commands.groups.flatMap((group) => group.sides.map((side) => side.key));
  assert.equal(new Set(keys).size, 36);
});

test("Jedes Kapitel hat 5 Missionen, dazu gibt es 6 Tutorials", () => {
  assert.deepEqual(Missions.chapters.map(({ nr }) => Missions.inChapter(nr).length), [5, 5, 5, 5]);
  assert.equal(Missions.inChapter(0).length, 6);
  const missions = Missions.list.filter((m) => m.nr);
  assert.deepEqual(missions.filter((m) => !m.label).map((m) => m.nr), Array.from({ length: 17 }, (_, i) => i + 1));
  assert.deepEqual(missions.filter((m) => m.label).map((m) => m.label), ["KI 1", "KI 2", "KI 4"]);
  assert.deepEqual(missions.map((m) => m.nr), missions.map((m) => m.nr).sort((a, b) => a - b));       // die Reihenfolge stimmt
});

test("Im Tutorial kommt mit jeder Mission eine Würfelgruppe dazu", () => {
  assert.deepEqual(Missions.inChapter(0).map((m) => m.newDice), [1, 2, 3, 4, 5, 6]);
  assert.match(Engine.startTurn(newGame("t1"), 0, Commands.codes("reparieren")), /noch nicht gibt/);
});

test("Vor jedem Kapitel übt das Tutorial genau die neuen Würfelgruppen", () => {
  let known = [];
  for (const { nr, tutorials } of Missions.chapters) {
    const groups = Missions.diceGroups(Missions.inChapter(nr)[0]).map((group) => group.id);
    const added = groups.filter((id) => !known.includes(id));
    const trained = tutorials.map((id) => Missions.byId(id).newDice);
    assert.ok(added.every((id) => trained.includes(id)), `Kapitel ${nr}`);
    assert.ok(trained.every((id) => groups.includes(id)), `Kapitel ${nr}`);
    known = groups;
  }
});

test("Die Karte hat 10 × 6 Felder, der Ausschnitt ist der Rand", () => {
  assert.equal(GameMap.terrain.length, 60);
  const state = newGame("t1");
  assert.equal(run(state, 0, "vor2 vor vor")[2].ok, false);
  assert.equal(state.robots[0].at, "F4");
});

test("Mehr Roboter: weniger Startenergie, größere Mengen", () => {
  const state = newGame("m01", { robots: [0, 1, 2, 3, 4, 5] });
  assert.equal(state.robots[0].energy, 6);
  assert.equal(state.targets[0].amount, 4);
  assert.equal(newGame("m01").targets[0].amount, 1);
});

test("Grammatik: Aktion und Was gehören zusammen", () => {
  assert.match(parseError("sammeln vor"), /fehlt ein orangener/);
  assert.match(parseError("material"), /fehlt ein blauer/);
  assert.equal(parseError("sammeln material"), null);
});

test("Grammatik: Wenn (Nicht) Gefunden? Dann … Sonst … Ende", () => {
  assert.match(parseError("wenn dann vor ende"), /Nach „Wenn“/);
  assert.match(parseError("wenn gefunden dann vor"), /fehlt das Ende/);
  assert.match(parseError("sonst"), /nicht in einem/);
  assert.match(parseError("mal3 wenn gefunden dann schleifenende ende"), /keinen passenden Anfang/);
  assert.equal(parseError("mal3 wenn nicht gefunden dann vor sonst links ende schleifenende"), null);
});

test("„Nicht“ dreht die Bedingung um", () => {
  const state = newGame("t5");
  run(state, 0, "wenn gefunden dann links sonst um ende");             // noch nichts geprüft: Sonst-Teil
  assert.equal(state.robots[0].facing, "W");
  run(state, 1, "wenn nicht gefunden dann links sonst um ende");
  assert.equal(state.robots[1].facing, "N");
});

test("Schleifen, Bedingungen und Abladen kosten keine Energie", () => {
  const state = newGame("m11");
  place(state, 0, "J3");
  const results = run(state, 0, "sammeln pflanze wenn nicht gefunden dann um ende vor2 abladen pflanze mal6 rechts schleifenende");
  assert.ok(results.every((r) => r.ok));
  assert.equal(state.robots[0].at, "H3");
  assert.equal(state.robots[0].energy, 9);
});

test("Ein Roboter trägt 1 Ressource, in Kapitel 4 sind es 2", () => {
  const early = newGame("m03");
  place(early, 0, "C2");
  assert.deepEqual(run(early, 0, "sammeln material sammeln material").map((r) => r.ok), [true, false]);
  const late = newGame("m16");
  assert.ok(run(late, 0, "sammeln pflanze sammeln pflanze").every((r) => r.ok));
  assert.equal(late.robots[0].load.length, 2);
});

test("Nacht: 2 Energie je Roboter, Uhr je offener Aufgabe oder immer 1 Stunde", () => {
  const state = newGame("m03");
  place(state, 0, "C2");
  run(state, 0, "sammeln material");
  assert.match(Engine.startTurn(state, 0, ["1.1"]), /schon dran/);
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.robots[0].at, "C2");
  assert.equal(state.robots[0].energy, 10);                  // 9 + 2, höchstens 10
  assert.equal(state.clock, Engine.mission(state).tasks.length);
  const mild = newGame("m03", { rules: { clockPerTask: false } });
  Engine.apply(mild, { type: "endDay" });
  assert.equal(mild.clock, 1);
});

test("Um Mitternacht ist das Kapitel verloren", () => {
  const state = newGame("m05", { clock: 9 });
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.status, "lost");
});

test("Stromausfall bricht das Programm ab und stellt die Uhr vor", () => {
  const state = newGame("m02", { rules: { startEnergy: 1 } });
  const results = run(state, 0, "pruefen wasser pruefen wasser vor");
  assert.equal(results.length, 2);
  assert.ok(results[1].outage);
  assert.equal(state.clock, 1);
  assert.equal(state.stats.outages, 1);
  assert.equal(state.robots[0].at, "C4");
});

test("Ein Lösungsvorschlag kostet Energie, und jeder weitere kostet mehr", () => {
  const state = newGame("m01");
  assert.equal(Engine.apply(state, { type: "hint", robot: 0 }), null);
  assert.equal(state.robots[0].energy, 10 - Rules.defaults.hintCost);
  assert.equal(Rules.hintPrice(state), Rules.defaults.hintCost + Rules.defaults.hintStep);
  assert.equal(Engine.apply(state, { type: "hint", robot: 1 }), null);        // der Preis steigt für die ganze Gruppe
  assert.equal(state.robots[1].energy, 10 - Rules.defaults.hintCost - Rules.defaults.hintStep);
  assert.equal(Rules.hintPrice(newGame("t1", { rules: { hintCost: 0 } })), 0);
  state.robots[1].energy = 0;
  assert.match(Engine.apply(state, { type: "hint", robot: 1 }), /kostet/);
});

test("Teamregel: Wer etwas entdeckt, holt es nicht selbst", () => {
  const state = newGame("m04");
  run(state, 0, "vor2 scannen mensch");
  const [person] = state.items;
  state.robots[0].at = person.at;
  state.robots[0].moved = false;
  assert.equal(run(state, 0, "retten mensch")[0].ok, false);
  state.robots[1].at = person.at;
  assert.equal(run(state, 1, "retten mensch")[0].ok, true);
});

test("Teamregel: Wer Material bringt, baut nicht selbst damit", () => {
  const state = newGame("m01");
  const results = run(state, 0, `${bringMaterial} um vor um reparieren`);
  assert.equal(results.at(-1).ok, false);
  assert.match(results.at(-1).msg, /Ein anderer/);
  assert.equal(run(state, 1, "um vor2 rechts vor reparieren").at(-1).ok, true);
  assert.equal(state.status, "won");
});

test("Teamregel: Jeder Roboter holt nur seinen Anteil", () => {
  const state = newGame("m02", { robots: [0, 1, 2, 3, 4, 5] });
  const { max } = state.limits.find((limit) => limit.type === "take");
  state.obstacles = [];
  for (let i = 0; i < max; i++) {
    place(state, 0, "A2");
    state.robots[0].moved = false;
    assert.ok(run(state, 0, "sammeln material vor2 abladen material").every((r) => r.ok));
  }
  place(state, 0, "A2");
  state.robots[0].moved = false;
  assert.match(run(state, 0, "sammeln material")[0].msg, /Anteil/);
});

test("Am nächsten Tag gelten die Teamregeln neu: Wer Material gebracht hat, darf damit bauen", () => {
  const state = newGame("m01");
  run(state, 0, `${bringMaterial} um vor um`);
  Engine.apply(state, { type: "endDay" });
  assert.ok(run(state, 0, "reparieren")[0].ok);
});

test("Am nächsten Tag darf auch der Entdecker retten", () => {
  const state = newGame("m04");
  run(state, 0, "vor2 scannen mensch");
  Engine.apply(state, { type: "endDay" });
  state.robots[0].at = state.items[0].at;
  assert.ok(run(state, 0, "retten mensch")[0].ok);
});

test("Am nächsten Tag beginnt der Anteil je Roboter von vorn", () => {
  const state = newGame("m01", { robots: [0, 1, 2] });
  run(state, 0, bringMaterial);
  Engine.apply(state, { type: "endDay" });
  place(state, 0, "C5");
  assert.ok(run(state, 0, "sammeln material")[0].ok);
});

test("Ladung von gestern in den Vorrat legen bringt die Teamregel nicht durcheinander", () => {
  const state = newGame("m03");
  place(state, 0, "C2");
  run(state, 0, "sammeln material");
  Engine.apply(state, { type: "endDay" });
  place(state, 0, "D4");                                     // hier liegt der Vorrat
  assert.ok(run(state, 0, "abladen material")[0].ok);
  assert.equal(state.stock.baumaterial, 1);
  assert.ok(!state.robots[0].counts["take:baumaterial"]);
});

test("Medizin wird hergestellt, nicht repariert", () => {
  const { sides } = newGame("m11").builds.find((b) => b.id === "medizin");
  assert.deepEqual(sides, ["herstellen"]);
});

test("Planer: Wiederholungen werden zu Schleifen, das Programm tut dasselbe", () => {
  const state = newGame("t6");
  const program = Commands.codes("links links baum vor baum vor baum vor");
  const short = Planner.shorten(state, program);
  assert.deepEqual(short, Commands.codes("links links mal3 baum vor schleifenende"));
  assert.deepEqual(Planner.shorten(newGame("m01"), program), program);           // in Kapitel 1 gibt es noch keine Schleifen
});

test("Lösungsvorschlag hält die Würfel-Grenze ein", () => {
  for (const mission of Missions.list) {
    for (const maxDice of [12, 20]) {
      const state = newGame(mission.id, { rules: { maxDice } });
      Planner.openDecisions(state).forEach((event) => Engine.apply(state, event));
      const program = Planner.suggest(state, 0);
      assert.ok(program.length <= maxDice, `${mission.id}, Grenze ${maxDice}: ${program.length} Würfel`);
      if (program.length > 0) assert.equal(Engine.startTurn(state, 0, program), null);
    }
  }
});

test("Schleife und Bedingung: Elektroschrott in Mission 12 finden", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const state = newGame("m12", { seed });
    place(state, 0, "J5", "N");
    run(state, 0, "mal3 pruefen technik vor wenn gefunden dann sammeln technik ende schleifenende");
    assert.deepEqual([...state.robots[0].load], ["elektroschrott"]);
    assert.equal(state.robots[0].energy, 10 - 3 - 1);        // 3× prüfen, 1× sammeln
  }
});

test("Blickrichtung: Der Roboter baut nur, was direkt vor ihm liegt", () => {
  const state = newGame("t4");
  place(state, 0, "A4");
  assert.match(run(state, 0, "baum")[0].msg, /vor dem Roboter/);            // A4 schaut nach Osten, A3 liegt im Norden
  place(state, 1, "A4");
  assert.equal(run(state, 1, "links baum")[1].ok, true);
  const onSite = newGame("t4");
  place(onSite, 0, "A3");
  assert.match(run(onSite, 0, "baum")[0].msg, /davor stehen/);              // steht selbst auf A3
});

test("Blickrichtung: Prüfen wirkt auf das Feld vor dem Roboter", () => {
  const state = newGame("t5");
  assert.equal(run(state, 0, "vor2 pruefen technik")[1].ok, false);          // steht selbst auf E4
  assert.equal(run(state, 1, "vor pruefen technik")[1].ok, true);            // D4 schaut durch das Tor auf E4
});

test("Leitungen liegen zwischen den Feldern und sind von beiden Seiten erreichbar", () => {
  assert.equal(GameMap.between("D2", "C2"), "C2|D2");
  assert.equal(GameMap.between("D2", "D1"), "D1|D2");
  for (const [at, facing] of [["C2", "E"], ["D2", "W"]]) {
    const state = newGame("m02");
    state.obstacles = [];
    place(state, 0, at, facing);
    assert.equal(run(state, 0, "pruefen wasser")[0].ok, true);
  }
  const away = newGame("m02");
  place(away, 0, "C2", "N");
  assert.equal(run(away, 0, "pruefen wasser")[0].ok, false);
});

test("Alle Bauorte, Marker und Leitungen liegen auf der Karte zwischen echten Nachbarn", () => {
  for (const mission of Missions.list) {
    const state = newGame(mission.id, { robots: [0, 1, 2, 3, 4, 5] });
    const sites = [...state.markers.map((m) => m.at), ...state.builds.flatMap((b) => b.at), ...GameMap.linesFor(mission).map((l) => l.at)];
    for (const site of sites) {
      const fields = GameMap.fieldsOf(site);
      for (const field of fields) {
        const { x, y } = GameMap.toPosition(field);
        assert.ok(GameMap.isInArea(x, y, mission.area), `${mission.id} ${site}`);
      }
      if (fields.length === 2) {
        const [a, b] = fields.map((field) => GameMap.toPosition(field));
        assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1, site);
        assert.equal(GameMap.between(...fields), site);
      }
    }
  }
});

test("Die 4 Felder eines Clusters verändern sich gemeinsam", () => {
  assert.equal(GameMap.clusters.length, 15);
  const cluster = GameMap.clusterOf("A1");
  for (const field of ["B1", "A2", "B2"]) assert.equal(GameMap.clusterOf(field), cluster);
  assert.notEqual(GameMap.clusterOf("C1"), cluster);
  const look = (nr) => GameMap.clusterState(cluster, { nr });
  assert.deepEqual([look(1), look(2), look(4)], ["ruined", "growing", "thriving"]);
  for (const mission of Missions.list.filter((m) => m.nr && !m.label)) assert.ok(GameMap.improvedBy(mission).length > 0, `Mission ${mission.nr} verbessert kein Cluster`);
});

test("Anzeige: Das Ziel eines Bau-Würfels ist die Leitung oder das Feld vor dem Roboter", () => {
  const state = newGame("m02");
  place(state, 0, "C2");
  assert.equal(Actions.targetOf(state, state.robots[0], "reparieren"), "C2|D2");
  assert.equal(Actions.targetOf(state, state.robots[0], "sammeln"), "C2");
});

test("Mission 10: Eine Zusage an das falsche Angebot lässt die Aufgabe offen", () => {
  const state = newGame("m10");
  const { real } = Engine.mission(state).offer(state);
  state.robots[0].at = real === "E5" ? "F5" : "E5";
  run(state, 0, "funk");
  assert.equal(state.tasks["10.4"], false);
});

test("Fähigkeiten wirken nur, wenn sie eingeschaltet sind", () => {
  const start = (rules) => {
    const state = newGame("m06", { rules });
    place(state, 0, "E3");                                   // östlich davon fließt der Fluss
    return state;
  };
  const off = start({});
  run(off, 0, "vor");
  assert.equal(off.robots[0].at, "E3");
  const on = start({ abilities: true });
  assert.ok(run(on, 0, "vor")[0].ok);                        // Kim fliegt über den Fluss …
  assert.equal(on.robots[0].at, "E3");                       // … darf dort aber nicht landen
  const [sammeln, wasser] = Commands.codes("sammeln wasser");
  assert.equal(Rules.energyCost(sammeln, on.rules, { free: ["sammeln wasser"] }, wasser), 0);
  assert.equal(Rules.energyCost(sammeln, off.rules, { free: ["sammeln wasser"] }, wasser), 1);
});

test("Jede Figur hat eine Aktion und einen Bau-Würfel kostenlos, jeder Bau-Würfel kommt einmal vor", () => {
  const rules = { ...Rules.defaults, abilities: true };
  for (const hero of Heroes) {
    const [action, build] = hero.free.map((names) => Commands.codes(names));
    assert.equal(Commands.type(action[0]), "action", hero.name);
    assert.equal(Commands.type(build[0]), "build", hero.name);
    assert.equal(Rules.energyCost(action[0], rules, hero, action[1]), 0);
    assert.equal(Rules.energyCost(build[0], rules, hero), 0);
  }
  assert.equal(new Set(Heroes.map((hero) => hero.free[1])).size, 6);
});

/* ---------- Stadtmauer, Wege und Mengen ---------- */

test("Die Stadtmauer hält Roboter auf, die Tore lassen sie durch", () => {
  assert.deepEqual(GameMap.city.gates.map((gate) => GameMap.hasWall(...GameMap.fieldsOf(gate))), [false, false]);
  for (const [at, facing] of [["C4", "S"], ["B3", "E"], ["D3", "N"]]) {
    for (const abilities of [false, true]) {                 // auch Kim kommt nicht darüber
      const state = newGame("t1", { rules: { abilities } });
      place(state, 0, at, facing);
      assert.equal(run(state, 0, "vor")[0].ok, false, `${at} ${facing}`);
      assert.equal(state.robots[0].at, at);
    }
  }
  const state = newGame("t1");
  run(state, 0, "vor2");
  run(state, 1, "um vor");
  assert.deepEqual(state.robots.map((r) => r.at), ["E4", "B4"]);
});

test("Durch die Mauer kann man nicht prüfen, durch das Tor schon", () => {
  const state = newGame("t5", { robots: [0, 1, 2] });
  place(state, 0, "D5", "N");                                // vor dem Roboter steht die Mauer, dahinter liegt D4
  assert.equal(run(state, 0, "pruefen technik")[0].ok, false);
  place(state, 1, "E4", "W");
  assert.equal(run(state, 1, "pruefen technik")[0].ok, true);
});

test("Ein gesuchter Marker landet nie hinter der Mauer", () => {
  for (const id of ["m04", "m05", "m09"]) {
    for (let seed = 1; seed <= 30; seed++) {
      const state = newGame(id, { seed });
      const { at, what } = state.searches[0];
      place(state, 0, at);
      assert.ok(run(state, 0, `scannen ${what}`)[0].ok);
      assert.ok(state.items.every((item) => !GameMap.isInCity(item.at)), `${id}, Zufall ${seed}`);
    }
  }
});

test("Brücke und Bahn sind erst nach dem Bau befahrbar", () => {
  const drive = (id, at, facing, built = []) => {
    const state = newGame(id);
    state.obstacles = [];
    state.built.push(...built);
    place(state, 0, at, facing);
    return run(state, 0, "vor")[0].ok;
  };
  assert.equal(drive("m07", "D2", "E"), false);
  assert.equal(drive("m08", "D2", "E"), true);
  assert.equal(drive("m10", "F4", "E"), false);
  assert.equal(drive("m11", "F4", "E"), true);
});

test("Jede Menge ist für 2, 3, 4, 5 und 6 Roboter festgelegt und wird nie kleiner", () => {
  for (const mission of Missions.list) {
    for (const [name, amounts] of Object.entries(mission.amounts || {})) {
      assert.equal(amounts.length, 5, `${mission.id} ${name}`);
      assert.deepEqual(amounts, [...amounts].sort((a, b) => a - b), `${mission.id} ${name}`);
    }
  }
});

test("Menge 0: Ein Bauwerk, das erst mit 6 Robotern gebraucht wird, gibt es vorher nicht", () => {
  assert.ok(!newGame("m05").builds.some((b) => b.id === "windrad"));
  assert.ok(newGame("m05", { robots: [0, 1, 2, 3, 4, 5] }).builds.some((b) => b.id === "windrad"));
});

test("Die Würfel-Grenze richtet sich nach der Mission, eine feste Zahl gilt überall", () => {
  assert.equal(newGame("m01").rules.maxDice, 0);
  assert.equal(newGame("m15").rules.maxDice, Missions.byId("m15").maxDice);
  assert.equal(newGame("m15", { rules: { maxDice: 0 } }).rules.maxDice, 0);
  assert.equal(newGame("m01", { rules: { maxDice: 12 } }).rules.maxDice, 12);
});

test("KI-Missionen: Eine falsche Antwort wird erklärt, nicht angenommen", () => {
  for (const [id, wrong] of [["ki1", []], ["ki4", ["mensch", "melden", "allein"]]]) {
    const state = newGame(id);
    const [decision] = Missions.byId(id).decisions;
    assert.equal(Engine.apply(state, { type: "decide", id: decision.id, value: decision.solution(state), reason: "Test" }), decision.lockedText);
    state.markers.forEach((marker) => { marker.scanned = true; });
    assert.ok(Engine.apply(state, { type: "decide", id: decision.id, value: wrong, reason: "Test" }));
    assert.equal(Engine.apply(state, { type: "decide", id: decision.id, value: decision.solution(state), reason: "Test" }), null);
  }
});

test("KI 2: Vor dem Training kann die Stadt-KI nichts erkennen", () => {
  const state = newGame("ki2");
  place(state, 0, "C5", "S");
  assert.match(run(state, 0, "pruefen technik")[0].msg, /noch nicht trainiert/);
});

test("Mit einem Menschen oder Tier an Bord bleiben die Stadttore zu", () => {
  const drive = (missionId, kind, program = "vor") => {
    const state = newGame(missionId);
    place(state, 0, "E4", "W");                              // vor dem Ost-Tor
    if (kind) state.robots[0].load.push(kind);
    const [result] = run(state, 0, program);
    return { ...result, at: state.robots[0].at };
  };
  assert.equal(drive("m04", "").at, "D4");
  assert.equal(drive("m04", "baumaterial").at, "D4");
  for (const [mission, kind] of [["m04", "person"], ["m09", "tier"]]) {
    const { ok, msg, at } = drive(mission, kind);
    assert.deepEqual([ok, at], [false, "E4"]);
    assert.match(msg, /außen um die Stadt herum/);
    assert.equal(drive(mission, kind, "basis").at, "E4");    // auch „Zur Basis“ führt nicht hinein
  }
  assert.equal(drive("m17", "person").at, "D4");             // nach KI 4 stehen die Tore allen offen
});

test("Der Lösungsvorschlag fährt mit einem Tier um die Stadt herum", () => {
  const state = newGame("t2");
  place(state, 0, "B4");
  const fields = (load) => {
    const robot = { ...state.robots[0], load, trail: [] };
    for (const key of Planner.route(state, robot, "E3")) Engine.move(state, robot, key);
    assert.equal(robot.at, "E3");
    return robot.trail;
  };
  assert.ok(fields([]).some((field) => GameMap.isInCity(field)));
  assert.ok(fields(["tier"]).every((field) => !GameMap.isInCity(field)));
});

test("Bewegungs-Tutorial: so viele Ziele wie Roboter", () => {
  for (const count of [2, 3, 6]) {
    const state = newGame("t1", { robots: [0, 1, 2, 3, 4, 5].slice(0, count) });
    const text = Missions.text(Missions.byId("t1").tasks[0].text, state);
    assert.equal(text.match(/\([A-F]\d\)/g).length, count);
  }
});
