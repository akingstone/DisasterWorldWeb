const TutorialSchleife = {
  id: "t6", nr: 0, label: "T6", chapter: 0, area: 0, dice: [1, 2, 3, 4, 5, 6], newDice: 6, title: "Bäume in Reihen: der Schleifen-Würfel", sdg: null,
  rows: [["D7", "D8", "D9"], ["D5", "C5", "B5"], ["E7", "E8", "E9"], ["C7", "B7", "A7"], ["D4", "C4", "B4"], ["E10", "F10", "G10"]],
  story: "Rund um die Basis sollen Baumreihen wachsen. Immer wieder pflanzen und fahren: Das geht mit einer Schleife viel kürzer.",
  reward: "Die Baumreihen spenden Schatten. Das Training ist geschafft.",
  fields(n) { return this.rows.slice(0, n).flat(); },
  setup(n) {
    return {
      builds: [{ id: "baum", at: this.fields(n), sides: ["baum"], oncePerField: true, text: "Ein Baum ist gepflanzt" }],
      limits: [{ type: "build", what: "baum", name: "Baum", max: 3 }],
    };
  },
  tasks: [{
    id: "T6.1", groups: [1, 4, 6],
    text: (n) => `Jeder Roboter pflanzt eine Reihe aus 3 Bäumen: ${TutorialSchleife.rows.slice(0, n).map((row) => row.join("-")).join(", ")}.`,
    hint: "Stellt den Roboter vor die Reihe, Blick zum ersten Feld. Dann: 3× wiederholen, Baum pflanzen, Vorwärts, Ende Schleife. Schleifen kosten keine Energie, die Befehle darin schon.",
    done: (s) => MissionTools.built(s, "baum") >= 3 * s.robots.length,
  }],
  plan(s) {
    return this.rows.slice(0, s.robots.length).flatMap((row) => {
      const open = row.filter((at) => !MissionTools.builtAt(s, "baum", at));
      return open.length > 0 ? [{ steps: open.map((at) => [`>${at}`, "baum"]) }] : [];
    });
  },
  fact: "Schleifen gibt es in fast jeder Programmiersprache. Ein Computer kann damit etwas millionenfach wiederholen, ohne müde zu werden.",
};
