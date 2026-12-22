const MissionSabotage = {
  id: "m15", nr: 15, chapter: 4, title: "Rebellen stoppen: Sabotage aufklären", sdg: { nr: 10, name: "Gerechtigkeit" },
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
          ? { at, scan: 5, kind: "spur", hit: true, amount: 1 }
          : { at, scan: 5, kind: "nichts", hit: false })),
        { at: "L3", scan: 4, kind: "menschen", hit: true, text: "Die Menschen erzählen, was ihnen fehlt: Nahrung, Medizin, Strom und feste Häuser" },
      ],
      builds: [
        { id: "meldung", at: pipe, sides: [6], marker: "spur", markerScan: 5, text: "Die Spur ist gemeldet" },
        { id: "leitung", at: ["L5", "L4"], sides: [1, 3], oncePerField: true, text: "Die Leitung ist hier repariert" },
      ],
    };
  },
  tasks: [
    { id: "15.1", groups: [1, 2, 4, 5, 6], text: "Sucht entlang der Leitung (L6, L5, L4) nach Spuren (3× wiederholen: vor, scannen). Wenn ihr eine Spur findet, sendet ein Funksignal.",
      hint: "Prüfen mit „Material scannen“ (2.5).", done: (s) => MissionTools.isHandled(s, 5) },
    { id: "15.2", groups: [1, 3], text: (n) => `Räumt das Geröll auf dem Weg zum Rebellen-Lager weg (${MissionSabotage.rubble.slice(0, n - 1).join(", ")}).`,
      done: (s) => MissionSabotage.rubble.slice(0, s.robots.length - 1).every((at) => MissionTools.isFree(s, at)) },
    { id: "15.3", groups: [1, 4], text: "Repariert die Leitung an 2 Stellen (L5 und L4).", hint: "„Reparieren“ (4.1) oder „Leitung bauen“ (4.3).", done: (s) => MissionTools.built(s, "leitung") >= 2 },
    { id: "15.4", groups: [1, 2], text: "Fragt im Rebellen-Lager (L3) nach, was den Menschen dort fehlt (Menschen scannen).", done: (s) => MissionTools.isScanned(s, "menschen") },
  ],
  plan(s) {
    const { builtAt, isScanned, act, clear } = MissionTools;
    const jobs = [];
    for (const m of s.markers.filter((marker) => marker.scan === 5)) {
      if (!m.open) jobs.push(act(m.at, "2.5", "5.1", "4.6", "5.3"));
      else if (m.hit && m.amount > 0) jobs.push(act(m.at, "4.6"));
    }
    for (const at of ["L5", "L4"]) if (!builtAt(s, "leitung", at)) jobs.push(act(at, "4.1"));
    if (!isScanned(s, "menschen")) jobs.push(act("L3", "2.4"));
    jobs.push(...s.obstacles.filter((o) => o.kind === "geroell").map((o) => clear(o.at)));
    return jobs;
  },
  fact: "SDG 10 heißt „Weniger Ungleichheiten“. Eine Behauptung im Netz ist noch kein Beleg. Fragt immer: Woher weiß das jemand?",
};
