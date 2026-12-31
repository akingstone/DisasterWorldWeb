const MissionNotunterkuenfte = {
  id: "m04", nr: 4, chapter: 1, area: 0, title: "Notunterkünfte errichten", sdg: { nr: 1, name: "Keine Armut" },
  story: "Ein Sandsturm hat das Flüchtlings-Lager im Osten verwüstet. Die Menschen brauchen ein Dach über dem Kopf. Aus den Trümmern der Alten Stadt lässt sich Baumaterial gewinnen.",
  reward: "Das Lager wird zur Flüchtlings-Siedlung, und daneben entsteht ein Rationslager (E4).",
  amounts: { injured: [1, 1, 1, 2, 2], shelters: [2, 2, 3, 3, 3], walls: [0, 0, 0, 0, 1] },
  ruins: ["F5", "E5"],
  setup(a) {
    const material = a.shelters + a.walls;
    const inRuins = MissionTools.share(material, 2);
    return {
      targets: [{ at: "F4", kind: "baumaterial", amount: material }, { at: "B3", kind: "person", amount: a.injured }],
      searches: MissionTools.repeat(a.injured, 0).map(() => ({ at: "E4", what: "mensch", kind: "person" })),
      obstacles: this.ruins.map((at, i) => ({ at, kind: "truemmer", gives: "baumaterial", amount: inRuins[i] })),
      builds: [
        { id: "unterkunft", at: ["F4"], sides: ["gebaeude"], cost: { baumaterial: 1 }, max: a.shelters, team: true, text: "Eine Notunterkunft steht" },
        { id: "wall", at: ["F3|F4"], sides: ["gebaeude"], cost: { baumaterial: 1 }, max: a.walls, team: true, text: "Der Schutzwall am Fluss steht" },
      ],
      limits: [{ type: "take", what: "baumaterial", max: a.shelters === 2 ? 2 : MissionTools.fair(material, 3) }],
    };
  },
  tasks: [
    { id: "4.1", groups: [1, 2, 3], text: (a) => `Sucht von der Wiese (E4) aus nach ${a.injured} verletzten Person${a.injured > 1 ? "en" : ""} (Menschen scannen).`, hint: "Der 12-seitige Würfel legt fest, wo die Person ist.",
      done: (s) => s.searches.every((search) => search.done) },
    { id: "4.2", groups: [1, 2, 3], text: (a) => `Ein anderer Roboter bringt ${a.injured > 1 ? "die gefundenen Personen" : "die gefundene Person"} ins Krankenhaus (B3).`, hint: "Aufnehmen mit „Retten“ und „Mensch“, absetzen mit „Abladen“ und „Mensch“. Mit einem Menschen an Bord lassen die Stadttore den Roboter nicht durch: Fahrt im Süden um die Stadt herum. Dafür muss E5 frei von Trümmern sein.",
      done: (s) => MissionTools.delivered(s, "B3", "person") >= s.amounts.injured },
    { id: "4.3", groups: [1, 2, 3], text: (a) => `Gewinnt aus den Trümmern (F5 und E5) ${a.shelters + a.walls} Baumaterial und bringt es zum Lager (F4).`, hint: "Mit „Bergen“ und „Material“ vor dem Feld. Liegt dort danach noch Baumaterial, nehmt „Sammeln“ und „Material“.",
      done: (s) => MissionTools.delivered(s, "F4", "baumaterial") >= s.amounts.shelters + s.amounts.walls },
    { id: "4.4", groups: [1, 4], text: (a) => `Baut ${a.shelters} Notunterkünfte (F4)${a.walls ? " und einen Schutzwall am Fluss, im Abstand zwischen F3 und F4" : ""}.`, hint: "Jedes Bauwerk braucht 1 Baumaterial und den Würfel „Gebäude“. Der Roboter steht dafür auf F4.",
      done: (s) => MissionTools.built(s, "unterkunft") >= s.amounts.shelters && MissionTools.built(s, "wall") >= s.amounts.walls },
  ],
  plan(s) {
    const { built, delivered, repeat, act, carry, clearAndCarry, rescue, build } = MissionTools;
    const missing = s.amounts.shelters + s.amounts.walls - delivered(s, "F4", "baumaterial");
    return [
      ...s.searches.filter((search) => !search.done).map((search) => act(search.at, "scannen mensch")),
      ...rescue(s, "person", "B3"),
      ...s.obstacles.map((o) => clearAndCarry(o.at, "F4")),
      ...s.items.filter((i) => i.kind === "baumaterial").slice(0, missing).map((i) => carry(i.at, "F4", "material")),
      ...repeat(s.amounts.walls - built(s, "wall"), build("F3|F4", "gebaeude")),
      ...repeat(s.amounts.shelters - built(s, "unterkunft"), build("F4", "gebaeude")),
    ];
  },
  fact: "SDG 1 heißt „Keine Armut“. Dazu gehört, dass Menschen nach Katastrophen Schutz und Hilfe bekommen.",
};
