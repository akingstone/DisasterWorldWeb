const MissionSabotage = {
  id: "m15", nr: 15, chapter: 4, area: 4, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
  story: "Wieder ist eine Leitung zerstört. Im Netz heißt es sofort: „Die Rebellen waren es!“ Stimmt das?",
  reward: "Die Rebellen sind zu Verhandlungen bereit.",
  rubble: ["K3", "J3", "I3", "H3", "L2"],
  setup(n, random) {
    const pipe = ["L6", "L5", "L4"];
    const traces = MissionTools.pick(pipe, 1 + Math.floor(random() * 2), random);
    return {
      obstacles: this.rubble.slice(0, n - 1).map((at) => ({ at, kind: "geroell" })),
      markers: [
        ...pipe.map((at) => (traces.includes(at)
          ? { at, set: "spur", what: "material", kind: "spur", hit: true, amount: 1 }
          : { at, set: "spur", what: "material", kind: "nichts", hit: false })),
        { at: "L3", set: "gespraech", what: "mensch", kind: "menschen", hit: true, text: "Die Menschen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
      ],
      builds: [
        { id: "meldung", at: pipe, sides: ["funk"], marker: "spur", text: "Die Spur ist gemeldet" },
        { id: "leitung", at: ["K5|L5", "K4|L4"], line: "strom", sides: ["reparieren", "leitung"], oncePerField: true, notChecker: "spur", text: "Die Leitung ist hier repariert" },
      ],
      limits: [{ type: "clear", what: "geroell", max: 1 }],
    };
  },
  tasks: [
    { id: "15.1", groups: [1, 2, 3, 4, 5, 6], text: "Sucht entlang der Leitung (L6, L5, L4) nach Spuren (3× wiederholen: prüfen, vor). Wenn ihr eine Spur findet, sendet ein Funksignal.",
      hint: "Mit „Prüfen“ und „Material“.", done: (s) => MissionTools.isHandled(s, "spur") },
    { id: "15.2", groups: [1, 2, 3], text: (n) => `Räumt das Geröll auf dem Weg zum Rebellen-Lager weg (${MissionSabotage.rubble.slice(0, n - 1).join(", ")}).`,
      done: (s) => MissionSabotage.rubble.slice(0, s.robots.length - 1).every((at) => MissionTools.isFree(s, at)) },
    { id: "15.3", groups: [1, 4], text: "Repariert die Stromleitung an 2 Stellen: im Abstand zwischen K5 und L5 und zwischen K4 und L4.", hint: "„Reparieren“ oder „Leitung bauen“, auf L5 und L4 mit Blick nach Westen.", done: (s) => MissionTools.built(s, "leitung") >= 2 },
    { id: "15.4", groups: [1, 2, 3], text: "Fragt im Rebellen-Lager (L3) nach, was den Menschen dort fehlt (mit „Prüfen“ und „Mensch“).", done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { builtAt, isScanned, face, clear, checkAndDo } = MissionTools;
    const jobs = [];
    for (const m of s.markers.filter((marker) => marker.set === "spur")) {
      if (!m.open) jobs.push(checkAndDo(m.at, "material", "funk"));
      else if (m.hit && m.amount > 0) jobs.push(face(m.at, "funk"));
    }
    for (const at of ["K5|L5", "K4|L4"]) if (!builtAt(s, "leitung", at)) jobs.push(face(at, "reparieren"));
    if (!isScanned(s, "menschen")) jobs.push(face("L3", "pruefen mensch"));
    jobs.push(...s.obstacles.filter((o) => o.kind === "geroell").map((o) => clear(o.at)));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
