/* Schleife und Bedingung zusammen, als Übung vor Kapitel 4. Neue Würfel gibt es hier nicht.
   nr 13.5 = Die Karte sieht aus wie nach Kapitel 3: Beide Städte sind verbunden, bei den Rebellen ist noch alles kaputt. */
const TutorialWege = {
  id: "t7", nr: 13.5, label: "T7", chapter: 0, area: 3, dice: [1, 2, 3, 4, 5, 6], title: "Wege beleuchten: Schleife und Bedingung zusammen", sdg: null,
  /* Je Roboter ein Weg aus 4 Feldern. In den 3 Abständen dazwischen steht je eine Lampe. */
  paths: [["J5", "J4", "J3", "J2"], ["H4", "G4", "F4", "E4"], ["E4", "E3", "E2", "E1"], ["F5", "E5", "D5", "C5"], ["A4", "A3", "A2", "A1"], ["B4", "B3", "B2", "B1"]],
  lamps: (path) => path.slice(1).map((field, i) => GameMap.between(path[i], field)),
  story: "Bald wollen sich alle treffen und über Frieden reden, auch die Rebellen aus dem Norden. In der Nacht sind auf den Wegen Lampen ausgefallen, und niemand weiß, welche.",
  reward: "Alle Wege sind hell. Eure Roboter können jetzt eine ganze Reihe abfahren und an jeder Stelle selbst entscheiden.",
  setup(a, random, n) {
    const paths = this.paths.slice(0, n).map(this.lamps);
    // Auf jedem Weg sind 1 oder 2 Lampen kaputt. Ab 5 Robotern ist es 1, weil jeder dann weniger Energie hat.
    const broken = paths.flatMap((lamps) => MissionTools.pick(lamps, n < 5 ? 1 + Math.floor(random() * 2) : 1, random));
    return {
      markers: paths.flat().map((at) => (broken.includes(at)
        ? { at, set: "lampe", what: "technik", kind: "stoerung", hit: true, amount: 1 }
        : { at, set: "lampe", what: "technik", kind: "nichts", hit: false })),
      builds: [{ id: "lampe", at: paths.flat(), sides: ["reparieren"], marker: "lampe", text: "Die Lampe leuchtet wieder" }],
    };
  },
  tasks: [{
    id: "T7.1", groups: [1, 2, 3, 4, 5, 6],
    text: (a, n) => `Jeder Roboter fährt einen Weg ab: ${TutorialWege.paths.slice(0, n).map((path) => path.join("-")).join(", ")}. Zwischen den Feldern stehen je 3 Lampen. Wenn eine Lampe kaputt ist, dann repariert sie.`,
    hint: "Stellt den Roboter auf das erste Feld, Blick zum zweiten. Dann: 3× wiederholen, Wenn, Prüfen, Technik, Gefunden?, Dann, Reparieren, Ende, Vorwärts, Ende Schleife. Vor dem Start könnt ihr wählen, ob ein Roboter in H4 oder in C4 beginnt.",
    done: (s) => MissionTools.isHandled(s, "lampe"),
  }],
  plan(s) {
    const { checkAndDo, build } = MissionTools;
    const jobs = [];
    for (const path of this.paths.slice(0, s.robots.length)) {
      const open = this.lamps(path).filter((at) => s.markers.some((m) => m.at === at && !m.open));
      if (open.length > 0) jobs.push(checkAndDo(s, open, "technik", "reparieren"));
    }
    return [...jobs, ...s.markers.filter((m) => m.open && m.hit && m.amount > 0).map((m) => build(m.at, "reparieren"))];
  },
  fact: "Eine Bedingung in einer Schleife ist überall: Ein Spamfilter geht alle Mails durch und fragt bei jeder: Wenn sie verdächtig ist, dann verschiebe sie.",
};
