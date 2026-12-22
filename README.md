# DisasterWorld Web

Web-Version des Informatik-Lernspiels **DisasterWorld**: Code-Würfel ins Raster legen, Programm ausführen,
und der Roboter fährt Schritt für Schritt über die Weltkarte. Jede Mission gehört zu einem der 17 UN-Nachhaltigkeitsziele.

Die iPad-Version zum Brettspiel liegt im Repository `DisasterWorldAR`.

**Stand: Prototyp** mit einer spielbaren Mission („Brücke bauen“). Der ganze Plan steht in
[docs/missionen.md](docs/missionen.md), offene Regelpunkte in [docs/regeln.md](docs/regeln.md).

## Starten

`index.html` doppelklicken. Es braucht keine Installation und kein Internet.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst: Karte, Missionskarte, Programmierraster, Dialoge |
| **`css/`** | **Gestaltung** |
| `css/base.css` | Farben, Schrift |
| `css/layout.css` | Kopfzeile und Seitenaufteilung |
| `css/map.css` | Weltkarte |
| `css/panels.css` | Mission, Würfel, Programm, Protokoll |
| `css/dialogs.css` | Dialogfenster |
| **`js/shared/`** | **Das Spiel: Daten und Regeln, ohne Oberfläche** |
| `js/shared/map.js` | Karte: Gelände, Stationen, Hindernisse |
| `js/shared/heroes.js` | Die sechs Held:innen |
| `js/shared/rules.js` | Regelwerte: Energie, Traglast, Programmlänge |
| `js/shared/commands.js` | Code-Würfel mit ihren Seiten |
| `js/shared/engine.js` | Spiellogik: führt einen Befehl aus |
| `js/shared/missions/` | Eine Datei pro Mission |
| `js/shared/missions.js` | Liste der spielbaren Missionen |
| **`js/`** | **Die Webseite** |
| `js/game.js` | Aktueller Stand: Programm, Punkte, Einstellungen |
| `js/player.js` | Ausführen, Pause, Einzelschritt, Auswertung |
| `js/app.js` | Start der Seite, verbindet die Knöpfe |
| `js/ui/` | Zeichnet Karte, Würfel, Anzeigen und Einstellungen |
| `tests/` | Prüft die Spiellogik automatisch |
| `docs/` | Missionsplan und Regelstand |

Fast jede Datei in `js/` legt genau ein Objekt an, das wie die Datei heißt: `MapView.drawMap()` steht in `map-view.js`.
Nur `helpers.js` sammelt mehrere kleine Helfer, und `app.js` startet alles.

**Zum Einlesen** am besten in dieser Reihenfolge: `bruecke-bauen.js` → `commands.js` → `engine.js` → `player.js`.

## Neue Mission anlegen

1. `js/shared/missions/bruecke-bauen.js` kopieren, umbenennen und Texte, Aufgaben und Lösung anpassen.
2. In `js/shared/missions.js` in die Liste eintragen.
3. In `index.html` eine `<script>`-Zeile vor `missions.js` ergänzen.
4. Tests starten. Sie prüfen, ob die Musterlösung wirklich funktioniert.

Noch zu bauen: eine Auswahl der Missionen (die Seite zeigt immer die erste in der Liste)
und eigene Hindernisse je Mission (sie stehen bisher fest in `map.js`).

## Tests

Mit installiertem Node.js im Projektordner:

```
node --test tests/
```

## Gemeinsame Dateien mit DisasterWorldAR

Der Ordner `js/shared/` ist in beiden Repositories gleich. Änderungen bitte **hier** machen und dann kopieren.
Wenn beide Ordner nebeneinander liegen, in `DisasterWorldWeb`:

```
cp -R js/shared/ ../DisasterWorldAR/js/shared/
```

## Veröffentlichen mit GitHub Pages

1. In GitHub Desktop: **File → Add Local Repository**, den Ordner auswählen, dann **Publish repository**.
   Den Haken bei „Keep this code private“ entfernen, denn Pages gibt es im kostenlosen Konto nur für öffentliche Repositories.
2. Auf github.com: **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
3. Nach ein bis zwei Minuten ist die Seite unter `https://<Benutzername>.github.io/DisasterWorldWeb/` erreichbar.
