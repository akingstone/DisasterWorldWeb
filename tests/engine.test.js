/* Prüft die Spiellogik ohne Browser. Aufruf im Projektordner: node --test tests/ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

/* Lädt die Dateien aus js/shared/ in der Reihenfolge, in der index.html sie einbindet. */
function loadGame() {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const files = [...html.matchAll(/src="(js\/shared\/[^"]+)"/g)].map((match) => match[1]);
  const code = files.map((file) => fs.readFileSync(path.join(root, file), "utf8")).join("\n");
  return vm.runInNewContext(`${code}\n({ GameMap, Rules, Engine, Missions })`);
}

const { GameMap, Rules, Engine, Missions } = loadGame();

function run(program, rules = Rules.defaults) {
  const state = Engine.createState(rules);
  const results = program.map((code) => Engine.step(state, code, rules));
  return { state, results };
}

test("Die Karte hat 12 × 12 Felder", () => {
  assert.equal(GameMap.terrain.length, 144);
});

for (const mission of Missions.list) {
  test(`Die Musterlösung löst „${mission.title}“ ohne Fehler`, () => {
    const { state, results } = run(mission.solution.program);
    const done = mission.check(state);
    assert.ok(results.every((result) => result.ok));
    assert.ok(mission.tasks.every((task) => done[task.id]));
  });
}

test("Berge blockieren den Weg", () => {
  // von D6 nach Norden: D5, D4, dann Berg auf D3
  const { state, results } = run(["1.2", "1.4", "1.1"]);
  assert.equal(results[2].ok, false);
  assert.equal(Engine.currentField(state), "D4");
});

test("Ein Roboter trägt nur 1 Ressource", () => {
  const { state, results } = run(["1.4", "1.1", "3.3", "3.3"]);
  assert.equal(results[3].ok, false);
  assert.equal(state.carry.metall, 1);
});

test("Ohne genug Energie wird ein Befehl übersprungen", () => {
  const { state, results } = run(["2.1", "2.1"], { ...Rules.defaults, startEnergy: 1 });
  assert.equal(results[1].cost, 0);
  assert.equal(state.energy, 0);
});
