/* Code-Würfel: vier Gruppen mit je sechs Seiten.
   Ein Befehl heißt Gruppe.Seite, zum Beispiel "1.1" = Bewegung, Vorwärts. */
const Commands = {

  groups: [
    {
      id: 1, key: "bewegung", name: "Bewegung", color: "#3f9b4a", shape: "▲",
      sides: [
        { label: "Vorwärts", icon: "↑" },
        { label: "Links drehen", icon: "↺" },
        { label: "Rechts drehen", icon: "↻" },
        { label: "Zwei Felder", icon: "⇈" },
        { label: "Umdrehen", icon: "⟲" },
        { label: "Zur Basis", icon: "⌂" },
      ],
    },
    {
      id: 2, key: "scannen", name: "Scannen", color: "#2f6fb5", shape: "◉",
      sides: [
        { label: "Wasser", icon: "💧" },
        { label: "Pflanzen", icon: "🌱" },
        { label: "Tiere", icon: "🐾" },
        { label: "Menschen", icon: "🧍" },
        { label: "Material", icon: "🧱" },
        { label: "Energie", icon: "⚡" },
      ],
    },
    {
      id: 3, key: "sammeln", name: "Sammeln", color: "#d9771e", shape: "■",
      sides: [
        { label: "Wasser", icon: "💧" },
        { label: "Pflanze", icon: "🌱" },
        { label: "Metall", icon: "🔩" },
        { label: "Gegenstand bergen", icon: "📦" },
        { label: "Person retten", icon: "🧍" },
        { label: "Tier retten", icon: "🐾" },
      ],
    },
    {
      id: 4, key: "bauen", name: "Bauen", color: "#7b4fb0", shape: "◆",
      sides: [
        { label: "Reparieren", icon: "🔧" },
        { label: "Baum pflanzen", icon: "🌳" },
        { label: "Leitung bauen", icon: "〰" },
        { label: "Gebäude", icon: "🏠" },
        { label: "Energie einspeisen", icon: "🔋" },
        { label: "Funksignal", icon: "📡" },
      ],
    },
  ],

  /* "1.1" → { group: {…}, side: {…} } */
  info(code) {
    const [groupNr, sideNr] = code.split(".").map(Number);
    const group = this.groups.find((g) => g.id === groupNr);
    return { group, side: group.sides[sideNr - 1] };
  },
};
