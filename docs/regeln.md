# Regelstand

Die Regeln folgen dem Konzept vom 22.12.2026. Wo das Konzept etwas offen lässt, brauchte der Code eine Annahme.
Diese Annahmen stehen hier, damit man sie beim Testen prüfen und ändern kann.

## Annahmen zum Ablauf

| Thema | So ist es gebaut | Datei |
| --- | --- | --- |
| Tag und Züge | Jeder Roboter führt einmal pro Tag sein Programm aus, einer nach dem anderen, in freier Reihenfolge. Er sieht dabei, was die anderen getan haben. | `engine.js` |
| Nacht | Sind Aufgaben offen: Uhr +1 je offener Aufgabe, +2 Energie je Roboter (höchstens 10). Die Roboter bleiben stehen. | `engine.js` |
| Stromausfall | Uhr sofort +1. Offene Aufgaben zählen in der Nacht zusätzlich. | `engine.js` |
| Katastrophen-Uhr | läuft über ein ganzes Kapitel, neues Kapitel beginnt bei 0. Sie löst noch keine Katastrophen aus. | `game.js` |
| Energie | Jede Mission beginnt mit voller Startenergie. | `engine.js` |
| Mehrere Roboter auf einem Feld | erlaubt | `engine.js` |
| Start in Kapitel 4 | neue Basis (K7) oder alte Basis (D6), je Roboter wählbar | `map.js` |

## Annahmen zu den Würfeln

| Thema | So ist es gebaut |
| --- | --- |
| Sammeln 3.2 Pflanze | Saatgut, Nahrung, Heilpflanze, Setzling |
| Sammeln 3.3 Metall | Baumaterial, Rohrstück, Solarmodul, Technik |
| Sammeln 3.4 Gegenstand | Geröll, Trümmer, Müll, Elektroschrott, Plastik, Recyclingmaterial, Medizin |
| Hindernisse | liegen auf dem Feld vor dem Roboter. Geröll und Trümmer sind danach weg, Müll wird zur Ladung. |
| Scannen beim Prüfen | gilt für das Feld, auf dem der Roboter steht (im Meer: vom Ufer aus) |
| Scan-Seite | Störung und Gefahr: Energie. Plastik, Uferschaden, Elektroschrott, Spuren: Material. |
| Bedingung | „Wenn gefunden“, „Sonst“, „Ende Wenn“. Gefragt wird nach dem letzten Scan. |
| Schleife | „Wiederholen“ mit 2 bis 6 Durchläufen, „Ende Schleife“ |
| Medizin herstellen | Bauen 4.1 Reparieren |
| Erst scannen, dann sammeln | gilt nur für Marker. An festen Orten wie Bauhof oder Fabrik geht Sammeln ohne Scan. |

## Annahmen zu einzelnen Missionen

| Aufgabe | So ist es gebaut |
| --- | --- |
| 1.3, 6.2, 10.2 | Das Bauwerk braucht alles Material der Mission, also mehr bei mehr Robotern. |
| 2.3, 3.3, 6.1, 9.2 | „Holt“ ist erfüllt, wenn das Material am Ziel ist. |
| 4.4 | Ernten geht erst mit Saatgut, Gewächshaus und Bewässerung. |
| 6.3, 7.3, 15.1 | Es gibt 1 oder 2 Treffer, die Lage ist zufällig. |
| 7.4 | Wasser kommt vom Brunnen (G7). Abladen am gewählten Ort genügt. |
| 8.1 | An 2 Fundstellen liegt Plastik, an 1 eine Koralle. |
| 9.3 | 2 der 3 Abschnitte sind beschädigt. |
| 9.5 | Weitere Bäume: C5, D5, B4, B5 |
| 10.1 | Weitere Trümmer: F10, E10, I10, I9 |
| 12.1 | Weiterer Müll: L5, K9, K10, J6 |
| 12.4 | Müll oder Elektroschrott wird an der Recyclinganlage zu Recyclingmaterial. |
| 13.1 | Setzlinge, die direkt vom Schiff gepflanzt werden, zählen als gebracht. |
| 15.2 | Weiteres Geröll: J3, I3, H3, L2 |
| 17.1 | Zur Wahl stehen G9, I10, K10 und zusätzlich I9, F9, E10, L10, L2. |
| 17.3 | Baumaterial gibt es am Bauhof (G6) und an der neuen Basis (K7). |

## Noch nicht gebaut

Katastrophen auf der Karte, Technologien, persönliche Missionen, Mehrspieler, 3D-Karte.
