/* Regelwerte an einer Stelle. Wer eine Regel ausprobieren will, ändert nur diese Datei
   (oder stellt sie im Spiel unter „Einstellungen“ um, bevor ein Kapitel beginnt). */
const Rules = {

  /* Hochzählen, wenn alte Programme nach einer Regeländerung nicht mehr passen (siehe Game.open) */
  version: 11,

  defaults: {
    maxDice: -1,         // höchstens so viele Würfel im Programm: -1 = je nach Kapitel (siehe missions.js), 0 = keine Grenze
    startEnergy: 0,      // Energie zu Beginn der Mission, 0 = nach Zahl der Roboter (siehe unten)
    scanCost: 1,         // Energie für einmal Prüfen oder Scannen
    hintCost: 2,         // Energie für den ersten Lösungsvorschlag der Mission (im Tutorial kostenlos)
    hintStep: 1,         // so viel teurer wird jeder weitere Vorschlag in derselben Mission,
    hintMax: 3,          // aber nie teurer als das. Sonst reicht die Energie großer Gruppen nicht für 2 Tage mit Vorschlägen
    clockOn: true,       // Katastrophen-Uhr läuft (im Tutorial nie)
    clockPerTask: true,  // Nacht: true = 1 Stunde je offener Aufgabe, false = immer nur 1 Stunde
    openMarkers: true,   // Kapitel 2: Marker liegen offen, eine Sequenz reicht
    abilities: true,     // Fähigkeiten der Held:innen
  },

  diceByChapter: -1,

  minRobots: 3,          // so viele Roboter sind mindestens im Spiel. Mit 2 geht es auch, dann hier 2 eintragen
  maxRobots: 6,

  energyByRobots: { 2: 10, 3: 9, 4: 8, 5: 7, 6: 6 },
  maxEnergy: 10,         // mehr Energiesteine hat keine Figur
  energyPerDay: 2,       // so viel kommt jeden neuen Tag dazu
  dicePerEnergy: 10,     // Schleifen: je 10 gesparte Würfel bekommt der Roboter am nächsten Tag 1 Energie mehr,
  maxBonus: 2,           // aber höchstens so viel. Nach der letzten Nacht zählt es für die nächste Mission
  midnight: 12,          // bei dieser Stunde ist das Kapitel verloren

  startEnergy(rules, robotCount) {
    return rules.startEnergy || this.energyByRobots[robotCount];
  },

  loopBonus(savedDice) {
    return Math.min(this.maxBonus, Math.floor(savedDice / this.dicePerEnergy));
  },

  /* 1 Ressource pro Roboter. Nach Kapitel 3 werden die Roboter aufgewertet. */
  carryMax(chapter) {
    return chapter >= 4 ? 2 : 1;
  },

  /* Diese Würfelseiten weichen von den Kosten ihrer Gruppe ab */
  specialCosts: { basis: 1, abladen: 0 },
  groupCosts: { move: 0, action: 1, object: 0, build: 2, condition: 0, loop: 0 },

  /* Energiekosten eines Befehls. Bei einer Aktion steht in "object" der Was-Würfel dahinter.
     "hero" ist nur wichtig, wenn Fähigkeiten eingeschaltet sind. */
  energyCost(code, rules, hero, object) {
    const key = Commands.key(code);
    if (rules.abilities && hero && this.isFree(hero, key, object)) return 0;
    if (key === "pruefen" || key === "scannen") return rules.scanCost;
    return this.specialCosts[key] ?? this.groupCosts[Commands.type(code)];
  },

  /* hero.free nennt Würfel ("reparieren") oder Paare ("sammeln wasser") */
  isFree(hero, key, object) {
    return hero.free.includes(key) || (Boolean(object) && hero.free.includes(`${key} ${Commands.key(object)}`));
  },

  /* Preis für den nächsten Lösungsvorschlag. Es zählen die Vorschläge der ganzen Gruppe in dieser Mission. */
  hintPrice({ rules, stats }) {
    return rules.hintCost ? Math.min(rules.hintMax, rules.hintCost + stats.hints * rules.hintStep) : 0;
  },
};
