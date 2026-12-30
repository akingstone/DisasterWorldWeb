/* Liste aller Missionen, geordnet nach Kapiteln. Jede Mission hat eine eigene Datei im Ordner missions/. */
const Missions = {

  /* Ein Kapitel je Klassenstufe. Jedes Kapitel ist ein eigenes, abgeschlossenes Spiel.
     tutorials = diese Übungen werden vor dem Kapitel angeboten. Die Übungen selbst haben chapter: 0. */
  chapters: [
    { nr: 1, title: "Eigene Stadt und Umland aufbauen", grade: "Klasse 5", tutorials: ["t1", "t2", "t3", "t4"] },
    { nr: 2, title: "Katastrophenschutz", grade: "Klasse 6", tutorials: ["t5"] },
    { nr: 3, title: "Neue Stadt und Umland aufbauen", grade: "Klasse 7", tutorials: ["t6"] },
    { nr: 4, title: "Frieden mit den Rebellen schließen", grade: "Klasse 8", tutorials: ["t5", "t6"] },     // nichts Neues, nur zum Auffrischen
  ],

  list: [
    TutorialBewegung, TutorialAktion, TutorialWas, TutorialBauen, TutorialBedingung, TutorialSchleife,
    MissionFabrik, MissionWasserleitung, MissionSolaranlage, MissionGewaechshaus,
    MissionNotunterkuenfte, MissionInternet, MissionFruehwarnsystem, MissionMeer,
    MissionDeiche, MissionHandel, MissionMedizin, MissionRecycling, MissionBegruenen,
    MissionRationslager, MissionSabotage, MissionFrieden, MissionPlanet,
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

  /* Manche Texte hängen von der Zahl der Roboter ab */
  text(text, robotCount) {
    return typeof text === "function" ? text(robotCount) : text;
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
    for (const build of state.builds.filter((b) => b.team)) {
      const [[kind, amount]] = Object.entries(build.cost).slice(-1);
      rules.push(amount > 1 ? `Wer ${Things[kind].name} bringt, baut damit nicht allein: Mindestens 1 Teil kommt von einem anderen Roboter.`
        : `Wer ${Things[kind].name} bringt, baut nicht selbst damit.`);
    }
    if (state.builds.some((b) => b.notChecker)) rules.push("Wer eine Stelle prüft, repariert sie nicht.");
    if (state.builds.some((b) => b.notClearer)) rules.push("Wer ein Feld räumt, baut dort nicht.");
    if (rules.length > 0) rules.push("Am nächsten Tag beginnen diese Regeln von vorn: Dann darf jeder Roboter weitermachen.");
    return [...new Set(rules)];
  },
};
