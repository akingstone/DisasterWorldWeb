const MissionInternet = {
  id: "m06", nr: 6, chapter: 2, area: 2, title: "Internet wiederherstellen", sdg: { nr: 4, name: "Bildung" },
  story: "Die Rebellen haben den Sendemast an der Schule zerstört. Die Schule ist vom Netz getrennt.",
  reward: "Die Schule ist wieder am Netz.",
  setup(n, random) {
    const places = ["B6", "A8", "G5"];
    const broken = MissionTools.pick(places, 1 + Math.floor(random() * 2), random);     // 1 oder 2 Störungen
    return {
      sources: [{ at: "F6", kind: "technik" }],
      targets: [{ at: "A9", kind: "technik", amount: n }, { at: "C9", kind: "muell" }],
      markers: places.map((at) => (broken.includes(at)
        ? { at, set: "stoerung", what: "technik", kind: "stoerung", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "stoerung", what: "technik", kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "sendemast", at: ["A9"], sides: ["reparieren"], cost: { technik: n }, max: 1, team: true, text: "Der Sendemast sendet wieder" },
        { id: "stoerung", at: places, sides: ["reparieren"], marker: "stoerung", text: "Die Störung ist behoben" },
        { id: "testnachricht", at: ["A8"], sides: ["funk"], max: 1, needs: ["sendemast"], needsText: "Der Sendemast (A9) ist noch kaputt.", text: "Die Testnachricht ist angekommen" },
      ],
      limits: [{ type: "take", what: "technik", max: MissionTools.fair(n, n - 1) }],
    };
  },
  tasks: [
    { id: "6.1", groups: [1, 2, 3], text: (n) => `Holt ${n} Ersatzteile (Technik) aus der Fabrik (F6) und bringt sie zum Sendemast (A9).`, hint: "„Sammeln“ und „Technik“, am Ziel „Abladen“ und „Technik“.",
      done: (s) => MissionTools.delivered(s, "A9", "technik") >= s.robots.length },
    { id: "6.2", groups: [1, 4], text: "Repariert den Sendemast (A9).", done: (s) => MissionTools.built(s, "sendemast") > 0 },
    { id: "6.3", groups: [1, 2, 3, 4, 5], text: "Prüft Server (Forschungszentrum B6), Schule (A8) und Arbeiter-Siedlung (G5): Wenn dort eine Störung liegt, repariert sie, sonst fahrt weiter.",
      hint: "Mit „Prüfen“ und „Technik“. Der Roboter steht vor dem Ort und schaut hin.", done: (s) => MissionTools.isHandled(s, "stoerung") },
    { id: "6.4", groups: [1, 4], text: "Sendet von der Schule (A8) eine Testnachricht (Funksignal).", done: (s) => MissionTools.built(s, "testnachricht") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, act, face, checkAndDo } = MissionTools;
    const jobs = [];
    const missing = s.robots.length - delivered(s, "A9", "technik");
    jobs.push(...repeat(missing, carry("F6", "A9", "technik")));
    if (missing <= 0 && !built(s, "sendemast")) jobs.push(face("A9", "reparieren"));
    for (const m of s.markers) {
      if (!m.open) jobs.push(checkAndDo(m.at, "technik", "reparieren"));
      else if (m.hit && m.amount > 0) jobs.push(face(m.at, "reparieren"));
    }
    if (built(s, "sendemast") && !built(s, "testnachricht")) jobs.push(act("A8", "funk"));
    return jobs;
  },
  fact: "SDG 4 heißt „Hochwertige Bildung“. Euer Gerät ist im Internet ein Client: Es fragt Daten bei einem Server an. Router leiten sie weiter.",
};
