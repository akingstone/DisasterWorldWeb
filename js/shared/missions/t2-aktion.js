const TutorialAktion = {
  id: "t2", nr: 0, label: "T2", chapter: 0, area: 0, dice: [1, 2, 3], newDice: 2, title: "Tiere retten: der Aktions-Würfel", sdg: null,
  spots: ["E4", "B4", "B2", "E5", "B5"],       // hier wird gescannt
  story: "Nach dem Sturm haben sich Tiere verlaufen. Ein blauer Würfel sagt, was der Roboter tut. Dahinter liegt immer ein orangener Würfel, der sagt, womit.",
  reward: "Alle Tiere sind in Sicherheit. Ihr könnt jetzt scannen, retten und abladen.",
  amounts: { animals: [1, 2, 3, 4, 5] },
  setup(a) {
    return {
      searches: this.spots.slice(0, a.animals).map((at) => ({ at, what: "tier", kind: "tier" })),
      targets: [{ at: "E3", kind: "tier", amount: a.animals }],
      limits: [{ type: "take", what: "tier", max: 1 }],
    };
  },
  tasks: [
    { id: "T2.1", groups: [1, 2, 3], text: (a) => `Scannt die Umgebung nach Tieren, und zwar auf ${TutorialAktion.spots.slice(0, a.animals).join(", ")}.`,
      hint: "„Scannen“ und „Tier“. Der 12-seitige Würfel legt fest, wo das Tier ist.", done: (s) => s.searches.every((search) => search.done) },
    { id: "T2.2", groups: [1, 2, 3], text: (a) => (a.animals === 1 ? "Der andere Roboter rettet das Tier und bringt es auf die Wiese (E3)." : `Die anderen Roboter retten die ${a.animals} Tiere und bringen sie auf die Wiese (E3).`),
      hint: "Beim Tier „Retten“ und „Tier“, dort „Abladen“ und „Tier“. Mit einem Tier an Bord lassen die Stadttore den Roboter nicht durch, er muss außen um die Stadt herum.", done: (s) => MissionTools.delivered(s, "E3", "tier") >= s.amounts.animals },
  ],
  plan(s) {
    const { act, rescue } = MissionTools;
    const open = s.searches.filter((search) => !search.done);
    return open.length > 0 ? open.map((search) => act(search.at, "scannen tier")) : rescue(s, "tier", "E3");
  },
  fact: "Ein Befehl kann eine zusätzliche Angabe brauchen, zum Beispiel „Retten“ und „Tier“. In der Informatik heißt diese Angabe Parameter.",
};
