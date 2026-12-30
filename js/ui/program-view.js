/* Roboter-Auswahl, Code-Würfel und Programmierraster. */
const ProgramView = {

  /* Alles, was sich nach einem Befehl ändern kann. Der Würfelvorrat bleibt gleich (drawDice). */
  draw() {
    this.drawRobots();
    this.drawBasePick();
    this.drawProgram();
    this.updateButtons();
  },

  /* ---------- Roboter ---------- */
  drawRobots() {
    $("robots").innerHTML = "";
    for (const robot of Game.state.robots) {
      const hero = Heroes[robot.hero];
      const isActive = robot.id === Game.active;
      const load = robot.load.map((kind) => Things[kind].icon).join("");
      const button = createElement("button", {
        class: `robot-tab${isActive ? " active" : ""}${robot.moved ? " moved" : ""}`,
        style: `--c:${hero.color}`, "aria-pressed": isActive,
        "aria-label": `${hero.name}, Energie ${robot.energy}${robot.moved ? ", war heute schon dran" : ""}`,
        html: `<span class="robot-name">${hero.name} ${load}${robot.moved ? " ✓" : ""}</span>
          <span class="stones" aria-hidden="true">${this.stones(robot.energy)}</span>
          <span class="robot-energy">⚡ ${robot.energy}</span>`,
      }, $("robots"));
      if (Game.state.rules.abilities) button.title = Panels.abilityText(hero);
      button.addEventListener("click", () => Player.select(robot.id));
    }
  },

  stones(energy) {
    return Array.from({ length: Rules.maxEnergy }, (_, i) => `<i class="stone${i < energy ? " full" : ""}"></i>`).join("");
  },

  /* In Kapitel 4 gibt es zwei Startfelder */
  drawBasePick() {
    const { bases } = GameMap.areas[Game.mission().area];
    const robot = Game.robot();
    $("basePick").innerHTML = "";
    if (bases.length < 2 || Game.state.day > 1 || robot.moved || Game.state.turn || Game.state.status !== "playing") return;
    createElement("span", { text: "Start:" }, $("basePick"));
    for (const at of bases) {
      const button = createElement("button", { class: `small-btn${robot.base === at ? " chosen" : ""}`, text: at, title: `Hier starten: ${GameMap.placeAt(at, Game.mission()).name}` }, $("basePick"));
      button.addEventListener("click", () => {
        Game.send({ type: "base", robot: robot.id, at });
        App.redraw(false);
      });
    }
  },

  /* ---------- Würfel ---------- */
  createDie(code) {
    const { group, side } = Commands.info(code);
    return createElement("button", {
      class: "die", style: `--g:${group.color}`, "data-code": code, "aria-label": `${group.name}: ${side.label} (${code})`,
      html: `<span class="die-icon" aria-hidden="true">${side.icon}</span>
        <span class="die-label">${side.label}</span>
        <span class="die-shape" aria-hidden="true">${group.shape}</span>`,
    });
  },

  drawDice() {
    $("dice").innerHTML = "";
    for (const group of Missions.diceGroups(Game.mission())) {
      const box = createElement("div", { class: "dice-group", style: `--g:${group.color}` }, $("dice"));
      createElement("div", {
        class: "group-head",
        html: `<span class="g-shape">${group.shape}</span> ${group.name}
          ${Game.mission().newDice === group.id ? '<span class="new">neu</span>' : ""} <span class="g-cost">${this.costText(group)}</span>`,
      }, box);
      const row = createElement("div", { class: "group-row" }, box);
      group.sides.forEach((side, index) => {
        const code = `${group.id}.${index + 1}`;
        const die = this.createDie(code);
        die.addEventListener("click", () => this.add(code));
        row.appendChild(die);
      });
    }
  },

  costText({ type }) {
    const { scanCost } = Game.state.rules;
    return {
      move: "0 Energie, Zur Basis 1",
      action: `1 Energie, ${scanCost === 1 ? "" : `Prüfen und Scannen ${scanCost}, `}Abladen 0`,
      object: "liegt hinter der Aktion",
      build: "2 Energie",
      condition: "0 Energie",
      loop: "0 Energie",
    }[type];
  },

  /* ---------- Programmierraster ---------- */
  drawProgram() {
    const program = Game.program();
    const { size, depth, brackets, error } = Commands.parse(program);
    $("progTitle").textContent = `Programm für ${Game.hero().name}`;
    $("program").innerHTML = "";
    for (let start = 0; start < program.length; start += size[start]) {
      for (let index = start; index < start + size[start]; index++) this.drawSlot(program[index], index, depth[index], start, brackets[index]);
    }
    const slot = createElement("li", { class: "slot" }, $("program"));
    createElement("span", { class: "empty", text: program.length ? "" : "Würfel hierher" }, slot);

    const { maxDice } = Game.state.rules;
    const cost = Game.programCost();
    $("progInfo").textContent = `${program.length}${maxDice ? ` / ${maxDice}` : ""} Würfel · max. ${cost} ⚡`;
    $("progInfo").classList.toggle("warn", !Game.robot().moved && !Game.state.turn && cost > Game.robot().energy);
    $("progError").textContent = error || "";
    this.fitProgram();
    const current = $("program").querySelector(".current");
    if (current) this.scrollTo(current.parentElement);
  },

  /* Je mehr Würfel, desto kleiner werden sie, damit das ganze Programm ohne Scrollen zu sehen ist.
     Unter 38 Bildpunkten Höhe zeigt ein Würfel nur noch sein Zeichen. */
  dieHeights: [50, 38, 32, 26, 20],

  fitProgram() {
    const area = $("program");
    for (const height of this.dieHeights) {
      area.style.setProperty("--die", `${height}px`);
      area.classList.toggle("small", height < 50);
      area.classList.toggle("icons", height < 38);
      if (area.scrollHeight <= area.clientHeight) return;
    }
  },

  /* Falls selbst die kleinsten Würfel nicht passen: holt einen Platz in den sichtbaren Teil, wenn das Raster für sich scrollt (Laptop, iPad) */
  scrollTo(slot) {
    const area = $("program");
    if (area.scrollHeight > area.clientHeight) slot.scrollIntoView({ block: "nearest" });
  },

  /* depth = so tief steckt der Würfel in Schleifen und Bedingungen
     start = erster Würfel des Befehls, zu dem dieser Würfel gehört
     bracket = Klammern links und rechts vom Würfel, siehe Commands.parse */
  drawSlot(code, index, depth, start, bracket) {
    const slot = createElement("li", { class: `slot${Commands.type(code) === "object" && index > start ? " joined" : ""}` }, $("program"));
    const die = this.createDie(code);
    die.dataset.index = index;
    const result = Player.shown === Game.active ? Player.results[start] : null;
    const { turn } = Game.state;
    die.classList.toggle("selected", index === Game.selected);
    die.classList.toggle("current", Boolean(turn) && start === turn.next);
    die.classList.toggle("ran-err", Boolean(result) && !result.ok);
    die.addEventListener("click", () => this.select(index));
    slot.appendChild(die);
    for (const [side, sign] of Object.entries(bracket)) {
      if (sign) createElement("span", { class: `bracket ${side}`, text: sign, "aria-hidden": "true" }, slot);
    }
    createElement("span", { class: "slot-nr", text: index + 1 }, slot);
    if (result && index === start) createElement("span", { class: "slot-res", text: result.ok ? "✓" : "⚠", "aria-label": result.ok ? "ok" : "Fehler" }, slot);
    createElement("span", { class: "depth", style: `height:${depth * 4}px` }, slot);
  },

  isLocked() {
    return Boolean(Game.state.turn) || Game.robot().moved || Game.state.status !== "playing";
  },

  updateButtons() {
    const { state, selected } = Game;
    const program = Game.program();
    const locked = this.isLocked();
    const cannotPlay = Player.running || program.length === 0 || (locked && !state.turn);
    const isOver = state.status !== "playing";
    const price = Game.isHintPaid() ? 0 : Rules.hintPrice(state);
    $("btnLeft").disabled = locked || selected <= 0;
    $("btnRight").disabled = locked || selected < 0 || selected >= program.length - 1;
    $("btnDelete").disabled = locked || selected < 0;
    $("btnClear").disabled = locked || program.length === 0;
    $("btnSuggest").disabled = locked;
    $("btnSuggest").innerHTML = `💡 Lösung<span class="long">svorschlag</span> (${price ? `−${price} ⚡` : "kostenlos"})`;
    $("btnRun").disabled = cannotPlay;
    $("btnStep").disabled = cannotPlay;
    $("btnPause").disabled = !Player.running;
    $("btnNight").disabled = Boolean(state.turn);
    $("btnNight").classList.toggle("call", state.robots.every((robot) => robot.moved));
    $("btnFinish").disabled = Boolean(state.turn);
    $("btnNight").hidden = isOver;
    $("btnFinish").hidden = isOver;
    $("btnResult").hidden = !isOver;
  },

  /* ---------- Programm bearbeiten ---------- */
  select(index) {
    if (this.isLocked()) return;
    Game.selected = Game.selected === index ? -1 : index;
    this.draw();
  },

  /* Antippen: hinter den ausgewählten Würfel oder ans Ende */
  add(code) {
    const isSelected = Game.selected >= 0;
    if (this.insert(code, isSelected ? Game.selected + 1 : Game.program().length) && isSelected) {
      Game.selected++;
      this.draw();
    }
  },

  /* Ergebnis: true, wenn der Würfel jetzt an der Stelle "index" liegt */
  insert(code, index) {
    if (this.isLocked()) {
      Panels.log(Game.robot().moved ? `${Game.hero().name} war heute schon dran. Wählt einen anderen Roboter.` : "Gerade läuft ein Programm.", "err");
      return false;
    }
    const { maxDice } = Game.state.rules;
    if (maxDice && Game.program().length >= maxDice) {
      Panels.log(`Das Raster ist voll: höchstens ${maxDice} Würfel.`, "err");
      return false;
    }
    Game.program().splice(index, 0, code);
    this.changed();
    this.scrollTo($("program").children[index + 1]);   // Platz für den nächsten Würfel
    return true;
  },

  move(from, to) {
    const program = Game.program();
    if (from < 0 || to < 0 || to >= program.length) return;
    program.splice(to, 0, ...program.splice(from, 1));
    if (Game.selected >= 0) Game.selected = to;
    this.changed();
  },

  /* offset -1 = früher, +1 = später */
  moveSelected(offset) {
    this.move(Game.selected, Game.selected + offset);
  },

  removeAt(index) {
    if (index < 0) return;
    Game.program().splice(index, 1);
    Game.selected = Math.min(Game.selected, Game.program().length - 1);
    this.changed();
  },

  replace(program) {
    Game.programs[Game.active] = program.slice();
    Game.selected = -1;
    this.changed();
    $("program").scrollTop = 0;
  },

  changed() {
    Player.clearResults();
    Game.save();
    this.draw();
  },
};
