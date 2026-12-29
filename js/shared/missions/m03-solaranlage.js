const MissionSolaranlage = {
  id: "m03", nr: 3, chapter: 1, area: 1, title: "Solaranlage errichten", sdg: { nr: 7, name: "Saubere Energie" },
  story: "Der Strom ist knapp und die alte Solaranlage liegt in Trümmern. Baut sie wieder auf.",
  reward: "Die Solaranlage versorgt das Flüchtlings-Lager mit Energie.",
  setup: (n) => ({
    sources: [{ at: "F6", kind: "solarmodul" }],
    targets: [
      { at: "E6", kind: "elektroschrott", amount: 1 },
      { at: "F7", kind: "altmodul", amount: 1 },
      { at: "F7", kind: "solarmodul", amount: n },
    ],
    searches: [{ at: "F7", what: "technik", kind: "elektroschrott" }],
    builds: [
      { id: "altmodul", at: ["E6"], sides: ["reparieren"], cost: { elektroschrott: 1 }, max: 1, gives: "altmodul", text: "Das alte Solarmodul funktioniert wieder und liegt bereit" },
      { id: "solaranlage", at: ["F7"], sides: ["gebaeude"], cost: { altmodul: 1, solarmodul: n }, max: 1, team: true, text: "Die Solaranlage steht" },
    ],
    limits: [{ type: "take", what: "solarmodul", max: MissionTools.fair(n, n - 1) }],
  }),
  tasks: [
    { id: "3.1", groups: [1, 2, 3], text: "Sucht an der Solarfläche (F7) nach Elektroschrott (Technik scannen). Ein anderer Roboter sammelt ihn ein und bringt ihn zur Reparatur-Station (E6).",
      hint: "Der 12-seitige Würfel legt fest, wo der Marker liegt. Elektroschrott gehört zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "E6", "elektroschrott") > 0 },
    { id: "3.2", groups: [1, 2, 3, 4], text: "Repariert das alte Solarmodul (E6) und bringt es zurück zur Solarfläche (F7).", hint: "Solarmodule gehören zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "F7", "altmodul") > 0 },
    { id: "3.3", groups: [1, 2, 3], text: (n) => `Holt ${n} neue Solarmodule aus der Fabrik (F6) und bringt sie zur Solarfläche (F7).`,
      done: (s) => MissionTools.delivered(s, "F7", "solarmodul") >= s.robots.length },
    { id: "3.4", groups: [1, 4], text: (n) => `Baut die Solaranlage (F7) mit allen ${n + 1} Modulen.`, hint: "Mit „Gebäude“. Der Roboter steht daneben und schaut zur Solarfläche.",
      done: (s) => MissionTools.built(s, "solaranlage") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, act, face } = MissionTools;
    const jobs = [];
    if (!s.searches[0].done) jobs.push(act("F7", "scannen technik"));
    jobs.push(...s.items.filter((i) => i.kind === "elektroschrott").map((i) => carry(i.at, "E6", "technik")));
    if (delivered(s, "E6", "elektroschrott") && !built(s, "altmodul")) jobs.push(face("E6", "reparieren"));
    if (s.items.some((i) => i.kind === "altmodul")) jobs.push(carry("E6", "F7", "technik"));
    jobs.push(...repeat(s.robots.length - delivered(s, "F7", "solarmodul"), carry("F6", "F7", "technik")));
    if (jobs.length === 0) jobs.push(face("F7", "gebaeude"));
    return jobs;
  },
  fact: "SDG 7 heißt „Bezahlbare und saubere Energie“. Solarmodule wandeln Sonnenlicht direkt in Strom um.",
};
