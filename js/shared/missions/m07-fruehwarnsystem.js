const MissionFruehwarnsystem = {
  id: "m07", nr: 7, chapter: 2, area: 2, title: "Frühwarnsystem aufbauen", sdg: { nr: 13, name: "Klimaschutz" },
  story: "Waldbrand und Überschwemmung bedrohen die Siedlungen. Ohne Messwerte kommt jede Warnung zu spät.",
  reward: "Die Brücke ist befahrbar und die Mess-Station steht.",
  sensor: { E3: "pflanze", H5: "wasser" },      // im Forst die Bäume prüfen, am Ufer das Wasser
  setup(n, random) {
    const danger = MissionTools.pick(["E3", "H5"], 1 + Math.floor(random() * 2), random);
    return {
      sources: [{ at: "G6", kind: "baumaterial" }, { at: "G7", kind: "wasser" }],
      targets: [
        { at: "G3", kind: "baumaterial", amount: 1 },
        { at: "H4", kind: "wasser", amount: n - 1 },
        { at: "H8", kind: "baumaterial", amount: n - 1 },
        { at: "C9", kind: "muell" },
      ],
      markers: ["E3", "H5"].map((at) => (danger.includes(at)
        ? { at, set: "gefahr", what: this.sensor[at], kind: "gefahr", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "gefahr", what: this.sensor[at], kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "bruecke", at: ["G3"], sides: ["reparieren"], cost: { baumaterial: 1 }, max: 1, team: true, text: "Die Brücke ist repariert" },
        { id: "messstation", at: ["I3"], sides: ["gebaeude"], max: 1, text: "Die Mess-Station steht" },
        { id: "warnung", at: ["E3", "H5"], sides: ["funk"], marker: "gefahr", text: "Die Warnung ist gesendet" },
      ],
      limits: [
        { type: "take", what: "baumaterial", max: MissionTools.fair(n, n - 1) },
        { type: "take", what: "wasser", max: 1 },
      ],
    };
  },
  decisions: [{
    id: "triage", task: "7.4", kind: "choice", needsReason: true, first: true,
    title: "Wo helft ihr zuerst?",
    text: "Ein KI-System hat keinen klaren Vorschlag. Die Entscheidung liegt bei euch.",
    options: [
      { value: "H4", label: "Feuer bei der Arbeiter-Siedlung (H4): Wasser bringen" },
      { value: "H8", label: "Hochwasser bei der Flüchtlings-Siedlung (H8): Baumaterial bringen" },
    ],
    check: (s, value) => (["H4", "H8"].includes(value) ? null : "Wählt einen der beiden Orte."),
    solution: () => "H8",
  }],
  tasks: [
    { id: "7.1", groups: [1, 2, 3, 4], text: "Repariert die marode Brücke (G3) mit 1 Baumaterial (G6).", done: (s) => MissionTools.built(s, "bruecke") > 0 },
    { id: "7.2", groups: [1, 4], text: "Baut die Mess-Station auf dem Weg zur Bergstation (I3).", hint: "Mit „Gebäude“.", done: (s) => MissionTools.built(s, "messstation") > 0 },
    { id: "7.3", groups: [1, 2, 3, 4, 5], text: "Prüft Forst (E3) und Flussufer (H5): Wenn der Scanner Gefahr meldet, sendet ein Funksignal, sonst fahrt weiter.",
      hint: "Im Forst „Prüfen“ und „Pflanze“, am Ufer „Prüfen“ und „Wasser“. Der Roboter steht davor und schaut hin.", done: (s) => MissionTools.isHandled(s, "gefahr") },
    { id: "7.4", groups: [1, 2, 3], text: (n) => `Feuer bei der Arbeiter-Siedlung (H4) und Hochwasser bei der Flüchtlings-Siedlung (H8) kommen gleichzeitig. Entscheidet, wo ihr zuerst helft, begründet es und bringt dorthin ${n - 1} Wasser (Feuer) oder ${n - 1} Baumaterial (Hochwasser).`,
      hint: "Wasser gibt es am Brunnen (G7), Baumaterial am Bauhof (G6). Es reicht, am Ziel abzuladen.",
      done: (s) => MissionFruehwarnsystem.missing(s) === 0 },
  ],
  /* Wie viel fehlt noch am gewählten Ort? */
  missing(s) {
    if (!s.decisions.triage) return s.robots.length - 1;
    const at = s.decisions.triage.value;
    return Math.max(0, s.robots.length - 1 - MissionTools.delivered(s, at, at === "H4" ? "wasser" : "baumaterial"));
  },
  plan(s) {
    const { built, delivered, repeat, carry, face, checkAndDo } = MissionTools;
    const jobs = [];
    if (!delivered(s, "G3", "baumaterial")) jobs.push(carry("G6", "G3", "material"));
    else if (!built(s, "bruecke")) jobs.push(face("G3", "reparieren"));
    if (!built(s, "messstation")) jobs.push(face("I3", "gebaeude"));
    for (const m of s.markers) {
      if (!m.open) jobs.push(checkAndDo(m.at, m.what, "funk"));
      else if (m.hit && m.amount > 0) jobs.push(face(m.at, "funk"));
    }
    if (s.decisions.triage) {
      const fire = s.decisions.triage.value === "H4";
      jobs.push(...repeat(this.missing(s), fire ? carry("G7", "H4", "wasser") : carry("G6", "H8", "material")));
    }
    return jobs;
  },
  fact: "SDG 13 heißt „Maßnahmen zum Klimaschutz“. Frühwarnsysteme retten Leben, weil Menschen rechtzeitig in Sicherheit kommen.",
};
