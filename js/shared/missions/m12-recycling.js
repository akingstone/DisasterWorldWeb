/* Hier lohnen sich Schleifen: Drei Felder liegen in einer Reihe, und zwischen Recyclinganlage und Wüsten-Station
   geht es immer wieder denselben Weg hin und her. Besondere Teamregeln braucht die Mission nicht: Für einen Roboter allein ist es zu viel. */
const MissionRecycling = {
  id: "m12", nr: 12, chapter: 3, area: 2, title: "Recycling-Markt aufbauen", sdg: { nr: 12, name: "Nachhaltiger Konsum" },
  story: "In der neuen Stadt türmen sich Müll und alte Geräte. Darin stecken wertvolle Rohstoffe. Eine Marktstraße soll sie wieder unter die Leute bringen.",
  reward: "Die Recyclinganlage macht aus Elektroschrott Technik, und auf dem Markt wird getauscht statt weggeworfen.",
  amounts: { rubbish: [0, 0, 1, 2, 3], scrap: [4, 4, 4, 5, 5] },
  street: ["J4", "J3", "J2"],              // die Marktstraße, drei Felder in einer Reihe
  rubbish: ["I3", "H3", "H5"],             // liegt neben dem Weg, damit niemand mit Müll in der Hand festsitzt
  setup(a) {
    return {
      sources: [{ at: "J5", kind: "elektroschrott" }],
      obstacles: [
        ...this.street.map((at) => ({ at, kind: "geroell" })),
        ...this.rubbish.slice(0, a.rubbish).map((at) => ({ at, kind: "muell" })),
      ],
      targets: [
        { at: "I5", kind: "muell" },
        { at: "I5", kind: "elektroschrott", amount: a.scrap, needs: ["recyclinganlage"], needsText: "Erst muss die Recyclinganlage stehen.", gives: "recycling" },
        { at: "J5", kind: "recycling", amount: a.scrap },
      ],
      builds: [
        { id: "recyclinganlage", at: ["I5"], sides: ["gebaeude"], max: 1, text: "Die Recyclinganlage steht" },
        { id: "stand", at: this.street, sides: ["gebaeude"], oncePerField: true, text: "Ein Marktstand steht" },
      ],
    };
  },
  tasks: [
    { id: "12.1", groups: [1, 2, 3, 6], text: (a) => `Räumt die Trümmer (I5) und die Marktstraße frei (J4, J3, J2: 3× wiederholen)${a.rubbish ? ` und bergt den Müll (${MissionRecycling.rubbish.slice(0, a.rubbish).join(", ")})` : ""}.`,
      hint: "Startet die Reihe auf J5 mit Blick nach Norden. In die Schleife kommen „Bergen“, „Material“ und „Vorwärts“. Müll wird zur Ladung. Ladet ihn auf I5 ab, sobald dort die Trümmer weg sind.",
      done: (s) => ["I5", ...MissionRecycling.street, ...MissionRecycling.rubbish.slice(0, s.amounts.rubbish)].every((at) => MissionTools.isFree(s, at)) },
    { id: "12.2", groups: [1, 4], text: "Baut die neue Recyclinganlage (I5).", hint: "Mit „Gebäude“, der Roboter steht auf I5.", done: (s) => MissionTools.built(s, "recyclinganlage") > 0 },
    { id: "12.3", groups: [1, 4, 6], text: "Baut in der Marktstraße 3 Marktstände: J4, J3, J2.", hint: "Der Roboter steht dafür auf dem Feld. Auch das geht mit einer Schleife: „Vorwärts“ und „Gebäude“, Start auf J5.",
      done: (s) => MissionTools.built(s, "stand") >= MissionRecycling.street.length },
    { id: "12.4", groups: [1, 2, 3, 6], text: (a) => `Bringt ${a.scrap} Elektroschrott einzeln von der Wüsten-Station (J5) zur Recyclinganlage (I5).`,
      hint: "Immer derselbe Weg: sammeln, vor, abladen, umdrehen, vor, umdrehen. Elektroschrott gehört zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "I5", "elektroschrott") >= s.amounts.scrap },
    { id: "12.5", groups: [1, 2, 3, 6], text: (a) => `Dafür liegt auf I5 Recyclingmaterial bereit. Bringt ${a.scrap} davon zurück zur Wüsten-Station (J5), dort beginnt die Marktstraße.`,
      hint: "Recyclingmaterial gehört zu „Material“. Das kann ein anderer Roboter machen, oder derselbe auf dem Rückweg.",
      done: (s) => MissionTools.delivered(s, "J5", "recycling") >= s.amounts.scrap },
  ],
  plan(s) {
    const { isFree, built, builtAt, delivered, repeat, carry, clear, clearAndCarry, build } = MissionTools;
    const jobs = [];
    const blocked = this.street.filter((at) => !isFree(s, at));
    const open = this.street.filter((at) => !builtAt(s, "stand", at));
    if (!isFree(s, "I5")) jobs.push(clear("I5"));
    else if (!built(s, "recyclinganlage")) jobs.push(build("I5", "gebaeude"));
    // erst die ganze Reihe für einen Roboter, sonst Feld für Feld
    if (blocked.length > 1) jobs.push({ steps: blocked.map((at) => [`>${at}`, "bergen material", "vor"]) });
    jobs.push(...blocked.map(clear));
    if (blocked.length === 0 && open.length > 1) jobs.push({ steps: open.map((at) => [`+${at}`, "gebaeude"]) });
    jobs.push(...open.map((at) => build(at, "gebaeude")));
    jobs.push(...s.obstacles.filter((o) => o.kind === "muell").map((o) => clearAndCarry(o.at, "I5")));
    if (!built(s, "recyclinganlage")) return jobs;
    jobs.push(...repeat(s.amounts.scrap - delivered(s, "I5", "elektroschrott"), carry("J5", "I5", "technik")));
    const ready = s.items.filter((i) => i.kind === "recycling").length;
    jobs.push(...repeat(Math.min(ready, s.amounts.scrap - delivered(s, "J5", "recycling")), carry("I5", "J5", "material")));
    return jobs;
  },
  fact: "SDG 12 heißt „Nachhaltiger Konsum und nachhaltige Produktion“. In alten Handys stecken wertvolle Metalle wie Gold und Kupfer.",
};
