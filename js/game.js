/* Der gemeinsame Stand des Spiels. Alle UI-Dateien lesen und ändern dieses Objekt. */
const Game = {

  mission: Missions.list[0],

  /* Programm: Liste von Befehlen wie ["1.4", "1.1", "3.3"] */
  program: SaveGame.load("program", []),
  selected: -1,                     // ausgewählter Würfel im Programm, -1 = keiner

  points: SaveGame.load("points", 0),

  settings: {
    rules: { ...Rules.defaults, ...SaveGame.load("rules", {}) },
    speed: SaveGame.load("speed", 800),   // Millisekunden pro Befehl
    speak: SaveGame.load("speak", false),
    grid: SaveGame.load("grid", true),
    hero: SaveGame.load("hero", 0),
  },

  hero() {
    return Heroes[this.settings.hero] || Heroes[0];
  },

  programCost() {
    return this.program.reduce((sum, code) => sum + Rules.energyCost(code, this.settings.rules), 0);
  },
};
