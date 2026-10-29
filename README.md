# Bootstrap Frontend

Kleine Website für den Programmierkurs am BBW. Das Layout und Styling kommen von **Bootstrap 5** (per CDN eingebunden), die Interaktivität kommt später mit **JavaScript** (`fetch()` und DOM-Zugriffe).

## Features

Jedes Feature wird per Button-Klick geladen:

1. Zufälliges Katzenbild
2. Aktueller Bitcoin-Preis in USD und CHF
3. Aktuelles Wetter für fix hinterlegte Koordinaten
4. Liste der 5 nächstgelegenen Strom-Tankstellen für einen fix hinterlegten Ort
5. Kartenausschnitt, zentriert auf einen fix hinterlegten Ort

## Projektstruktur

| Datei | Inhalt |
| --- | --- |
| `index.html` | HTML-Grundgerüst, Bootstrap-Einbindung, fünf Karten mit Platzhaltern |
| `styles.css` | Styling über Bootstrap-CSS-Variablen (`--bs-primary`, `--bs-body-bg`, ...) |
| `app.js` | JavaScript (jQuery) für die Features: API-Aufrufe und Rendern der Ergebnisse |
| `wireframe.drawio` | Wireframe der Seite (mit draw.io öffnen) |

## Starten

Die Datei `index.html` im Browser öffnen oder in VS Code mit der Erweiterung "Live Server" starten. Für Bootstrap wird eine Internetverbindung benötigt.

## Stand

- [x] HTML-Grundgerüst, Bootstrap via CDN
- [x] Wireframe
- [x] HTML mit Platzhaltern für alle Features
- [x] Layout und Styling mit Bootstrap-CSS-Variablen
- [x] Katzenbild, Bitcoin-Preis, Wetter (Zürich), Tankstellen (Winterthur), Karte (Leaflet)
- [x] Extras: PLZ-Suche für Tankstellen, Ortssuche für die Karte, Klick auf Tankstelle zentriert die Karte
- [ ] Extra: Wetter-Chart mit HighCharts
