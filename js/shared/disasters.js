/* Katastrophen der Katastrophen-Uhr.

   Erreicht oder überspringt die Uhr 3, 6 oder 9, kommt am nächsten Morgen die Katastrophe. Sie dauert einen Tag.
   Überspringt die Uhr mehrere auf einmal, kommt nur die schwerste. Endet die Mission vorher, trifft es den ersten Tag der nächsten.

   Jede Katastrophe sperrt Felder: Dort hält niemand an, alle planen einen anderen Weg.
   Nur Kim (immer) und Thabo (Hochwasser) kommen mit „Zwei Felder“ darüber, wenn das Feld dahinter frei ist (siehe Engine.whyBlocked).
   Gesperrt wird nur, was die Mission gerade nicht braucht, und jedes andere Feld bleibt erreichbar (siehe canBlock).

   hour = ab dieser Stunde, fields = so viele Felder sind gesperrt, row = zuerst in dieser Zeile, onlyShore = nur neben Fluss oder Meer, energy = so viel verliert jeder Roboter,
   terrain = als wäre dort Fluss: Wer übers Wasser surft, kommt mit „Zwei Felder“ darüber
   Im Spielzustand:  state.nextDisaster = kommt am nächsten Morgen ("hitze"), state.disaster = heute da ({ id, at: ["E3"] }), sonst null */
const Disasters = {

  list: [
    { id: "hitze", hour: 3, name: "Hitzewelle", level: "leicht", icon: "🔥", block: "ein Buschfeuer", fields: 1,
      story: "Es ist heiß und trocken. Ein Buschfeuer ist ausgebrochen." },
    { id: "flut", hour: 6, name: "Starkregen", level: "mittel", icon: "🌊", block: "Hochwasser", fields: 2, row: "5", onlyShore: true, terrain: "F",
      story: "Es regnet ohne Pause. Das Wasser steigt über die Ufer." },
    { id: "sturm", hour: 9, name: "Wirbelsturm", level: "schwer", icon: "🌪️", block: "ein Wirbelsturm", fields: 2, energy: 2,
      story: "Ein Wirbelsturm zieht über das Land." },
  ],

  byId(id) { return this.list.find((disaster) => disaster.id === id); },

  /* Die Uhr ist von "before" auf "after" vorgerückt: Ist dabei eine Katastrophe fällig geworden? */
  announce(state, before, after) {
    const due = this.list.filter(({ hour }) => before < hour && hour <= after).pop();
    if (due) state.nextDisaster = due.id;
  },

  /* Morgens: Die Katastrophe von gestern ist vorbei, die angekündigte bricht aus. */
  startDay(state) {
    const disaster = this.byId(state.nextDisaster);
    state.disaster = null;
    state.nextDisaster = null;
    if (!disaster) return;
    state.disaster = { id: disaster.id, at: [] };
    for (let i = 0; i < disaster.fields; i++) {
      const fields = this.fieldsFor(state, disaster);
      if (fields.length) state.disaster.at.push(fields[Math.floor(Engine.randomNumber(state) * fields.length)]);
    }
    for (const robot of state.robots) robot.energy = Math.max(0, robot.energy - (disaster.energy || 0));
  },

  /* Die Katastrophe, die dieses Feld heute sperrt, oder undefined */
  at(state, field) {
    return state.disaster && state.disaster.at.includes(field) ? this.byId(state.disaster.id) : undefined;
  },

  /* ---------- Welche Felder darf es treffen? ----------
     Wenn möglich eins neben einem Feld der Mission, damit die Gruppe wirklich umplanen muss. Die sichere Stadt schützt ihre Kuppel. */
  fieldsFor(state, { row = "", onlyShore }) {
    const needed = this.neededFields(state);
    const fields = [...Actions.reachableFields(state)].filter((field) => (!onlyShore || this.isShore(field)) && !GameMap.isInCity(field)
      && !needed.has(field) && !this.at(state, field) && this.canBlock(state, field, needed));
    const first = (list, matches) => (list.some(matches) ? list.filter(matches) : list);
    return first(first(fields, (at) => at.endsWith(row)), (at) => this.inFrontOf([at]).some((field) => needed.has(field)));
  },

  isShore(field) {
    return this.inFrontOf([field]).map((at) => GameMap.toPosition(at)).some(({ x, y }) => "FM".includes(GameMap.terrainAt(x, y)));
  },

  /* Diese Felder bleiben immer frei: Startfelder, Roboter und alles, womit die Mission zu tun hat */
  neededFields(state) {
    const sites = [
      ...GameMap.areas[Engine.mission(state).area].bases, ...GameMap.depots, ...state.robots.flatMap(({ at, base }) => [at, base]),
      ...[...state.sources, ...state.targets, ...state.markers, ...state.searches, ...state.obstacles, ...state.items].map(({ at }) => at),
      ...state.sources.flatMap(({ shore = [] }) => shore),
      ...state.builds.flatMap(({ at, pile }) => (pile ? [...at, pile] : at)),
      ...Object.keys(state.placed).map((key) => key.split(":")[0]),
    ];
    return new Set(sites.flatMap((site) => GameMap.fieldsOf(site)));
  },

  /* Kommt man noch überall hin, wenn dieses Feld auch gesperrt ist? Das gilt mit und ohne Weg durch die Stadt,
     denn mit einem Menschen oder Tier bleiben die Tore zu. Vor Geröll oder die kaputte Brücke muss man nur gelangen (inFrontOf). */
  canBlock(state, field, needed) {
    const blocked = { ...state, disaster: { ...state.disaster, at: [...state.disaster.at, field] } };
    const outside = GameMap.city.gates.flatMap((gate) => GameMap.fieldsOf(gate)).find((at) => !GameMap.isInCity(at) && at !== field);
    return [[], [outside, ["tier"]]].every(([from, load]) => {
      const before = Actions.reachableFields(state, from, load);
      const after = Actions.reachableFields(blocked, from, load);
      const [frontBefore, frontAfter] = [before, after].map((fields) => new Set(this.inFrontOf([...fields])));
      return [...before].every((at) => at === field || after.has(at))
        && [...needed].every((at) => !frontBefore.has(at) || frontAfter.has(at));
    });
  },

  /* Alle Felder, die direkt vor einem Roboter liegen können, der auf einem dieser Felder steht */
  inFrontOf(fields) {
    return fields.flatMap((at) => Engine.directions.map((facing) => Engine.fieldInFront({ at, facing }))).filter(Boolean);
  },

  /* ---------- Texte ---------- */
  text(state) {
    const { id, at } = state.disaster;
    const { energy } = this.byId(id);
    const fields = at.length > 1 ? `${at.join(" und ")} sind` : `${at[0]} ist`;
    return `${at.length ? `${fields} heute gesperrt. ` : ""}${energy ? `Jeder Roboter verliert ${energy} Energie. ` : ""}Morgen ist es vorbei.`;
  },
};
