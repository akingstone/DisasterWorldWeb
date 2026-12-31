/* Kleine Helfer, mit denen die Missionsdateien kurz bleiben.
   s = Spielzustand, a = Mengen dieser Mission (siehe amounts) */
const MissionTools = {

  /* Jede Mission nennt unter "amounts" ihre Mengen für 2, 3, 4, 5 und 6 Roboter (2 nur, falls Rules.minRobots wieder 2 ist):
       amounts: { rubble: [1, 1, 2, 2, 3] }     bei 4 Robotern also 2 Trümmer
     Daraus wird für die Gruppe im Spiel { rubble: 2 }. Wer eine Mission leichter oder schwerer machen will, ändert nur diese Zahlen. */
  amounts({ amounts = {} }, robotCount) {
    return Object.fromEntries(Object.entries(amounts).map(([name, row]) => [name, row[robotCount - 2]]));
  },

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

  /* 1 Ding holen und abladen: carry("C2", "F4", "material") */
  carry: (from, to, what) => ({ steps: [[from, `sammeln ${what}`], [to, `abladen ${what}`]] }),

  /* Müll oder Trümmer vor dem Roboter bergen und als Ladung wegbringen */
  clearAndCarry: (at, to) => ({ steps: [[`>${at}`, "bergen material"], [to, "abladen material"]] }),

  /* Dasselbe wie carry mit 2 Dingen auf einmal (ab Kapitel 4) */
  carryTwo: (from, to, what) => ({ steps: [[from, `sammeln ${what}`, `sammeln ${what}`], [to, `abladen ${what}`, `abladen ${what}`]] }),

  /* Auf dem Feld "at" stehen und etwas tun: act("A5", "scannen technik") */
  act: (at, ...commands) => ({ steps: [[at, ...commands]] }),

  /* Vor dem Feld oder der Leitung "at" stehen, hinschauen und etwas tun: face("A2", "pruefen technik") */
  face: (at, ...commands) => ({ steps: [[`>${at}`, ...commands]] }),

  /* Etwas bauen, dort wo man dafür stehen muss: build("A2", "reparieren"), build("C2|D2", "leitung") */
  build: (at, ...commands) => ({ steps: [[`+${at}`, ...commands]] }),

  /* Prüfen und nur bei einem Fund bauen: Wenn Prüfen Technik Gefunden? Dann … Ende. Mehrere Stellen in einer Reihe gehen in einem Zug.
     Geprüft wird von davor, gebaut auf dem Feld, deshalb fährt der Roboter im Dann-Teil erst vor.
     Bei Leitungen und auf dem Wasser bleibt er stehen. */
  checkAndDo(s, sites, what, command) {
    const canEnter = (at) => !GameMap.isLine(at) && Engine.isDrivable(s, at);
    return { steps: [sites].flat().map((at) => [`>${at}`, `wenn pruefen ${what} gefunden dann`, ...(canEnter(at) ? ["vor"] : []), command, "ende"]) };
  },

  /* Das Hindernis auf dem Feld "at" räumen, der Roboter steht davor */
  clear: (at) => ({ steps: [[`>${at}`, "bergen material"]] }),

  /* Einen Menschen oder ein Tier, das ein anderer Roboter entdeckt hat, retten */
  rescue(s, kind, to) {
    const { what } = Things[kind];
    return s.items.filter((i) => i.kind === kind).map((i) => ({ steps: [[i.at, `retten ${what}`], [to, `abladen ${what}`]] }));
  },
};
