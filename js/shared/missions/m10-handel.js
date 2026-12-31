const MissionHandel = {
  id: "m10", nr: 10, chapter: 3, area: 1, title: "Handel mit der neuen Stadt", sdg: { nr: 9, name: "Innovation" },
  story: "Hafen und Magnetschwebebahn sollen beide Städte verbinden. Aber nicht jedes Handelsangebot ist echt: Eines hat eine KI erfunden.",
  reward: "Hafen und Bahn verbinden beide Städte. Die Karte wächst: Weiter geht es in der neuen Stadt.",
  amounts: { rubble: [2, 2, 3, 3, 3], extra: [3, 3, 3, 3, 3], cables: [2, 2, 3, 3, 4], tech: [1, 2, 2, 3, 3] },
  ruins: ["F5", "D5", "E5"],
  cables: ["F4|F5", "E4|E5", "E5|F5", "D5|E5"],
  setup(a, random) {
    const material = a.rubble + a.extra;
    return {
      sources: [{ at: "C5", kind: "baumaterial" }, { at: "C5", kind: "technik" }],
      targets: [{ at: "F5", kind: "baumaterial", amount: material }, { at: "F5", kind: "technik", amount: a.tech }],
      obstacles: this.ruins.slice(0, a.rubble).map((at) => ({ at, kind: "truemmer", gives: "baumaterial" })),
      builds: [
        { id: "hafen", at: ["F5"], sides: ["gebaeude"], cost: { baumaterial: material }, max: 1, team: true, text: "Der Hafen steht" },
        { id: "strom", at: this.cables.slice(0, a.cables), line: "strom", sides: ["leitung"], oncePerField: true, text: "Ein Stück Stromleitung liegt" },
        { id: "zusage", at: ["E5", "F5"], sides: ["funk"], max: 1, text: "Die Zusage ist gesendet" },
      ],
      extra: { pair: Math.floor(random() * 4) },
    };
  },
  /* Vier Kartenpaare: erst Ödland-Station (E5), dann Hafen (F5). real = wo das echte Angebot liegt.
     Das falsche Angebot hat jedes Mal eine KI geschrieben, das verrät erst die Auflösung (answer). */
  offers: [
    { real: "F5", cards: [
      { at: "E5", from: "SuperDeal24", address: "gewinn@superdeal24.welt", text: "100 Baumaterial GRATIS! Nur heute! Schickt sofort euren Zugangscode!", second: "Niemand kennt diesen Absender.",
        answer: "Diese Nachricht hat eine KI geschrieben und tausendfach verschickt. Niemand verschenkt so viel, und der Absender will euren Zugangscode." },
      { at: "F5", from: "Hafenamt der neuen Stadt", address: "hafenamt@neue-stadt.welt", text: "Wir tauschen 2 Baumaterial gegen 1 Technik. Das Schiff legt morgen um 10 Uhr am Hafen an.", second: "Die Bergstation meldet denselben Fahrplan.",
        answer: "Der Tausch ist fair, die Adresse passt zum Absender und die Bergstation bestätigt den Fahrplan." },
    ] },
    { real: "E5", cards: [
      { at: "E5", from: "Handelsposten Ödland-Station", address: "handel@oedland-station.welt", text: "Wir tauschen 3 leere Container gegen 1 Technik. Schaut sie euch vorher an. Wir holen die Technik am Hafen ab.", second: "Die Arbeiter-Siedlung hat dort letzte Woche getauscht.",
        answer: "Ihr dürft die Ware vorher prüfen, und die Arbeiter-Siedlung hat gute Erfahrungen gemacht." },
      { at: "F5", from: "Hafenamt der neuen Stadt", address: "hafenamt@neue-stadt-gewinn.welt", text: "Glückwunsch! Ihr seid unser 1000. Handelspartner. Liefert zuerst 3 Technik, dann kommt euer Preis.", second: "Das Hafenamt weiß nichts von dieser Nachricht.",
        answer: "Eine KI hat das Hafenamt täuschend echt nachgeahmt. Der Name stimmt, die Adresse nicht, und das Hafenamt weiß von nichts." },
    ] },
    { real: "F5", cards: [
      { at: "E5", from: "Eure Professorin", address: "professorin.privat@schnellpost.welt", text: "Ich bin in Not! Bringt sofort 1 Technik und erzählt niemandem davon. Eine Belohnung bekommt ihr später.", second: "Die Professorin sitzt im Forschungszentrum. Es geht ihr gut.",
        answer: "Eine KI gibt sich als eure Professorin aus. Druck und Geheimhaltung sind Warnzeichen. Fragt immer direkt nach." },
      { at: "F5", from: "Rat der Container-Kolonie", address: "rat@neue-stadt.welt", text: "Uns fehlt Technik für die Stromleitung. Wir bieten 2 Recyclingmaterial gegen 1 Technik. Fragen? Funkt uns an.", second: "Am Forschungszentrum hängt dasselbe Angebot.",
        answer: "Der Grund ist nachvollziehbar, ihr könnt nachfragen und das Angebot steht an zwei Stellen." },
    ] },
    { real: "E5", cards: [
      { at: "E5", from: "Werkstatt der Ödland-Station", address: "werkstatt@oedland-station.welt", text: "Halo! Unsere Pumpe ist kaput. Wir geben 1 Baumaterial für 1 Technik. Wir holen sie am Hafen ab. Grus, die Werkstatt", second: "Die Bergstation sieht, dass die Pumpe stillsteht.",
        answer: "Rechtschreibfehler allein beweisen keinen Betrug. Adresse, Tausch und die Meldung der Bergstation passen zusammen." },
      { at: "F5", from: "Handelszentrale Neue Stadt", address: "info@handelszentrale.welt", text: "Sehr geehrtes Team, wir bieten 2 Baumaterial gegen 1 Technik. Das Foto im Anhang zeigt unser Lager.", second: "Das Foto ist 5 Jahre alt und zeigt einen anderen Ort.",
        answer: "Eine KI hat fehlerfrei und höflich geschrieben, aber das Foto ist falsch. Ein guter Text ist noch kein Beweis, prüft auch die Bilder." },
    ] },
  ],
  offer: (s) => MissionHandel.offers[s.extra.pair],
  tasks: [
    { id: "10.1", groups: [1, 2, 3], text: (a) => `Räumt die Trümmer der Alten Stadt weg (${MissionHandel.ruins.slice(0, a.rubble).join(", ")}) und gewinnt daraus ${a.rubble} Baumaterial (Urban Mining).`,
      hint: "Mit „Bergen“ und „Material“ vor dem Feld. Das Baumaterial ist dann eure Ladung.",
      done: (s) => MissionHandel.ruins.slice(0, s.amounts.rubble).every((at) => MissionTools.isFree(s, at)) },
    { id: "10.2", groups: [1, 2, 3, 4, 6], text: (a) => `Holt ${a.extra} weitere Baumaterial aus der Recyclinganlage (C5) und baut den Hafen (F5) mit allen ${a.rubble + a.extra}.`, hint: "Auf F5 „Abladen“ und „Material“. Danach stellt sich ein Roboter auf F5 und nimmt „Gebäude“. Gleiche Wege lassen sich wiederholen.", done: (s) => MissionTools.built(s, "hafen") > 0 },
    { id: "10.3", groups: [1, 4], text: (a) => `Verlegt ${a.cables} Stücke der Stromleitung zum Hafen, jeweils im Abstand zwischen zwei Feldern: ${MissionHandel.cables.slice(0, a.cables).map((site) => site.replace("|", " und ")).join(", ")}.`, hint: "Mit „Leitung bauen“. Der Roboter steht auf einem der beiden Felder und schaut zum anderen. Neben der Leitung dürfen keine Trümmer liegen.", done: (s) => MissionTools.built(s, "strom") >= s.amounts.cables },
    { id: "10.4", groups: [1, 4], text: "An der Ödland-Station (E5) und am Hafen (F5) liegt je ein Angebot. Lest beide, prüft die Quelle und entscheidet, welches echt ist. Fahrt dorthin und sendet eine Zusage (Funksignal).",
      hint: "Ihr habt nur einen Versuch.", done: (s) => MissionTools.builtAt(s, "zusage", MissionHandel.offer(s).real) },
    { id: "10.5", groups: [1, 2, 3, 6], text: (a) => `Liefert ${a.tech} Technik aus der Recyclinganlage (C5) an den Hafen (F5).`, hint: "Die Recyclinganlage gewinnt Technik aus alten Geräten.", done: (s) => MissionTools.delivered(s, "F5", "technik") >= s.amounts.tech },
  ],
  plan(s) {
    const { delivered, built, builtAt, repeat, carry, act, clearAndCarry, build } = MissionTools;
    const jobs = s.obstacles.map((o) => clearAndCarry(o.at, "F5"));
    const missing = s.amounts.rubble + s.amounts.extra - delivered(s, "F5", "baumaterial") - jobs.length;
    jobs.push(...repeat(missing, carry("C5", "F5", "material")));
    jobs.push(...repeat(s.amounts.tech - delivered(s, "F5", "technik"), carry("C5", "F5", "technik")));
    if (!built(s, "hafen")) jobs.push(build("F5", "gebaeude"));
    for (const at of this.cables.slice(0, s.amounts.cables)) if (!builtAt(s, "strom", at)) jobs.push(build(at, "leitung"));
    if (!built(s, "zusage")) jobs.push(act(this.offer(s).real, "funk"));
    return jobs;
  },
  fact: "SDG 9 heißt „Industrie, Innovation und Infrastruktur“. Urban Mining heißt: Rohstoffe aus alten Gebäuden und Geräten zurückgewinnen.",
};
