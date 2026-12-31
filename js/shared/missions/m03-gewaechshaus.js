const MissionGewaechshaus = {
  id: "m03", nr: 3, chapter: 1, area: 0, title: "Gewächshaus bauen", sdg: { nr: 2, name: "Kein Hunger" },
  story: "Die Ernte der Bauern ist vertrocknet. Auf dem Acker soll ein Gewächshaus mit sparsamer Tröpfchenbewässerung entstehen.",
  reward: "Im Flüchtlings-Lager gibt es wieder frisches Essen. Aus der Arbeiter-Siedlung wird ein Dorf.",
  amounts: { houses: [1, 1, 1, 2, 2], food: [1, 2, 3, 3, 3] },
  /* Wo ein Gewächshaus steht und wo seine Bewässerung liegt */
  sites: [{ at: "B1", pipe: "B1|C1", name: "auf dem Acker (B1)" }, { at: "A3", pipe: "A3|B3", name: "in den Gärten (A3)" }],
  setup(a) {
    const sites = this.sites.slice(0, a.houses);
    return {
      sources: [
        { at: "D3", kind: "saatgut" },
        { at: "C2", kind: "baumaterial" },
        { at: "D1", kind: "wasser", shore: ["C1", "D2"] },
        { at: "B1", kind: "nahrung", needs: ["B1:saatgut", "B1:wasser", "gewaechshaus@B1", "bewaesserung@B1|C1"] },
      ],
      targets: [
        ...sites.flatMap(({ at }) => ["saatgut", "baumaterial", "wasser"].map((kind) => ({ at, kind, amount: 1 }))),
        { at: "F4", kind: "nahrung", amount: a.food },
      ],
      builds: [
        { id: "gewaechshaus", at: sites.map(({ at }) => at), sides: ["gebaeude"], cost: { baumaterial: 1 }, oncePerField: true, team: true, text: "Das Gewächshaus steht" },
        { id: "bewaesserung", at: sites.map(({ pipe }) => pipe), line: "wasser", sides: ["leitung"], oncePerField: true, text: "Die Bewässerung läuft" },
      ],
      limits: [{ type: "take", what: "nahrung", max: MissionTools.fair(a.food, 2) }],
    };
  },
  names: (a, key) => MissionGewaechshaus.sites.slice(0, a.houses).map((site) => site[key]).join(" und "),
  everywhere: (s, kind) => MissionGewaechshaus.sites.slice(0, s.amounts.houses).every(({ at }) => MissionTools.delivered(s, at, kind) > 0),
  tasks: [
    { id: "3.1", groups: [1, 2, 3], text: (a) => `Holt Saatgut aus dem Pflanzen-Labor (D3) und Wasser von der Quelle (D1) und bringt je 1 zu ${MissionGewaechshaus.names(a, "at")}.`, hint: "Saatgut gehört zu „Pflanze“. Wasser schöpft man vom Ufer aus, auf C1 oder D2.",
      done: (s) => MissionGewaechshaus.everywhere(s, "saatgut") && MissionGewaechshaus.everywhere(s, "wasser") },
    { id: "3.2", groups: [1, 2, 3, 4], text: (a) => `Holt ${a.houses} Baumaterial vom Bauhof (C2) und baut ${a.houses > 1 ? "je " : ""}ein Gewächshaus ${MissionGewaechshaus.names(a, "name")}.`, hint: "Material auf dem Feld abladen. Zum Bauen fährt ein anderer Roboter auf das Feld und nimmt „Gebäude“.",
      done: (s) => MissionTools.built(s, "gewaechshaus") >= s.amounts.houses },
    { id: "3.3", groups: [1, 4], text: (a) => `Verlegt die Bewässerung im Abstand zwischen B1 und C1${a.houses > 1 ? " und zwischen A3 und B3" : ""}.`, hint: "Mit „Leitung bauen“. Der Roboter steht auf einem der beiden Felder und schaut zum anderen.",
      done: (s) => MissionTools.built(s, "bewaesserung") >= s.amounts.houses },
    { id: "3.4", groups: [1, 2, 3], text: (a) => `Erntet ${a.food} Nahrung (B1) und bringt sie ins Flüchtlings-Lager (F4).`, hint: "Ernten geht erst, wenn auf B1 Saatgut, Wasser, Gewächshaus und Bewässerung da sind.",
      done: (s) => MissionTools.delivered(s, "F4", "nahrung") >= s.amounts.food },
  ],
  plan(s) {
    const { delivered, builtAt, repeat, carry, build } = MissionTools;
    const from = { saatgut: ["D3", "pflanze"], baumaterial: ["C2", "material"], wasser: ["D2", "wasser"] };
    const jobs = [];
    for (const { at, pipe } of this.sites.slice(0, s.amounts.houses)) {
      for (const [kind, [source, what]] of Object.entries(from)) if (!delivered(s, at, kind)) jobs.push(carry(source, at, what));
      if (!builtAt(s, "gewaechshaus", at)) jobs.push(build(at, "gebaeude"));
      if (!builtAt(s, "bewaesserung", pipe)) jobs.push(build(pipe, "leitung"));
    }
    return [...jobs, ...repeat(s.amounts.food - delivered(s, "F4", "nahrung"), carry("B1", "F4", "pflanze"))];
  },
  fact: "SDG 2 heißt „Kein Hunger“. Tröpfchenbewässerung bringt das Wasser direkt an die Wurzeln, so verdunstet weniger.",
};
