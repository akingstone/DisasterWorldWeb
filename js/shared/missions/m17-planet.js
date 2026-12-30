const MissionPlanet = {
  id: "m17", nr: 17, chapter: 4, area: 3, title: "Den Planeten retten", sdg: { nr: 17, name: "Partnerschaft" },
  story: "Endlich Frieden. Auf der Karte gibt es aber noch zerstörte Gebiete, in der alten Heimat und jenseits des Flusses. Ihr entscheidet, wie es weitergeht (Open World).",
  reward: "Spiel gewonnen!",
  amounts: { fields: [3, 4, 5, 6, 7] },
  destroyed: ["E5", "J5", "J2", "A1", "D2", "G1", "F2", "C1"],
  setup() {
    return {
      sources: [{ at: "C2", kind: "baumaterial" }, { at: "H4", kind: "baumaterial" }],
      obstacles: this.destroyed.map((at) => ({ at, kind: "truemmer" })),
      builds: [{ id: "natur", at: this.destroyed, sides: ["reparieren", "baum", "leitung", "gebaeude", "herstellen", "funk"], cost: { baumaterial: 1 },
        oncePerField: true, notClearer: true, text: "Dieses Feld ist renaturiert" }],
    };
  },
  decisions: [
    { id: "felder", task: "17.1", kind: "fields", needsReason: true, first: true,
      title: "Welche zerstörten Felder rettet ihr?",
      text: (a) => `Wählt mindestens ${a.fields} Felder und begründet eure Wahl.`,
      fields: ["E5", "J5", "J2", "A1", "D2", "G1", "F2", "C1"],
      check(s, value) {
        const chosen = new Set(Array.isArray(value) ? value : []);
        if (![...chosen].every((at) => this.fields.includes(at))) return "Dieses Feld steht nicht zur Wahl.";
        return chosen.size >= s.amounts.fields ? null : `Wählt mindestens ${s.amounts.fields} Felder.`;
      },
      solution(s) { return this.fields.slice(0, s.amounts.fields); } },
    { id: "praesentation", task: "17.5", kind: "confirm",
      title: "Euer Plan für die Zukunft der Erde",
      text: "Stellt euren Plan der Klasse vor. Bestätigt danach, dass ihr ihn vorgestellt habt.",
      check: (s, value) => (value === true ? null : "Bitte bestätigen."), solution: () => true },
  ],
  chosen: (s) => (s.decisions.felder ? s.decisions.felder.value : []),
  tasks: [
    { id: "17.1", groups: [], text: (a) => `Wählt mindestens ${a.fields} zerstörte Felder aus und begründet eure Wahl (ohne Würfel).`, done: (s) => MissionPlanet.chosen(s).length >= s.amounts.fields },
    { id: "17.2", groups: [1, 2, 3], text: "Räumt diese Felder frei.", hint: "Mit „Bergen“ und „Material“.",
      done: (s) => MissionPlanet.chosen(s).length > 0 && MissionPlanet.chosen(s).every((at) => MissionTools.isFree(s, at)) },
    { id: "17.3", groups: [1, 2, 3, 4], text: "Renaturiert jedes gewählte Feld mit 1 Baumaterial und 1 Bauwürfel.", hint: "Baumaterial gibt es am Bauhof (C2) und in der neuen Basis (H4). Jede Bau-Seite zählt. Der Roboter steht dafür auf dem Feld.",
      done: (s) => MissionPlanet.chosen(s).length > 0 && MissionPlanet.chosen(s).every((at) => MissionTools.builtAt(s, "natur", at)) },
    { id: "17.4", groups: [1], text: "Jeder Roboter im Spiel steuert mindestens 1 Befehl bei. Mit eingeschalteten Fähigkeiten nutzt außerdem jede Figur ihre Fähigkeit.",
      done: (s) => s.robots.every((r) => r.commands > 0 && (!s.rules.abilities || r.usedAbility)) },
    { id: "17.5", groups: [], text: "Stellt euren Plan für die Zukunft der Erde vor (ohne Würfel).", done: (s) => Boolean(s.decisions.praesentation) },
  ],
  plan(s, robot) {
    const { isFree, builtAt } = MissionTools;
    const buildCode = s.rules.abilities ? Heroes[robot.hero].free[1] : "gebaeude";      // der kostenlose Bau-Würfel
    const jobs = [];
    if (s.rules.abilities && !robot.usedAbility && Heroes[robot.hero].enters === "FM") jobs.push({ steps: [["F5"], ["H5"]] });   // Thabo surft über den Fluss
    let fields = this.chosen(s).filter((field) => !builtAt(s, "natur", field));
    // Alles gewählte ist fertig, aber eine Figur hat ihre Fähigkeit noch nicht genutzt: Dann kommt ein weiteres Feld dazu
    if (fields.length === 0 && s.rules.abilities && s.robots.some((r) => !r.usedAbility)) {
      fields = this.destroyed.filter((field) => !builtAt(s, "natur", field)).slice(0, 1);
    }
    for (const at of fields) {
      if (!isFree(s, at)) jobs.push({ steps: [[`>${at}`, "bergen material"]] });
      else for (const from of ["H4", "C2"]) jobs.push({ steps: [[from, "sammeln material"], [`+${at}`, buildCode]] });
    }
    if (robot.commands === 0) jobs.push({ steps: [[robot.at, "links"]], last: true });
    return jobs;
  },
  fact: "SDG 17 heißt „Partnerschaften zur Erreichung der Ziele“. Die 17 Ziele haben alle Staaten der Vereinten Nationen 2015 gemeinsam beschlossen.",
};
