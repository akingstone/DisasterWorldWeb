/* Die Fundstellen liegen im Meer (Zeile 11). Vom Ufer (Zeile 10) aus prüft man sie mit Blick nach Süden. */
const MissionMeer = {
  id: "m08", nr: 8, chapter: 2, area: 2, title: "Meer säubern", sdg: { nr: 14, name: "Leben im Wasser" },
  story: "Das Meer ist voller Plastikmüll. Doch nicht alles, was dort schwimmt, ist Müll.",
  reward: "Das Meer ist sauber, die Kläranlage arbeitet wieder.",
  setup(n, random) {
    const shores = ["B10", "E10", "H10"];
    const dirty = MissionTools.pick(shores, 2, random);       // an 2 Stellen Plastik, an 1 Stelle eine Koralle
    const amounts = MissionTools.share(n, 2);
    return {
      sources: [{ at: "F6", kind: "technik" }],
      targets: [
        { at: "C9", kind: "plastik", amount: n },
        { at: "A10", kind: "technik", amount: 1 },
        { at: "C9", kind: "muell" },
      ],
      markers: [
        ...shores.map((shore) => {
          const at = `${shore[0]}11`;
          return dirty.includes(shore)
            ? { at, shore, set: "fundstelle", what: "material", kind: "plastik", hit: true, amount: amounts[dirty.indexOf(shore)], mayBeOpen: true }
            : { at, shore, set: "fundstelle", what: "material", kind: "koralle", hit: false, mayBeOpen: true };
        }),
        { at: "B11", set: "messwert", what: "wasser", kind: "messwert", hit: true, text: "die Wasserwerte sind gemessen" },
      ],
      builds: [{ id: "filter", at: ["A10"], sides: ["reparieren", "gebaeude"], cost: { technik: 1 }, max: 1, team: true, text: "Der Filter ist eingebaut" }],
      limits: [{ type: "take", what: "plastik", max: MissionTools.fair(n, n - 1) }],
    };
  },
  tasks: [
    { id: "8.1", groups: [1, 2, 3, 5], text: (n) => `Prüft vom Ufer aus die 3 Fundstellen im Meer (B10, E10, H10): Wenn dort Plastik liegt, sammelt es ein (insgesamt ${n}), sonst (Koralle) lasst es liegen.`,
      hint: "Mit Blick aufs Meer (Süden): „Prüfen“ und „Material“, danach „Sammeln“ und „Material“.", done: (s) => MissionTools.isHandled(s, "fundstelle") },
    { id: "8.2", groups: [1, 2, 3], text: (n) => `Bringt das Plastik (${n}) zur Recyclinganlage (C9).`,
      done: (s) => MissionTools.delivered(s, "C9", "plastik") >= s.robots.length },
    { id: "8.3", groups: [1, 2, 3, 4], text: "Holt 1 Technik aus der Fabrik (F6) und baut einen Filter in die Kläranlage (A10).", hint: "„Reparieren“ oder „Gebäude“.",
      done: (s) => MissionTools.built(s, "filter") > 0 },
    { id: "8.4", groups: [1, 2, 3], text: "Messt am Ufer (B10), ob das Wasser sauber ist (Wasser prüfen).", hint: "Auch hier mit Blick nach Süden.", done: (s) => MissionTools.isScanned(s, "messwert") },
  ],
  plan(s) {
    const { built, delivered, isScanned, repeat, carry, face } = MissionTools;
    const jobs = [];
    for (const m of s.markers.filter((marker) => marker.set === "fundstelle")) {
      if (!m.open) jobs.push(face(m.at, "pruefen material"));
      else if (m.hit) jobs.push(...repeat(m.amount, carry(m.shore, "C9", "material")));
    }
    if (!delivered(s, "A10", "technik")) jobs.push(carry("F6", "A10", "technik"));
    else if (!built(s, "filter")) jobs.push(face("A10", "reparieren"));
    if (!isScanned(s, "messwert")) jobs.push(face("B11", "pruefen wasser"));
    return jobs;
  },
  fact: "SDG 14 heißt „Leben unter Wasser“. Korallen sind Tiere. Riffe aus Korallen sind Lebensraum für sehr viele andere Arten.",
};
