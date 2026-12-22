const MissionSolaranlage = {
  id: "m03", nr: 3, chapter: 1, title: "Solaranlage errichten", sdg: { nr: 7, name: "Saubere Energie" },
  story: "Der Strom ist knapp und die alte Solaranlage liegt in Trümmern. Baut sie wieder auf.",
  reward: "Die Solaranlage versorgt das Flüchtlings-Lager mit Energie.",
  setup: (n) => ({
    sources: [{ at: "F6", kind: "solarmodul" }],
    targets: [
      { at: "E6", kind: "elektroschrott", amount: 1 },
      { at: "F7", kind: "altmodul", amount: 1 },
      { at: "F7", kind: "solarmodul", amount: n },
    ],
    searches: [{ at: "F7", scan: 5, kind: "elektroschrott" }],
    builds: [
      { id: "altmodul", at: ["E6"], sides: [1], cost: { elektroschrott: 1 }, max: 1, gives: "altmodul", text: "Das alte Solarmodul funktioniert wieder und liegt bereit" },
      { id: "solaranlage", at: ["F7"], sides: [4], cost: { altmodul: 1, solarmodul: n }, max: 1, text: "Die Solaranlage steht" },
    ],
  }),
  tasks: [
    { id: "3.1", groups: [1, 2, 3], text: "Sucht an der Solarfläche (F7) nach Elektroschrott (Material scannen). Ein anderer Roboter birgt ihn und bringt ihn zur Reparatur-Station (E6).",
      hint: "Der 12-seitige Würfel legt fest, wo der Marker liegt. Aufnehmen und abladen mit „Gegenstand bergen“ (3.4).",
      done: (s) => MissionTools.delivered(s, "E6", "elektroschrott") > 0 },
    { id: "3.2", groups: [1, 3, 4], text: "Repariert das alte Solarmodul (E6) und bringt es zurück zur Solarfläche (F7).", hint: "Solarmodule gehören zu „Metall“ (3.3).",
      done: (s) => MissionTools.delivered(s, "F7", "altmodul") > 0 },
    { id: "3.3", groups: [1, 3], text: (n) => `Holt ${n} neue Solarmodule aus der Fabrik (F6) und bringt sie zur Solarfläche (F7).`,
      done: (s) => MissionTools.delivered(s, "F7", "solarmodul") >= s.robots.length },
    { id: "3.4", groups: [1, 4], text: (n) => `Baut die Solaranlage (F7) mit allen ${n + 1} Modulen.`, hint: "Mit „Gebäude“ (4.4).",
      done: (s) => MissionTools.built(s, "solaranlage") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, act, fetch } = MissionTools;
    const jobs = [];
    if (!s.searches[0].done) jobs.push(act("F7", "2.5"));
    jobs.push(...fetch(s, "elektroschrott", "E6", "3.4"));
    if (delivered(s, "E6", "elektroschrott") && !built(s, "altmodul")) jobs.push(act("E6", "4.1"));
    if (s.items.some((i) => i.kind === "altmodul")) jobs.push(carry("E6", "F7", "3.3"));
    jobs.push(...repeat(s.robots.length - delivered(s, "F7", "solarmodul"), carry("F6", "F7", "3.3")));
    if (jobs.length === 0) jobs.push(act("F7", "4.4"));
    return jobs;
  },
  fact: "SDG 7 heißt „Bezahlbare und saubere Energie“. Solarmodule wandeln Sonnenlicht direkt in Strom um.",
};
