/* So sehen die Felder in den drei Zuständen ihres Clusters aus, passend zu den gedruckten Cluster-Karten:
   ruined = kaputt: Risse und trübe Farben, growing = repariert: aufgeräumt, thriving = super grün: Pflanzen und Tiere.
   Welche Mission welches Cluster verbessert, steht in GameMap.clusters. */
const WorldLook = {

  /* Farben je Gelände (Buchstaben siehe GameMap.terrain), gap = Abstand zwischen den Feldern */
  colors: {
    ruined: { B: "#a59f96", G: "#b9ad86", W: "#99936c", E: "#c9b088", S: "#b0aca4", F: "#84999a", M: "#6b8790", gap: "#d3ccbe" },
    growing: { B: "#c9c4bc", G: "#d3e7b2", W: "#b2d6a0", E: "#f0dcb6", S: "#e1e5ea", F: "#a6d0ee", M: "#7db2dd", gap: "#f3f1ec" },
    thriving: { B: "#bcd6a0", G: "#a3dd66", W: "#7fcb63", E: "#cde88e", S: "#c3e9ab", F: "#74cbf5", M: "#4db3ea", gap: "#e3f5cf" },
  },

  /* Diese Orte haben in einem Zustand ein anderes Zeichen als in GameMap.places: { Feld: { Zustand: Zeichen } } */
  icons: {
    A3: { ruined: "🥀" }, E3: { ruined: "🥀" }, J3: { ruined: "🥀" }, D2: { ruined: "🪵" }, G1: { ruined: "🥀" }, J2: { ruined: "🍂" },
    B1: { growing: "🌾" },                    // aufgeräumter Acker, noch ohne Gewächshaus
  },

  /* Schäden in einem Feld von 36 × 36 Einheiten: Risse an Land, trübe Schlieren auf dem Wasser */
  damageSize: 36,
  cracks: [
    "M36 7l-5 3l-2 5l-5 1l-3 5l-4 1M29 15l3 5l-1 4M24 16l-3 -4l1 -5M0 27l5 -1l3 3l5 0M8 29l1 5",
    "M23 0l1 5l-3 4l3 5l-1 5l4 4l-1 5M24 14l6 1l6 -2M27 23l5 1l4 4M0 12l4 2l2 5l5 2M6 19l-3 5",
    "M36 20l-6 -1l-4 -4l-5 1l-3 -4l1 -5l-3 -7M26 15l2 -6l5 -3M30 19l-1 6l3 5M0 31l6 -2l4 1M6 29l1 -5",
  ],
  slicks: [
    "M20 9q6 -4 11 0t-2 7t-10 0t1 -7M5 24q5 -3 9 0t-2 5t-9 -1t2 -4",
    "M19 20q7 -3 12 1t-4 6t-11 -2t3 -5M7 10q4 -3 8 0t-3 4t-7 0t2 -4",
  ],

  /* Pflanzen und Tiere je Gelände */
  life: { B: ["🌲", "🦅", "🌼"], W: ["🌲", "🦌", "🍄"], G: ["🌳", "🌻", "🦋"], E: ["🌳", "🌼", "🐝"], S: ["🌳", "🌷", "🌻"], F: ["🐟", "🦆", "🪷"], M: ["🐬", "🐠", "🐢"] },

  /* Risse oder Schlieren auf ein Feld zeichnen. nr = Nummer des Feldes, damit es immer gleich aussieht */
  drawDamage(parent, { left, top, cell, terrain, nr }) {
    const isWater = "FM".includes(terrain);
    const shapes = isWater ? this.slicks : this.cracks;
    const half = cell / 2;
    const scale = cell / this.damageSize;
    const [flipX, flipY] = [nr % 2 ? -1 : 1, Math.floor(nr / 2) % 2 ? -1 : 1];      // gespiegelt, damit nicht alle Felder gleich aussehen
    createElement("path", {
      d: shapes[nr % shapes.length], class: isWater ? "slick" : "crack",
      transform: `translate(${left + half} ${top + half}) scale(${flipX * scale} ${flipY * scale}) translate(${-this.damageSize / 2} ${-this.damageSize / 2})`,
    }, parent);
  },

  /* Pflanzen und Tiere in die Ecken. Die Ecke oben links gehört dem Feldnamen, unten steht der Ort. */
  drawLife(parent, { left, top, cell, terrain, nr }, hasPlace) {
    const spots = hasPlace ? [[.85, .24, 11], [.14, .72, 10], [.86, .7, 10]] : [[.7, .38, 16], [.28, .58, 13], [.7, .82, 13]];
    spots.forEach(([x, y, size], i) => createElement("text", {
      x: left + x * cell, y: top + y * cell, "font-size": size, class: "life", text: this.life[terrain][(nr + i) % this.life[terrain].length],
    }, parent));
  },
};
