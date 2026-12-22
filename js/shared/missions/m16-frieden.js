const MissionFrieden = {
  id: "m16", nr: 16, chapter: 4, title: "Friedensverhandlungen", sdg: { nr: 16, name: "Frieden" },
  story: "Die Welt erholt sich. Für dauerhaften Frieden brauchen auch die Rebellen ein besseres Leben.",
  reward: "Das Rebellen-Lager wird zur Rebellen-Siedlung.",
  setup: (n) => ({
    sources: [{ at: "K7", kind: "nahrung" }, { at: "K6", kind: "medizin" }],
    targets: [{ at: "L3", kind: "nahrung", amount: n + 2 }, { at: "L3", kind: "medizin", amount: 1 }],
    builds: [
      { id: "strom", at: ["L3"], sides: [5], max: 1, text: "Das Lager hat Strom" },
      { id: "haus", at: ["L3"], sides: [4], max: 2, text: "Eine feste Unterkunft steht" },
    ],
  }),
  tasks: [
    { id: "16.1", groups: [1, 3, 6], text: (n) => `Liefert ${n + 2} Nahrung aus der neuen Basis (K7) an das Rebellen-Lager (L3).`, hint: "Die Roboter tragen jetzt 2 Ressourcen. Mit „Pflanze“ (3.2).",
      done: (s) => MissionTools.delivered(s, "L3", "nahrung") >= s.robots.length + 2 },
    { id: "16.2", groups: [1, 3], text: "Liefert 1 Medizin aus der Krankenstation (K6) an das Rebellen-Lager (L3).", hint: "Mit „Gegenstand bergen“ (3.4).", done: (s) => MissionTools.delivered(s, "L3", "medizin") > 0 },
    { id: "16.3", groups: [1, 4], text: "Versorgt das Lager (L3) mit Strom.", hint: "Mit „Energie einspeisen“ (4.5).", done: (s) => MissionTools.built(s, "strom") > 0 },
    { id: "16.4", groups: [1, 4], text: "Baut 2 feste Unterkünfte (L3).", hint: "Mit „Gebäude“ (4.4).", done: (s) => MissionTools.built(s, "haus") >= 2 },
    { id: "16.5", groups: [1, 3], text: "Räumt die Quelle in den Bergen (I2) frei, die beide Seiten nutzen dürfen.", hint: "Von I3 aus.", done: (s) => MissionTools.isFree(s, "I2") },
  ],
  plan(s) {
    const { delivered, built, isFree, repeat, carry, act, clear } = MissionTools;
    const jobs = [];
    const missing = s.robots.length + 2 - delivered(s, "L3", "nahrung");
    jobs.push(...repeat(Math.floor(missing / 2), { steps: [["K7", "3.2", "3.2"], ["L3", "3.2", "3.2"]] }));
    if (missing % 2 === 1 || missing > 0) jobs.push(carry("K7", "L3", "3.2"));      // einzeln, wenn die Energie knapp ist
    if (!delivered(s, "L3", "medizin")) jobs.push(carry("K6", "L3", "3.4"));
    if (!built(s, "strom")) jobs.push(act("L3", "4.5"));
    jobs.push(...repeat(2 - built(s, "haus"), act("L3", "4.4")));
    if (!isFree(s, "I2")) jobs.push(clear("I2"));
    return jobs;
  },
  fact: "SDG 16 heißt „Frieden, Gerechtigkeit und starke Institutionen“. Frieden hält länger, wenn alle Seiten mitreden und versorgt sind.",
};
