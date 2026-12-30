const MissionFabrik = {
  id: "m01", nr: 1, chapter: 1, area: 0, title: "Fabrik reparieren", sdg: { nr: 8, name: "Gute Arbeit" },
  story: "Die Fabrik im Westen steht still, die Maschinen sind veraltet und die Arbeitsbedingungen schlecht. Die Arbeiter haben genug davon.",
  reward: "Die Fabrik liefert Technik, das Arbeiter-Lager wird zur Siedlung und der Bauhof öffnet.",
  amounts: { rubble: [1, 1, 2, 2, 3], material: [1, 2, 2, 3, 4], repairs: [1, 1, 2, 2, 3] },
  ruins: ["A2", "A1", "B1"],
  setup(a) {
    return {
      sources: [{ at: "C5", kind: "baumaterial" }],
      targets: [{ at: "A2", kind: "baumaterial", amount: a.material }],
      obstacles: this.ruins.slice(0, a.rubble).map((at) => ({ at, kind: "truemmer" })),
      builds: [
        { id: "fabrik", at: ["A2"], sides: ["reparieren"], cost: { baumaterial: a.material - a.repairs + 1 }, max: 1, team: true, text: "Das Dach der Fabrik ist repariert" },
        { id: "maschine", at: ["A2"], sides: ["reparieren"], cost: { baumaterial: 1 }, max: a.repairs - 1, team: true, needs: ["fabrik"], needsText: "Erst muss das Dach dicht sein.", text: "Eine Maschine läuft wieder" },
      ],
      limits: [
        { type: "take", what: "baumaterial", max: MissionTools.fair(a.material, a.repairs) },
        { type: "clear", what: "truemmer", max: 1 },
      ],
    };
  },
  repaired: (s) => MissionTools.built(s, "fabrik") + MissionTools.built(s, "maschine"),
  tasks: [
    { id: "1.1", groups: [1, 2, 3], text: (a) => `Räumt die Trümmer rund um die Fabrik weg: ${MissionFabrik.ruins.slice(0, a.rubble).join(", ")}.`,
      hint: "Stellt euch vor das Feld und nehmt „Bergen“ und „Material“.",
      done: (s) => MissionFabrik.ruins.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "1.2", groups: [1, 2, 3], text: (a) => `Holt ${a.material} Baumaterial aus der Recyclinganlage (C5) und bringt es zur Fabrik (A2).`,
      hint: "Die Stadt verlasst ihr durch ein Tor. An der Recyclinganlage „Sammeln“ und „Material“, an der Fabrik „Abladen“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "A2", "baumaterial") >= s.amounts.material },
    { id: "1.3", groups: [1, 4], text: (a) => `Repariert die Fabrik (A2) mit dem Baumaterial${a.repairs > 1 ? `: erst das Dach, dann ${a.repairs - 1} Maschine${a.repairs > 2 ? "n" : ""}` : ""}.`,
      hint: "Der Roboter repariert, was direkt vor ihm liegt. Stellt ihn neben A2 und dreht ihn zur Fabrik.",
      done: (s) => MissionFabrik.repaired(s) >= s.amounts.repairs },
  ],
  plan(s) {
    const { delivered, repeat, carry, face, clear } = MissionTools;
    const missing = s.amounts.material - delivered(s, "A2", "baumaterial");
    return [
      ...s.obstacles.map((o) => clear(o.at)),
      ...repeat(missing, carry("C5", "A2", "material")),
      ...repeat(s.amounts.repairs - this.repaired(s), face("A2", "reparieren")),
    ];
  },
  fact: "SDG 8 heißt „Menschenwürdige Arbeit und Wirtschaftswachstum“. Dazu gehören sichere Arbeitsplätze und faire Löhne.",
};
