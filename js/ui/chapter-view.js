/* Kapitelübersicht und die Statistik am Ende eines Kapitels. */
const ChapterView = {

  /* ---------- Übersicht ---------- */
  show() {
    Player.stopTimer();
    stopSpeaking();
    $("tutorialDialog").close();
    $("statisticsDialog").close();
    this.draw();
    if (!$("chapterDialog").open) $("chapterDialog").showModal();
    App.redraw(false);
  },

  draw() {
    this.drawRobotCount();
    $("chapters").innerHTML = "";
    for (const chapter of Missions.chapters) this.drawChapter(chapter);
  },

  /* Einmal wählen, gilt für alle Kapitel */
  drawRobotCount() {
    const select = $("robotCount");
    select.innerHTML = "";
    for (let n = Rules.minRobots; n <= Rules.maxRobots; n++) createElement("option", { value: n, text: n }, select);
    select.value = String(Game.settings.robotCount);
    select.onchange = () => Game.setRobotCount(Number(select.value));
  },

  statusText(run) {
    if (!run) return "Noch nicht begonnen";
    if (run.status === "done") return `🏆 Abgeschlossen, ${Game.points(run)} Punkte`;
    if (run.status === "lost") return "🕛 Mitternacht erreicht, das Kapitel beginnt von vorn";
    return `Läuft: Mission ${run.results.length + 1} von ${run.missions.length}${run.rules.clockOn ? `, Uhr auf ${run.clock}` : ""}, ${run.heroes.length} Roboter`;
  },

  drawChapter(chapter) {
    const run = Game.runs[chapter.nr];
    const card = createElement("article", { class: "chapter" }, $("chapters"));
    createElement("h3", { text: `Kapitel ${chapter.nr}: ${chapter.title}` }, card);
    createElement("p", { class: "muted", text: `${chapter.grade} · ${this.statusText(run)}` }, card);
    const list = createElement("ol", { class: "chapter-missions" }, card);
    Missions.inChapter(chapter.nr).forEach((mission, index) => {
      const result = run && run.results[index];
      const mark = result ? ` ${result.solved === result.tasks ? "✓" : `${result.solved}/${result.tasks}`}` : "";
      createElement("li", { class: result ? "done" : "", text: `${Missions.label(mission)} ${mission.title}${mark}` }, list);
    });

    const row = createElement("div", { class: "chapter-actions" }, card);
    if (run && run.status === "playing") {
      createElement("button", { class: "primary", text: "Weiterspielen" }, row).addEventListener("click", () => {
        if (Game.open(chapter.nr)) this.enter();
      });
    }
    if (run && run.status !== "playing") {
      createElement("button", { class: "secondary", text: "Statistik" }, row).addEventListener("click", () => this.showStatistics(chapter.nr));
    }
    const { tutorial } = Game.runs;
    if (tutorial && tutorial.next === chapter.nr && tutorial.status === "playing") {
      createElement("button", { class: "primary", text: `Tutorial fortsetzen (${tutorial.results.length + 1} von ${tutorial.missions.length})` }, row).addEventListener("click", () => {
        if (Game.open("tutorial")) this.enter();
      });
    }

    // Ein begonnenes Kapitel neu zu starten löscht alles darin, deshalb zweimal drücken
    const start = createElement("button", { class: run ? "small-btn" : "primary", text: run ? "Von vorn beginnen" : "Starten" }, row);
    let isSure = !run;
    start.addEventListener("click", () => {
      if (!isSure) {
        isSure = true;
        start.textContent = "Wirklich? Der Fortschritt in diesem Kapitel geht verloren";
        return;
      }
      this.offerTutorial(chapter);
    });
  },

  /* ---------- Vor dem Kapitel: Tutorial, ja oder nein? ---------- */
  offerTutorial(chapter) {
    const missions = chapter.tutorials.map((id) => Missions.byId(id));
    $("tutorialTitle").textContent = `Vor Kapitel ${chapter.nr}: Möchtet ihr üben?`;
    $("tutorialIntro").textContent = chapter.intro;
    $("tutorialText").textContent = `Das Tutorial zeigt die Würfel, die ihr in diesem Kapitel braucht. Dort ist alles kostenlos und die Katastrophen-Uhr steht still.`;
    $("tutorialList").innerHTML = missions.map((mission) => `<li>${mission.title}</li>`).join("");
    const begin = (start) => () => {
      $("tutorialDialog").close();
      start();
      this.enter(true);
    };
    $("btnTutorial").onclick = begin(() => Game.startTutorial(chapter.nr));
    $("btnNoTutorial").onclick = begin(() => Game.startChapter(chapter.nr));
    $("tutorialDialog").showModal();
  },

  /* isNew = die Mission beginnt gerade und wird vorgelesen */
  enter(isNew = false) {
    $("chapterDialog").close();
    if (isNew) App.beginMission();
    else App.showMission();
    Player.showEndIfOver();
    if (!SaveGame.load("seenHelp3", false)) {
      $("helpDialog").showModal();
      SaveGame.save("seenHelp3", true);
    }
  },

  /* ---------- Statistik ---------- */
  showStatistics(chapterNr) {
    const run = Game.runs[chapterNr];
    const chapter = Missions.chapter(Number(chapterNr));
    const sum = (name) => run.results.reduce((total, result) => total + result[name], 0);
    const saved = (name) => run.results.reduce((total, result) => total + (result[name] || 0), 0);     // alte Spielstände haben das noch nicht
    const open = sum("tasks") - sum("solved");
    const isDone = run.status === "done";
    const title = !isDone ? `🕛 Mitternacht in Kapitel ${chapter.nr}` : `🏆 Kapitel ${chapter.nr} erfolgreich abgeschlossen`;
    const text = !isDone ? "Die Katastrophe war schneller. Beginnt das Kapitel von vorn, dann steht die Uhr wieder auf 0."
      : open === 0 ? `„${chapter.title}“ ist geschafft, alle Aufgaben sind gelöst.`
        : `„${chapter.title}“ ist geschafft. ${open} Aufgabe(n) sind offen geblieben.`;
    const points = Game.points(run);
    const facts = [
      ["Aufgaben gelöst", `${sum("solved")} von ${sum("tasks")}`],
      ["Tage", sum("days")],
      ["Katastrophen-Uhr", run.rules.clockOn ? `${run.clock} von ${Rules.midnight}` : "aus"],
      ["Lösungsvorschläge", sum("hints")],
      ["Stromausfälle", sum("outages")],
      ["Mit Schleifen gespart", `${saved("plainDice") - saved("loopDice")} Würfel`],
      ["Mit Bedingungen gespart", `${saved("savedEnergy")} Energie`],
      ["Gruppenpunkte", `${points} = ${Panels.binaryText(points)}`],
    ];
    const missionRows = run.results.map((result) => {
      const mission = Missions.byId(result.id);
      return [`${Missions.label(mission)} ${mission.title}`, `${result.solved} von ${result.tasks}`, result.days,
        run.rules.clockOn ? `+${result.hours}` : "–", result.hints, result.outages];
    });
    const robotRows = run.heroes.map((hero, id) => {
      const total = (name) => run.results.reduce((all, result) => all + result.robots[id][name], 0);
      return [Heroes[hero].name, total("actions"), total("dice"), total("fields"), total("energy")];
    });

    $("statisticsBody").innerHTML =
      `<h2>${title}</h2>
       <p>${text}</p>
       <dl class="facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}</dl>
       <h3>Missionen</h3>
       ${this.table(["Mission", "Aufgaben", "Tage", "Uhr", "Vorschläge", "Stromausfälle"], missionRows)}
       <h3>Euer Team</h3>
       ${this.table(["Roboter", "Aktionen", "Würfel", "Felder gefahren", "Energie verbraucht"], robotRows)}`;
    $("chapterDialog").close();
    if (!$("statisticsDialog").open) $("statisticsDialog").showModal();
  },

  table(head, rows) {
    return `<div class="table-wrap"><table>
      <thead><tr>${head.map((text) => `<th scope="col">${text}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((text) => `<td>${text}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  },
};
