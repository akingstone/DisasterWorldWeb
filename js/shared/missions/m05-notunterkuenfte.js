const MissionNotunterkuenfte = {
  id: "m05", nr: 5, chapter: 2, area: 1, title: "Notunterkünfte errichten", sdg: { nr: 1, name: "Keine Armut" },
  story: "Ein Sandsturm hat das Flüchtlings-Lager verwüstet. Die Menschen brauchen ein Dach über dem Kopf.",
  reward: "Das Lager wird zur Flüchtlings-Siedlung.",
  setup: (n) => ({
    sources: [{ at: "G6", kind: "baumaterial" }],
    targets: [{ at: "G8", kind: "baumaterial", amount: n }, { at: "C8", kind: "person", amount: 1 }],
    searches: [{ at: "G8", what: "mensch", kind: "person" }],
    builds: [{ id: "unterkunft", at: ["G8"], sides: ["gebaeude"], cost: { baumaterial: 1 }, max: n, team: true, text: "Eine Notunterkunft steht" }],
    limits: [{ type: "take", what: "baumaterial", max: MissionTools.fair(n, n - 1) }],
  }),
  tasks: [
    { id: "5.1", groups: [1, 2, 3], text: "Sucht im Lager (G8) nach einer verletzten Person (Menschen scannen).", hint: "Der 12-seitige Würfel legt fest, wo die Person ist.",
      done: (s) => s.searches[0].done === true },
    { id: "5.2", groups: [1, 2, 3], text: (n) => `Holt ${n} Baumaterial vom Bauhof (G6) und bringt es zum Lager (G8).`,
      done: (s) => MissionTools.delivered(s, "G8", "baumaterial") >= s.robots.length },
    { id: "5.3", groups: [1, 4], text: (n) => `Baut ${n} Notunterkünfte (G8).`, hint: "Jede Unterkunft braucht 1 Baumaterial und den Würfel „Gebäude“. Der Roboter steht neben dem Lager und schaut hin.",
      done: (s) => MissionTools.built(s, "unterkunft") >= s.robots.length },
    { id: "5.4", groups: [1, 2, 3], text: "Ein anderer Roboter bringt die gefundene Person ins Krankenhaus (C8).", hint: "Aufnehmen mit „Retten“ und „Mensch“, absetzen mit „Abladen“ und „Mensch“.",
      done: (s) => MissionTools.delivered(s, "C8", "person") > 0 },
  ],
  plan(s) {
    const { built, delivered, repeat, act, face, carry, rescue } = MissionTools;
    return [
      ...(s.searches[0].done ? [] : [act("G8", "scannen mensch")]),
      ...rescue(s, "person", "C8"),
      ...repeat(s.robots.length - delivered(s, "G8", "baumaterial"), carry("G6", "G8", "material")),
      ...repeat(delivered(s, "G8", "baumaterial") - built(s, "unterkunft"), face("G8", "gebaeude")),
    ];
  },
  fact: "SDG 1 heißt „Keine Armut“. Dazu gehört, dass Menschen nach Katastrophen Schutz und Hilfe bekommen.",
};
