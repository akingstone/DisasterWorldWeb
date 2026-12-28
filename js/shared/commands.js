/* Code-Würfel: sechs Gruppen mit je genau 6 Seiten, wie echte Würfel auf dem Brett.

   Ein Würfel heißt Gruppe.Seite, zum Beispiel "1.1" = Bewegung, Vorwärts.
   Regeln, Missionen und Figuren benutzen nur den Namen (key), zum Beispiel "sammeln".
   Wer Seiten tauschen oder in eine andere Gruppe legen will, ändert deshalb nur diese Datei.

   type    = so wertet die Engine den Würfel aus: move, action, object, build, condition, loop
   chapter = ab diesem Kapitel liegt die Gruppe bereit (die Tutorials nennen ihre Würfel selbst)

   Zusammengehörige Würfel bilden einen Befehl:
     Aktion + Was                          Sammeln Material
     Wenn (Nicht) ? Dann … Sonst … Ende    Wenn ? Dann Reparieren Ende */
const Commands = {

  groups: [
    {
      id: 1, type: "move", name: "Bewegung", color: "#3f9b4a", shape: "▲", chapter: 0,
      sides: [
        { key: "vor", label: "Vorwärts", icon: "↑" },
        { key: "links", label: "Links drehen", icon: "↺" },
        { key: "rechts", label: "Rechts drehen", icon: "↻" },
        { key: "vor2", label: "Zwei Felder", icon: "⇈" },
        { key: "um", label: "Umdrehen", icon: "⟲" },
        { key: "basis", label: "Zur Basis", icon: "⌂" },
      ],
    },
    {
      id: 2, type: "action", name: "Aktion", color: "#2f6fb5", shape: "◉", chapter: 1,
      sides: [
        { key: "pruefen", label: "Prüfen", icon: "🔍" },
        { key: "scannen", label: "Scannen", icon: "📡" },
        { key: "bergen", label: "Bergen", icon: "⛏️" },
        { key: "sammeln", label: "Sammeln", icon: "🤲" },
        { key: "abladen", label: "Abladen", icon: "📥" },
        { key: "retten", label: "Retten", icon: "🛟" },
      ],
    },
    {
      id: 3, type: "object", name: "Was", color: "#c9650f", shape: "■", chapter: 1,
      sides: [
        { key: "wasser", label: "Wasser", icon: "💧" },
        { key: "pflanze", label: "Pflanze", icon: "🌱" },
        { key: "tier", label: "Tier", icon: "🐾" },
        { key: "mensch", label: "Mensch", icon: "🧍" },
        { key: "material", label: "Material", icon: "🧱" },
        { key: "technik", label: "Technik", icon: "⚙️" },
      ],
    },
    {
      id: 4, type: "build", name: "Bauen", color: "#7b4fb0", shape: "◆", chapter: 1,
      sides: [
        { key: "reparieren", label: "Reparieren", icon: "🔧" },
        { key: "baum", label: "Baum pflanzen", icon: "🌳" },
        { key: "leitung", label: "Leitung bauen", icon: "〰" },
        { key: "gebaeude", label: "Gebäude", icon: "🏠" },
        { key: "energie", label: "Energie einspeisen", icon: "🔋" },
        { key: "funk", label: "Funksignal", icon: "📶" },
      ],
    },
    {
      id: 5, type: "condition", name: "Bedingung", color: "#b3362c", shape: "?", chapter: 2,
      sides: [
        { key: "wenn", label: "Wenn", icon: "⑂" },
        { key: "dann", label: "Dann", icon: "➡" },
        { key: "sonst", label: "Sonst", icon: "↔" },
        { key: "ende", label: "Ende", icon: "⏹" },
        { key: "nicht", label: "Nicht", icon: "≠" },
        { key: "gefunden", label: "Gefunden?", icon: "?" },
      ],
    },
    {
      id: 6, type: "loop", name: "Schleife", color: "#8a6d00", shape: "∞", chapter: 3,
      sides: [
        { key: "schleifenende", label: "Ende Schleife", icon: "⏹" },
        { key: "mal2", label: "2× wieder\u00ADholen", icon: "🔁", times: 2 },
        { key: "mal3", label: "3× wieder\u00ADholen", icon: "🔁", times: 3 },
        { key: "mal4", label: "4× wieder\u00ADholen", icon: "🔁", times: 4 },
        { key: "mal5", label: "5× wieder\u00ADholen", icon: "🔁", times: 5 },
        { key: "mal6", label: "6× wieder\u00ADholen", icon: "🔁", times: 6 },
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

  key(code) { return this.info(code).side.key; },
  type(code) { return this.info(code).group.type; },

  /* Namen → Würfel: codes("sammeln material") → ["2.4", "3.5"] */
  codes(names) {
    return names.split(" ").map((name) => {
      for (const group of this.groups) {
        const index = group.sides.findIndex((side) => side.key === name);
        if (index >= 0) return `${group.id}.${index + 1}`;
      }
      throw new Error(`Diese Würfelseite gibt es nicht: ${name}`);
    });
  },

  /* Name → Aufschrift: label("sammeln") → "Sammeln" */
  label(name) {
    return this.info(this.codes(name)[0]).side.label;
  },

  /* Grammatik des Programms. Ergebnis:
     size    Würfel je Befehl, an der Stelle des ersten Würfels: { 0: 1, 1: 2 }
     blocks  zu jedem „Wenn“ und „Wiederholen“ das Ende: { Startstelle: { otherwise, end } }
     depth   so tief steckt jeder Würfel in Blöcken
     error   der erste Fehler als Text oder null */
  parse(program) {
    const keys = program.map((code) => this.key(code));
    const types = program.map((code) => this.type(code));
    const size = {};
    const blocks = {};
    const depth = [];
    const open = [];                       // begonnene, noch nicht beendete Blöcke
    const errors = [];
    const fail = (index, text) => errors.push(`Würfel ${index + 1}: ${text}`);

    for (let index = 0; index < program.length; index += size[index]) {
      const key = keys[index];
      const type = types[index];
      const top = open[open.length - 1];
      const isStart = key === "wenn" || (type === "loop" && key !== "schleifenende");
      size[index] = 1;

      if (type === "action") {
        if (types[index + 1] === "object") size[index] = 2;
        else fail(index, `Nach „${this.label(key)}“ fehlt ein orangener Was-Würfel.`);
      } else if (type === "object") {
        fail(index, `Vor „${this.label(key)}“ fehlt ein blauer Aktions-Würfel.`);
      } else if (key === "wenn") {
        const question = keys[index + 1] === "nicht" ? index + 2 : index + 1;
        if (keys[question] === "gefunden" && keys[question + 1] === "dann") size[index] = question + 2 - index;
        else fail(index, "Nach „Wenn“ kommen „Gefunden?“ und „Dann“. Dazwischen darf nur „Nicht“ stehen: Wenn, Nicht, Gefunden?, Dann.");
      } else if (["dann", "nicht", "gefunden"].includes(key)) {
        fail(index, `„${this.label(key)}“ gehört direkt hinter ein „Wenn“.`);
      } else if (key === "sonst") {
        if (top && top.key === "wenn" && blocks[top.index].otherwise < 0) blocks[top.index].otherwise = index;
        else fail(index, "„Sonst“ steht nicht in einem „Wenn“.");
      } else if (key === "ende" || key === "schleifenende") {
        if (top && (top.key === "wenn") === (key === "ende")) {
          blocks[top.index].end = index;
          open.pop();
        } else fail(index, "Dieses „Ende“ hat keinen passenden Anfang.");
      }

      if (isStart) {
        open.push({ index, key });
        blocks[index] = { otherwise: -1, end: -1 };
      }
      for (let i = 0; i < size[index]; i++) depth.push(open.length);
    }
    if (open.length > 0) {
      const { index, key } = open[open.length - 1];
      fail(index, `Zu „${key === "wenn" ? "Wenn" : "Wiederholen"}“ fehlt das Ende.`);
    }
    return { size, blocks, depth, error: errors[0] || null };
  },
};
