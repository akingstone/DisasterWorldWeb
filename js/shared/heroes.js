/* Die sechs Held:innen. Die Fähigkeiten gelten nur, wenn die Regel "abilities" eingeschaltet ist.
   free = dieser Würfel (oder dieses Paar) kostet keine Energie, Namen siehe commands.js,
   enters = dieses Gelände darf die Figur zusätzlich betreten (F Fluss, M Meer, B Berg),
   flies = überfliegt Gelände und Hindernisse, landet aber nur auf freien Feldern. */
const Heroes = [
  { name: "Kim",    color: "#d6457f", ability: "Fliegen: überfliegt Hindernisse, Wasser und Berge", flies: true },
  { name: "Louis",  color: "#c8372d", ability: "„Energie einspeisen“ ist kostenlos", free: "energie" },
  { name: "Maisel", color: "#e07b1a", ability: "„Reparieren“ ist kostenlos", free: "reparieren" },
  { name: "Ruslan", color: "#a88600", ability: "„Bergen“ ist kostenlos", free: "bergen" },
  { name: "Sally",  color: "#3c9a46", ability: "„Baum pflanzen“ ist kostenlos, klettert über Berge", free: "baum", enters: "B" },
  { name: "Thabo",  color: "#2f6fb5", ability: "„Sammeln Wasser“ ist kostenlos, surft über Wasser", free: "sammeln wasser", enters: "FM" },
];
