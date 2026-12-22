/* Scannen, Sammeln und Bauen. Was wo möglich ist, legt jede Mission in setup() fest:

   sources   Hier gibt es etwas:          { at, kind, needs }
   targets   Hierher wird etwas gebracht: { at, kind, amount, needs, gives }
   markers   Marker zum Prüfen:           { at, scan, kind, hit, amount }
   searches  Suchen mit 12-seitigem Würfel: { at, scan, kind }
   builds    Hier wird gebaut:            { id, at: [Felder], sides, cost, max, needs, marker, gives }

   needs nennt, was vorher fertig sein muss: der Name eines Bauwerks oder "Feld:Ding". */
const Actions = {

  /* ---------- Gruppe 2: Scannen ----------
     Prüfen: dreht einen festen Marker um. Suchen: der 12-seitige Würfel legt fest, wo etwas liegt. */
  scan(state, robot, side) {
    const label = Commands.info(`2.${side}`).side.label;
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht scannen.");
    const search = state.searches.find((s) => s.at === robot.at && s.scan === side && !s.done);
    if (search) return this.search(state, robot, search);

    const markers = state.markers.filter((m) => this.isInReach(m, robot) && m.scan === side);
    for (const marker of markers) {
      marker.open = true;
      marker.scanned = true;
    }
    const hits = markers.filter((m) => m.hit && m.amount !== 0);
    state.turn.found = hits.length > 0;
    if (hits.length > 0) {
      const text = hits.map((m) => m.text || Findings[m.kind].name + (m.amount > 1 ? ` (${m.amount}×)` : "")).join(", ");
      return Engine.success(`Scan ${label} auf ${robot.at}: gefunden: ${text}.`);
    }
    if (markers.length > 0) return Engine.success(`Scan ${label} auf ${robot.at}: ${Findings[markers[0].kind].name}. Hier ist nichts zu tun.`);
    return Engine.fail(`Scan ${label}: Auf ${robot.at} gibt es dazu nichts zu entdecken.`);
  },

  search(state, robot, search) {
    const { at, roll } = this.rollField(state, robot);
    search.done = true;
    state.turn.found = true;
    state.items.push({ at, kind: search.kind, foundBy: robot.id });
    return Engine.success(`${Things[search.kind].name} entdeckt! Der 12-seitige Würfel zeigt ${roll}: ` +
      `Der Marker liegt auf ${at}. Ein anderer Roboter muss ihn holen.`);
  },

  /* Die 12 Felder, vom Roboter aus gesehen als [nach vorne, nach rechts] */
  diceFields: [
    [1, 0], [0, 1], [-1, 0], [0, -1],       // 1–4: Nachbarfelder, ab vorne im Uhrzeigersinn
    [1, 1], [-1, 1], [-1, -1], [1, -1],     // 5–8: diagonal
    [2, 0], [0, 2], [-2, 0], [0, -2],       // 9–12: zwei Felder geradeaus
  ],

  /* Würfelt so lange, bis das Feld auf der Karte liegt und erreichbar ist */
  rollField(state, robot) {
    const { x, y } = GameMap.toPosition(robot.at);
    const [fx, fy] = Engine.offsets[robot.facing];
    const reachable = this.reachableFields(state);
    for (;;) {
      const roll = 1 + Math.floor(Engine.randomNumber(state) * 12);
      const [ahead, right] = this.diceFields[roll - 1];
      const at = GameMap.toField(x + ahead * fx - right * fy, y + ahead * fy + right * fx);
      if (reachable.has(at)) return { at, roll };
    }
  },

  /* Alle Felder, die ein Roboter ohne Fähigkeiten von der Basis aus erreicht */
  reachableFields(state) {
    const walker = { hero: 1, at: "", facing: "N" };   // Louis hat keine Bewegungs-Fähigkeit
    const seen = new Set([GameMap.chapters[Engine.mission(state).chapter].bases[0]]);
    for (const field of seen) {                        // ein Set darf beim Durchlaufen wachsen
      for (const facing of Engine.directions) {
        const next = Engine.fieldInFront({ at: field, facing });
        if (!Engine.whyBlocked(state, walker, next)) seen.add(next);
      }
    }
    return seen;
  },

  /* Ein Marker im Wasser ist auch vom Ufer (shore) aus erreichbar. */
  isInReach(marker, robot) {
    return marker.at === robot.at || marker.shore === robot.at;
  },

  /* Schwebt die Figur über Wasser, Bergen oder einem Hindernis? Wer surft oder klettert, steht fest. */
  isInTheAir(state, robot) {
    const flies = state.rules.abilities && Heroes[robot.hero].flies;
    return Boolean(flies) && Engine.needsAbility(state, robot.at);
  },

  isReady(state, needs = []) {
    return needs.every((need) => (need.includes(":") ? state.delivered[need] > 0 : state.built.some((b) => b.id === need)));
  },

  /* ---------- Gruppe 3: Sammeln ----------
     Reihenfolge: abladen, wenn hier das Ziel ist. Sonst aufnehmen. Sonst das Hindernis davor räumen. */
  collect(state, robot, side) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nichts sammeln.");
    const matches = (kind) => Things[kind] && Things[kind].side === side;
    return this.dropAtTarget(state, robot, matches)
      || this.pickUp(state, robot, matches)
      || (side === 4 ? this.clearObstacle(state, robot) : null)
      || this.dropInStock(state, robot, matches)
      || this.explainCollect(state, robot, side, matches);
  },

  dropAtTarget(state, robot, matches) {
    const target = state.targets.find((t) => t.at === robot.at && matches(t.kind) && robot.load.includes(t.kind));
    if (!target) return null;
    const { name } = Things[target.kind];
    const key = `${target.at}:${target.kind}`;
    if (!this.isReady(state, target.needs)) return Engine.fail(`Abladen: ${target.at} ist noch nicht bereit für ${name}.`);
    if (target.amount && (state.delivered[key] || 0) >= target.amount) return Engine.fail(`Abladen: Auf ${target.at} liegt schon genug (${name}).`);
    this.removeFromLoad(robot, target.kind);
    this.add(state.delivered, key, 1);
    if (target.gives) {
      state.items.push({ at: target.at, kind: target.gives });
      return Engine.success(`Gibt ${name} auf ${target.at} ab. Dafür liegt dort jetzt 1 ${Things[target.gives].name}.`);
    }
    this.add(state.placed, key, 1);
    return Engine.success(`Lädt ${name} auf ${target.at} ab${target.amount > 1 ? ` (${state.delivered[key]} von ${target.amount})` : ""}.`);
  },

  pickUp(state, robot, matches) {
    const item = state.items.find((i) => i.at === robot.at && matches(i.kind));
    const marker = state.markers.find((m) => this.isInReach(m, robot) && m.hit && m.amount > 0 && matches(m.kind));
    const source = state.sources.find((s) => s.at === robot.at && matches(s.kind));
    const thing = item || marker || source;
    if (!thing) return null;
    const { name } = Things[thing.kind];

    if (item && item.foundBy === robot.id) return Engine.fail(`Sammeln: ${name} hat dieser Roboter selbst gefunden. Ein anderer Roboter muss es holen.`);
    if (!item && marker && !marker.open) return Engine.fail("Sammeln: Hier liegt ein verdeckter Marker. Erst scannen!");
    if (!item && !marker && !this.isReady(state, source.needs)) return Engine.fail(`Sammeln: ${name} gibt es auf ${robot.at} noch nicht.`);
    if (!this.hasRoom(state, robot)) return Engine.fail(`Sammeln: Der Roboter trägt schon ${this.loadText(robot)} und kann nichts mehr aufnehmen.`);

    robot.load.push(thing.kind);
    if (item) state.items.splice(state.items.indexOf(item), 1);
    else if (marker) marker.amount--;
    return Engine.success(`Nimmt 1 ${name} auf ${robot.at} auf.`);
  },

  /* Hindernisse liegen immer auf dem Feld VOR dem Roboter. Geröll und Trümmer sind danach weg,
     Müll wird zur Ladung und muss zur Recyclinganlage. */
  clearObstacle(state, robot) {
    const field = Engine.fieldInFront(robot);
    const obstacle = Engine.obstacleAt(state, field);
    if (!obstacle) return null;
    const name = GameMap.obstacleNames[obstacle.kind];
    const gives = obstacle.gives || (obstacle.kind === "muell" ? "muell" : null);
    if (gives && !this.hasRoom(state, robot)) return Engine.fail(`Gegenstand bergen: Der Roboter trägt schon ${this.loadText(robot)} und hat keine Hand frei.`);
    state.obstacles.splice(state.obstacles.indexOf(obstacle), 1);
    state.cleared.push(field);
    if (gives) robot.load.push(gives);
    return Engine.success(`Räumt ${name} auf ${field} weg. Der Weg ist frei.${gives ? ` Der Roboter trägt jetzt ${Things[gives].name}.` : ""}`);
  },

  /* Am Forschungszentrum und an der neuen Basis wird die Ladung zum Gruppenvorrat. */
  dropInStock(state, robot, matches) {
    const depots = Engine.mission(state).chapter >= 3 ? ["B6", "K7"] : ["B6"];
    const kind = robot.load.find(matches);
    if (!kind || !depots.includes(robot.at)) return null;
    this.removeFromLoad(robot, kind);
    this.add(state.stock, kind, 1);
    return Engine.success(`Legt ${Things[kind].name} in den Gruppenvorrat.`);
  },

  explainCollect(state, robot, side, matches) {
    const { label } = Commands.info(`3.${side}`).side;
    const kind = robot.load.find(matches);
    if (kind) return Engine.fail(`Abladen: Auf ${robot.at} wird ${Things[kind].name} nicht gebraucht.`);
    if (side === 4) return Engine.fail(`${label}: Auf ${robot.at} und direkt vor dem Roboter liegt nichts.`);
    return Engine.fail(`${label}: Auf ${robot.at} gibt es das nicht.`);
  },

  /* ---------- Gruppe 4: Bauen ---------- */
  build(state, robot, side) {
    const { label } = Commands.info(`4.${side}`).side;
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht bauen.");
    const options = state.builds.filter((b) => b.sides.includes(side) && this.fitsHere(state, b, robot.at));
    if (options.length === 0) return Engine.fail(`${label}: Auf ${robot.at} gibt es damit nichts zu tun.`);

    const problems = options.map((option) => this.whyNotBuild(state, robot, option));
    const index = problems.indexOf(null);
    if (index < 0) return Engine.fail(`${label}: ${problems[0]}`);

    const option = options[index];
    for (const [kind, amount] of Object.entries(option.cost || {})) {
      for (let i = 0; i < amount; i++) this.useThing(state, robot, option, kind);
    }
    if (option.marker) this.markerFor(state, option, robot.at).amount--;
    if (option.gives) state.items.push({ at: robot.at, kind: option.gives });
    state.built.push({ id: option.id, at: robot.at });
    return Engine.success(`${option.text} (${robot.at}).`);
  },

  fitsHere(state, option, field) {
    if (option.at !== "frei") return option.at.includes(field);
    return !GameMap.placeAt(field, Engine.mission(state));      // „frei“ = kein Ort auf diesem Feld
  },

  whyNotBuild(state, robot, option) {
    const done = state.built.filter((b) => b.id === option.id);
    if (option.marker) {
      const marker = this.markerFor(state, option, robot.at);
      if (marker && !marker.open) return "Hier liegt ein verdeckter Marker. Erst scannen!";
      if (!marker || !marker.hit || marker.amount === 0) return `Auf ${robot.at} ist nichts zu tun.`;
    } else {
      if (option.max && done.length >= option.max) return "Das ist schon fertig.";
      if (option.oncePerField && done.some((b) => b.at === robot.at)) return `Auf ${robot.at} ist das schon erledigt.`;
    }
    if (!this.isReady(state, option.needs)) return option.needsText || "Dafür fehlt noch ein Schritt davor.";
    for (const [kind, amount] of Object.entries(option.cost || {})) {
      const available = robot.load.filter((k) => k === kind).length
        + (state.placed[this.pileKey(option, kind, robot.at)] || 0) + (state.stock[kind] || 0);
      if (available < amount) return `Es fehlt ${Things[kind].name} (gebraucht: ${amount}, da: ${available}).`;
    }
    return null;
  },

  markerFor(state, option, field) {
    return state.markers.find((m) => m.at === field && m.kind === option.marker)
      || state.markers.find((m) => m.at === field && option.markerScan === m.scan);
  },

  /* Wo liegt das Material? Normalerweise auf dem Baufeld, bei den Setzlingen auf dem Platz (pile). */
  pileKey(option, kind, field) {
    return `${option.pile || field}:${kind}`;
  },

  /* Verbraucht erst die eigene Ladung, dann abgeladenes Material, dann den Gruppenvorrat.
     Direkt verbaute Ladung zählt als hierher gebracht. */
  useThing(state, robot, option, kind) {
    const key = this.pileKey(option, kind, robot.at);
    if (robot.load.includes(kind)) {
      this.removeFromLoad(robot, kind);
      this.add(state.delivered, key, 1);
    } else if (state.placed[key] > 0) state.placed[key]--;
    else state.stock[kind]--;
  },

  /* ---------- Hilfen ---------- */
  hasRoom(state, robot) {
    return robot.load.length < Rules.carryMax(Engine.mission(state).chapter);
  },

  loadText(robot) {
    return robot.load.map((kind) => Things[kind].name).join(" und ");
  },

  removeFromLoad(robot, kind) {
    robot.load.splice(robot.load.indexOf(kind), 1);
  },

  add(counter, key, amount) {
    counter[key] = (counter[key] || 0) + amount;
  },
};
