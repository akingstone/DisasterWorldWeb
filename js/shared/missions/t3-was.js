const TutorialWas = {
  id: "t3", nr: 0, label: "T3", chapter: 0, area: 0, dice: [1, 2, 3], newDice: 3, title: "Vorräte holen: der Was-Würfel", sdg: null,
  supplies: [
    { at: "C3", kind: "nahrung", text: "Nahrung aus dem Rationslager der Stadt (C3, Würfel „Pflanze“)" },
    { at: "C5", kind: "baumaterial", text: "Baumaterial aus der Recyclinganlage (C5, Würfel „Material“)" },
    { at: "D1", kind: "wasser", shore: ["C1", "D2"], text: "Wasser von der Quelle (D1, schöpfen auf C1 oder D2)" },
    { at: "A2", kind: "technik", text: "Technik aus der Fabrik (A2)" },
    { at: "D3", kind: "saatgut", text: "Saatgut aus dem Labor (D3, Würfel „Pflanze“)" },
    { at: "B3", kind: "medizin", text: "Medizin aus dem Krankenhaus (B3, Würfel „Pflanze“)" },
  ],
  story: "Bevor es richtig losgeht, füllt ihr die Basis auf. Der orangene Würfel sagt, was ein Roboter sammelt oder ablädt.",
  reward: "Die Basis ist gut ausgestattet.",
  setup(a, random, n) {
    const needed = this.supplies.slice(0, n);
    return {
      sources: needed.map(({ text, ...source }) => source),
      targets: needed.map(({ kind }) => ({ at: "C4", kind, amount: 1 })),
      limits: [{ type: "take", what: "*", max: 1 }],
    };
  },
  tasks: [{
    id: "T3.1", groups: [1, 2, 3],
    text: (a, n) => `Jeder Roboter holt etwas anderes und bringt es zur Basis (C4): ${TutorialWas.supplies.slice(0, n).map((supply) => supply.text).join(", ")}.`,
    hint: "Am Fundort „Sammeln“ und den passenden Was-Würfel, in der Basis „Abladen“ und denselben Was-Würfel. Abladen kostet keine Energie.",
    done: (s) => s.targets.every((target) => MissionTools.delivered(s, "C4", target.kind) > 0),
  }],
  plan: (s) => s.sources
    .filter(({ kind }) => !MissionTools.delivered(s, "C4", kind))
    .map(({ at, kind, shore }) => MissionTools.carry(shore ? shore[0] : at, "C4", Things[kind].what)),
  fact: "Roboter unterscheiden Dinge mit Sensoren. Eine Kamera zum Beispiel erkennt Farben und Formen, ein Programm ordnet sie dann einer Gruppe zu.",
};
