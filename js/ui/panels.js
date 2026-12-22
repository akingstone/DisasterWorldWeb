/* Anzeigen rund um die Karte: Energie, Punkte, Mission, Protokoll, Ergebnis und Lösung. */
const Panels = {

  /* ---------- Kopfzeile ---------- */
  drawEnergy(energy) {
    const max = Rules.defaults.startEnergy;
    $("energyStones").innerHTML = "";
    for (let i = 0; i < max; i++) {
      createElement("span", { class: i < energy ? "stone full" : "stone", style: `--c:${Game.hero().color}` }, $("energyStones"));
    }
    $("energyText").textContent = `${energy} / ${max}`;
  },

  /* Gruppenpunkte als Binärzahl: 22 = 16 + 4 + 2 */
  bits: [128, 64, 32, 16, 8, 4, 2, 1],

  drawPoints() {
    $("binary").innerHTML = "";
    for (const bit of this.bits) {
      const on = (Game.points & bit) !== 0;
      createElement("span", { class: on ? "bit on" : "bit", text: bit, title: `${bit} ${on ? "aufgedeckt" : "verdeckt"}` }, $("binary"));
    }
    $("pointsText").textContent = `= ${Game.points}`;
  },

  binaryText(number) {
    return this.bits.filter((bit) => number & bit).join(" + ") || "0";
  },

  /* ---------- Missionskarte ---------- */
  drawMission(done) {
    const { mission } = Game;
    $("chapterNr").textContent = mission.chapter;
    $("sdgNr").textContent = `${mission.sdg.nr} ${mission.sdg.name}`;
    $("missionTitle").textContent = mission.title;
    $("stars").textContent = "★".repeat(mission.stars) + "☆".repeat(5 - mission.stars);
    $("stars").setAttribute("aria-label", `Schwierigkeit ${mission.stars} von 5 Sternen`);
    $("story").textContent = mission.story;
    $("bonus").textContent = mission.bonus.text;
    $("reward").textContent = mission.reward.text;
    $("tasks").innerHTML = "";
    for (const task of mission.tasks) {
      const isDone = done[task.id];
      createElement("li", {
        class: isDone ? "done" : "",
        html: `<span class="tick" aria-hidden="true">${isDone ? "✓" : "○"}</span>` +
          `<span>${task.text}${isDone ? '<span class="sr"> (erledigt)</span>' : ""}</span>`,
      }, $("tasks"));
    }
  },

  readMission() {
    const { mission } = Game;
    const tasks = mission.tasks.map((task) => task.text).join(" ");
    speak(`${mission.title}. ${mission.story} Aufgaben: ${tasks} ${mission.bonus.text}`);
  },

  /* ---------- Protokoll ---------- type: "ok", "err" oder "info" */
  log(message, type = "info", number) {
    const numberHtml = number ? `<span class="log-nr">${number}</span>` : "";
    const entry = createElement("li", { class: type, html: `${numberHtml}<span>${message}</span>` }, $("log"));
    $("log").scrollTop = $("log").scrollHeight;   // immer den neuesten Eintrag zeigen
    if (Game.settings.speak) speak(entry.textContent);
  },

  clearLog() {
    $("log").innerHTML = "";
  },

  /* ---------- Ergebnis ---------- */
  showSuccess({ gainedPoints, bonus, errors }) {
    const { mission, program, points } = Game;
    const pointsText = gainedPoints
      ? `<p class="gain">+${gainedPoints} Gruppenpunkte. Neuer Stand: <strong>${points}</strong> = ${this.binaryText(points)}</p>`
      : `<p class="muted">Die Punkte für diese Mission habt ihr schon bekommen.</p>`;
    const bonusText = bonus
      ? `⭐ Bonus-Stern: Euer Programm hat nur ${program.length} Würfel!`
      : `Bonus-Stern verpasst: ${program.length} Würfel. Schafft ihr es mit höchstens ${mission.bonus.maxDice}?`;
    this.showResult(
      `<h2>🎉 Mission geschafft!</h2>
       <p>${mission.successText}</p>
       ${pointsText}
       <p>${bonusText}</p>
       ${errors ? `<p class="muted">${errors} Befehl(e) sind gescheitert. Im Protokoll seht ihr, welche.</p>` : ""}`);
  },

  showFailure({ openTasks, errors }) {
    const list = openTasks.map((task) => `<li>${task.text}</li>`).join("");
    this.showResult(
      `<h2>Noch nicht geschafft</h2>
       <p>Diese Aufgaben fehlen noch:</p>
       <ul class="open-tasks">${list}</ul>
       <p>${errors ? `${errors} Befehl(e) sind gescheitert (⚠ im Raster). ` : ""}Verbessert das Programm und probiert es am nächsten Tag noch einmal.</p>
       <p class="muted">Jeder neue Versuch startet als neuer Tag auf der Basis.</p>`);
  },

  showResult(html) {
    $("resultBody").innerHTML = html;
    $("resultDialog").showModal();
    if (Game.settings.speak) speak($("resultBody").innerText);
  },

  /* ---------- Musterlösung ---------- */
  drawSolution() {
    const { solution } = Game.mission;
    $("solutionSteps").innerHTML = "";
    solution.steps.forEach((step) => createElement("li", { text: step }, $("solutionSteps")));
    $("solutionProgram").innerHTML = "";
    solution.program.forEach((code) => $("solutionProgram").appendChild(ProgramView.createDie(code, "span")));
    $("fact").textContent = solution.fact;
  },
};
