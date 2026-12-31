# Regelstand

Die Regeln folgen dem Konzept vom 22.12.2026 und den Änderungen vom 28., 29. und 30.12.2026. Die Karte ist seit dem 30.12.2026 neu.
Wo etwas offen war, brauchte der Code eine Annahme. Sie ist hier mit „Annahme“ markiert, damit man sie prüfen und ändern kann.

## Code-Würfel

Sechs Würfel mit je 6 Seiten. Die Belegung steht nur in `js/shared/commands.js`.

| Würfel | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Bewegung (grün) | Vorwärts | Links drehen | Rechts drehen | Zwei Felder | Umdrehen | Zur Basis |
| Aktion (blau) | Prüfen | Scannen | Bergen | Sammeln | Abladen | Retten |
| Was (orange), Annahme | Wasser | Pflanze | Tier | Mensch | Material | Technik |
| Bauen (lila), Zuordnung offen | Reparieren | Herstellen | Leitung bauen | Gebäude | Baum pflanzen | Funksignal |
| Bedingung (rot) | Wenn | Gefunden? (Annahme für „?“) | Nicht | Dann | Sonst | Ende |
| Schleife (gelb) | Ende Schleife | 2× | 3× | 4× | 5× | 6× |

- Aktion und Was bilden zusammen einen Befehl: „Sammeln“ „Material“. Bau-Würfel stehen allein.
- Bedingung: `Wenn ( Prüfen Technik Gefunden? ) Dann [ Reparieren ] Ende`, in Scratch „falls <Technik gefunden?>, dann [repariere]“.
  Mit allem: `Wenn ( Prüfen Technik Gefunden? Nicht ) Dann [ … ] Sonst [ … ] Ende`. Statt „Prüfen“ geht auch „Scannen“. „Nicht“ steht hinter „Gefunden?“ und dreht die Frage um.
  „Wenn“ öffnet die Klammer der Frage, „Gefunden?“ oder „Nicht“ schließt sie. „Dann“ und „Sonst“ öffnen ihren Teil, „Sonst“ oder „Ende“ schließt ihn.
  Steht vor „Gefunden?“ kein Prüfen oder Scannen, zählt das letzte davor. So laufen auch ältere Programme noch.
- Schleife: `3× wiederholen [ … ] Ende Schleife`. Das Programmierraster zeigt alle Klammern an.

| Annahme | So ist es gebaut |
| --- | --- |
| Prüfen | dreht den Marker um, der direkt vor dem Roboter liegt (Feld oder Leitung) |
| Scannen | sucht die Umgebung ab, der 12-seitige Würfel legt fest, wo der Fund liegt |
| Alle Bau-Würfel | wirken auf das Feld, auf dem der Roboter steht |
| Leitungen und Tore bauen und reparieren | Sie liegen zwischen zwei Feldern. Der Roboter steht auf einem davon und schaut zum anderen, das geht von beiden Seiten. |
| Bauen, wo niemand stehen kann | Auf Fluss, Meer und der kaputten Brücke (E2) baut der Roboter vom Feld davor und schaut hin. Das gilt in 7, 5 (Windrad C6) und KI 2. |
| Herstellen | macht aus Vorhandenem etwas Neues, zum Beispiel Medizin aus Heilpflanzen (11), einen Filter aus Technik (8) oder ein KI-Modell aus Beispielen (KI 2). „Reparieren“ gilt nur für Kaputtes. |
| Bergen | räumt das Hindernis direkt vor dem Roboter. Geröll ist weg, Müll wird zur Ladung. Aus manchen Trümmern wird Baumaterial (4 und 10), was nicht in den Roboter passt, bleibt dort liegen. |
| Sammeln, Retten | nehmen etwas vom Feld des Roboters auf, Retten gilt für Menschen und Tiere |
| Pflanze | Saatgut, Nahrung, Heilpflanze, Setzling, Medizin, Pflanzenreste |
| Material | Baumaterial, Rohrstück, Plastik, Müll, Recyclingmaterial, Trümmer, Geröll |
| Technik | Technik, Solarmodul, Elektroschrott, Störungen |

## Karte: Stadtmauer, Cluster, Leitungen, Blickrichtung

Alles dazu steht in `js/shared/map.js`.

- **Größe:** 10 × 6 Felder (A1 bis J6), davon sind am Anfang nur A bis F zu sehen. Ab Mission 9 kommen G und H dazu, ab Mission 11 I und J.
- **Stadtmauer:** Der Stadtkern (C3, D3, C4, D4) ist ummauert. Hinein und hinaus geht es nur durch das West-Tor (zwischen B4 und C4) und das Ost-Tor
  (zwischen D4 und E4). Durch die Mauer kann man auch nicht prüfen, bergen oder bauen, und wegen der Schutzkuppel fliegt auch Kim nicht darüber.
  Wer ein Tor versetzen will, ändert nur die Zeile `city`.
- **Tore:** Sie öffnen sich nur für Roboter. Trägt ein Roboter einen Menschen oder ein Tier, kommt er nicht hindurch und muss außen um die Stadt herum,
  auch „Zur Basis“ geht dann nicht. Das gilt in T2, 4 und 9. Nach KI 4 stehen die Tore allen offen (`openAfter` in der Zeile `city`).
- **Wege:** Zur Bergseite (E1, F1, F2, G1) kommt man nur über die Brücke (E2, ab Mission 7), in die neue Stadt nur mit der Bahn über G4 (nach Mission 10).
- **Vorrat:** Ladung lässt sich im Forschungszentrum (D4) und in der neuen Basis (H4) in den Gruppenvorrat legen.
- **Funde:** Was man beim Scannen findet, liegt nie hinter der Mauer.
- **Cluster:** Je 2 × 2 Felder gehören zusammen, die Karte hat 5 × 3 Cluster. A1, B1, A2 und B2 sind das erste.
- **Gemeinsam besser:** Die 4 Felder eines Clusters ändern ihren Zustand immer zusammen: kaputt (Risse, trübe Farben), repariert (aufgeräumt), super grün (Pflanzen und Tiere).
  Nach der ersten Mission in der Tabelle ist ein Cluster repariert, nach der letzten super grün. Steht dort nur eine Mission, wird es gleich super grün.
  Farben und Bilder stehen in `js/ui/world-look.js` und passen zu den gedruckten Cluster-Karten.
  Welche Missionen ein Cluster verbessern, steht dort bei `missions` (Annahme, Tabelle unten). Sichtbar wird es, sobald die Mission geschafft ist.
- **Leitungen:** Zwischen allen Feldern ist ein Abstand von einem Viertel der Feldbreite (2 cm und 0,5 cm auf dem Brett).
  Dort liegen Wasser (blau) und Strom (gelb). Ein Stück heißt nach seinen beiden Feldern, zum Beispiel `C2|D2`. Gestrichelt heißt außer Betrieb.
  Roboter fahren über Leitungen hinweg. Wo sie auf der Karte verlaufen, ist eine Annahme.
- **Blickrichtung:** Nur Prüfen und Bergen wirken nach vorn. Bauen, Sammeln, Retten, Abladen und Scannen gehören zu dem Feld, auf dem der Roboter steht.
- **Hindernisse:** Auf oder neben einem verschütteten Feld lässt sich nichts prüfen oder bauen, erst muss es geräumt sein.
- **Material für eine Leitung** liegt auf einem der beiden Felder daneben.

| Cluster | Felder | besser nach Mission |
| --- | --- | --- |
| Fabrik und Arbeiter | A1 bis B2 | 1, 3 |
| Quelle und Forst | C1 bis D2 | 2, 9 |
| Brücke und Bergstation | E1 bis F2 | 7, 9 |
| Stausee | G1 bis H2 | 9, 17 |
| Rebellen | I1 bis J2 | 14, 16 |
| Gärten, Schule und Sendemast | A3 bis B4 | 3, 6 |
| Sichere Stadt | C3 bis D4 | immer super grün |
| Flüchtlinge | E3 bis F4 | 4, 15 |
| Kolonie und neue Basis | G3 bis H4 | 11, 13 |
| Marktplatz und Lager | I3 bis J4 | 13, 15 |
| Solaranlage und Biogasanlage | A5 bis B6 | 5, 8 |
| Recycling und Kläranlage | C5 bis D6 | 5, 8 |
| Ödland und Alte Stadt | E5 bis F6 | 9, 10, 17 |
| Hafen der neuen Stadt | G5 bis H6 | 11, 13 |
| Wüste | I5 bis J6 | 12, 17 |

Die drei KI-Missionen verändern kein Cluster (Annahme).

## Mengen und Würfel-Grenze

- **Mengen:** Jede Mission legt für 2, 3, 4, 5 und 6 Roboter fest, wie viel zu tun ist (`amounts` in der Missionsdatei). Mit mehr Robotern wachsen mehrere Aufgaben gleichmäßig.
- **Würfel-Grenze:** In Kapitel 3 und 4 passen höchstens 28 Würfel in ein Programm (`maxDice` beim Kapitel in `missions.js`), in Kapitel 1 und 2 und in den Tutorials gibt es keine Grenze. Gemessen mit 3 bis 6 Robotern: Jede Mission bleibt lösbar, Schleifen helfen dabei.
  Unter „Einstellungen“ lässt sich stattdessen „keine Grenze“ oder eine feste Zahl wählen.

## Energie

| Was | Kosten |
| --- | --- |
| Aktion | 1 |
| Abladen | 0 (Annahme, vorher 1, damit Übergaben im Team nicht bestraft werden) |
| Bauen | 2 |
| Bewegung, Bedingung, Schleife | 0, nur „Zur Basis“ kostet 1 |
| Lösungsvorschlag | der erste 2, ab dem zweiten 3 (Annahme, einstellbar), im Tutorial 0. Er gilt für einen Roboter und einen Zug. |

Beim Lösungsvorschlag zählen die Vorschläge der ganzen Gruppe in dieser Mission. In der nächsten Mission beginnt der Preis wieder bei 2.
Die Obergrenze gibt es, weil große Gruppen sonst bald keinen Vorschlag mehr bezahlen können.

**Nur mit Vorschlägen dauert jede Mission genau einen Tag länger:** Die Stadt-KI plant vorsichtig und lässt am ersten Tag einen Rest übrig (`holdsBack` in `planner.js`).
Sobald an diesem Tag jemand selbst geplant hat, hält sie sich nicht mehr zurück. Im Tutorial gilt das nicht. `tests/hints.test.js` prüft es für alle 20 Missionen mit 3 bis 6 Robotern.

**Energie für gesparte Würfel (Annahme):** Je 10 Würfel, die ein Roboter an einem Tag mit Schleifen spart, bekommt er am nächsten Tag 1 Energie mehr, höchstens 2 (`dicePerEnergy` und `maxBonus` in `rules.js`).
Ist die Mission geschafft, gilt es für die nächste Mission im Kapitel. Mehr als 10 Energie hat kein Roboter. Es zählen nur Durchläufe, in denen etwas geschafft wurde, und an Tagen mit Lösungsvorschlag gibt es nichts.
Am Ende einer Mission zeigt das Spiel, wie viele Würfel die Schleifen und wie viel Energie die Bedingungen gespart haben.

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
| Wer beim Scannen etwas entdeckt, holt es nicht selbst. | T2, 4, 5, 9 |
| Wer Material bringt, baut nicht selbst damit. Braucht ein Bauwerk mehrere Teile, kommt mindestens 1 Teil von einem anderen. | T4, 1 bis 11, 13, KI 1, KI 2, KI 4 |
| Jeder Roboter führt höchstens 1 Gespräch. | 14 |
| Wer ein Feld räumt, baut dort nicht. | 17 |
| Jeder Roboter hat einen Anteil: So oft darf er höchstens holen, prüfen, räumen oder bauen. | T2 bis T6, 1 bis 8, KI 1, KI 2. Ab Mission 9 darf ein Roboter gleiche Wege in einer Schleife übernehmen. |

Alle Teamregeln gelten nur für einen Tag. Nach „Tag beenden“ darf jeder Roboter wieder alles, auch die Anteile beginnen von vorn.

T1, T7 und 12 brauchen keine eigene Regel: In T1 und T7 hat jeder Roboter ein eigenes Ziel oder einen eigenen Weg, 12 ist für einen allein zu viel.

## Ablauf

| Thema | So ist es gebaut | Datei |
| --- | --- | --- |
| Kapitel | eigener Spielstand, Missionen der Reihe nach, am Ende Statistik. Alle Kapitel sind frei wählbar. | `game.js` |
| Tutorial | wird vor jedem Kapitel angeboten, mit den Würfeln, die dort neu sind: vor 1 T1 bis T4, vor 2 T5, vor 3 T6, vor 4 T7, das Schleife und Bedingung verbindet. | `missions.js` |
| Zahl der Roboter | 3 bis 6. Wer wieder mit 2 spielen will, trägt bei `minRobots` in `rules.js` eine 2 ein, die Mengen dafür sind noch da. Die Zahl gilt für alle Kapitel, die neu beginnen, und bleibt gespeichert. | `game.js` |
| Tag und Züge | Jeder Roboter führt einmal pro Tag sein Programm aus, einer nach dem anderen, in freier Reihenfolge. | `engine.js` |
| Zurücksetzen | nur das ganze Spiel, unter „Einstellungen“ und mit Rückfrage. Einzelne Missionen lassen sich nicht zurücksetzen, damit die Uhr zählt. | `settings-view.js` |
| Zurücknehmen | geht nicht. Ein Zug ist gespeichert, sobald er startet. Rückgängig, Neustart einer Mission und „Uhr auf 0“ gibt es nicht mehr. | `game.js` |
| Nacht (Annahme) | Uhr +1 je offener Aufgabe (einstellbar: immer nur +1), +2 Energie je Roboter (höchstens 10). Die Roboter bleiben stehen. | `engine.js` |
| Stromausfall | Uhr sofort +1 | `engine.js` |
| Katastrophen-Uhr | läuft über ein ganzes Kapitel. Um 12 ist das Kapitel verloren und beginnt von vorn. Im Tutorial ist sie aus. | `game.js` |
| Katastrophen (Vorschlag) | bei 3, 6 und 9 Uhr, siehe unten | `disasters.js` |
| Start | Basis C4, ab Mission 11 neue Basis H4, in Kapitel 4 je Roboter wählbar | `map.js` |

## Katastrophen

Erreicht oder überspringt die Uhr 3, 6 oder 9, kommt am nächsten Morgen die Katastrophe. Sie dauert einen Tag. Alle Werte stehen in `js/shared/disasters.js`.
Dass sie bei 3, 6 und 9 kommen und immer schwerer werden, ist von Annika. Was sie genau bewirken, ist ein Vorschlag nach den Ereigniskarten.

| Uhr | Katastrophe | Wirkung |
| --- | --- | --- |
| 3 (leicht) | 🔥 Hitzewelle | Ein Buschfeuer sperrt 1 Feld. |
| 6 (mittel) | 🌊 Starkregen | Hochwasser sperrt 2 Felder am Wasser, zuerst im Überschwemmungsgebiet (Zeile 5). |
| 9 (schwer) | 🌪️ Wirbelsturm | Er sperrt 2 Felder, und jeder Roboter verliert 2 Energie. |

- Auf einem gesperrten Feld hält niemand an (Annika, 31.12.2026). Kim fliegt mit „Zwei Felder“ darüber, Thabo surft so über Hochwasser. Das Feld dahinter muss frei sein,
  zwei gesperrte Felder hintereinander sind also für alle zu. Für Kims Flug über Hindernisse, Wasser und Berge gilt das nicht (Annahme).
- Springt die Uhr über mehrere Katastrophen, kommt nur die schwerste.
- Ist die Mission vorher zu Ende, trifft die Katastrophe den ersten Tag der nächsten Mission im Kapitel. Das Ergebnis-Fenster kündigt sie an.
- Gesperrt werden nur Felder, die die Mission nicht braucht. Alle anderen bleiben erreichbar, auch mit einem Menschen oder Tier an Bord.
  Startfelder, Felder mit Robotern und die sichere Stadt trifft es nie. Ist in Zeile 5 deshalb nichts frei, steigt das Wasser am Fluss.
- `tests/disasters.test.js` prüft alle 20 Missionen mit 3 bis 6 Robotern: Mit Katastrophe am ersten Tag sind sie in höchstens 2 Tagen lösbar.
- Unter „Einstellungen“ lässt sich eine Mission mit einer Katastrophe testen.

## Annahmen zu einzelnen Missionen

| Aufgabe | So ist es gebaut |
| --- | --- |
| T2 | Die Tiere kommen auf die Wiese (E3), nicht in die sichere Stadt. |
| 1.1 | Weitere Trümmer: A1, B1 |
| 1.2 | Baumaterial kommt aus der Recyclinganlage (C5). Der Bauhof (C2) öffnet erst nach Mission 1. |
| 2.2, 2.4 | Die Lecks liegen in der Leitung zwischen C2 und D2 und zwischen C1 und D1. Weiteres Geröll: C1, B1 |
| 2.5, 3, 7 | Wasser schöpft man an der Quelle (D1) vom Ufer aus, auf C1 oder D2. |
| 3 | Ernten geht erst mit Saatgut, Wasser, Gewächshaus und Bewässerung. |
| T7 | Die Lampen stehen in den Abständen zwischen den Feldern eines Weges. Auf jedem Weg sind 1 oder 2 von 3 kaputt, ab 5 Robotern immer 1. Die Karte sieht aus wie nach Mission 13. |
| T3, 3.4, 4 | Draußen gibt es am Anfang kein Rationslager. E4 ist bis Mission 4 eine Wiese, danach steht dort eins. T3 holt die Nahrung deshalb aus C3, und die Ernte aus Mission 3 geht ins Flüchtlings-Lager (F4). |
| 4.1 | Gesucht wird von der Wiese (E4) aus. |
| 5.4 | Die Stromleitung liegt zwischen A4 und A5 und zwischen B4 und B5, ein Stück davon ist defekt. |
| 5.5 | Bis die Biogasanlage steht, heißt A5 „Kompostplatz“. |
| 6.3, 7 | Es gibt 1 oder 2 Treffer, die Lage ist zufällig. |
| 7 | Feuer (Wasser nach B2) und Hochwasser (Material nach F4) werden beide gelöst, die Gruppe entscheidet die Reihenfolge. |
| 6.5 | Zwei Nachrichten kommen an, die Reihenfolge ist zufällig. Eine falsche Wahl kostet nichts, die Gruppe prüft noch einmal. |
| 9 | Gesucht wird auf E5, B5 und B2. |
| 10 | Baumaterial und Technik kommen aus der Recyclinganlage (C5), damit die Wege kurz sind. Stromleitung zwischen E4 und E5, F4 und F5 und weiteren Feldern |
| 12 | Die Marktstraße (J4, J3, J2) ist zum Erproben der Schleifen da: Ein Roboter räumt alle drei Felder und baut dort drei Marktstände, allein oder zu zweit. Müll lässt sich auf I5 schon abladen, bevor die Recyclinganlage steht. |
| 14 | Vier Strommasten im Abstand zwischen den Spalten I und J (Zeile 5 bis 2) für Schleife und Bedingung, von beiden Seiten. Dazu je 3 Laternen zwischen H und I und ab 4 Robotern auch zwischen G und H (Zeile 5 bis 3). In jeder Reihe sind 1 oder 2 defekt, ab 5 Robotern immer 1. Die Lage wechselt bei jedem Start. |
| 9 | Das Baumaterial für die Deiche kommt aus der Recyclinganlage (C5) und wird für beide Deiche auf D5 abgelegt. Gleiche Fuhren hintereinander gehen mit einer Schleife. |
| 11, 13 | Wasser und Setzlinge kommen von H5. Dort ist bis Mission 11 eine Baustelle, dann steht der Hafen der neuen Stadt. |
| 15 | Das Lager I4 ist schon voll. Der Plan der Stadt-KI schickt trotzdem Nahrung dorthin, die Gruppe trägt dort 0 ein. |
| 12.4, 12.5 | Elektroschrott wird an der Recyclinganlage zu Recyclingmaterial. |
| KI 1 | Die Gruppe sieht die Antworten der KI von Anfang an. 1 davon ist falsch, ab 5 Robotern sind es 2. |
| KI 2 | Korallen werden nur geprüft (fotografiert). Getestet wird bei C6, F3 und D1. |
| KI 4 | Mindestens 3 von 6 Regeln wählen und begründen. Zwei davon widersprechen dem, was die Menschen gesagt haben. |

## Noch nicht gebaut

Weitere Ereigniskarten (Chancen und Wendungen), drehbare Cluster, Technologien, persönliche Missionen, Mehrspieler, 3D-Karte.
