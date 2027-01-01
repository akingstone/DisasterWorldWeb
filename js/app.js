/* Start der Seite: Spielstand laden, alles zeichnen und die Knöpfe verbinden. */
const App = {

  start() {
    const isKnown = Game.load();
    SettingsView.init();
    StartView.init();
    window.addEventListener("resize", () => ProgramView.fitProgram());
    DragDice.init();
    this.connectButtons();
    this.showMission();
    if (!Game.hasTeam()) StartView.show();      // vor dem ersten Spiel, Spielstände bleiben dabei erhalten
    else if (!isKnown) ChapterView.show();
    else Player.showEndIfOver();
  },

  /* Nach dem Laden oder Wechseln einer Mission: alles neu zeichnen */
  showMission() {
    Player.stopTimer();
    Player.clearResults();
    MapView.drawMap();
    ProgramView.drawDice();
    Panels.clearLog();
    Panels.log(`Tag ${Game.state.day}: Plant das Programm für einen Roboter und führt es aus.`);
    this.redraw(false);
  },

  /* Eine Mission beginnt: zeichnen und vorlesen */
  beginMission() {
    this.showMission();
    if (Game.settings.readMissions) Panels.readMission();
    Player.showDisaster();
  },

  /* Weiter nach dem Ergebnis: nächste Mission, nach dem Tutorial das Kapitel, sonst Abschluss des Kapitels */
  goOn() {
    $("resultDialog").close();
    if (Game.isTest()) ChapterView.show();
    else if (Game.run.status === "playing") {
      Game.startMission();
      this.beginMission();
    } else if (Game.isTutorial()) {
      Game.startChapter(Game.run.next);
      this.beginMission();
    } else ChapterView.showStatistics(Game.key);
  },

  /* Alles, was sich nach einem Befehl ändern kann */
  redraw(animate = true) {
    MapView.drawState(Game.state, animate);
    Panels.draw();
    DecisionsView.draw();
    ProgramView.draw();
  },

  connectButtons() {
    const onClick = (id, action) => $(id).addEventListener("click", action);

    onClick("btnRun", () => Player.run());
    onClick("btnStep", () => Player.singleStep());
    onClick("btnPause", () => Player.pause());
    onClick("btnNight", () => Player.endDay());
    onClick("btnFinish", () => Player.finish());
    onClick("btnResult", () => Player.showEndIfOver());
    onClick("btnSuggest", () => Player.suggestAndWait());

    onClick("btnLeft", () => ProgramView.moveSelected(-1));
    onClick("btnRight", () => ProgramView.moveSelected(1));
    onClick("btnDelete", () => ProgramView.removeAt(Game.selected));
    onClick("btnClear", () => ProgramView.replace([]));

    onClick("btnRead", () => (isSpeaking() ? stopSpeaking() : Panels.readMission()));
    onClick("btnChapters", () => ChapterView.show());
    onClick("btnHeroes", () => StartView.show());
    onClick("btnHelp", () => $("helpDialog").showModal());
    onClick("btnSettings", () => $("settingsDialog").showModal());
    onClick("btnNext", () => this.goOn());

    // Das Wartefenster darf man nicht mit Esc schließen
    $("waitDialog").addEventListener("cancel", (event) => event.preventDefault());

    // Knöpfe mit data-close schließen das Fenster, in dem sie stehen
    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog").close());
    });
  },
};

App.start();
