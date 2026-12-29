/* Würfel ziehen, mit Maus, Finger oder Stift:
     vom Vorrat ins Programmierraster  = einfügen
     im Raster an eine andere Stelle   = verschieben
     aus dem Raster hinaus             = entfernen
   Antippen geht weiterhin, siehe program-view.js. */
const DragDice = {

  minDistance: 8,      // so viele Bildpunkte muss man ziehen, vorher ist es ein Antippen
  drag: null,          // { code, from, die, x, y, ghost, to }   from = Stelle im Programm oder -1

  init() {
    for (const id of ["dice", "program"]) $(id).addEventListener("pointerdown", (event) => this.start(event));
    document.addEventListener("pointermove", (event) => this.move(event));
    document.addEventListener("pointerup", () => this.drop());
    document.addEventListener("pointercancel", () => this.stop());
    // Nach dem Ziehen kommt oft noch ein Klick, der nicht gemeint ist
    document.addEventListener("click", (event) => {
      if (this.ignoreClick) event.stopPropagation();
    }, true);
  },

  start(event) {
    const die = event.target.closest(".die");
    if (!die || event.button !== 0 || ProgramView.isLocked()) return;
    this.drag = { code: die.dataset.code, from: Number(die.dataset.index ?? -1), die, x: event.clientX, y: event.clientY, ghost: null, to: -1 };
  },

  move(event) {
    const { drag } = this;
    if (!drag) return;
    const { clientX: x, clientY: y } = event;
    if (!drag.ghost) {
      if (Math.hypot(x - drag.x, y - drag.y) < this.minDistance) return;
      drag.ghost = drag.die.cloneNode(true);
      drag.ghost.classList.add("ghost");
      document.body.appendChild(drag.ghost);
      drag.die.classList.add("dragged");
    }
    drag.ghost.style.left = `${x}px`;
    drag.ghost.style.top = `${y}px`;
    drag.to = this.placeAt(x, y);
    [...$("program").children].forEach((slot, index) => slot.classList.toggle("drop-here", index === drag.to));
    $("program").classList.toggle("drop-target", drag.to >= 0);
  },

  /* Vor welchen Würfel würde er fallen? -1 = außerhalb des Rasters */
  placeAt(x, y) {
    const area = $("programArea").getBoundingClientRect();
    if (x < area.left || x > area.right || y < area.top || y > area.bottom) return -1;
    const raster = $("program").getBoundingClientRect();
    y = Math.min(Math.max(y, raster.top + 1), raster.bottom - 1);   // daneben zählt der nächste sichtbare Platz
    const slots = [...$("program").children];           // der letzte Platz ist leer
    const index = slots.findIndex((slot) => {
      const box = slot.getBoundingClientRect();
      return y < box.bottom && (x < box.left + box.width / 2 || y < box.top);
    });
    return index < 0 ? slots.length - 1 : index;
  },

  drop() {
    const { drag } = this;
    this.stop();
    if (!drag || !drag.ghost) return;
    this.ignoreClick = true;
    setTimeout(() => { this.ignoreClick = false; }, 0);
    if (ProgramView.isLocked()) return;
    if (drag.from < 0 && drag.to >= 0) ProgramView.insert(drag.code, drag.to);
    if (drag.from >= 0 && drag.to >= 0) ProgramView.move(drag.from, drag.to > drag.from ? drag.to - 1 : drag.to);
    if (drag.from >= 0 && drag.to < 0) ProgramView.removeAt(drag.from);
  },

  stop() {
    if (this.drag && this.drag.ghost) {
      this.drag.ghost.remove();
      this.drag.die.classList.remove("dragged");
      document.querySelectorAll(".drop-here").forEach((slot) => slot.classList.remove("drop-here"));
      $("program").classList.remove("drop-target");
    }
    this.drag = null;
  },
};
