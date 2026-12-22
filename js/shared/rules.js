/* Regelwerte an einer Stelle. Wer eine Regel ausprobieren will, ändert nur diese Datei. */
const Rules = {

  defaults: {
    maxDice: 12,      // höchstens so viele Würfel im Programm
    startEnergy: 10,  // Energie zu Beginn jedes Versuchs
    scanCost: 1,      // Energie für einmal Scannen
    scanRadius: 2,    // so viele Felder weit reicht der Scanner
    carryMax: 1,      // so viele Ressourcen trägt ein Roboter (Entscheidung vom 22.12.2026)
  },

  /* Energiekosten eines Befehls */
  energyCost(code, rules) {
    const group = Number(code[0]);
    if (code === "1.6") return 1;            // Zur Basis
    if (group === 1) return 0;               // Bewegung
    if (group === 2) return rules.scanCost;  // Scannen
    if (group === 3) return 1;               // Sammeln
    if (group === 4) return 2;               // Bauen
    return 0;
  },
};
