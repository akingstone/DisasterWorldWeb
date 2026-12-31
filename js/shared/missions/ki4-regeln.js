const MissionKiRegeln = {
  id: "ki4", nr: 16.5, label: "KI 4", chapter: 4, area: 3, title: "Regeln für die Stadt-KI", sdg: { nr: 16, name: "Gerechtigkeit" },
  story: "Bisher hat die Stadt-KI entschieden, für wen sich die Tore öffnen. Das soll sich ändern. Alle, die es betrifft, reden jetzt mit.",
  reward: "Die Stadt-KI hat Regeln, und beide Tore stehen allen Menschen und Tieren offen.",
  amounts: { people: [4, 4, 5, 5, 6], tech: [1, 1, 1, 2, 2] },
  people: [
    { at: "J1", name: "Rebellen", text: "Die Rebellen sagen: Niemand soll ausgesperrt werden, nur weil eine KI es so berechnet" },
    { at: "H3", name: "Kolonie", text: "Die Kolonie sagt: Wir wollen wissen, warum die KI etwas vorschlägt" },
    { at: "B2", name: "Arbeiter", text: "Die Arbeiter sagen: Die letzte Entscheidung soll ein Mensch treffen" },
    { at: "F4", name: "Flüchtlinge", text: "Die Flüchtlinge sagen: Die KI kannte uns gar nicht, in ihren Daten kamen wir nicht vor" },
    { at: "A1", name: "Bauern", text: "Die Bauern sagen: Wir möchten Fehler der KI melden können" },
    { at: "B4", name: "Schule", text: "Die Schule sagt: Unsere Daten gehören uns, die KI darf nicht alles speichern" },
  ],
  setup(a) {
    const { gates } = GameMap.city;
    return {
      sources: [{ at: "A2", kind: "technik" }, { at: "J5", kind: "technik" }],
      targets: [{ at: "D4", kind: "technik", amount: a.tech }],
      markers: [
        ...this.people.slice(0, a.people).map(({ at, text }) => ({ at, set: "befragung", what: "mensch", kind: "menschen", hit: true, text })),
        { at: "C3", set: "daten", what: "technik", kind: "messwert", hit: true, text: "In den Daten der KI fehlen alle, die außerhalb der Mauer leben" },
      ],
      builds: [
        { id: "technik", at: ["D4"], sides: ["reparieren"], cost: { technik: a.tech }, max: 1, team: true, text: "Die Stadt-KI hat neue Technik" },
        { id: "tor", at: gates, sides: ["funk"], oncePerField: true, needs: ["technik", "regeln"], needsText: "Erst braucht die Stadt-KI neue Technik und eure Regeln.", text: "Das Tor steht jetzt allen offen" },
      ],
    };
  },
  decisions: [{
    id: "regeln", task: "KI4.4", kind: "fields", needsReason: true, fields: ["mensch", "erklaeren", "melden", "daten", "allein", "geheim"],
    title: "Regeln für die Stadt-KI",
    text: "Wählt mindestens 3 Regeln, die zu dem passen, was ihr gehört habt, und begründet eure Wahl.",
    lockedText: "Befragt zuerst alle Gruppen und prüft die Daten (Aufgaben KI4.1 und KI4.2).",
    rules: {
      mensch: "Die KI schlägt vor, Menschen entscheiden.",
      erklaeren: "Die KI muss erklären, wie sie zu einem Vorschlag kommt.",
      melden: "Alle dürfen Fehler der KI melden.",
      daten: "In den Daten kommen alle Gruppen vor, und die KI speichert nur, was sie braucht.",
      allein: "Die KI entscheidet allein, weil sie schneller rechnet.",
      geheim: "Wie die KI entscheidet, bleibt geheim.",
    },
    isOpen: (s) => s.markers.every((m) => m.scanned),
    optionText(rule) { return this.rules[rule]; },
    check(s, value) {
      if (!this.isOpen(s)) return this.lockedText;
      const chosen = Array.isArray(value) ? value : [];
      if (chosen.includes("allein") || chosen.includes("geheim")) return "Mindestens eine Regel widerspricht dem, was die Menschen euch gesagt haben. Lest noch einmal im Protokoll nach.";
      return new Set(chosen.filter((rule) => this.fields.includes(rule))).size >= 3 ? null : "Wählt mindestens 3 Regeln.";
    },
    solution: () => ["mensch", "erklaeren", "melden"],
    answer: "Menschen entscheiden, was eine KI darf, und alle Betroffenen reden mit.",
  }],
  tasks: [
    { id: "KI4.1", groups: [1, 2, 3], text: (a) => `Fragt ${a.people} Gruppen, was sie von der Stadt-KI erwarten: ${MissionKiRegeln.people.slice(0, a.people).map(({ at, name }) => `${name} (${at})`).join(", ")}.`, hint: "Mit „Prüfen“ und „Mensch“. Teilt euch auf: Ihr dürft auf C4 oder H4 starten.",
      done: (s) => MissionTools.isScanned(s, "menschen") },
    { id: "KI4.2", groups: [1, 2, 3], text: "Prüft im Rationslager der Stadt (C3), mit welchen Daten die KI bisher gerechnet hat.", hint: "Mit „Prüfen“ und „Technik“, zum Beispiel von C4 aus mit Blick nach Norden.", done: (s) => MissionTools.isScanned(s, "messwert") },
    { id: "KI4.3", groups: [1, 2, 3, 4], text: (a) => `Bringt ${a.tech} Technik ins Forschungszentrum (D4) und baut sie in die Stadt-KI ein.`, hint: "Technik gibt es in der Fabrik (A2) und an der Wüsten-Station (J5). Eingebaut wird mit „Reparieren“.", done: (s) => MissionTools.built(s, "technik") > 0 },
    { id: "KI4.4", groups: [], text: "Legt gemeinsam Regeln für die Stadt-KI fest und begründet sie (ohne Würfel).", done: (s) => Boolean(s.decisions.regeln) },
    { id: "KI4.5", groups: [1, 4], text: () => `Öffnet die Tore der Stadt für alle: ${GameMap.city.gates.map((gate) => gate.replace("|", " und ")).join(", ")} (Funksignal).`, hint: "Der Roboter steht auf einem der beiden Felder am Tor und schaut hindurch.", done: (s) => MissionTools.built(s, "tor") >= GameMap.city.gates.length },
  ],
  plan(s) {
    const { delivered, built, builtAt, repeat, carry, face, build } = MissionTools;
    const missing = s.amounts.tech - delivered(s, "D4", "technik");
    const jobs = s.markers.filter((m) => !m.scanned).map((m) => face(m.at, `pruefen ${m.what}`));
    jobs.push(...repeat(missing, carry("A2", "D4", "technik")), ...repeat(missing, carry("J5", "D4", "technik")));
    if (!built(s, "technik")) jobs.push(build("D4", "reparieren"));
    for (const gate of GameMap.city.gates) if (!builtAt(s, "tor", gate)) jobs.push(build(gate, "funk"));
    return jobs;
  },
  fact: "Seit 2024 gibt es in der Europäischen Union ein KI-Gesetz. Es regelt, was KI-Systeme dürfen und wann Menschen sie überwachen müssen.",
};
