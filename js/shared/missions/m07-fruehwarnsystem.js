const MissionFruehwarnsystem = {
  id: "m07", nr: 7, chapter: 2, area: 0, title: "Frühwarnsystem aufbauen", sdg: { nr: 13, name: "Klimaschutz" },
  story: "Waldbrand und Überschwemmung bedrohen die Siedlungen. Ohne Messwerte kommt jede Warnung zu spät, und der Weg zur Bergstation führt über eine kaputte Brücke.",
  reward: "Die Brücke ist befahrbar und die Messstation steht.",
  amounts: { water: [1, 2, 2, 3, 3], material: [1, 1, 2, 2, 2] },
  sensor: { D2: "pflanze", F3: "wasser" },      // im Forst die Bäume prüfen, am Ufer das Wasser
  setup(a, random) {
    const places = Object.keys(this.sensor);
    const danger = MissionTools.pick(places, 1 + Math.floor(random() * 2), random);
    return {
      sources: [{ at: "C2", kind: "baumaterial" }, { at: "D1", kind: "wasser", shore: ["C1", "D2"] }],
      targets: [
        { at: "D2", kind: "baumaterial", amount: 1 },
        { at: "B2", kind: "wasser", amount: a.water },
        { at: "F4", kind: "baumaterial", amount: a.material },
      ],
      markers: places.map((at) => (danger.includes(at)
        ? { at, set: "gefahr", what: this.sensor[at], kind: "gefahr", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "gefahr", what: this.sensor[at], kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        // pile: Auf den Fluss kann man nichts legen, deshalb liegt das Material davor (D2)
        { id: "bruecke", at: ["E2"], sides: ["reparieren"], cost: { baumaterial: 1 }, pile: "D2", max: 1, team: true, text: "Die Brücke ist repariert" },
        { id: "messstation", at: ["E1"], sides: ["gebaeude"], max: 1, text: "Die Messstation steht" },
        { id: "warnung", at: places, sides: ["funk"], marker: "gefahr", text: "Die Warnung ist gesendet" },
      ],
      limits: [
        { type: "take", what: "baumaterial", max: 2 },
        { type: "take", what: "wasser", max: 2 },
      ],
    };
  },
  decisions: [{
    id: "triage", task: "7.4", kind: "choice", needsReason: true, first: true,
    title: "Wo helft ihr zuerst?",
    text: "Die Stadt-KI schlägt vor: zuerst das Feuer beim Arbeiter-Dorf (B2), dort wohnen mehr Menschen. Ihre Zahlen zur Flüchtlings-Siedlung (F4) sind aber eine Woche alt. Folgt ihr dem Vorschlag? Beides müsst ihr lösen, die Reihenfolge entscheidet ihr.",
    options: [
      { value: "B2", label: "Zuerst das Feuer beim Arbeiter-Dorf (B2): Wasser bringen" },
      { value: "F4", label: "Zuerst das Hochwasser bei der Flüchtlings-Siedlung (F4): Baumaterial bringen" },
    ],
    check: (s, value) => (["B2", "F4"].includes(value) ? null : "Wählt einen der beiden Orte."),
    /* Am zweiten Ort kann man erst abladen, wenn am ersten Hilfe angekommen ist */
    apply(s, value) {
      const second = s.targets.find((t) => (value === "B2" ? t.at === "F4" : t.at === "B2"));
      second.needs = [value === "B2" ? "B2:wasser" : "F4:baumaterial"];
      second.needsText = `Ihr wolltet zuerst bei ${value} helfen. Dort ist noch nichts angekommen.`;
    },
    solution: () => "B2",
    answer: "Die KI schlägt vor, ihr entscheidet und tragt die Verantwortung.",
  }],
  tasks: [
    { id: "7.1", groups: [1, 2, 3, 4], text: "Repariert die kaputte Brücke (E2). Legt dafür 1 Baumaterial vom Bauhof (C2) in den Forst (D2).", hint: "Auf der kaputten Brücke kann niemand stehen. Ein anderer Roboter repariert sie von D2 aus mit Blick nach Osten.", done: (s) => MissionTools.built(s, "bruecke") > 0 },
    { id: "7.2", groups: [1, 4], text: "Fahrt über die Brücke und baut die Messstation (E1).", hint: "Mit „Gebäude“, der Roboter steht auf E1.", done: (s) => MissionTools.built(s, "messstation") > 0 },
    { id: "7.3", groups: [1, 2, 3, 4, 5], text: "Prüft Forst (D2) und Fluss (F3): Wenn der Scanner Gefahr meldet, sendet ein Funksignal, sonst fahrt weiter.",
      hint: "Am Ufer mit Blick auf den Fluss: Wenn, Prüfen, Wasser, Gefunden?, Dann, Funksignal, Ende. Im Forst nehmt ihr „Pflanze“ und fahrt vor dem Funksignal erst auf D2.", done: (s) => MissionTools.isHandled(s, "gefahr") },
    { id: "7.4", groups: [1, 2, 3], text: (a) => `Entscheidet und begründet, wo ihr zuerst helft. Bringt dann ${a.water} Wasser zum Feuer beim Arbeiter-Dorf (B2) und ${a.material} Baumaterial zum Hochwasser bei der Flüchtlings-Siedlung (F4).`,
      hint: "Wasser gibt es an der Quelle (von C1 oder D2 aus), Baumaterial am Bauhof (C2). Es reicht, am Ziel abzuladen.",
      done: (s) => Boolean(s.decisions.triage) && MissionTools.delivered(s, "B2", "wasser") >= s.amounts.water && MissionTools.delivered(s, "F4", "baumaterial") >= s.amounts.material },
  ],
  plan(s) {
    const { built, delivered, repeat, carry, checkAndDo, build } = MissionTools;
    const jobs = [];
    if (!delivered(s, "D2", "baumaterial")) jobs.push(carry("C2", "D2", "material"));
    if (!built(s, "bruecke")) jobs.push(build("E2", "reparieren"));
    if (!built(s, "messstation")) jobs.push(build("E1", "gebaeude"));
    for (const m of s.markers) {
      if (!m.scanned) jobs.push(checkAndDo(s, m.at, m.what, "funk"));
      else if (m.hit && m.amount > 0) jobs.push(build(m.at, "funk"));
    }
    if (s.decisions.triage) {
      jobs.push(...repeat(s.amounts.water - delivered(s, "B2", "wasser"), carry("D2", "B2", "wasser")));
      jobs.push(...repeat(s.amounts.material - delivered(s, "F4", "baumaterial"), carry("C2", "F4", "material")));
    }
    return jobs;
  },
  fact: "SDG 13 heißt „Maßnahmen zum Klimaschutz“. Frühwarnsysteme retten Leben, weil Menschen rechtzeitig in Sicherheit kommen.",
};
