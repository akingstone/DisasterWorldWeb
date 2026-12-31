const MissionRationslager = {
  id: "m15", nr: 15, chapter: 4, area: 3, title: "Rationslager gerecht füllen", sdg: { nr: 5, name: "Gleichheit" },
  story: "Die Stadt-KI hat den Verteilplan aus alten Daten berechnet, in denen nur Männer vorkommen. Frauen und Mädchen gehen leer aus. In der sicheren Stadt quillt das Lager dagegen über.",
  reward: "In beiden Städten hungert niemand mehr.",
  amounts: { outside: [2, 2, 2, 3, 3], third: [2, 2, 3, 3, 4] },       // so viele Menschen leben am Lager E4 und am Außenlager (J4)
  people: { 2: "1 Frau, 1 Mann", 3: "2 Frauen, 1 Mann", 4: "2 Frauen, 1 Mädchen, 1 Mann" },
  camps: ["E4", "H3", "I4", "J4"],
  stock: { I4: 2 },                 // so viel Nahrung liegt schon im Lager, I4 ist also voll
  setup(a) {
    const people = { E4: a.outside, H3: 2, I4: 2, J4: a.third };
    const needed = Object.fromEntries(this.camps.map((at) => [at, people[at] - (this.stock[at] || 0)]));
    return {
      sources: [{ at: "C3", kind: "nahrung" }, { at: "H5", kind: "nahrung" }],
      targets: this.camps.filter((at) => needed[at] > 0).map((at) => ({ at, kind: "nahrung", amount: needed[at] })),
      markers: [
        { at: "C3", set: "lagerkarte", what: "mensch", kind: "menschen", hit: true, text: `Lagerkarte: Hier leben 3 Personen, im Lager liegen ${3 + a.outside} Nahrung. ${a.outside} sind übrig` },
        ...this.camps.map((at) => ({ at, set: "lagerkarte", what: "mensch", kind: "menschen", hit: true, text: `Lagerkarte: Hier leben ${people[at]} Personen (${this.people[people[at]]}), ${this.stock[at] ? `im Lager liegen schon ${this.stock[at]} Nahrung` : "das Lager ist leer"}` })),
      ],
      extra: { needed },
    };
  },
  decisions: [{
    id: "plan", task: "15.2", kind: "amounts", fields: ["E4", "H3", "I4", "J4"], start: 1,
    title: "Verteilplan der Stadt-KI",
    text: "Berechnet aus alten Arbeitslisten: 1 Nahrung für jedes Lager. Jede Person braucht 1 Nahrung. Wie viel fehlt in jedem Lager wirklich?",
    lockedText: "Prüft zuerst alle 5 Rationslager (Aufgabe 15.1).",
    isOpen: (s) => MissionTools.isScanned(s, "menschen"),
    check(s, value) {
      if (!this.isOpen(s)) return this.lockedText;
      return this.fields.every((at) => value && value[at] === s.extra.needed[at]) ? null
        : "Der Plan passt noch nicht. Vergleicht ihn noch einmal mit den Lagerkarten.";
    },
    solution: (s) => ({ ...s.extra.needed }),
    answer: "In den alten Arbeitslisten standen nur Männer. Die Stadt-KI hat Frauen und Mädchen nicht mitgezählt. Auch was schon in den Lagern liegt, stand nicht in den Daten. Der Plan sah gleich aus, war aber ungerecht.",
  }],
  tasks: [
    { id: "15.1", groups: [1, 2, 3], text: "Prüft alle 5 Rationslager: C3 und E4 in der alten Heimat, H3, I4 und J4 in der neuen Stadt. „Prüfen“ und „Mensch“ dreht dort die Lagerkarte um. Zählt, wer dort lebt und was schon da ist.", hint: "Der Roboter steht vor dem Lager und schaut hin. Mit der Bahn (G4) kommt ihr über den Fluss.", done: (s) => MissionTools.isScanned(s, "menschen") },
    { id: "15.2", groups: [], text: "Vergleicht den Plan der Stadt-KI mit euren Lagerkarten und ergänzt die fehlende Nahrung (ohne Würfel).", done: (s) => Boolean(s.decisions.plan) },
    { id: "15.3", groups: [1, 2, 3, 6], text: (a) => `Das Lager in der sicheren Stadt (C3) ist übervoll. Bringt die ${a.outside} übrigen Nahrung ins leere Lager draußen (E4).`, hint: "Die Roboter tragen jetzt 2 Ressourcen. Nahrung gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "E4", "nahrung") >= s.amounts.outside },
    { id: "15.4", groups: [1, 2, 3, 6], text: "Bringt vom Hafen (H5) so viel Nahrung in die Lager der neuen Stadt (H3, I4, J4), wie dort nach eurem Plan fehlt.", done: (s) => ["H3", "I4", "J4"].every((at) => MissionTools.delivered(s, at, "nahrung") >= s.extra.needed[at]) },
  ],
  plan(s) {
    const { delivered, repeat, carry, carryTwo, face } = MissionTools;
    return [
      ...s.markers.filter((m) => !m.scanned).map((m) => face(m.at, "pruefen mensch")),
      ...this.camps.flatMap((at) => {
        const from = at === "E4" ? "C3" : "H5";
        const missing = s.extra.needed[at] - delivered(s, at, "nahrung");
        return [...repeat(Math.floor(missing / 2), carryTwo(from, at, "pflanze")), ...repeat(Math.min(1, missing), carry(from, at, "pflanze"))];
      }),
    ];
  },
  fact: "SDG 5 heißt „Geschlechtergleichheit“. Ein KI-System lernt aus Daten. Fehlen darin Menschen, werden sie auch im Ergebnis übersehen.",
};
