const TutorialAktion = {
  id: "t2", nr: 0, label: "T2", chapter: 0, area: 0, dice: [1, 2, 3], newDice: 2, title: "Tiere retten: der Aktions-Würfel", sdg: null,
  spots: ["E8", "C7", "F9", "B7", "E10"],       // hier wird gescannt
  story: "Nach dem Sturm haben sich Tiere verlaufen. Ein blauer Würfel sagt, was der Roboter tut. Dahinter liegt immer ein orangener Würfel, der sagt, womit.",
  reward: "Alle Tiere sind in Sicherheit. Ihr könnt jetzt scannen, retten und abladen.",
  setup(n) {
    return {
      searches: this.spots.slice(0, n - 1).map((at) => ({ at, what: "tier", kind: "tier" })),
      targets: [{ at: "D6", kind: "tier", amount: n - 1 }],
      limits: [{ type: "take", what: "tier", max: 1 }],
    };
  },
  tasks: [
    { id: "T2.1", groups: [1, 2, 3], text: (n) => `Scannt die Umgebung nach Tieren, und zwar auf ${TutorialAktion.spots.slice(0, n - 1).join(", ")}.`,
      hint: "„Scannen“ und „Tier“. Der 12-seitige Würfel legt fest, wo das Tier ist.", done: (s) => s.searches.every((search) => search.done) },
    { id: "T2.2", groups: [1, 2, 3], text: (n) => (n === 2 ? "Der andere Roboter rettet das Tier und bringt es zur Basis (D6)." : `Die anderen Roboter retten die ${n - 1} Tiere und bringen sie zur Basis (D6).`),
      hint: "Beim Tier „Retten“ und „Tier“, in der Basis „Abladen“ und „Tier“.", done: (s) => MissionTools.delivered(s, "D6", "tier") >= s.robots.length - 1 },
  ],
  plan(s) {
    const { act, rescue } = MissionTools;
    const open = s.searches.filter((search) => !search.done);
    return open.length > 0 ? open.map((search) => act(search.at, "scannen tier")) : rescue(s, "tier", "D6");
  },
  fact: "Ein Befehl kann eine zusätzliche Angabe brauchen, zum Beispiel „Retten“ und „Tier“. In der Informatik heißt diese Angabe Parameter.",
};
