/* Start der Seite: alles einmal zeichnen und die Knöpfe verbinden. */

function connectButtons() {
  const onClick = (id, action) => $(id).addEventListener("click", action);

  onClick("btnRun", () => Player.run());
  onClick("btnStep", () => Player.singleStep());
  onClick("btnPause", () => Player.pause());
  onClick("btnReset", () => Player.backToBase());

  onClick("btnLeft", () => ProgramView.moveSelected(-1));
  onClick("btnRight", () => ProgramView.moveSelected(1));
  onClick("btnDelete", () => ProgramView.removeSelected());
  onClick("btnClear", () => ProgramView.replace([]));

  onClick("btnRead", () => Panels.readMission());
  onClick("btnHelp", () => $("helpDialog").showModal());
  onClick("btnSettings", () => $("settingsDialog").showModal());
  onClick("btnSolution", () => {
    $("resultDialog").close();
    $("solutionDialog").showModal();
  });
  onClick("btnLoadSolution", () => {
    ProgramView.replace(Game.mission.solution.program);
    $("solutionDialog").close();
  });

  // Knöpfe mit data-close schließen das Fenster, in dem sie stehen
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
}

function startApp() {
  SettingsView.init();
  MapView.drawMap();
  ProgramView.drawDice();
  Panels.drawPoints();
  Panels.drawSolution();
  Player.reset();
  ProgramView.drawProgram();
  connectButtons();

  Panels.log("Tag: Der Roboter steht auf der Basis (D6) und schaut nach Osten. Plant euer Programm!");
  if (!SaveGame.load("seenHelp", false)) {
    $("helpDialog").showModal();
    SaveGame.save("seenHelp", true);
  }
}

startApp();
