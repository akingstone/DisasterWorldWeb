/* Katastrophen bei 3, 6 und 9 Uhr: Wann kommen sie, was sperren sie, und bleibt jede Mission lösbar? */
const test = require("node:test");
const assert = require("node:assert");
const { Commands, Disasters, Engine, GameMap, Missions, Planner, Rules } = require("./load-game.js");

const heroes = [0, 1, 2, 3, 4, 5];
const newGame = (missionId, options = {}) => Engine.createState({ missionId, robots: heroes.slice(0, 3), seed: 1, ...options });
const night = (state) => Engine.apply(state, { type: "endDay" });

test("Die Uhr löst bei 3, 6 und 9 eine Katastrophe aus, auch wenn sie die Stunde überspringt", () => {
  for (const [clock, hours, id] of [[0, 2, null], [0, 3, "hitze"], [2, 3, "hitze"], [3, 2, null], [5, 1, "flut"], [2, 4, "flut"], [8, 3, "sturm"], [2, 8, "sturm"]]) {
    const state = newGame("m01", { clock });
    Engine.advanceClock(state, hours);
    assert.equal(state.nextDisaster, id, `${clock} + ${hours}`);
    assert.equal(state.disaster, null);                      // sie kommt erst am Morgen
  }
});

test("Ist die Uhr ausgeschaltet, gibt es keine Katastrophen", () => {
  const state = newGame("m01", { rules: { clockOn: false } });
  Engine.advanceClock(state, 9);
  assert.equal(state.nextDisaster, null);
});

test("Eine Katastrophe kommt am Morgen und dauert einen Tag", () => {
  const state = newGame("m01", { clock: 2, rules: { clockPerTask: false } });
  night(state);
  assert.equal(state.disaster.id, "hitze");
  assert.equal(state.disaster.at.length, 1);
  assert.equal(state.nextDisaster, null);
  night(state);
  assert.equal(state.disaster, null);
});

test("Der Wirbelsturm kostet 2 Energie, aber nie mehr, als da ist", () => {
  const calm = newGame("m01");
  const storm = newGame("m01", { disaster: "sturm" });
  assert.deepEqual(storm.robots.map((r) => r.energy), calm.robots.map((r) => r.energy - 2));
  assert.deepEqual(newGame("m01", { disaster: "sturm", rules: { startEnergy: 1 } }).robots.map((r) => r.energy), [0, 0, 0]);
});

test("Auf einem gesperrten Feld hält niemand an, nur Kim und bei Hochwasser Thabo kommen mit „Zwei Felder“ darüber", () => {
  const drive = (hero, id, names, { at = ["E5"], from = "D5", facing = "E", abilities = true } = {}) => {
    const state = Engine.createState({ missionId: "m01", robots: [hero, 1, 2], seed: 1, rules: { abilities } });
    state.disaster = { id, at };
    Object.assign(state.robots[0], { at: from, facing });
    assert.equal(Engine.startTurn(state, 0, Commands.codes(names)), null);
    const { msg } = Engine.stepTurn(state);
    while (state.turn) Engine.stepTurn(state);
    return [state.robots[0].at, msg];
  };
  const [kim, louis, thabo] = [0, 1, 5];
  assert.equal(drive(louis, "hitze", "vor2")[0], "D5");
  assert.equal(drive(kim, "hitze", "vor2")[0], "F5");
  assert.equal(drive(kim, "hitze", "vor2", { abilities: false })[0], "D5");
  assert.equal(drive(thabo, "flut", "vor2")[0], "F5");
  assert.equal(drive(thabo, "sturm", "vor2")[0], "D5");
  // „Vorwärts“ würde darauf anhalten, auch zweimal hintereinander, und „Zwei Felder“ darf nicht darauf enden
  for (const [hero, id] of [[kim, "hitze"], [thabo, "flut"]]) {
    const [at, msg] = drive(hero, id, "vor vor");
    assert.equal(at, "D5");
    assert.match(msg, /nicht anhalten.*„Zwei Felder“/);
    assert.equal(drive(hero, id, "vor2", { from: "C5" })[0], "D5");
    assert.equal(drive(hero, id, "vor2", { at: ["E5", "F5"] })[0], "D5");          // zwei hintereinander
  }
  assert.match(drive(kim, "hitze", "vor2", { at: ["E5", "F5"] })[1], /dahinter liegt ein Buschfeuer auf F5/);
  assert.equal(drive(kim, "hitze", "vor2", { at: ["A5"], from: "B5", facing: "W" })[0], "B5");      // dahinter ist der Rand der Karte
});

for (const mission of Missions.list.filter((m) => m.chapter > 0)) {
  test(`${Missions.label(mission)} ${mission.title}: mit jeder Katastrophe lösbar`, () => {
    for (let count = Rules.minRobots; count <= Rules.maxRobots; count++) {
      for (const { id, hour, fields, onlyShore } of Disasters.list) {
        for (const seed of [1, 2]) {
          const name = `${count} Roboter, ${id}, Zufall ${seed}`;
          const options = { missionId: mission.id, robots: heroes.slice(0, count), seed, clock: hour, disaster: id, rules: { abilities: seed === 2 } };
          const start = Engine.createState(options);
          const { at } = start.disaster;
          assert.ok(at.length === fields && new Set(at).size === fields, `${name}: ${at}`);
          assert.ok(at.every((field) => (!onlyShore || Disasters.isShore(field)) && !GameMap.isInCity(field) && !Disasters.neededFields(start).has(field)), `${name}: ${at}`);
          const { solved, days, events, state } = Planner.solve(start, undefined, { tries: 12 });
          assert.ok(solved && days <= 2, `${name}: ${solved ? days : "nicht"} gelöst`);
          assert.deepEqual(Engine.replay(options, events), state);
          assert.ok(days > 1 || state.robots.every((robot) => !at.includes(robot.at)), `${name}: steht auf einem gesperrten Feld`);
        }
      }
    }
  });
}
