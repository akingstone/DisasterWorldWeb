/* Tutorial (chapter: 0): Jede Mission führt eine Würfelgruppe ein. Vor welchem Kapitel sie angeboten wird, steht in missions.js.
   dice = diese Gruppen liegen bereit, newDice = diese Gruppe ist neu. */
const TutorialBewegung = {
  id: "t1", nr: 0, label: "T1", chapter: 0, area: 0, dice: [1], newDice: 1, title: "Losfahren: der Bewegungs-Würfel", sdg: null,
  goals: ["B2", "F4", "B4", "B3", "D5", "C2"],
  story: "Die Professorin hat euch eure neuen Roboter gegeben. Probiert sie aus. Jeder Roboter bekommt ein eigenes Ziel und startet in der Basis (C4) mit Blick nach Osten. Eine hohe Mauer umgibt den Stadtkern: Hinaus kommt ihr nur durch die beiden Tore.",
  reward: "Die Roboter sind startklar.",
  setup: () => ({}),
  tasks: [{
    id: "T1.1", groups: [1],
    text: (a, n) => `Bewegt ${n} Roboter zu ${n} verschiedenen Zielen: Arbeiter-Lager (B2), Flüchtlings-Lager (F4), Schule (B4), Krankenhaus (B3), Kläranlage (D5) oder Bauhof (C2).`,
    hint: "Das Ost-Tor liegt zwischen D4 und E4, das West-Tor zwischen C4 und B4.",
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
