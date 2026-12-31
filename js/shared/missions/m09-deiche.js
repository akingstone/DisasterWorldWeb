/* Hier lohnen sich Schleifen: Zwischen Recyclinganlage und Kläranlage geht es mit dem Baumaterial immer wieder denselben Weg hin und her,
   und die drei Küstenabschnitte liegen in einer Reihe. */
const MissionDeiche = {
  id: "m09", nr: 9, chapter: 3, area: 1, title: "Deiche bauen und Tiere schützen", sdg: { nr: 15, name: "Leben an Land" },
  story: "Das Hochwasser hat die Küste aufgeweicht und Schmutz in den Stausee gespült. Viele Tiere haben ihren Lebensraum verloren und irren umher.",
  reward: "Die Küste ist sicher und das Schutzgebiet wächst.",
  amounts: { dikes: [2, 2, 2, 2, 2], material: [4, 4, 6, 6, 8], animals: [1, 1, 1, 2, 2], trees: [2, 2, 2, 3, 3] },
  coast: ["D5", "E5", "F5"],               // drei Abschnitte in einer Reihe
  site: "D5",                              // hier liegt das Baumaterial für alle Deiche bereit
  forest: ["C1", "F2", "G1"],
  spots: ["E5", "B5", "B2"],               // hier wird nach Tieren gescannt
  setup(a, random) {
    const damaged = MissionTools.pick(this.coast, a.dikes, random);
    return {
      sources: [{ at: "C5", kind: "baumaterial" }],
      targets: [
        { at: "C5", kind: "muell" },
        { at: "E3", kind: "tier", amount: a.animals },
        { at: this.site, kind: "baumaterial", amount: a.material },
      ],
      obstacles: [{ at: "D5", kind: "muell" }],
      searches: this.spots.slice(0, a.animals).map((at) => ({ at, what: "tier", kind: "tier" })),
      markers: this.coast.map((at) => (damaged.includes(at)
        ? { at, set: "schaden", what: "material", kind: "schaden", hit: true, amount: 1 }
        : { at, set: "schaden", what: "material", kind: "nichts", hit: false })),
      builds: [
        { id: "deich", at: this.coast, sides: ["gebaeude"], cost: { baumaterial: a.material / a.dikes }, pile: this.site, marker: "schaden", team: true, text: "Der Deich steht" },
        { id: "baum", at: this.forest.slice(0, a.trees), sides: ["baum"], oncePerField: true, text: "Ein Baum ist gepflanzt" },
      ],
    };
  },
  tasks: [
    { id: "9.1", groups: [1, 2, 3], text: "Räumt den Müll an der Kläranlage (D5) weg.", hint: "Mit „Bergen“ und „Material“. Der Müll wird zur Ladung. Bringt ihn zur Recyclinganlage (C5), dann ist der Roboter wieder frei.",
      done: (s) => MissionTools.isFree(s, "D5") },
    { id: "9.2", groups: [1, 2, 3, 6], text: "Prüft die 3 Küstenabschnitte D5, E5 und F5 (3× wiederholen: prüfen, vor).",
      hint: "Mit „Prüfen“ und „Material“. Startet auf C5 mit Blick nach Osten.", done: (s) => s.markers.every((m) => m.scanned) },
    { id: "9.3", groups: [1, 2, 3, 4, 6], text: (a) => `${a.dikes} Abschnitte sind beschädigt, jeder Deich braucht ${a.material / a.dikes} Baumaterial. Bringt ${a.material} Baumaterial einzeln von der Recyclinganlage (C5) zur Baustelle an der Kläranlage (D5) und baut die Deiche.`,
      hint: "Immer derselbe Weg: sammeln, vor, abladen, umdrehen, vor, umdrehen. Zum Bauen steht ein anderer Roboter auf dem beschädigten Abschnitt und nimmt „Gebäude“.", done: (s) => MissionTools.isHandled(s, "schaden") },
    { id: "9.4", groups: [1, 2, 3], text: (a) => `Scannt nach Tieren, und zwar auf ${MissionDeiche.spots.slice(0, a.animals).join(", ")}. Andere Roboter bringen ${a.animals > 1 ? `die ${a.animals} Tiere` : "das Tier"} ins Schutzgebiet (E3).`,
      hint: "Der 12-seitige Würfel legt fest, wo das Tier ist. Danach „Retten“ und „Tier“. Mit einem Tier an Bord lassen die Stadttore den Roboter nicht durch, er muss außen um die Stadt herum.", done: (s) => MissionTools.delivered(s, "E3", "tier") >= s.amounts.animals },
    { id: "9.5", groups: [1, 4], text: (a) => `Pflanzt im Schutzgebiet ${a.trees} Bäume: ${MissionDeiche.forest.slice(0, a.trees).join(", ")}.`, hint: "Je Feld 1 Baum. Nach F2 und G1 kommt ihr nur über die Brücke (E2).",
      done: (s) => MissionTools.built(s, "baum") >= s.amounts.trees },
  ],
  plan(s) {
    const { isFree, builtAt, delivered, repeat, act, face, carry, clearAndCarry, rescue, build } = MissionTools;
    const jobs = isFree(s, "D5") ? [] : [clearAndCarry("D5", "C5")];
    const open = s.markers.filter((m) => !m.scanned).map((m) => m.at);
    if (open.length > 1) jobs.push({ steps: open.map((at) => [`>${at}`, "pruefen material"]) });      // erst die ganze Reihe, sonst Feld für Feld
    jobs.push(...open.map((at) => face(at, "pruefen material")));
    jobs.push(...repeat(s.amounts.material - delivered(s, this.site, "baumaterial"), carry("C5", this.site, "material")));
    jobs.push(...s.searches.filter((search) => !search.done).map((search) => act(search.at, "scannen tier")));
    for (const m of s.markers.filter((marker) => marker.scanned && marker.hit && marker.amount > 0)) jobs.push(build(m.at, "gebaeude"));
    jobs.push(...rescue(s, "tier", "E3"));
    for (const at of this.forest.slice(0, s.amounts.trees)) if (!builtAt(s, "baum", at)) jobs.push(build(at, "baum"));
    return jobs;
  },
  fact: "SDG 15 heißt „Leben an Land“. Bäume halten mit ihren Wurzeln den Boden fest und geben vielen Tieren ein Zuhause.",
};
