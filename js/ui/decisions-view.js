/* Entscheidungen ohne Würfel: Nachricht prüfen (6.5), Reihenfolge wählen (7.4), Angebote lesen (10.4), Plan prüfen (15.2),
   Felder wählen (17.1), Präsentation bestätigen (17.5), Antworten und Regeln der KI ankreuzen (KI 1 und KI 4). */
const DecisionsView = {

  shown: "",       // damit Eingaben nicht verloren gehen, wird nur bei Änderungen neu gezeichnet

  draw() {
    const { state } = Game;
    const mission = Game.mission();
    const isSent = state.built.some((b) => b.id === "zusage");
    const key = JSON.stringify([Game.run.game.options, state.decisions, state.status, isSent,
      (mission.decisions || []).map((d) => !d.isOpen || d.isOpen(state))]);
    if (key === this.shown) return;
    this.shown = key;
    $("decisions").innerHTML = "";
    if (mission.offers) this.drawOffers(mission.offer(state), isSent);
    for (const decision of mission.decisions || []) this.drawDecision(decision);
  },

  createCard(title) {
    const card = createElement("article", { class: "card decision" }, $("decisions"));
    createElement("h2", { text: title }, card);
    return card;
  },

  /* ---------- Angebotskarten in Mission 10 ---------- */
  drawOffers(offer, isSent) {
    const card = this.createCard("Zwei Angebote: Welches ist echt?");
    createElement("p", { class: "muted", text: "Wer schreibt? Ist das Angebot realistisch? Gibt es eine zweite Quelle?" }, card);
    const row = createElement("div", { class: "offers" }, card);
    for (const message of offer.cards) {
      const place = GameMap.placeAt(message.at, Game.mission());
      const isReal = message.at === offer.real;
      createElement("div", {
        class: `offer${isSent ? (isReal ? " real" : " fake") : ""}`,
        html: `<strong>${place.name} (${message.at})</strong>
          <p>Von: ${message.from}<br><span class="muted">${message.address}</span></p>
          <p>„${message.text}“</p>
          <p class="muted">Zweite Quelle: ${message.second}</p>
          ${isSent ? `<p><strong>${isReal ? "ECHT" : "FALSCH"}:</strong> ${message.answer}</p>` : ""}`,
      }, row);
    }
  },

  /* ---------- Eine Entscheidung ---------- */
  drawDecision(decision) {
    const { state } = Game;
    const made = state.decisions[decision.id];
    const card = this.createCard(decision.title);
    createElement("p", { text: Missions.text(decision.text, state) }, card);

    if (decision.isOpen && !decision.isOpen(state)) {
      createElement("p", { class: "muted", text: `🔒 ${decision.lockedText}` }, card);
      return;
    }
    const readValue = this[decision.kind](decision, card, made && made.value);
    let reason = null;
    if (decision.needsReason) {
      reason = createElement("textarea", { rows: 2, placeholder: "Unsere Begründung …", "aria-label": "Begründung" }, card);
      reason.value = made ? made.reason : "";
    }
    const message = createElement("p", { class: "decision-message", "aria-live": "polite" }, card);
    if (made) message.textContent = `✓ Entschieden. ${decision.answer || ""}`;

    const button = createElement("button", { class: "secondary", text: made ? "Ändern" : "Festlegen" }, card);
    button.disabled = state.status !== "playing";
    button.addEventListener("click", () => {
      const problem = Game.send({ type: "decide", id: decision.id, value: readValue(), reason: reason ? reason.value : "" });
      if (problem) {
        message.textContent = problem;
        return;
      }
      App.redraw(false);
      Player.showEndIfOver();
    });
  },

  /* Jede Art von Entscheidung zeichnet ihre Eingabe und gibt eine Funktion zurück, die den Wert liest. */

  choice(decision, card, value) {
    const options = typeof decision.options === "function" ? decision.options(Game.state) : decision.options;
    for (const option of options) {
      const label = createElement("label", { class: "option" }, card);
      const input = createElement("input", { type: "radio", name: decision.id, value: option.value }, label);
      input.checked = option.value === value;
      createElement("span", { text: option.label }, label);
    }
    return () => {
      const checked = card.querySelector("input:checked");
      return checked ? checked.value : null;
    };
  },

  amounts(decision, card, value) {
    const inputs = {};
    for (const field of decision.fields) {
      const place = GameMap.placeAt(field, Game.mission());
      const label = createElement("label", { class: "option" }, card);
      inputs[field] = createElement("input", { type: "number", min: 0, max: 12 }, label);
      inputs[field].value = value ? value[field] : decision.start;
      createElement("span", { text: `Nahrung für ${place.name} (${field})` }, label);
    }
    return () => Object.fromEntries(decision.fields.map((field) => [field, Number(inputs[field].value)]));
  },

  /* Mehrere Dinge ankreuzen. optionText liefert den Text dazu, null = steht gerade nicht zur Wahl. Ohne optionText steht dort das Feld. */
  fields(decision, card, value) {
    const row = createElement("div", { class: decision.optionText ? "option-list" : "field-row" }, card);
    for (const field of decision.fields) {
      const text = decision.optionText ? decision.optionText(field, Game.state) : field;
      if (!text) continue;
      const label = createElement("label", { class: "option" }, row);
      const input = createElement("input", { type: "checkbox", value: field }, label);
      input.checked = Boolean(value) && value.includes(field);
      createElement("span", { text }, label);
    }
    return () => [...row.querySelectorAll("input:checked")].map((input) => input.value);
  },

  confirm(decision, card, value) {
    const label = createElement("label", { class: "option" }, card);
    const input = createElement("input", { type: "checkbox" }, label);
    input.checked = value === true;
    createElement("span", { text: "Wir haben unseren Plan vorgestellt." }, label);
    return () => input.checked;
  },
};
