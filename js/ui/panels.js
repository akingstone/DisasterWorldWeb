/* Anzeigen rund um die Karte: Uhr, Punkte, Mission, Roboter-Status, Protokoll und Ergebnis. */
const Panels = {

  draw() {
    this.drawClock();
    this.drawMission();
    this.drawStatus();
  },

  /* ---------- Kopfzeile ---------- */
  drawClock() {
    const { clock, rules } = Game.state;
    $("clockText").textContent = rules.clockOn ? `${clock} von ${Rules.midnight} Uhr` : "aus";
    $("clockBar").innerHTML = "";
    for (let hour = 1; hour <= Rules.midnight; hour++) {
      const level = hour <= 4 ? "low" : hour <= 8 ? "middle" : "high";
      createElement("span", { class: `hour ${level}${hour <= clock && rules.clockOn ? " on" : ""}` }, $("clockBar"));
    }
  },

  /* Gruppenpunkte als Binärzahl: 22 = 16 + 4 + 2 */
  bits: [128, 64, 32, 16, 8, 4, 2, 1],

  drawPoints() {
    const points = Game.points();
    $("binary").innerHTML = "";
    for (const bit of this.bits) {
      const on = (points & bit) !== 0;
      createElement("span", { class: on ? "bit on" : "bit", text: bit, title: `${bit} ${on ? "aufgedeckt" : "verdeckt"}` }, $("binary"));
    }
    $("pointsText").textContent = `= ${points}`;
  },

  binaryText(number) {
    return this.bits.filter((bit) => number & bit).join(" + ") || "0";
  },

  /* ---------- Missionskarte ---------- */
  drawMission() {
    const { state } = Game;
    const mission = Game.mission();
    const chapter = mission.chapter === 0 ? "Tutorial" : `Kapitel ${mission.chapter}`;
    $("missionBadge").textContent = chapter + (mission.sdg ? ` · SDG ${mission.sdg.nr} ${mission.sdg.name}` : "");
    $("dayText").textContent = `Tag ${state.day}`;
    $("missionTitle").textContent = (mission.nr ? `${mission.nr}. ` : "") + mission.title;
    $("story").textContent = mission.story;
    $("reward").textContent = mission.reward;
    $("tasks").innerHTML = "";
    for (const task of mission.tasks) {
      const isDone = state.tasks[task.id];
      const hint = task.hint && !isDone ? `<span class="task-hint">${task.hint}</span>` : "";
      createElement("li", {
        class: isDone ? "done" : "",
        html: `<span class="tick" aria-hidden="true">${isDone ? "✓" : "○"}</span>` +
          `<span><strong>${task.id}</strong> ${this.taskText(task)}${isDone ? '<span class="sr"> (erledigt)</span>' : ""}${hint}</span>`,
      }, $("tasks"));
    }
  },

  taskText(task) {
    return Missions.text(task.text, Game.state.robots.length);
  },

  readMission() {
    const mission = Game.mission();
    speak(`${mission.title}. ${mission.story} Aufgaben: ${mission.tasks.map((task) => this.taskText(task)).join(" ")}`);
  },

  /* ---------- Unter der Karte ---------- */
  drawStatus() {
    const robot = Game.robot();
    const place = GameMap.placeAt(robot.at, Game.mission());
    const load = robot.load.map((kind) => Things[kind].name).join(", ") || "nichts";
    $("robotStatus").textContent = `${Game.hero().name}: Feld ${robot.at}${place ? ` (${place.name})` : ""}, ` +
      `Blick nach ${Engine.directionNames[robot.facing]}. Trägt: ${load}.`;
    const stock = Object.entries(Game.state.stock).filter(([, amount]) => amount > 0);
    $("stock").textContent = stock.length ? `Gruppenvorrat: ${stock.map(([kind, amount]) => `${amount} ${Things[kind].name}`).join(", ")}` : "";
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
  showResult(gained) {
    const { state } = Game;
    const mission = Game.mission();
    const points = Game.points();
    const open = Engine.openTasks(state);
    const openList = open.length
      ? `<p>Diese Aufgaben sind offen:</p><ul class="open-tasks">${open.map((task) => `<li>${task.id} ${this.taskText(task)}</li>`).join("")}</ul>` : "";
    const pointsText = gained
      ? `<p class="gain">+${gained} Gruppenpunkte. Neuer Stand: <strong>${points}</strong> = ${this.binaryText(points)}</p>`
      : `<p class="muted">Keine neuen Gruppenpunkte. Stand: ${points}</p>`;
    const titles = {
      won: "🎉 Mission geschafft!",
      ended: "Mission beendet",
      lost: "🕛 Mitternacht: Die Katastrophe war schneller",
    };
    const used = state.robots.map((robot) => `${Heroes[robot.hero].name} ${robot.energy}`).join(", ");

    $("resultBody").innerHTML =
      `<h2>${titles[state.status]}</h2>
       ${state.status === "won" ? `<p>${mission.reward}</p>` : openList}
       ${pointsText}
       <p class="muted">Tage: ${state.day}. Übrige Energie: ${used}.</p>
       <div class="fact"><strong>Wusstest du?</strong> ${mission.fact}</div>`;
    $("btnAgain").textContent = state.status === "lost" ? "Uhr zurückstellen und neu starten" : "Neu starten";
    $("btnNext").hidden = state.status === "lost";
    if (!$("resultDialog").open) $("resultDialog").showModal();
    if (Game.settings.speak) speak($("resultBody").innerText);
  },
};
