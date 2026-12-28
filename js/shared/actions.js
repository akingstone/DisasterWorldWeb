/* Was die blauen Aktions-Würfel und die Bau-Würfel tun. Was wo möglich ist, legt jede Mission in setup() fest:

   sources   Hier gibt es etwas:            { at, kind, needs }
   targets   Hierher wird etwas gebracht:   { at, kind, amount, needs, gives }
   markers   Marker zum Prüfen:             { at, set, what, kind, hit, amount }   set = gehören zusammen
   searches  Scannen mit 12-seitigem Würfel: { at, what, kind }
   builds    Hier wird gebaut:              { id, at: [Felder], sides, cost, max, needs, marker, gives, … }
   limits    So viel darf jeder Roboter:    { type, what, max }

   needs nennt, was vorher fertig sein muss: der Name eines Bauwerks oder "Feld:Ding".

   Teamregeln: Damit nicht ein Roboter alles macht, gilt je nach Mission
     - Wer etwas entdeckt, holt es nicht selbst.                       (items: notBy)
     - Wer Material bringt, baut nicht allein damit: Mindestens
       1 Teil muss ein anderer Roboter gebracht haben.                (builds: team)
     - Wer eine Stelle prüft, repariert sie nicht.                     (builds: notChecker)
     - Wer ein Feld räumt, baut dort nicht.                            (builds: notClearer)
     - Jeder Roboter darf etwas nur so oft: holen (take), prüfen (check), räumen (clear), bauen (build).  (limits) */
const Actions = {

  /* ---------- Prüfen: dreht einen festen Marker um ---------- */
  pruefen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht prüfen.");
    const label = `Prüfen ${Commands.label(what)}`;
    const markers = state.markers.filter((m) => this.isInReach(m, robot) && m.what === what);
    state.turn.found = false;
    if (markers.length === 0) {
      const search = state.searches.some((s) => s.at === robot.at && s.what === what && !s.done);
      return Engine.fail(`${label}: Auf ${robot.at} gibt es dazu nichts zu prüfen.${search ? " Hier müsst ihr die Umgebung scannen." : ""}`);
    }
    const isNew = markers.some((m) => !m.scanned);
    const tooMuch = isNew && this.overLimit(state, robot, "check", markers[0].set);
    if (tooMuch) return Engine.fail(`${label}: ${tooMuch}`);
    if (isNew) this.count(robot, "check", markers[0].set);
    for (const marker of markers) {
      if (!marker.scanned) marker.scannedBy = robot.id;
      marker.open = true;
      marker.scanned = true;
    }
    const hits = markers.filter((m) => m.hit && m.amount !== 0);
    state.turn.found = hits.length > 0;
    if (hits.length > 0) {
      const text = hits.map((m) => m.text || Findings[m.kind].name + (m.amount > 1 ? ` (${m.amount}×)` : "")).join(", ");
      return Engine.success(`${label} auf ${robot.at}: gefunden: ${text}.`);
    }
    return Engine.success(`${label} auf ${robot.at}: ${Findings[markers[0].kind].name}. Hier ist nichts zu tun.`);
  },

  /* ---------- Scannen: der 12-seitige Würfel legt fest, wo in der Umgebung etwas liegt ---------- */
  scannen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht scannen.");
    state.turn.found = false;
    const search = state.searches.find((s) => s.at === robot.at && s.what === what && !s.done);
    if (!search) {
      const marker = state.markers.some((m) => this.isInReach(m, robot) && m.what === what);
      return Engine.fail(`Scannen ${Commands.label(what)}: In der Umgebung von ${robot.at} ist nichts zu entdecken.${marker ? " Dieses Feld müsst ihr prüfen." : ""}`);
    }
    const { at, roll } = this.rollField(state, robot);
    search.done = true;
    state.turn.found = true;
    state.items.push({ at, kind: search.kind, notBy: robot.id });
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
    const seen = new Set([GameMap.areas[Engine.mission(state).area].bases[0]]);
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

  /* ---------- Bergen: räumt das Hindernis VOR dem Roboter ----------
     Geröll und Trümmer sind danach weg, Müll wird zur Ladung und muss zur Recyclinganlage. */
  bergen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nichts bergen.");
    const field = Engine.fieldInFront(robot);
    const obstacle = Engine.obstacleAt(state, field);
    if (!obstacle) return Engine.fail("Bergen: Direkt vor dem Roboter liegt nichts im Weg. Was auf seinem eigenen Feld liegt, kann er sammeln.");
    const name = GameMap.obstacleNames[obstacle.kind];
    if (what !== "material") return Engine.fail(`Bergen: Vor dem Roboter liegt ${name}. Das gehört zu „Material“.`);
    const gives = obstacle.gives || (obstacle.kind === "muell" ? "muell" : null);
    const tooMuch = this.overLimit(state, robot, "clear", obstacle.kind) || (gives && this.overLimit(state, robot, "take", gives));
    if (tooMuch) return Engine.fail(`Bergen: ${tooMuch}`);
    if (gives && !this.hasRoom(state, robot)) return Engine.fail(`Bergen: Der Roboter trägt schon ${this.loadText(robot)} und hat keine Hand frei.`);
    state.obstacles.splice(state.obstacles.indexOf(obstacle), 1);
    state.cleared[field] = robot.id;
    this.count(robot, "clear", obstacle.kind);
    if (gives) this.load(robot, gives);
    return Engine.success(`Räumt ${name} auf ${field} weg. Der Weg ist frei.${gives ? ` Der Roboter trägt jetzt ${Things[gives].name}.` : ""}`);
  },

  /* ---------- Sammeln und Retten: aufnehmen, was auf dem Feld des Roboters liegt ---------- */
  sammeln(state, robot, what) {
    if (what === "mensch" || what === "tier") return Engine.fail(`Sammeln: Menschen und Tiere sammelt man nicht. Nehmt „Retten“ und „${Commands.label(what)}“.`);
    return this.pickUp(state, robot, what, "Sammeln");
  },

  retten(state, robot, what) {
    if (what !== "mensch" && what !== "tier") return Engine.fail("Retten kann man nur Menschen und Tiere. Für Dinge gibt es „Sammeln“.");
    return this.pickUp(state, robot, what, "Retten");
  },

  pickUp(state, robot, what, label) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nichts aufnehmen.");
    const matches = (kind) => Boolean(Things[kind]) && Things[kind].what === what;
    const items = state.items.filter((i) => i.at === robot.at && matches(i.kind));
    const item = items.find((i) => i.notBy !== robot.id) || items[0];
    const marker = state.markers.find((m) => this.isInReach(m, robot) && m.hit && m.amount > 0 && matches(m.kind));
    const source = state.sources.find((s) => s.at === robot.at && matches(s.kind));
    const thing = item || marker || source;
    if (!thing) {
      const front = Engine.obstacleAt(state, Engine.fieldInFront(robot));
      return Engine.fail(`${label} ${Commands.label(what)}: Auf ${robot.at} gibt es das nicht.${front ? " Was vor dem Roboter im Weg liegt, muss man bergen." : ""}`);
    }
    const { name } = Things[thing.kind];

    if (item && item.notBy === robot.id) return Engine.fail(`${label}: ${name} stammt von diesem Roboter. Ein anderer Roboter muss es holen.`);
    if (!item && marker && !marker.open) return Engine.fail(`${label}: Hier liegt ein verdeckter Marker. Erst prüfen!`);
    if (!item && !marker && !this.isReady(state, source.needs)) return Engine.fail(`${label}: ${name} gibt es auf ${robot.at} noch nicht.`);
    if (!this.hasRoom(state, robot)) return Engine.fail(`${label}: Der Roboter trägt schon ${this.loadText(robot)} und kann nichts mehr aufnehmen.`);
    const tooMuch = this.overLimit(state, robot, "take", thing.kind);
    if (tooMuch) return Engine.fail(`${label}: ${tooMuch}`);

    this.load(robot, thing.kind);
    if (item) state.items.splice(state.items.indexOf(item), 1);
    else if (marker) marker.amount--;
    return Engine.success(`Nimmt 1 ${name} auf ${robot.at} auf.`);
  },

  load(robot, kind) {
    robot.load.push(kind);
    this.count(robot, "take", kind);
  },

  /* ---------- Abladen: am Ziel, am Forschungszentrum oder an der neuen Basis ---------- */
  abladen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nichts abladen.");
    const kinds = robot.load.filter((kind) => Things[kind].what === what);
    if (kinds.length === 0) return Engine.fail(`Abladen ${Commands.label(what)}: Das trägt der Roboter nicht. Er trägt ${this.loadText(robot) || "nichts"}.`);
    return this.dropAtTarget(state, robot, kinds)
      || this.dropInStock(state, robot, kinds[0])
      || Engine.fail(`Abladen: Auf ${robot.at} wird ${Things[kinds[0]].name} nicht gebraucht.`);
  },

  dropAtTarget(state, robot, kinds) {
    const target = state.targets.find((t) => t.at === robot.at && kinds.includes(t.kind));
    if (!target) return null;
    const { name } = Things[target.kind];
    const key = `${target.at}:${target.kind}`;
    if (!this.isReady(state, target.needs)) return Engine.fail(`Abladen: ${target.at} ist noch nicht bereit für ${name}.`);
    if (target.amount && (state.delivered[key] || 0) >= target.amount) return Engine.fail(`Abladen: Auf ${target.at} liegt schon genug (${name}).`);
    this.removeFromLoad(robot, target.kind);
    this.add(state.delivered, key, 1);
    if (target.gives) {
      state.items.push({ at: target.at, kind: target.gives, notBy: robot.id });
      return Engine.success(`Gibt ${name} auf ${target.at} ab. Dafür liegt dort jetzt 1 ${Things[target.gives].name} für einen anderen Roboter.`);
    }
    (state.placed[key] = state.placed[key] || []).push(robot.id);
    return Engine.success(`Lädt ${name} auf ${target.at} ab${target.amount > 1 ? ` (${state.delivered[key]} von ${target.amount})` : ""}.`);
  },

  /* Am Forschungszentrum und an der neuen Basis wird die Ladung zum Gruppenvorrat. */
  dropInStock(state, robot, kind) {
    const depots = Engine.mission(state).area >= 3 ? ["B6", "K7"] : ["B6"];
    if (!depots.includes(robot.at)) return null;
    this.removeFromLoad(robot, kind);
    this.add(state.stock, kind, 1);
    robot.counts[`take:${kind}`]--;      // zählt nicht für die Teamregel
    return Engine.success(`Legt ${Things[kind].name} in den Gruppenvorrat.`);
  },

  isReady(state, needs = []) {
    return needs.every((need) => (need.includes(":") ? state.delivered[need] > 0 : state.built.some((b) => b.id === need)));
  },

  /* ---------- Bauen ---------- side = "reparieren", "baum", … */
  build(state, robot, side) {
    const label = Commands.label(side);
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
    this.count(robot, "build", option.id);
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
      if (marker && !marker.open) return "Hier liegt ein verdeckter Marker. Erst prüfen!";
      if (!marker || !marker.hit || marker.amount === 0) return `Auf ${robot.at} ist nichts zu tun.`;
    } else {
      if (option.max && done.length >= option.max) return "Das ist schon fertig.";
      if (option.oncePerField && done.some((b) => b.at === robot.at)) return `Auf ${robot.at} ist das schon erledigt.`;
    }
    if (!this.isReady(state, option.needs)) return option.needsText || "Dafür fehlt noch ein Schritt davor.";
    const tooMuch = this.overLimit(state, robot, "build", option.id);
    if (tooMuch) return tooMuch;
    if (option.notChecker) {
      const marker = state.markers.find((m) => m.at === robot.at && m.set === option.notChecker);
      if (!marker.scanned) return "Diese Stelle muss erst ein anderer Roboter prüfen.";
      if (marker.scannedBy === robot.id) return "Diese Stelle hat der Roboter selbst geprüft. Ein anderer muss hier bauen.";
    }
    if (option.notClearer && state.cleared[robot.at] === robot.id) return "Dieses Feld hat der Roboter selbst geräumt. Ein anderer muss hier bauen.";
    return this.whyMaterialMissing(state, robot, option);
  },

  whyMaterialMissing(state, robot, option) {
    const costs = Object.entries(option.cost || {});
    const placed = (kind) => state.placed[this.pileKey(option, kind, robot.at)] || [];
    for (const [kind, amount] of costs) {
      const available = robot.load.filter((k) => k === kind).length + placed(kind).length + (state.stock[kind] || 0);
      if (available < amount) return `Es fehlt ${Things[kind].name} (gebraucht: ${amount}, da: ${available}).`;
    }
    const isFromOther = ([kind]) => state.stock[kind] > 0 || placed(kind).some((id) => id !== robot.id);
    if (option.team && !costs.some(isFromOther)) return "Das Material hat dieser Roboter selbst gebracht. Ein anderer muss damit bauen.";
    return null;
  },

  markerFor(state, option, field) {
    return state.markers.find((m) => m.at === field && m.set === option.marker);
  },

  /* Wo liegt das Material? Normalerweise auf dem Baufeld, bei den Setzlingen auf dem Platz (pile). */
  pileKey(option, kind, field) {
    return `${option.pile || field}:${kind}`;
  },

  /* Verbraucht erst abgeladenes Material von anderen, dann die eigene Ladung, dann eigenes
     abgeladenes Material, dann den Gruppenvorrat. Direkt verbaute Ladung zählt als hierher gebracht. */
  useThing(state, robot, option, kind) {
    const key = this.pileKey(option, kind, robot.at);
    const placed = state.placed[key] || [];
    const fromOther = placed.findIndex((id) => id !== robot.id);
    if (fromOther >= 0) placed.splice(fromOther, 1);
    else if (robot.load.includes(kind)) {
      this.removeFromLoad(robot, kind);
      this.add(state.delivered, key, 1);
    } else if (placed.length > 0) placed.pop();
    else state.stock[kind]--;
  },

  /* ---------- Teamregeln: Wie oft darf ein Roboter etwas tun? ---------- what "*" = alles zusammen */
  count(robot, type, what) {
    this.add(robot.counts, `${type}:${what}`, 1);
    this.add(robot.counts, `${type}:*`, 1);
  },

  overLimit(state, robot, type, what) {
    const limit = state.limits.find((l) => l.type === type && (l.what === what || l.what === "*"));
    if (!limit || (robot.counts[`${type}:${limit.what}`] || 0) < limit.max) return null;
    return `Dieser Roboter hat seinen Anteil schon geschafft (höchstens ${limit.max}×). Jetzt ist ein anderer dran.`;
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
