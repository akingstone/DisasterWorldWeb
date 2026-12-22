/* Prüft für jede Mission mit 2 bis 6 Robotern, dass sie an einem Tag lösbar ist,
   und zwar mit mehreren Zufallslagen (Marker, 12-seitiger Würfel, Angebotskarten).
   Die Tabelle am Ende zeigt, wie viel Energie der gefundene Lösungsweg übrig lässt. */
const test = require("node:test");
const assert = require("node:assert");
const { Engine, Missions, Planner } = require("./load-game.js");

const seeds = [1, 2, 3, 4];
const table = {};

for (const mission of Missions.list) {
  test(`${mission.nr}. ${mission.title}: mit 2 bis 6 Robotern lösbar`, () => {
    table[mission.nr] = {};
    for (let count = 2; count <= 6; count++) {
      const rest = seeds.map((seed) => {
        const options = {
          missionId: mission.id, robots: [0, 1, 2, 3, 4, 5].slice(0, count), seed,
          rules: { openMarkers: seed % 2 === 0 },       // Kapitel 2 mit offenen und verdeckten Markern
        };
        const { state, events, days, solved } = Planner.solve(Engine.createState(options));
        assert.ok(solved, `${count} Roboter, Zufall ${seed}: nicht gelöst`);
        assert.equal(days, 1, `${count} Roboter, Zufall ${seed}: ${days} Tage`);
        // Dieselben Ereignisse ergeben denselben Spielzustand
        assert.deepEqual(Engine.replay(options, events), state);
        return state.robots.reduce((sum, robot) => sum + robot.energy, 0);
      });
      table[mission.nr][`${count} Roboter`] = Math.min(...rest);
    }
  });

  test(`${mission.nr}. ${mission.title}: auch mit Fähigkeiten lösbar`, () => {
    for (let count = 2; count <= 6; count++) {
      const robots = [5, 4, 3, 2, 1, 0].slice(0, count);
      const { solved } = Planner.solve(Engine.createState({ missionId: mission.id, robots, seed: 1, rules: { abilities: true } }));
      assert.ok(solved, `${count} Roboter`);
    }
  });
}

test.after(() => {
  console.log("Übrige Energie der ganzen Gruppe nach dem Lösungsweg (kleinster Wert):");
  console.table(table);
});
