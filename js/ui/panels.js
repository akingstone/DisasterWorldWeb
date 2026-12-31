/* Anzeigen rund um die Karte: Uhr, Punkte, Mission, Roboter-Status, Protokoll und Ergebnis. */
const Panels = {

  draw() {
    this.drawClock();
    this.drawPoints();
    this.drawMission();
    this.drawStatus();
  },

  /* ---------- Kopfzeile ---------- */
  drawClock() {
    const { clock, rules, nextDisaster } = Game.state;
    $("clockText").textContent = rules.clockOn ? `${clock} von ${Rules.midnight} Uhr` : "aus";
    const next = Disasters.byId(nextDisaster) || Disasters.list.find(({ hour }) => hour > clock);
    $("clockNext").textContent = !rules.clockOn ? "" : !next ? `🕛 Um ${Rules.midnight} Uhr ist es zu spät` : `${next.icon} ${next.name} ${nextDisaster ? "kommt morgen früh!" : `ab ${next.hour} Uhr`}`;
    $("clockBar").innerHTML = "";
    for (let hour = 1; hour <= Rules.midnight; hour++) {
      const level = hour <= 4 ? "low" : hour <= 8 ? "middle" : "high";
      createElement("span", { class: `hour ${level}${hour <= clock && rules.clockOn ? " on" : ""}${Disasters.list.some((d) => d.hour === hour) ? " danger" : ""}` }, $("clockBar"));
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
    const { run } = Game;
    const place = Game.isTest() ? "Testmission" : `${Game.isTutorial() ? "Tutorial" : `Kapitel ${mission.chapter}`} · Mission ${run.missions.indexOf(mission.id) + 1} von ${run.missions.length}`;
    $("missionBadge").textContent = place + (mission.sdg ? ` · SDG ${mission.sdg.nr} ${mission.sdg.name}` : "");
    $("dayText").textContent = `Tag ${state.day}`;
    this.drawDisaster();
    $("missionTitle").textContent = `${Missions.label(mission)} ${mission.title}`;
    $("story").textContent = mission.story;
    $("reward").textContent = mission.reward;
    $("tasks").innerHTML = "";
    for (const task of mission.tasks) {
      const isDone = state.tasks[task.id];
      const hint = task.hint && !isDone ? `<span class="task-hint">${Missions.text(task.hint, state)}</span>` : "";
      createElement("li", {
        class: isDone ? "done" : "",
        html: `<span class="tick" aria-hidden="true">${isDone ? "✓" : "○"}</span>` +
          `<span><strong>${task.id}</strong> ${this.taskText(task)}${this.diceNeeded(task)}${isDone ? '<span class="sr"> (erledigt)</span>' : ""}${hint}</span>`,
      }, $("tasks"));
    }
    const rules = Missions.teamRules(state);
    $("teamRules").innerHTML = rules.map((rule) => `<li>${rule}</li>`).join("");
    $("teamBox").hidden = rules.length === 0;
  },

  /* Die Katastrophe von heute, solange sie dauert */
  drawDisaster() {
    const { disaster } = Game.state;
    $("disasterText").hidden = !disaster;
    if (!disaster) return;
    const { icon, name } = Disasters.byId(disaster.id);
    $("disasterText").innerHTML = `${icon} <strong>${name}:</strong> ${Disasters.text(Game.state)}`;
  },

  /* Ereigniskarte am Morgen */
  showDisaster() {
    const { icon, name, level, hour, story } = Disasters.byId(Game.state.disaster.id);
    $("disasterBody").innerHTML =
      `<p class="disaster-icon" aria-hidden="true">${icon}</p>
       <h2>${name}</h2>
       <p class="muted">Katastrophen-Uhr ab ${hour} Uhr · ${level}</p>
       <p>${story}</p>
       <p><strong>${Disasters.text(Game.state)}</strong></p>`;
    if (!$("disasterDialog").open) $("disasterDialog").showModal();
  },

  /* Kleine Zeichen: Diese Würfelgruppen helfen bei der Aufgabe */
  diceNeeded({ groups }) {
    const signs = Commands.groups.filter((group) => groups.includes(group.id))
      .map(({ name, color, shape }) => `<span class="needs" style="--g:${color}" title="${name}">${shape}</span>`);
    return signs.length ? ` <span class="needs-row" aria-hidden="true">${signs.join("")}</span>` : "";
  },

  taskText(task) {
    return Missions.text(task.text, Game.state);
  },

  readMission() {
    const mission = Game.mission();
    speak(`${mission.title}. ${mission.story} Aufgaben: ${mission.tasks.map((task) => this.taskText(task)).join(" ")}`);
  },

  /* ---------- Unter der Karte ---------- */
  drawStatus() {
    const { state } = Game;
    const robot = Game.robot();
    const withName = (field) => {
      const place = GameMap.placeAt(field, Game.mission());
      return `${field}${place ? ` (${place.name})` : ""}`;
    };
    const front = Engine.fieldInFront(robot);
    const load = robot.load.map((kind) => Things[kind].name).join(", ") || "nichts";
    $("robotStatus").textContent = `${Game.hero().name} steht auf ${withName(robot.at)} und schaut nach ` +
      `${Engine.directionNames[robot.facing]}${front ? ` auf ${withName(front)}` : ""}. Trägt: ${load}.`;
    $("ability").textContent = state.rules.abilities ? this.abilityText(Game.hero()) : "";
    const stock = Object.entries(state.stock).filter(([, amount]) => amount > 0);
    $("stock").textContent = stock.length ? `Gruppenvorrat: ${stock.map(([kind, amount]) => `${amount} ${Things[kind].name}`).join(", ")}` : "";
  },

  /* „Kostenlos: Scannen, Funksignal. Kim fliegt über …“ */
  abilityText({ name, free, moves }) {
    const dice = free.map((names) => names.split(" ").map((key) => Commands.label(key)).join(" "));
    return `Kostenlos: ${dice.join(", ")}.${moves ? ` ${name} ${moves}.` : ""}`;
  },

  /* ---------- Protokoll ---------- type: "ok", "err" oder "info" */
  log(message, type = "info", number) {
    const numberHtml = number ? `<span class="log-nr">${number}</span>` : "";
    createElement("li", { class: type, html: `${numberHtml}<span>${message}</span>` }, $("log"));
    $("log").scrollTop = $("log").scrollHeight;   // immer den neuesten Eintrag zeigen
  },

  clearLog() {
    $("log").innerHTML = "";
  },

  /* Was haben Schleifen und Bedingungen gebracht? Leer, wenn keine benutzt wurden. */
  savedText({ stats, robots }) {
    const lines = [];
    if (stats.plainDice > 0) lines.push(`🔁 Mit Schleifen <strong>${stats.loopDice} Würfel</strong>, ohne wären es <strong>${stats.plainDice}</strong>.`);
    if (stats.savedEnergy > 0) lines.push(`⑂ Eure Bedingungen haben <strong>${stats.savedEnergy} Energie</strong> gespart, weil Unnötiges übersprungen wurde.`);
    const bonus = robots.filter((robot) => robot.bonus > 0).map((robot) => `${Heroes[robot.hero].name} +${robot.bonus}`);
    if (bonus.length > 0 && !Game.isTest() && !Game.isTutorial() && Game.run.status === "playing") {
      lines.push(`⚡ Für gesparte Würfel gibt es in der nächsten Mission mehr Energie: ${bonus.join(", ")} (höchstens ${Rules.maxEnergy}).`);
    }
    return lines.length ? `<div class="saved">${lines.map((line) => `<p>${line}</p>`).join("")}</div>` : "";
  },

  /* ---------- Ergebnis einer Mission ---------- */
  showResult() {
    const { state, run } = Game;
    const mission = Game.mission();
    const points = Game.points();
    const result = run.results[run.results.length - 1];
    const open = Engine.openTasks(state);
    const openList = open.length
      ? `<p>Diese Aufgaben sind offen:</p><ul class="open-tasks">${open.map((task) => `<li>${task.id} ${this.taskText(task)}</li>`).join("")}</ul>` : "";
    const titles = {
      won: "🎉 Mission geschafft!",
      ended: "Mission beendet",
      lost: "🕛 Mitternacht: Die Katastrophe war schneller",
    };
    const actions = state.robots.map((robot) => `${Heroes[robot.hero].name} ${robot.stats.actions}`).join(", ");

    const better = state.status === "won" ? GameMap.improvedBy(mission) : [];
    const betterText = better.length ? `<p class="gain">🌱 Die Welt wird besser: ${better.map((name) => `„${name}“`).join(", ")}. Seht es euch auf der Karte an.</p>` : "";

    const coming = !Game.isTest() && run.status === "playing" && Disasters.byId(run.disaster);
    const comingText = coming ? `<p class="saved">${coming.icon} Die Uhr steht auf ${state.clock}. Die nächste Mission beginnt mit einer Katastrophe: <strong>${coming.name}</strong>.</p>` : "";

    $("resultBody").innerHTML =
      `<h2>${titles[state.status]}</h2>
       ${state.status === "won" ? `<p>${mission.reward}</p>${betterText}` : openList}
       <p class="gain">+${result.solved} Gruppenpunkte. ${Game.isTest() || Game.isTutorial() ? "Übungen zählen nicht für ein Kapitel." : `Stand im Kapitel: <strong>${points}</strong> = ${this.binaryText(points)}`}</p>
       ${this.savedText(state)}
       ${comingText}
       <p class="muted">Tage: ${state.day}. Aktionen: ${actions}.</p>
       <div class="fact"><strong>Wusstest du?</strong> ${mission.fact}</div>`;
    const isLastExercise = Game.isTutorial() && run.status === "done";
    $("btnNext").textContent = isLastExercise ? `Weiter zu Kapitel ${run.next}` : Game.isTest() ? "Zur Kapitelübersicht" : { playing: "Nächste Mission", done: "Kapitel abschließen", lost: "Zur Statistik" }[run.status];
    if (!$("resultDialog").open) $("resultDialog").showModal();
  },
};
