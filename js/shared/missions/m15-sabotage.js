/* Hier gehören Schleife und Bedingung zusammen: Vier Strommasten stehen in einer Reihe. Welche defekt sind,
   zeigt sich erst beim Prüfen und wechselt bei jedem Start. Ein kurzes Programm löst jede Verteilung. */
const MissionSabotage = {
  id: "m15", nr: 15, chapter: 4, area: 3, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
  story: "Wieder ist die Stromleitung im Osten ausgefallen. Im Netz heißt es sofort: „Die Rebellen waren es!“ Stimmt das?",
  reward: "Es war der Sturm, nicht die Rebellen. Sie sind zu Verhandlungen bereit.",
  amounts: { rubble: [1, 1, 2, 2, 3], cables: [2, 2, 3, 3, 3], talks: [1, 1, 2, 2, 3] },
  maxDice: 18,
  masts: ["J4", "J3", "J2", "J1"],         // vier Strommasten in einer Reihe, Start auf J5
  rubble: ["J2", "I5", "I3"],
  cables: ["I4|J4", "I3|J3", "I5|J5"],
  talks: [
    { at: "J1", name: "im Rebellen-Lager", text: "Die Rebellen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
    { at: "H3", name: "in der Kolonie", text: "Die Kolonie hat in der Nacht niemanden an der Leitung gesehen" },
    { at: "H5", name: "am Hafen", text: "Am Hafen heißt es, das Gerücht stammt aus einem Beitrag ohne Quelle" },
  ],
  setup(a, random, n) {
    // 1 oder 2 Masten sind defekt. Ab 5 Robotern ist es 1, damit die Energie eines Roboters für die ganze Reihe reicht.
    const broken = MissionTools.pick(this.masts, n < 5 ? 1 + Math.floor(random() * 2) : 1, random);
    return {
      obstacles: this.rubble.slice(0, a.rubble).map((at) => ({ at, kind: "geroell" })),
      markers: [
        ...this.masts.map((at) => (broken.includes(at)
          ? { at, set: "mast", what: "technik", kind: "stoerung", hit: true, amount: 1, text: "ein Sturmschaden am Strommast, keine Spur von Sabotage" }
          : { at, set: "mast", what: "technik", kind: "nichts", hit: false })),
        ...this.talks.slice(0, a.talks).map(({ at, text }) => ({ at, set: "gespraech", what: "mensch", kind: "menschen", hit: true, text })),
      ],
      builds: [
        { id: "mast", at: this.masts, sides: ["reparieren"], marker: "mast", text: "Der Strommast ist repariert" },
        { id: "leitung", at: this.cables.slice(0, a.cables), line: "strom", sides: ["leitung"], oncePerField: true, notChecker: "mast", text: "Die Leitung ist hier wieder ganz" },
      ],
    };
  },
  tasks: [
    { id: "15.1", groups: [1, 2, 3], text: (a) => `Räumt das Geröll weg: ${MissionSabotage.rubble.slice(0, a.rubble).join(", ")}.`,
      done: (s) => MissionSabotage.rubble.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "15.2", groups: [1, 2, 3, 4, 5, 6], text: "Vier Strommasten stehen in einer Reihe (J4, J3, J2, J1), aber niemand weiß, welche defekt sind. Fahrt sie ab: Wenn ein Mast defekt ist, dann repariert ihn.",
      hint: "Startet auf J5 mit Blick nach Norden. 4× wiederholen: „Prüfen“, „Technik“, „Vorwärts“, Wenn, Gefunden?, Dann, „Reparieren“, Ende. Unnötiges Reparieren kostet auch 2 Energie.", done: (s) => MissionTools.isHandled(s, "mast") },
    { id: "15.3", groups: [1, 4], text: (a) => `Flickt die Stromleitung an ${a.cables} Stellen, jeweils im Abstand zwischen zwei Feldern: ${MissionSabotage.cables.slice(0, a.cables).map((site) => site.replace("|", " und ")).join(", ")}.`,
      hint: "Mit „Leitung bauen“ auf einem der beiden Felder. Den Mast daneben muss vorher ein anderer Roboter geprüft haben.", done: (s) => MissionTools.built(s, "leitung") >= s.amounts.cables },
    { id: "15.4", groups: [1, 2, 3], text: (a) => `Glaubt nicht jedem Gerücht. Fragt nach, und zwar ${MissionSabotage.talks.slice(0, a.talks).map(({ at, name }) => `${name} (${at})`).join(", ")} (mit „Prüfen“ und „Mensch“).`, done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { builtAt, face, clear, checkAndDo, build } = MissionTools;
    const jobs = s.obstacles.filter((o) => o.kind === "geroell").map((o) => clear(o.at));
    const masts = s.markers.filter((m) => m.set === "mast");
    const open = masts.filter((m) => !m.open).map((m) => m.at);
    if (open.length > 1) jobs.push(checkAndDo(s, open, "technik", "reparieren"));       // erst die ganze Reihe, sonst Mast für Mast
    jobs.push(...open.map((at) => checkAndDo(s, at, "technik", "reparieren")));
    jobs.push(...masts.filter((m) => m.open && m.hit && m.amount > 0).map((m) => build(m.at, "reparieren")));
    jobs.push(...s.markers.filter((m) => m.set === "gespraech" && !m.scanned).map((m) => face(m.at, "pruefen mensch")));
    for (const at of this.cables.slice(0, s.amounts.cables)) if (!builtAt(s, "leitung", at)) jobs.push(build(at, "leitung"));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
