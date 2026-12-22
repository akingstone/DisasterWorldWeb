const MissionNotunterkuenfte = {
  id: "m05", nr: 5, chapter: 1, title: "Notunterkünfte errichten", sdg: { nr: 1, name: "Keine Armut" },
  story: "Ein Sandsturm hat das Flüchtlings-Lager verwüstet. Die Menschen brauchen ein Dach über dem Kopf.",
  reward: "Das Lager wird zur Flüchtlings-Siedlung.",
  setup: (n) => ({
    sources: [{ at: "G6", kind: "baumaterial" }],
    targets: [{ at: "G8", kind: "baumaterial", amount: n }, { at: "C8", kind: "person", amount: 1 }],
    searches: [{ at: "G8", scan: 4, kind: "person" }],
    builds: [{ id: "unterkunft", at: ["G8"], sides: [4], cost: { baumaterial: 1 }, max: n, text: "Eine Notunterkunft steht" }],
  }),
  tasks: [
    { id: "5.1", groups: [1, 2], text: "Sucht im Lager (G8) nach einer verletzten Person (Menschen scannen).", hint: "Der 12-seitige Würfel legt fest, wo die Person ist.",
      done: (s) => s.searches[0].done === true },
    { id: "5.2", groups: [1, 3], text: (n) => `Holt ${n} Baumaterial vom Bauhof (G6) und bringt es zum Lager (G8).`,
      done: (s) => MissionTools.delivered(s, "G8", "baumaterial") >= s.robots.length },
    { id: "5.3", groups: [1, 4], text: (n) => `Baut ${n} Notunterkünfte (G8).`, hint: "Jede Unterkunft braucht 1 Baumaterial und den Würfel „Gebäude“ (4.4).",
      done: (s) => MissionTools.built(s, "unterkunft") >= s.robots.length },
    { id: "5.4", groups: [1, 3], text: "Ein anderer Roboter bringt die gefundene Person ins Krankenhaus (C8).", hint: "Aufnehmen und absetzen mit „Person retten“ (3.5).",
      done: (s) => MissionTools.delivered(s, "C8", "person") > 0 },
  ],
  plan(s) {
    const { built, repeat, act, fetch } = MissionTools;
    return [
      ...(s.searches[0].done ? [] : [act("G8", "2.4")]),
      ...fetch(s, "person", "C8", "3.5"),
      ...repeat(s.robots.length - built(s, "unterkunft"), { steps: [["G6", "3.3"], ["G8", "4.4"]] }),
    ];
  },
  fact: "SDG 1 heißt „Keine Armut“. Dazu gehört, dass Menschen nach Katastrophen Schutz und Hilfe bekommen.",
};
