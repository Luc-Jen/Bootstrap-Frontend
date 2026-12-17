# Testbericht: Validieren und Testen

Website: https://luc-jen.github.io/Bootstrap-Frontend/
Datum: 17.12.2026

---

## Aufgabe 1: W3C-Validator (https://validator.w3.org/nu/)

### Resultate vor den Korrekturen

| Seite | Fehler | Warnungen |
| --- | --- | --- |
| index.html | 1 | 0 |
| bewerbung.html | 1 | 0 |
| antwort.html (Danke-Seite, liegt bei webhook.site) | 4 (alle CSS) | 0 |

**index.html, Zeile 95**
`aria-label` darf nicht auf einem `div` ohne `role` stehen. Betroffen war der Katzen-Stapel (`<div class="tinder-stack" aria-label="...">`).
Bedeutung: Screenreader ignorieren ein Label an einem Element ohne Rolle oft. Das Label war also wirkungslos.
Korrektur: `role="group"` ergänzt.

**bewerbung.html, Zeile 93**
`autocomplete="street-address"` ist bei einem einzeiligen `input` nicht erlaubt. Dieser Wert gilt nur für mehrzeilige Felder (`textarea`).
Korrektur: `autocomplete="address-line1"`, das ist der richtige Wert für ein einzeiliges Strassenfeld.

**antwort.html** (4 CSS-Meldungen)
Der Validator kennt `offset-path`, `offset-distance` und `offset-rotate` nicht. Das ist ein Fehlalarm: Die Eigenschaften sind echtes CSS (CSS Motion Path) und funktionieren in allen aktuellen Browsern. Der Validator ist hier schlicht veraltet, deshalb wurde nichts geändert. Die Seite ist ausserdem nicht Teil der veröffentlichten Website, sondern die Antwort des Webhooks.

### Korrektur
Beide echten Fehler wurden in einem Commit behoben (`d0e8eeb`) und über GitHub Pages neu veröffentlicht.

### Resultate nach den Korrekturen (live geprüft)

| Seite | Fehler | Warnungen |
| --- | --- | --- |
| index.html | 0 | 0 |
| bewerbung.html | 0 | 0 |

---

## Aufgabe 2: PageSpeed Insights (https://pagespeed.web.dev/)

Gemessen am 17.12.2026 mit Lighthouse 13.8.0.

| Kategorie | Mobil | Computer |
| --- | --- | --- |
| Leistung | 97 | 100 |
| Barrierefreiheit | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 90 | 90 |

| Messwert | Mobil | Computer |
| --- | --- | --- |
| First Contentful Paint (FCP) | 2,1 s | 0,5 s |
| Largest Contentful Paint (LCP) | 2,1 s | 0,5 s |
| Total Blocking Time (TBT) | 10 ms | 80 ms |
| Cumulative Layout Shift (CLS) | 0.012 | 0.01 |
| Speed Index | 2,1 s | 0,7 s |

### Analyse

**Die Messwerte**
- **FCP**: Zeit, bis das erste Stück Inhalt (Text oder Bild) sichtbar wird.
- **LCP**: Zeit, bis das grösste sichtbare Element geladen ist. Gut ist unter 2,5 s.
- **TBT**: Wie lange JavaScript die Seite blockiert hat, sodass Klicks nicht reagieren. Gut ist unter 200 ms.
- **CLS**: Wie stark Inhalte beim Laden herumspringen. Gut ist unter 0.1.
- **Speed Index**: Wie schnell die Seite insgesamt sichtbar aufgebaut wird.

Mobil ist langsamer, weil Lighthouse dort ein schwaches Handy (Moto G Power) und ein langsames 4G-Netz simuliert.

**Leistung (97 / 100) und die Hinweise dazu**
- *Anfragen zum Blockieren des Renderings* (mobil bis 1,3 s Einsparung): Bootstrap-CSS, Leaflet-CSS und weitere Dateien im `<head>` müssen komplett geladen sein, bevor der Browser etwas anzeigt. Abhilfe wäre, nur das Nötigste zuerst zu laden und den Rest nachzuladen. Das ist der Hauptgrund für die 2,1 s.
- *Nicht verwendetes JavaScript (55 KiB) und CSS (21 KiB)*: Wir laden komplette Bibliotheken (Bootstrap, GSAP-Plugins, Leaflet), nutzen aber nur einen Teil davon.
- *Effiziente Verweildauer im Cache* (31 KiB): Einige Dateien sagen dem Browser nicht, dass er sie länger speichern darf. Bei GitHub Pages lässt sich das nicht selber einstellen.
- *JavaScript komprimieren* (4 KiB): Unsere eigenen Dateien (`app.js`, `animations.js` ...) sind nicht minifiziert.
- *Lange Hauptthread-Aufgabe*: Eine Aufgabe (vermutlich der GSAP-Start mit den vielen Animationen) hat den Browser kurz beschäftigt.

**Barrierefreiheit (100)**
Alle automatischen Tests sind bestanden (21 bestanden, 43 nicht zutreffend). Geprüft werden zum Beispiel Farbkontraste, Labels bei Formularfeldern und Alt-Texte. Die zehn Punkte "manuell prüfen" kann ein Tool nicht entscheiden, zum Beispiel die Tab-Reihenfolge. Dort hilft nur Ausprobieren mit der Tastatur.

**Best Practices (100)**
Alle 13 Prüfungen bestanden (unter anderem HTTPS und keine Browser-Fehler in der Konsole). Die Hinweise unter "Vertrauen und Sicherheit" (CSP, HSTS, COOP, XFO) sind Sicherheits-Header des Servers. Die können wir bei GitHub Pages nicht setzen.

**SEO (90)**
Einziger Abzug: *Dokument enthält keine Meta-Beschreibung.* Das ist der kleine Text, den Google unter dem Titel in den Suchergebnissen anzeigt. Behebung wäre eine Zeile im `<head>`: `<meta name="description" content="...">`.

### Fazit
Die Seite ist schnell und zugänglich. Der grösste Hebel wäre, das Rendering nicht mehr durch CSS und Skripte aus dem `<head>` zu blockieren. Korrekturen mussten laut Aufgabe nicht umgesetzt werden.
