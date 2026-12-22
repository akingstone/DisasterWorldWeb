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
      if (Game.state.rules.abilities) button.title = hero.ability;
      button.addEventListener("click", () => Player.select(robot.id));
    }
  },

  stones(energy) {
    return Array.from({ length: Rules.maxEnergy }, (_, i) => `<i class="stone${i < energy ? " full" : ""}"></i>`).join("");
  },

  /* In Kapitel 4 gibt es zwei Startfelder */
  drawBasePick() {
    const { bases } = GameMap.chapters[Game.mission().chapter];
    const robot = Game.robot();
    $("basePick").innerHTML = "";
    if (bases.length < 2 || Game.state.day > 1 || robot.moved || Game.state.turn || Game.state.status !== "playing") return;
    createElement("span", { text: "Startfeld:" }, $("basePick"));
    for (const at of bases) {
      const button = createElement("button", { class: `small-btn${robot.base === at ? " chosen" : ""}`, text: `${at} ${GameMap.placeAt(at, Game.mission()).name}` }, $("basePick"));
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
      class: "die", style: `--g:${group.color}`, "aria-label": `${group.name}: ${side.label} (${code})`,
      html: `<span class="die-code">${group.shape} ${code}</span>
        <span class="die-icon" aria-hidden="true">${side.icon}</span>
        <span class="die-label">${side.label}</span>`,
    });
  },

  drawDice() {
    $("dice").innerHTML = "";
    for (const group of Commands.groups) {
      if (group.chapter > Game.mission().chapter) continue;
      const box = createElement("div", { style: `--g:${group.color}` }, $("dice"));
      createElement("div", {
        class: "group-head",
        html: `<span class="g-shape">${group.shape}</span> ${group.id} ${group.name} <span class="g-cost">${this.costText(group.id)}</span>`,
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

  costText(groupId) {
    const { rules } = Game.state;
    if (groupId === 1) return "0 Energie (Zur Basis: 1)";
    if (groupId === 6) return `${rules.loopCost} Energie je weitere Wiederholung`;
    return `${Rules.energyCost(`${groupId}.1`, rules)} Energie`;
  },

  /* ---------- Programmierraster ---------- */
  drawProgram() {
    const program = Game.program();
    const { depth, error } = Commands.findBlocks(program);
    $("progTitle").textContent = `Programm für ${Game.hero().name}`;
    $("program").innerHTML = "";
    program.forEach((code, index) => this.drawSlot(code, index, depth[index]));
    const slot = createElement("li", { class: "slot" }, $("program"));
    createElement("span", { class: "slot-nr", text: program.length + 1 }, slot);
    createElement("span", { class: "empty" }, slot);

    const { maxDice } = Game.state.rules;
    const cost = Game.programCost();
    $("progInfo").textContent = `${program.length}${maxDice ? ` / ${maxDice}` : ""} Würfel · höchstens ${cost} Energie`;
    $("progInfo").classList.toggle("warn", !Game.robot().moved && !Game.state.turn && cost > Game.robot().energy);
    $("progError").textContent = error || "";
  },

  /* depth = so tief steckt der Würfel in Schleifen und Bedingungen */
  drawSlot(code, index, depth) {
    const slot = createElement("li", { class: "slot" }, $("program"));
    createElement("span", { class: "slot-nr", text: index + 1 }, slot);
    const die = this.createDie(code);
    const result = Player.shown === Game.active ? Player.results[index] : null;
    const { turn } = Game.state;
    die.classList.toggle("selected", index === Game.selected);
    die.classList.toggle("current", Boolean(turn) && index === turn.next);
    die.classList.toggle("ran-err", Boolean(result) && !result.ok);
    die.addEventListener("click", () => this.select(index));
    slot.appendChild(die);
    if (result) createElement("span", { class: "slot-res", text: result.ok ? "✓" : "⚠", "aria-label": result.ok ? "ok" : "Fehler" }, slot);
    createElement("span", { class: "depth", style: `height:${depth * 4}px` }, slot);
  },

  isLocked() {
    return Boolean(Game.state.turn) || Game.robot().moved || Game.state.status !== "playing";
  },

  updateButtons() {
    const { state, selected, events } = Game;
    const program = Game.program();
    const locked = this.isLocked();
    const cannotPlay = Player.running || program.length === 0 || (locked && !state.turn);
    const isOver = state.status !== "playing";
    $("btnLeft").disabled = locked || selected <= 0;
    $("btnRight").disabled = locked || selected < 0 || selected >= program.length - 1;
    $("btnDelete").disabled = locked || selected < 0;
    $("btnClear").disabled = locked || program.length === 0;
    $("btnSuggest").disabled = locked;
    $("btnRun").disabled = cannotPlay;
    $("btnStep").disabled = cannotPlay;
    $("btnPause").disabled = !Player.running;
    $("btnUndo").disabled = !state.turn && events.length === 0;
    $("btnUndo").textContent = state.turn ? "↶ Zug abbrechen" : "↶ Zug zurücknehmen";
    $("btnNight").disabled = Boolean(state.turn) || isOver;
    $("btnNight").classList.toggle("call", !isOver && state.robots.every((robot) => robot.moved));
    $("btnFinish").disabled = Boolean(state.turn) || isOver;
  },

  /* ---------- Programm bearbeiten ---------- */
  select(index) {
    if (this.isLocked()) return;
    Game.selected = Game.selected === index ? -1 : index;
    this.draw();
  },

  add(code) {
    if (this.isLocked()) {
      Panels.log(Game.robot().moved ? `${Game.hero().name} war heute schon dran. Wählt einen anderen Roboter.` : "Gerade läuft ein Programm.", "err");
      return;
    }
    const { maxDice } = Game.state.rules;
    if (maxDice && Game.program().length >= maxDice) {
      Panels.log(`Das Raster ist voll: höchstens ${maxDice} Würfel.`, "err");
      return;
    }
    if (Game.selected >= 0) {
      Game.selected++;
      Game.program().splice(Game.selected, 0, code);   // hinter dem ausgewählten Würfel einfügen
    } else {
      Game.program().push(code);
    }
    this.changed();
  },

  /* offset -1 = früher, +1 = später */
  moveSelected(offset) {
    const program = Game.program();
    const from = Game.selected;
    const to = from + offset;
    if (from < 0 || to < 0 || to >= program.length) return;
    [program[from], program[to]] = [program[to], program[from]];
    Game.selected = to;
    this.changed();
  },

  removeSelected() {
    if (Game.selected < 0) return;
    Game.program().splice(Game.selected, 1);
    Game.selected = Math.min(Game.selected, Game.program().length - 1);
    this.changed();
  },

  replace(program) {
    Game.programs[Game.active] = program.slice();
    Game.selected = -1;
    this.changed();
  },

  changed() {
    Player.clearResults();
    Game.save();
    this.draw();
  },
};
