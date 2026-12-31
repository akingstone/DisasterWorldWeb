const MissionKiAnlernen = {
  id: "ki2", nr: 7.5, label: "KI 2", chapter: 2, area: 0, title: "KI anlernen", sdg: { nr: 14, name: "Leben im Wasser" },
  story: "Vor der Küste treibt Plastik zwischen Korallen. Die Stadt-KI soll beides unterscheiden können, aber dafür braucht sie Beispiele.",
  reward: "Die Stadt-KI erkennt Plastik und verwechselt es nicht mit Korallen.",
  amounts: { places: [3, 3, 4, 4, 5], examples: [2, 2, 2, 3, 3], tests: [1, 1, 2, 2, 3] },
  shores: ["B5", "D5", "F5", "E5", "A5"],
  tests: [{ at: "C6", name: "Küste vor C5" }, { at: "F3", name: "Fluss" }, { at: "D1", name: "Quelle" }],
  setup(a, random) {
    const shores = this.shores.slice(0, a.places);
    const dirty = MissionTools.pick(shores, 2, random);
    const examples = MissionTools.share(a.examples, 2);
    return {
      targets: [{ at: "D4", kind: "plastik", amount: a.examples }],
      markers: [
        ...shores.map((shore) => {
          const at = `${shore[0]}6`;
          return dirty.includes(shore)
            ? { at, shore: [shore], set: "beispiel", what: "material", kind: "plastik", hit: true, amount: examples[dirty.indexOf(shore)], mayBeOpen: true }
            : { at, set: "beispiel", what: "material", kind: "koralle", hit: false, mayBeOpen: true };
        }),
        ...this.tests.slice(0, a.tests).map(({ at }) => {
          const isPlastic = random() < 0.5;
          return { at, set: "test", what: "technik", kind: isPlastic ? "erkannt" : "koralle", hit: isPlastic, ...(isPlastic ? { amount: 1 } : {}),
            needs: ["training"], needsText: "Die Stadt-KI ist noch nicht trainiert." };
        }),
      ],
      builds: [
        { id: "training", at: ["D4"], sides: ["herstellen"], cost: { plastik: a.examples }, max: 1, team: true, text: "Die Stadt-KI hat aus den Beispielen gelernt" },
        { id: "meldung", at: this.tests.slice(0, a.tests).map(({ at }) => at), sides: ["funk"], marker: "test", text: "Der Plastikfund ist gemeldet" },
      ],
      limits: [{ type: "take", what: "plastik", max: 2 }],
    };
  },
  tasks: [
    { id: "KI2.1", groups: [1, 2, 3], text: (a) => `Prüft vom Ufer aus die ${a.places} Fundstellen im Meer (vor ${MissionKiAnlernen.shores.slice(0, a.places).join(", ")}). Auch Korallen sind Beispiele: Die werden dabei nur fotografiert.`, hint: "Mit Blick aufs Meer (Süden): „Prüfen“ und „Material“.",
      done: (s) => s.markers.filter((m) => m.set === "beispiel").every((m) => m.scanned) },
    { id: "KI2.2", groups: [1, 2, 3], text: (a) => `Bringt ${a.examples} Plastikteile als Beispiele ins Forschungszentrum (D4).`, hint: "Am Ufer „Sammeln“ und „Material“, in D4 „Abladen“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "D4", "plastik") >= s.amounts.examples },
    { id: "KI2.3", groups: [1, 4], text: "Trainiert die Stadt-KI (D4) mit den Beispielen.", hint: "Aus Beispielen entsteht ein KI-Modell, deshalb nehmt ihr „Herstellen“.", done: (s) => MissionTools.built(s, "training") > 0 },
    { id: "KI2.4", groups: [1, 2, 3, 4, 5], text: (a) => `Testet die Stadt-KI an ${a.tests > 1 ? "neuen Stellen" : "einer neuen Stelle"}: ${MissionKiAnlernen.tests.slice(0, a.tests).map(({ at, name }) => `${name} (${at})`).join(", ")}. Wenn sie Plastik erkennt, dann sendet ein Funksignal.`,
      hint: "Der Roboter steht am Ufer und schaut aufs Wasser, auch beim Funksignal: Wenn, Prüfen, Technik, Gefunden?, Dann, Funksignal, Ende.", done: (s) => MissionTools.isHandled(s, "test") },
  ],
  plan(s) {
    const { built, repeat, carry, face, checkAndDo, build } = MissionTools;
    const jobs = s.markers.filter((m) => m.set === "beispiel" && !m.scanned).map((m) => face(m.at, "pruefen material"));
    for (const m of s.markers.filter((marker) => marker.shore && marker.scanned)) jobs.push(...repeat(m.amount, carry(m.shore[0], "D4", "material")));
    if (!built(s, "training")) jobs.push(build("D4", "herstellen"));
    for (const m of s.markers.filter((marker) => marker.set === "test")) {
      if (!m.scanned) jobs.push(checkAndDo(s, m.at, "technik", "funk"));
      else if (m.hit && m.amount > 0) jobs.push(build(m.at, "funk"));
    }
    return jobs;
  },
  fact: "Eine KI lernt aus Beispielen. Sieht sie im Training nur Plastik und nie eine Koralle, hält sie danach alles für Plastik.",
};
