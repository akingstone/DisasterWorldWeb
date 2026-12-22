# DisasterWorld Web

Web-Version des Informatik-Lernspiels **DisasterWorld**: Code-Würfel ins Raster legen, Programm ausführen,
und der Roboter fährt Schritt für Schritt über die Weltkarte. Jede Mission gehört zu einem der 17 UN-Nachhaltigkeitsziele.

Die iPad-Version zum Brettspiel liegt im Repository `DisasterWorldAR`.

**Stand:** Tutorial und alle 17 Missionen sind in 2D spielbar, mit 2 bis 6 Robotern, die eine Person nacheinander steuert.
Später kommen Mehrspieler mit Lobby, 3D-Karte und AR dazu. Missionsplan: [docs/missionen.md](docs/missionen.md),
Regeln und Annahmen im Code: [docs/regeln.md](docs/regeln.md).

## Starten

`index.html` doppelklicken. Es braucht keine Installation und kein Internet.

## Testen in Runden

- Oben Mission und Zahl der Roboter wählen. Mengen und Startenergie passen sich an.
- **Zug zurücknehmen** macht den letzten Schritt rückgängig, das Programm liegt wieder im Raster.
- **Lösungsvorschlag** legt ein mögliches Programm für den gewählten Roboter ins Raster.
- **Neu starten** behält die Lage der Marker. Wer die Mission oben neu auswählt, bekommt eine neue.
- Unter **Einstellungen** lassen sich Regeln umstellen, zum Beispiel die Fähigkeiten der Figuren (am Anfang aus).

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst: Karte, Missionskarte, Programmierraster, Dialoge |
| `css/` | Gestaltung |
| **`js/shared/`** | **Das Spiel: Daten und Regeln, ohne Oberfläche** |
| `js/shared/map.js` | Karte: Gelände, Ausschnitt je Kapitel, Orte, bleibende Hindernisse |
| `js/shared/heroes.js` | Die sechs Held:innen mit ihren Fähigkeiten |
| `js/shared/things.js` | Was man tragen und finden kann, mit der passenden Würfelseite |
| `js/shared/rules.js` | Regelwerte: Energie, Traglast, Uhr |
| `js/shared/commands.js` | Code-Würfel, dazu die Suche nach „Wenn“- und Schleifen-Blöcken |
| `js/shared/missions/` | Eine Datei pro Mission |
| `js/shared/mission-tools.js` | Kleine Helfer für die Missionsdateien |
| `js/shared/engine.js` | Spielzustand, Ereignisse, Bewegung, Bedingungen, Schleifen |
| `js/shared/actions.js` | Scannen, Sammeln, Bauen |
| `js/shared/planner.js` | Sucht einen Lösungsweg (für Lösungsvorschlag und Tests) |
| **`js/`** | **Die Webseite** |
| `js/game.js` | Aktuelles Spiel: Ereignisse, Programme, Punkte, Einstellungen |
| `js/player.js` | Ausführen, Pause, Einzelschritt, Nacht, Auswertung |
| `js/app.js` | Start der Seite, verbindet die Knöpfe |
| `js/ui/` | Zeichnet Karte, Programm, Anzeigen, Entscheidungen und Einstellungen |
| `tests/` | Prüft Regeln und Lösbarkeit automatisch |

Fast jede Datei in `js/` legt genau ein Objekt an, das wie die Datei heißt: `MapView.drawMap()` steht in `map-view.js`.

**Zum Einlesen** am besten in dieser Reihenfolge: `missions/m01-fabrik.js` → `commands.js` → `engine.js` → `actions.js` → `player.js`.

### Wie Spiel und Anzeige getrennt sind

Der Spielzustand besteht nur aus einfachen Daten. Er ändert sich nur durch Ereignisse wie
`{ type: "turn", robot: 0, program: ["1.1", "3.3"] }`. Gleicher Anfang und gleiche Ereignisse ergeben immer
denselben Zustand, auch beim 12-seitigen Würfel. Für Mehrspieler müssen die Geräte später also nur Ereignisse austauschen,
und eine 3D-Karte kann `map-view.js` ersetzen, ohne dass sich Regeln ändern.

## Mission ändern oder anlegen

Jede Missionsdatei hat dieselben Teile: `setup` (was liegt wo, je nach Zahl der Roboter), `tasks` (Texte und wann sie erledigt sind)
und `plan` (die Aufträge für den Lösungsvorschlag). Eine neue Datei kommt in die Liste in `missions.js` und als
`<script>`-Zeile in die `index.html`. Danach die Tests starten.

## Tests

Mit installiertem Node.js im Projektordner:

```
node --test tests/
```

Sie prüfen die Regeln und für jede Mission mit 2 bis 6 Robotern, dass sie an einem Tag lösbar ist.
Eine Tabelle zeigt, wie viel Energie dabei übrig bleibt.

## Gemeinsame Dateien mit DisasterWorldAR

`js/shared/` ist für beide Repositories gedacht. **Im Moment bitte nicht nach DisasterWorldAR kopieren:**
Die Spiellogik hier ist neu aufgebaut, und die Seite dort nutzt noch die alte Fassung. Sie wird umgestellt, wenn die AR-Variante an der Reihe ist.

## Veröffentlichen mit GitHub Pages

1. In GitHub Desktop: **File → Add Local Repository**, den Ordner auswählen, dann **Publish repository**.
   Den Haken bei „Keep this code private“ entfernen, denn Pages gibt es im kostenlosen Konto nur für öffentliche Repositories.
2. Auf github.com: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. Nach ein bis zwei Minuten ist die Seite unter `https://<Benutzername>.github.io/DisasterWorldWeb/` erreichbar.
