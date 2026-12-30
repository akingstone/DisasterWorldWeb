/* Mit eigenen Ideen ist jede Mission an einem Tag zu schaffen (siehe missions.test.js).
   Folgen alle nur den Lösungsvorschlägen und bezahlen sie, dauert sie genau einen Tag länger, mit 3 bis 6 Robotern.
   Im Tutorial gilt das nicht. */
const test = require("node:test");
const assert = require("node:assert");
const { Engine, Missions, Planner, Rules } = require("./load-game.js");

function playWithHints(options) {
  const state = Engine.createState(options);
  const decide = () => Planner.openDecisions(state).forEach((event) => Engine.apply(state, event));
  while (state.status === "playing" && state.day <= 5) {
    for (const { id } of state.robots) {
      decide();
      if (state.status !== "playing") break;
      const paid = Engine.copy(state);
      if (Engine.payHint(paid, id)) continue;                // dafür reicht die Energie nicht
      const program = Planner.suggest(paid, id);
      if (program.length === 0) continue;                    // ein leerer Vorschlag kostet nichts
      Engine.apply(state, { type: "hint", robot: id });
      assert.equal(Engine.apply(state, { type: "turn", robot: id, program }), null);
    }
    decide();
    if (state.status === "playing") Engine.apply(state, { type: "endDay" });
  }
  return state;
}

for (const mission of Missions.list.filter((m) => m.chapter > 0)) {
  test(`${Missions.label(mission)} ${mission.title}: nur mit Vorschlägen genau 2 Tage`, () => {
    for (let count = Rules.minRobots; count <= Rules.maxRobots; count++) {
      for (const [seed, heroes] of [[1, [0, 1, 2, 3, 4, 5]], [2, [5, 4, 3, 2, 1, 0]]]) {
        const { status, day } = playWithHints({ missionId: mission.id, robots: heroes.slice(0, count), seed, rules: { clockOn: false } });
        assert.deepEqual([status, day], ["won", 2], `${count} Roboter, Zufall ${seed}`);
      }
    }
  });
}
