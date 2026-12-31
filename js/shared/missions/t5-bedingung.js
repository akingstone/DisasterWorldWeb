const TutorialBedingung = {
  id: "t5", nr: 0, label: "T5", chapter: 0, area: 0, dice: [1, 2, 3, 4, 5], newDice: 5, title: "Lampen prüfen: der Bedingungs-Würfel", sdg: null,
  lamps: ["E4", "B4", "D4", "B2", "B5", "F4"],
  story: "Nach dem Gewitter sind manche Lampen kaputt, aber niemand weiß, welche. Euer Programm muss selbst entscheiden, ob es etwas zu reparieren gibt.",
  reward: "Alle Lampen leuchten. Eure Roboter können jetzt Entscheidungen treffen.",
  setup(a, random, n) {
    const lamps = this.lamps.slice(0, n);
    const broken = MissionTools.pick(lamps, Math.ceil(n / 2), random);
    return {
      markers: lamps.map((at) => (broken.includes(at)
        ? { at, set: "lampe", what: "technik", kind: "stoerung", hit: true, amount: 1 }
        : { at, set: "lampe", what: "technik", kind: "nichts", hit: false })),
      builds: [{ id: "lampe", at: lamps, sides: ["reparieren"], marker: "lampe", text: "Die Lampe leuchtet wieder" }],
      limits: [{ type: "check", what: "lampe", max: 1 }],
    };
  },
  tasks: [{
    id: "T5.1", groups: [1, 2, 3, 4, 5],
    text: (a, n) => `Jeder Roboter prüft 1 Lampe (${TutorialBedingung.lamps.slice(0, n).join(", ")}): Wenn er eine Störung findet, dann repariert er sie.`,
    hint: "Stellt den Roboter vor das Feld mit der Lampe, Blick zur Lampe. Legt dann: Wenn, Prüfen, Technik, Gefunden?, Dann, Vorwärts, Reparieren, Ende. Repariert wird auf dem Feld, deshalb fährt er erst vor.",
    done: (s) => MissionTools.isHandled(s, "lampe"),
  }],
  plan: (s) => s.markers
    .filter((m) => !m.open || (m.hit && m.amount > 0))
    .map((m) => (m.open ? MissionTools.build(m.at, "reparieren") : MissionTools.checkAndDo(s, m.at, "technik", "reparieren"))),
  fact: "„Wenn … dann … sonst“ heißt in der Informatik Verzweigung. In Scratch heißt der Block „falls … dann“. Mit „Nicht“ hinter „Gefunden?“ dreht ihr die Frage um.",
};
