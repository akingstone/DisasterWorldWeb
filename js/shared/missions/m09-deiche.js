const MissionDeiche = {
  id: "m09", nr: 9, chapter: 3, area: 2, title: "Deiche bauen und Tiere schützen", sdg: { nr: 15, name: "Leben an Land" },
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
      searches: [{ at: "F10", what: "tier", kind: "tier" }],
      markers: bank.map((at) => (damaged.includes(at)
        ? { at, set: "schaden", what: "material", kind: "schaden", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "schaden", what: "material", kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "deich", at: bank, sides: ["reparieren", "gebaeude"], cost: { baumaterial: 1 }, marker: "schaden", text: "Der Deich steht" },
        { id: "baum", at: this.forest.slice(0, n), sides: ["baum"], oncePerField: true, text: "Ein Baum ist gepflanzt" },
      ],
      limits: [{ type: "build", what: "baum", name: "Baum", max: MissionTools.fair(n, n - 1) }],
    };
  },
  tasks: [
    { id: "9.1", groups: [1, 2, 3], text: "Räumt den Müll am Flussufer (H6) weg.", hint: "Mit „Bergen“ und „Material“. Der Müll wird zur Ladung. Bringt ihn zur Recyclinganlage (C9), dann ist der Roboter wieder frei.",
      done: (s) => MissionTools.isFree(s, "H6") },
    { id: "9.2", groups: [1, 2, 3], text: "Holt 2 Baumaterial vom Bauhof (G6) und bringt es zu den beschädigten Abschnitten.",
      done: (s) => ["H6", "H7", "H8"].reduce((sum, at) => sum + MissionTools.delivered(s, at, "baumaterial"), 0) >= 2 },
    { id: "9.3", groups: [1, 2, 3, 4, 5], text: "Fahrt das Ufer ab (H6, H7, H8): Wenn ein Abschnitt beschädigt ist, baut dort einen Deich, sonst fahrt weiter.",
      hint: "Mit „Prüfen“ und „Material“, der Roboter schaut zum Abschnitt. Ein Deich braucht 1 Baumaterial und „Gebäude“ oder „Reparieren“.", done: (s) => MissionTools.isHandled(s, "schaden") },
    { id: "9.4", groups: [1, 2, 3], text: "Sucht an der Küste (F10) nach einem Tier (Tiere scannen). Ein anderer Roboter bringt es ins Schutzgebiet (D4).",
      hint: "Der 12-seitige Würfel legt fest, wo das Tier ist. Danach „Retten“ und „Tier“.", done: (s) => MissionTools.delivered(s, "D4", "tier") > 0 },
    { id: "9.5", groups: [1, 4], text: (n) => `Pflanzt im Schutzgebiet ${n} Bäume: ${MissionDeiche.forest.slice(0, n).join(", ")}.`, hint: "Je Feld 1 Baum.",
      done: (s) => MissionTools.built(s, "baum") >= s.robots.length },
  ],
  plan(s) {
    const { isFree, builtAt, act, face, rescue } = MissionTools;
    const jobs = [];
    if (!isFree(s, "H6")) jobs.push({ steps: [[">H6", "bergen material"], ["C9", "abladen material"]] });
    for (const m of s.markers) {
      if (!m.open) jobs.push(face(m.at, "pruefen material"));
      else if (m.hit && m.amount > 0) jobs.push({ steps: [["G6", "sammeln material"], [`>${m.at}`, "gebaeude"]] });
    }
    if (!s.searches[0].done) jobs.push(act("F10", "scannen tier"));
    jobs.push(...rescue(s, "tier", "D4"));
    for (const at of this.forest.slice(0, s.robots.length)) if (!builtAt(s, "baum", at)) jobs.push(face(at, "baum"));
    return jobs;
  },
  fact: "SDG 15 heißt „Leben an Land“. Bäume halten mit ihren Wurzeln den Boden fest und geben vielen Tieren ein Zuhause.",
};
