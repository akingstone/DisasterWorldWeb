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

test("Jedes Kapitel hat 5 Missionen, dazu gibt es 7 Tutorials", () => {
  assert.deepEqual(Missions.chapters.map(({ nr }) => Missions.inChapter(nr).length), [5, 5, 5, 5]);
  assert.equal(Missions.inChapter(0).length, 7);
  const missions = Missions.list.filter((m) => m.chapter > 0);
  assert.deepEqual(missions.filter((m) => !m.label).map((m) => m.nr), Array.from({ length: 17 }, (_, i) => i + 1));
  assert.deepEqual(missions.filter((m) => m.label).map((m) => m.label), ["KI 1", "KI 2", "KI 4"]);
  assert.deepEqual(missions.map((m) => m.nr), missions.map((m) => m.nr).sort((a, b) => a - b));       // die Reihenfolge stimmt
});

test("Im Tutorial kommt mit jeder Mission eine Würfelgruppe dazu", () => {
  assert.deepEqual(Missions.inChapter(0).map((m) => m.newDice || 0), [1, 2, 3, 4, 5, 6, 0]);      // T7 verbindet Bekanntes
  assert.match(Engine.startTurn(newGame("t1"), 0, Commands.codes("reparieren")), /noch nicht gibt/);
});

test("Vor jedem Kapitel übt das Tutorial genau die neuen Würfelgruppen", () => {
  let known = [];
  for (const { nr, tutorials } of Missions.chapters) {
    const groups = Missions.diceGroups(Missions.inChapter(nr)[0]).map((group) => group.id);
    const added = groups.filter((id) => !known.includes(id));
    const trained = tutorials.map((id) => Missions.byId(id).newDice).filter(Boolean);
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

test("Grammatik: Wenn Prüfen Technik Gefunden? (Nicht) Dann … Sonst … Ende", () => {
  assert.equal(parseError("wenn pruefen technik gefunden dann reparieren ende"), null);
  assert.equal(parseError("wenn scannen mensch gefunden dann vor ende"), null);
  assert.equal(parseError("mal3 wenn pruefen technik gefunden nicht dann vor sonst links ende schleifenende"), null);
  assert.equal(parseError("wenn scannen technik gefunden dann vor ende"), null);
});

test("Grammatik: Jede falsche Reihenfolge bekommt eine eigene Meldung", () => {
  const wrong = {
    "wenn dann vor ende": /Hinter „Wenn“ fehlt „Prüfen“/,
    "pruefen technik wenn gefunden dann vor ende": /Hinter „Wenn“ fehlt „Prüfen“/,
    "wenn pruefen gefunden dann vor ende": /Nach „Prüfen“ fehlt ein orangener/,
    "wenn pruefen technik dann vor ende": /fehlt noch „Gefunden\?“/,
    "wenn gefunden pruefen technik dann vor ende": /Hinter „Wenn“ fehlt „Prüfen“/,
    "wenn sammeln technik gefunden dann vor ende": /nicht „Sammeln“/,
    "wenn nicht gefunden dann vor ende": /Hinter „Wenn“ fehlt „Prüfen“/,
    "wenn pruefen technik nicht gefunden dann vor ende": /„Nicht“ steht hinter „Gefunden\?“/,
    "wenn pruefen technik gefunden vor ende": /danach fehlt „Dann“/,
    "wenn pruefen technik gefunden dann vor": /schließt den Dann-Teil/,
    "wenn pruefen technik gefunden dann vor sonst links": /schließt den Sonst-Teil/,
    "gefunden dann vor ende": /Vor „Gefunden\?“ fehlt „Wenn“/,
    "sonst": /Vor „Sonst“ fehlen/,
    "wenn pruefen technik gefunden dann vor sonst links sonst um ende": /schon ein „Sonst“/,
    "mal3 wenn pruefen technik gefunden dann schleifenende ende": /noch ein „Wenn“ offen/,
    "wenn pruefen technik gefunden dann mal3 vor ende": /noch eine Schleife offen/,
    "vor ende": /Vor „Ende“ fehlen/,
    "mal2 vor": /fehlt „Ende Schleife“/,
  };
  for (const [names, message] of Object.entries(wrong)) assert.match(parseError(names) || "kein Fehler", message, names);
});

test("Klammern: rund um die Frage, eckig um Dann-Teil, Sonst-Teil und Schleife", () => {
  const show = (names) => {
    const { brackets } = Commands.parse(Commands.codes(names));
    return names.split(" ").map((name, i) => `${brackets[i].before}${name}${brackets[i].after}`).join(" ");
  };
  assert.equal(show("wenn pruefen technik gefunden dann reparieren ende"), "wenn( pruefen technik gefunden) dann[ reparieren ]ende");
  assert.equal(show("wenn pruefen technik gefunden nicht dann vor sonst links ende"), "wenn( pruefen technik gefunden nicht) dann[ vor ]sonst[ links ]ende");
  assert.equal(show("mal3 vor schleifenende"), "mal3[ vor ]schleifenende");
  // auch bei einem Fehler stehen sie an der richtigen Stelle
  assert.equal(show("wenn sammeln technik gefunden dann vor ende"), "wenn( sammeln technik gefunden) dann[ vor ]ende");
  assert.equal(show("wenn pruefen technik gefunden"), "wenn( pruefen technik gefunden)");
});

test("Das Prüfen in der Frage kostet Energie und entscheidet, wie es weitergeht", () => {
  const program = "wenn pruefen technik gefunden dann links sonst rechts ende";
  for (const isBroken of [true, false]) {
    for (const negated of [false, true]) {
      const state = newGame("t5");
      Object.assign(state.markers.find((m) => m.at === "E4"), { hit: isBroken, amount: 1, kind: isBroken ? "stoerung" : "nichts" });
      place(state, 0, "D4", "E");
      const [result] = run(state, 0, negated ? program.replace("dann", "nicht dann") : program);
      assert.deepEqual([result.ok, result.cost], [true, 1]);
      assert.equal(state.robots[0].facing, isBroken !== negated ? "N" : "S");       // links = Dann-Teil, rechts = Sonst-Teil
    }
  }
});

test("Reicht die Energie für das Prüfen in der Frage nicht, gibt es einen Stromausfall", () => {
  const state = newGame("t5");
  state.robots[0].energy = 0;
  const results = run(state, 0, "wenn pruefen technik gefunden dann vor sonst vor ende");
  assert.equal(results.length, 1);
  assert.ok(results[0].outage);
});

test("Schleifen und Abladen kosten keine Energie", () => {
  const state = newGame("m11");
  place(state, 0, "J3");
  const results = run(state, 0, "sammeln pflanze um vor2 abladen pflanze mal6 rechts schleifenende");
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

test("Jeder Lösungsvorschlag kostet 3 Energie, im Tutorial nichts", () => {
  const state = newGame("m01");
  assert.equal(Engine.apply(state, { type: "hint", robot: 0 }), null);
  assert.equal(Engine.apply(state, { type: "hint", robot: 1 }), null);
  assert.deepEqual(state.robots.slice(0, 2).map((robot) => robot.energy), [7, 7]);
  const tutorial = newGame("t1", { rules: { hintCost: 0 } });
  Engine.apply(tutorial, { type: "hint", robot: 0 });
  assert.equal(tutorial.robots[0].energy, 10);
  state.robots[1].energy = 0;
  assert.match(Engine.apply(state, { type: "hint", robot: 1 }), /kostet/);
});

test("Wer etwas entdeckt, darf es selbst holen, und wer räumt, darf dort bauen", () => {
  const state = newGame("m04");
  run(state, 0, "vor2 scannen mensch");
  place(state, 0, state.items[0].at);
  state.robots[0].moved = false;
  assert.ok(run(state, 0, "retten mensch")[0].ok);
  const planet = newGame("m17");
  place(planet, 0, "C2", "N");
  assert.ok(run(planet, 0, "sammeln material bergen material vor baum").every((r) => r.ok));
});

test("Die Teamregel steht nur bei Missionen, in denen mit Material gebaut wird", () => {
  assert.deepEqual(Missions.teamRules(newGame("m14")), []);
  assert.match(Missions.teamRules(newGame("m01"))[0], /baut/);
});

test("Teamregel: Wer Material bringt, baut nicht selbst damit", () => {
  const state = newGame("m01");
  const results = run(state, 0, `${bringMaterial} reparieren`);
  assert.equal(results.at(-1).ok, false);
  assert.match(results.at(-1).msg, /Ein anderer/);
  assert.equal(run(state, 1, "um vor2 rechts vor2 reparieren").at(-1).ok, true);
  assert.equal(state.status, "won");
});

test("Am nächsten Tag gilt die Teamregel neu: Wer Material gebracht hat, darf damit bauen", () => {
  const state = newGame("m01");
  run(state, 0, bringMaterial);
  Engine.apply(state, { type: "endDay" });
  assert.ok(run(state, 0, "reparieren")[0].ok);
});

test("Ladung von gestern kommt in der Basis in den Gruppenvorrat", () => {
  const state = newGame("m03");
  place(state, 0, "C2");
  run(state, 0, "sammeln material");
  Engine.apply(state, { type: "endDay" });
  place(state, 0, "D4");                                     // hier liegt der Vorrat
  assert.ok(run(state, 0, "abladen material")[0].ok);
  assert.equal(state.stock.baumaterial, 1);
});

test("Medizin wird hergestellt, nicht repariert", () => {
  const { sides } = newGame("m11").builds.find((b) => b.id === "medizin");
  assert.deepEqual(sides, ["herstellen"]);
});

test("Planer: Wiederholungen werden zu Schleifen, das Programm tut dasselbe", () => {
  const state = newGame("t6");
  const program = Commands.codes("links links vor baum vor baum vor baum");
  const short = Planner.shorten(state, program);
  assert.deepEqual(short, Commands.codes("links links mal3 vor baum schleifenende"));
  assert.deepEqual(Planner.shorten(newGame("m01"), program), program);           // in Kapitel 1 gibt es noch keine Schleifen
});

for (const mission of Missions.list) {
  test(`${Missions.label(mission)} ${mission.title}: Lösungsvorschlag hält die Würfel-Grenze ein`, () => {
    for (const maxDice of [12, 20]) {
      const state = newGame(mission.id, { rules: { maxDice } });
      Planner.openDecisions(state).forEach((event) => Engine.apply(state, event));
      const program = Planner.suggest(state, 0);
      assert.ok(program.length <= maxDice, `Grenze ${maxDice}: ${program.length} Würfel`);
      if (program.length > 0) assert.equal(Engine.startTurn(state, 0, program), null);
    }
  });
}

/* Mission 12: die Marktstraße in einer Schleife räumen */
const clearStreet = "mal3 bergen material vor schleifenende";

test("Mission 12: Die Schleife räumt die Marktstraße, das Spiel zählt die gesparten Würfel", () => {
  const state = newGame("m12");
  place(state, 0, "J5", "N");
  assert.ok(run(state, 0, clearStreet).every((r) => r.ok));
  assert.equal(state.robots[0].at, "J2");
  assert.deepEqual([state.stats.loopDice, state.stats.plainDice], [5, 9]);
});

/* Annikas Testprogramm vom 31.12.2026: auf der I-Seite entlang, Start in der neuen Basis (H4) */
const alongI = "vor rechts vor links mal4 wenn pruefen technik gefunden dann reparieren ende links vor rechts schleifenende";
const alongJ = "vor2 rechts vor rechts mal4 wenn pruefen technik gefunden dann leitung ende rechts vor links schleifenende";

test("Mission 14: Ein kurzes Programm repariert jede Verteilung, von beiden Seiten der Leitung", () => {
  for (const program of [alongI, alongJ]) {
    const layouts = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const state = newGame("m14", { seed });
      state.obstacles = [];
      const broken = state.markers.filter((m) => m.set === "mast" && m.hit);
      layouts.add(broken.map((m) => m.at).join());
      const failed = run(state, 0, program).filter((r) => !r.ok);
      assert.ok(state.tasks["14.2"], `Zufall ${seed}`);
      assert.ok(failed.length <= (program === alongI ? 1 : 0));              // auf der I-Seite endet die Reihe am Berg (I1)
      assert.equal(state.robots[0].energy, 10 - 4 - 2 * broken.length);
      assert.equal(state.stats.savedEnergy, 2 * (4 - broken.length));
    }
    assert.ok(layouts.size > 3);
  }
});

test("Mission 12: Ein Roboter darf mit einer Schleife hin und zurück liefern", () => {
  const state = newGame("m12", { robots: [0, 1, 2, 3] });
  state.obstacles = [];
  state.built.push({ id: "recyclinganlage", at: "I5" });
  place(state, 0, "J5", "W");
  const results = run(state, 0, "mal4 sammeln technik vor abladen technik sammeln material um vor abladen material um schleifenende");
  assert.ok(results.every((r) => r.ok));
  assert.ok(state.tasks["12.4"] && state.tasks["12.5"]);
});

test("Mission 12: Müll lässt sich abladen, bevor die Recyclinganlage steht", () => {
  const state = newGame("m12", { robots: [0, 1, 2, 3] });
  state.obstacles = state.obstacles.filter((o) => o.at !== "I5");
  place(state, 0, "I4", "N");
  assert.ok(run(state, 0, "bergen material um vor abladen material").every((r) => r.ok));
});

test("Bau-Würfel wirken auf das Feld, auf dem der Roboter steht", () => {
  const state = newGame("t4");
  place(state, 0, "A4", "N");                                // schaut auf A3, steht aber daneben
  assert.match(run(state, 0, "baum")[0].msg, /auf dem Feld stehen/);
  place(state, 1, "A3");
  assert.equal(run(state, 1, "baum")[0].ok, true);
});

test("Was zwischen zwei Feldern liegt, baut und repariert man von beiden Seiten mit Blick dorthin", () => {
  for (const mission of Missions.list) {
    const state = newGame(mission.id, { robots: [0, 1, 2, 3, 4, 5] });
    for (const site of state.builds.flatMap((b) => b.at).filter((at) => GameMap.isLine(at))) {
      for (const at of GameMap.fieldsOf(site)) {
        const works = Engine.directions.filter((facing) => Actions.isAtSite(state, { at, facing }, site));
        assert.equal(works.length, 1, `${mission.id} ${site} von ${at}`);
        assert.ok(Engine.isFacing({ at, facing: works[0] }, site));
      }
    }
  }
});

test("Schaut der Roboter an der Leitung vorbei, sagt das Spiel, was fehlt", () => {
  const state = newGame("ki1", { robots: [0, 1, 2, 3, 4, 5] });
  place(state, 0, "C4", "N");
  assert.match(run(state, 0, "leitung")[0].msg, /hinschauen/);
});

test("Auf der kaputten Brücke kann man nicht stehen: Gebaut wird vom Ufer aus", () => {
  const state = newGame("m07");
  place(state, 0, "D2", "E");
  assert.equal(Actions.isAtSite(state, state.robots[0], "E2"), true);
  place(state, 0, "D2", "N");
  assert.equal(Actions.isAtSite(state, state.robots[0], "E2"), false);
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
  for (const mission of Missions.list) assert.equal(GameMap.clusterState(GameMap.clusterOf("C4"), mission), "thriving");     // die sichere Stadt
  for (const c of GameMap.clusters) assert.equal(GameMap.clusterState(c, { nr: 18 }), "thriving", c.name);                   // am Ende ist alles grün
  for (const mission of Missions.list.filter((m) => m.nr && !m.label)) assert.ok(GameMap.improvedBy(mission).length > 0, `Mission ${mission.nr} verbessert kein Cluster`);
});

test("Anzeige: Das Ziel eines Bau-Würfels ist die Leitung neben dem Roboter oder sein eigenes Feld", () => {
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

test("Die Würfel-Grenze richtet sich nach dem Kapitel, eine feste Zahl gilt überall", () => {
  assert.equal(newGame("m01").rules.maxDice, 0);
  assert.equal(newGame("m14").rules.maxDice, 28);
  assert.equal(newGame("m14", { rules: { maxDice: 0 } }).rules.maxDice, 0);
  assert.equal(newGame("t7").rules.maxDice, 0);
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

test("Klammern und Energie-Vorschau vertragen auch halbfertige Bedingungen", () => {
  const full = Commands.codes("mal3 wenn pruefen technik gefunden nicht dann vor sonst links ende schleifenende");
  const { rules } = newGame("t5");
  for (let length = 0; length <= full.length; length++) {
    const part = full.slice(0, length);
    assert.equal(Commands.parse(part).brackets.length, length);
    assert.ok(Engine.programCost(part, rules, null) >= 0);
  }
});

test("Das Rationslager E4 gibt es erst nach Mission 4", () => {
  const hasCamp = (id) => GameMap.placesFor(Missions.list.find((m) => m.id === id)).some((place) => place.at === "E4");
  for (const id of ["t3", "m01", "m03", "m04"]) assert.equal(hasCamp(id), false, id);
  for (const id of ["ki1", "m05", "m15"]) assert.equal(hasCamp(id), true, id);
});

test("Tutorial 7: Jeder Roboter schafft seinen Weg mit einer Schleife und einer Bedingung", () => {
  // je Weg das Startfeld und die Anfahrt, wie man sie von Hand legt
  const starts = [["H4", "vor2 rechts vor um"], ["H4", "um"], ["C4", "vor2 links"], ["C4", "vor2 rechts vor links vor um"], ["C4", "um vor2 rechts"], ["C4", "um vor rechts"]];
  for (const count of [3, 4, 5, 6]) {
    for (let seed = 1; seed <= 6; seed++) {
      const state = newGame("t7", { seed, robots: [0, 1, 2, 3, 4, 5].slice(0, count) });
      state.robots.forEach((robot, i) => {
        const [base, way] = starts[i];
        Engine.apply(state, { type: "base", robot: i, at: base });
        const results = run(state, i, `${way} mal3 wenn pruefen technik gefunden dann reparieren ende vor schleifenende`);
        assert.ok(results.every((r) => r.ok), `${count} Roboter, Weg ${i + 1}`);
      });
      assert.ok(state.tasks["T7.1"]);
    }
  }
});
