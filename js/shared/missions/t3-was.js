const TutorialWas = {
  id: "t3", nr: 0, label: "T3", chapter: 0, area: 0, dice: [1, 2, 3], newDice: 3, title: "Vorräte holen: der Was-Würfel", sdg: null,
  supplies: [
    { at: "G7", kind: "wasser", text: "Wasser vom Brunnen (G7)" },
    { at: "F8", kind: "nahrung", text: "Nahrung aus dem Rationslager (F8, Würfel „Pflanze“)" },
    { at: "G6", kind: "baumaterial", text: "Baumaterial vom Bauhof (G6, Würfel „Material“)" },
    { at: "F6", kind: "technik", text: "Technik aus der Fabrik (F6)" },
    { at: "A6", kind: "saatgut", text: "Saatgut aus dem Labor (A6, Würfel „Pflanze“)" },
    { at: "E6", kind: "elektroschrott", text: "Elektroschrott aus der Reparatur-Station (E6, Würfel „Technik“)" },
  ],
  story: "Bevor es richtig losgeht, füllt ihr die Basis auf. Der orangene Würfel sagt, was ein Roboter sammelt oder ablädt.",
  reward: "Die Basis ist gut ausgestattet.",
  setup(n) {
    const needed = this.supplies.slice(0, n);
    return {
      sources: needed.map(({ at, kind }) => ({ at, kind })),
      targets: needed.map(({ kind }) => ({ at: "D6", kind, amount: 1 })),
      limits: [{ type: "take", what: "*", max: 1 }],
    };
  },
  tasks: [{
    id: "T3.1", groups: [1, 2, 3],
    text: (n) => `Jeder Roboter holt etwas anderes und bringt es zur Basis (D6): ${TutorialWas.supplies.slice(0, n).map((supply) => supply.text).join(", ")}.`,
    hint: "Am Fundort „Sammeln“ und den passenden Was-Würfel, in der Basis „Abladen“ und denselben Was-Würfel. Abladen kostet keine Energie.",
    done: (s) => s.targets.every((target) => MissionTools.delivered(s, "D6", target.kind) > 0),
  }],
  plan: (s) => s.sources
    .filter(({ kind }) => !MissionTools.delivered(s, "D6", kind))
    .map(({ at, kind }) => MissionTools.carry(at, "D6", Things[kind].what)),
  fact: "Roboter unterscheiden Dinge mit Sensoren. Eine Kamera zum Beispiel erkennt Farben und Formen, ein Programm ordnet sie dann einer Gruppe zu.",
};
