# DisasterWorld Web

Web-Version des Informatik-Lernspiels **DisasterWorld**: Code-Würfel ins Raster legen, Programm ausführen,
und der Roboter fährt Schritt für Schritt über die Weltkarte. Jede Mission gehört zu einem der 17 UN-Nachhaltigkeitsziele.

**Online spielen:** [akingstone.github.io/DisasterWorldWeb](https://akingstone.github.io/DisasterWorldWeb/)

Die iPad-Version zum Brettspiel liegt im Repository `DisasterWorldAR`.

**Stand:** Alle 20 Missionen in 4 Kapiteln und 7 Tutorials sind in 2D spielbar, mit 3 bis 6 Robotern, die eine Person nacheinander steuert.
Später kommen Mehrspieler mit Lobby, 3D-Karte und AR dazu. Missionsplan: [docs/missionen.md](docs/missionen.md),
Regeln und Annahmen im Code: [docs/regeln.md](docs/regeln.md).

## Starten

Online über den Link oben oder ohne Internet: `index.html` doppelklicken. Es braucht keine Installation.

## Testen in Runden

- Vor dem ersten Spiel wählt die Gruppe auf der **Startseite** 3 bis 6 Charaktere. Das Team bleibt gespeichert und gilt für alle Kapitel, die neu beginnen.
  Zurück zur Auswahl geht es unter **Kapitel** mit „Charaktere wählen“.
- Unter **Kapitel** ein Kapitel wählen. Jedes Kapitel hat einen eigenen Spielstand und endet mit einer Statistik.
- Vor jedem Kapitel fragt das Spiel, ob ihr das passende **Tutorial** spielen möchtet.
- Oben stehen Karte und Mission, darunter Programmierraster und Code-Würfel. Roboter-Status und Protokoll stehen unter der Karte.
- Eine Mauer umgibt die sichere Stadt. Hinein und hinaus geht es nur durch die beiden grünen Tore. Mit einem Menschen oder Tier an Bord geht es außen herum.
- Prüfen und Bergen wirken auf das Feld oder die Leitung direkt vor dem Roboter (auf der Karte gelb), Bau-Würfel auf das Feld, auf dem er steht. Leitungen zwischen zwei Feldern baut und repariert er mit Blick zum anderen Feld.
- Code-Würfel von rechts ins Programmierraster ziehen oder antippen.
- Bei 3, 6 und 9 Uhr löst die **Katastrophen-Uhr** eine Katastrophe aus. Sie sperrt einen Tag lang Felder. Unter **Einstellungen** lässt sich das mit jeder Mission direkt testen.
- Züge lassen sich nicht zurücknehmen, damit die Katastrophen-Uhr zählt.
- **Lösungsvorschlag** legt ein mögliches Programm für den gewählten Roboter ins Raster und kostet ihn 3 Energie.
  Folgen alle nur den Vorschlägen, dauert die Mission einen Tag länger.
- Neue Missionen werden vorgelesen. Das lässt sich unter **Einstellungen** abschalten.
- Unter **Einstellungen** lässt sich jede Mission einzeln testen, ohne dass es für ein Kapitel zählt. Dort stehen auch die Regeln
  zum Umstellen. Sie gelten, sobald ein Kapitel neu beginnt. Ganz unten setzt **Spiel zurücksetzen** alles auf Anfang und führt zur Startseite.

## Bilder und Biografien der Charaktere

- **Bilder:** liegen in `images/heroes/`, zum Beispiel `kim.jpg` (Porträt) und `kim-robot.jpg` (Roboter). Eigene Bilder quadratisch, am besten 600 × 600 Pixel, unter demselben Namen speichern. Die jetzigen sind vorläufig.
- **Biografien:** in `js/shared/biographies.js` zwischen die Anführungszeichen schreiben.
- **Intro:** Die drei Szenen-Texte stehen in `js/ui/start-view.js`. Sie sind ein Platzhalter für das Video.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst: Programmierraster, Karte, Würfel, Dialoge |
| `css/` | Gestaltung |
| `images/heroes/` | Porträts und Roboter der Charaktere |
| **`js/shared/`** | **Das Spiel: Daten und Regeln, ohne Oberfläche** |
| `js/shared/map.js` | Karte: Gelände, Cluster, Stadtmauer, Leitungen, Ausschnitte, Orte, bleibende Hindernisse |
| `js/shared/heroes.js` | Die sechs Held:innen mit ihren Fähigkeiten |
| `js/shared/biographies.js` | Die Biografien der Held:innen |
| `js/shared/things.js` | Was man tragen und finden kann, mit dem passenden Was-Würfel |
| `js/shared/rules.js` | Regelwerte: Energie, Traglast, Uhr |
| `js/shared/commands.js` | Code-Würfel mit ihren 6 Seiten und die Grammatik der Programme |
| `js/shared/missions.js` | Kapitel, Liste der Missionen, Text der Teamregel |
| `js/shared/missions/` | Eine Datei pro Mission |
| `js/shared/mission-tools.js` | Kleine Helfer für die Missionsdateien |
| `js/shared/engine.js` | Spielzustand, Ereignisse, Bewegung, Bedingungen, Schleifen |
| `js/shared/disasters.js` | Katastrophen bei 3, 6 und 9 Uhr |
| `js/shared/actions.js` | Aktionen, Bauen und die Teamregel |
| `js/shared/planner.js` | Sucht einen Lösungsweg (für Lösungsvorschlag und Tests) |
| **`js/`** | **Die Webseite** |
| `js/game.js` | Spielstände der Kapitel, Ereignisse, Programme, Einstellungen |
| `js/player.js` | Ausführen, Pause, Einzelschritt, Nacht, Lösungsvorschlag |
| `js/app.js` | Start der Seite, verbindet die Knöpfe |
| `js/ui/` | Zeichnet Startseite, Karte, Programm, Anzeigen, Kapitelübersicht, Statistik und Einstellungen. Ziehen der Würfel: `drag-dice.js` |
| `tests/` | Prüft Regeln und Lösbarkeit automatisch |

Fast jede Datei in `js/` legt genau ein Objekt an, das wie die Datei heißt: `MapView.drawMap()` steht in `map-view.js`.

**Zum Einlesen** am besten in dieser Reihenfolge: `missions/m01-fabrik.js` → `commands.js` → `engine.js` → `actions.js` → `player.js`.

### Wie Spiel und Anzeige getrennt sind

Der Spielzustand besteht nur aus einfachen Daten. Er ändert sich nur durch Ereignisse wie
`{ type: "turn", robot: 0, program: ["1.1", "4.1"] }`. Gleicher Anfang und gleiche Ereignisse ergeben immer
denselben Zustand, auch beim 12-seitigen Würfel. Für Mehrspieler müssen die Geräte später also nur Ereignisse austauschen,
und eine 3D-Karte kann `map-view.js` ersetzen, ohne dass sich Regeln ändern.

## Mission ändern oder anlegen

Jede Missionsdatei hat dieselben Teile: `amounts` (Mengen für 2, 3, 4, 5 und 6 Roboter), `setup` (was liegt wo), `tasks` (Texte und wann sie erledigt sind)
und `plan` (die Aufträge für den Lösungsvorschlag). Die Teamregel schaltet `team: true` bei einem Bauwerk in `setup` ein.
Würfel heißen in den Missionen nach ihrer Aufschrift, zum Beispiel `"sammeln material"`. Wer Würfelseiten tauscht, ändert nur `commands.js`. Eine neue Datei kommt in die Liste in `missions.js` und als
`<script>`-Zeile in die `index.html`. Danach die Tests starten.

## Tests

Mit installiertem Node.js im Projektordner:

```
node --test tests/
```

Sie prüfen die Regeln und für jede Mission mit 3 bis 6 Robotern, dass sie an einem Tag lösbar ist, dass alle mithelfen und dass ein Roboter allein sie nicht schafft. Auch mit einer Katastrophe am ersten Tag muss jede Mission zu schaffen sein.
Das dauert zwei bis drei Minuten.
Eine Tabelle zeigt, wie viel Energie dabei übrig bleibt.

## Gemeinsame Dateien mit DisasterWorldAR

`js/shared/` wird hier geändert und dann nach DisasterWorldAR kopiert, dort danach `node --test` starten.
