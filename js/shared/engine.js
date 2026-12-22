/* Spiellogik ohne Oberfläche.
   Engine.createState() liefert den Spielzustand am Morgen,
   Engine.step() führt genau einen Befehl aus und verändert den Zustand.
   Das Programm läuft immer bis zum Ende: Scheitert ein Befehl, wird das nur gemeldet. */
const Engine = {

  directions: ["N", "E", "S", "W"],
  directionNames: { N: "Norden", E: "Osten", S: "Süden", W: "Westen" },
  /* Ein Schritt in jede Richtung: [Spalten, Zeilen] */
  offsets: { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] },

  /* ---------- Spielzustand ---------- */
  createState(rules) {
    const start = GameMap.toPosition(GameMap.start.at);
    return {
      x: start.x,
      y: start.y,
      facing: GameMap.start.facing,
      energy: rules.startEnergy,
      carry: { wasser: 0, pflanze: 0, metall: 0 },          // was der Roboter trägt
      obstacles: GameMap.obstacles.map((o) => ({ ...o })),  // was noch im Weg liegt
      repaired: [],                                         // reparierte Felder
      revealed: [],                                         // Scan-Funde: { at, kind }
      collectedAt: [],                                      // Felder, auf denen gesammelt wurde
      trail: [GameMap.start.at],                            // gefahrener Weg
    };
  },

  /* ---------- Einen Befehl ausführen ----------
     Ergebnis: { ok, msg, cost } */
  step(state, code, rules) {
    const cost = Rules.energyCost(code, rules);
    if (cost > state.energy) {
      return { ok: false, cost: 0, msg: `Zu wenig Energie (braucht ${cost}, übrig ${state.energy}). Befehl übersprungen.` };
    }
    state.energy -= cost;

    const [group, side] = code.split(".").map(Number);
    let result;
    if (group === 1) result = this.move(state, side);
    else if (group === 2) result = this.scan(state, side, rules);
    else if (group === 3) result = this.collect(state, side, rules);
    else if (group === 4) result = this.build(state, side);
    else result = this.fail("Unbekannter Befehl.");
    return { ...result, cost };
  },

  success(msg) { return { ok: true, msg }; },
  fail(msg) { return { ok: false, msg }; },

  /* ---------- Gruppe 1: Bewegung ---------- */
  move(state, side) {
    if (side === 2) return this.turn(state, -1, "Dreht nach links");
    if (side === 3) return this.turn(state, 1, "Dreht nach rechts");
    if (side === 5) return this.turn(state, 2, "Dreht sich um");
    if (side === 6) return this.returnToBase(state);
    return this.drive(state, side === 4 ? 2 : 1);
  },

  turn(state, quarterTurns, text) {
    const index = this.directions.indexOf(state.facing);
    state.facing = this.directions[(index + quarterTurns + 4) % 4];
    return this.success(`${text}, Blick nach ${this.directionNames[state.facing]}.`);
  },

  returnToBase(state) {
    const base = GameMap.toPosition(GameMap.start.at);
    state.x = base.x;
    state.y = base.y;
    state.facing = GameMap.start.facing;
    state.trail.push(GameMap.start.at);
    return this.success(`Fährt zurück zur Basis (${GameMap.start.at}).`);
  },

  drive(state, distance) {
    for (let moved = 0; moved < distance; moved++) {
      const front = this.fieldInFront(state);
      const problem = this.whyBlocked(state, front.x, front.y);
      if (problem) {
        return this.fail(`Weg blockiert: Vor dem Roboter liegt ${problem}. ` +
          `${moved ? `Nur ${moved} Feld gefahren, ` : ""}Roboter bleibt auf ${this.currentField(state)}.`);
      }
      state.x = front.x;
      state.y = front.y;
      state.trail.push(this.currentField(state));
    }
    const here = this.currentField(state);
    const station = GameMap.stationAt(here);
    return this.success(`Fährt ${distance === 2 ? "zwei Felder" : "ein Feld"} nach ` +
      `${this.directionNames[state.facing]} auf ${here}${station ? ` (${station.name})` : ""}.`);
  },

  /* Grund, warum ein Feld nicht befahrbar ist, oder null */
  whyBlocked(state, x, y) {
    if (!GameMap.isInside(x, y)) return "der Rand der Karte";
    const field = GameMap.toField(x, y);
    const terrain = GameMap.terrainAt(x, y);
    if ("BFM".includes(terrain)) return `${GameMap.terrainNames[terrain]} auf ${field}`;
    const obstacle = this.blockingObstacleAt(state, field);
    if (obstacle) return `${GameMap.obstacleNames[obstacle.kind]} auf ${field}`;
    return null;
  },

  /* ---------- Gruppe 2: Scannen ---------- */
  scan(state, side, rules) {
    const label = ["Wasser", "Pflanzen", "Tiere", "Menschen", "Material", "Energie"][side - 1];
    const kind = { 1: "wasser", 2: "pflanze", 4: "menschen", 5: "metall" }[side];
    if (!kind) return this.fail(`Scan nach ${label}: In dieser Mission gibt es das nicht. Nichts gefunden.`);

    const found = [];
    for (let y = 0; y < GameMap.size; y++) {
      for (let x = 0; x < GameMap.size; x++) {
        const distance = Math.abs(x - state.x) + Math.abs(y - state.y);
        if (distance <= rules.scanRadius && this.resourcesAt(x, y).includes(kind)) {
          found.push(GameMap.toField(x, y));
        }
      }
    }
    for (const at of found) {
      const known = state.revealed.some((r) => r.at === at && r.kind === kind);
      if (!known) state.revealed.push({ at, kind });
    }
    return found.length
      ? this.success(`Scan nach ${label}: gefunden auf ${found.join(", ")}.`)
      : this.fail(`Scan nach ${label}: Im Umkreis von ${rules.scanRadius} Feldern nichts gefunden.`);
  },

  /* Welche Ressourcen gibt es auf einem Feld? Das hängt von Gelände und Station ab. */
  resourcesAt(x, y) {
    const terrain = GameMap.terrainAt(x, y);
    const station = GameMap.stationAt(GameMap.toField(x, y));
    const type = station ? station.type : "";
    const nearWater = Object.values(this.offsets).some(([dx, dy]) =>
      GameMap.isInside(x + dx, y + dy) && "FM".includes(GameMap.terrainAt(x + dx, y + dy)));

    const resources = [];
    if (type === "wasser" || (nearWater && terrain !== "B")) resources.push("wasser");
    if (type === "pflanzen" || terrain === "W") resources.push("pflanze");
    if (type === "werkstatt") resources.push("metall");
    if (type === "siedlung" || terrain === "S") resources.push("menschen");
    return resources;
  },

  /* ---------- Gruppe 3: Sammeln ---------- */
  collect(state, side, rules) {
    if (side === 4) return this.clearObstacle(state);
    if (side === 5) return this.fail("Person retten: Hier ist niemand, der Hilfe braucht.");
    if (side === 6) return this.fail("Tier retten: Hier ist niemand, der Hilfe braucht.");

    const kind = { 1: "wasser", 2: "pflanze", 3: "metall" }[side];
    const label = { wasser: "Wasser", pflanze: "Pflanze", metall: "Metall (Baumaterial)" }[kind];
    const here = this.currentField(state);
    const load = Object.values(state.carry).reduce((sum, n) => sum + n, 0);

    if (load >= rules.carryMax) return this.fail(`Sammeln: Der Roboter trägt schon ${load} und kann nichts mehr aufnehmen.`);
    if (!this.resourcesAt(state.x, state.y).includes(kind)) return this.fail(`Sammeln: Auf ${here} gibt es kein ${label}.`);
    state.carry[kind]++;
    if (!state.collectedAt.includes(here)) state.collectedAt.push(here);
    return this.success(`Sammelt ${label} auf ${here}.`);
  },

  /* „Gegenstand bergen“ wirkt als einziger Befehl auf das Feld VOR dem Roboter. */
  clearObstacle(state) {
    const front = this.fieldInFront(state);
    const field = GameMap.toField(front.x, front.y);
    const obstacle = this.blockingObstacleAt(state, field);
    if (!obstacle) return this.fail(`Gegenstand bergen: Direkt vor dem Roboter (${field || "Rand"}) liegt nichts.`);
    state.obstacles = state.obstacles.filter((o) => o !== obstacle);
    return this.success(`Räumt ${GameMap.obstacleNames[obstacle.kind]} auf ${field} weg. Der Weg ist frei.`);
  },

  /* ---------- Gruppe 4: Bauen ---------- */
  build(state, side) {
    if (side !== 1) {
      const label = Commands.info(`4.${side}`).side.label;
      return this.fail(`${label}: Wird in dieser Mission nicht gebraucht. Nichts passiert.`);
    }
    const here = this.currentField(state);
    const bridge = state.obstacles.find((o) => o.at === here && o.kind === "bruecke");
    if (!bridge) return this.fail(`Reparieren: Auf ${here} ist nichts kaputt.`);
    if (state.carry.metall < 1) return this.fail("Reparieren: Für die Brücke fehlt Baumaterial. Erst Metall sammeln!");
    state.carry.metall--;
    state.obstacles = state.obstacles.filter((o) => o !== bridge);
    state.repaired.push(here);
    return this.success(`Repariert die Brücke auf ${here}. 1 Baumaterial verbraucht.`);
  },

  /* ---------- Hilfen ---------- */
  currentField(state) {
    return GameMap.toField(state.x, state.y);
  },

  fieldInFront(state) {
    const [dx, dy] = this.offsets[state.facing];
    return { x: state.x + dx, y: state.y + dy };
  },

  /* Alles außer der maroden Brücke versperrt den Weg. */
  blockingObstacleAt(state, field) {
    return state.obstacles.find((o) => o.at === field && o.kind !== "bruecke");
  },
};
