/* Code-Würfel und Programmierraster: Würfel zeigen, hinzufügen, verschieben, entfernen. */
const ProgramView = {

  /* Ein Würfel als Knopf (zum Antippen) oder als "span" (nur zum Ansehen) */
  createDie(code, tag = "button") {
    const { group, side } = Commands.info(code);
    const die = createElement(tag, { class: "die", style: `--g:${group.color}` });
    die.innerHTML =
      `<span class="die-code">${group.shape} ${code}</span>` +
      `<span class="die-icon" aria-hidden="true">${side.icon}</span>` +
      `<span class="die-label">${side.label}</span>`;
    if (tag === "button") die.setAttribute("aria-label", `${group.name}: ${side.label} (${code})`);
    return die;
  },

  /* ---------- Würfelvorrat ---------- */
  drawDice() {
    $("dice").innerHTML = "";
    for (const group of Commands.groups) {
      if (!Game.mission.allowedGroups.includes(group.id)) continue;
      const cost = Rules.energyCost(`${group.id}.1`, Game.settings.rules);
      const costText = group.id === 1 ? "0 Energie (Basis: 1)" : `${cost} Energie`;
      const box = createElement("div", { class: "dice-group", style: `--g:${group.color}` }, $("dice"));
      createElement("div", {
        class: "group-head",
        html: `<span class="g-shape">${group.shape}</span> ${group.id} ${group.name} <span class="g-cost">${costText}</span>`,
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

  /* ---------- Programmierraster ---------- */
  drawProgram() {
    const { program, settings } = Game;
    const slots = Math.max(settings.rules.maxDice, program.length);
    $("program").innerHTML = "";
    for (let i = 0; i < slots; i++) {
      const slot = createElement("li", { class: "slot" }, $("program"));
      createElement("span", { class: "slot-nr", text: i + 1 }, slot);
      if (i < program.length) this.drawProgramDie(slot, i);
      else createElement("span", { class: "empty" }, slot);
    }
    this.updateInfo();
    this.updateButtons();
    SaveGame.save("program", program);
  },

  drawProgramDie(slot, index) {
    const die = this.createDie(Game.program[index]);
    const result = Player.results[index];
    die.classList.toggle("selected", index === Game.selected);
    die.classList.toggle("over", index >= Game.settings.rules.maxDice);
    die.classList.toggle("current", Player.started && index === Player.index);
    die.classList.toggle("ran-err", Boolean(result) && !result.ok);
    die.addEventListener("click", () => this.select(index));
    slot.appendChild(die);
    if (result) {
      createElement("span", { class: "slot-res", text: result.ok ? "✓" : "⚠", "aria-label": result.ok ? "ok" : "Fehler" }, slot);
    }
  },

  updateInfo() {
    const { maxDice, startEnergy } = Game.settings.rules;
    const count = Game.program.length;
    const cost = Game.programCost();
    $("progInfo").textContent = `${count} / ${maxDice} Würfel · kostet ${cost} Energie`;
    $("progInfo").classList.toggle("warn", count > maxDice || cost > startEnergy);
  },

  updateButtons() {
    const { program, selected } = Game;
    const locked = Player.running;
    $("btnLeft").disabled = locked || selected <= 0;
    $("btnRight").disabled = locked || selected < 0 || selected >= program.length - 1;
    $("btnDelete").disabled = locked || selected < 0;
    $("btnClear").disabled = locked || program.length === 0;
    $("btnRun").disabled = locked || program.length === 0;
    $("btnStep").disabled = locked || program.length === 0;
    $("btnPause").disabled = !locked;
  },

  /* ---------- Programm bearbeiten ---------- */
  select(index) {
    if (Player.running) return;
    Game.selected = Game.selected === index ? -1 : index;
    this.drawProgram();
  },

  add(code) {
    if (Player.running) return;
    const { maxDice } = Game.settings.rules;
    if (Game.program.length >= maxDice) {
      Panels.log(`Das Raster ist voll: höchstens ${maxDice} Würfel.`, "err");
      return;
    }
    if (Game.selected >= 0) {
      Game.selected++;
      Game.program.splice(Game.selected, 0, code);   // hinter dem ausgewählten Würfel einfügen
    } else {
      Game.program.push(code);
    }
    this.changed();
  },

  /* offset -1 = früher, +1 = später */
  moveSelected(offset) {
    const from = Game.selected;
    const to = from + offset;
    if (from < 0 || to < 0 || to >= Game.program.length) return;
    [Game.program[from], Game.program[to]] = [Game.program[to], Game.program[from]];
    Game.selected = to;
    this.changed();
  },

  removeSelected() {
    if (Game.selected < 0) return;
    Game.program.splice(Game.selected, 1);
    Game.selected = Math.min(Game.selected, Game.program.length - 1);
    this.changed();
  },

  replace(program) {
    Game.program = program.slice();
    Game.selected = -1;
    this.changed();
  },

  /* Nach jeder Änderung: laufenden Versuch abbrechen und neu zeichnen */
  changed() {
    Player.cancel();
    this.drawProgram();
  },
};
