# EWEB Portfolio

Portfolioseite für das Modul Web Engineering (BFH, HS 2026). Statische Seite mit HTML, CSS und JavaScript-Modulen, ohne Build-Schritt. Nur Three.js ist vorab gebündelt und liegt fertig in `vendor/`.

## Lokal starten

```shell
npm start        # http://localhost:8080, braucht Python 3
npm test         # Unit-Tests, braucht Node 22
npm run snapshot # GitHub-Daten in data/ aktualisieren
npm run vendor   # Three.js neu bündeln, braucht vorher npm install
```

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Struktur und feste Texte: Einstieg, Werdegang, Kontakt und Produkte bei SayNode |
| `404.html` | Seite für ungültige Links |
| `css/` | `base` (Farben, Schrift), `layout`, `components`, dazu eigene Dateien für Einstieg, GitHub-Abschnitt, Werdegang und Kontakt |
| `js/main.js` | Startet die einzelnen Module |
| `js/theme.js` | Helles und dunkles Design, läuft vor dem ersten Zeichnen |
| `js/sorting.js`, `js/sorter.js` | Sortieralgorithmen als Generatoren und ihre Steuerung |
| `js/scene.js`, `js/shaders.js` | 3D-Szene im Einstieg mit Three.js: Säulen, Wasser mit Spiegelung, Glaskugeln |
| `js/github.js` | GitHub-API: Repos und Sprachen laden, zusammenführen, zwischenspeichern |
| `js/repos.js`, `js/repo-filter.js` | Suche, Filter, Sortierung und Seiten der Repo-Liste |
| `js/charts.js` | Zeitachse und Sprachbalken mit D3 |
| `js/timeline.js`, `data/timeline.json` | Ergänzt die Zeitachse um frühere Anfänge und nicht öffentliche Projekte |
| `js/projects.js`, `data/projects.json` | Projekttexte |
| `js/contact.js`, `js/validation.js` | Kontaktformular: prüft die Eingaben und öffnet das Mailprogramm, gespeichert wird nichts |
| `js/dom.js`, `js/format.js` | Helfer für HTML-Elemente sowie Datum, Grösse und Mehrzahl |
| `data/github-snapshot.json` | Gespeicherter Stand der GitHub-Daten, siehe unten |
| `img/`, `fonts/`, `vendor/` | Bilder, Schrift und Bibliotheken |
| `scripts/` | Holt den Snapshot und legt fest, welche Teile von Three.js gebündelt werden |
| `tests/unit/` | Unit-Tests, laufen in Node ohne Browser |

## GitHub-Daten

Gezeigt werden nur eigene Repos mit Code, keine Forks. Ohne Token erlaubt GitHub 60 Anfragen pro Stunde und IP-Adresse. Ein Token wäre auf einer statischen Seite für alle sichtbar, deshalb gibt es keines. Stattdessen:

1. Beim ersten Besuch wird die Repo-Liste geladen.
2. Die Daten bleiben sechs Stunden im `localStorage`.
3. Antwortet GitHub nicht innert 8 Sekunden oder ist das Limit erreicht, erscheint der alte Stand oder der Snapshot.

## 3D-Szene

Der See spiegelt, indem die Szene pro Bild zweimal gezeichnet wird: einmal auf den Kopf gestellt in eine Textur, dann normal. Der Wasser-Shader verzerrt diese Textur mit Wellen.

Three.js wird erst geladen, wenn die Seite schon steht. Ohne WebGL, im Datensparmodus oder wenn die Szene nicht lädt, erscheinen stattdessen flache Balken. Die Szene hält an, sobald sie nicht mehr sichtbar ist, und kurz nachdem nichts mehr sortiert wird. Wer im System weniger Bewegung eingestellt hat, sieht zuerst ein stehendes Bild. Sortiert wird dann erst nach einem Klick auf «Start».

## Fremde Inhalte

- Three.js 0.187 in `vendor/`, nur die benutzten Teile laut `scripts/three.js` (`vendor/three.LICENSE`)
- D3 7.9 in `vendor/` (`vendor/d3.LICENSE`)
- Schrift Schibsted Grotesk in `fonts/` (`fonts/LICENSE`)
