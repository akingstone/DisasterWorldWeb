/* Liste aller Missionen, geordnet nach Kapiteln. Jede Mission hat eine eigene Datei im Ordner missions/. */
const Missions = {

  /* Ein Kapitel je Klassenstufe. Jedes Kapitel ist ein eigenes, abgeschlossenes Spiel.
     intro = so beginnt die Geschichte, steht vor dem Start.
     tutorials = diese Übungen werden vor dem Kapitel angeboten. Die Übungen selbst haben chapter: 0. */
  chapters: [
    { nr: 1, title: "Den Menschen draußen helfen", grade: "Klasse 5", tutorials: ["t1", "t2", "t3", "t4"],
      intro: "Die sichere Stadt liegt hinter einer hohen Mauer unter einer Schutzkuppel. Ihre Tore öffnen sich nur für Roboter. Draußen fehlt den Arbeitern, Bauern und Flüchtlingen das Nötigste. Jede Frage nach einer Lösung macht die Stadt-KI aufmerksamer, deshalb kostet sie immer mehr Energie." },
    { nr: 2, title: "Katastrophenschutz", grade: "Klasse 6", tutorials: ["t5"],
      intro: "Die Stadt-KI ist repariert und hilft jetzt auch den Menschen draußen. Unfehlbar ist sie nicht. Jede Frage an sie kostet Strom, der draußen fehlt." },
    { nr: 3, title: "Die neue Stadt", grade: "Klasse 7", tutorials: ["t6"],
      intro: "Auf der anderen Seite des Flusses wächst eine neue Stadt. Erst sichert ihr die Küste, dann verbindet ihr beide Städte." },
    { nr: 4, title: "Frieden mit den Rebellen schließen", grade: "Klasse 8", tutorials: ["t5", "t6"],     // nichts Neues, nur zum Auffrischen
      intro: "Beide Städte sind verbunden, aber die Rebellen im Norden leben noch immer in Not. Eure Roboter tragen jetzt 2 Ressourcen." }
  ],

  list: [
    TutorialBewegung, TutorialAktion, TutorialWas, TutorialBauen, TutorialBedingung, TutorialSchleife,
    MissionFabrik, MissionWasserleitung, MissionGewaechshaus, MissionNotunterkuenfte, MissionKiReparieren,
    MissionSolaranlage, MissionInternet, MissionFruehwarnsystem, MissionKiAnlernen, MissionMeer,
    MissionDeiche, MissionHandel, MissionMedizin, MissionRecycling, MissionBegruenen,
    MissionRationslager, MissionSabotage, MissionFrieden, MissionKiRegeln, MissionPlanet,
  ],

  byId(id) {
    return this.list.find((mission) => mission.id === id);
  },

  chapter(chapterNr) {
    return this.chapters.find((chapter) => chapter.nr === chapterNr);
  },

  inChapter(chapterNr) {
    return this.list.filter((mission) => mission.chapter === chapterNr);
  },

  /* "T2" im Tutorial, sonst die Nummer */
  label(mission) {
    return mission.label || String(mission.nr);
  },

  /* Welche Würfel liegen bereit? Ein Tutorial nennt sie selbst (dice), sonst bestimmt sie das Kapitel. */
  diceGroups(mission) {
    return Commands.groups.filter((group) => (mission.dice ? mission.dice.includes(group.id) : group.chapter <= mission.chapter));
  },

  /* Manche Texte hängen von den Mengen (a) und der Zahl der Roboter (n) ab: (a, n) => `…` */
  text(text, { amounts, robots }) {
    return typeof text === "function" ? text(amounts, robots.length) : text;
  },

  /* Die Teamregeln dieser Mission als Sätze, abgelesen aus dem Spielzustand (siehe actions.js) */
  teamRules(state) {
    const verbs = {
      take: (max, what) => `Jeder Roboter holt höchstens ${max}× ${what}.`,
      check: (max) => `Jeder Roboter prüft höchstens ${max === 1 ? "1 Stelle" : `${max} Stellen`}.`,
      clear: (max, what) => `Jeder Roboter räumt höchstens ${max}× ${what} weg.`,
      build: (max, what) => `Jeder Roboter baut höchstens ${max}× ${what}.`,
    };
    const name = ({ type, what, name: ownName }) => ownName
      || (what === "*" ? "etwas" : type === "clear" ? GameMap.obstacleNames[what] : type === "take" ? Things[what].name : "");
    const rules = state.limits.map((limit) => verbs[limit.type](limit.max, name(limit)));
    if (state.searches.length > 0) rules.push("Wer beim Scannen etwas entdeckt, holt es nicht selbst.");
    if (state.targets.some((t) => t.gives)) rules.push("Wer etwas abgibt und dafür etwas Neues bekommt, holt das Neue nicht selbst.");
    const most = {};      // je Material: so viel steckt höchstens in einem Bauwerk
    for (const build of state.builds.filter((b) => b.team)) {
      const total = Object.values(build.cost).reduce((sum, amount) => sum + amount, 0);
      for (const kind of Object.keys(build.cost)) most[kind] = Math.max(most[kind] || 0, total);
    }
    for (const [kind, amount] of Object.entries(most)) {
      rules.push(amount > 1 ? `Wer ${Things[kind].name} bringt, baut damit nicht allein: In jedem Bauwerk steckt mindestens 1 Teil von einem anderen Roboter.`
        : `Wer ${Things[kind].name} bringt, baut nicht selbst damit.`);
    }
    if (state.builds.some((b) => b.notChecker)) rules.push("Wer eine Stelle prüft, baut die Leitung daneben nicht.");
    if (state.builds.some((b) => b.notClearer)) rules.push("Wer ein Feld räumt, baut dort nicht.");
    if (rules.length > 0) rules.push("Am nächsten Tag beginnen diese Regeln von vorn: Dann darf jeder Roboter weitermachen.");
    return [...new Set(rules)];
  },
};
