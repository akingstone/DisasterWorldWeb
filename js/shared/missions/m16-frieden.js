const MissionFrieden = {
  id: "m16", nr: 16, chapter: 4, area: 4, title: "Friedensverhandlungen", sdg: { nr: 16, name: "Frieden" },
  story: "Die Welt erholt sich. Für dauerhaften Frieden brauchen auch die Rebellen ein besseres Leben.",
  reward: "Das Rebellen-Lager wird zur Rebellen-Siedlung.",
  setup: (n) => ({
    sources: [{ at: "K7", kind: "nahrung" }, { at: "K6", kind: "medizin" }],
    targets: [{ at: "L3", kind: "nahrung", amount: n + 2 }, { at: "L3", kind: "medizin", amount: 1 }],
    builds: [
      { id: "strom", at: ["L3"], sides: ["leitung"], max: 1, text: "Das Lager hat Strom" },
      { id: "haus", at: ["L3"], sides: ["gebaeude"], max: 2, text: "Eine feste Unterkunft steht" },
    ],
    limits: [{ type: "take", what: "nahrung", max: MissionTools.fair(n + 2, n) }],
  }),
  tasks: [
    { id: "16.1", groups: [1, 2, 3, 6], text: (n) => `Liefert ${n + 2} Nahrung aus der neuen Basis (K7) an das Rebellen-Lager (L3).`, hint: "Jeder Roboter trägt 2 Ressourcen. Nahrung gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "L3", "nahrung") >= s.robots.length + 2 },
    { id: "16.2", groups: [1, 2, 3], text: "Liefert 1 Medizin aus der Krankenstation (K6) an das Rebellen-Lager (L3).", hint: "Medizin gehört zu „Pflanze“.", done: (s) => MissionTools.delivered(s, "L3", "medizin") > 0 },
    { id: "16.3", groups: [1, 4], text: "Schließt das Lager (L3) an das Stromnetz an.", hint: "Mit „Leitung bauen“, zum Beispiel von L4 aus mit Blick nach Norden.", done: (s) => MissionTools.built(s, "strom") > 0 },
    { id: "16.4", groups: [1, 4], text: "Baut 2 feste Unterkünfte (L3).", hint: "Mit „Gebäude“.", done: (s) => MissionTools.built(s, "haus") >= 2 },
    { id: "16.5", groups: [1, 2, 3], text: "Räumt die Quelle in den Bergen (I2) frei, die beide Seiten nutzen dürfen.", hint: "Von I3 aus mit „Bergen“ und „Material“.", done: (s) => MissionTools.isFree(s, "I2") },
  ],
  plan(s) {
    const { delivered, built, isFree, repeat, carry, carryTwo, face, clear } = MissionTools;
    const jobs = [];
    const missing = s.robots.length + 2 - delivered(s, "L3", "nahrung");
    jobs.push(...repeat(Math.floor(missing / 2), carryTwo("K7", "L3", "pflanze")));
    if (missing > 0) jobs.push(carry("K7", "L3", "pflanze"));      // einzeln, wenn die Energie knapp ist
    if (!delivered(s, "L3", "medizin")) jobs.push(carry("K6", "L3", "pflanze"));
    if (!built(s, "strom")) jobs.push(face("L3", "leitung"));
    jobs.push(...repeat(2 - built(s, "haus"), face("L3", "gebaeude")));
    if (!isFree(s, "I2")) jobs.push(clear("I2"));
    return jobs;
  },
  fact: "SDG 16 heißt „Frieden, Gerechtigkeit und starke Institutionen“. Frieden hält länger, wenn alle Seiten mitreden und versorgt sind.",
};
