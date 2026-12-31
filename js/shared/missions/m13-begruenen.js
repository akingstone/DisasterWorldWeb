const MissionBegruenen = {
  id: "m13", nr: 13, chapter: 3, area: 2, title: "Container-Kolonie begrünen", sdg: { nr: 11, name: "Nachhaltige Stadt" },
  story: "Zwischen den Containern staut sich die Hitze. Bäume und Wasser sollen die Stadt kühlen.",
  reward: "Die neue Stadt wird grün. Hitzewellen schaden ihr nicht mehr. Die Roboter werden aufgewertet und tragen ab jetzt 2 Ressourcen.",
  amounts: { trees: [4, 4, 4, 5, 5], water: [2, 3, 4, 5, 6], pipes: [2, 2, 2, 2, 2], coolRooms: [0, 0, 0, 0, 1] },
  fields: ["I3", "J3", "J4", "I4", "H3"],     // erst das Quadrat, dann die Kolonie
  pipes: ["H3|H4", "I3|I4", "J3|J4", "H3|I3"],
  setup(a) {
    return {
      sources: [{ at: "H5", kind: "setzling" }, { at: "G5", kind: "wasser", shore: ["H5"] }],
      targets: [{ at: "I3", kind: "setzling", amount: a.trees }, { at: "I3", kind: "wasser", amount: a.water }],
      builds: [
        // pile: Die Setzlinge liegen am Marktplatz (I3) bereit, auch für die anderen Felder
        { id: "baum", at: this.fields.slice(0, a.trees), sides: ["baum"], cost: { setzling: 1 }, pile: "I3", oncePerField: true, team: true, text: "Ein Baum ist gepflanzt" },
        { id: "wasserleitung", at: this.pipes.slice(0, a.pipes), line: "wasser", sides: ["leitung"], oncePerField: true, text: "Ein Stück Wasserleitung liegt" },
        { id: "kuehlraum", at: ["H3"], sides: ["gebaeude"], max: a.coolRooms, text: "Der Kühlraum ist fertig" },
      ],
    };
  },
  tasks: [
    { id: "13.1", groups: [1, 2, 3, 6], text: (a) => `Das Schiff hat ${a.trees} Setzlinge aus dem Forst gebracht. Bringt sie einzeln vom Hafen (H5) zum Marktplatz (I3).`, hint: "Mit „Sammeln“, „Abladen“ und „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "I3", "setzling") >= s.amounts.trees },
    { id: "13.2", groups: [1, 4, 6], text: (a) => `Pflanzt 4 Setzlinge im Quadrat (I3, J3, J4, I4)${a.trees > 4 ? " und einen in der Kolonie (H3)" : ""}. Wiederholt: pflanzen, vor, drehen.`,
      hint: "Gepflanzt wird auf dem Feld, auf dem der Roboter steht. Die Setzlinge liegen auf dem Marktplatz bereit. Je Feld 1 Baum.",
      done: (s) => MissionTools.built(s, "baum") >= s.amounts.trees },
    { id: "13.3", groups: [1, 2, 3, 6], text: (a) => `Gießt die Bäume: Bringt ${a.water}-mal Wasser vom Hafen (H5) zum Marktplatz (I3).`, hint: "„Sammeln“ und „Wasser“, dann „Abladen“ und „Wasser“.",
      done: (s) => MissionTools.delivered(s, "I3", "wasser") >= s.amounts.water },
    { id: "13.4", groups: [1, 4], text: (a) => `Verlegt ${a.pipes} Stücke Wasserleitung, jeweils im Abstand zwischen zwei Feldern: ${MissionBegruenen.pipes.slice(0, a.pipes).map((site) => site.replace("|", " und ")).join(", ")}${a.coolRooms ? ". Baut dazu einen Kühlraum für heiße Tage (H3)" : ""}.`,
      hint: "Für „Leitung bauen“ steht der Roboter auf einem der beiden Felder und schaut zum anderen, zum Beispiel auf H4 nach Norden.", done: (s) => MissionTools.built(s, "wasserleitung") >= s.amounts.pipes && MissionTools.built(s, "kuehlraum") >= s.amounts.coolRooms },
  ],
  plan(s) {
    const { delivered, built, builtAt, repeat, carry, build } = MissionTools;
    const jobs = [];
    jobs.push(...repeat(s.amounts.trees - delivered(s, "I3", "setzling"), carry("H5", "I3", "pflanze")));
    for (const at of this.fields.slice(0, s.amounts.trees)) if (!builtAt(s, "baum", at)) jobs.push(build(at, "baum"));
    jobs.push(...repeat(s.amounts.water - delivered(s, "I3", "wasser"), carry("H5", "I3", "wasser")));
    for (const at of this.pipes.slice(0, s.amounts.pipes)) if (!builtAt(s, "wasserleitung", at)) jobs.push(build(at, "leitung"));
    jobs.push(...repeat(s.amounts.coolRooms - built(s, "kuehlraum"), build("H3", "gebaeude")));
    return jobs;
  },
  fact: "SDG 11 heißt „Nachhaltige Städte und Gemeinden“. Bäume kühlen Städte, weil sie Schatten geben und Wasser verdunsten.",
};
