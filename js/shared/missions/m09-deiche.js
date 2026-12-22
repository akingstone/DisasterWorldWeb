const MissionDeiche = {
  id: "m09", nr: 9, chapter: 2, title: "Deiche bauen und Tiere schützen", sdg: { nr: 15, name: "Leben an Land" },
  story: "Das Hochwasser hat das Ufer aufgeweicht. Viele Tiere haben ihren Lebensraum verloren.",
  reward: "Das Tierschutzgebiet entsteht auf der Karte.",
  forest: ["C4", "D4", "C5", "D5", "B4", "B5"],
  setup(n, random) {
    const bank = ["H6", "H7", "H8"];
    const damaged = MissionTools.pick(bank, 2, random);
    return {
      sources: [{ at: "G6", kind: "baumaterial" }],
      targets: [
        { at: "C9", kind: "muell" },
        { at: "D4", kind: "tier", amount: 1 },
        ...bank.map((at) => ({ at, kind: "baumaterial", amount: 1 })),
      ],
      searches: [{ at: "F10", scan: 3, kind: "tier" }],
      markers: bank.map((at) => (damaged.includes(at)
        ? { at, scan: 5, kind: "schaden", hit: true, amount: 1, mayBeOpen: true }
        : { at, scan: 5, kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "deich", at: bank, sides: [1, 4], cost: { baumaterial: 1 }, marker: "schaden", markerScan: 5, text: "Der Deich steht" },
        { id: "baum", at: this.forest.slice(0, n), sides: [2], oncePerField: true, text: "Ein Baum ist gepflanzt" },
      ],
    };
  },
  tasks: [
    { id: "9.1", groups: [1, 3], text: "Räumt den Müll am Flussufer (H6) weg.", hint: "Der Müll wird zur Ladung. Bringt ihn zur Recyclinganlage (C9), dann ist der Roboter wieder frei.",
      done: (s) => MissionTools.isFree(s, "H6") },
    { id: "9.2", groups: [1, 3], text: "Holt 2 Baumaterial vom Bauhof (G6) und bringt es zu den beschädigten Abschnitten.",
      done: (s) => ["H6", "H7", "H8"].reduce((sum, at) => sum + MissionTools.delivered(s, at, "baumaterial"), 0) >= 2 },
    { id: "9.3", groups: [1, 2, 4, 5], text: "Fahrt das Ufer ab (H6, H7, H8): Wenn ein Abschnitt beschädigt ist, baut dort einen Deich, sonst fahrt weiter.",
      hint: "Prüfen mit „Material scannen“ (2.5). Ein Deich braucht 1 Baumaterial und „Gebäude“ (4.4) oder „Reparieren“ (4.1).", done: (s) => MissionTools.isHandled(s, 5) },
    { id: "9.4", groups: [1, 2, 3], text: "Sucht an der Küste (F10) nach einem Tier (Tiere scannen). Ein anderer Roboter bringt es ins Schutzgebiet (D4).",
      hint: "Der 12-seitige Würfel legt fest, wo das Tier ist.", done: (s) => MissionTools.delivered(s, "D4", "tier") > 0 },
    { id: "9.5", groups: [1, 4], text: (n) => `Pflanzt im Schutzgebiet ${n} Bäume: ${MissionDeiche.forest.slice(0, n).join(", ")}.`, hint: "Je Feld 1 Baum.",
      done: (s) => MissionTools.built(s, "baum") >= s.robots.length },
  ],
  plan(s) {
    const { isFree, builtAt, act, fetch } = MissionTools;
    const jobs = [];
    if (!isFree(s, "H6")) jobs.push({ steps: [[">H6", "3.4"], ["C9", "3.4"]] });
    for (const m of s.markers) {
      if (!m.open) jobs.push(act(m.at, "2.5"));
      else if (m.hit && m.amount > 0) jobs.push({ steps: [["G6", "3.3"], [m.at, "4.4"]] });
    }
    if (!s.searches[0].done) jobs.push(act("F10", "2.3"));
    jobs.push(...fetch(s, "tier", "D4", "3.6"));
    for (const at of this.forest.slice(0, s.robots.length)) if (!builtAt(s, "baum", at)) jobs.push(act(at, "4.2"));
    return jobs;
  },
  fact: "SDG 15 heißt „Leben an Land“. Bäume halten mit ihren Wurzeln den Boden fest und geben vielen Tieren ein Zuhause.",
};
