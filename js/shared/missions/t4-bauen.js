const TutorialBauen = {
  id: "t4", nr: 0, label: "T4", chapter: 0, area: 0, dice: [1, 2, 3, 4], newDice: 4, title: "Schule reparieren: der Bau-Würfel", sdg: null,
  story: "Der Sturm hat das Dach der Schule beschädigt. Zum Bauen braucht ihr oft Material, und das bringt immer ein anderer Roboter.",
  reward: "Die Schule kann wieder öffnen.",
  amounts: { material: [1, 2, 3, 4, 5] },
  setup: (a) => ({
    sources: [{ at: "C5", kind: "baumaterial" }],
    targets: [{ at: "B4", kind: "baumaterial", amount: a.material }],
    builds: [
      { id: "schule", at: ["B4"], sides: ["reparieren"], cost: { baumaterial: a.material }, max: 1, team: true, text: "Die Schule ist repariert" },
      { id: "baum", at: ["A3"], sides: ["baum"], max: 1, text: "Ein Baum ist gepflanzt" },
    ],
    limits: [{ type: "take", what: "baumaterial", max: 1 }],
  }),
  tasks: [
    { id: "T4.1", groups: [1, 2, 3], text: (a) => `Bringt ${a.material} Baumaterial aus der Recyclinganlage (C5) zur Schule (B4).`, hint: "„Sammeln“ und „Material“, am Ziel „Abladen“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "B4", "baumaterial") >= s.amounts.material },
    { id: "T4.2", groups: [1, 4], text: "Repariert die Schule (B4) mit dem Baumaterial.", hint: "Der Roboter baut dort, wo er steht: Fahrt mit ihm auf B4. Bau-Würfel stehen allein, ohne Was-Würfel. Bauen kostet 2 Energie.", done: (s) => MissionTools.built(s, "schule") > 0 },
    { id: "T4.3", groups: [1, 4], text: "Pflanzt in den Gärten (A3) einen Baum.", hint: "Der Roboter steht dafür auf A3.", done: (s) => MissionTools.built(s, "baum") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, build } = MissionTools;
    const missing = s.amounts.material - delivered(s, "B4", "baumaterial");
    return [
      ...repeat(missing, carry("C5", "B4", "material")),
      ...(missing <= 0 && !built(s, "schule") ? [build("B4", "reparieren")] : []),
      ...(built(s, "baum") ? [] : [build("A3", "baum")]),
    ];
  },
  fact: "Große Programme entstehen fast immer im Team: Eine Person liefert einen Teil, eine andere baut darauf auf.",
};
