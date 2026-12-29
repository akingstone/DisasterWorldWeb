const MissionWasserleitung = {
  id: "m02", nr: 2, chapter: 1, area: 1, title: "Wasserleitung reparieren", sdg: { nr: 6, name: "Sauberes Wasser" },
  story: "Die Rebellen haben einen Erdrutsch ausgelöst. Er hat die Haupt-Wasserleitung verschüttet und beschädigt.",
  reward: "Brunnen und Gärten haben wieder Wasser.",
  setup(n) {
    const [inE4, inE5] = MissionTools.share(n, 2);     // bei 2 Robotern je 1 Leck, dann abwechselnd mehr
    return {
      sources: [{ at: "F6", kind: "rohr" }],
      targets: [{ at: "E4", kind: "rohr", amount: inE4 }, { at: "E5", kind: "rohr", amount: inE5 }],
      markers: [
        { at: "E4|F4", set: "leck", what: "wasser", kind: "leck", hit: true, amount: inE4 },
        { at: "E5|F5", set: "leck", what: "wasser", kind: "leck", hit: true, amount: inE5 },
      ],
      builds: [{ id: "leitung", at: ["E4|F4", "E5|F5"], line: "wasser", sides: ["reparieren", "leitung"], cost: { rohr: 1 }, marker: "leck", team: true, text: "Das Rohrstück sitzt, ein Leck ist dicht" }],
      limits: [{ type: "take", what: "rohr", max: MissionTools.fair(n, n - 1) }],
    };
  },
  tasks: [
    { id: "2.1", groups: [1, 2, 3], text: "Räumt das Geröll neben der Leitung (E4) weg.", hint: "Von E5 oder D4 aus mit „Bergen“ und „Material“.",
      done: (s) => MissionTools.isFree(s, "E4") },
    { id: "2.2", groups: [1, 2, 3], text: (n) => `Findet die ${n} Lecks in der Wasserleitung. Sie liegt im Abstand zwischen E und F: Prüft das Wasser bei E4 und bei E5.`, hint: "Der Roboter prüft, was direkt vor ihm liegt. Auf E4 oder E5 muss er nach Osten schauen, auf F4 oder F5 nach Westen.",
      done: (s) => MissionTools.isScanned(s, "leck") },
    { id: "2.3", groups: [1, 2, 3], text: (n) => `Holt ${n} Rohrstücke aus der Fabrik (F6) und bringt sie neben die Lecks (E4 und E5).`, hint: "Rohrstücke gehören zu „Material“.",
      done: (s) => MissionTools.delivered(s, "E4", "rohr") + MissionTools.delivered(s, "E5", "rohr") >= s.robots.length },
    { id: "2.4", groups: [1, 4], text: "Setzt an jedem Leck ein Rohrstück ein.", hint: "„Reparieren“ oder „Leitung bauen“, mit Blick auf die Leitung.",
      done: (s) => MissionTools.isHandled(s, "leck") },
  ],
  plan(s) {
    const { isFree, clear, face, carry, repeat, delivered } = MissionTools;
    if (!isFree(s, "E4")) return [clear("E4")];
    const unknown = s.markers.filter((m) => !m.open);
    if (unknown.length > 0) return unknown.map((m) => face(m.at, "pruefen wasser"));
    return [
      ...s.targets.flatMap((t) => repeat(t.amount - delivered(s, t.at, "rohr"), carry("F6", t.at, "material"))),
      ...s.markers.filter((m) => m.amount > 0).map((m) => face(m.at, "reparieren")),
    ];
  },
  fact: "SDG 6 heißt „Sauberes Wasser und Sanitäreinrichtungen“. Auch undichte Leitungen sind ein Problem: Dort geht Trinkwasser verloren, bevor es jemand nutzt.",
};
