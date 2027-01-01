/* Die sechs Held:innen. Die Fähigkeiten gelten nur, wenn die Regel "abilities" eingeschaltet ist.
   free = eine Aktion und ein Bau-Würfel, die keine Energie kosten (Namen siehe commands.js).
          "sammeln wasser" gilt nur für dieses Paar, "bergen" für alles.
   moves = Text zur besonderen Bewegung, moveIcon = das Zeichen dazu auf der Startseite,
   enters = dieses Gelände darf die Figur zusätzlich betreten (F Fluss, M Meer, B Berg),
   flies = überfliegt Gelände und Hindernisse, landet aber nur auf freien Feldern. */
const Heroes = [
  { name: "Kim",    color: "#d6457f", free: ["scannen", "funk"], moves: "fliegt über Hindernisse, Wasser und Berge", moveIcon: "🚁", flies: true },
  { name: "Louis",  color: "#c8372d", free: ["pruefen", "leitung"] },
  { name: "Maisel", color: "#e07b1a", free: ["sammeln technik", "reparieren"] },
  { name: "Ruslan", color: "#a88600", free: ["bergen", "gebaeude"] },
  { name: "Sally",  color: "#3c9a46", free: ["retten", "baum"], moves: "klettert über Berge", moveIcon: "⛰️", enters: "B" },
  { name: "Thabo",  color: "#2f6fb5", free: ["sammeln wasser", "herstellen"], moves: "surft über Wasser", moveIcon: "🏄", enters: "FM" },
];
