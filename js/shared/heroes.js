/* Die sechs Held:innen. Die Fähigkeiten gelten nur, wenn die Regel "abilities" eingeschaltet ist.
   free = diese Würfelseite kostet keine Energie,
   enters = dieses Gelände darf die Figur zusätzlich betreten (F Fluss, M Meer, B Berg),
   flies = überfliegt Gelände und Hindernisse, landet aber nur auf freien Feldern. */
const Heroes = [
  { name: "Kim",    color: "#d6457f", ability: "Fliegen: überfliegt Hindernisse, Wasser und Berge", flies: true },
  { name: "Louis",  color: "#c8372d", ability: "„Energie einspeisen“ ist kostenlos", free: "4.5" },
  { name: "Maisel", color: "#e07b1a", ability: "„Reparieren“ ist kostenlos", free: "4.1" },
  { name: "Ruslan", color: "#a88600", ability: "„Gegenstand bergen“ ist kostenlos", free: "3.4" },
  { name: "Sally",  color: "#3c9a46", ability: "„Baum pflanzen“ ist kostenlos, klettert über Berge", free: "4.2", enters: "B" },
  { name: "Thabo",  color: "#2f6fb5", ability: "„Wasser sammeln“ ist kostenlos, surft über Wasser", free: "3.1", enters: "FM" },
];
