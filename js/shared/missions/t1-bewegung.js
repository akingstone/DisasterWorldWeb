/* Tutorial (chapter: 0): Jede Mission führt eine Würfelgruppe ein. Vor welchem Kapitel sie angeboten wird, steht in missions.js.
   dice = diese Gruppen liegen bereit, newDice = diese Gruppe ist neu. */
const TutorialBewegung = {
  id: "t1", nr: 0, label: "T1", chapter: 0, area: 0, dice: [1], newDice: 1, title: "Losfahren: der Bewegungs-Würfel", sdg: null,
  places: [                                // jeder Roboter bekommt ein Ziel
    { at: "B2", name: "Arbeiter-Lager" }, { at: "F4", name: "Flüchtlings-Lager" }, { at: "B4", name: "Schule" },
    { at: "D5", name: "Kläranlage" }, { at: "B3", name: "Krankenhaus" }, { at: "C2", name: "Bauhof" },
  ],
  goals: (n) => TutorialBewegung.places.slice(0, n).map(({ at }) => at),
  story: "Die Professorin hat euch eure neuen Roboter gegeben. Probiert sie aus. Jeder Roboter bekommt ein eigenes Ziel und startet in der Basis (C4) mit Blick nach Osten. Eine hohe Mauer umgibt den Stadtkern: Hinaus kommt ihr nur durch die beiden Tore.",
  reward: "Die Roboter sind startklar.",
  setup: () => ({}),
  tasks: [{
    id: "T1.1", groups: [1],
    text: (a, n) => `Bringt zu jedem dieser ${n} Ziele einen Roboter: ${TutorialBewegung.places.slice(0, n).map(({ at, name }) => `${name} (${at})`).join(", ")}.`,
    hint: "Das Ost-Tor liegt zwischen D4 und E4, das West-Tor zwischen C4 und B4.",
    done: (s) => TutorialBewegung.goals(s.robots.length).every((goal) => s.robots.some((r) => r.at === goal)),
  }],
  plan(s, robot) {
    const goals = this.goals(s.robots.length);
    if (goals.includes(robot.at)) return [];
    return goals
      .filter((goal) => !s.robots.some((r) => r.at === goal))
      .map((goal) => ({ steps: [[goal]], last: true }));
  },
  fact: "Eine Folge von Anweisungen, die ein Computer der Reihe nach ausführt, heißt Sequenz. Eure Würfelreihe ist also schon ein Programm.",
};
