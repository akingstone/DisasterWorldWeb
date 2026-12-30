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

const parseError = (names) => Commands.parse(Commands.codes(names)).error;

test("Jeder Würfel hat genau 6 Seiten, jeder Name kommt nur einmal vor", () => {
  assert.equal(Commands.groups.length, 6);
  for (const group of Commands.groups) assert.equal(group.sides.length, 6, group.name);
  const keys = Commands.groups.flatMap((group) => group.sides.map((side) => side.key));
  assert.equal(new Set(keys).size, 36);
});

test("Kapitel haben 4, 4, 5 und 4 Missionen, dazu gibt es 6 Tutorials", () => {
  assert.deepEqual(Missions.chapters.map(({ nr }) => Missions.inChapter(nr).length), [4, 4, 5, 4]);
  assert.equal(Missions.inChapter(0).length, 6);
  assert.deepEqual(Missions.list.filter((m) => m.nr).map((m) => m.nr), Array.from({ length: 17 }, (_, i) => i + 1));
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

test("Die Karte hat 12 × 12 Felder, der Ausschnitt ist der Rand", () => {
  assert.equal(GameMap.terrain.length, 144);
  const state = newGame("t1");
  assert.equal(run(state, 0, "vor2 vor2 vor")[2].ok, false);
  assert.equal(state.robots[0].at, "H6");
});

test("Mehr Roboter: weniger Startenergie, größere Mengen", () => {
  const state = newGame("m01", { robots: [0, 1, 2, 3, 4, 5] });
  assert.equal(state.robots[0].energy, 6);
  assert.equal(state.targets[0].amount, 5);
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
  const results = run(state, 0, "rechts vor sammeln pflanze wenn nicht gefunden dann um ende vor2 abladen pflanze mal6 rechts schleifenende");
  assert.ok(results.every((r) => r.ok));
  assert.equal(state.robots[0].energy, 9);
});

test("Ein Roboter trägt 1 Ressource, in Kapitel 4 sind es 2", () => {
  const early = newGame("m05");
  assert.equal(run(early, 0, "vor2 vor sammeln material sammeln material")[3].ok, false);
  const late = newGame("m16");
  assert.ok(run(late, 0, "sammeln pflanze sammeln pflanze").every((r) => r.ok));
  assert.equal(late.robots[0].load.length, 2);
});

test("Nacht: 2 Energie je Roboter, Uhr je offener Aufgabe oder immer 1 Stunde", () => {
  const state = newGame("m05");
  run(state, 0, "vor2 vor sammeln material");
  assert.match(Engine.startTurn(state, 0, ["1.1"]), /schon dran/);
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.robots[0].at, "G6");
  assert.equal(state.robots[0].energy, 10);                  // 9 + 2, höchstens 10
  assert.equal(state.clock, 4);
  const mild = newGame("m05", { rules: { clockPerTask: false } });
  Engine.apply(mild, { type: "endDay" });
  assert.equal(mild.clock, 1);
});

test("Um Mitternacht ist das Kapitel verloren", () => {
  const state = newGame("m05", { clock: 9 });
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.status, "lost");
});

test("Stromausfall bricht das Programm ab und stellt die Uhr vor", () => {
  const state = newGame("m05", { rules: { startEnergy: 1 } });
  const results = run(state, 0, "pruefen wasser pruefen wasser vor");
  assert.equal(results.length, 2);
  assert.ok(results[1].outage);
  assert.equal(state.clock, 1);
  assert.equal(state.stats.outages, 1);
  assert.equal(state.robots[0].at, "D6");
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
  const state = newGame("m05");
  run(state, 0, "vor2 vor rechts vor2 scannen mensch");
  const [person] = state.items;
  state.robots[0].at = person.at;
  state.robots[0].moved = false;
  assert.equal(run(state, 0, "retten mensch")[0].ok, false);
  state.robots[1].at = person.at;
  assert.equal(run(state, 1, "retten mensch")[0].ok, true);
});

test("Teamregel: Wer Material bringt, baut nicht selbst damit", () => {
  const state = newGame("m01");
  const results = run(state, 0, "vor bergen material vor2 sammeln material um vor abladen material vor um reparieren");
  assert.equal(results.at(-1).ok, false);
  assert.match(results.at(-1).msg, /Ein anderer/);
  assert.equal(run(state, 1, "vor reparieren")[1].ok, true);
  assert.equal(state.status, "won");
});

test("Teamregel: Jeder Roboter holt nur seinen Anteil", () => {
  const state = newGame("m01", { robots: [0, 1, 2] });
  const results = run(state, 0, "vor bergen material vor2 sammeln material um vor abladen material um vor sammeln material");
  assert.match(results.at(-1).msg, /Anteil/);
});

test("Am nächsten Tag gelten die Teamregeln neu: Wer Material gebracht hat, darf damit bauen", () => {
  const state = newGame("m01");
  run(state, 0, "vor bergen material vor2 sammeln material um vor abladen material vor um");
  Engine.apply(state, { type: "endDay" });
  assert.ok(run(state, 0, "reparieren")[0].ok);
});

test("Am nächsten Tag darf auch der Entdecker retten", () => {
  const state = newGame("m05");
  run(state, 0, "vor2 vor rechts vor2 scannen mensch");
  Engine.apply(state, { type: "endDay" });
  state.robots[0].at = state.items[0].at;
  assert.ok(run(state, 0, "retten mensch")[0].ok);
});

test("Am nächsten Tag beginnt der Anteil je Roboter von vorn", () => {
  const state = newGame("m01", { robots: [0, 1, 2] });
  run(state, 0, "vor bergen material vor2 sammeln material um vor abladen material");
  Engine.apply(state, { type: "endDay" });
  assert.ok(run(state, 0, "um vor sammeln material")[2].ok);
});

test("Ladung von gestern in den Vorrat legen bringt die Teamregel nicht durcheinander", () => {
  const state = newGame("m05");
  run(state, 0, "vor2 vor sammeln material");
  Engine.apply(state, { type: "endDay" });
  state.robots[0].at = "B6";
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
    state.obstacles = [];                                    // hier geht es nur um das Programm
    run(state, 0, "vor rechts mal3 pruefen technik vor wenn gefunden dann sammeln technik ende schleifenende");
    assert.deepEqual([...state.robots[0].load], ["elektroschrott"]);
    assert.equal(state.robots[0].energy, 10 - 3 - 1);        // 3× prüfen, 1× sammeln
  }
});

test("Blickrichtung: Der Roboter baut nur, was direkt vor ihm liegt", () => {
  const state = newGame("t4");
  assert.match(run(state, 0, "vor2 baum")[1].msg, /vor dem Roboter/);       // F6 schaut nach Osten, E7 liegt nicht davor
  assert.equal(run(state, 1, "rechts vor links baum")[3].ok, true);         // D7 schaut nach Osten auf E7
  const onSite = newGame("t4");
  assert.match(run(onSite, 0, "vor rechts vor baum")[3].msg, /davor stehen/); // steht selbst auf E7
});

test("Blickrichtung: Prüfen wirkt auf das Feld vor dem Roboter", () => {
  const state = newGame("t5");
  assert.equal(run(state, 0, "vor2 pruefen technik")[1].ok, false);          // steht auf F6
  assert.equal(run(state, 1, "vor pruefen technik")[1].ok, true);            // E6 schaut auf F6
});

test("Leitungen liegen zwischen den Feldern und sind von beiden Seiten erreichbar", () => {
  assert.equal(GameMap.between("F5", "E5"), "E5|F5");
  assert.equal(GameMap.between("F5", "F4"), "F4|F5");
  for (const [at, facing] of [["E5", "E"], ["F5", "W"]]) {
    const state = newGame("m02");
    Object.assign(state.robots[0], { at, facing });
    assert.equal(run(state, 0, "pruefen wasser")[0].ok, true);
  }
  const away = newGame("m02");
  Object.assign(away.robots[0], { at: "E5", facing: "N" });
  assert.equal(run(away, 0, "pruefen wasser")[0].ok, false);
  Object.assign(away.robots[1], { at: "F4", facing: "W" });                  // auf E4 liegt noch Geröll
  assert.match(run(away, 1, "pruefen wasser")[0].msg, /Erst bergen/);
});

test("Alle Bauorte, Marker und Leitungen liegen auf der Karte zwischen echten Nachbarn", () => {
  for (const mission of Missions.list) {
    const state = newGame(mission.id, { robots: [0, 1, 2, 3, 4, 5] });
    const sites = [...state.markers.map((m) => m.at), ...state.builds.flatMap((b) => (b.at === "frei" ? [] : b.at)), ...GameMap.linesFor(mission).map((l) => l.at)];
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
  assert.equal(GameMap.clusters.length, 36);
  const cluster = GameMap.clusterOf("E5");
  for (const field of ["F5", "E6", "F6"]) assert.equal(GameMap.clusterOf(field), cluster);
  assert.notEqual(GameMap.clusterOf("G5"), cluster);
  const look = (nr) => GameMap.clusterState(cluster, { nr });
  assert.deepEqual([look(1), look(2), look(5)], ["ruined", "growing", "thriving"]);
  for (const mission of Missions.list.filter((m) => m.nr)) assert.ok(GameMap.improvedBy(mission).length > 0, `Mission ${mission.nr} verbessert kein Cluster`);
});

test("Anzeige: Das Ziel eines Bau-Würfels ist die Leitung oder das Feld vor dem Roboter", () => {
  const state = newGame("m02");
  Object.assign(state.robots[0], { at: "E5", facing: "E" });
  assert.equal(Actions.targetOf(state, state.robots[0], "reparieren"), "E5|F5");
  assert.equal(Actions.targetOf(state, state.robots[0], "sammeln"), "E5");
});

test("Mission 10: Eine Zusage an das falsche Angebot lässt die Aufgabe offen", () => {
  const state = newGame("m10");
  const { real } = Engine.mission(state).offer(state);
  state.robots[0].at = real === "G9" ? "H10" : "G9";
  run(state, 0, "funk");
  assert.equal(state.tasks["10.4"], false);
});

test("Fähigkeiten wirken nur, wenn sie eingeschaltet sind", () => {
  const off = newGame("m06");
  run(off, 0, "links vor2 vor");                             // D6 → D4, dann Berg auf D3
  assert.equal(off.robots[0].at, "D4");
  const on = newGame("m06", { rules: { abilities: true } });
  assert.ok(run(on, 0, "links vor2 vor").every((r) => r.ok)); // Kim fliegt über den Berg …
  assert.equal(on.robots[0].at, "D4");                       // … darf dort aber nicht landen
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
