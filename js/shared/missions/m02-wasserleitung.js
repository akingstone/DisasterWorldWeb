const MissionWasserleitung = {
  id: "m02", nr: 2, chapter: 1, area: 0, title: "Wasserleitung reparieren", sdg: { nr: 6, name: "Sauberes Wasser" },
  story: "Die Rebellen haben im Norden einen Erdrutsch ausgelöst. Er hat die Wasserleitung von der Quelle verschüttet und beschädigt.",
  reward: "Alle Menschen draußen haben wieder Wasser.",
  amounts: { rubble: [1, 1, 2, 2, 3], leaks: [2, 2, 3, 4, 4], water: [1, 1, 1, 2, 2] },
  slide: ["D2", "C1", "B1"],
  setup(a) {
    const [atC2, atC1] = MissionTools.share(a.leaks, 2);
    return {
      sources: [{ at: "A2", kind: "rohr" }, { at: "D1", kind: "wasser", shore: ["C1", "D2"] }],
      targets: [{ at: "C2", kind: "rohr", amount: atC2 }, { at: "C1", kind: "rohr", amount: atC1 }, { at: "B2", kind: "wasser", amount: a.water }],
      obstacles: this.slide.slice(0, a.rubble).map((at) => ({ at, kind: "geroell" })),
      markers: [
        { at: "C2|D2", set: "leck", what: "wasser", kind: "leck", hit: true, amount: atC2 },
        { at: "C1|D1", set: "leck", what: "wasser", kind: "leck", hit: true, amount: atC1 },
      ],
      builds: [{ id: "leitung", at: ["C2|D2", "C1|D1"], line: "wasser", sides: ["reparieren", "leitung"], cost: { rohr: 1 }, marker: "leck", team: true, text: "Das Rohrstück sitzt, ein Leck ist dicht" }],
      limits: [
        { type: "take", what: "rohr", max: MissionTools.fair(a.leaks, 2) + (a.leaks === 2 ? 1 : 0) },
        { type: "clear", what: "geroell", max: 1 },
      ],
    };
  },
  tasks: [
    { id: "2.1", groups: [1, 2, 3], text: (a) => `Räumt das Geröll neben der Leitung weg: ${MissionWasserleitung.slide.slice(0, a.rubble).join(", ")}.`, hint: "Mit „Bergen“ und „Material“, der Roboter steht davor und schaut hin.",
      done: (s) => MissionWasserleitung.slide.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "2.2", groups: [1, 2, 3], text: (a) => `Findet die ${a.leaks} Lecks in der Wasserleitung. Sie liegt im Abstand zwischen C und D: Prüft das Wasser bei C2 und bei C1.`, hint: "Der Roboter prüft, was direkt vor ihm liegt. Auf C1 oder C2 muss er nach Osten schauen.",
      done: (s) => MissionTools.isScanned(s, "leck") },
    { id: "2.3", groups: [1, 2, 3], text: (a) => `Holt ${a.leaks} Rohrstücke aus der Fabrik (A2) und bringt sie neben die Lecks (C2 und C1).`, hint: "Rohrstücke gehören zu „Material“.",
      done: (s) => MissionTools.delivered(s, "C2", "rohr") + MissionTools.delivered(s, "C1", "rohr") >= s.amounts.leaks },
    { id: "2.4", groups: [1, 4], text: "Setzt an jedem Leck ein Rohrstück ein.", hint: "„Reparieren“ oder „Leitung bauen“. Der Roboter steht neben der Leitung und schaut hin, zum Beispiel auf C2 oder C1 nach Osten.",
      done: (s) => MissionTools.isHandled(s, "leck") },
    { id: "2.5", groups: [1, 2, 3], text: (a) => `Bringt den Arbeitern (B2) ${a.water} Wasser von der Quelle (D1).`, hint: "Wasser schöpft man vom Ufer aus: Der Roboter steht auf C1 oder D2.",
      done: (s) => MissionTools.delivered(s, "B2", "wasser") >= s.amounts.water },
  ],
  plan(s) {
    const { clear, face, carry, repeat, delivered, build } = MissionTools;
    const pipes = s.targets.filter((t) => t.kind === "rohr");
    return [
      ...s.obstacles.map((o) => clear(o.at)),
      ...s.markers.filter((m) => !m.open).map((m) => face(m.at, "pruefen wasser")),
      ...pipes.flatMap((t) => repeat(t.amount - delivered(s, t.at, "rohr"), carry("A2", t.at, "material"))),
      ...s.markers.filter((m) => m.amount > 0).map((m) => build(m.at, "reparieren")),
      ...repeat(s.amounts.water - delivered(s, "B2", "wasser"), carry("D2", "B2", "wasser")),
    ];
  },
  fact: "SDG 6 heißt „Sauberes Wasser und Sanitäreinrichtungen“. Auch undichte Leitungen sind ein Problem: Dort geht Trinkwasser verloren, bevor es jemand nutzt.",
};
