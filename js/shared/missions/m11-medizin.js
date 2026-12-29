const MissionMedizin = {
  id: "m11", nr: 11, chapter: 3, area: 3, title: "Medizin liefern", sdg: { nr: 3, name: "Gesundheit" },
  story: "Im Krankenhaus der alten Heimatstadt gehen die Medikamente aus und die neue Stadt hat noch gar keine Krankenstation.",
  reward: "Die neue Stadt hat eine Krankenstation.",
  setup: (n) => ({
    sources: [{ at: "K8", kind: "heilpflanze" }],
    targets: [{ at: "K6", kind: "heilpflanze", amount: n + 1 }, { at: "J8", kind: "medizin", amount: 1 }],
    builds: [
      { id: "krankenstation", at: ["K6"], sides: ["gebaeude"], max: 1, text: "Die Krankenstation steht" },
      { id: "medizin", at: ["K6"], sides: ["reparieren"], cost: { heilpflanze: n + 1 }, max: 1, team: true, needs: ["krankenstation"], needsText: "Erst muss die Krankenstation stehen.", gives: "medizin", text: "1 Medizin ist fertig und liegt bereit" },
    ],
    limits: [{ type: "take", what: "heilpflanze", max: MissionTools.fair(n + 1, n - 1) }],
  }),
  tasks: [
    { id: "11.1", groups: [1, 4], text: "Baut in der Kolonie (K6) eine Krankenstation.", hint: "Mit „Gebäude“, zum Beispiel von der Basis (K7) aus mit Blick nach Norden.", done: (s) => MissionTools.built(s, "krankenstation") > 0 },
    { id: "11.2", groups: [1, 2, 3, 6], text: (n) => `Bringt ${n + 1} Heilpflanzen einzeln vom Kräuterfeld (K8) in die Krankenstation (K6). Wiederholt: hinfahren, sammeln, zurückfahren, abladen.`, hint: "Mit „Sammeln“, „Abladen“ und „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "K6", "heilpflanze") > s.robots.length },
    { id: "11.3", groups: [1, 4], text: (n) => `Stellt in der Krankenstation (K6) aus den ${n + 1} Heilpflanzen Medizin her.`, hint: "Mit „Reparieren“.", done: (s) => MissionTools.built(s, "medizin") > 0 },
    { id: "11.4", groups: [1, 2, 3], text: "Bringt 1 Medizin zum Hafen (J8). Das Schiff nimmt sie mit ins Krankenhaus der anderen Stadt.", hint: "Medizin aus Heilpflanzen gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "J8", "medizin") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, face } = MissionTools;
    const jobs = [];
    const missing = s.robots.length + 1 - delivered(s, "K6", "heilpflanze");
    if (!built(s, "krankenstation")) jobs.push(face("K6", "gebaeude"));
    jobs.push(...repeat(missing, carry("K8", "K6", "pflanze")));
    if (jobs.length === 0 && !built(s, "medizin")) jobs.push(face("K6", "reparieren"));
    if (built(s, "medizin")) jobs.push(carry("K6", "J8", "pflanze"));
    return jobs;
  },
  fact: "SDG 3 heißt „Gesundheit und Wohlergehen“. Viele Medikamente gehen auf Wirkstoffe aus Pflanzen zurück.",
};
