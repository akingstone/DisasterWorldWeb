const MissionPlanet = {
  id: "m17", nr: 17, chapter: 4, area: 4, title: "Den Planeten retten", sdg: { nr: 17, name: "Partnerschaft" },
  story: "Endlich Frieden. Auf der Karte gibt es aber noch zerstörte Gebiete. Ihr entscheidet, wie es weitergeht (Open World).",
  reward: "Spiel gewonnen!",
  destroyed: ["G9", "I10", "K10", "I9", "F9", "E10", "L10", "L2"],
  setup() {
    return {
      sources: [{ at: "G6", kind: "baumaterial" }, { at: "K7", kind: "baumaterial" }],
      obstacles: this.destroyed.map((at) => ({ at, kind: "truemmer" })),
      builds: [{ id: "natur", at: this.destroyed, sides: ["reparieren", "baum", "leitung", "gebaeude", "energie", "funk"], cost: { baumaterial: 1 },
        oncePerField: true, notClearer: true, text: "Dieses Feld ist renaturiert" }],
    };
  },
  decisions: [
    { id: "felder", task: "17.1", kind: "fields", needsReason: true, first: true,
      title: "Welche zerstörten Felder rettet ihr?",
      text: (n) => `Wählt mindestens ${n + 1} Felder und begründet eure Wahl.`,
      fields: ["G9", "I10", "K10", "I9", "F9", "E10", "L10", "L2"],
      check(s, value) {
        const chosen = new Set(Array.isArray(value) ? value : []);
        if (![...chosen].every((at) => this.fields.includes(at))) return "Dieses Feld steht nicht zur Wahl.";
        return chosen.size > s.robots.length ? null : `Wählt mindestens ${s.robots.length + 1} Felder.`;
      },
      solution(s) { return this.fields.slice(0, s.robots.length + 1); } },
    { id: "praesentation", task: "17.5", kind: "confirm",
      title: "Euer Plan für die Zukunft der Erde",
      text: "Stellt euren Plan der Klasse vor. Bestätigt danach, dass ihr ihn vorgestellt habt.",
      check: (s, value) => (value === true ? null : "Bitte bestätigen."), solution: () => true },
  ],
  chosen: (s) => (s.decisions.felder ? s.decisions.felder.value : []),
  tasks: [
    { id: "17.1", groups: [], text: (n) => `Wählt mindestens ${n + 1} zerstörte Felder aus und begründet eure Wahl (ohne Würfel).`, done: (s) => MissionPlanet.chosen(s).length > s.robots.length },
    { id: "17.2", groups: [1, 2, 3], text: "Räumt diese Felder frei.", hint: "Mit „Bergen“ und „Material“.",
      done: (s) => MissionPlanet.chosen(s).length > 0 && MissionPlanet.chosen(s).every((at) => MissionTools.isFree(s, at)) },
    { id: "17.3", groups: [1, 2, 3, 4], text: "Renaturiert jedes gewählte Feld mit 1 Baumaterial und 1 Bauwürfel.", hint: "Baumaterial gibt es am Bauhof (G6) und in der neuen Basis (K7). Jede Bau-Seite zählt. Der Roboter steht neben dem Feld und schaut hin.",
      done: (s) => MissionPlanet.chosen(s).length > 0 && MissionPlanet.chosen(s).every((at) => MissionTools.builtAt(s, "natur", at)) },
    { id: "17.4", groups: [1], text: "Jeder Roboter im Spiel steuert mindestens 1 Befehl bei. Mit eingeschalteten Fähigkeiten nutzt außerdem jede Figur ihre Fähigkeit.",
      done: (s) => s.robots.every((r) => r.commands > 0 && (!s.rules.abilities || r.usedAbility)) },
    { id: "17.5", groups: [], text: "Stellt euren Plan für die Zukunft der Erde vor (ohne Würfel).", done: (s) => Boolean(s.decisions.praesentation) },
  ],
  plan(s, robot) {
    const { isFree, builtAt } = MissionTools;
    const hero = Heroes[robot.hero];
    const buildCode = s.rules.abilities && ["energie", "reparieren", "baum"].includes(hero.free) ? hero.free : "gebaeude";
    const jobs = [];
    if (s.rules.abilities && !robot.usedAbility && hero.enters === "FM") jobs.push({ steps: [["J9"], ["K9"]] });   // Thabo surft über den Fluss
    for (const at of this.chosen(s).filter((field) => !builtAt(s, "natur", field))) {
      if (!isFree(s, at)) jobs.push({ steps: [[`>${at}`, "bergen material"]] });
      else for (const from of ["K7", "G6"]) jobs.push({ steps: [[from, "sammeln material"], [`>${at}`, buildCode]] });
    }
    if (robot.commands === 0) jobs.push({ steps: [[robot.at, "links"]], last: true });
    return jobs;
  },
  fact: "SDG 17 heißt „Partnerschaften zur Erreichung der Ziele“. Die 17 Ziele haben alle Staaten der Vereinten Nationen 2015 gemeinsam beschlossen.",
};
