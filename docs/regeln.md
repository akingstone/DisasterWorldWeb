# Regelstand

Der Prototyp entstand vor den Regelentscheidungen vom 22.12.2026. Schon angepasst sind die Traglast
(1 Ressource pro Roboter) und das Kapitel der Brücke. Diese Punkte weichen noch ab:

| Thema | Prototyp | Konzept | Datei |
| --- | --- | --- | --- |
| Programmlänge | höchstens 12 Würfel, einstellbar | zunächst kein Maximum | `rules.js` |
| Kartengröße | immer 12 × 12 | wächst: 7 × 7, 9 × 9, 12 × 10 | `map.js` |
| Orte | wie auf dem alten Brett | einige verschoben oder neu, z. B. Solaranlage auf F7 | `map.js` |
| Würfelgruppen | vier Gruppen | dazu Bedingungen und Schleifen | `commands.js` |
| Abladen | gibt es nicht | Vorschlag: dieselbe Sammel-Seite am Zielort | `engine.js` |
| Zu wenig Energie | Befehl wird übersprungen | Stromausfall. Folge (Abbruch, Uhr +1) ist Vorschlag | `engine.js` |
| Neuer Tag | volle Energie | +2 Energie | `player.js` |
| Fähigkeiten, Fliegen | alle Figuren fahren gleich | Vorschlag: eine kostenlose Seite je Figur, Kim fliegt | `heroes.js`, `engine.js` |
| Drohnen | Kim und Sally | Vorschlag: Kim und Thabo | `heroes.js` |
| Suchen | Scanner zeigt Felder in der Nähe | 12-seitiger Würfel legt den Marker fest | `engine.js` |
| Katastrophen-Uhr | gibt es nicht | jede ungelöste Aufgabe +1 Stunde | noch keine |
