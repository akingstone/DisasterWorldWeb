const MissionBegruenen = {
  id: "m13", nr: 13, chapter: 3, area: 3, title: "Container-Kolonie begrünen", sdg: { nr: 11, name: "Nachhaltige Stadt" },
  story: "Zwischen den Containern staut sich die Hitze. Bäume und Wasser sollen die Stadt kühlen.",
  reward: "Die neue Stadt wird grün. Hitzewellen schaden ihr nicht mehr. Die Roboter werden aufgewertet und tragen ab jetzt 2 Ressourcen.",
  square: ["K8", "L8", "L9", "K9"],
  setup(n) {
    return {
      sources: [{ at: "J8", kind: "setzling" }],
      targets: [{ at: "K8", kind: "setzling", amount: n + 2 }],
      builds: [
        // pile: Die Setzlinge liegen am Platz (K8) bereit, auch für die anderen Felder
        { id: "baum", at: this.square, sides: ["baum"], cost: { setzling: 1 }, pile: "K8", oncePerField: true, team: true, text: "Ein Baum ist gepflanzt" },
        { id: "extrabaum", at: "frei", sides: ["baum"], cost: { setzling: 1 }, pile: "K8", oncePerField: true, team: true, max: n - 2, text: "Ein weiterer Baum ist gepflanzt" },
        { id: "wasserleitung", at: ["J6|J7", "K6|K7"], line: "wasser", sides: ["leitung"], oncePerField: true, text: "Ein Stück Wasserleitung liegt" },
        { id: "kuehlraum", at: ["K6"], sides: ["gebaeude"], max: 1, text: "Der Kühlraum ist fertig" },
      ],
      limits: [{ type: "take", what: "setzling", max: MissionTools.fair(n + 2, n - 1) }],
    };
  },
  tasks: [
    { id: "13.1", groups: [1, 2, 3, 6], text: (n) => `Das Schiff hat ${n + 2} Setzlinge aus dem Forst gebracht. Bringt sie einzeln vom Hafen (J8) zum Platz (K8).`, hint: "Mit „Sammeln“, „Abladen“ und „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "K8", "setzling") >= s.robots.length + 2 },
    { id: "13.2", groups: [1, 4, 6], text: (n) => `Pflanzt 4 Setzlinge im Quadrat auf dem Platz (K8, L8, L9, K9)${n > 2 ? ` und ${n - 2} auf freien Feldern` : ""}. Wiederholt: pflanzen, vor, drehen.`,
      hint: "Gepflanzt wird auf dem Feld vor dem Roboter. Die Setzlinge müssen auf dem Platz liegen. Je Feld 1 Baum. Freie Felder sind Felder ohne Ort, zum Beispiel L10 oder L6.",
      done: (s) => MissionTools.built(s, "baum") >= 4 && MissionTools.built(s, "extrabaum") >= s.robots.length - 2 },
    { id: "13.3", groups: [1, 4], text: "Verlegt eine Wasserleitung vom Fluss in die Kolonie: im Abstand zwischen J6 und J7 und zwischen K6 und K7.", hint: "Zum Beispiel auf J6 und K6 mit Blick nach Süden.", done: (s) => MissionTools.built(s, "wasserleitung") >= 2 },
    { id: "13.4", groups: [1, 4], text: "Baut einen Kühlraum für heiße Tage (K6).", hint: "Mit „Gebäude“.", done: (s) => MissionTools.built(s, "kuehlraum") > 0 },
  ],
  plan(s) {
    const { delivered, built, builtAt, repeat, carry, face } = MissionTools;
    const jobs = [];
    const missing = s.robots.length + 2 - delivered(s, "K8", "setzling");
    const free = ["L10", "L6", "L5", "L4"].slice(0, s.robots.length - 2);
    const fields = [
      ...this.square.filter((at) => !builtAt(s, "baum", at)),
      ...free.filter((at) => !builtAt(s, "extrabaum", at)),
    ];
    jobs.push(...repeat(missing, carry("J8", "K8", "pflanze")));
    // Bäume gehen, sobald Setzlinge auf dem Platz liegen
    if ((s.placed["K8:setzling"] || []).length > 0) jobs.push(...fields.map((at) => face(at, "baum")));
    for (const at of ["J6|J7", "K6|K7"]) if (!builtAt(s, "wasserleitung", at)) jobs.push(face(at, "leitung"));
    if (!built(s, "kuehlraum")) jobs.push(face("K6", "gebaeude"));
    return jobs;
  },
  fact: "SDG 11 heißt „Nachhaltige Städte und Gemeinden“. Bäume kühlen Städte, weil sie Schatten geben und Wasser verdunsten.",
};
