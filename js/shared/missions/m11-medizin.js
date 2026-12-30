const MissionMedizin = {
  id: "m11", nr: 11, chapter: 3, area: 2, title: "Medizin liefern", sdg: { nr: 3, name: "Gesundheit" },
  story: "Im Krankenhaus der alten Heimatstadt gehen die Medikamente aus, und die neue Stadt hat noch gar keine Krankenstation.",
  reward: "Die neue Stadt hat eine Krankenstation.",
  amounts: { herbs: [4, 4, 5, 5, 6], medicine: [1, 1, 2, 2, 3] },
  maxDice: 22,
  setup: (a) => ({
    sources: [{ at: "J3", kind: "heilpflanze" }, { at: "G5", kind: "wasser", shore: ["H5"] }],
    targets: [
      { at: "H3", kind: "heilpflanze", amount: a.herbs },
      { at: "H3", kind: "wasser", amount: 1 },
      { at: "H5", kind: "medizin", amount: a.medicine },
    ],
    builds: [
      { id: "krankenstation", at: ["H3"], sides: ["gebaeude"], max: 1, text: "Die Krankenstation steht" },
      { id: "medizin", at: ["H3"], sides: ["herstellen"], cost: { wasser: 1, heilpflanze: a.herbs }, max: 1, team: true, needs: ["krankenstation"], needsText: "Erst muss die Krankenstation stehen.",
        gives: "medizin", givesAmount: a.medicine, text: `Fertig: ${a.medicine} Medizin liegt bereit` },
    ],
  }),
  tasks: [
    { id: "11.1", groups: [1, 4], text: "Baut in der Kolonie (H3) eine Krankenstation.", hint: "Mit „Gebäude“, zum Beispiel von der Basis (H4) aus mit Blick nach Norden.", done: (s) => MissionTools.built(s, "krankenstation") > 0 },
    { id: "11.2", groups: [1, 2, 3, 6], text: (a) => `Bringt ${a.herbs} Heilpflanzen einzeln vom Kräuterfeld (J3) in die Krankenstation (H3). Wiederholt: hinfahren, sammeln, zurückfahren, abladen.`, hint: "Mit „Sammeln“, „Abladen“ und „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "H3", "heilpflanze") >= s.amounts.herbs },
    { id: "11.3", groups: [1, 2, 3], text: "Holt am Hafen (H5) 1 Wasser aus dem Fluss und bringt es in die Krankenstation (H3).", hint: "Der Roboter schöpft vom Hafen aus: Er steht auf H5.",
      done: (s) => MissionTools.delivered(s, "H3", "wasser") > 0 },
    { id: "11.4", groups: [1, 4], text: (a) => `Stellt in der Krankenstation (H3) aus Heilpflanzen und Wasser ${a.medicine} Medizin her.`, hint: "Einmal „Herstellen“ reicht.", done: (s) => MissionTools.built(s, "medizin") > 0 },
    { id: "11.5", groups: [1, 2, 3], text: (a) => `Bringt ${a.medicine} Medizin zum Hafen (H5). Das Schiff nimmt sie mit ins Krankenhaus der anderen Stadt.`, hint: "Medizin aus Heilpflanzen gehört zu „Pflanze“.",
      done: (s) => MissionTools.delivered(s, "H5", "medizin") >= s.amounts.medicine },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, face } = MissionTools;
    const jobs = [];
    if (!built(s, "krankenstation")) jobs.push(face("H3", "gebaeude"));
    jobs.push(...repeat(s.amounts.herbs - delivered(s, "H3", "heilpflanze"), carry("J3", "H3", "pflanze")));
    if (!delivered(s, "H3", "wasser")) jobs.push(carry("H5", "H3", "wasser"));
    if (!built(s, "medizin")) jobs.push(face("H3", "herstellen"));
    else jobs.push(...repeat(s.amounts.medicine - delivered(s, "H5", "medizin"), carry("H3", "H5", "pflanze")));
    return jobs;
  },
  fact: "SDG 3 heißt „Gesundheit und Wohlergehen“. Viele Medikamente gehen auf Wirkstoffe aus Pflanzen zurück.",
};
