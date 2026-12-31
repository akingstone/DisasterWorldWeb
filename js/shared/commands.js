/* Code-Würfel: sechs Gruppen mit je genau 6 Seiten, wie echte Würfel auf dem Brett.

   Ein Würfel heißt Gruppe.Seite, zum Beispiel "1.1" = Bewegung, Vorwärts.
   Regeln, Missionen und Figuren benutzen nur den Namen (key), zum Beispiel "sammeln".
   Wer Seiten tauschen oder in eine andere Gruppe legen will, ändert deshalb nur diese Datei.

   type    = so wertet die Engine den Würfel aus: move, action, object, build, condition, loop
   chapter = ab diesem Kapitel liegt die Gruppe bereit (die Tutorials nennen ihre Würfel selbst)

   Zusammengehörige Würfel bilden einen Befehl:
     Aktion + Was                          Sammeln Material
     Wenn Prüfen Technik Gefunden? Dann … Ende
   Das ist wie in Scratch: falls <Technik gefunden?>, dann …
   Hinter „Gefunden?“ darf „Nicht“ stehen, vor „Ende“ ein Sonst-Teil. */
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
        { key: "herstellen", label: "Herstellen", icon: "🧪" },
        { key: "leitung", label: "Leitung bauen", icon: "〰" },
        { key: "gebaeude", label: "Gebäude", icon: "🏠" },
        { key: "baum", label: "Baum pflanzen", icon: "🌳" },
        { key: "funk", label: "Funksignal", icon: "📶" },
      ],
    },
    {
      id: 5, type: "condition", name: "Bedingung", color: "#b3362c", shape: "?", chapter: 2,
      sides: [
        { key: "wenn", label: "Wenn", icon: "⑂" },
        { key: "gefunden", label: "Gefunden?", icon: "?" },
        { key: "nicht", label: "Nicht", icon: "≠" },
        { key: "dann", label: "Dann", icon: "➡" },
        { key: "sonst", label: "Sonst", icon: "↔" },
        { key: "ende", label: "Ende", icon: "⏹" },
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
     size      Würfel je Befehl, an der Stelle des ersten Würfels: { 0: 1, 1: 2 }
     blocks    zu jedem „Wenn“ und „Wiederholen“ das Ende: { Startstelle: { otherwise, end } }
     depth     so tief steckt jeder Würfel in Blöcken
     brackets  Klammern für die Anzeige, je Würfel { before, after }:
               Wenn ( Prüfen Technik Gefunden? Nicht ) Dann [ … ] Sonst [ … ] Ende      3× wiederholen [ … ] Ende Schleife
     error     der erste Fehler als Text oder null */
  parse(program) {
    const keys = program.map((code) => this.key(code));
    const types = program.map((code) => this.type(code));
    const size = {};
    const blocks = {};
    const depth = [];
    const brackets = program.map(() => ({ before: "", after: "" }));
    const open = [];                       // begonnene, noch nicht beendete Blöcke
    const errors = [];
    const fail = (index, text) => errors.push(`Würfel ${index + 1}: ${text}`);

    for (let index = 0; index < program.length; index += size[index]) {
      const key = keys[index];
      const type = types[index];
      const top = open[open.length - 1];
      const isLoop = type === "loop" && key !== "schleifenende";
      size[index] = 1;

      if (type === "action") {
        if (types[index + 1] === "object") size[index] = 2;
        else fail(index, `Nach „${this.label(key)}“ fehlt ein orangener Was-Würfel.`);
      } else if (type === "object") {
        fail(index, `Vor „${this.label(key)}“ fehlt ein blauer Aktions-Würfel.`);
      } else if (key === "wenn") {
        const question = this.question(keys, types, index);
        size[index] = question.size;
        brackets[index].after = "(";
        if (question.problem) fail(index, question.problem);
        // Klammern auch bei einer falschen Frage: Sie reicht bis vor das nächste „Dann“
        const next = keys.findIndex((other, i) => i > index && ["dann", "sonst", "ende", "wenn"].includes(other));
        const then = keys[next] === "dann" ? next : 0;
        const close = then ? then - 1 : question.close;
        if (close > index) brackets[close].after = ")";
        if (then) brackets[then].after = "[";
      } else if (["gefunden", "nicht", "dann"].includes(key)) {
        fail(index, `Vor „${this.label(key)}“ fehlt „Wenn“. Die Reihenfolge ist: ${this.order}.`);
      } else if (key === "sonst") {
        if (!open.some((block) => block.key === "wenn")) fail(index, "Vor „Sonst“ fehlen „Wenn“, die Frage und „Dann“.");
        else if (top.key !== "wenn") fail(index, "Vor „Sonst“ ist noch eine Schleife offen. Setzt zuerst „Ende Schleife“.");
        else if (blocks[top.index].otherwise >= 0) fail(index, "Dieses „Wenn“ hat schon ein „Sonst“.");
        else {
          blocks[top.index].otherwise = index;
          brackets[index] = { before: "]", after: "[" };
        }
      } else if (key === "ende" || key === "schleifenende") {
        const problem = this.whyNoEnd(key, top);
        if (problem) fail(index, problem);
        else {
          blocks[top.index].end = index;
          brackets[index].before = "]";
          open.pop();
        }
      }

      if (isLoop) brackets[index].after = "[";
      if (isLoop || key === "wenn") {
        open.push({ index, key });
        blocks[index] = { otherwise: -1, end: -1 };
      }
      for (let i = 0; i < size[index]; i++) depth.push(open.length);
    }
    if (open.length > 0) {
      const { index, key } = open[open.length - 1];
      if (key !== "wenn") fail(index, "Zu dieser Schleife fehlt „Ende Schleife“.");
      else fail(index, `Zu diesem „Wenn“ fehlt „Ende“. Es schließt den ${blocks[index].otherwise >= 0 ? "Sonst" : "Dann"}-Teil.`);
    }
    return { size, blocks, depth, brackets, error: errors[0] || null };
  },

  order: "Wenn, Prüfen, Was-Würfel, Gefunden?, Dann … Ende",

  /* Die Frage hinter „Wenn“: Prüfen Technik Gefunden?, vielleicht Nicht, dann „Dann“.
     Auch „Scannen“ geht. Fehlt beides, fragt „Gefunden?“ nach dem letzten Prüfen oder Scannen davor.
     size = Würfel bis einschließlich „Dann“, close = hier schließt die Klammer der Frage, problem = was fehlt */
  question(keys, types, index) {
    let next = index + 1;
    const stop = (problem, close) => ({ size: next - index, close, problem });
    if (types[next] === "action") {
      const action = this.label(keys[next]);
      if (!this.checks.includes(keys[next])) return stop(`In die Frage hinter „Wenn“ gehört „Prüfen“ oder „Scannen“, nicht „${action}“.`);
      next++;
      if (types[next] !== "object") return stop(`Nach „${action}“ fehlt ein orangener Was-Würfel.`);
      next++;
    }
    if (keys[next] === "nicht") return stop("„Nicht“ steht hinter „Gefunden?“, nicht davor.");
    if (keys[next] !== "gefunden") {
      return stop(next > index + 1 ? "In der Frage fehlt noch „Gefunden?“ hinter dem Was-Würfel." : `Nach „Wenn“ fehlt die Frage. Die Reihenfolge ist: ${this.order}.`);
    }
    if (keys[next + 1] === "nicht") next++;
    const close = next++;
    if (this.checks.includes(keys[next])) return stop(`„${this.label(keys[next])}“ gehört vor „Gefunden?“.`, close);
    if (keys[next] !== "dann") return stop("Die Frage ist fertig, aber danach fehlt „Dann“.", close);
    next++;
    return stop(null, close);
  },

  checks: ["pruefen", "scannen"],

  /* Passt dieses Ende zum zuletzt geöffneten Block (top)? Ergebnis: Fehler oder null */
  whyNoEnd(key, top) {
    if (!top) return key === "ende" ? "Vor „Ende“ fehlen „Wenn“, die Frage und „Dann“." : "Vor „Ende Schleife“ fehlt ein „Wiederholen“.";
    if (key === "ende" && top.key !== "wenn") return "Hier ist noch eine Schleife offen. Setzt zuerst „Ende Schleife“.";
    if (key === "schleifenende" && top.key === "wenn") return "Hier ist noch ein „Wenn“ offen. Setzt zuerst das rote „Ende“.";
    return null;
  },
};
