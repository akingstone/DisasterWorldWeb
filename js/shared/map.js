/* Weltkarte: Gelände, Cluster, Leitungen, Kartenausschnitte und Orte.
   12 × 12 Felder, Spalten A–L, Zeilen 1–12, Norden ist oben.
   Ein Feld heißt nach Spalte und Zeile, zum Beispiel "G6".
   Je 2 × 2 Felder bilden ein Cluster. Zwischen allen Feldern ist ein schmaler Abstand für Leitungen.
   Das Stück Abstand zwischen zwei Nachbarfeldern heißt nach beiden Feldern, zum Beispiel "E4|F4"
     (das westliche oder nördliche Feld steht vorn). */
const GameMap = {

  size: 12,
  columns: "ABCDEFGHIJKL",

  /* Die Karte wächst in Stufen. Jede Mission nennt ihre Stufe (area).
     from, to = linkes oberes und rechtes unteres Feld, bases = Startfelder */
  areas: [
    { from: "A3", to: "H10", bases: ["D6"] },
    { from: "A3", to: "H10", bases: ["D6"] },
    { from: "A3", to: "J11", bases: ["D6"] },
    { from: "A2", to: "L11", bases: ["K7"] },
    { from: "A2", to: "L11", bases: ["K7", "D6"] },
  ],

  startFacing: "E",      // Blickrichtung am Start: N, E, S oder W

  /* Gelände, Zeile für Zeile:
     B = Berg, W = Wald, E = Erde/Wüste, S = Stadt, F = Fluss/See, M = Meer */
  terrain: [
    //A    B    C    D    E    F    G    H    I    J    K    L
    "B", "B", "B", "B", "B", "B", "B", "B", "E", "B", "B", "B",   // 1
    "B", "B", "B", "B", "B", "B", "B", "B", "E", "B", "B", "E",   // 2
    "W", "W", "B", "B", "W", "W", "W", "W", "E", "E", "E", "E",   // 3
    "W", "W", "W", "W", "W", "W", "W", "W", "F", "F", "F", "E",   // 4
    "S", "W", "W", "W", "W", "W", "S", "E", "S", "F", "F", "E",   // 5
    "S", "S", "S", "S", "S", "S", "E", "E", "F", "E", "S", "E",   // 6
    "S", "S", "S", "S", "W", "E", "E", "S", "F", "F", "E", "E",   // 7
    "S", "S", "S", "S", "W", "E", "E", "E", "F", "E", "S", "S",   // 8
    "S", "S", "S", "E", "E", "E", "E", "E", "E", "F", "E", "E",   // 9
    "S", "W", "W", "W", "E", "E", "E", "E", "E", "F", "E", "E",   // 10
    "M", "M", "M", "M", "M", "M", "M", "M", "M", "M", "M", "M",   // 11
    "M", "M", "M", "M", "M", "M", "M", "M", "M", "M", "M", "M",   // 12
  ],

  terrainNames: { B: "Berg", W: "Wald", E: "Erde", S: "Stadt", F: "Fluss", M: "Meer" },

  /* Die 6 × 6 Cluster, Zeile für Zeile von Nordwesten nach Südosten. Die 4 Felder eines Clusters
     gehören zusammen, auf dem Spielbrett sind sie später ein drehbares Kartenteil.
     missions = diese Missionen verbessern das Cluster. Alle 4 Felder verändern sich gemeinsam:
     erst zerstört, dann im Aufbau, nach der letzten Mission aufgeblüht. Ohne missions bleibt es, wie es ist. */
  clusterSize: 2,
  clusters: [
    // Zeile 1–2, Spalten A–B, C–D, E–F, G–H, I–J, K–L
    { name: "Westgipfel" },
    { name: "Nordgipfel" },
    { name: "Nordgipfel" },
    { name: "Nordgipfel" },
    { name: "Bergquelle", missions: [16] },
    { name: "Ostgipfel" },
    // Zeile 3–4
    { name: "Bauernhof" },
    { name: "Schutzgebiet", missions: [9] },
    { name: "Forst und Wasserleitung", missions: [2, 7] },
    { name: "Brücke", missions: [7] },
    { name: "Bergstation", missions: [7] },
    { name: "Rebellen", missions: [15, 16] },
    // Zeile 5–6
    { name: "Forschung", missions: [6] },
    { name: "Alte Basis" },
    { name: "Fabrik und Gärten", missions: [1, 4] },
    { name: "Arbeiter und Bauhof", missions: [1, 4] },
    { name: "Wasserkraft" },
    { name: "Container-Kolonie", missions: [11, 13] },
    // Zeile 7–8
    { name: "Schule", missions: [6] },
    { name: "Krankenhaus", missions: [11] },
    { name: "Solar und Vorräte", missions: [3] },
    { name: "Flüchtlinge und Brunnen", missions: [2, 5] },
    { name: "Hafen der neuen Stadt", missions: [10] },
    { name: "Neue Basis und Markt", missions: [12, 13] },
    // Zeile 9–10
    { name: "Sendemast und Kläranlage", missions: [6, 8] },
    { name: "Recycling", missions: [8] },
    { name: "Ödland", missions: [17] },
    { name: "Handelshafen", missions: [10] },
    { name: "Ruinen", missions: [17] },
    { name: "Wüste und Alte Stadt", missions: [14, 17] },
    // Zeile 11–12
    { name: "Meer", missions: [8] },
    { name: "Meer", missions: [8] },
    { name: "Meer", missions: [8] },
    { name: "Meer", missions: [8] },
    { name: "Meer", missions: [8] },
    { name: "Meer", missions: [8] },
  ],
  clusterStates: { ruined: "zerstört", growing: "im Aufbau", thriving: "aufgeblüht" },

  /* Leitungen, die über mehrere Missionen auf der Karte liegen. area = ab dieser Stufe sichtbar,
     after = in Betrieb, sobald die Mission mit dieser Nummer gelöst ist, vorher trocken oder ohne Strom,
     hidden = vorher noch gar nicht da. */
  lines: [
    { kind: "wasser", area: 0, after: 2, at: ["E3|F3", "E4|F4", "E5|F5", "E6|F6", "F6|F7", "G6|G7"] },     // von den Bergen zum Brunnen
    { kind: "wasser", area: 0, after: 4, hidden: true, at: ["F4|F5"] },                                      // Bewässerung der Gärten
    { kind: "strom",  area: 0, after: 3, hidden: true, at: ["F7|G7", "F8|G8", "F9|G9"] },                    // Solaranlage und Flüchtlinge
    { kind: "strom",  area: 2, after: 10, hidden: true, at: ["G9|G10", "H9|H10"] },                          // zum Hafen
    { kind: "wasser", area: 3, after: 13, hidden: true, at: ["J6|J7", "K6|K7"] },                            // vom Fluss in die Kolonie
    { kind: "strom",  area: 3, after: 0, at: ["K6|L6", "K5|L5", "K4|L4"] },                                  // von der Kolonie nach Norden
    { kind: "strom",  area: 4, after: 16, hidden: true, at: ["K3|L3"] },                                     // zum Rebellen-Lager
  ],
  lineNames: { wasser: "Wasserleitung", strom: "Stromleitung" },

  /* Orte. area = ab dieser Stufe auf der Karte.
     stages = der Ort verändert sich, sobald die Mission mit dieser Nummer gelöst ist. */
  places: [
    { at: "D6",  name: "Basis", icon: "🏠", area: 0 },
    { at: "E6",  name: "Reparatur-Station", icon: "🔧", area: 0 },
    { at: "B6",  name: "Forschungszentrum", icon: "🔬", area: 0 },
    { at: "A6",  name: "Pflanzen-Labor", icon: "🧪", area: 0 },
    { at: "A8",  name: "Schule", icon: "🎓", area: 0 },
    { at: "C8",  name: "Krankenhaus", icon: "🏥", area: 0 },
    { at: "A9",  name: "Sendemast", icon: "🗼", area: 0 },
    { at: "C9",  name: "Recyclinganlage", icon: "♻️", area: 0 },
    { at: "A10", name: "Kläranlage", icon: "🚰", area: 0 },
    { at: "G5",  name: "Arbeiter-Lager", icon: "⛺", area: 0,
      stages: [{ after: 1, name: "Arbeiter-Siedlung", icon: "🏘️" }, { after: 4, name: "Arbeiter-Dorf", icon: "🏡" }] },
    { at: "F5",  name: "Gärten", icon: "🥀", area: 0, stages: [{ after: 4, name: "Gärten", icon: "🥕" }] },
    { at: "F6",  name: "Fabrik", icon: "🏚️", area: 0, stages: [{ after: 1, name: "Fabrik", icon: "🏭" }] },
    { at: "G6",  name: "Bauhof", icon: "🧱", area: 0 },
    { at: "G8",  name: "Flüchtlings-Lager", icon: "⛺", area: 0,
      stages: [{ after: 5, name: "Flüchtlings-Siedlung", icon: "🏘️" }] },
    { at: "G7",  name: "Brunnen", icon: "🪣", area: 0, stages: [{ after: 2, name: "Brunnen", icon: "⛲" }] },
    { at: "F8",  name: "Rationslager", icon: "📦", area: 0 },
    { at: "F7",  name: "Solarfläche", icon: "🏜️", area: 0, stages: [{ after: 3, name: "Solaranlage", icon: "☀️" }] },
    { at: "E3",  name: "Forst", icon: "🌲", area: 2 },
    { at: "G3",  name: "Brücke", icon: "🌉", area: 2 },
    { at: "I3",  name: "Mess-Station", icon: "📍", area: 2, stages: [{ after: 7, name: "Mess-Station", icon: "🌡️" }] },
    { at: "I5",  name: "Wasserkraftwerk", icon: "💧", area: 2 },
    { at: "B3",  name: "Bauernhof", icon: "🚜", area: 2 },
    { at: "G9",  name: "Ödland-Station", icon: "🛖", area: 2 },
    { at: "I10", name: "Alte-Stadt-Überreste", icon: "🏚️", area: 2 },
    { at: "H10", name: "Hafenplatz", icon: "📍", area: 2, stages: [{ after: 10, name: "Hafen", icon: "⚓" }] },
    { at: "C4",  name: "Schutzgebiet", icon: "🏞️", area: 2 },
    { at: "D4",  name: "Schutzgebiet", icon: "🏞️", area: 2 },
    { at: "K7",  name: "Neue Basis", icon: "🏠", area: 3 },
    { at: "K6",  name: "Container-Kolonie", icon: "🚛", area: 3,
      stages: [{ after: 12, name: "Kolonie-Siedlung", icon: "🏘️" }, { after: 13, name: "Kolonie-Dorf", icon: "🏡" }] },
    { at: "J8",  name: "Hafen", icon: "⚓", area: 3 },
    { at: "K8",  name: "Platz", icon: "🌿", area: 3 },
    { at: "L8",  name: "Stadtrand", icon: "📦", area: 3 },
    { at: "K9",  name: "Drittes Lager", icon: "📦", area: 3 },
    { at: "L7",  name: "Trümmerfeld", icon: "🏚️", area: 3, stages: [{ after: 12, name: "Recyclinganlage", icon: "♻️" }] },
    { at: "L9",  name: "Wüsten-Station", icon: "🛖", area: 3 },
    { at: "L3",  name: "Rebellen-Lager", icon: "⛺", area: 3, stages: [{ after: 16, name: "Rebellen-Siedlung", icon: "🏘️" }] },
    { at: "I2",  name: "Quelle", icon: "⛲", area: 3 },
    { at: "K10", name: "Alte Stadt", icon: "🏚️", area: 3 },
  ],

  /* Hindernisse, die über mehrere Missionen liegen bleiben.
     from = ab dieser Mission sichtbar, until = in dieser Mission werden sie geräumt. */
  lastingObstacles: [
    { at: "F6",  kind: "truemmer", from: 1,  until: 1 },
    { at: "E4",  kind: "geroell",  from: 1,  until: 2 },
    { at: "H6",  kind: "muell",    from: 6,  until: 9 },
    { at: "G10", kind: "truemmer", from: 6,  until: 10 },
    { at: "L6",  kind: "muell",    from: 11, until: 12 },
    { at: "L7",  kind: "truemmer", from: 11, until: 12 },
    { at: "K3",  kind: "geroell",  from: 11, until: 15 },
    { at: "I2",  kind: "truemmer", from: 11, until: 16 },
  ],

  obstacleNames: { truemmer: "Trümmer", geroell: "Geröll", muell: "Müll" },

  /* ---------- Umrechnen und Nachschlagen ---------- */

  /* "G6" → { x: 6, y: 5 } */
  toPosition(field) {
    return { x: this.columns.indexOf(field[0]), y: Number(field.slice(1)) - 1 };
  },

  /* 6, 5 → "G6" (außerhalb der Karte: "") */
  toField(x, y) {
    return this.isInside(x, y) ? this.columns[x] + (y + 1) : "";
  },

  isInside(x, y) {
    return x >= 0 && y >= 0 && x < this.size && y < this.size;
  },

  /* Das Cluster, in dem ein Feld liegt */
  clusterOf(field) {
    const { x, y } = this.toPosition(field);
    const perRow = this.size / this.clusterSize;
    return this.clusters[Math.floor(y / this.clusterSize) * perRow + Math.floor(x / this.clusterSize)];
  },

  /* Zustand eines Clusters zu Beginn dieser Mission: "ruined", "growing", "thriving" oder "" (verändert sich nie) */
  clusterState({ missions = [] }, mission) {
    if (missions.length === 0) return "";
    const done = missions.filter((nr) => nr < mission.nr).length;
    return done === 0 ? "ruined" : done < missions.length ? "growing" : "thriving";
  },

  /* Namen der Cluster auf der Karte, die durch diese Mission besser werden */
  improvedBy(mission) {
    const names = this.clusters
      .filter((cluster, index) => {
        const x = (index % (this.size / this.clusterSize)) * this.clusterSize;
        const y = Math.floor(index / (this.size / this.clusterSize)) * this.clusterSize;
        const isVisible = [0, 1].some((dx) => [0, 1].some((dy) => this.isInArea(x + dx, y + dy, mission.area)));
        return isVisible && (cluster.missions || []).includes(mission.nr);
      })
      .map((cluster) => cluster.name);
    return [...new Set(names)];
  },

  /* Der Abstand zwischen zwei Nachbarfeldern: "F4", "E4" → "E4|F4" ("" am Rand der Karte) */
  between(a, b) {
    if (!a || !b) return "";
    const [p, q] = [this.toPosition(a), this.toPosition(b)];
    return p.x < q.x || p.y < q.y ? `${a}|${b}` : `${b}|${a}`;
  },

  isLine(site) { return site.includes("|"); },

  /* "E4|F4" → ["E4", "F4"], "F6" → ["F6"] */
  fieldsOf(site) { return site.split("|"); },

  /* Für Texte: "E4|F4" → "Leitung zwischen E4 und F4", "F6" → "F6" */
  siteName(site) {
    return this.isLine(site) ? `Leitung zwischen ${this.fieldsOf(site).join(" und ")}` : site;
  },

  /* Leitungen zu Beginn dieser Mission: [{ at, kind, works }] */
  linesFor(mission) {
    return this.lines
      .map((line) => ({ ...line, works: line.after < mission.nr || line.after === 0 }))
      .filter((line) => line.area <= mission.area && (line.works || !line.hidden))
      .flatMap(({ at, kind, works }) => at.map((site) => ({ at: site, kind, works })));
  },

  terrainAt(x, y) {
    return this.terrain[y * this.size + x];
  },

  /* Liegt das Feld auf dem Kartenausschnitt dieser Stufe? */
  isInArea(x, y, area) {
    const { from, to } = this.areas[area];
    const start = this.toPosition(from);
    const end = this.toPosition(to);
    return x >= start.x && x <= end.x && y >= start.y && y <= end.y;
  },

  /* Orte so, wie sie zu Beginn dieser Mission aussehen */
  placesFor(mission) {
    return this.places
      .filter((place) => place.area <= mission.area)
      .map((place) => {
        const reached = (place.stages || []).filter((stage) => stage.after < mission.nr);
        return { ...place, ...reached[reached.length - 1] };
      });
  },

  placeAt(field, mission) {
    return this.placesFor(mission).find((place) => place.at === field);
  },
};
