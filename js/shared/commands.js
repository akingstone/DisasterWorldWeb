/* Code-Würfel: sechs Gruppen.
   Ein Befehl heißt Gruppe.Seite, zum Beispiel "1.1" = Bewegung, Vorwärts.
   chapter = ab diesem Kapitel liegt die Gruppe bereit. */
const Commands = {

  groups: [
    {
      id: 1, name: "Bewegung", color: "#3f9b4a", shape: "▲", chapter: 0,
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
      id: 2, name: "Scannen", color: "#2f6fb5", shape: "◉", chapter: 1,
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
      id: 3, name: "Sammeln", color: "#c9650f", shape: "■", chapter: 1,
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
      id: 4, name: "Bauen", color: "#7b4fb0", shape: "◆", chapter: 1,
      sides: [
        { label: "Reparieren", icon: "🔧" },
        { label: "Baum pflanzen", icon: "🌳" },
        { label: "Leitung bauen", icon: "〰" },
        { label: "Gebäude", icon: "🏠" },
        { label: "Energie einspeisen", icon: "🔋" },
        { label: "Funksignal", icon: "📡" },
      ],
    },
    {
      id: 5, name: "Bedingungen", color: "#b3362c", shape: "?", chapter: 2,
      sides: [
        { label: "Wenn gefunden", icon: "❓" },
        { label: "Sonst", icon: "↔" },
        { label: "Ende Wenn", icon: "⏹" },
      ],
    },
    {
      /* Seite 2 bis 6 = Zahl der Durchläufe */
      id: 6, name: "Schleifen", color: "#8a6d00", shape: "∞", chapter: 3,
      sides: [
        { label: "Ende Schleife", icon: "⏹" },
        { label: "2× wieder\u00ADholen", icon: "🔁" },
        { label: "3× wieder\u00ADholen", icon: "🔁" },
        { label: "4× wieder\u00ADholen", icon: "🔁" },
        { label: "5× wieder\u00ADholen", icon: "🔁" },
        { label: "6× wieder\u00ADholen", icon: "🔁" },
      ],
    },
  ],

  /* "1.1" → { group: {…}, side: {…} } */
  info(code) {
    const [groupNr, sideNr] = code.split(".").map(Number);
    const group = this.groups.find((g) => g.id === groupNr);
    return { group, side: group.sides[sideNr - 1] };
  },

  exists(code) {
    return /^[1-6]\.[1-6]$/.test(code) && Boolean(this.info(code).side);
  },

  /* Welche Würfel gehören zusammen? Sucht zu jedem „Wenn“ und „Wiederholen“ das passende Ende.
     Ergebnis: { blocks: { Startstelle: { otherwise, end } }, depth: [Tiefe je Würfel], error } */
  findBlocks(program) {
    const blocks = {};
    const depth = [];
    const open = [];                       // begonnene, noch nicht beendete Blöcke
    let error = null;
    program.forEach((code, index) => {
      const isIf = code === "5.1";
      const isLoop = code[0] === "6" && code !== "6.1";
      const top = open[open.length - 1];
      if (isIf || isLoop) {
        depth.push(open.length + 1);
        open.push({ index, isIf });
        blocks[index] = { otherwise: -1, end: -1 };
        return;
      }
      depth.push(open.length);
      if (code === "5.2") {
        if (!top || !top.isIf || blocks[top.index].otherwise >= 0) error = error || `Würfel ${index + 1}: „Sonst“ steht nicht in einem „Wenn“.`;
        else blocks[top.index].otherwise = index;
      }
      if (code === "5.3" || code === "6.1") {
        if (!top || top.isIf !== (code === "5.3")) error = error || `Würfel ${index + 1}: Dieses „Ende“ hat keinen passenden Anfang.`;
        else {
          blocks[top.index].end = index;
          open.pop();
        }
      }
    });
    if (!error && open.length > 0) {
      const { index, isIf } = open[open.length - 1];
      error = `Würfel ${index + 1}: Zu „${isIf ? "Wenn" : "Wiederholen"}“ fehlt das Ende.`;
    }
    return { blocks, depth, error };
  },
};
