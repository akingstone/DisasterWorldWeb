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
  isHandled: (s, set) => s.markers.filter((m) => m.set === set).every((m) => m.open && (!m.hit || m.amount === 0)),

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

  /* Anteil je Roboter, wenn sich so viele die Arbeit teilen: fair(5, 4) → 2 */
  fair: (amount, robots) => Math.ceil(amount / robots),

  /* ---------- Für den Lösungsweg (siehe planner.js) ---------- */

  /* "count"-mal denselben Auftrag */
  repeat: (count, job) => Array.from({ length: Math.max(0, count) }, () => job),

  /* 1 Ding holen und abladen: carry("G6", "F6", "material") */
  carry: (from, to, what) => ({ steps: [[from, `sammeln ${what}`], [to, `abladen ${what}`]] }),

  /* Dasselbe mit 2 Dingen auf einmal (ab Kapitel 4) */
  carryTwo: (from, to, what) => ({ steps: [[from, `sammeln ${what}`, `sammeln ${what}`], [to, `abladen ${what}`, `abladen ${what}`]] }),

  /* Auf dem Feld "at" stehen und etwas tun: act("F7", "scannen technik") */
  act: (at, ...commands) => ({ steps: [[at, ...commands]] }),

  /* Vor dem Feld oder der Leitung "at" stehen, hinschauen und etwas tun: face("F6", "reparieren"), face("E4|F4", "leitung") */
  face: (at, ...commands) => ({ steps: [[`>${at}`, ...commands]] }),

  /* Prüfen und nur bei einem Fund etwas tun */
  checkAndDo: (at, what, command) => ({ steps: [[`>${at}`, `pruefen ${what}`, "wenn gefunden dann", command, "ende"]] }),

  /* Das Hindernis auf dem Feld "at" räumen, der Roboter steht davor */
  clear: (at) => ({ steps: [[`>${at}`, "bergen material"]] }),

  /* Einen Menschen oder ein Tier, das ein anderer Roboter entdeckt hat, retten */
  rescue(s, kind, to) {
    const { what } = Things[kind];
    return s.items.filter((i) => i.kind === kind).map((i) => ({ steps: [[i.at, `retten ${what}`], [to, `abladen ${what}`]] }));
  },
};
