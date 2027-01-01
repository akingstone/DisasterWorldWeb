/* Liste aller Missionen, geordnet nach Kapiteln. Jede Mission hat eine eigene Datei im Ordner missions/. */
const Missions = {

  /* Ein Kapitel je Klassenstufe. Jedes Kapitel ist ein eigenes, abgeschlossenes Spiel.
     intro = so beginnt die Geschichte, steht vor dem Start.
     maxDice = so viele Würfel passen höchstens in ein Programm, ohne maxDice gibt es keine Grenze.
     tutorials = diese Übungen werden vor dem Kapitel angeboten. Die Übungen selbst haben chapter: 0. */
  chapters: [
    { nr: 1, title: "Den Menschen draußen helfen", grade: "Klasse 5", tutorials: ["t1", "t2", "t3", "t4"],
      intro: "Die sichere Stadt liegt hinter einer hohen Mauer unter einer Schutzkuppel. Ihre Tore öffnen sich nur für Roboter. Draußen fehlt den Arbeitern, Bauern und Flüchtlingen das Nötigste. Jede Frage nach einer Lösung macht die Stadt-KI aufmerksamer, deshalb kostet sie immer mehr Energie." },
    { nr: 2, title: "Katastrophenschutz", grade: "Klasse 6", tutorials: ["t5"],
      intro: "Die Stadt-KI ist repariert und hilft jetzt auch den Menschen draußen. Unfehlbar ist sie nicht. Jede Frage an sie kostet Strom, der draußen fehlt." },
    { nr: 3, title: "Die neue Stadt", grade: "Klasse 7", maxDice: 28, tutorials: ["t6"],
      intro: "Auf der anderen Seite des Flusses wächst eine neue Stadt. Erst sichert ihr die Küste, dann verbindet ihr beide Städte." },
    { nr: 4, title: "Frieden mit den Rebellen schließen", grade: "Klasse 8", maxDice: 28, tutorials: ["t7"],           // keine neuen Würfel, aber Schleife und Bedingung zusammen
      intro: "Beide Städte sind verbunden, aber die Rebellen im Norden leben noch immer in Not. Eure Roboter tragen jetzt 2 Ressourcen." }
  ],

  list: [
    TutorialBewegung, TutorialAktion, TutorialWas, TutorialBauen, TutorialBedingung, TutorialSchleife, TutorialWege,
    MissionFabrik, MissionWasserleitung, MissionGewaechshaus, MissionNotunterkuenfte, MissionKiReparieren,
    MissionSolaranlage, MissionInternet, MissionFruehwarnsystem, MissionKiAnlernen, MissionMeer,
    MissionDeiche, MissionHandel, MissionMedizin, MissionRecycling, MissionBegruenen,
    MissionSabotage, MissionRationslager, MissionFrieden, MissionKiRegeln, MissionPlanet,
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

  /* Die Teamregel (siehe actions.js) als Liste von Sätzen. Leer, wenn sie in dieser Mission nicht vorkommt. */
  teamRules(state) {
    if (!state.builds.some((build) => build.team)) return [];
    return ["Wer etwas zum Bauen bringt, baut nicht allein damit: Mindestens 1 Teil muss ein anderer Roboter gebracht haben. Am nächsten Tag darf jeder damit bauen."];
  },
};
