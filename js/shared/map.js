/* Weltkarte: Gelände, Stationen, Hindernisse und Startfeld.
   12 × 12 Felder, Spalten A–L, Zeilen 1–12, Norden ist oben.
   Ein Feld heißt nach Spalte und Zeile, zum Beispiel "G6". */
const GameMap = {

  size: 12,
  columns: "ABCDEFGHIJKL",

  /* Startfeld und Blickrichtung (N, E, S oder W). */
  start: { at: "D6", facing: "E" },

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

  /* Stationen und Orte. "type" bestimmt, was man dort sammeln kann (siehe engine.js). */
  stations: [
    { at: "D6", name: "Basis",                 type: "basis" },
    { at: "E6", name: "Reparatur-Station",     type: "werkstatt" },
    { at: "E4", name: "Wald-Station",          type: "pflanzen" },
    { at: "J6", name: "Wasser-Station",        type: "wasser" },
    { at: "I1", name: "Bergstation",           type: "werkstatt" },
    { at: "G9", name: "Ödland-Station",        type: "werkstatt" },
    { at: "L9", name: "Wüsten-Station",        type: "werkstatt" },
    { at: "B6", name: "Forschungszentrum",     type: "wissen" },
    { at: "A6", name: "Pflanzen-Labor",        type: "pflanzen" },
    { at: "B3", name: "Bauernhof",             type: "pflanzen" },
    { at: "L3", name: "Lager",                 type: "werkstatt" },
    { at: "G5", name: "Siedlung Arbeiter",     type: "siedlung" },
    { at: "I5", name: "Wasserkraftwerk",       type: "wasser" },
    { at: "F6", name: "Fabrik",                type: "werkstatt" },
    { at: "G6", name: "Bauhof",                type: "werkstatt" },
    { at: "K6", name: "Siedlung",              type: "siedlung" },
    { at: "H7", name: "Flüchtlingslager",      type: "siedlung" },
    { at: "K7", name: "Container",             type: "werkstatt" },
    { at: "A8", name: "Schule",                type: "wissen" },
    { at: "B8", name: "Sichere Stadt",         type: "siedlung" },
    { at: "C8", name: "Krankenhaus",           type: "siedlung" },
    { at: "K8", name: "Kolonie",               type: "siedlung" },
    { at: "C9", name: "Recyclinganlage",       type: "werkstatt" },
    { at: "D9", name: "Solaranlage",           type: "treffpunkt" },
    { at: "A10", name: "Kläranlage",           type: "wasser" },
    { at: "I10", name: "Alte-Stadt-Überreste", type: "siedlung" },
    { at: "K10", name: "Alte Stadt",           type: "siedlung" },
  ],

  /* Hindernisse. Sie blockieren das Feld, bis sie geräumt sind.
     Ausnahme: Die marode Brücke ist befahrbar und wird repariert. */
  obstacles: [
    { at: "A3", kind: "truemmer" }, { at: "I2", kind: "truemmer" },
    { at: "E3", kind: "geroell" },  { at: "K3", kind: "geroell" },
    { at: "G3", kind: "bruecke" },
    { at: "H6", kind: "muell" },    { at: "L6", kind: "muell" },
    { at: "I9", kind: "muell" },    { at: "L7", kind: "truemmer" },
    { at: "G10", kind: "truemmer" },
    { at: "B11", kind: "plastik" }, { at: "E11", kind: "plastik" }, { at: "H11", kind: "plastik" },
  ],

  obstacleNames: {
    truemmer: "Trümmer", geroell: "Geröll", muell: "Müll", plastik: "Plastikmüll", bruecke: "marode Brücke",
  },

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

  stationAt(field) {
    return this.stations.find((station) => station.at === field);
  },
};
