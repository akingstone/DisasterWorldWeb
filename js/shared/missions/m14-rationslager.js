const MissionRationslager = {
  id: "m14", nr: 14, chapter: 4, area: 3, title: "Rationslager gerecht füllen", sdg: { nr: 5, name: "Gleichheit" },
  story: "Das KI-System hat den Verteilplan aus alten Daten berechnet, in denen nur Männer vorkommen. Frauen und Mädchen gehen leer aus.",
  reward: "In der neuen Stadt hungert niemand mehr.",
  /* Wer lebt am dritten Lager (K9)? Je Zahl der Roboter eine Lagerkarte */
  thirdCamp: { 2: "2 Frauen, 1 Mann", 3: "2 Frauen, 1 Mädchen, 1 Mann", 4: "2 Frauen, 2 Mädchen, 1 Mann", 5: "3 Frauen, 2 Mädchen, 1 Mann", 6: "3 Frauen, 3 Mädchen, 1 Mann" },
  setup(n) {
    const needed = { K6: 2, L8: 2, K9: n + 1 };
    const people = { K6: "1 Frau, 1 Mann", L8: "1 Frau, 1 Mann", K9: this.thirdCamp[n] };
    const camps = Object.keys(needed);
    return {
      sources: [{ at: "J8", kind: "nahrung" }],
      targets: camps.map((at) => ({ at, kind: "nahrung", amount: needed[at] })),
      markers: camps.map((at) => ({ at, set: "lagerkarte", what: "mensch", kind: "menschen", hit: true, text: `Lagerkarte: Hier leben ${needed[at]} Personen (${people[at]})` })),
      limits: [{ type: "take", what: "nahrung", max: MissionTools.fair(n + 5, n) }],
      extra: { needed },
    };
  },
  decisions: [{
    id: "plan", task: "14.2", kind: "amounts", fields: ["K6", "L8", "K9"], start: 1,
    title: "Verteilplan des KI-Systems",
    text: "Berechnet aus alten Arbeitslisten der Kolonie: 1 Nahrung für jedes Lager. Jede Person braucht 1 Nahrung. Wie viel braucht jedes Lager wirklich?",
    lockedText: "Prüft zuerst alle 3 Rationslager (Aufgabe 14.1).",
    isOpen: (s) => MissionTools.isScanned(s, "menschen"),
    check(s, value) {
      if (!this.isOpen(s)) return this.lockedText;
      return this.fields.every((at) => value && value[at] === s.extra.needed[at]) ? null
        : "Der Plan passt noch nicht. Vergleicht ihn noch einmal mit den Lagerkarten.";
    },
    solution: (s) => ({ ...s.extra.needed }),
    answer: "In den alten Arbeitslisten standen nur Männer. Das KI-System hat Frauen und Mädchen nicht mitgezählt. Der Plan sah gleich aus, war aber ungerecht.",
  }],
  tasks: [
    { id: "14.1", groups: [1, 2, 3], text: "Prüft die 3 Rationslager der neuen Stadt (K6, L8, K9). „Prüfen“ und „Mensch“ dreht dort die Lagerkarte um. Zählt, wer dort lebt.", hint: "Der Roboter steht vor dem Lager und schaut hin.", done: (s) => MissionTools.isScanned(s, "menschen") },
    { id: "14.2", groups: [], text: "Vergleicht den Plan des KI-Systems mit euren Lagerkarten und ergänzt die fehlende Nahrung (ohne Würfel).", done: (s) => Boolean(s.decisions.plan) },
    { id: "14.3", groups: [1, 2, 3, 6], text: "Bringt vom Hafen (J8) je 2 Nahrung in die Lager der Kolonie (K6) und am Stadtrand (L8).", hint: "Die Roboter tragen jetzt 2 Ressourcen. Nahrung gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "K6", "nahrung") >= 2 && MissionTools.delivered(s, "L8", "nahrung") >= 2 },
    { id: "14.4", groups: [1, 2, 3, 6], text: "Bringt so viel Nahrung in das dritte Lager (K9), wie dort Personen leben.", done: (s) => MissionTools.delivered(s, "K9", "nahrung") >= s.extra.needed.K9 },
  ],
  plan(s) {
    const { delivered, carry, carryTwo, face } = MissionTools;
    return [
      ...s.markers.filter((m) => !m.scanned).map((m) => face(m.at, "pruefen mensch")),
      ...["K6", "L8", "K9"].flatMap((at) => {
        const missing = s.extra.needed[at] - delivered(s, at, "nahrung");
        return [...(missing > 1 ? [carryTwo("J8", at, "pflanze")] : []), ...(missing > 0 ? [carry("J8", at, "pflanze")] : [])];
      }),
    ];
  },
  fact: "SDG 5 heißt „Geschlechtergleichheit“. Ein KI-System lernt aus Daten. Fehlen darin Menschen, werden sie auch im Ergebnis übersehen.",
};
