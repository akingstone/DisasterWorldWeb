const MissionRecycling = {
  id: "m12", nr: 12, chapter: 3, area: 2, title: "Recycling-Markt aufbauen", sdg: { nr: 12, name: "Nachhaltiger Konsum" },
  story: "In der neuen Stadt türmen sich Müll und Trümmer. Darin stecken wertvolle Rohstoffe.",
  reward: "Die Recyclinganlage macht aus Elektroschrott Technik.",
  amounts: { rubbish: [1, 1, 2, 2, 3], scrap: [2, 2, 2, 2, 2], trades: [3, 3, 3, 3, 3] },
  maxDice: 28,
  rubbish: ["I4", "I3", "H3"],
  row: ["J4", "J3", "J2"],                 // drei Felder in einer Reihe
  setup(a, random) {
    const [scrap] = MissionTools.pick(this.row, 1, random);
    return {
      obstacles: this.rubbish.slice(0, a.rubbish).map((at) => ({ at, kind: "muell" })),
      markers: this.row.map((at) => (at === scrap
        ? { at, set: "schrott", what: "technik", kind: "elektroschrott", hit: true, amount: a.scrap }
        : { at, set: "schrott", what: "technik", kind: "nichts", hit: false })),
      targets: [
        { at: "I5", kind: "muell", needs: ["recyclinganlage"], needsText: "Erst muss die Recyclinganlage stehen.", gives: "recycling" },
        { at: "I5", kind: "elektroschrott", needs: ["recyclinganlage"], needsText: "Erst muss die Recyclinganlage stehen.", gives: "recycling" },
        { at: "J5", kind: "recycling", amount: a.trades, gives: "technik" },
      ],
      builds: [{ id: "recyclinganlage", at: ["I5"], sides: ["gebaeude"], max: 1, text: "Die Recyclinganlage steht" }],
    };
  },
  tasks: [
    { id: "12.1", groups: [1, 2, 3], text: (a) => `Räumt die Trümmer (I5) und den Müll weg (${MissionRecycling.rubbish.slice(0, a.rubbish).join(", ")}).`,
      hint: "Mit „Bergen“ und „Material“. Der Müll wird zur Ladung. Los werdet ihr ihn an der neuen Recyclinganlage (I5).",
      done: (s) => ["I5", ...MissionRecycling.rubbish.slice(0, s.amounts.rubbish)].every((at) => MissionTools.isFree(s, at)) },
    { id: "12.2", groups: [1, 4], text: "Baut die neue Recyclinganlage (I5).", hint: "Mit „Gebäude“.", done: (s) => MissionTools.built(s, "recyclinganlage") > 0 },
    { id: "12.3", groups: [1, 2, 3, 5, 6], text: (a) => `Auf einem von 3 Feldern (J4, J3, J2) liegt Elektroschrott. Fahrt sie ab (3× wiederholen: prüfen, vor). Wenn ihr ihn findet, sammelt alle ${a.scrap} ein und bringt sie zur Recyclinganlage (I5).`,
      hint: "Startet auf J5 mit Blick nach Norden. Mit „Prüfen“ und „Technik“, danach auf das Feld fahren und „Sammeln“ und „Technik“.",
      done: (s) => MissionTools.delivered(s, "I5", "elektroschrott") >= s.amounts.scrap },
    { id: "12.4", groups: [1, 2, 3, 6], text: (a) => `Tauscht an der Wüsten-Station (J5) ${a.trades}-mal Recyclingmaterial gegen Technik.`,
      hint: "Müll und Elektroschrott werden an der Recyclinganlage zu Recyclingmaterial. Recyclingmaterial gehört zu „Material“, Elektroschrott zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "J5", "recycling") >= s.amounts.trades },
  ],
  plan(s) {
    const { isFree, built, delivered, repeat, carry, face, clear, clearAndCarry } = MissionTools;
    if (!isFree(s, "I5")) return [clear("I5")];
    if (!built(s, "recyclinganlage")) return [face("I5", "gebaeude")];
    const jobs = s.obstacles.filter((o) => o.kind === "muell").map((o) => clearAndCarry(o.at, "I5"));
    const found = s.markers.find((m) => m.hit && m.scanned);
    if (!found) jobs.push(...s.markers.filter((m) => !m.scanned).map((m) => face(m.at, "pruefen technik")));
    else jobs.push(...repeat(found.amount, carry(found.at, "I5", "technik")));
    const ready = s.items.filter((i) => i.kind === "recycling").length;
    jobs.push(...repeat(Math.min(ready, s.amounts.trades - delivered(s, "J5", "recycling")), carry("I5", "J5", "material")));
    return jobs;
  },
  fact: "SDG 12 heißt „Nachhaltiger Konsum und nachhaltige Produktion“. In alten Handys stecken wertvolle Metalle wie Gold und Kupfer.",
};
