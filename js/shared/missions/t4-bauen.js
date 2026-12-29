const TutorialBauen = {
  id: "t4", nr: 0, label: "T4", chapter: 0, area: 0, dice: [1, 2, 3, 4], newDice: 4, title: "Werkstatt aufbauen: der Bau-Würfel", sdg: null,
  story: "Die Reparatur-Station ist beschädigt. Zum Bauen braucht ihr oft Material, und das bringt immer ein anderer Roboter.",
  reward: "Die Reparatur-Station ist startklar.",
  setup: (n) => ({
    sources: [{ at: "G6", kind: "baumaterial" }],
    targets: [{ at: "E6", kind: "baumaterial", amount: n - 1 }],
    builds: [
      { id: "werkstatt", at: ["E6"], sides: ["reparieren"], cost: { baumaterial: n - 1 }, max: 1, team: true, text: "Die Reparatur-Station ist repariert" },
      { id: "baum", at: ["E7"], sides: ["baum"], max: 1, text: "Ein Baum ist gepflanzt" },
    ],
    limits: [{ type: "take", what: "baumaterial", max: 1 }],
  }),
  tasks: [
    { id: "T4.1", groups: [1, 2, 3], text: (n) => `Bringt ${n - 1} Baumaterial vom Bauhof (G6) zur Reparatur-Station (E6).`, hint: "„Sammeln“ und „Material“, am Ziel „Abladen“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "E6", "baumaterial") >= s.robots.length - 1 },
    { id: "T4.2", groups: [1, 4], text: "Repariert die Station (E6) mit dem Baumaterial.", hint: "Der Roboter baut, was direkt vor ihm liegt: Stellt ihn neben E6 und dreht ihn zur Station. Bau-Würfel stehen allein, ohne Was-Würfel. Bauen kostet 2 Energie.", done: (s) => MissionTools.built(s, "werkstatt") > 0 },
    { id: "T4.3", groups: [1, 4], text: "Pflanzt daneben (E7) einen Baum.", hint: "Zum Beispiel von D7 aus mit Blick nach Osten.", done: (s) => MissionTools.built(s, "baum") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, face } = MissionTools;
    const missing = s.robots.length - 1 - delivered(s, "E6", "baumaterial");
    return [
      ...repeat(missing, carry("G6", "E6", "material")),
      ...(missing <= 0 && !built(s, "werkstatt") ? [face("E6", "reparieren")] : []),
      ...(built(s, "baum") ? [] : [face("E7", "baum")]),
    ];
  },
  fact: "Große Programme entstehen fast immer im Team: Eine Person liefert einen Teil, eine andere baut darauf auf.",
};
