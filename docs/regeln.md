# Regelstand

Die Regeln folgen dem Konzept vom 22.12.2026 und den Änderungen vom 28., 29. und 30.12.2026.
Wo etwas offen war, brauchte der Code eine Annahme. Sie ist hier mit „Annahme“ markiert, damit man sie prüfen und ändern kann.

## Code-Würfel

Sechs Würfel mit je 6 Seiten. Die Belegung steht nur in `js/shared/commands.js`.

| Würfel | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Bewegung (grün) | Vorwärts | Links drehen | Rechts drehen | Zwei Felder | Umdrehen | Zur Basis |
| Aktion (blau) | Prüfen | Scannen | Bergen | Sammeln | Abladen | Retten |
| Was (orange), Annahme | Wasser | Pflanze | Tier | Mensch | Material | Technik |
| Bauen (lila), Zuordnung offen | Reparieren | Baum pflanzen | Leitung bauen | Gebäude | Herstellen | Funksignal |
| Bedingung (rot) | Wenn | Dann | Sonst | Ende | Nicht | Gefunden? (Annahme für „?“) |
| Schleife (gelb) | Ende Schleife | 2× | 3× | 4× | 5× | 6× |

- Aktion und Was bilden zusammen einen Befehl: „Sammeln“ „Material“. Bau-Würfel stehen allein.
- Bedingung: „Wenn“ „Gefunden?“ „Dann“ … „Sonst“ … „Ende“, mit „Nicht“ vor „Gefunden?“ umgekehrt. Gefragt wird nach dem letzten Prüfen oder Scannen.

| Annahme | So ist es gebaut |
| --- | --- |
| Prüfen | dreht den Marker um, der direkt vor dem Roboter liegt (Feld oder Leitung) |
| Scannen | sucht die Umgebung ab, der 12-seitige Würfel legt fest, wo der Fund liegt |
| Bauen, Reparieren | wirken auf das Feld oder die Leitung direkt vor dem Roboter. Passt beides, zählt die Leitung zuerst. |
| Herstellen | macht aus Vorhandenem etwas Neues, zum Beispiel Medizin aus Heilpflanzen (11) oder einen Filter aus Technik (8). „Reparieren“ gilt nur für Kaputtes. |
| Funksignal | geht vor dem Ort und auf dem Ort selbst |
| Bergen | räumt das Hindernis direkt vor dem Roboter. Geröll und Trümmer sind weg, Müll wird zur Ladung. |
| Sammeln, Retten | nehmen etwas vom Feld des Roboters auf, Retten gilt für Menschen und Tiere |
| Pflanze | Saatgut, Nahrung, Heilpflanze, Setzling, Medizin |
| Material | Baumaterial, Rohrstück, Plastik, Müll, Recyclingmaterial, Trümmer, Geröll |
| Technik | Technik, Solarmodul, Elektroschrott, Störungen |

## Karte: Cluster, Leitungen, Blickrichtung

Alles dazu steht in `js/shared/map.js`.

- **Cluster:** Je 2 × 2 Felder gehören zusammen, die Karte hat 6 × 6 Cluster. A1, B1, A2 und B2 sind das erste.
- **Gemeinsam besser:** Die 4 Felder eines Clusters ändern ihren Zustand immer zusammen: zerstört, im Aufbau, aufgeblüht.
  Welche Missionen ein Cluster verbessern, steht dort bei `missions` (Annahme, Tabelle unten). Sichtbar wird es, sobald die Mission geschafft ist.
- **Leitungen:** Zwischen allen Feldern ist ein Abstand von einem Viertel der Feldbreite (2 cm und 0,5 cm auf dem Brett).
  Dort liegen Wasser (blau) und Strom (gelb). Ein Stück heißt nach seinen beiden Feldern, zum Beispiel `E4|F4`. Gestrichelt heißt außer Betrieb.
  Roboter fahren über Leitungen hinweg. Wo sie auf der Karte verlaufen, ist eine Annahme.
- **Blickrichtung:** Prüfen, Bergen und Bauen wirken nach vorn. Sammeln, Retten, Abladen und Scannen gehören zu dem Feld, auf dem der Roboter steht.
- **Hindernisse:** Auf oder neben einem verschütteten Feld lässt sich nichts prüfen oder bauen, erst muss es geräumt sein.
- **Material für eine Leitung** liegt auf einem der beiden Felder daneben.

| Cluster | besser nach Mission |
| --- | --- |
| Bergquelle | 16 |
| Schutzgebiet | 9 |
| Forst und Wasserleitung | 2, 7 |
| Brücke | 7 |
| Bergstation | 7 |
| Rebellen | 15, 16 |
| Forschung | 6 |
| Fabrik und Gärten | 1, 4 |
| Arbeiter und Bauhof | 1, 4 |
| Container-Kolonie | 11, 13 |
| Schule | 6 |
| Krankenhaus | 11 |
| Solar und Vorräte | 3 |
| Flüchtlinge und Brunnen | 2, 5 |
| Hafen der neuen Stadt | 10 |
| Neue Basis und Markt | 12, 13 |
| Sendemast und Kläranlage | 6, 8 |
| Recycling | 8 |
| Ödland | 17 |
| Handelshafen | 10 |
| Ruinen | 17 |
| Wüste und Alte Stadt | 14, 17 |
| Meer | 8 |

Bauernhof, Alte Basis, Wasserkraft und die übrigen Berge verändern sich nicht.

## Energie

| Was | Kosten |
| --- | --- |
| Aktion | 1 |
| Abladen | 0 (Annahme, vorher 1, damit Übergaben im Team nicht bestraft werden) |
| Bauen | 2 |
| Bewegung, Bedingung, Schleife | 0, nur „Zur Basis“ kostet 1 |
| Lösungsvorschlag | der erste 2, der zweite 3, ab dem dritten 4 (Annahme, einstellbar), im Tutorial 0. Er gilt für einen Roboter und einen Zug. |

Beim Lösungsvorschlag zählen die Vorschläge der ganzen Gruppe in dieser Mission. In der nächsten Mission beginnt der Preis wieder bei 2.
Die Obergrenze gibt es, weil große Gruppen sonst bald keinen Vorschlag mehr bezahlen können.

## Charaktere

Jede Figur hat eine Aktion und einen Bau-Würfel ohne Energiekosten, drei bewegen sich außerdem besonders (Zuordnung: Annahme, `heroes.js`).

| Figur | Aktion kostenlos | Bau kostenlos | Bewegung |
| --- | --- | --- | --- |
| Kim | Scannen | Funksignal | fliegt über Hindernisse, Wasser und Berge |
| Louis | Prüfen | Leitung bauen | |
| Maisel | Technik sammeln | Reparieren | |
| Ruslan | Bergen | Gebäude | |
| Sally | Retten | Baum pflanzen | klettert über Berge |
| Thabo | Wasser sammeln | Herstellen | surft über Wasser |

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

Alle Teamregeln gelten nur für einen Tag. Nach „Tag beenden“ darf jeder Roboter wieder alles, auch die Anteile beginnen von vorn.

T1 braucht keine eigene Regel, dort hat jeder Roboter ein eigenes Ziel.

## Ablauf

| Thema | So ist es gebaut | Datei |
| --- | --- | --- |
| Kapitel | eigener Spielstand, Missionen der Reihe nach, am Ende Statistik. Alle Kapitel sind frei wählbar. | `game.js` |
| Tutorial | wird vor jedem Kapitel angeboten, mit den Würfeln, die dort neu sind: vor 1 T1 bis T4, vor 2 T5, vor 3 T6, vor 4 T5 und T6 zum Auffrischen (Annahme). | `missions.js` |
| Zahl der Roboter | gilt für alle Kapitel, die neu beginnen, und bleibt gespeichert. | `game.js` |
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
| 2.2, 2.4 | Die Lecks liegen in der Leitung zwischen E4 und F4 und zwischen E5 und F5. |
| 4.3 | Die Bewässerung liegt zwischen F4 und F5. |
| 10.3 | Stromleitung zwischen G9 und G10 und zwischen H9 und H10 |
| 13.3 | Wasserleitung zwischen J6 und J7 und zwischen K6 und K7 |
| 15.3 | Stromleitung zwischen K5 und L5 und zwischen K4 und L4 |
| 2.3, 3.3, 6.1, 9.2 | „Holt“ ist erfüllt, wenn das Material am Ziel ist. |
| 4.4 | Ernten geht erst mit Saatgut, Gewächshaus und Bewässerung. |
| 6.3, 7.3, 15.1 | Es gibt 1 oder 2 Treffer, die Lage ist zufällig. |
| 7.3 | Im Forst prüft man „Pflanze“, am Ufer „Wasser“. |
| 7.4 | Wasser kommt vom Brunnen (G7). Abladen am gewählten Ort genügt. |
| 8.1 | An 2 Fundstellen liegt Plastik, an 1 eine Koralle. |
| 9.3 | 2 der 3 Abschnitte sind beschädigt. Ein Deich entsteht mit „Gebäude“. |
| 9.5 | Weitere Bäume: C5, D5, B4, B5 |
| 10.1 | Weitere Trümmer: F10, E10, I10, I9 |
| 12.1 | Weiterer Müll: L5, K9, K10, J6 |
| 12.4 | Müll oder Elektroschrott wird an der Recyclinganlage zu Recyclingmaterial. |
| 15.2 | Weiteres Geröll: J3, I3, H3, L2 |
| 16.3 | Der Strom kommt mit „Leitung bauen“ ins Lager. |
| 17.1 | Zur Wahl stehen G9, I10, K10 und zusätzlich I9, F9, E10, L10, L2. |
| 17.3 | Baumaterial gibt es am Bauhof (G6) und an der neuen Basis (K7). |

## Noch nicht gebaut

Katastrophen auf der Karte, drehbare Cluster, Technologien, persönliche Missionen, Mehrspieler, 3D-Karte.
