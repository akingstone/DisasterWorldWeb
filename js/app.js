/* Start der Seite: Spielstand laden, alles zeichnen und die Knöpfe verbinden. */
const App = {

  start() {
    Game.load();
    SettingsView.init();
    this.connectButtons();
    this.showMission();
    if (Game.state.status !== "playing") Panels.showResult(0);
    else if (!SaveGame.load("seenHelp2", false)) {
      $("helpDialog").showModal();
      SaveGame.save("seenHelp2", true);
    }
  },

  /* Nach dem Laden oder Wechseln einer Mission: alles neu zeichnen */
  showMission() {
    Player.stopTimer();
    Player.clearResults();
    MapView.drawMap();
    ProgramView.drawDice();
    Panels.drawPoints();
    Panels.clearLog();
    Panels.log(`Tag ${Game.state.day}: Plant das Programm für einen Roboter und führt es aus.`);
    this.redraw(false);
  },

  startMission(missionId, robotCount) {
    Game.start(missionId, robotCount);
    this.showMission();
  },

  restart() {
    Game.restart();
    this.showMission();
  },

  /* Alles, was sich nach einem Befehl ändern kann */
  redraw(animate = true) {
    MapView.drawState(Game.state, animate);
    Panels.draw();
    DecisionsView.draw();
    ProgramView.draw();
    SettingsView.drawPicks();
  },

  connectButtons() {
    const onClick = (id, action) => $(id).addEventListener("click", action);

    onClick("btnRun", () => Player.run());
    onClick("btnStep", () => Player.singleStep());
    onClick("btnPause", () => Player.pause());
    onClick("btnUndo", () => Player.undo());
    onClick("btnNight", () => Player.endDay());
    onClick("btnFinish", () => Player.finish());
    onClick("btnRestart", () => this.restart());
    onClick("btnSuggest", () => Player.suggest());

    onClick("btnLeft", () => ProgramView.moveSelected(-1));
    onClick("btnRight", () => ProgramView.moveSelected(1));
    onClick("btnDelete", () => ProgramView.removeSelected());
    onClick("btnClear", () => ProgramView.replace([]));

    onClick("btnRead", () => Panels.readMission());
    onClick("btnHelp", () => $("helpDialog").showModal());
    onClick("btnSettings", () => $("settingsDialog").showModal());

    onClick("btnAgain", () => {
      $("resultDialog").close();
      if (Game.state.status === "lost") Game.setChapterClock(0);
      this.restart();
    });
    onClick("btnNext", () => {
      $("resultDialog").close();
      const next = Missions.list[Missions.list.indexOf(Game.mission()) + 1] || Missions.list[0];
      this.startMission(next.id, Game.state.robots.length);
    });

    // Knöpfe mit data-close schließen das Fenster, in dem sie stehen
    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog").close());
    });
  },
};

App.start();
