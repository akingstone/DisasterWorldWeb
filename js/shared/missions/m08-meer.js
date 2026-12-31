/* Die Fundstellen liegen im Meer (Zeile 6). Vom Ufer (Zeile 5) aus prüft man sie mit Blick nach Süden. */
const MissionMeer = {
  id: "m08", nr: 8, chapter: 2, area: 0, title: "Meer säubern", sdg: { nr: 14, name: "Leben im Wasser" },
  story: "Das Meer ist voller Plastikmüll. Doch nicht alles, was dort schwimmt, ist Müll.",
  reward: "Das Meer ist sauber, die Kläranlage arbeitet wieder.",
  amounts: { places: [3, 3, 4, 4, 5], plastic: [2, 3, 3, 4, 4], filters: [1, 1, 1, 2, 2], tests: [1, 1, 2, 2, 3] },
  shores: ["B5", "D5", "F5", "E5", "A5"],
  testShores: ["D5", "B5", "F5"],
  sea: (shore) => `${shore[0]}6`,
  setup(a, random) {
    const shores = this.shores.slice(0, a.places);
    const dirty = MissionTools.pick(shores, a.places > 4 ? 3 : 2, random);       // hier liegt Plastik, sonst eine Koralle
    const plastic = MissionTools.share(a.plastic, dirty.length);
    return {
      sources: [{ at: "A2", kind: "technik" }],
      targets: [
        { at: "C5", kind: "plastik", amount: a.plastic },
        { at: "D5", kind: "technik", amount: a.filters },
      ],
      markers: [
        ...shores.map((shore) => (dirty.includes(shore)
          ? { at: this.sea(shore), shore: [shore], set: "fundstelle", what: "material", kind: "plastik", hit: true, amount: plastic[dirty.indexOf(shore)], mayBeOpen: true }
          : { at: this.sea(shore), shore: [shore], set: "fundstelle", what: "material", kind: "koralle", hit: false, mayBeOpen: true })),
        ...this.testShores.slice(0, a.tests).map((shore) => (
          { at: this.sea(shore), set: "messwert", what: "wasser", kind: "messwert", hit: true, text: "die Wasserwerte sind gemessen" })),
      ],
      builds: [{ id: "filter", at: ["D5"], sides: ["herstellen", "gebaeude"], cost: { technik: 1 }, max: a.filters, team: true, text: "Ein Filter ist eingebaut" }],
      limits: [{ type: "take", what: "plastik", max: 2 }],
    };
  },
  tasks: [
    { id: "8.1", groups: [1, 2, 3, 5], text: (a) => `Prüft vom Ufer aus die ${a.places} Fundstellen im Meer (vor ${MissionMeer.shores.slice(0, a.places).join(", ")}): Wenn dort Plastik liegt, sammelt es ein (insgesamt ${a.plastic}), sonst (Koralle) lasst es liegen.`,
      hint: "Mit Blick aufs Meer (Süden): Wenn, Prüfen, Material, Gefunden?, Dann, Sammeln, Material, Ende.", done: (s) => MissionTools.isHandled(s, "fundstelle") },
    { id: "8.2", groups: [1, 2, 3], text: (a) => `Bringt das Plastik (${a.plastic}) zur Recyclinganlage (C5).`,
      done: (s) => MissionTools.delivered(s, "C5", "plastik") >= s.amounts.plastic },
    { id: "8.3", groups: [1, 2, 3, 4], text: (a) => `Holt ${a.filters} Technik aus der Fabrik (A2) und baut ${a.filters > 1 ? `${a.filters} Filter` : "einen Filter"} in die Kläranlage (D5).`, hint: "„Herstellen“ oder „Gebäude“, der Roboter steht auf D5.",
      done: (s) => MissionTools.built(s, "filter") >= s.amounts.filters },
    { id: "8.4", groups: [1, 2, 3], text: (a) => `Messt am Ufer (${MissionMeer.testShores.slice(0, a.tests).join(", ")}), ob das Wasser sauber ist (Wasser prüfen).`, hint: "Auch hier mit Blick nach Süden.", done: (s) => MissionTools.isScanned(s, "messwert") },
  ],
  plan(s) {
    const { built, delivered, repeat, carry, face, build } = MissionTools;
    const jobs = [];
    for (const m of s.markers.filter((marker) => marker.set === "fundstelle")) {
      if (!m.open) jobs.push(face(m.at, "pruefen material"));
      else if (m.hit) jobs.push(...repeat(m.amount, carry(m.shore[0], "C5", "material")));
    }
    jobs.push(...repeat(s.amounts.filters - delivered(s, "D5", "technik"), carry("A2", "D5", "technik")));
    jobs.push(...repeat(s.amounts.filters - built(s, "filter"), build("D5", "herstellen")));
    jobs.push(...s.markers.filter((m) => m.set === "messwert" && !m.scanned).map((m) => face(m.at, "pruefen wasser")));
    return jobs;
  },
  fact: "SDG 14 heißt „Leben unter Wasser“. Korallen sind Tiere. Riffe aus Korallen sind Lebensraum für sehr viele andere Arten.",
};
