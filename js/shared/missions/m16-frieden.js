const MissionFrieden = {
  id: "m16", nr: 16, chapter: 4, area: 3, title: "Friedensverhandlungen", sdg: { nr: 16, name: "Frieden" },
  story: "Die Welt erholt sich. Für dauerhaften Frieden brauchen auch die Rebellen im Norden ein besseres Leben.",
  reward: "Das Rebellen-Lager wird zur Rebellen-Siedlung.",
  amounts: { food: [6, 6, 6, 6, 6], medicine: [1, 1, 2, 2, 3], water: [1, 1, 1, 2, 2], houses: [2, 2, 3, 3, 3] },
  setup: (a) => ({
    obstacles: [{ at: "I2", kind: "geroell" }],
    sources: [{ at: "H4", kind: "nahrung" }, { at: "H3", kind: "medizin" }, { at: "H2", kind: "wasser", shore: ["I2"] }],
    targets: [{ at: "J1", kind: "nahrung", amount: a.food }, { at: "J1", kind: "medizin", amount: a.medicine }, { at: "J1", kind: "wasser", amount: a.water }],
    builds: [
      { id: "strom", at: ["J1|J2"], line: "strom", sides: ["leitung"], max: 1, text: "Das Lager hat Strom" },
      { id: "haus", at: ["J1"], sides: ["gebaeude"], max: a.houses, text: "Ein festes Haus steht" },
    ],
  }),
  tasks: [
    { id: "16.1", groups: [1, 2, 3, 6], text: (a) => `Liefert ${a.food} Nahrung aus der neuen Basis (H4) an das Rebellen-Lager (J1).`, hint: "Jeder Roboter trägt 2 Ressourcen. Nahrung gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "J1", "nahrung") >= s.amounts.food },
    { id: "16.2", groups: [1, 2, 3], text: (a) => `Liefert ${a.medicine} Medizin aus der Krankenstation (H3) an das Rebellen-Lager (J1).`, hint: "Medizin gehört zu „Pflanze“.", done: (s) => MissionTools.delivered(s, "J1", "medizin") >= s.amounts.medicine },
    { id: "16.3", groups: [1, 4], text: (a) => `Schließt das Lager an das Stromnetz an, im Abstand zwischen J1 und J2, und baut dort ${a.houses} feste Häuser (J1).`, hint: "Beides geht auf J1: „Gebäude“, und für „Leitung bauen“ schaut der Roboter nach Süden zu J2.",
      done: (s) => MissionTools.built(s, "strom") > 0 && MissionTools.built(s, "haus") >= s.amounts.houses },
    { id: "16.4", groups: [1, 2, 3], text: "Ein Erdrutsch hat die Wasserstelle am Fluss (I2) verschüttet. Räumt sie frei, beide Seiten dürfen sie nutzen.", hint: "Von I3 oder J2 aus mit „Bergen“ und „Material“.", done: (s) => MissionTools.isFree(s, "I2") },
    { id: "16.5", groups: [1, 2, 3], text: (a) => `Bringt ${a.water} Wasser von der Wasserstelle (I2) ins Rebellen-Lager (J1).`, hint: "Der Roboter steht auf I2 und schöpft aus dem Fluss.", done: (s) => MissionTools.delivered(s, "J1", "wasser") >= s.amounts.water },
  ],
  plan(s) {
    const { delivered, built, isFree, repeat, carry, carryTwo, clear, build } = MissionTools;
    const jobs = isFree(s, "I2") ? [] : [clear("I2")];
    for (const [kind, from] of [["nahrung", "H4"], ["medizin", "H3"], ["wasser", "I2"]]) {
      const { amount } = s.targets.find((t) => t.kind === kind);
      const { what } = Things[kind];
      const missing = amount - delivered(s, "J1", kind);
      jobs.push(...repeat(Math.floor(missing / 2), carryTwo(from, "J1", what)));
      if (missing > 0) jobs.push(carry(from, "J1", what));      // einzeln, wenn die Energie knapp ist
    }
    if (!built(s, "strom")) jobs.push(build("J1|J2", "leitung"));
    jobs.push(...repeat(s.amounts.houses - built(s, "haus"), build("J1", "gebaeude")));
    return jobs;
  },
  fact: "SDG 16 heißt „Frieden, Gerechtigkeit und starke Institutionen“. Frieden hält länger, wenn alle Seiten mitreden und versorgt sind.",
};
