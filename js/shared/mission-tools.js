/* Kleine Helfer, mit denen die Missionsdateien kurz bleiben.
   s = Spielzustand, n = Zahl der Roboter */
const MissionTools = {

  /* ---------- Für die Aufgaben: Was ist geschafft? ---------- */
  delivered: (s, at, kind) => s.delivered[`${at}:${kind}`] || 0,
  built: (s, id) => s.built.filter((b) => b.id === id).length,
  builtAt: (s, id, at) => s.built.some((b) => b.id === id && b.at === at),
  isFree: (s, at) => !s.obstacles.some((o) => o.at === at),
  isScanned: (s, kind) => s.markers.filter((m) => m.kind === kind).every((m) => m.scanned),

  /* Prüf-Aufgabe erledigt: jeder Marker ist umgedreht, und wo etwas war, wurde es erledigt */
  isHandled: (s, scan) => s.markers.filter((m) => m.scan === scan).every((m) => m.open && (!m.hit || m.amount === 0)),

  /* ---------- Für den Aufbau ---------- */

  /* Wählt "count" zufällige Felder aus der Liste */
  pick(fields, count, random) {
    const rest = fields.slice();
    const chosen = [];
    while (chosen.length < count) chosen.push(rest.splice(Math.floor(random() * rest.length), 1)[0]);
    return chosen;
  },

  /* Verteilt eine Menge gleichmäßig: share(3, 2) → [2, 1] */
  share(amount, parts) {
    return Array.from({ length: parts }, (_, i) => Math.floor((amount + parts - 1 - i) / parts));
  },

  /* ---------- Für den Lösungsweg (siehe planner.js) ---------- */

  /* "count"-mal denselben Auftrag */
  repeat: (count, job) => Array.from({ length: Math.max(0, count) }, () => job),

  /* 1 Ding holen und abladen: carry("G6", "F6", "3.3") */
  carry: (from, to, code) => ({ steps: [[from, code], [to, code]] }),

  /* Etwas auf dem Feld "at" tun: act("F6", "4.1") */
  act: (at, ...codes) => ({ steps: [[at, ...codes]] }),

  /* Das Hindernis auf dem Feld "at" räumen, der Roboter steht davor */
  clear: (at) => ({ steps: [[`>${at}`, "3.4"]] }),

  /* Einen gefundenen Marker holen, aber nicht mit dem Roboter, der ihn gefunden hat */
  fetch(s, kind, to, code) {
    return s.items.filter((i) => i.kind === kind).map((i) => ({ not: i.foundBy, steps: [[i.at, code], [to, code]] }));
  },
};
