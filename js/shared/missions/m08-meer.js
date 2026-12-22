/* Die Fundstellen liegen im Meer (Zeile 11) und sind vom Ufer (Zeile 10) aus erreichbar. */
const MissionMeer = {
  id: "m08", nr: 8, chapter: 2, title: "Meer säubern", sdg: { nr: 14, name: "Leben im Wasser" },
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
            ? { at, shore, scan: 5, kind: "plastik", hit: true, amount: amounts[dirty.indexOf(shore)], mayBeOpen: true }
            : { at, shore, scan: 5, kind: "koralle", hit: false, mayBeOpen: true };
        }),
        { at: "B10", scan: 1, kind: "messwert", hit: true, text: "die Wasserwerte sind gemessen" },
      ],
      builds: [{ id: "filter", at: ["A10"], sides: [1, 4], cost: { technik: 1 }, max: 1, text: "Der Filter ist eingebaut" }],
    };
  },
  tasks: [
    { id: "8.1", groups: [1, 2, 3, 5], text: (n) => `Prüft vom Ufer aus die 3 Fundstellen im Meer (B10, E10, H10): Wenn dort Plastik liegt, sammelt es ein (insgesamt ${n}), sonst (Koralle) lasst es liegen.`,
      hint: "Prüfen mit „Material scannen“ (2.5), einsammeln mit „Gegenstand bergen“ (3.4).", done: (s) => MissionTools.isHandled(s, 5) },
    { id: "8.2", groups: [1, 3], text: (n) => `Bringt das Plastik (${n}) zur Recyclinganlage (C9).`,
      done: (s) => MissionTools.delivered(s, "C9", "plastik") >= s.robots.length },
    { id: "8.3", groups: [1, 3, 4], text: "Holt 1 Technik aus der Fabrik (F6) und baut einen Filter in die Kläranlage (A10).", hint: "„Reparieren“ (4.1) oder „Gebäude“ (4.4).",
      done: (s) => MissionTools.built(s, "filter") > 0 },
    { id: "8.4", groups: [1, 2], text: "Messt am Ufer (B10), ob das Wasser sauber ist (Wasser scannen).", done: (s) => MissionTools.isScanned(s, "messwert") },
  ],
  plan(s) {
    const { built, isScanned, repeat, act } = MissionTools;
    const jobs = [];
    for (const m of s.markers.filter((marker) => marker.scan === 5)) {
      if (!m.open) jobs.push(act(m.shore, "2.5"));
      else if (m.hit) jobs.push(...repeat(m.amount, { steps: [[m.shore, "3.4"], ["C9", "3.4"]] }));
    }
    if (!built(s, "filter")) jobs.push({ steps: [["F6", "3.3"], ["A10", "4.4"]] });
    if (!isScanned(s, "messwert")) jobs.push(act("B10", "2.1"));
    return jobs;
  },
  fact: "SDG 14 heißt „Leben unter Wasser“. Korallen sind Tiere. Riffe aus Korallen sind Lebensraum für sehr viele andere Arten.",
};
