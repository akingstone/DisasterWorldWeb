const MissionSabotage = {
  id: "m15", nr: 15, chapter: 4, area: 3, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
  story: "Wieder ist eine Leitung zerstört. Im Netz heißt es sofort: „Die Rebellen waren es!“ Stimmt das?",
  reward: "Die Rebellen sind zu Verhandlungen bereit.",
  amounts: { places: [3, 3, 4, 4, 5], rubble: [1, 1, 2, 2, 3], cables: [2, 2, 3, 3, 3], talks: [1, 1, 2, 2, 3] },
  maxDice: 22,
  places: ["J4", "J3", "J2", "I4", "J5"],     // die ersten drei liegen in einer Reihe
  rubble: ["J2", "I5", "I3"],
  cables: ["I4|J4", "I3|J3", "J2|J3"],
  talks: [
    { at: "J1", name: "im Rebellen-Lager", text: "Die Rebellen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
    { at: "H3", name: "in der Kolonie", text: "Die Kolonie hat in der Nacht niemanden an der Leitung gesehen" },
    { at: "H5", name: "am Hafen", text: "Am Hafen heißt es, das Gerücht stammt aus einem Beitrag ohne Quelle" },
  ],
  setup(a, random) {
    const places = this.places.slice(0, a.places);
    const traces = MissionTools.pick(places, 1 + Math.floor(random() * 2), random);
    return {
      obstacles: this.rubble.slice(0, a.rubble).map((at) => ({ at, kind: "geroell" })),
      markers: [
        ...places.map((at) => (traces.includes(at)
          ? { at, set: "spur", what: "material", kind: "spur", hit: true, amount: 1 }
          : { at, set: "spur", what: "material", kind: "nichts", hit: false })),
        ...this.talks.slice(0, a.talks).map(({ at, text }) => ({ at, set: "gespraech", what: "mensch", kind: "menschen", hit: true, text })),
      ],
      builds: [
        { id: "meldung", at: places, sides: ["funk"], marker: "spur", text: "Die Spur ist gemeldet" },
        { id: "leitung", at: this.cables.slice(0, a.cables), line: "strom", sides: ["reparieren", "leitung"], oncePerField: true, notChecker: "spur", text: "Die Leitung ist hier repariert" },
      ],
    };
  },
  tasks: [
    { id: "15.1", groups: [1, 2, 3], text: (a) => `Räumt das Geröll weg: ${MissionSabotage.rubble.slice(0, a.rubble).join(", ")}.`,
      done: (s) => MissionSabotage.rubble.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "15.2", groups: [1, 2, 3, 4, 5, 6], text: (a) => `Sucht entlang der Leitung nach Spuren: ${MissionSabotage.places.slice(0, a.places).join(", ")} (wiederholen: prüfen, vor). Wenn ihr eine Spur findet, sendet ein Funksignal.`,
      hint: "Mit „Prüfen“ und „Material“. Startet auf J5 mit Blick nach Norden.", done: (s) => MissionTools.isHandled(s, "spur") },
    { id: "15.3", groups: [1, 4], text: (a) => `Repariert die Stromleitung an ${a.cables} Stellen, jeweils im Abstand zwischen zwei Feldern: ${MissionSabotage.cables.slice(0, a.cables).map((site) => site.replace("|", " und ")).join(", ")}.`, hint: "„Reparieren“ oder „Leitung bauen“, zum Beispiel auf I4 mit Blick nach Osten.", done: (s) => MissionTools.built(s, "leitung") >= s.amounts.cables },
    { id: "15.4", groups: [1, 2, 3], text: (a) => `Glaubt nicht jedem Gerücht. Fragt nach, und zwar ${MissionSabotage.talks.slice(0, a.talks).map(({ at, name }) => `${name} (${at})`).join(", ")} (mit „Prüfen“ und „Mensch“).`, done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { builtAt, face, clear, checkAndDo } = MissionTools;
    const jobs = s.obstacles.filter((o) => o.kind === "geroell").map((o) => clear(o.at));
    for (const m of s.markers.filter((marker) => marker.set === "spur")) {
      if (!m.open) jobs.push(checkAndDo(m.at, "material", "funk"));
      else if (m.hit && m.amount > 0) jobs.push(face(m.at, "funk"));
    }
    jobs.push(...s.markers.filter((m) => m.set === "gespraech" && !m.scanned).map((m) => face(m.at, "pruefen mensch")));
    for (const at of this.cables.slice(0, s.amounts.cables)) if (!builtAt(s, "leitung", at)) jobs.push(face(at, "reparieren"));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
