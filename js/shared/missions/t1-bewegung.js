/* Tutorial (chapter: 0): Jede Mission führt eine Würfelgruppe ein. Vor welchem Kapitel sie angeboten wird, steht in missions.js.
   dice = diese Gruppen liegen bereit, newDice = diese Gruppe ist neu. */
const TutorialBewegung = {
  id: "t1", nr: 0, label: "T1", chapter: 0, area: 0, dice: [1], newDice: 1, title: "Losfahren: der Bewegungs-Würfel", sdg: null,
  goals: ["G5", "G8", "A8", "C8", "A10", "G6"],
  story: "Die Professorin hat euch eure neuen Roboter gegeben. Probiert sie aus. Jeder Roboter bekommt ein eigenes Ziel und startet in der Basis mit Blick nach Osten.",
  reward: "Die Roboter sind startklar.",
  setup: () => ({}),
  tasks: [{
    id: "T1.1", groups: [1],
    text: (n) => `Bewegt ${n} Roboter zu ${n} verschiedenen Zielen: Arbeiter-Lager (G5), Flüchtlings-Lager (G8), Schule (A8), Krankenhaus (C8), Kläranlage (A10) oder Bauhof (G6).`,
    done: (s) => new Set(s.robots.map((r) => r.at).filter((at) => TutorialBewegung.goals.includes(at))).size === s.robots.length,
  }],
  plan(s, robot) {
    if (this.goals.includes(robot.at)) return [];
    return this.goals
      .filter((goal) => !s.robots.some((r) => r.at === goal))
      .map((goal) => ({ steps: [[goal]], last: true }));
  },
  fact: "Eine Folge von Anweisungen, die ein Computer der Reihe nach ausführt, heißt Sequenz. Eure Würfelreihe ist also schon ein Programm.",
};
