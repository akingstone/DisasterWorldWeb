/* Prüft jede Mission mit jeder Zahl von Robotern und mehreren Zufallslagen (Marker, 12-seitiger Würfel, Angebotskarten):
     - Sie ist an einem Tag lösbar, und im Lösungsweg hilft jeder Roboter mit.
     - Ein Roboter allein schafft sie nicht an einem Tag (im Tutorial egal, dort übt am besten jeder einmal).
   Die Tabelle am Ende zeigt, wie viel Energie der gefundene Lösungsweg übrig lässt. */
const test = require("node:test");
const assert = require("node:assert");
const { Engine, Missions, Planner, Rules } = require("./load-game.js");

const seeds = [1, 2, 3, 4];
const table = {};

for (const mission of Missions.list) {
  const name = `${Missions.label(mission)} ${mission.title}`;

  test(`${name}: mit jeder Zahl von Robotern lösbar, alle helfen mit`, () => {
    table[Missions.label(mission)] = {};
    for (let count = Rules.minRobots; count <= Rules.maxRobots; count++) {
      const rest = seeds.map((seed) => {
        const options = {
          missionId: mission.id, robots: [0, 1, 2, 3, 4, 5].slice(0, count), seed,
          rules: { abilities: false, openMarkers: seed % 2 === 0 },       // Kapitel 2 mit offenen und verdeckten Markern
        };
        const { state, events, days, solved } = Planner.solve(Engine.createState(options));
        assert.ok(solved, `${count} Roboter, Zufall ${seed}: nicht gelöst`);
        assert.equal(days, 1, `${count} Roboter, Zufall ${seed}: ${days} Tage`);
        const helps = (robot) => (mission.id === "t1" ? robot.commands : robot.stats.actions) > 0;
        assert.ok(state.robots.every(helps), `${count} Roboter, Zufall ${seed}: ein Roboter hat nichts zu tun`);
        // Dieselben Ereignisse ergeben denselben Spielzustand
        assert.deepEqual(Engine.replay(options, events), state);
        return state.robots.reduce((sum, robot) => sum + robot.energy, 0);
      });
      table[Missions.label(mission)][`${count} Roboter`] = Math.min(...rest);
    }
  });

  if (mission.chapter > 0) test(`${name}: ein Roboter allein schafft es nicht an einem Tag`, () => {
    for (let count = Rules.minRobots; count <= Rules.maxRobots; count++) {
      for (const [seed, abilities] of [[1, false], [2, true]]) {
        const start = Engine.createState({ missionId: mission.id, robots: [0, 1, 2, 3, 4, 5].slice(0, count), seed, rules: { abilities, clockOn: false } });
        for (const backwards of [false, true]) {
          const { solved, days } = Planner.play(start, [0], Planner.quotas.everything, backwards);
          assert.ok(!solved || days > 1, `${count} Roboter, Zufall ${seed}`);
        }
      }
    }
  });

  test(`${name}: auch mit Fähigkeiten lösbar`, () => {
    for (let count = Rules.minRobots; count <= Rules.maxRobots; count++) {
      for (const heroes of [[0, 1, 2, 3, 4, 5], [5, 4, 3, 2, 1, 0]]) {
        const { solved, days } = Planner.solve(Engine.createState({ missionId: mission.id, robots: heroes.slice(0, count), seed: 1, rules: { abilities: true } }));
        assert.ok(solved, `${count} Roboter`);
        // Mission 17 verlangt jede Fähigkeit. Zu zweit klappt das je nach Figuren erst am zweiten Tag.
        assert.ok(days === 1 || (mission.id === "m17" && days === 2), `${count} Roboter, ${days} Tage`);
      }
    }
  });
}

test.after(() => {
  console.log("Übrige Energie der ganzen Gruppe nach dem Lösungsweg (kleinster Wert):");
  console.table(table);
});
