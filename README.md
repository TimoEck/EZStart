<p align="center">
  <img src="public/favicon.svg" alt="EZStart" width="96" height="96">
</p>

# EZStart

Eine schlichte Browser-Startseite mit Widgets in einem 3×3-Raster.

- Über **„Anpassen“** Widgets aus dem Panel auf ein freies Feld ziehen (oder mit **+** auf den ersten freien Platz setzen)
- Drei Größen: **SM** = 1 Zelle, **MD** = 2 Zellen nebeneinander, **LG** = ganze Zeile
- Landet ein Widget auf einem belegten Feld, rücken die anderen Widgets der Zeile zur Seite, wenn genug Platz ist
- Im Bearbeiten-Modus Widgets verschieben, ihre Größe ändern, über **⚙︎** einstellen und mit **×** entfernen (lässt sich widerrufen); per Tastatur mit Pfeiltasten und Entf
- Layout als Datei exportieren und auf einem anderen Gerät oder Browser importieren
- Lädt sofort und funktioniert offline; lässt sich als App installieren (PWA)
- Tastaturkürzel: **/** Suche, **E** Anpassen, **?** Übersicht aller Kürzel
- Deutsch und Englisch: richtet sich nach dem Browser, im Panel unter „Sprache“ auch fest wählbar
- Hell- und Dunkelmodus nach Systemeinstellung, gestaltet nach Apples Human Interface Guidelines mit Tailwind CSS
- Das Layout bleibt im Browser gespeichert (`localStorage`)
- Kein Tracking, nichts wird aus dem Netz geladen

Widgets bisher:

- **Uhr:** Uhrzeit und ab MD das Datum; einstellbar: 12-Stunden-Format, Sekunden
- **Begrüßung:** „Guten Morgen“, „Guten Tag“, „Guten Abend“ oder „Gute Nacht“ mit deinem Namen; Name anklicken oder über ⚙︎ ändern
- **Suche:** mit Google, DuckDuckGo oder Bing; das Suchfeld hat beim Öffnen gleich den Fokus; einstellbar: Suchmaschine, Ergebnisse in neuem Tab

## Entwickeln

Voraussetzung: Node.js 20.19 oder neuer.

```bash
npm install
npm run dev
```

Weitere Befehle:

```bash
npm test
```

```bash
npm run build
```

Der Build landet in `dist/` und besteht nur aus statischen Dateien.

## Prüfen und veröffentlichen

- Jeder Pull Request und jeder Push auf `main` durchläuft auf GitHub Tests, Typprüfung und Build ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).
- Netlify baut jeden Stand von `main` und veröffentlicht ihn; zu Pull Requests gibt es eine Deploy-Vorschau.

## Neues Widget hinzufügen

Ein Widget ist ein Ordner unter `src/widgets/`. Der Kern findet ihn automatisch, am Kern-Code muss nichts geändert werden. Die Schritt-für-Schritt-Anleitung steht in [docs/neues-widget.md](docs/neues-widget.md).

## Aufbau

```text
src/
  core/        Raster, Panel, Drag-and-drop, Speichern, Widget-Erkennung
  i18n/        Sprachen und Texte des Kerns (Deutsch, Englisch)
  style.css    Design-Tokens (Farben, Radien) für Tailwind
  widgets/     ein Ordner je Widget
  main.ts      verbindet alles
```

## Geplant

- Browser-Erweiterung, die den neuen Tab ersetzt

Die alte Version von 2022 liegt im Tag [`v0-legacy`](https://github.com/TimoEck/EZStart/tree/v0-legacy).

## Lizenz

MIT. Symbole: [Lucide](https://lucide.dev) (ISC-Lizenz).
