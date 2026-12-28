# Regelstand

Die Regeln folgen dem Konzept vom 22.12.2026 und den Änderungen nach der Testrunde vom 28.12.2026.
Wo etwas offen war, brauchte der Code eine Annahme. Sie ist hier mit „Annahme“ markiert, damit man sie prüfen und ändern kann.

## Code-Würfel

Sechs Würfel mit je 6 Seiten. Die Belegung steht nur in `js/shared/commands.js`.

| Würfel | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Bewegung (grün) | Vorwärts | Links drehen | Rechts drehen | Zwei Felder | Umdrehen | Zur Basis |
| Aktion (blau) | Prüfen | Scannen | Bergen | Sammeln | Abladen | Retten |
| Was (orange), Annahme | Wasser | Pflanze | Tier | Mensch | Material | Technik |
| Bauen (lila), Zuordnung offen | Reparieren | Baum pflanzen | Leitung bauen | Gebäude | Energie einspeisen | Funksignal |
| Bedingung (rot) | Wenn | Dann | Sonst | Ende | Nicht | Gefunden? (Annahme für „?“) |
| Schleife (gelb) | Ende Schleife | 2× | 3× | 4× | 5× | 6× |

- Aktion und Was bilden zusammen einen Befehl: „Sammeln“ „Material“. Bau-Würfel stehen allein.
- Bedingung: „Wenn“ „Gefunden?“ „Dann“ … „Sonst“ … „Ende“, mit „Nicht“ vor „Gefunden?“ umgekehrt. Gefragt wird nach dem letzten Prüfen oder Scannen.

| Annahme | So ist es gebaut |
| --- | --- |
| Prüfen | dreht den Marker auf dem Feld des Roboters um (im Meer: vom Ufer aus) |
| Scannen | sucht die Umgebung ab, der 12-seitige Würfel legt fest, wo der Fund liegt |
| Bergen | räumt das Hindernis direkt vor dem Roboter. Geröll und Trümmer sind weg, Müll wird zur Ladung. |
| Sammeln, Retten | nehmen etwas vom Feld des Roboters auf, Retten gilt für Menschen und Tiere |
| Pflanze | Saatgut, Nahrung, Heilpflanze, Setzling, Medizin |
| Material | Baumaterial, Rohrstück, Plastik, Müll, Recyclingmaterial, Trümmer, Geröll |
| Technik | Technik, Solarmodul, Elektroschrott, Störungen |

## Energie

| Was | Kosten |
| --- | --- |
| Aktion | 1 |
| Abladen | 0 (Annahme, vorher 1, damit Übergaben im Team nicht bestraft werden) |
| Bauen | 2 |
| Bewegung, Bedingung, Schleife | 0, nur „Zur Basis“ kostet 1 |
| Lösungsvorschlag | 2 (Annahme, einstellbar 1 bis 3), im Tutorial 0. Er gilt für einen Roboter und einen Zug. |

## Teamregeln

Damit nicht ein Roboter alles macht, gilt in jeder Mission mindestens eine davon. Das Spiel zeigt sie bei der Mission an.

| Regel | Missionen |
| --- | --- |
| Wer beim Scannen etwas entdeckt, holt es nicht selbst. | T2, 3, 5, 9 |
| Wer Material bringt, baut nicht selbst damit. Braucht ein Bauwerk mehrere Teile, kommt mindestens 1 Teil von einem anderen. | T4, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 13 |
| Wer etwas abgibt und dafür etwas Neues bekommt, holt das Neue nicht selbst. | 12 |
| Wer eine Stelle prüft, repariert sie nicht. | 15 |
| Wer ein Feld räumt, baut dort nicht. | 17 |
| Jeder Roboter hat einen Anteil: So oft darf er höchstens holen, prüfen, räumen oder bauen. | fast alle |

T1 braucht keine eigene Regel, dort hat jeder Roboter ein eigenes Ziel.

## Ablauf

| Thema | So ist es gebaut | Datei |
| --- | --- | --- |
| Kapitel | eigener Spielstand, Missionen der Reihe nach, am Ende Statistik. Alle Kapitel sind frei wählbar. | `game.js` |
| Tag und Züge | Jeder Roboter führt einmal pro Tag sein Programm aus, einer nach dem anderen, in freier Reihenfolge. | `engine.js` |
| Zurücknehmen | geht nicht. Ein Zug ist gespeichert, sobald er startet. Rückgängig, Neustart einer Mission und „Uhr auf 0“ gibt es nicht mehr. | `game.js` |
| Nacht (Annahme) | Uhr +1 je offener Aufgabe (einstellbar: immer nur +1), +2 Energie je Roboter (höchstens 10). Die Roboter bleiben stehen. | `engine.js` |
| Stromausfall | Uhr sofort +1 | `engine.js` |
| Katastrophen-Uhr | läuft über ein ganzes Kapitel. Um 12 ist das Kapitel verloren und beginnt von vorn. Im Tutorial ist sie aus. Sie löst noch keine Katastrophen aus. | `game.js` |
| Start in Mission 15 bis 17 | neue Basis (K7) oder alte Basis (D6), je Roboter wählbar | `map.js` |

## Annahmen zu einzelnen Missionen

| Aufgabe | So ist es gebaut |
| --- | --- |
| 1.3, 6.2, 10.2 | Das Bauwerk braucht alles Material der Mission, also mehr bei mehr Robotern. |
| 2.3, 3.3, 6.1, 9.2 | „Holt“ ist erfüllt, wenn das Material am Ziel ist. |
| 4.4 | Ernten geht erst mit Saatgut, Gewächshaus und Bewässerung. |
| 6.3, 7.3, 15.1 | Es gibt 1 oder 2 Treffer, die Lage ist zufällig. |
| 7.3 | Im Forst prüft man „Pflanze“, am Ufer „Wasser“. |
| 7.4 | Wasser kommt vom Brunnen (G7). Abladen am gewählten Ort genügt. |
| 8.1 | An 2 Fundstellen liegt Plastik, an 1 eine Koralle. |
| 9.3 | 2 der 3 Abschnitte sind beschädigt. |
| 9.5 | Weitere Bäume: C5, D5, B4, B5 |
| 10.1 | Weitere Trümmer: F10, E10, I10, I9 |
| 12.1 | Weiterer Müll: L5, K9, K10, J6 |
| 12.4 | Müll oder Elektroschrott wird an der Recyclinganlage zu Recyclingmaterial. |
| 15.2 | Weiteres Geröll: J3, I3, H3, L2 |
| 17.1 | Zur Wahl stehen G9, I10, K10 und zusätzlich I9, F9, E10, L10, L2. |
| 17.3 | Baumaterial gibt es am Bauhof (G6) und an der neuen Basis (K7). |

## Noch nicht gebaut

Katastrophen auf der Karte, Cluster aus 4 Feldern mit Leitungen dazwischen, Technologien, persönliche Missionen, Mehrspieler, 3D-Karte.
