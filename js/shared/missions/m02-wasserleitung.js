const MissionWasserleitung = {
  id: "m02", nr: 2, chapter: 1, title: "Wasserleitung reparieren", sdg: { nr: 6, name: "Sauberes Wasser" },
  story: "Die Rebellen haben einen Erdrutsch ausgelöst. Er hat die Haupt-Wasserleitung verschüttet und beschädigt.",
  reward: "Brunnen und Gärten haben wieder Wasser.",
  setup(n) {
    const [inE4, inE5] = MissionTools.share(n, 2);     // bei 2 Robotern je 1 Leck, dann abwechselnd mehr
    return {
      sources: [{ at: "F6", kind: "rohr" }],
      targets: [{ at: "E4", kind: "rohr", amount: inE4 }, { at: "E5", kind: "rohr", amount: inE5 }],
      markers: [
        { at: "E4", scan: 1, kind: "leck", hit: true, amount: inE4 },
        { at: "E5", scan: 1, kind: "leck", hit: true, amount: inE5 },
      ],
      builds: [{ id: "leitung", at: ["E4", "E5"], sides: [1, 3], cost: { rohr: 1 }, marker: "leck", text: "Das Rohrstück sitzt, ein Leck ist dicht" }],
    };
  },
  tasks: [
    { id: "2.1", groups: [1, 3], text: "Räumt das Geröll von der Leitung (E4).", hint: "Von E5 oder D4 aus mit „Gegenstand bergen“ (3.4).",
      done: (s) => MissionTools.isFree(s, "E4") },
    { id: "2.2", groups: [1, 2], text: (n) => `Findet die ${n} Lecks in der Leitung (E4 und E5). Scannt dort nach Wasser.`,
      done: (s) => MissionTools.isScanned(s, "leck") },
    { id: "2.3", groups: [1, 3], text: (n) => `Holt ${n} Rohrstücke aus der Fabrik (F6) und bringt sie zu den Lecks.`, hint: "Rohrstücke gehören zu „Metall“ (3.3).",
      done: (s) => MissionTools.delivered(s, "E4", "rohr") + MissionTools.delivered(s, "E5", "rohr") >= s.robots.length },
    { id: "2.4", groups: [1, 4], text: "Setzt an jedem Leck ein Rohrstück ein.", hint: "„Reparieren“ (4.1) oder „Leitung bauen“ (4.3).",
      done: (s) => MissionTools.isHandled(s, 1) },
  ],
  plan(s) {
    const { isFree, clear, act } = MissionTools;
    if (!isFree(s, "E4")) return [clear("E4")];
    const unknown = s.markers.filter((m) => !m.open);
    if (unknown.length > 0) return unknown.map((m) => act(m.at, "2.1"));
    return s.markers.flatMap((m) => MissionTools.repeat(m.amount, { steps: [["F6", "3.3"], [m.at, "4.1"]] }));
  },
  fact: "SDG 6 heißt „Sauberes Wasser und Sanitäreinrichtungen“. Auch undichte Leitungen sind ein Problem: Dort geht Trinkwasser verloren, bevor es jemand nutzt.",
};
