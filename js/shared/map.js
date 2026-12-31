/* Weltkarte: Gelände, Cluster, Stadtmauer, Leitungen, Kartenausschnitte und Orte.
   10 × 6 Felder, Spalten A–J, Zeilen 1–6, Norden ist oben.
   Ein Feld heißt nach Spalte und Zeile, zum Beispiel "C4".
   Je 2 × 2 Felder bilden ein Cluster. Zwischen allen Feldern ist ein schmaler Abstand für Leitungen.
   Das Stück Abstand zwischen zwei Nachbarfeldern heißt nach beiden Feldern, zum Beispiel "C2|D2"
     (das westliche oder nördliche Feld steht vorn). */
const GameMap = {

  columns: "ABCDEFGHIJ",
  rows: 6,

  /* Die Karte wächst in Stufen. Jede Mission nennt ihre Stufe (area).
     from, to = linkes oberes und rechtes unteres Feld, bases = Startfelder */
  areas: [
    { from: "A1", to: "F6", bases: ["C4"] },             // 0: Tutorial, Kapitel 1 und 2
    { from: "A1", to: "H6", bases: ["C4"] },             // 1: Mission 9 und 10, die neue Stadt ist schon zu sehen
    { from: "A1", to: "J6", bases: ["H4"] },             // 2: ab Mission 11, neue Stadt
    { from: "A1", to: "J6", bases: ["H4", "C4"] },       // 3: Kapitel 4, beide Städte
  ],

  startFacing: "E",      // Blickrichtung am Start: N, E, S oder W

  /* Gelände, Zeile für Zeile:
     B = Berg, W = Wald, G = Wiese, E = Erde/Wüste, S = Stadt, F = Fluss/See, M = Meer
     Auf Berg, Fluss und Meer kann man nicht fahren, außer es gibt dort einen Weg (paths). */
  terrain: [
    //A    B    C    D    E    F    G    H    I    J
    "G", "G", "G", "F", "B", "B", "G", "B", "B", "E",   // 1
    "S", "S", "G", "W", "F", "G", "F", "F", "G", "E",   // 2
    "G", "S", "S", "S", "G", "F", "F", "S", "G", "G",   // 3
    "G", "S", "S", "S", "G", "S", "F", "S", "G", "G",   // 4
    "G", "G", "S", "S", "E", "E", "F", "S", "E", "E",   // 5
    "M", "M", "M", "M", "M", "M", "M", "M", "M", "M",   // 6
  ],

  terrainNames: { B: "Berg", W: "Wald", G: "Wiese", E: "Erde", S: "Stadt", F: "Fluss", M: "Meer" },

  /* Wege über Berg oder Fluss. after = frei, sobald die Mission mit dieser Nummer gelöst ist,
     build = oder sobald dieses Bauwerk in der laufenden Mission steht. Ohne after ist der Weg immer frei. */
  paths: [
    { at: "E1" },                                        // Mess- und Bergstation
    { at: "F1" },
    { at: "E2", after: 7, build: "bruecke" },            // Brücke
    { at: "G4", after: 10 },                             // Bahn über das Wasserkraftwerk
  ],

  /* Die Mauer der sicheren Stadt läuft außen um diese Felder. Nur durch die Tore kommt ein Roboter hinein und hinaus.
     Ein Tor heißt wie eine Leitung nach den beiden Feldern. Wer ein Tor versetzen will, ändert nur diese Zeile.
     Wer einen Menschen oder ein Tier trägt, kommt nicht durch die Tore und muss außen um die Stadt herum.
     openAfter = erst nach der Mission mit dieser Nummer (KI 4) stehen die Tore allen offen. 0 = von Anfang an.
     Durch die Mauer kann man auch nicht prüfen, bergen oder bauen, und wegen der Schutzkuppel nicht darüberfliegen. */
  city: { fields: ["C3", "D3", "C4", "D4"], gates: ["B4|C4", "D4|E4"], openAfter: 16.5 },

  /* Hier wird jede Ladung zum Gruppenvorrat: Forschungszentrum und neue Basis */
  depots: ["D4", "H4"],

  /* Die 5 × 3 Cluster, Zeile für Zeile von Nordwesten nach Südosten. Die 4 Felder eines Clusters
     gehören zusammen, auf dem Spielbrett sind sie später ein drehbares Kartenteil.
     missions = diese Missionen verbessern das Cluster. Alle 4 Felder verändern sich gemeinsam:
     erst kaputt, nach der ersten Mission repariert, nach der letzten super grün. Bei nur einer Mission wird es gleich super grün.
     Ohne missions ist es von Anfang an super grün. Auf dem Brett liegt dafür je Cluster eine Karte (vorn kaputt, hinten repariert). */
  clusterSize: 2,
  clusters: [
    // Zeile 1–2, Spalten A–B, C–D, E–F, G–H, I–J
    { name: "Fabrik und Arbeiter", missions: [1, 3] },
    { name: "Quelle und Forst", missions: [2, 9] },
    { name: "Brücke und Bergstation", missions: [7, 9] },
    { name: "Stausee", missions: [9, 17] },
    { name: "Rebellen", missions: [14, 16] },
    // Zeile 3–4
    { name: "Gärten, Schule und Sendemast", missions: [3, 6] },
    { name: "Sichere Stadt" },
    { name: "Flüchtlinge", missions: [4, 15] },
    { name: "Kolonie und neue Basis", missions: [11, 13] },
    { name: "Marktplatz und Lager", missions: [13, 15] },
    // Zeile 5–6
    { name: "Solaranlage und Biogasanlage", missions: [5, 8] },
    { name: "Recycling und Kläranlage", missions: [5, 8] },
    { name: "Ödland und Alte Stadt", missions: [9, 10, 17] },
    { name: "Hafen der neuen Stadt", missions: [11, 13] },
    { name: "Wüste", missions: [12, 17] },
  ],
  clusterStates: { ruined: "kaputt", growing: "repariert", thriving: "super grün" },

  /* Leitungen, die über mehrere Missionen auf der Karte liegen. area = ab dieser Stufe sichtbar,
     after = in Betrieb, sobald die Mission mit dieser Nummer gelöst ist, vorher trocken oder ohne Strom,
     hidden = vorher noch gar nicht da, broken = in dieser Mission außer Betrieb. */
  lines: [
    { kind: "wasser", area: 0, after: 2, at: ["C1|D1", "C2|D2", "C1|C2", "B1|B2"] },             // von der Quelle zu den Arbeitern
    { kind: "wasser", area: 0, after: 3, hidden: true, at: ["B1|C1"] },                             // Bewässerung des Gewächshauses
    { kind: "strom",  area: 0, after: 5, at: ["A4|A5", "B4|B5"] },                               // von Biogasanlage und Solaranlage nach Norden
    { kind: "strom",  area: 1, after: 10, hidden: true, at: ["E4|E5", "F4|F5"] },                // zum Hafen
    { kind: "wasser", area: 2, after: 13, hidden: true, at: ["H3|H4", "I3|I4"] },                // vom Fluss in die Kolonie
    { kind: "strom",  area: 2, after: 0, broken: 14, at: ["I5|J5", "I4|J4", "I3|J3", "I2|J2"] }, // von der Wüste nach Norden
    { kind: "strom",  area: 3, after: 16, hidden: true, at: ["J1|J2"] },                         // zum Rebellen-Lager
  ],
  lineNames: { wasser: "Wasserleitung", strom: "Stromleitung" },

  /* Orte. area = ab dieser Stufe auf der Karte, after = erst da, wenn die Mission mit dieser Nummer gelöst ist.
     stages = der Ort verändert sich, sobald die Mission mit dieser Nummer gelöst ist. */
  places: [
    // in der sicheren Stadt
    { at: "C4", name: "Basis", icon: "🏠", area: 0 },
    { at: "D4", name: "Forschungszentrum", icon: "🔬", area: 0 },
    { at: "C3", name: "Rationslager der Stadt", icon: "📦", area: 0 },
    { at: "D3", name: "Pflanzen-Labor", icon: "🧪", area: 0 },
    // rund um die Stadt
    { at: "A1", name: "Bauernhof", icon: "🚜", area: 0 },
    { at: "B1", name: "Acker", icon: "🥀", area: 0, stages: [{ after: 3, name: "Gewächshaus", icon: "🥬" }] },
    { at: "D1", name: "Quelle", icon: "⛲", area: 0 },
    { at: "E1", name: "Messpunkt", icon: "📍", area: 0, stages: [{ after: 7, name: "Messstation", icon: "🌡️" }] },
    { at: "F1", name: "Bergstation", icon: "⛰️", area: 0 },
    { at: "A2", name: "Fabrik", icon: "🏚️", area: 0, stages: [{ after: 1, name: "Fabrik", icon: "🏭" }] },
    { at: "B2", name: "Arbeiter-Lager", icon: "⛺", area: 0,
      stages: [{ after: 1, name: "Arbeiter-Siedlung", icon: "🏘️" }, { after: 3, name: "Arbeiter-Dorf", icon: "🏡" }] },
    { at: "C2", name: "Geschlossener Bauhof", icon: "🔒", area: 0, stages: [{ after: 1, name: "Bauhof", icon: "🧱" }] },
    { at: "D2", name: "Forst", icon: "🌲", area: 0 },
    { at: "E2", name: "Kaputte Brücke", icon: "🚧", area: 0, stages: [{ after: 7, name: "Brücke", icon: "🌉" }] },
    { at: "E3", name: "Wiese", icon: "🌼", area: 0, stages: [{ after: 8, name: "Schutzgebiet", icon: "🏞️" }] },
    { at: "A3", name: "Gärten", icon: "🥕", area: 0 },
    { at: "B3", name: "Krankenhaus", icon: "🏥", area: 0 },
    { at: "A4", name: "Sendemast", icon: "🗼", area: 0 },
    { at: "B4", name: "Schule", icon: "🎓", area: 0 },
    { at: "E4", name: "Rationslager", icon: "📦", area: 0, after: 4 },
    { at: "F4", name: "Flüchtlings-Lager", icon: "⛺", area: 0, stages: [{ after: 4, name: "Flüchtlings-Siedlung", icon: "🏘️" }] },
    { at: "A5", name: "Kompostplatz", icon: "🍂", area: 0, stages: [{ after: 5, name: "Biogasanlage", icon: "♨️" }] },
    { at: "B5", name: "Solarfläche", icon: "🏜️", area: 0, stages: [{ after: 5, name: "Solaranlage", icon: "☀️" }] },
    { at: "C5", name: "Recyclinganlage", icon: "♻️", area: 0 },
    { at: "D5", name: "Kläranlage", icon: "🚰", area: 0 },
    { at: "E5", name: "Ödland-Station", icon: "🛖", area: 0 },
    { at: "F5", name: "Alte Stadt", icon: "🏚️", area: 0, stages: [{ after: 10, name: "Hafen", icon: "⚓" }] },
    { at: "C6", name: "Windpark", icon: "🌀", area: 0, after: 5 },
    { at: "E6", name: "Windpark", icon: "🌀", area: 0, after: 5 },
    // ab Mission 9
    { at: "C1", name: "Schutzgebiet", icon: "🏞️", area: 1 },
    { at: "F2", name: "Schutzgebiet", icon: "🏞️", area: 1 },
    { at: "G1", name: "Schutzgebiet", icon: "🏞️", area: 1 },
    { at: "G4", name: "Wasserkraftwerk", icon: "💧", area: 1 },
    { at: "H4", name: "Neue Basis", icon: "🏠", area: 1 },
    { at: "H5", name: "Hafen-Baustelle", icon: "🏗️", area: 1, stages: [{ after: 11, name: "Hafen der neuen Stadt", icon: "⚓" }] },
    { at: "H3", name: "Container-Kolonie", icon: "🚛", area: 1,
      stages: [{ after: 11, name: "Kolonie-Siedlung", icon: "🏘️" }, { after: 13, name: "Kolonie-Dorf", icon: "🏡" }] },
    // ab Mission 11
    { at: "I3", name: "Marktplatz", icon: "🛒", area: 2 },
    { at: "J3", name: "Kräuterfeld", icon: "🌱", area: 2 },
    { at: "I4", name: "Rationslager", icon: "📦", area: 2 },
    { at: "J4", name: "Außenlager", icon: "📦", area: 2 },
    { at: "I5", name: "Trümmerfeld", icon: "🏚️", area: 2, stages: [{ after: 12, name: "Neue Recyclinganlage", icon: "♻️" }] },
    { at: "J5", name: "Wüsten-Station", icon: "🛖", area: 2 },
    { at: "I2", name: "Wasserstelle", icon: "🪣", area: 2 },
    { at: "J2", name: "Grenzland", icon: "🌾", area: 2 },
    { at: "J1", name: "Rebellen-Lager", icon: "⛺", area: 2, stages: [{ after: 16, name: "Rebellen-Siedlung", icon: "🏘️" }] },
  ],

  /* Hindernisse, die über mehrere Missionen liegen bleiben.
     from = ab dieser Mission sichtbar, until = in dieser Mission werden sie geräumt. */
  lastingObstacles: [
    { at: "A2", kind: "truemmer", from: 1,  until: 1 },
    { at: "D2", kind: "geroell",  from: 1,  until: 2 },
    { at: "I5", kind: "truemmer", from: 11, until: 12 },
    { at: "I2", kind: "truemmer", from: 11, until: 14 },
  ],

  obstacleNames: { truemmer: "Trümmer", geroell: "Geröll", muell: "Müll" },

  /* ---------- Umrechnen und Nachschlagen ---------- */

  /* "C4" → { x: 2, y: 3 } */
  toPosition(field) {
    return { x: this.columns.indexOf(field[0]), y: Number(field.slice(1)) - 1 };
  },

  /* 2, 3 → "C4" (außerhalb der Karte: "") */
  toField(x, y) {
    return this.isInside(x, y) ? this.columns[x] + (y + 1) : "";
  },

  isInside(x, y) {
    return x >= 0 && y >= 0 && x < this.columns.length && y < this.rows;
  },

  /* ---------- Stadtmauer ---------- */
  isInCity(field) { return this.city.fields.includes(field); },

  /* Steht zwischen diesen zwei Nachbarfeldern die Mauer? */
  hasWall(a, b) {
    return this.isInCity(a) !== this.isInCity(b) && !this.city.gates.includes(this.between(a, b));
  },

  /* Das Cluster, in dem ein Feld liegt */
  clusterOf(field) {
    const { x, y } = this.toPosition(field);
    const perRow = this.columns.length / this.clusterSize;
    return this.clusters[Math.floor(y / this.clusterSize) * perRow + Math.floor(x / this.clusterSize)];
  },

  /* Zustand eines Clusters zu Beginn dieser Mission: "ruined", "growing" oder "thriving" */
  clusterState({ missions = [] }, mission) {
    if (missions.length === 0) return "thriving";
    const done = missions.filter((nr) => nr < mission.nr).length;
    return done === 0 ? "ruined" : done < missions.length ? "growing" : "thriving";
  },

  /* Namen der Cluster auf der Karte, die durch diese Mission besser werden */
  improvedBy(mission) {
    const names = this.clusters
      .filter((cluster, index) => {
        const perRow = this.columns.length / this.clusterSize;
        const x = (index % perRow) * this.clusterSize;
        const y = Math.floor(index / perRow) * this.clusterSize;
        const isVisible = [0, 1].some((dx) => [0, 1].some((dy) => this.isInArea(x + dx, y + dy, mission.area)));
        return isVisible && (cluster.missions || []).includes(mission.nr);
      })
      .map((cluster) => cluster.name);
    return [...new Set(names)];
  },

  /* Der Abstand zwischen zwei Nachbarfeldern: "D2", "C2" → "C2|D2" ("" am Rand der Karte) */
  between(a, b) {
    if (!a || !b) return "";
    const [p, q] = [this.toPosition(a), this.toPosition(b)];
    return p.x < q.x || p.y < q.y ? `${a}|${b}` : `${b}|${a}`;
  },

  isLine(site) { return site.includes("|"); },

  /* "C2|D2" → ["C2", "D2"], "A2" → ["A2"] */
  fieldsOf(site) { return site.split("|"); },

  /* Für Texte: "C2|D2" → "Leitung zwischen C2 und D2", "A2" → "A2" */
  siteName(site) {
    return this.isLine(site) ? `Leitung zwischen ${this.fieldsOf(site).join(" und ")}` : site;
  },

  /* Leitungen zu Beginn dieser Mission: [{ at, kind, works }] */
  linesFor(mission) {
    return this.lines
      .map((line) => ({ ...line, works: (line.after < mission.nr || line.after === 0) && line.broken !== mission.nr }))
      .filter((line) => line.area <= mission.area && (line.works || !line.hidden))
      .flatMap(({ at, kind, works }) => at.map((site) => ({ at: site, kind, works })));
  },

  terrainAt(x, y) {
    return this.terrain[y * this.columns.length + x];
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
      .filter((place) => place.area <= mission.area && (!place.after || place.after < mission.nr))
      .map((place) => {
        const reached = (place.stages || []).filter((stage) => stage.after < mission.nr);
        return { ...place, ...reached[reached.length - 1] };
      });
  },

  placeAt(field, mission) {
    return this.placesFor(mission).find((place) => place.at === field);
  },
};
