/* Hier gehören Schleife und Bedingung zusammen: Vier Strommasten stehen in einer Reihe zwischen den Spalten I und J.
   Welche defekt sind, zeigt sich erst beim Prüfen und wechselt bei jedem Start. Ein kurzes Programm löst jede Verteilung,
   von der I-Seite mit Blick nach Osten genauso wie von der J-Seite mit Blick nach Westen. */
const MissionSabotage = {
  id: "m14", nr: 14, chapter: 4, area: 3, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
  story: "Wieder ist die Stromleitung im Osten ausgefallen. Im Netz heißt es sofort: „Die Rebellen waren es!“ Stimmt das?",
  reward: "Es war der Sturm, nicht die Rebellen. Sie sind zu Verhandlungen bereit.",
  amounts: { rubble: [1, 1, 2, 2, 3], talks: [2, 2, 2, 3, 3] },
  masts: ["I5|J5", "I4|J4", "I3|J3", "I2|J2"],      // von Süden nach Norden
  rubble: ["I2", "J2", "J3"],                       // liegt neben der Leitung
  talks: [
    { at: "H3", name: "in der Kolonie", text: "Die Kolonie hat in der Nacht niemanden an der Leitung gesehen" },
    { at: "J1", name: "im Rebellen-Lager", text: "Die Rebellen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
    { at: "H5", name: "am Hafen", text: "Am Hafen heißt es, das Gerücht stammt aus einem Beitrag ohne Quelle" },
  ],
  setup(a, random, n) {
    // 1 oder 2 Masten sind defekt. Ab 5 Robotern ist es 1, damit die Energie eines Roboters für die ganze Reihe reicht.
    const broken = MissionTools.pick(this.masts, n < 5 ? 1 + Math.floor(random() * 2) : 1, random);
    return {
      obstacles: this.rubble.slice(0, a.rubble).map((at) => ({ at, kind: at === "I2" ? "truemmer" : "geroell" })),
      markers: [
        ...this.masts.map((at) => (broken.includes(at)
          ? { at, set: "mast", what: "technik", kind: "stoerung", hit: true, amount: 1, text: "ein Sturmschaden am Strommast, keine Spur von Sabotage" }
          : { at, set: "mast", what: "technik", kind: "nichts", hit: false })),
        ...this.talks.slice(0, a.talks).map(({ at, text }) => ({ at, set: "gespraech", what: "mensch", kind: "menschen", hit: true, text })),
      ],
      builds: [{ id: "mast", at: this.masts, line: "strom", sides: ["reparieren", "leitung"], marker: "mast", text: "Der Strommast ist repariert" }],
      limits: [{ type: "check", what: "gespraech", max: 1, text: "Jeder Roboter führt höchstens 1 Gespräch." }],
    };
  },
  tasks: [
    { id: "14.1", groups: [1, 2, 3], text: (a) => `Räumt den Weg neben der Stromleitung frei: ${MissionSabotage.rubble.slice(0, a.rubble).join(", ")}.`, hint: "Mit „Bergen“ und „Material“. Erst danach lässt sich der Mast daneben prüfen.",
      done: (s) => MissionSabotage.rubble.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "14.2", groups: [1, 2, 3, 4, 5, 6], text: "Zwischen den Spalten I und J stehen vier Strommasten in einer Reihe, von Zeile 5 bis Zeile 2. Niemand weiß, welche defekt sind. Fahrt sie ab: Wenn ein Mast defekt ist, dann repariert ihn.",
      hint: "Startet auf I5 mit Blick nach Osten. 4× wiederholen: Wenn, Prüfen, Technik, Gefunden?, Dann, Reparieren, Ende, und dann ein Feld nach Norden: links drehen, vorwärts, rechts drehen. Von J5 aus geht es genauso, mit Blick nach Westen.",
      done: (s) => MissionTools.isHandled(s, "mast") },
    { id: "14.3", groups: [1, 2, 3], text: (a) => `Glaubt nicht jedem Gerücht. Fragt nach, und zwar ${MissionSabotage.talks.slice(0, a.talks).map(({ at, name }) => `${name} (${at})`).join(", ")} (mit „Prüfen“ und „Mensch“).`,
      hint: "Der Roboter steht vor dem Feld und schaut hin.", done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { face, clear, checkAndDo, build } = MissionTools;
    const jobs = s.obstacles.map((o) => clear(o.at));
    const masts = s.markers.filter((m) => m.set === "mast");
    const open = masts.filter((m) => !m.open).map((m) => m.at);
    if (open.length > 1) jobs.push(checkAndDo(s, open, "technik", "reparieren"));       // erst die ganze Reihe, sonst Mast für Mast
    jobs.push(...s.markers.filter((m) => m.set === "gespraech" && !m.scanned).map((m) => face(m.at, "pruefen mensch")));
    jobs.push(...open.map((at) => checkAndDo(s, at, "technik", "reparieren")));
    jobs.push(...masts.filter((m) => m.open && m.hit && m.amount > 0).map((m) => build(m.at, "reparieren")));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
