const MissionFabrik = {
  id: "m01", nr: 1, chapter: 1, area: 1, title: "Fabrik reparieren", sdg: { nr: 8, name: "Gute Arbeit" },
  story: "Die Fabrik steht still, die Maschinen sind veraltet und die Arbeitsbedingungen schlecht.",
  reward: "Die Fabrik liefert Technik. Das Arbeiter-Lager wird zur Siedlung.",
  setup: (n) => ({
    sources: [{ at: "G6", kind: "baumaterial" }],
    targets: [{ at: "F6", kind: "baumaterial", amount: n - 1 }],
    builds: [{ id: "fabrik", at: ["F6"], sides: ["reparieren"], cost: { baumaterial: n - 1 }, max: 1, team: true, text: "Die Fabrik ist repariert" }],
    limits: [{ type: "take", what: "baumaterial", max: 1 }],
  }),
  tasks: [
    { id: "1.1", groups: [1, 2, 3], text: "Räumt die Trümmer auf dem Fabrikgelände (F6) weg.",
      hint: "Stellt euch vor das Feld F6 und nehmt „Bergen“ und „Material“.",
      done: (s) => MissionTools.isFree(s, "F6") },
    { id: "1.2", groups: [1, 2, 3], text: (n) => `Holt ${n - 1} Baumaterial vom Bauhof (G6) und bringt es zur Fabrik (F6).`,
      hint: "Am Bauhof „Sammeln“ und „Material“, an der Fabrik „Abladen“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "F6", "baumaterial") >= s.robots.length - 1 },
    { id: "1.3", groups: [1, 4], text: "Repariert die Fabrik (F6) mit dem Baumaterial.", hint: "Der Roboter repariert, was direkt vor ihm liegt. Stellt ihn neben F6 und dreht ihn zur Fabrik.",
      done: (s) => MissionTools.built(s, "fabrik") > 0 },
  ],
  plan(s) {
    const { isFree, delivered, repeat, carry, face, clear } = MissionTools;
    if (!isFree(s, "F6")) return [clear("F6")];
    const open = s.robots.length - 1 - delivered(s, "F6", "baumaterial");
    return open > 0 ? repeat(open, carry("G6", "F6", "material")) : [face("F6", "reparieren")];
  },
  fact: "SDG 8 heißt „Menschenwürdige Arbeit und Wirtschaftswachstum“. Dazu gehören sichere Arbeitsplätze und faire Löhne.",
};
