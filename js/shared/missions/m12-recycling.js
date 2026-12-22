const MissionRecycling = {
  id: "m12", nr: 12, chapter: 3, title: "Recycling-Markt aufbauen", sdg: { nr: 12, name: "Nachhaltiger Konsum" },
  story: "In der neuen Stadt türmen sich Müll und Trümmer. Darin stecken wertvolle Rohstoffe.",
  reward: "Die Recyclinganlage macht aus Elektroschrott Technik.",
  rubbish: ["L6", "L5", "K9", "K10", "J6"],
  setup(n, random) {
    const [scrap] = MissionTools.pick(["L8", "L9", "L10"], 1, random);
    return {
      obstacles: this.rubbish.slice(0, n - 1).map((at) => ({ at, kind: "muell" })),
      markers: ["L8", "L9", "L10"].map((at) => (at === scrap
        ? { at, scan: 5, kind: "elektroschrott", hit: true, amount: 1 }
        : { at, scan: 5, kind: "nichts", hit: false })),
      targets: [
        { at: "L7", kind: "muell", needs: ["recyclinganlage"], gives: "recycling" },
        { at: "L7", kind: "elektroschrott", needs: ["recyclinganlage"], gives: "recycling" },
        { at: "L9", kind: "recycling", amount: 1, gives: "technik" },
      ],
      builds: [{ id: "recyclinganlage", at: ["L7"], sides: [4], max: 1, text: "Die Recyclinganlage steht" }],
    };
  },
  tasks: [
    { id: "12.1", groups: [1, 3], text: (n) => `Räumt am Stadtrand die Trümmer (L7) und ${n - 1} Müll weg (${MissionRecycling.rubbish.slice(0, n - 1).join(", ")}).`,
      hint: "Der Müll wird zur Ladung. Los werdet ihr ihn an der neuen Recyclinganlage (L7).",
      done: (s) => ["L7", ...MissionRecycling.rubbish.slice(0, s.robots.length - 1)].every((at) => MissionTools.isFree(s, at)) },
    { id: "12.2", groups: [1, 2, 3, 5, 6], text: "Auf einem von 3 Feldern (L8, L9, L10) liegt Elektroschrott. Fahrt sie ab (3× wiederholen: vor, scannen). Wenn ihr ihn findet, sammelt ihn ein.",
      hint: "Prüfen mit „Material scannen“ (2.5), einsammeln mit „Gegenstand bergen“ (3.4).",
      done: (s) => s.markers.some((m) => m.hit && m.amount === 0) },
    { id: "12.3", groups: [1, 4], text: "Baut die neue Recyclinganlage (L7).", hint: "Mit „Gebäude“ (4.4).", done: (s) => MissionTools.built(s, "recyclinganlage") > 0 },
    { id: "12.4", groups: [1, 3], text: "Tauscht an der Wüsten-Station (L9) Recyclingmaterial gegen 1 Technik.",
      hint: "Müll oder Elektroschrott wird an der Recyclinganlage zu Recyclingmaterial. Alles mit „Gegenstand bergen“ (3.4).",
      done: (s) => MissionTools.delivered(s, "L9", "recycling") > 0 },
  ],
  plan(s) {
    const { isFree, built, delivered, carry, act, clear } = MissionTools;
    if (!isFree(s, "L7")) return [clear("L7")];
    if (!built(s, "recyclinganlage")) return [act("L7", "4.4")];
    const jobs = s.obstacles.filter((o) => o.kind === "muell").map((o) => ({ steps: [[`>${o.at}`, "3.4"], ["L7", "3.4"]] }));
    if (!delivered(s, "L9", "recycling") && s.items.some((i) => i.kind === "recycling")) jobs.push(carry("L7", "L9", "3.4"));
    if (!s.markers.some((m) => m.hit && m.scanned)) {
      jobs.push(...s.markers.filter((m) => !m.open).map((m) => act(m.at, "2.5")));
    }
    jobs.push(...s.markers.filter((m) => m.hit && m.open && m.amount > 0).map((m) => carry(m.at, "L7", "3.4")));
    return jobs;
  },
  fact: "SDG 12 heißt „Nachhaltiger Konsum und nachhaltige Produktion“. In alten Handys stecken wertvolle Metalle wie Gold und Kupfer.",
};
