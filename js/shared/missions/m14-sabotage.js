/* Hier gehören Schleife und Bedingung zusammen: Strommasten und Laternen stehen in Reihen, zum Beispiel vier zwischen den Spalten I und J.
   Welche defekt sind, zeigt sich erst beim Prüfen und wechselt bei jedem Start. Ein kurzes Programm löst jede Verteilung,
   von der I-Seite mit Blick nach Osten genauso wie von der J-Seite mit Blick nach Westen. */
const MissionSabotage = {
  id: "m14", nr: 14, chapter: 4, area: 3, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
  story: "Wieder ist die Stromleitung im Osten ausgefallen, und in der Kolonie sind Straßen dunkel. Im Netz heißt es sofort: „Die Rebellen waren es!“ Stimmt das?",
  reward: "Es war der Sturm, nicht die Rebellen. Sie sind zu Verhandlungen bereit.",
  amounts: { rubble: [1, 1, 2, 2, 3], talks: [2, 2, 2, 3, 3], streets: [1, 1, 2, 2, 2] },
  masts: ["I5|J5", "I4|J4", "I3|J3", "I2|J2"],      // von Süden nach Norden
  /* Dunkle Straßen in der Kolonie, je eine Reihe Laternen. Die zweite Straße gibt es erst ab 4 Robotern (streets). */
  lamps: [["H5|I5", "H4|I4", "H3|I3"], ["G5|H5", "G4|H4", "G3|H3"]],
  rubble: ["I2", "J2", "J3"],                       // liegt neben der Leitung
  talks: [
    { at: "H3", name: "in der Kolonie", text: "Die Kolonie hat in der Nacht niemanden an der Leitung gesehen" },
    { at: "J1", name: "im Rebellen-Lager", text: "Die Rebellen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
    { at: "H5", name: "am Hafen", text: "Am Hafen heißt es, das Gerücht stammt aus einem Beitrag ohne Quelle" },
  ],
  setup(a, random, n) {
    // In jeder Reihe ist 1 oder 2 defekt. Ab 5 Robotern ist es 1, damit die Energie eines Roboters für die ganze Reihe reicht.
    const row = (sites, set, text) => {
      const broken = MissionTools.pick(sites, n < 5 ? 1 + Math.floor(random() * 2) : 1, random);
      return sites.map((at) => (broken.includes(at)
        ? { at, set, what: "technik", kind: "stoerung", hit: true, amount: 1, text }
        : { at, set, what: "technik", kind: "nichts", hit: false }));
    };
    const streets = this.lamps.slice(0, a.streets);
    return {
      obstacles: this.rubble.slice(0, a.rubble).map((at) => ({ at, kind: at === "I2" ? "truemmer" : "geroell" })),
      markers: [
        ...row(this.masts, "mast", "ein Sturmschaden am Strommast, keine Spur von Sabotage"),
        ...streets.flatMap((street) => row(street, "laterne", "eine Laterne ist vom Sturm beschädigt")),
        ...this.talks.slice(0, a.talks).map(({ at, text }) => ({ at, set: "gespraech", what: "mensch", kind: "menschen", hit: true, text })),
      ],
      builds: [
        { id: "mast", at: this.masts, line: "strom", sides: ["reparieren", "leitung"], marker: "mast", text: "Der Strommast ist repariert" },
        { id: "laterne", at: streets.flat(), sides: ["reparieren"], marker: "laterne", text: "Die Laterne leuchtet wieder" },
      ],
      limits: [{ type: "check", what: "gespraech", max: 1, text: "Jeder Roboter führt höchstens 1 Gespräch." }],
    };
  },
  tasks: [
    { id: "14.1", groups: [1, 2, 3], text: (a) => `Räumt den Weg neben der Stromleitung frei: ${MissionSabotage.rubble.slice(0, a.rubble).join(", ")}.`, hint: "Mit „Bergen“ und „Material“. Erst danach lässt sich der Mast daneben prüfen.",
      done: (s) => MissionSabotage.rubble.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "14.2", groups: [1, 2, 3, 4, 5, 6], text: "Zwischen den Spalten I und J stehen vier Strommasten in einer Reihe, von Zeile 5 bis Zeile 2. Niemand weiß, welche defekt sind. Fahrt sie ab: Wenn ein Mast defekt ist, dann repariert ihn.",
      hint: "Startet auf I5 mit Blick nach Osten. 4× wiederholen: Wenn, Prüfen, Technik, Gefunden?, Dann, Reparieren, Ende, und dann ein Feld nach Norden: links drehen, vorwärts, rechts drehen. Von J5 aus geht es genauso, mit Blick nach Westen.",
      done: (s) => MissionTools.isHandled(s, "mast") },
    { id: "14.3", groups: [1, 2, 3, 4, 5, 6], text: (a) => `In der Kolonie sind Laternen dunkel. Fahrt ${a.streets > 1 ? "beide Straßen ab, zwischen den Spalten H und I und am Fluss zwischen G und H" : "die Straße zwischen den Spalten H und I ab"} (Zeile 5 bis 3): Wenn eine Laterne kaputt ist, dann repariert sie.`,
      hint: "Dasselbe Programm wie bei den Strommasten passt auch hier, nur Start und Blickrichtung ändern sich.",
      done: (s) => MissionTools.isHandled(s, "laterne") },
    { id: "14.4", groups: [1, 2, 3], text: (a) => `Glaubt nicht jedem Gerücht. Fragt nach, und zwar ${MissionSabotage.talks.slice(0, a.talks).map(({ at, name }) => `${name} (${at})`).join(", ")} (mit „Prüfen“ und „Mensch“).`,
      hint: "Der Roboter steht vor dem Feld und schaut hin.", done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { face, clear, checkAndDo, build } = MissionTools;
    const jobs = s.obstacles.map((o) => clear(o.at));
    const marker = (at) => s.markers.find((m) => m.at === at && m.what === "technik");
    const rows = [this.masts, ...this.lamps.slice(0, s.amounts.streets)].map((row) => row.filter((at) => !marker(at).open));
    for (const row of rows) if (row.length > 1) jobs.push(checkAndDo(s, row, "technik", "reparieren"));       // erst die ganze Reihe, sonst Stück für Stück
    jobs.push(...s.markers.filter((m) => m.set === "gespraech" && !m.scanned).map((m) => face(m.at, "pruefen mensch")));
    jobs.push(...rows.flat().map((at) => checkAndDo(s, at, "technik", "reparieren")));
    jobs.push(...s.markers.filter((m) => m.what === "technik" && m.open && m.hit && m.amount > 0).map((m) => build(m.at, "reparieren")));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
