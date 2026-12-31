const MissionSolaranlage = {
  id: "m05", nr: 5, chapter: 2, area: 0, title: "Solaranlage errichten", sdg: { nr: 7, name: "Saubere Energie" },
  story: "Draußen gibt es kaum Strom und die alte Solaranlage liegt in Trümmern. Baut sie wieder auf. Auch aus Pflanzenresten lässt sich Energie gewinnen.",
  reward: "Solaranlage und Biogasanlage versorgen die Siedlungen mit Strom.",
  amounts: { modules: [1, 1, 1, 2, 3], remains: [1, 1, 1, 2, 2], windmills: [0, 0, 0, 0, 1] },
  cables: ["A4|A5", "B4|B5"],
  setup(a, random) {
    const [broken] = MissionTools.pick(this.cables, 1, random);
    return {
      sources: [{ at: "A2", kind: "solarmodul" }, { at: "A3", kind: "pflanzenreste" }],
      targets: [
        { at: "C5", kind: "elektroschrott", amount: 1 },
        { at: "B5", kind: "altmodul", amount: 1 },
        { at: "B5", kind: "solarmodul", amount: a.modules },
        { at: "A5", kind: "pflanzenreste", amount: a.remains },
      ],
      searches: [{ at: "B5", what: "technik", kind: "elektroschrott" }],
      markers: this.cables.map((at) => (at === broken
        ? { at, set: "kabel", what: "technik", kind: "stoerung", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "kabel", what: "technik", kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "altmodul", at: ["C5"], sides: ["reparieren"], cost: { elektroschrott: 1 }, max: 1, gives: "altmodul", text: "Das alte Solarmodul funktioniert wieder und liegt bereit" },
        { id: "solaranlage", at: ["B5"], sides: ["gebaeude"], cost: { altmodul: 1, solarmodul: a.modules }, max: 1, team: true, text: "Die Solaranlage steht" },
        { id: "biogas", at: ["A5"], sides: ["gebaeude"], cost: { pflanzenreste: a.remains }, max: 1, team: true, text: "Die Biogasanlage steht" },
        { id: "kabel", at: this.cables, line: "strom", sides: ["reparieren", "leitung"], marker: "kabel", text: "Die Stromleitung ist repariert" },
        { id: "windrad", at: ["C6"], sides: ["gebaeude"], max: a.windmills, text: "Das Windrad dreht sich" },
      ],
      limits: [{ type: "take", what: "solarmodul", max: 2 }],
    };
  },
  tasks: [
    { id: "5.1", groups: [1, 2, 3], text: "Sucht an der Solarfläche (B5) nach Elektroschrott (Technik scannen). Ein anderer Roboter sammelt ihn ein und bringt ihn zur Recyclinganlage (C5).",
      hint: "Der 12-seitige Würfel legt fest, wo der Marker liegt. Elektroschrott gehört zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "C5", "elektroschrott") > 0 },
    { id: "5.2", groups: [1, 2, 3, 4], text: (a) => `Repariert dort das alte Solarmodul (C5) und bringt es zurück zur Solarfläche (B5). Holt ${a.modules} ${a.modules > 1 ? "neue Module" : "neues Modul"} aus der Fabrik (A2) dazu.`, hint: "Solarmodule gehören zu „Technik“.",
      done: (s) => MissionTools.delivered(s, "B5", "altmodul") > 0 && MissionTools.delivered(s, "B5", "solarmodul") >= s.amounts.modules },
    { id: "5.3", groups: [1, 4], text: (a) => `Baut die Solaranlage (B5) mit allen ${a.modules + 1} Modulen${a.windmills ? " und ein Windrad vor der Küste (C6)" : ""}.`, hint: (a) => `Mit „Gebäude“. Der Roboter steht dafür auf B5.${a.windmills ? " Das Windrad baut er vom Ufer aus: auf C5 mit Blick nach Süden." : ""}`,
      done: (s) => MissionTools.built(s, "solaranlage") > 0 && MissionTools.built(s, "windrad") >= s.amounts.windmills },
    { id: "5.4", groups: [1, 2, 3, 4, 5], text: "Prüft die Stromleitung zwischen A4 und A5 und zwischen B4 und B5: Wenn sie defekt ist, dann repariert sie, sonst fahrt weiter.", hint: "Stellt den Roboter auf A5 oder B5, Blick nach Norden: Wenn, Prüfen, Technik, Gefunden?, Dann, Reparieren, Ende. Von A4 und B4 aus geht es auch.",
      done: (s) => MissionTools.isHandled(s, "kabel") },
    { id: "5.5", groups: [1, 2, 3, 4], text: (a) => `Bringt ${a.remains} Pflanzenreste aus den Gärten (A3) zum Kompostplatz (A5) und baut dort die Biogasanlage.`, hint: "Pflanzenreste gehören zu „Pflanze“, gebaut wird mit „Gebäude“.",
      done: (s) => MissionTools.built(s, "biogas") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, act, checkAndDo, build } = MissionTools;
    const jobs = [];
    if (!s.searches[0].done) jobs.push(act("B5", "scannen technik"));
    jobs.push(...s.items.filter((i) => i.kind === "elektroschrott").map((i) => carry(i.at, "C5", "technik")));
    if (delivered(s, "C5", "elektroschrott") && !built(s, "altmodul")) jobs.push(build("C5", "reparieren"));
    if (s.items.some((i) => i.kind === "altmodul")) jobs.push(carry("C5", "B5", "technik"));
    for (const m of s.markers) {
      if (!m.scanned) jobs.push(checkAndDo(s, m.at, "technik", "reparieren"));
      else if (m.hit && m.amount > 0) jobs.push(build(m.at, "reparieren"));
    }
    jobs.push(...repeat(s.amounts.modules - delivered(s, "B5", "solarmodul"), carry("A2", "B5", "technik")));
    jobs.push(...repeat(s.amounts.remains - delivered(s, "A5", "pflanzenreste"), carry("A3", "A5", "pflanze")));
    if (!built(s, "biogas")) jobs.push(build("A5", "gebaeude"));
    jobs.push(...repeat(s.amounts.windmills - built(s, "windrad"), build("C6", "gebaeude")));
    if (!built(s, "solaranlage")) jobs.push(build("B5", "gebaeude"));
    return jobs;
  },
  fact: "SDG 7 heißt „Bezahlbare und saubere Energie“. Solarmodule wandeln Sonnenlicht direkt in Strom um. In einer Biogasanlage entsteht Gas aus Pflanzenresten.",
};
