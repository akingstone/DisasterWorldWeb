/* Was die blauen Aktions-Würfel und die Bau-Würfel tun. Was wo möglich ist, legt jede Mission in setup() fest:

   Nur Prüfen und Bergen wirken auf das, was direkt VOR dem Roboter liegt, also auf das nächste Feld
   oder die Leitung dazwischen. Alles andere, auch jeder Bau-Würfel, gehört zu dem Feld, auf dem der Roboter steht
   (Ausnahmen für Leitungen, Fluss und Meer: siehe isAtSite).

   sources   Hier gibt es etwas:            { at, kind, needs, shore: [Felder am Ufer] }
   targets   Hierher wird etwas gebracht:   { at, kind, amount, needs, needsText, gives }
   markers   Marker zum Prüfen:             { at, set, what, kind, hit, amount, needs, needsText }   set = gehören zusammen
   searches  Scannen mit 12-seitigem Würfel: { at, what, kind }
   builds    Hier wird gebaut:              { id, at: [Felder oder Leitungen wie "C2|D2"], line: "wasser"/"strom", sides, cost, max, needs, marker, gives, givesAmount, … }
   limits    So viel darf jeder Roboter:    { type, what, max }

   needs nennt, was vorher fertig sein muss: ein Bauwerk ("bruecke" oder nur auf einem Feld "gewaechshaus@B1") eine Lieferung ("B1:saatgut")
   oder eine Entscheidung ("regeln").

   Teamregeln: Damit nicht ein Roboter alles macht, gilt je nach Mission
     - Wer etwas entdeckt, holt es nicht selbst.                       (items: notBy)
     - Wer Material bringt, baut nicht allein damit: Mindestens
       1 Teil muss ein anderer Roboter gebracht haben.                (builds: team)
     - Wer eine Stelle prüft, baut die Leitung daneben nicht.          (builds: notChecker)
     - Wer ein Feld räumt, baut dort nicht.                            (builds: notClearer)
     - Jeder Roboter darf etwas nur so oft: holen (take), prüfen (check), räumen (clear), bauen (build).  (limits)
   Das gilt nur bis zur Nacht. Am nächsten Tag darf jeder Roboter weitermachen (forgetTeamwork). */
const Actions = {

  /* ---------- Prüfen: dreht den Marker vor dem Roboter um ---------- */
  pruefen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht prüfen.");
    const label = `Prüfen ${Commands.label(what)}`;
    const markers = state.markers.filter((m) => Engine.isFacing(robot, m.at) && m.what === what);
    state.turn.found = false;
    if (markers.length === 0) {
      const search = state.searches.some((s) => s.at === robot.at && s.what === what && !s.done);
      const isOnIt = state.markers.some((m) => GameMap.fieldsOf(m.at).includes(robot.at) && m.what === what);
      return Engine.fail(`${label}: Direkt vor dem Roboter gibt es dazu nichts zu prüfen.` +
        `${search ? " Hier müsst ihr die Umgebung scannen." : isOnIt ? ` ${this.turnHint}` : ""}`);
    }
    const buried = this.buriedText(state, markers[0].at);
    if (buried) return Engine.fail(`${label}: ${buried}`);
    if (!this.isReady(state, markers[0].needs)) return Engine.fail(`${label}: ${markers[0].needsText}`);
    const isNew = markers.some((m) => !m.scanned);
    const tooMuch = isNew && this.overLimit(state, robot, "check", markers[0].set);
    if (tooMuch) return Engine.fail(`${label}: ${tooMuch}`);
    if (isNew) this.count(robot, "check", markers[0].set);
    for (const marker of markers) {
      if (!marker.scanned) marker.scannedBy = robot.id;
      marker.open = true;
      marker.scanned = true;
    }
    const again = !isNew;                  // schon geprüft: zählt nicht als Arbeit, siehe Engine.countLoop
    const hits = markers.filter((m) => m.hit && m.amount !== 0);
    state.turn.found = hits.length > 0;
    if (hits.length > 0) {
      const text = hits.map((m) => m.text || Findings[m.kind].name + (m.amount > 1 ? ` (${m.amount}×)` : "")).join(", ");
      return Engine.success(`${label} (${GameMap.siteName(markers[0].at)}): gefunden: ${text}.`, { again });
    }
    return Engine.success(`${label} (${GameMap.siteName(markers[0].at)}): ${Findings[markers[0].kind].name}. Hier ist nichts zu tun.`, { again });
  },

  turnHint: "Der Roboter muss davor stehen und hinschauen.",

  /* Liegt auf dem Feld (oder neben der Leitung) noch ein Hindernis? */
  buriedText(state, site) {
    const obstacle = GameMap.fieldsOf(site).map((field) => Engine.obstacleAt(state, field)).find(Boolean);
    return obstacle ? `Auf ${obstacle.at} liegt noch ${GameMap.obstacleNames[obstacle.kind]}. Erst bergen!` : null;
  },

  /* ---------- Scannen: der 12-seitige Würfel legt fest, wo in der Umgebung etwas liegt ---------- */
  scannen(state, robot, what) {
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht scannen.");
    state.turn.found = false;
    const search = state.searches.find((s) => s.at === robot.at && s.what === what && !s.done);
    if (!search) {
      const marker = state.markers.some((m) => Engine.isFacing(robot, m.at) && m.what === what);
      return Engine.fail(`Scannen ${Commands.label(what)}: In der Umgebung von ${robot.at} ist nichts zu entdecken.${marker ? " Das Feld vor dem Roboter müsst ihr prüfen." : ""}`);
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

  /* Würfelt so lange, bis das Feld auf der Karte liegt, erreichbar ist und auf derselben Seite der Stadtmauer liegt */
  rollField(state, robot) {
    const { x, y } = GameMap.toPosition(robot.at);
    const [fx, fy] = Engine.offsets[robot.facing];
    const reachable = this.reachableFields(state);
    for (;;) {
      const roll = 1 + Math.floor(Engine.randomNumber(state) * 12);
      const [ahead, right] = this.diceFields[roll - 1];
      const at = GameMap.toField(x + ahead * fx - right * fy, y + ahead * fy + right * fx);
      if (reachable.has(at) && GameMap.isInCity(at) === GameMap.isInCity(robot.at)) return { at, roll };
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

  /* Aufsammeln: Wasser aus der Quelle und was im Meer schwimmt, erreicht man vom Ufer (shore) aus. */
  isInReach({ at, shore = [] }, robot) {
    return at === robot.at || shore.includes(robot.at);
  },

  /* Schwebt die Figur über Wasser, Bergen oder einem Hindernis? Wer surft oder klettert, steht fest. */
  isInTheAir(state, robot) {
    const flies = state.rules.abilities && Heroes[robot.hero].flies;
    return Boolean(flies) && Engine.needsAbility(state, robot.at);
  },

  /* ---------- Bergen: räumt das Hindernis VOR dem Roboter ----------
     Geröll und Trümmer sind danach weg, Müll wird zur Ladung und muss zur Recyclinganlage.
     gives = aus dem Hindernis wird Ladung, amount = so viel steckt darin, der Rest bleibt auf dem Feld liegen. */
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
    for (let i = 1; i < (obstacle.amount || 1); i++) state.items.push({ at: field, kind: gives });
    return Engine.success(`Räumt ${name} auf ${field} weg. Der Weg ist frei.${gives ? ` Der Roboter trägt jetzt ${Things[gives].name}.` : ""}${obstacle.amount > 1 ? ` ${obstacle.amount - 1} weiteres liegt dort noch.` : ""}`);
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
    const source = state.sources.find((s) => this.isInReach(s, robot) && matches(s.kind));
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
    if (!this.isReady(state, target.needs)) return Engine.fail(`Abladen: ${target.needsText || `${target.at} ist noch nicht bereit für ${name}.`}`);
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
    if (!GameMap.depots.includes(robot.at)) return null;
    this.removeFromLoad(robot, kind);
    this.add(state.stock, kind, 1);
    const taken = `take:${kind}`;
    if (robot.counts[taken]) robot.counts[taken]--;      // zählt nicht für die Teamregel
    return Engine.success(`Legt ${Things[kind].name} in den Gruppenvorrat.`);
  },

  isReady(state, needs = []) {
    return needs.every((need) => (need.includes(":") ? state.delivered[need] > 0
      : Boolean(state.decisions[need]) || state.built.some((b) => b.id === need || `${b.id}@${b.at}` === need)));
  },

  /* ---------- Bauen ---------- side = "reparieren", "baum", … */
  build(state, robot, side) {
    const label = Commands.label(side);
    if (this.isInTheAir(state, robot)) return Engine.fail("Hier kann die Figur nicht landen, also auch nicht bauen.");
    const options = state.builds.filter((b) => b.sides.includes(side))
      .flatMap((option) => this.sitesFor(state, robot, option).map((site) => ({ option, site })));
    if (options.length === 0) {
      const isAhead = state.builds.some((b) => b.sides.includes(side) && b.at.includes(Engine.fieldInFront(robot)));
      return Engine.fail(`${label}: Hier auf ${robot.at} gibt es damit nichts zu tun.${isAhead ? " Der Roboter muss auf dem Feld stehen, nicht davor." : ""}`);
    }

    const problems = options.map(({ option, site }) => this.whyNotBuild(state, robot, option, site));
    const index = problems.indexOf(null);
    if (index < 0) return Engine.fail(`${label}: ${problems[0]}`);

    const { option, site } = options[index];
    for (const [kind, amount] of Object.entries(option.cost || {})) {
      for (let i = 0; i < amount; i++) this.useThing(state, robot, option, kind, site);
    }
    if (option.marker) this.markerFor(state, option, site).amount--;
    for (let i = 0; option.gives && i < (option.givesAmount || 1); i++) state.items.push({ at: site, kind: option.gives });
    this.count(robot, "build", option.id);
    state.built.push({ id: option.id, at: site });
    return Engine.success(`${option.text} (${GameMap.siteName(site)}).`);
  },

  /* Welche Baustellen dieses Bauwerks erreicht der Roboter? Eine Leitung, auf die er schaut, kommt zuerst. */
  sitesFor(state, robot, option) {
    const sites = option.at.filter((site) => this.isAtSite(state, robot, site));
    return sites.sort((a, b) => Engine.isFacing(robot, b) - Engine.isFacing(robot, a));
  },

  /* Kann der Roboter von hier aus an dieser Stelle bauen? Er steht auf dem Feld. Zwei Ausnahmen:
     - Eine Leitung liegt zwischen zwei Feldern. Er steht auf einem davon, die Blickrichtung ist egal.
     - Auf Fluss, Meer und der kaputten Brücke kann er nicht stehen. Er baut vom Feld davor und schaut hin. */
  isAtSite(state, robot, site) {
    if (GameMap.fieldsOf(site).includes(robot.at)) return true;
    return !GameMap.isLine(site) && !Engine.isDrivable(state, site) && Engine.fieldInFront(robot) === site;
  },

  whyNotBuild(state, robot, option, site) {
    const buried = this.buriedText(state, site);
    if (buried) return buried;
    const name = GameMap.siteName(site);
    const done = state.built.filter((b) => b.id === option.id);
    if (option.marker) {
      const marker = this.markerFor(state, option, site);
      if (marker && !marker.open) return "Hier liegt ein verdeckter Marker. Erst prüfen!";
      if (!marker || !marker.hit || marker.amount === 0) return `${name}: Hier ist nichts zu tun.`;
    } else {
      if (option.max && done.length >= option.max) return "Das ist schon fertig.";
      if (option.oncePerField && done.some((b) => b.at === site)) return `${name}: Das ist hier schon erledigt.`;
    }
    if (!this.isReady(state, option.needs)) return option.needsText || "Dafür fehlt noch ein Schritt davor.";
    const tooMuch = this.overLimit(state, robot, "build", option.id);
    if (tooMuch) return tooMuch;
    if (option.notChecker) {
      const marker = state.markers.find((m) => GameMap.fieldsOf(site).includes(m.at) && m.set === option.notChecker);
      if (marker && !marker.scanned) return `Das Feld ${marker.at} neben der Leitung muss erst ein anderer Roboter prüfen.`;
      if (marker && marker.scannedBy === robot.id) return `Das Feld ${marker.at} hat der Roboter selbst geprüft. Ein anderer muss hier bauen.`;
    }
    if (option.notClearer && state.cleared[site] === robot.id) return "Dieses Feld hat der Roboter selbst geräumt. Ein anderer muss hier bauen.";
    return this.whyMaterialMissing(state, robot, option, site);
  },

  whyMaterialMissing(state, robot, option, site) {
    const costs = Object.entries(option.cost || {});
    const placed = (kind) => this.pileFields(option, site).flatMap((field) => state.placed[`${field}:${kind}`] || []);
    for (const [kind, amount] of costs) {
      const available = robot.load.filter((k) => k === kind).length + placed(kind).length + (state.stock[kind] || 0);
      if (available < amount) return `Es fehlt ${Things[kind].name} (gebraucht: ${amount}, da: ${available}).`;
    }
    const isFromOther = ([kind]) => state.stock[kind] > 0 || placed(kind).some((id) => id !== robot.id);
    if (option.team && !costs.some(isFromOther)) return "Das Material hat dieser Roboter selbst gebracht. Ein anderer muss damit bauen.";
    return null;
  },

  markerFor(state, option, site) {
    return state.markers.find((m) => m.at === site && m.set === option.marker);
  },

  /* Wo liegt das Material? Auf dem Baufeld, bei einer Leitung auf einem der beiden Felder daneben,
     sonst dort, wo die Mission es verlangt (pile), zum Beispiel vor der Brücke. */
  pileFields(option, site) {
    return option.pile ? [option.pile] : GameMap.fieldsOf(site);
  },

  /* Verbraucht erst abgeladenes Material von anderen, dann die eigene Ladung, dann eigenes
     abgeladenes Material, dann den Gruppenvorrat. Direkt verbaute Ladung zählt als hierher gebracht. */
  useThing(state, robot, option, kind, site) {
    const keys = this.pileFields(option, site).map((field) => `${field}:${kind}`);
    const take = (matches) => {
      for (const key of keys) {
        const index = (state.placed[key] || []).findIndex(matches);
        if (index >= 0) return state.placed[key].splice(index, 1).length > 0;
      }
      return false;
    };
    if (take((id) => id !== robot.id)) return;
    if (robot.load.includes(kind)) {
      this.removeFromLoad(robot, kind);
      this.add(state.delivered, keys[0], 1);
    } else if (!take(() => true)) state.stock[kind]--;
  },

  /* ---------- Neuer Tag: Wer was entdeckt, gebracht, geprüft oder geräumt hat, zählt nicht mehr ---------- */
  forgetTeamwork(state) {
    for (const robot of state.robots) robot.counts = {};
    for (const item of state.items) delete item.notBy;
    for (const marker of state.markers) delete marker.scannedBy;
    for (const key of Object.keys(state.placed)) state.placed[key] = state.placed[key].map(() => this.nobody);
    state.cleared = {};
  },

  nobody: -1,      // steht in "placed" für Material von gestern: Damit darf jeder bauen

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

  /* ---------- Für die Anzeige: Wo wirkt dieser Befehl? ---------- Ergebnis: Feld oder Leitung */
  targetOf(state, robot, key) {
    const front = Engine.fieldInFront(robot) || robot.at;
    const facing = (things) => things.map((thing) => thing.at).find((site) => Engine.isFacing(robot, site));
    if (key === "bergen") return front;
    if (key === "pruefen") return facing(state.markers) || front;
    if (Commands.type(Commands.codes(key)[0]) !== "build") return robot.at;
    const option = state.builds.find((b) => b.sides.includes(key) && this.sitesFor(state, robot, b).length > 0);
    return option ? this.sitesFor(state, robot, option)[0] : robot.at;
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
