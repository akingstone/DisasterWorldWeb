/* Weltkarte in 2D zeichnen (SVG). Liest nur den Spielzustand und ändert ihn nie.
   Eine 3D-Karte kann später dieselben Funktionen anbieten:
   drawMap(), drawState(), showFocus() und hideFocus(). */
const MapView = {

  margin: 28,   // Rand für die Beschriftung
  cell: 60,     // Kantenlänge eines Feldes (auf dem Brett 2 cm)
  gap: 15,      // Abstand zwischen den Feldern für Leitungen (auf dem Brett 0,5 cm)
  angles: [],   // aktuelle Drehung je Roboter

  /* Kleines Zeichen für das Gelände oben rechts im Feld. Die Farben stehen in world-look.js */
  glyphs: { B: "▲", G: "″", W: "♣", E: "·", S: "▪", F: "≈", M: "≈" },
  obstacleIcons: { truemmer: "🧱", geroell: "🪨", muell: "🗑️" },

  /* Kurze Namen, damit sie in ein Feld passen */
  shortNames: {
    "Forschungszentrum": "Forschung", "Pflanzen-Labor": "Labor", "Krankenhaus": "Klinik", "Gewächshaus": "Gewächsh.",
    "Recyclinganlage": "Recycling", "Arbeiter-Lager": "Arbeiter", "Arbeiter-Siedlung": "Arbeiter", "Arbeiter-Dorf": "Arbeiter",
    "Flüchtlings-Lager": "Flüchtlinge", "Flüchtlings-Siedlung": "Flüchtlinge",
    "Solarfläche": "Solar", "Solaranlage": "Solar", "Rationslager": "Rationen", "Rationslager der Stadt": "Rationen",
    "Geschlossener Bauhof": "Bauhof zu", "Biogasanlage": "Biogas", "Kompostplatz": "Kompost", "Kaputte Brücke": "Brücke",
    "Hafen-Baustelle": "Baustelle", "Hafen der neuen Stadt": "Hafen", "Neue Recyclinganlage": "Recycling",
    "Wasserkraftwerk": "Wasserkraft", "Ödland-Station": "Ödland-St.", "Container-Kolonie": "Kolonie",
    "Kolonie-Siedlung": "Kolonie", "Kolonie-Dorf": "Kolonie", "Trümmerfeld": "Trümmer",
    "Wüsten-Station": "Wüsten-St.", "Rebellen-Lager": "Rebellen", "Rebellen-Siedlung": "Rebellen", "Schutzgebiet": "Schutzgeb.",
  },

  /* ---------- Umrechnen: Feld → Bildpunkte ---------- */
  left(x) { return this.margin + (x - this.start.x) * (this.cell + this.gap); },
  top(y) { return this.margin + (y - this.start.y) * (this.cell + this.gap); },

  /* Mittelpunkt eines Feldes ("C4") oder einer Leitung ("C2|D2"), optional verschoben */
  spot(site, dx = 0, dy = 0) {
    const fields = GameMap.fieldsOf(site).map((field) => GameMap.toPosition(field));
    const middle = (numbers) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length + this.cell / 2;
    return { x: middle(fields.map(({ x }) => this.left(x))) + dx, y: middle(fields.map(({ y }) => this.top(y))) + dy };
  },

  /* Rechteck um ein Feld oder um den Abstand zwischen zwei Feldern. inset = so viel kleiner */
  box(site, inset = 0) {
    const { x, y } = this.spot(site);
    const [width, height] = this.isUpright(site) ? [this.gap + 10, this.cell]
      : GameMap.isLine(site) ? [this.cell, this.gap + 10] : [this.cell - 2 * inset, this.cell - 2 * inset];
    return { x: x - width / 2, y: y - height / 2, width, height };
  },

  /* Verläuft die Leitung von Norden nach Süden? Dann liegen ihre Felder nebeneinander. */
  isUpright(site) {
    const [a, b] = GameMap.fieldsOf(site);
    return Boolean(b) && a[0] !== b[0];
  },

  /* ---------- Feste Teile, einmal je Mission gezeichnet ---------- */
  drawMap() {
    const map = $("map");
    const { from, to } = GameMap.areas[Game.mission().area];
    this.start = GameMap.toPosition(from);
    this.end = GameMap.toPosition(to);
    const width = this.left(this.end.x) + this.cell + 8;
    const height = this.top(this.end.y) + this.cell + 8;
    map.innerHTML = "";
    map.setAttribute("viewBox", `0 0 ${width} ${height}`);
    this.worldLayer = createElement("g", {}, map);
    this.worldIsBetter = null;
    this.changingLayer = createElement("g", {}, map);
    this.focus = createElement("rect", { class: "focus", visibility: "hidden" }, map);
    this.robotLayer = createElement("g", {}, map);
    this.angles = [];
    this.robots = Game.state.robots.map((robot) => this.createRobot(robot));
  },

  /* Cluster, Gelände, Orte und Leitungen. Ist die Mission geschafft, sieht man sofort die verbesserte Welt,
     also die Karte, wie sie zu Beginn der nächsten Mission aussieht (nr knapp über dieser Mission). */
  drawWorld(state) {
    const mission = Game.mission();
    const isBetter = state.status === "won" && mission.nr > 0;
    if (this.worldIsBetter === isBetter) return;
    this.worldIsBetter = isBetter;
    this.world = isBetter ? { ...mission, nr: mission.nr + 0.1 } : mission;
    this.worldLayer.innerHTML = "";
    this.drawClusters(this.worldLayer);
    this.drawTerrain(this.worldLayer);
    this.drawPlaces(this.worldLayer);
    for (const { at, kind, works } of GameMap.linesFor(this.world)) this.drawLine(at, kind, works, this.worldLayer);
    this.drawCity(this.worldLayer);
  },

  /* Zustand des Clusters, in dem dieses Feld liegt. Alle 4 Felder sehen gleich aus. */
  lookOf(field) { return GameMap.clusterState(GameMap.clusterOf(field), this.world); },

  /* Je 2 × 2 Felder liegen auf einer gemeinsamen Platte */
  drawClusters(map) {
    const size = GameMap.clusterSize;
    const edge = 5;
    for (let x = this.start.x - this.start.x % size; x <= this.end.x; x += size) {
      for (let y = this.start.y - this.start.y % size; y <= this.end.y; y += size) {
        const [x1, y1] = [Math.max(x, this.start.x), Math.max(y, this.start.y)];
        const [x2, y2] = [Math.min(x + size - 1, this.end.x), Math.min(y + size - 1, this.end.y)];
        const look = this.lookOf(GameMap.toField(x, y));
        createElement("rect", {
          x: this.left(x1) - edge, y: this.top(y1) - edge, rx: 9, fill: WorldLook.colors[look].gap, class: `cluster ${look}`,
          width: this.left(x2) - this.left(x1) + this.cell + 2 * edge, height: this.top(y2) - this.top(y1) + this.cell + 2 * edge,
        }, map);
      }
    }
  },

  /* Die sichere Stadt: Schutzkuppel, Mauer und Tore, siehe GameMap.city */
  drawCity(map) {
    const { fields, gates } = GameMap.city;
    const group = createElement("g", { class: "city" }, map);
    for (const field of fields) createElement("rect", { ...this.box(field, -this.gap / 2), class: "dome" }, group);
    for (const field of fields) {
      for (const facing of Engine.directions) {
        const next = Engine.nextField({ at: field, facing });
        if (next && GameMap.hasWall(field, next)) this.drawWall(GameMap.between(field, next), "wall", "Stadtmauer", group);
      }
    }
    for (const gate of gates) this.drawWall(gate, "gate", `Tor zwischen ${GameMap.fieldsOf(gate).join(" und ")}, offen für Roboter`, group);
  },

  /* Ein Stück Mauer oder ein Tor, so lang wie ein Feld mit dem Abstand an beiden Enden */
  drawWall(site, className, title, parent) {
    const { x, y } = this.spot(site);
    const half = (this.cell + this.gap) / 2;
    const [dx, dy] = this.isUpright(site) ? [0, half] : [half, 0];
    const line = createElement("line", { x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy, class: className }, parent);
    createElement("title", { text: title }, line);
  },

  /* Ein Stück Leitung im Abstand zwischen zwei Feldern. works = false: trocken oder ohne Strom */
  drawLine(site, kind, works, parent) {
    const { x, y } = this.spot(site);
    const half = (this.cell + this.gap) / 2;
    const [dx, dy] = this.isUpright(site) ? [0, half] : [half, 0];
    const ends = { x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy };
    const group = createElement("g", { class: `line ${kind}${works ? "" : " off"}` }, parent);
    createElement("line", { ...ends, class: "line-edge" }, group);
    createElement("line", { ...ends, class: "line-core" }, group);
    createElement("title", { text: `${GameMap.lineNames[kind]} zwischen ${GameMap.fieldsOf(site).join(" und ")}${works ? "" : " (außer Betrieb)"}` }, group);
  },

  drawTerrain(map) {
    for (let x = this.start.x; x <= this.end.x; x++) {
      createElement("text", { x: this.left(x) + this.cell / 2, y: this.margin - 11, class: "axis", text: GameMap.columns[x] }, map);
    }
    for (let y = this.start.y; y <= this.end.y; y++) {
      createElement("text", { x: this.margin - 15, y: this.top(y) + this.cell / 2 + 5, class: "axis", text: y + 1 }, map);
      for (let x = this.start.x; x <= this.end.x; x++) this.drawTile(map, x, y);
    }
  },

  drawTile(map, x, y) {
    const terrain = GameMap.terrainAt(x, y);
    const field = GameMap.toField(x, y);
    const look = this.lookOf(field);
    const place = GameMap.placesFor(this.world).find(({ at }) => at === field);
    const tile = createElement("g", {}, map);
    const area = { left: this.left(x), top: this.top(y), cell: this.cell, terrain, nr: y * GameMap.columns.length + x };
    createElement("rect", { x: area.left, y: area.top, width: this.cell, height: this.cell, rx: 4, fill: WorldLook.colors[look][terrain] }, tile);
    if (look === "ruined") WorldLook.drawDamage(tile, area);
    if (look === "thriving") WorldLook.drawLife(tile, area, Boolean(place));
    else createElement("text", { x: area.left + this.cell - 9, y: area.top + 14, class: "glyph", text: this.glyphs[terrain] }, tile);
    createElement("title", { text: `${field} · ${GameMap.terrainNames[terrain]} · Cluster „${GameMap.clusterOf(field).name}“ (${GameMap.clusterStates[look]})` }, tile);
    if (Game.settings.grid) createElement("text", { x: area.left + 3, y: area.top + 11, class: "cellname", text: field }, tile);
  },

  drawPlaces(map) {
    const { bases } = GameMap.areas[Game.mission().area];
    for (const place of GameMap.placesFor(this.world)) {
      const { x, y } = GameMap.toPosition(place.at);
      if (!GameMap.isInArea(x, y, Game.mission().area)) continue;
      const center = this.spot(place.at);
      const group = createElement("g", {}, map);
      if (bases.includes(place.at)) this.drawFrame(place.at, "base-frame", group);
      const look = this.lookOf(place.at);
      const icon = WorldLook.icons[place.at]?.[look] || place.icon;
      createElement("text", { x: center.x, y: center.y + 7, class: `st-icon ${look}`, text: icon }, group);
      createElement("text", { x: center.x, y: this.top(y) + this.cell - 4, class: "st-label", text: this.shortNames[place.name] || place.name }, group);
      createElement("title", { text: `${place.at} · ${place.name}` }, group);
    }
  },

  createRobot(robot) {
    const hero = Heroes[robot.hero];
    const group = createElement("g", { class: "robot" }, this.robotLayer);
    const turning = createElement("g", { class: "robot-turning" }, group);
    createElement("circle", { r: 15, class: "robot-body", fill: hero.color }, turning);
    createElement("polygon", { points: "0,-23 8,-11 -8,-11", class: "robot-nose", fill: hero.color }, turning);
    createElement("text", { y: 5, class: "robot-letter", text: hero.name[0] }, group);
    const load = createElement("text", { x: 14, y: -10, class: "robot-load" }, group);
    createElement("title", { text: hero.name }, group);
    return { group, turning, load };
  },

  /* ---------- Teile, die sich im Spiel ändern ---------- */
  drawState(state, animate = true) {
    this.drawWorld(state);
    this.changingLayer.innerHTML = "";
    this.drawGaze(state, Game.robot());
    this.drawBuilds(state);
    for (const obstacle of state.obstacles) this.drawObstacle(obstacle);
    for (const marker of state.markers) this.drawMarker(marker);
    this.drawPiles(state);
    this.drawDisaster(state);
    this.drawTrail(Game.robot());
    state.robots.forEach((robot) => this.placeRobot(robot, animate));
  },

  /* Blickrichtung des gewählten Roboters: Das Feld vor ihm ist gelb, der Pfeil zeigt über den Abstand dorthin. */
  drawGaze(state, robot) {
    const front = Engine.fieldInFront(robot);
    if (!front || state.status !== "playing") return;
    const { x, y } = GameMap.toPosition(front);
    if (!GameMap.isInArea(x, y, Game.mission().area)) return;
    const [dx, dy] = Engine.offsets[robot.facing];
    const middle = this.spot(GameMap.between(robot.at, front));
    createElement("rect", { ...this.box(front), class: "gaze" }, this.changingLayer);
    const points = [[8, 0], [-6, 9], [-6, -9]].map(([ahead, side]) => `${middle.x + ahead * dx - side * dy},${middle.y + ahead * dy + side * dx}`);
    createElement("polygon", { points: points.join(" "), class: "gaze-arrow" }, this.changingLayer);
  },

  /* Baustellen: gestrichelt = noch zu tun, grün = fertig */
  drawBuilds(state) {
    for (const option of state.builds) {
      if (option.marker) continue;
      for (const field of option.at) {
        const done = state.built.filter((b) => b.id === option.id && (!option.oncePerField || b.at === field));
        const isDone = done.length >= (option.oncePerField ? 1 : option.max || 1);
        if (option.id === "zusage") continue;
        this.drawFrame(field, isDone ? "site-done" : "site-open", this.changingLayer);
      }
    }
    for (const { id, at } of state.built) {
      const { line } = state.builds.find((option) => option.id === id);
      if (line) this.drawLine(at, line, true, this.changingLayer);
      if (id === "baum" || id === "natur") this.drawBadge(at, 0, -4, id === "natur" ? "🌿" : "🌳");
      if (id === "deich" || id === "wall") this.drawBadge(at, 0, -4, "🧱");
    }
  },

  drawObstacle(obstacle) {
    const { x, y } = this.spot(obstacle.at);
    const group = createElement("g", {}, this.changingLayer);
    createElement("circle", { cx: x, cy: y, r: 20, class: "ob-disc" }, group);
    createElement("text", { x, y: y + 7, class: "ob-icon", text: this.obstacleIcons[obstacle.kind] }, group);
    createElement("title", { text: `${obstacle.at} · ${GameMap.obstacleNames[obstacle.kind]}` }, group);
  },

  /* Felder, die heute wegen einer Katastrophe gesperrt sind */
  drawDisaster({ disaster }) {
    if (!disaster) return;
    const { name, icon } = Disasters.byId(disaster.id);
    for (const field of disaster.at) {
      const { x, y } = this.spot(field);
      const group = createElement("g", { class: `disaster ${disaster.id}` }, this.changingLayer);
      createElement("rect", { ...this.box(field, -3), rx: 7 }, group);
      createElement("text", { x, y: y + 6, text: icon }, group);
      createElement("text", { x, y: y + 24, class: "disaster-label", text: "gesperrt" }, group);
      createElement("title", { text: `${field} · ${name}, heute gesperrt` }, group);
    }
  },

  /* Verdeckte Marker zeigen ein Fragezeichen, erledigte einen Haken */
  drawMarker(marker) {
    const isDone = marker.open && (!marker.hit || !marker.amount);
    const needsScan = marker.amount === undefined && marker.hit && !marker.scanned;
    let icon = Findings[marker.kind].icon;
    if (!marker.open || needsScan) icon = "?";
    else if (marker.kind !== "koralle" && isDone) icon = "✓";
    const side = GameMap.isLine(marker.at) ? 0 : ["wasser", "mensch"].includes(marker.what) ? 18 : -18;
    this.drawBadge(marker.at, side, side && 6, icon, marker.amount > 1 && marker.open ? marker.amount : "", "marker");
  },

  /* Gefundene und abgeladene Dinge */
  drawPiles(state) {
    const piles = {};
    const add = (at, kind, amount) => {
      if (!amount) return;
      piles[at] = piles[at] || [];
      const same = piles[at].find((p) => p.kind === kind);
      if (same) same.amount += amount;
      else piles[at].push({ kind, amount });
    };
    for (const item of state.items) add(item.at, item.kind, 1);
    for (const [key, robots] of Object.entries(state.placed)) add(...key.split(":"), robots.length);
    for (const [at, things] of Object.entries(piles)) {
      things.forEach(({ kind, amount }, index) => this.drawBadge(at, 18 - index * 20, -16, Things[kind].icon, amount > 1 ? amount : "", "pile"));
    }
  },

  drawBadge(field, dx, dy, icon, number = "", className = "badge-disc") {
    const { x, y } = this.spot(field, dx, dy);
    createElement("circle", { cx: x, cy: y, r: 10, class: className }, this.changingLayer);
    createElement("text", { x, y: y + 4.5, class: "badge-icon", text: icon }, this.changingLayer);
    if (number) createElement("text", { x: x + 9, y: y - 5, class: "badge-number", text: number }, this.changingLayer);
  },

  drawFrame(field, className, parent) {
    createElement("rect", { ...this.box(field, 3), rx: 8, class: className }, parent);
  },

  drawTrail(robot) {
    if (robot.trail.length < 2) return;
    const points = robot.trail.map((field) => {
      const { x, y } = this.spot(field);
      return `${x},${y}`;
    });
    createElement("polyline", { points: points.join(" "), class: "trail", stroke: Heroes[robot.hero].color }, this.changingLayer);
  },

  /* ---------- Roboter ---------- */
  placeRobot(robot, animate) {
    const { group, turning, load } = this.robots[robot.id];
    const transition = animate ? `transform ${Math.min(Game.settings.speed * 0.7, 600)}ms ease` : "none";
    group.style.transition = transition;
    turning.style.transition = transition;

    // Stehen mehrere Roboter auf einem Feld, rücken sie auseinander
    const here = Game.state.robots.filter((r) => r.at === robot.at);
    const place = here.indexOf(robot);
    const angle = (place / here.length) * 2 * Math.PI;
    const distance = here.length > 1 ? 14 : 0;
    const { x, y } = this.spot(robot.at, Math.cos(angle) * distance, Math.sin(angle) * distance);
    group.style.transform = `translate(${x}px, ${y}px) scale(${here.length > 1 ? 0.75 : 1})`;

    // immer den kürzeren Weg drehen, also von 270° nach 0° über 360°
    const target = { N: 0, E: 90, S: 180, W: 270 }[robot.facing];
    const before = this.angles[robot.id] === undefined ? target : this.angles[robot.id];
    this.angles[robot.id] = before + ((target - before) % 360 + 540) % 360 - 180;
    turning.style.transform = `rotate(${this.angles[robot.id]}deg)`;

    load.textContent = robot.load.map((kind) => Things[kind].icon).join("");
    group.classList.toggle("active", robot.id === Game.active);
    group.classList.toggle("moved", robot.moved);
  },

  /* Gelber Rahmen um das Feld oder die Leitung, wo der Befehl wirkt */
  showFocus(site) {
    for (const [key, value] of Object.entries(this.box(site))) this.focus.setAttribute(key, value);
    this.focus.setAttribute("visibility", "visible");
  },

  hideFocus() {
    if (this.focus) this.focus.setAttribute("visibility", "hidden");
  },
};
