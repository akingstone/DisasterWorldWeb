/* Regelwerte an einer Stelle. Wer eine Regel ausprobieren will, ändert nur diese Datei
   (oder stellt sie im Spiel unter „Einstellungen“ um). */
const Rules = {

  defaults: {
    maxDice: 0,          // höchstens so viele Würfel im Programm, 0 = keine Grenze
    startEnergy: 0,      // Energie zu Beginn der Mission, 0 = nach Zahl der Roboter (siehe unten)
    scanCost: 1,         // Energie für einmal Scannen
    loopCost: 1,         // Energie für jede weitere Wiederholung einer Schleife
    clockOn: true,       // Katastrophen-Uhr läuft
    openMarkers: true,   // Kapitel 2: Marker liegen offen, eine Sequenz reicht
    abilities: false,    // Fähigkeiten der Held:innen
  },

  minRobots: 2,
  maxRobots: 6,

  energyByRobots: { 2: 10, 3: 9, 4: 8, 5: 7, 6: 6 },
  maxEnergy: 10,         // mehr Energiesteine hat keine Figur
  energyPerDay: 2,       // so viel kommt jeden neuen Tag dazu
  midnight: 12,          // bei dieser Stunde ist das Spiel verloren

  startEnergy(rules, robotCount) {
    return rules.startEnergy || this.energyByRobots[robotCount];
  },

  /* 1 Ressource pro Roboter. Nach Kapitel 3 werden die Roboter aufgewertet. */
  carryMax(chapter) {
    return chapter >= 4 ? 2 : 1;
  },

  /* Energiekosten eines Befehls. "hero" ist nur wichtig, wenn Fähigkeiten eingeschaltet sind. */
  energyCost(code, rules, hero) {
    if (rules.abilities && hero && hero.free === code) return 0;
    const group = Number(code[0]);
    if (code === "1.6") return 1;            // Zur Basis
    if (group === 2) return rules.scanCost;  // Scannen
    if (group === 3) return 1;               // Sammeln
    if (group === 4) return 2;               // Bauen
    return 0;                                // Bewegung, Bedingungen (Schleifen: siehe engine.js)
  },
};
