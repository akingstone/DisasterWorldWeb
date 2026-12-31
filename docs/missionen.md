# Missionsplan

Stand 30.12.2026. Ein Kapitel pro Klassenstufe, jedes Kapitel hat 5 Missionen und ist ein eigenes, abgeschlossenes Spiel mit Statistik am Ende.
Alle 20 Missionen sind im Web spielbar, je eine Datei in `js/shared/missions/`. Die Nummern 1 bis 17 gehören zu den 17 UN-Nachhaltigkeitszielen,
dazu kommen drei Missionen rund um die Stadt-KI: KI 1, KI 2 und KI 4 (nach dem Kapitel benannt).

Die Spalte „3 → 6 Roboter“ zeigt, was mit mehr Robotern wächst. Gespielt wird mit mindestens 3. Die Zwischenwerte stehen in jeder Missionsdatei bei `amounts`.
In Kapitel 3 und 4 passen höchstens 28 Würfel in ein Programm, in Kapitel 1 und 2 gibt es keine Grenze.

| Nr. | Mission | SDG | Wo | 3 → 6 Roboter |
| --- | --- | --- | --- | --- |
| | **Tutorial**, eine Übung je Würfelgruppe, T7 verbindet Schleife und Bedingung | | rund um die Stadt | |
| T1 | Losfahren (Bewegung) | – | | Ziele 3 → 6 |
| T2 | Tiere retten (Aktion) | – | Wiese E3 | Tiere 2 → 5 |
| T3 | Vorräte holen (Was) | – | Basis C4 | |
| T4 | Schule reparieren (Bauen) | – | B4 | Material 2 → 5 |
| T5 | Lampen prüfen (Bedingung) | – | | |
| T6 | Bäume in Reihen (Schleife) | – | | |
| T7 | Wege beleuchten (Schleife und Bedingung zusammen) | – | Wege in beiden Städten und zu den Rebellen | Wege 3 → 6 mit je 3 Lampen |
| | **Kapitel 1 (Klasse 5): Den Menschen draußen helfen** | | | |
| 1 | Fabrik reparieren | 8 | Westen, A2 | Trümmer 1 → 3, Material 2 → 4, Reparaturen 1 → 3 |
| 2 | Wasserleitung reparieren | 6 | Norden, C1 bis D2 | Geröll 1 → 3, Lecks 2 → 4, Wasser 1 → 2 |
| 3 | Gewächshaus bauen | 2 | Nordwesten, B1, und F4 | Gewächshäuser 1 → 2, Nahrung 2 → 3 |
| 4 | Notunterkünfte errichten | 1 | Osten, F4 und F5 | Verletzte 1 → 2, Unterkünfte 2 → 3, Schutzwall 0 → 1 |
| KI 1 | Stadt-KI reparieren | 9 | D4 und draußen | Technik 2 → 3, Prüfstellen 3 → 4, Stromleitung 0 → 1 |
| | **Kapitel 2 (Klasse 6): Katastrophenschutz**, ab hier Bedingungen | | | |
| 5 | Solaranlage errichten | 7 | Südwesten, B5 und A5 | Module 1 → 3, Pflanzenreste 1 → 2, Windrad 0 → 1 |
| 6 | Internet wiederherstellen | 4 | Westen, A4 und B4 | Ersatzteile 2 → 3, Prüfstellen 3 → 5, Nachrichten 1 → 2, dazu eine echte und eine falsche Nachricht |
| 7 | Frühwarnsystem aufbauen | 13 | Nordosten, E2 und E1 | Wasser 2 → 3, Material 1 → 2 |
| KI 2 | KI anlernen | 14 | Küste und D4 | Fundstellen 3 → 5, Beispiele 2 → 3, Tests 1 → 3 |
| 8 | Meer säubern | 14 | Süden, Küste | Fundstellen 3 → 5, Plastik 3 → 4, Filter 1 → 2, Messungen 1 → 3 |
| | **Kapitel 3 (Klasse 7): Die neue Stadt**, ab hier Schleifen | | | |
| 9 | Deiche bauen und Tiere schützen | 15 | Küste D5 bis F5, Schutzgebiet | 2 Deiche, Baumaterial 4 → 8, Tiere 1 → 2, Bäume 2 → 3 |
| 10 | Handel mit der neuen Stadt | 9 | Südosten, E5 und F5 | Trümmer 2 → 3, Leitung 2 → 4, Technik 2 → 3 |
| 11 | Medizin liefern | 3 | H3, J3, H5 | Heilpflanzen 4 → 6, Medizin 1 → 3, dazu der Hafen |
| 12 | Recycling-Markt aufbauen | 12 | I5 und J5 bis J2 | Marktstraße 3 Felder, Müll 0 → 3, Elektroschrott 4 → 5 |
| 13 | Container-Kolonie begrünen | 11 | I3 bis J4 | Bäume 4 → 5, Wasser 3 → 6, 2 Stücke Leitung, Kühlraum 0 → 1 |
| | **Kapitel 4 (Klasse 8): Frieden mit den Rebellen schließen**, Roboter tragen 2 Ressourcen | | | |
| 14 | Rebellen stoppen: Sabotage aufklären | 10 | Osten, zwischen G und J | 4 Strommasten, Laternen 3 → 6, Hindernisse 1 → 3, Gespräche 2 → 3 |
| 15 | Rationslager gerecht füllen | 5 | C3, E4, H3, I4, J4 | Nahrung 6 → 9 |
| 16 | Friedensverhandlungen | 16 | Norden, J1 und I2 | Medizin 1 → 3, Wasser 1 → 2, Häuser 2 → 3 |
| KI 4 | Regeln für die Stadt-KI | 16 | beide Städte | Befragungen 4 → 6, Technik 1 → 2 |
| 17 | Den Planeten retten | 17 | ganze Karte | Felder 4 → 7 |

Was man über KI und Nachrichten lernt:

- **KI 1:** Eine KI kann überzeugend klingen und trotzdem falsch liegen. Man prüft nach.
- **KI 2:** Eine KI lernt aus Beispielen. Fehlen die Korallen, hält sie alles für Plastik.
- **Mission 10:** Das falsche Angebot hat eine KI geschrieben. Adresse, Tausch und zweite Quelle verraten es.
- **Mission 6:** Echte Nachrichten nennen Absender, Datum und Kontakt. Falsche machen Angst und drängen zum Weiterleiten.
- **Mission 7:** Die KI macht einen Vorschlag mit alten Zahlen. Die Gruppe entscheidet und trägt die Verantwortung.
- **KI 4:** Menschen entscheiden, was eine KI darf, und alle Betroffenen reden mit.

In den Missionen 9, 12 und 13 lohnen sich Schleifen, weil ein Roboter denselben Weg mehrmals fährt. In 14 gehören Schleife und Bedingung zusammen.

Geprüft und geborgen wird in Blickrichtung, gebaut auf dem Feld, auf dem der Roboter steht. Leitungen liegen zwischen zwei Feldern: Dort zählt der Blick zum anderen Feld. Karte und Regeln: [regeln.md](regeln.md).
