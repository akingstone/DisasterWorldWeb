/* Mission „Brücke bauen“ (SDG 9), übernommen aus dem ersten Web-Prototyp.
   Im aktuellen Missionsplan ist die Brücke Aufgabe 7.1 in Kapitel 2. */
const MissionBrueckeBauen = {
  id: "bruecke-bauen",
  title: "Brücke bauen",
  chapter: 2,
  sdg: { nr: 9, name: "Industrie, Innovation und Infrastruktur" },
  stars: 2,
  story:
    "Ein Unwetter hat die Brücke im Norden beschädigt. Geröll versperrt den Weg zur Wald-Station. " +
    "Die Siedlung der Arbeiter ist vom Rest der Welt abgeschnitten.",
  successText: "Die Brücke steht wieder und der Weg zur Wald-Station ist frei.",
  allowedGroups: [1, 2, 3, 4],
  tasks: [
    { id: "material", text: "Sammle Baumaterial am Bauhof (G6)." },
    { id: "bruecke", text: "Repariere die marode Brücke (G3). Dafür brauchst du 1 Baumaterial." },
    { id: "geroell", text: "Räume das Geröll vor der Wald-Station weg (E3)." },
  ],
  bonus: { maxDice: 10, text: "Bonus-Stern: Programm mit höchstens 10 Würfeln." },
  reward: { points: 3, text: "+3 Gruppenpunkte" },
  solution: {
    program: ["1.4", "1.1", "3.3", "1.2", "1.4", "1.1", "4.1", "1.2", "1.1", "3.4"],
    steps: [
      "Von der Basis (Blick nach Osten) 3 Felder vor bis zum Bauhof: Zwei Felder + Vorwärts.",
      "Am Bauhof Metall sammeln. Das ist das Baumaterial für die Brücke.",
      "Links drehen, jetzt schaut der Roboter nach Norden. 3 Felder vor bis zur Brücke.",
      "Brücke reparieren. Dabei wird das Baumaterial verbraucht.",
      "Links drehen (Westen), 1 Feld vor. Jetzt liegt das Geröll direkt vor dem Roboter.",
      "Gegenstand bergen räumt das Geröll vor dem Roboter weg.",
    ],
    fact:
      "SDG 9 heißt „Industrie, Innovation und Infrastruktur“. Dazu gehören Straßen, Brücken, " +
      "Strom- und Internetleitungen, die auch Unwettern und Katastrophen standhalten.",
  },

  /* Welche Aufgaben sind im Spielzustand erfüllt? Schlüssel = id der Aufgabe. */
  check(state) {
    return {
      material: state.collectedAt.includes("G6"),
      bruecke: state.repaired.includes("G3"),
      geroell: !state.obstacles.some((o) => o.at === "E3"),
    };
  },
};
