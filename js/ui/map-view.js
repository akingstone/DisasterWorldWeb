/* Weltkarte zeichnen (SVG): Gelände, Stationen, Hindernisse, Spur und Roboter. */
const MapView = {

  margin: 40,   // Rand für die Beschriftung
  cell: 50,     // Kantenlänge eines Feldes
  robotAngle: 90,

  terrainStyle: {
    B: { fill: "#9a958e", glyph: "▲", glyphColor: "#6f6a64" },
    W: { fill: "#7cb066", glyph: "♣", glyphColor: "#5a8f47" },
    E: { fill: "#dcbb84", glyph: "·", glyphColor: "#b8945c" },
    S: { fill: "#c3cad2", glyph: "▪", glyphColor: "#9aa3ad" },
    F: { fill: "#5ea6d8", glyph: "≈", glyphColor: "#3f86bb" },
    M: { fill: "#3f7db5", glyph: "≈", glyphColor: "#2d6599" },
  },
  stationIcons: {
    basis: "🏠", werkstatt: "🔧", pflanzen: "🌲", wasser: "💧", wissen: "🎓", siedlung: "🏘️", treffpunkt: "☀️",
  },
  obstacleIcons: { truemmer: "🧱", geroell: "🪨", muell: "🗑️", plastik: "🧴", bruecke: "🌉" },
  resourceIcons: { wasser: "💧", pflanze: "🌱", metall: "🔩", menschen: "🧍" },

  /* Kurze Namen, damit sie in ein Feld passen */
  shortNames: {
    "Reparatur-Station": "Reparatur", "Forschungszentrum": "Forschung", "Siedlung Arbeiter": "Arbeiter",
    "Wasserkraftwerk": "Kraftwerk", "Flüchtlingslager": "Lager (Fl.)", "Recyclinganlage": "Recycling",
    "Alte-Stadt-Überreste": "Ruinen", "Pflanzen-Labor": "Labor", "Wasser-Station": "Wasser-St.",
    "Wald-Station": "Wald-St.", "Ödland-Station": "Ödland-St.", "Wüsten-Station": "Wüsten-St.",
    "Sichere Stadt": "Sich. Stadt", "Krankenhaus": "Klinik",
  },

  /* ---------- Umrechnen: Feld → Bildpunkte ---------- */
  left(x) { return this.margin + x * this.cell; },
  centerX(x) { return this.left(x) + this.cell / 2; },
  top(y) { return this.margin + y * this.cell; },
  centerY(y) { return this.top(y) + this.cell / 2; },

  /* ---------- Feste Teile, einmal gezeichnet ---------- */
  drawMap() {
    const map = $("map");
    map.innerHTML = "";
    createElement("rect", { x: 0, y: 0, width: 640, height: 640, fill: "#f4efe6", rx: 14 }, map);
    this.drawAxes(map);
    this.drawTerrain(map);
    this.drawStations(map);
    this.changingLayer = createElement("g", {}, map);
    this.focus = createElement("rect", { width: this.cell, height: this.cell, class: "focus", visibility: "hidden" }, map);
    this.createRobot(map);
  },

  drawAxes(map) {
    for (let i = 0; i < GameMap.size; i++) {
      createElement("text", { x: this.centerX(i), y: this.margin - 14, class: "axis", text: GameMap.columns[i] }, map);
      createElement("text", { x: this.margin - 16, y: this.centerY(i) + 5, class: "axis", text: i + 1 }, map);
    }
  },

  drawTerrain(map) {
    for (let y = 0; y < GameMap.size; y++) {
      for (let x = 0; x < GameMap.size; x++) {
        const terrain = GameMap.terrainAt(x, y);
        const style = this.terrainStyle[terrain];
        const field = GameMap.toField(x, y);
        const tile = createElement("g", { class: "tile" }, map);
        createElement("rect", {
          x: this.left(x), y: this.top(y), width: this.cell, height: this.cell,
          fill: style.fill, stroke: "#ffffff", "stroke-width": 1.5,
        }, tile);
        createElement("text", { x: this.left(x) + 40, y: this.top(y) + 44, class: "glyph", fill: style.glyphColor, text: style.glyph }, tile);
        createElement("title", { text: `${field} · ${GameMap.terrainNames[terrain]}` }, tile);
        if (Game.settings.grid) {
          createElement("text", { x: this.left(x) + 3, y: this.top(y) + 11, class: "cellname", text: field }, tile);
        }
      }
    }
  },

  drawStations(map) {
    for (const station of GameMap.stations) {
      const { x, y } = GameMap.toPosition(station.at);
      const isBase = station.type === "basis";
      const group = createElement("g", { class: "station" }, map);
      if (isBase) {
        createElement("rect", { x: this.left(x) + 3, y: this.top(y) + 3, width: this.cell - 6, height: this.cell - 6, rx: 8, fill: "#2e8b57" }, group);
      }
      createElement("text", { x: this.centerX(x), y: this.centerY(y) + 2, class: "st-icon", text: this.stationIcons[station.type] }, group);
      createElement("text", {
        x: this.centerX(x), y: this.top(y) + this.cell - 4,
        class: isBase ? "st-label light" : "st-label",
        text: this.shortNames[station.name] || station.name,
      }, group);
      createElement("title", { text: `${station.at} · ${station.name}` }, group);
    }
  },

  createRobot(map) {
    this.robot = createElement("g", { class: "robot" }, map);
    this.robotTurning = createElement("g", {}, this.robot);
    this.robotBody = createElement("circle", { r: 17, class: "robot-body" }, this.robotTurning);
    this.robotNose = createElement("polygon", { points: "0,-25 9,-12 -9,-12", class: "robot-nose" }, this.robotTurning);
    this.robotLetter = createElement("text", { y: 6, class: "robot-letter" }, this.robot);
  },

  /* ---------- Teile, die sich im Spiel ändern ---------- */
  drawState(state) {
    this.changingLayer.innerHTML = "";
    for (const field of state.repaired) this.drawRepaired(field);
    for (const obstacle of state.obstacles) this.drawObstacle(obstacle);
    for (const find of state.revealed) this.drawFind(find);
    this.drawTrail(state);
  },

  drawRepaired(field) {
    const { x, y } = GameMap.toPosition(field);
    this.drawFrame(x, y, "repaired", this.changingLayer);
    createElement("text", { x: this.centerX(x), y: this.centerY(y) + 7, class: "ob-icon", text: "🌉" }, this.changingLayer);
    createElement("text", { x: this.left(x) + this.cell - 9, y: this.top(y) + 14, class: "ok-mark", text: "✓" }, this.changingLayer);
  },

  drawObstacle(obstacle) {
    const { x, y } = GameMap.toPosition(obstacle.at);
    const group = createElement("g", {}, this.changingLayer);
    if (obstacle.kind === "bruecke") this.drawFrame(x, y, "broken", group);
    else createElement("circle", { cx: this.centerX(x), cy: this.centerY(y), r: 19, class: "ob-disc" }, group);
    createElement("text", { x: this.centerX(x), y: this.centerY(y) + 7, class: "ob-icon", text: this.obstacleIcons[obstacle.kind] }, group);
    createElement("title", { text: `${obstacle.at} · ${GameMap.obstacleNames[obstacle.kind]}` }, group);
  },

  drawFrame(x, y, className, parent) {
    createElement("rect", { x: this.left(x) + 4, y: this.top(y) + 4, width: this.cell - 8, height: this.cell - 8, rx: 8, class: className }, parent);
  },

  drawFind(find) {
    const { x, y } = GameMap.toPosition(find.at);
    const cx = this.left(x) + 10;
    const bottom = this.top(y) + this.cell;
    createElement("circle", { cx, cy: bottom - 11, r: 8, class: "found" }, this.changingLayer);
    createElement("text", { x: cx, y: bottom - 7, class: "found-icon", text: this.resourceIcons[find.kind] }, this.changingLayer);
  },

  drawTrail(state) {
    if (state.trail.length < 2) return;
    const points = state.trail.map((field) => {
      const { x, y } = GameMap.toPosition(field);
      return `${this.centerX(x)},${this.centerY(y)}`;
    });
    createElement("polyline", { points: points.join(" "), class: "trail", stroke: Game.hero().color }, this.changingLayer);
  },

  /* ---------- Roboter ---------- */
  placeRobot(state, animate = true) {
    const hero = Game.hero();
    const transition = animate ? `transform ${Math.min(Game.settings.speed * 0.7, 600)}ms ease` : "none";
    this.robot.style.transition = transition;
    this.robotTurning.style.transition = transition;
    this.robot.style.transform = `translate(${this.centerX(state.x)}px, ${this.centerY(state.y)}px)`;

    // immer den kürzeren Weg drehen, also von 270° nach 0° über 360°
    const target = { N: 0, E: 90, S: 180, W: 270 }[state.facing];
    this.robotAngle += ((target - this.robotAngle) % 360 + 540) % 360 - 180;
    this.robotTurning.style.transform = `rotate(${this.robotAngle}deg)`;

    this.robotBody.setAttribute("fill", hero.color);
    this.robotNose.setAttribute("fill", hero.color);
    this.robotLetter.textContent = hero.name[0];
    $("robotStatus").textContent = this.describeRobot(state);
  },

  describeRobot(state) {
    const hero = Game.hero();
    const field = Engine.currentField(state);
    const station = GameMap.stationAt(field);
    const labels = { metall: "Baumaterial", wasser: "Wasser", pflanze: "Pflanze" };
    const load = Object.keys(labels)
      .filter((kind) => state.carry[kind] > 0)
      .map((kind) => `${state.carry[kind]} ${labels[kind]}`);
    return `${hero.robot} von ${hero.name}: Feld ${field}${station ? ` (${station.name})` : ""}, ` +
      `Blick nach ${Engine.directionNames[state.facing]}. Trägt: ${load.join(", ") || "nichts"}.`;
  },

  /* Gelber Rahmen um das Feld, auf das der Befehl wirkt */
  showFocus(state, code) {
    const { x, y } = code === "3.4" ? Engine.fieldInFront(state) : state;
    const visible = GameMap.isInside(x, y);
    this.focus.setAttribute("visibility", visible ? "visible" : "hidden");
    this.focus.setAttribute("x", this.left(x));
    this.focus.setAttribute("y", this.top(y));
  },

  hideFocus() {
    this.focus.setAttribute("visibility", "hidden");
  },
};
