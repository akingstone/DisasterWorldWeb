/* Weltkarte in 2D zeichnen (SVG). Liest nur den Spielzustand und ändert ihn nie.
   Eine 3D-Karte kann später dieselben Funktionen anbieten:
   drawMap(), drawState(), showFocus() und hideFocus(). */
const MapView = {

  margin: 34,   // Rand für die Beschriftung
  cell: 60,     // Kantenlänge eines Feldes
  angles: [],   // aktuelle Drehung je Roboter

  terrainStyle: {
    B: { fill: "#9a958e", glyph: "▲", glyphColor: "#6f6a64" },
    W: { fill: "#8fbd7a", glyph: "♣", glyphColor: "#5a8f47" },
    E: { fill: "#e3c693", glyph: "·", glyphColor: "#b8945c" },
    S: { fill: "#cdd3da", glyph: "▪", glyphColor: "#9aa3ad" },
    F: { fill: "#5ea6d8", glyph: "≈", glyphColor: "#3f86bb" },
    M: { fill: "#3f7db5", glyph: "≈", glyphColor: "#2d6599" },
  },
  obstacleIcons: { truemmer: "🧱", geroell: "🪨", muell: "🗑️" },

  /* Kurze Namen, damit sie in ein Feld passen */
  shortNames: {
    "Reparatur-Station": "Reparatur", "Forschungszentrum": "Forschung", "Pflanzen-Labor": "Labor", "Krankenhaus": "Klinik",
    "Recyclinganlage": "Recycling", "Arbeiter-Lager": "Arbeiter", "Arbeiter-Siedlung": "Arbeiter", "Arbeiter-Dorf": "Arbeiter",
    "Flüchtlings-Lager": "Flüchtlinge", "Flüchtlings-Siedlung": "Flüchtlinge", "Wasserleitung": "Leitung", "Mess-Station": "Messstation",
    "Wasserkraftwerk": "Wasserkraft", "Ödland-Station": "Ödland-St.", "Alte-Stadt-Überreste": "Ruinen", "Container-Kolonie": "Kolonie",
    "Kolonie-Siedlung": "Kolonie", "Kolonie-Dorf": "Kolonie", "Drittes Lager": "3. Lager", "Trümmerfeld": "Trümmer",
    "Wüsten-Station": "Wüsten-St.", "Rebellen-Lager": "Rebellen", "Rebellen-Siedlung": "Rebellen", "Schutzgebiet": "Schutzgeb.",
  },

  /* ---------- Umrechnen: Feld → Bildpunkte ---------- */
  left(x) { return this.margin + (x - this.start.x) * this.cell; },
  top(y) { return this.margin + (y - this.start.y) * this.cell; },

  /* Mittelpunkt eines Feldes, optional verschoben */
  spot(field, dx = 0, dy = 0) {
    const { x, y } = GameMap.toPosition(field);
    return { x: this.left(x) + this.cell / 2 + dx, y: this.top(y) + this.cell / 2 + dy };
  },

  /* ---------- Feste Teile, einmal je Mission gezeichnet ---------- */
  drawMap() {
    const map = $("map");
    const { from, to } = GameMap.areas[Game.mission().area];
    this.start = GameMap.toPosition(from);
    this.end = GameMap.toPosition(to);
    const width = this.left(this.end.x + 1) + 8;
    const height = this.top(this.end.y + 1) + 8;
    map.innerHTML = "";
    map.setAttribute("viewBox", `0 0 ${width} ${height}`);
    this.drawTerrain(map);
    this.drawPlaces(map);
    this.changingLayer = createElement("g", {}, map);
    this.focus = createElement("rect", { width: this.cell, height: this.cell, class: "focus", visibility: "hidden" }, map);
    this.robotLayer = createElement("g", {}, map);
    this.angles = [];
    this.robots = Game.state.robots.map((robot) => this.createRobot(robot));
  },

  drawTerrain(map) {
    for (let x = this.start.x; x <= this.end.x; x++) {
      createElement("text", { x: this.left(x) + this.cell / 2, y: this.margin - 10, class: "axis", text: GameMap.columns[x] }, map);
    }
    for (let y = this.start.y; y <= this.end.y; y++) {
      createElement("text", { x: this.margin - 16, y: this.top(y) + this.cell / 2 + 5, class: "axis", text: y + 1 }, map);
      for (let x = this.start.x; x <= this.end.x; x++) this.drawTile(map, x, y);
    }
  },

  drawTile(map, x, y) {
    const terrain = GameMap.terrainAt(x, y);
    const style = this.terrainStyle[terrain];
    const field = GameMap.toField(x, y);
    const tile = createElement("g", {}, map);
    createElement("rect", {
      x: this.left(x), y: this.top(y), width: this.cell, height: this.cell,
      fill: style.fill, stroke: "#ffffff", "stroke-width": 1.5,
    }, tile);
    createElement("text", { x: this.left(x) + this.cell - 9, y: this.top(y) + 14, class: "glyph", fill: style.glyphColor, text: style.glyph }, tile);
    createElement("title", { text: `${field} · ${GameMap.terrainNames[terrain]}` }, tile);
    if (Game.settings.grid) createElement("text", { x: this.left(x) + 3, y: this.top(y) + 11, class: "cellname", text: field }, tile);
  },

  drawPlaces(map) {
    const { bases } = GameMap.areas[Game.mission().area];
    for (const place of GameMap.placesFor(Game.mission())) {
      const { x, y } = GameMap.toPosition(place.at);
      if (!GameMap.isInArea(x, y, Game.mission().area)) continue;
      const center = this.spot(place.at);
      const group = createElement("g", {}, map);
      if (bases.includes(place.at)) this.drawFrame(place.at, "base-frame", group);
      createElement("text", { x: center.x, y: center.y + 6, class: "st-icon", text: place.icon }, group);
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
    this.changingLayer.innerHTML = "";
    this.drawBuilds(state);
    for (const obstacle of state.obstacles) this.drawObstacle(obstacle);
    for (const marker of state.markers) this.drawMarker(marker);
    this.drawPiles(state);
    this.drawTrail(Game.robot());
    state.robots.forEach((robot) => this.placeRobot(robot, animate));
  },

  /* Baustellen: gestrichelt = noch zu tun, grün = fertig */
  drawBuilds(state) {
    for (const option of state.builds) {
      if (option.at === "frei" || option.marker) continue;
      for (const field of option.at) {
        const done = state.built.filter((b) => b.id === option.id && (!option.oncePerField || b.at === field));
        const isDone = done.length >= (option.oncePerField ? 1 : option.max || 1);
        if (option.id === "zusage") continue;
        this.drawFrame(field, isDone ? "site-done" : "site-open", this.changingLayer);
      }
    }
    for (const { id, at } of state.built) {
      if (id === "baum" || id === "extrabaum" || id === "natur") this.drawBadge(at, 0, -4, id === "natur" ? "🌿" : "🌳");
      if (id === "deich") this.drawBadge(at, 0, -4, "🧱");
    }
  },

  drawObstacle(obstacle) {
    const { x, y } = this.spot(obstacle.at);
    const group = createElement("g", {}, this.changingLayer);
    createElement("circle", { cx: x, cy: y, r: 20, class: "ob-disc" }, group);
    createElement("text", { x, y: y + 7, class: "ob-icon", text: this.obstacleIcons[obstacle.kind] }, group);
    createElement("title", { text: `${obstacle.at} · ${GameMap.obstacleNames[obstacle.kind]}` }, group);
  },

  /* Verdeckte Marker zeigen ein Fragezeichen, erledigte einen Haken */
  drawMarker(marker) {
    const isDone = marker.open && (!marker.hit || !marker.amount);
    const needsScan = marker.amount === undefined && marker.hit && !marker.scanned;
    let icon = Findings[marker.kind].icon;
    if (!marker.open || needsScan) icon = "?";
    else if (marker.kind !== "koralle" && isDone) icon = "✓";
    this.drawBadge(marker.at, ["wasser", "mensch"].includes(marker.what) ? 18 : -18, 6, icon, marker.amount > 1 && marker.open ? marker.amount : "", "marker");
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
    const { x, y } = GameMap.toPosition(field);
    createElement("rect", { x: this.left(x) + 3, y: this.top(y) + 3, width: this.cell - 6, height: this.cell - 6, rx: 8, class: className }, parent);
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

  /* Gelber Rahmen um das Feld, auf dem der Befehl wirkt */
  showFocus(robot) {
    const { x, y } = GameMap.toPosition(robot.at);
    this.focus.setAttribute("visibility", "visible");
    this.focus.setAttribute("x", this.left(x));
    this.focus.setAttribute("y", this.top(y));
  },

  hideFocus() {
    if (this.focus) this.focus.setAttribute("visibility", "hidden");
  },
};
