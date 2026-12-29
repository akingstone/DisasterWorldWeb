const MissionHandel = {
  id: "m10", nr: 10, chapter: 3, area: 2, title: "Handel mit der neuen Stadt", sdg: { nr: 9, name: "Innovation" },
  story: "Hafen und Magnetschwebebahn sollen beide Städte verbinden. Aber nicht jedes Handelsangebot ist echt.",
  reward: "Der Hafen verbindet beide Städte. Die Karte wächst: Weiter geht es in der neuen Stadt.",
  ruins: ["G10", "F10", "E10", "I10", "I9"],
  setup(n, random) {
    return {
      sources: [{ at: "F6", kind: "technik" }],
      targets: [{ at: "H10", kind: "baumaterial", amount: n - 1 }, { at: "H10", kind: "technik", amount: 1 }],
      obstacles: this.ruins.slice(0, n - 1).map((at) => ({ at, kind: "truemmer", gives: "baumaterial" })),
      builds: [
        { id: "hafen", at: ["H10"], sides: ["gebaeude"], cost: { baumaterial: n - 1 }, max: 1, team: true, text: "Der Hafen steht" },
        { id: "strom", at: ["G9|G10", "H9|H10"], line: "strom", sides: ["leitung"], oncePerField: true, text: "Ein Stück Stromleitung liegt" },
        { id: "zusage", at: ["G9", "H10"], sides: ["funk"], max: 1, text: "Die Zusage ist gesendet" },
      ],
      limits: [{ type: "take", what: "baumaterial", max: 1 }],
      extra: { pair: Math.floor(random() * 4) },
    };
  },
  /* Vier Kartenpaare: erst Ödland-Station (G9), dann Hafen (H10). real = wo das echte Angebot liegt */
  offers: [
    { real: "H10", cards: [
      { at: "G9", from: "SuperDeal24", address: "gewinn@superdeal24.welt", text: "100 Baumaterial GRATIS! Nur heute! Schickt sofort euren Zugangscode!", second: "Niemand kennt diesen Absender.",
        answer: "Niemand verschenkt so viel. Der Absender macht Druck und will euren Zugangscode." },
      { at: "H10", from: "Hafenamt der neuen Stadt", address: "hafenamt@neue-stadt.welt", text: "Wir tauschen 2 Baumaterial gegen 1 Technik. Das Schiff legt morgen um 10 Uhr am Hafen an.", second: "Die Bergstation meldet denselben Fahrplan.",
        answer: "Der Tausch ist fair, die Adresse passt zum Absender und die Bergstation bestätigt den Fahrplan." },
    ] },
    { real: "G9", cards: [
      { at: "G9", from: "Handelsposten Ödland-Station", address: "handel@oedland-station.welt", text: "Wir tauschen 3 leere Container gegen 1 Technik. Schaut sie euch vorher an. Wir holen die Technik am Hafen ab.", second: "Die Arbeiter-Siedlung hat dort letzte Woche getauscht.",
        answer: "Ihr dürft die Ware vorher prüfen, und die Arbeiter-Siedlung hat gute Erfahrungen gemacht." },
      { at: "H10", from: "Hafenamt der neuen Stadt", address: "hafenamt@neue-stadt-gewinn.welt", text: "Glückwunsch! Ihr seid unser 1000. Handelspartner. Liefert zuerst 3 Technik, dann kommt euer Preis.", second: "Das Hafenamt weiß nichts von dieser Nachricht.",
        answer: "Der Name stimmt, die Adresse nicht. Ihr sollt vorab liefern, und das Hafenamt weiß von nichts." },
    ] },
    { real: "H10", cards: [
      { at: "G9", from: "Eure Professorin", address: "professorin.privat@schnellpost.welt", text: "Ich bin in Not! Bringt sofort 1 Technik und erzählt niemandem davon. Eine Belohnung bekommt ihr später.", second: "Die Professorin sitzt im Forschungszentrum. Es geht ihr gut.",
        answer: "Jemand gibt sich als eure Professorin aus. Druck und Geheimhaltung sind Warnzeichen. Fragt immer direkt nach." },
      { at: "H10", from: "Rat der Container-Kolonie", address: "rat@neue-stadt.welt", text: "Uns fehlt Technik für die Stromleitung. Wir bieten 2 Recyclingmaterial gegen 1 Technik. Fragen? Funkt uns an.", second: "Am Forschungszentrum hängt dasselbe Angebot.",
        answer: "Der Grund ist nachvollziehbar, ihr könnt nachfragen und das Angebot steht an zwei Stellen." },
    ] },
    { real: "G9", cards: [
      { at: "G9", from: "Werkstatt der Ödland-Station", address: "werkstatt@oedland-station.welt", text: "Halo! Unsere Pumpe ist kaput. Wir geben 1 Baumaterial für 1 Technik. Wir holen sie am Hafen ab. Grus, die Werkstatt", second: "Die Bergstation sieht, dass die Pumpe stillsteht.",
        answer: "Rechtschreibfehler allein beweisen keinen Betrug. Adresse, Tausch und die Meldung der Bergstation passen zusammen." },
      { at: "H10", from: "Handelszentrale Neue Stadt", address: "info@handelszentrale.welt", text: "Sehr geehrtes Team, wir bieten 2 Baumaterial gegen 1 Technik. Das Foto im Anhang zeigt unser Lager.", second: "Das Foto ist 5 Jahre alt und zeigt einen anderen Ort.",
        answer: "Die Nachricht klingt seriös, aber das Foto ist falsch. Prüft auch Bilder, nicht nur den Text." },
    ] },
  ],
  offer: (s) => MissionHandel.offers[s.extra.pair],
  tasks: [
    { id: "10.1", groups: [1, 2, 3], text: (n) => `Räumt die Trümmer der alten Stadt weg (${MissionHandel.ruins.slice(0, n - 1).join(", ")}) und gewinnt daraus ${n - 1} Baumaterial (Urban Mining).`,
      hint: "Mit „Bergen“ und „Material“ vor dem Feld. Das Baumaterial ist dann eure Ladung.",
      done: (s) => MissionHandel.ruins.slice(0, s.robots.length - 1).every((at) => MissionTools.isFree(s, at)) },
    { id: "10.2", groups: [1, 4], text: (n) => `Baut den Hafen (H10) mit ${n - 1} Baumaterial.`, hint: "„Abladen“ und „Material“, danach „Gebäude“.", done: (s) => MissionTools.built(s, "hafen") > 0 },
    { id: "10.3", groups: [1, 4], text: "Verlegt die letzten 2 Stücke der Stromleitung zum Hafen: im Abstand zwischen G9 und G10 und zwischen H9 und H10.", hint: "„Leitung bauen“ mit Blick auf den Abstand, zum Beispiel auf G9 und H9 nach Süden. Neben der Leitung dürfen keine Trümmer liegen.", done: (s) => MissionTools.built(s, "strom") >= 2 },
    { id: "10.4", groups: [1, 4], text: "An der Ödland-Station (G9) und am Hafen (H10) liegt je ein Angebot. Lest beide, prüft die Quelle und entscheidet, welches echt ist. Fahrt dorthin und sendet eine Zusage (Funksignal).",
      hint: "Ihr habt nur einen Versuch.", done: (s) => MissionTools.builtAt(s, "zusage", MissionHandel.offer(s).real) },
    { id: "10.5", groups: [1, 2, 3], text: "Liefert 1 Technik aus der Fabrik (F6) an den Hafen (H10).", done: (s) => MissionTools.delivered(s, "H10", "technik") > 0 },
  ],
  plan(s) {
    const { delivered, built, builtAt, carry, act, face } = MissionTools;
    const jobs = s.obstacles.filter((o) => o.gives).map((o) => ({ steps: [[`>${o.at}`, "bergen material"], ["H10", "abladen material"]] }));
    if (jobs.length === 0 && !built(s, "hafen")) jobs.push(face("H10", "gebaeude"));
    for (const at of ["G9|G10", "H9|H10"]) if (!builtAt(s, "strom", at)) jobs.push(face(at, "leitung"));
    if (!built(s, "zusage")) jobs.push(act(this.offer(s).real, "funk"));
    if (!delivered(s, "H10", "technik")) jobs.push(carry("F6", "H10", "technik"));
    return jobs;
  },
  fact: "SDG 9 heißt „Industrie, Innovation und Infrastruktur“. Urban Mining heißt: Rohstoffe aus alten Gebäuden und Geräten zurückgewinnen.",
};
