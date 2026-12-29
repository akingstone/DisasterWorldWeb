const MissionGewaechshaus = {
  id: "m04", nr: 4, chapter: 1, area: 1, title: "Gewächshaus bauen", sdg: { nr: 2, name: "Kein Hunger" },
  story: "Die Ernte ist vertrocknet. In den Gärten soll ein Gewächshaus mit sparsamer Tröpfchenbewässerung entstehen.",
  reward: "Die Gärten liefern Nahrung. Die Arbeiter-Siedlung wird zum Dorf.",
  setup: (n) => ({
    sources: [
      { at: "A6", kind: "saatgut" },
      { at: "G6", kind: "baumaterial" },
      { at: "F5", kind: "nahrung", needs: ["F5:saatgut", "gewaechshaus", "bewaesserung"] },
    ],
    targets: [
      { at: "F5", kind: "saatgut", amount: 1 },
      { at: "F5", kind: "baumaterial", amount: 1 },
      { at: "F8", kind: "nahrung", amount: n - 1 },
    ],
    builds: [
      { id: "gewaechshaus", at: ["F5"], sides: ["gebaeude"], cost: { baumaterial: 1 }, max: 1, team: true, text: "Das Gewächshaus steht" },
      { id: "bewaesserung", at: ["F4|F5"], line: "wasser", sides: ["leitung"], max: 1, text: "Die Bewässerung läuft" },
    ],
    limits: [{ type: "take", what: "nahrung", max: 1 }],
  }),
  tasks: [
    { id: "4.1", groups: [1, 2, 3], text: "Holt 1 Saatgut aus dem Pflanzen-Labor (A6) und bringt es in die Gärten (F5).", hint: "Saatgut gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "F5", "saatgut") > 0 },
    { id: "4.2", groups: [1, 2, 3, 4], text: "Holt 1 Baumaterial (G6) und baut das Gewächshaus in den Gärten (F5).", hint: "Material auf F5 abladen. Zum Bauen steht der andere Roboter daneben und schaut zu F5.",
      done: (s) => MissionTools.built(s, "gewaechshaus") > 0 },
    { id: "4.3", groups: [1, 4], text: "Verlegt die Bewässerung von der Wasserleitung zu den Gärten: im Abstand zwischen F4 und F5.", hint: "„Leitung bauen“ mit Blick auf den Abstand: auf F5 nach Norden oder auf F4 nach Süden.",
      done: (s) => MissionTools.built(s, "bewaesserung") > 0 },
    { id: "4.4", groups: [1, 2, 3], text: (n) => `Erntet ${n - 1} Nahrung (F5) und bringt sie ins Rationslager (F8).`, hint: "Ernten geht erst, wenn Saatgut, Gewächshaus und Wasser da sind.",
      done: (s) => MissionTools.delivered(s, "F8", "nahrung") >= s.robots.length - 1 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, face } = MissionTools;
    const jobs = [];
    if (!delivered(s, "F5", "saatgut")) jobs.push(carry("A6", "F5", "pflanze"));
    if (!delivered(s, "F5", "baumaterial")) jobs.push(carry("G6", "F5", "material"));
    else if (!built(s, "gewaechshaus")) jobs.push(face("F5", "gebaeude"));
    if (!built(s, "bewaesserung")) jobs.push(face("F4|F5", "leitung"));
    if (jobs.length === 0) jobs.push(...repeat(s.robots.length - 1 - delivered(s, "F8", "nahrung"), carry("F5", "F8", "pflanze")));
    return jobs;
  },
  fact: "SDG 2 heißt „Kein Hunger“. Tröpfchenbewässerung bringt das Wasser direkt an die Wurzeln, so verdunstet weniger.",
};
