const MissionInternet = {
  id: "m06", nr: 6, chapter: 2, area: 0, title: "Internet wiederherstellen", sdg: { nr: 4, name: "Bildung" },
  story: "Die Rebellen haben den Sendemast im Westen zerstört. Die Schule ist vom Netz getrennt.",
  reward: "Die Schule ist wieder am Netz.",
  amounts: { parts: [2, 2, 3, 3, 3], places: [3, 3, 4, 4, 5], messages: [1, 1, 1, 2, 2] },
  places: [
    { at: "D4", name: "Server im Forschungszentrum" }, { at: "B4", name: "Schule" }, { at: "B2", name: "Arbeiter-Dorf" },
    { at: "F4", name: "Flüchtlings-Siedlung" }, { at: "B3", name: "Krankenhaus" },
  ],
  senders: ["B4", "F4"],
  setup(a, random) {
    const places = this.places.slice(0, a.places).map(({ at }) => at);
    const broken = MissionTools.pick(places, 1 + Math.floor(random() * 2), random);     // 1 oder 2 Störungen
    return {
      sources: [{ at: "A2", kind: "technik" }],
      targets: [{ at: "A4", kind: "technik", amount: a.parts }],
      markers: places.map((at) => (broken.includes(at)
        ? { at, set: "stoerung", what: "technik", kind: "stoerung", hit: true, amount: 1, mayBeOpen: true }
        : { at, set: "stoerung", what: "technik", kind: "nichts", hit: false, mayBeOpen: true })),
      builds: [
        { id: "sendemast", at: ["A4"], sides: ["reparieren"], cost: { technik: a.parts }, max: 1, team: true, text: "Der Sendemast sendet wieder" },
        { id: "stoerung", at: places, sides: ["reparieren"], marker: "stoerung", text: "Die Störung ist behoben" },
        { id: "testnachricht", at: this.senders.slice(0, a.messages), sides: ["funk"], oncePerField: true, needs: ["sendemast"], needsText: "Der Sendemast (A4) ist noch kaputt.", text: "Die Testnachricht ist angekommen" },
      ],
      limits: [{ type: "take", what: "technik", max: 2 }],
      extra: { realFirst: random() < 0.5 },        // welche der zwei Nachrichten oben steht
    };
  },
  decisions: [{
    id: "nachricht", task: "6.5", kind: "choice", needsReason: true,
    title: "Welche Nachricht ist echt?",
    text: "Das Netz läuft, und sofort kommen zwei Nachrichten an.",
    lockedText: "Sendet zuerst alle Testnachrichten (Aufgabe 6.4).",
    isOpen: (s) => MissionTools.built(s, "testnachricht") >= s.amounts.messages,
    options(s) {
      const messages = [
        { value: "echt", label: "Krankenhaus (B3), heute 9 Uhr: Morgen von 10 bis 12 Uhr kostenlose Impfung. Fragen an die Anmeldung." },
        { value: "falsch", label: "EILMELDUNG!!! Das Wasser ist vergiftet! Sofort an alle weiterleiten! Ein Freund hat es gehört." },
      ];
      return s.extra.realFirst ? messages : messages.reverse();
    },
    check(s, value) {
      if (!this.isOpen(s)) return this.lockedText;
      if (!value) return "Wählt eine der beiden Nachrichten.";
      return value === "echt" ? null : "Prüft noch einmal: Wer schreibt das, wann, und woher weiß die Person das?";
    },
    solution: () => "echt",
    answer: "Echt ist die Nachricht mit Absender, Datum und Kontakt. Die andere macht Angst, nennt keine Quelle und drängt zum Weiterleiten.",
  }],
  tasks: [
    { id: "6.1", groups: [1, 2, 3], text: (a) => `Holt ${a.parts} Ersatzteile (Technik) aus der Fabrik (A2) und bringt sie zum Sendemast (A4).`, hint: "„Sammeln“ und „Technik“, am Ziel „Abladen“ und „Technik“.",
      done: (s) => MissionTools.delivered(s, "A4", "technik") >= s.amounts.parts },
    { id: "6.2", groups: [1, 4], text: "Repariert den Sendemast (A4).", hint: "Der Roboter steht dafür auf A4.", done: (s) => MissionTools.built(s, "sendemast") > 0 },
    { id: "6.3", groups: [1, 2, 3, 4, 5], text: (a) => `Prüft ${a.places} Orte: ${MissionInternet.places.slice(0, a.places).map(({ at, name }) => `${name} (${at})`).join(", ")}. Wenn dort eine Störung liegt, repariert sie, sonst fahrt weiter.`,
      hint: "Stellt den Roboter vor den Ort: Wenn, Prüfen, Technik, Gefunden?, Dann, Vorwärts, Reparieren, Ende. Repariert wird auf dem Feld, deshalb fährt er erst vor.", done: (s) => MissionTools.isHandled(s, "stoerung") },
    { id: "6.4", groups: [1, 4], text: (a) => `Sendet von der Schule (B4)${a.messages > 1 ? " und von der Flüchtlings-Siedlung (F4)" : ""} eine Testnachricht (Funksignal).`, done: (s) => MissionTools.built(s, "testnachricht") >= s.amounts.messages },
    { id: "6.5", groups: [], text: "Entscheidet, welche der zwei neuen Nachrichten echt ist, und begründet eure Wahl (ohne Würfel).", done: (s) => Boolean(s.decisions.nachricht) },
  ],
  plan(s) {
    const { delivered, built, builtAt, repeat, carry, act, checkAndDo, build } = MissionTools;
    const jobs = [];
    jobs.push(...repeat(s.amounts.parts - delivered(s, "A4", "technik"), carry("A2", "A4", "technik")));
    if (!built(s, "sendemast")) jobs.push(build("A4", "reparieren"));
    for (const m of s.markers) {
      if (!m.scanned) jobs.push(checkAndDo(s, m.at, "technik", "reparieren"));
      else if (m.hit && m.amount > 0) jobs.push(build(m.at, "reparieren"));
    }
    for (const at of this.senders.slice(0, s.amounts.messages)) if (!builtAt(s, "testnachricht", at)) jobs.push(act(at, "funk"));
    return jobs;
  },
  fact: "SDG 4 heißt „Hochwertige Bildung“. Euer Gerät ist im Internet ein Client: Es fragt Daten bei einem Server an. Router leiten sie weiter.",
};
