/* Die KI-Missionen heißen KI 1, KI 2 und KI 4. Ihre Nummer (nr) liegt zwischen zwei anderen Missionen,
   damit die Karte weiß, was bis dahin schon gebaut ist: 4.5 = nach Mission 4 und vor Mission 5. */
const MissionKiReparieren = {
  id: "ki1", nr: 4.5, label: "KI 1", chapter: 1, area: 0, title: "Stadt-KI reparieren", sdg: { nr: 9, name: "Innovation" },
  story: "Die Stadt-KI im Forschungszentrum ist beschädigt und schickt falsche Meldungen. Repariert sie und prüft draußen nach, ob ihre Antworten jetzt stimmen.",
  reward: "Die Stadt-KI ist repariert und hilft jetzt auch den Menschen draußen. Unfehlbar ist sie nicht.",
  amounts: { tech: [2, 2, 3, 3, 3], places: [2, 3, 3, 4, 4], cables: [0, 0, 0, 0, 1] },
  /* Was die KI behauptet, und was man vor Ort sieht: wenn es stimmt (right) oder nicht (wrong) */
  answers: [
    { at: "B2", claim: "Bei den Arbeitern (B2) kommt wieder Wasser an.", right: "Aus den Hähnen läuft klares Wasser", wrong: "Ein Ventil klemmt, hier kommt kein Wasser an" },
    { at: "F4", claim: "Alle Flüchtlinge (F4) haben ein Dach über dem Kopf.", right: "In den Unterkünften ist noch Platz", wrong: "Drei Familien schlafen noch in Zelten" },
    { at: "B3", claim: "Im Krankenhaus (B3) sind Betten frei.", right: "Fünf Betten sind frei", wrong: "Alle Betten sind belegt" },
    { at: "A3", claim: "In den Gärten (A3) wächst wieder Gemüse.", right: "Die ersten Möhren sind reif", wrong: "Die Beete sind noch leer" },
  ],
  setup(a, random) {
    const answers = this.answers.slice(0, a.places);
    const wrong = MissionTools.pick(answers.map(({ at }) => at), a.places > 3 ? 2 : 1, random);
    return {
      sources: [{ at: "C5", kind: "technik" }],
      targets: [{ at: "D4", kind: "technik", amount: a.tech }],
      markers: answers.map((answer) => ({ at: answer.at, set: "antwort", what: "mensch", kind: "menschen", hit: true, text: wrong.includes(answer.at) ? answer.wrong : answer.right })),
      builds: [
        { id: "ki", at: ["D4"], sides: ["reparieren"], cost: { technik: a.tech }, max: 1, team: true, text: "Die Stadt-KI läuft wieder" },
        { id: "meldung", at: ["D4"], sides: ["funk"], max: 1, needs: ["ki", "falsch"], needsText: "Erst muss die Stadt-KI laufen, und ihr müsst festlegen, welche Antworten falsch sind.", text: "Die Stadt-KI hat eure Korrektur gespeichert" },
        { id: "strom", at: ["C4|D4"], line: "strom", sides: ["leitung"], max: a.cables, text: "Die Stadt-KI hat eine sichere Stromleitung" },
      ],
      limits: [{ type: "take", what: "technik", max: 2 }],
      extra: { wrong },
    };
  },
  decisions: [{
    id: "falsch", task: "KI1.3", kind: "fields", fields: ["B2", "F4", "B3", "A3"],
    title: "Was die Stadt-KI antwortet",
    text: (a) => `Die Stadt-KI sagt: ${MissionKiReparieren.answers.slice(0, a.places).map(({ claim }) => `„${claim}“`).join(" ")} Alle Antworten klingen gleich überzeugend. Welche sind falsch?`,
    lockedText: "Prüft zuerst vor Ort nach (Aufgabe KI1.2).",
    isOpen: (s) => MissionTools.isScanned(s, "menschen"),
    optionText(at, { amounts }) {
      const answer = MissionKiReparieren.answers.slice(0, amounts.places).find((one) => one.at === at);
      return answer ? `„${answer.claim}“` : null;
    },
    check(s, value) {
      if (!this.isOpen(s)) return this.lockedText;
      return Array.isArray(value) && value.slice().sort().join() === s.extra.wrong.slice().sort().join() ? null
        : "Das passt noch nicht. Vergleicht die Antworten mit dem, was ihr vor Ort gesehen habt.";
    },
    solution: (s) => s.extra.wrong.slice(),
    answer: "Eine KI kann überzeugend klingen und trotzdem falsch liegen. Deshalb prüft man nach.",
  }],
  tasks: [
    { id: "KI1.1", groups: [1, 2, 3, 4], text: (a) => `Holt ${a.tech} Technik aus der Recyclinganlage (C5), bringt sie ins Forschungszentrum (D4) und repariert dort die Stadt-KI${a.cables ? ". Verlegt auch eine Stromleitung zwischen C4 und D4" : ""}.`, hint: "Hinter der Mauer kommt ihr nur durch die Tore. Repariert wird auf D4, die Leitung verlegt ihr mit Blick vom einen Feld zum anderen.",
      done: (s) => MissionTools.built(s, "ki") > 0 && MissionTools.built(s, "strom") >= s.amounts.cables },
    { id: "KI1.2", groups: [1, 2, 3], text: (a) => `Prüft draußen nach, ob ihre Antworten stimmen: ${MissionKiReparieren.answers.slice(0, a.places).map(({ at }) => at).join(", ")}.`, hint: "Mit „Prüfen“ und „Mensch“. Das Protokoll zeigt, was ihr dort seht.",
      done: (s) => MissionTools.isScanned(s, "menschen") },
    { id: "KI1.3", groups: [], text: "Legt fest, welche Antworten der Stadt-KI falsch sind (ohne Würfel).", done: (s) => Boolean(s.decisions.falsch) },
    { id: "KI1.4", groups: [1, 4], text: "Meldet das Ergebnis an die Stadt-KI (D4) (Funksignal).", done: (s) => MissionTools.built(s, "meldung") > 0 },
  ],
  plan(s) {
    const { delivered, built, repeat, carry, face, build } = MissionTools;
    const jobs = repeat(s.amounts.tech - delivered(s, "D4", "technik"), carry("C5", "D4", "technik"));
    if (!built(s, "ki")) jobs.push(build("D4", "reparieren"));
    jobs.push(...s.markers.filter((m) => !m.scanned).map((m) => face(m.at, "pruefen mensch")));
    jobs.push(...repeat(s.amounts.cables - built(s, "strom"), build("C4|D4", "leitung")));
    if (!built(s, "meldung")) jobs.push(build("D4", "funk"));
    return jobs;
  },
  fact: "KI-Systeme, die Texte schreiben, berechnen, welche Wörter gut zusammenpassen. Ob der Inhalt stimmt, müssen Menschen prüfen.",
};
