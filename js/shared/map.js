/* Weltkarte: Gelände, Kartenausschnitte der Kapitel und Orte.
   12 × 12 Felder, Spalten A–L, Zeilen 1–12, Norden ist oben.
   Ein Feld heißt nach Spalte und Zeile, zum Beispiel "G6". */
const GameMap = {

  size: 12,
  columns: "ABCDEFGHIJKL",

  /* Die Karte wächst: Jedes Kapitel zeigt diesen Ausschnitt (linkes oberes und rechtes unteres Feld). */
  chapters: [
    { nr: 0, title: "Tutorial", from: "A4", to: "G10", bases: ["D6"] },
    { nr: 1, title: "Eigene Stadt und Umland aufbauen", from: "A4", to: "G10", bases: ["D6"] },
    { nr: 2, title: "Katastrophenschutz", from: "A3", to: "I11", bases: ["D6"] },
    { nr: 3, title: "Neue Stadt und Umland aufbauen", from: "A2", to: "L11", bases: ["K7"] },
    { nr: 4, title: "Frieden mit den Rebellen schließen", from: "A2", to: "L11", bases: ["K7", "D6"] },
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

  /* Orte. chapter = ab diesem Kapitel auf der Karte.
     stages = der Ort verändert sich, sobald die Mission mit dieser Nummer gelöst ist. */
  places: [
    { at: "D6",  name: "Basis", icon: "🏠", chapter: 0 },
    { at: "E6",  name: "Reparatur-Station", icon: "🔧", chapter: 0 },
    { at: "B6",  name: "Forschungszentrum", icon: "🔬", chapter: 0 },
    { at: "A6",  name: "Pflanzen-Labor", icon: "🧪", chapter: 0 },
    { at: "A8",  name: "Schule", icon: "🎓", chapter: 0 },
    { at: "C8",  name: "Krankenhaus", icon: "🏥", chapter: 0 },
    { at: "A9",  name: "Sendemast", icon: "🗼", chapter: 0 },
    { at: "C9",  name: "Recyclinganlage", icon: "♻️", chapter: 0 },
    { at: "A10", name: "Kläranlage", icon: "🚰", chapter: 0 },
    { at: "G5",  name: "Arbeiter-Lager", icon: "⛺", chapter: 0,
      stages: [{ after: 1, name: "Arbeiter-Siedlung", icon: "🏘️" }, { after: 4, name: "Arbeiter-Dorf", icon: "🏡" }] },
    { at: "F5",  name: "Gärten", icon: "🥀", chapter: 0, stages: [{ after: 4, name: "Gärten", icon: "🥕" }] },
    { at: "F6",  name: "Fabrik", icon: "🏚️", chapter: 0, stages: [{ after: 1, name: "Fabrik", icon: "🏭" }] },
    { at: "G6",  name: "Bauhof", icon: "🧱", chapter: 0 },
    { at: "G8",  name: "Flüchtlings-Lager", icon: "⛺", chapter: 0,
      stages: [{ after: 5, name: "Flüchtlings-Siedlung", icon: "🏘️" }] },
    { at: "G7",  name: "Brunnen", icon: "🪣", chapter: 0, stages: [{ after: 2, name: "Brunnen", icon: "⛲" }] },
    { at: "F8",  name: "Rationslager", icon: "📦", chapter: 0 },
    { at: "F7",  name: "Solarfläche", icon: "🏜️", chapter: 0, stages: [{ after: 3, name: "Solaranlage", icon: "☀️" }] },
    { at: "E4",  name: "Wasserleitung", icon: "〰️", chapter: 0 },
    { at: "E5",  name: "Wasserleitung", icon: "〰️", chapter: 0 },
    { at: "E3",  name: "Forst", icon: "🌲", chapter: 2 },
    { at: "G3",  name: "Brücke", icon: "🌉", chapter: 2 },
    { at: "I3",  name: "Mess-Station", icon: "📍", chapter: 2, stages: [{ after: 7, name: "Mess-Station", icon: "🌡️" }] },
    { at: "I5",  name: "Wasserkraftwerk", icon: "💧", chapter: 2 },
    { at: "B3",  name: "Bauernhof", icon: "🚜", chapter: 2 },
    { at: "G9",  name: "Ödland-Station", icon: "🛖", chapter: 2 },
    { at: "I10", name: "Alte-Stadt-Überreste", icon: "🏚️", chapter: 2 },
    { at: "H10", name: "Hafenplatz", icon: "📍", chapter: 2, stages: [{ after: 10, name: "Hafen", icon: "⚓" }] },
    { at: "C4",  name: "Schutzgebiet", icon: "🏞️", chapter: 2 },
    { at: "D4",  name: "Schutzgebiet", icon: "🏞️", chapter: 2 },
    { at: "K7",  name: "Neue Basis", icon: "🏠", chapter: 3 },
    { at: "K6",  name: "Container-Kolonie", icon: "🚛", chapter: 3,
      stages: [{ after: 12, name: "Kolonie-Siedlung", icon: "🏘️" }, { after: 13, name: "Kolonie-Dorf", icon: "🏡" }] },
    { at: "J8",  name: "Hafen", icon: "⚓", chapter: 3 },
    { at: "K8",  name: "Platz", icon: "🌿", chapter: 3 },
    { at: "L8",  name: "Stadtrand", icon: "📦", chapter: 3 },
    { at: "K9",  name: "Drittes Lager", icon: "📦", chapter: 3 },
    { at: "L7",  name: "Trümmerfeld", icon: "🏚️", chapter: 3, stages: [{ after: 12, name: "Recyclinganlage", icon: "♻️" }] },
    { at: "L9",  name: "Wüsten-Station", icon: "🛖", chapter: 3 },
    { at: "L3",  name: "Rebellen-Lager", icon: "⛺", chapter: 3, stages: [{ after: 16, name: "Rebellen-Siedlung", icon: "🏘️" }] },
    { at: "I2",  name: "Quelle", icon: "⛲", chapter: 3 },
    { at: "K10", name: "Alte Stadt", icon: "🏚️", chapter: 3 },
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

  terrainAt(x, y) {
    return this.terrain[y * this.size + x];
  },

  /* Liegt das Feld auf dem Kartenausschnitt dieses Kapitels? */
  isInChapter(x, y, chapterNr) {
    const { from, to } = this.chapters[chapterNr];
    const start = this.toPosition(from);
    const end = this.toPosition(to);
    return x >= start.x && x <= end.x && y >= start.y && y <= end.y;
  },

  /* Orte so, wie sie zu Beginn dieser Mission aussehen */
  placesFor(mission) {
    return this.places
      .filter((place) => place.chapter <= mission.chapter)
      .map((place) => {
        const reached = (place.stages || []).filter((stage) => stage.after < mission.nr);
        return { ...place, ...reached[reached.length - 1] };
      });
  },

  placeAt(field, mission) {
    return this.placesFor(mission).find((place) => place.at === field);
  },
};
