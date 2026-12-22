/* Prüft die Spielregeln ohne Browser. Aufruf im Projektordner: node --test tests/ */
const test = require("node:test");
const assert = require("node:assert");
const { GameMap, Commands, Engine } = require("./load-game.js");

function newGame(missionId, options = {}) {
  return Engine.createState({ missionId, robots: [0, 1], seed: 1, ...options });
}

/* Führt ein Programm aus und sammelt die Ergebnisse aller Schritte */
function run(state, robot, program) {
  assert.equal(Engine.startTurn(state, robot, program), null);
  const results = [];
  while (state.turn) results.push(Engine.stepTurn(state));
  return results;
}

test("Die Karte hat 12 × 12 Felder", () => {
  assert.equal(GameMap.terrain.length, 144);
});

test("Der Kartenausschnitt des Kapitels ist der Rand", () => {
  const state = newGame("m00");
  const results = run(state, 0, ["1.4", "1.1", "1.1"]);      // von D6 bis G6, dann ist Kapitel 1 zu Ende
  assert.equal(results[2].ok, false);
  assert.equal(state.robots[0].at, "G6");
});

test("Mehr Roboter: weniger Startenergie, größere Mengen", () => {
  const state = newGame("m01", { robots: [0, 1, 2, 3, 4, 5] });
  assert.equal(state.robots[0].energy, 6);
  assert.equal(state.targets[0].amount, 5);
});

test("Ein Roboter trägt nur 1 Ressource, in Kapitel 4 sind es 2", () => {
  const early = newGame("m05");
  assert.equal(run(early, 0, ["1.4", "1.1", "3.3", "3.3"])[3].ok, false);
  const late = newGame("m16");
  assert.ok(run(late, 0, ["3.2", "3.2"]).every((r) => r.ok));
  assert.equal(late.robots[0].load.length, 2);
});

test("Jeder Roboter fährt einmal pro Tag, nachts gibt es 2 Energie", () => {
  const state = newGame("m05");
  run(state, 0, ["1.4", "1.1", "3.3"]);
  assert.match(Engine.startTurn(state, 0, ["1.1"]), /schon dran/);
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.robots[0].at, "G6");
  assert.equal(state.robots[0].energy, 10);                  // 9 + 2, höchstens 10
  assert.equal(state.clock, 4);                              // 4 offene Aufgaben
});

test("Um Mitternacht ist das Spiel verloren", () => {
  const state = newGame("m05", { clock: 9 });
  Engine.apply(state, { type: "endDay" });
  assert.equal(state.status, "lost");
});

test("Stromausfall bricht das Programm ab und stellt die Uhr vor", () => {
  const state = newGame("m05", { rules: { startEnergy: 1 } });
  const results = run(state, 0, ["2.1", "2.1", "1.1"]);
  assert.equal(results.length, 2);
  assert.ok(results[1].outage);
  assert.equal(state.clock, 1);
  assert.equal(state.robots[0].at, "D6");
});

test("Suchen: Nur ein anderer Roboter darf den Fund holen", () => {
  const state = newGame("m05");
  run(state, 0, ["1.4", "1.1", "1.3", "1.4", "2.4"]);        // G8, Menschen scannen
  const [person] = state.items;
  assert.equal(person.foundBy, 0);
  state.robots[0].at = person.at;
  state.robots[0].moved = false;
  assert.equal(run(state, 0, ["3.5"])[0].ok, false);
  state.robots[1].at = person.at;
  assert.equal(run(state, 1, ["3.5"])[0].ok, true);
});

test("Schleife und Bedingung: Elektroschrott in Mission 12 finden", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const state = newGame("m12", { seed });
    state.obstacles = [];                                    // hier geht es nur um das Programm
    run(state, 0, ["1.1", "1.3", "6.3", "1.1", "2.5", "5.1", "3.4", "5.3", "6.1"]);
    assert.deepEqual([...state.robots[0].load], ["elektroschrott"]);
    assert.equal(state.robots[0].energy, 10 - 3 - 1 - 2);    // 3 Scans, 1 Sammeln, 2 weitere Wiederholungen
  }
});

test("„Sonst“ läuft nur, wenn nichts gefunden wurde", () => {
  const state = newGame("m06");
  run(state, 0, ["5.1", "1.2", "5.2", "1.5", "5.3"]);        // noch nichts gescannt: Sonst-Teil
  assert.equal(state.robots[0].facing, "W");
});

test("Blöcke ohne passendes Ende werden erkannt", () => {
  assert.match(Commands.findBlocks(["6.3", "1.1"]).error, /fehlt das Ende/);
  assert.match(Commands.findBlocks(["6.3", "5.1", "6.1", "5.3"]).error, /keinen passenden Anfang/);
  assert.equal(Commands.findBlocks(["6.3", "5.1", "5.3", "6.1"]).error, null);
});

test("Mission 10: Eine Zusage an das falsche Angebot lässt die Aufgabe offen", () => {
  const state = newGame("m10");
  const { real } = Engine.mission(state).offer(state);
  state.robots[0].at = real === "G9" ? "H10" : "G9";
  run(state, 0, ["4.6"]);
  assert.equal(state.tasks["10.4"], false);
});

test("Fähigkeiten wirken nur, wenn sie eingeschaltet sind", () => {
  const program = ["1.2", "1.4", "1.1"];                     // D6 → D4, dann Berg auf D3
  const off = newGame("m06");
  run(off, 0, program);
  assert.equal(off.robots[0].at, "D4");
  const on = newGame("m06", { rules: { abilities: true } });
  assert.ok(run(on, 0, program).every((r) => r.ok));         // Kim fliegt über den Berg …
  assert.equal(on.robots[0].at, "D4");                       // … darf dort aber nicht landen
});
