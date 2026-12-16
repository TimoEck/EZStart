# Neues Widget hinzufügen

Ein Widget ist ein eigener Ordner unter `src/widgets/`. Der Kern findet jeden Ordner mit einer `index.ts` automatisch und zeigt das Widget im Panel an. Am Kern-Code (`src/core/`, `src/main.ts`) wird nichts geändert.

Als Vorlage dient die Uhr: [`src/widgets/clock/index.ts`](../src/widgets/clock/index.ts).

## 1. Ordner anlegen

```text
src/widgets/notiz/
  index.ts
  style.css   (optional)
```

Der Ordnername ist frei wählbar, üblich ist der Name des Widgets.

## 2. Widget beschreiben

`index.ts` exportiert als `default` eine Definition, die mit `defineWidget` geprüft wird:

```ts
import './style.css';
import { defineWidget } from '../../core/types';

export default defineWidget({
  id: 'notiz',                    // eindeutig und fest: steht im gespeicherten Layout
  name: 'Notiz',                  // Name im Panel
  description: 'Ein kurzer Text', // optional
  icon: '📝',                     // Symbol im Panel
  sizes: ['sm', 'md'],            // erlaubte Größen, die erste ist vorausgewählt
  defaults: { text: '' },         // Voreinstellungen

  mount(el, { size, config, setConfig }) {
    const area = document.createElement('textarea');
    area.className = 'notiz';
    area.value = config.text;
    area.placeholder = 'Notiz …';
    area.addEventListener('input', () => setConfig({ text: area.value }));
    el.append(area);
  },
});
```

| Feld | Bedeutung |
| --- | --- |
| `id` | Eindeutige Kennung. Nach dem Veröffentlichen nicht mehr ändern, sonst verschwinden gespeicherte Widgets. |
| `name`, `description`, `icon` | So erscheint das Widget im Panel. |
| `sizes` | Welche Größen das Widget kann: `'sm'` (1 Zelle), `'md'` (2 nebeneinander), `'lg'` (ganze Zeile). |
| `defaults` | Voreinstellungen. Im Widget kommen sie als `config` an, ergänzt um das Gespeicherte. |
| `mount` | Zeichnet das Widget. |

## 3. `mount` schreiben

`mount(el, ctx)` bekommt:

- `el`: ein leeres Element, das die ganze Fläche des Widgets füllt. Das Widget zeichnet nur hier hinein.
- `ctx.size`: die aktuelle Größe (`'sm'`, `'md'` oder `'lg'`), um z. B. bei SM weniger anzuzeigen.
- `ctx.config`: die Einstellungen.
- `ctx.setConfig(patch)`: ändert Einstellungen und speichert sie sofort. Das Widget wird dabei **nicht** neu gezeichnet; es aktualisiert seine Anzeige selbst.

Braucht das Widget Timer oder Listener außerhalb von `el`, gibt `mount` eine Aufräumfunktion zurück. Sie läuft, bevor das Widget entfernt oder neu gezeichnet wird:

```ts
const timer = setInterval(update, 1000);
return () => clearInterval(timer);
```

## 4. Gestalten

Eigenes CSS gehört in den Widget-Ordner und wird in `index.ts` importiert. Klassen mit dem Widget-Namen beginnen lassen (`.notiz`, `.notiz-titel`), damit sich nichts überschneidet.

Jedes Widget ist ein Container (`container-type: size`). Schriftgrößen lassen sich deshalb an die Widget-Fläche koppeln, z. B. `font-size: min(40cqh, 25cqw)`. So passt das Widget in jede Größe.

Für Farben die Variablen aus `src/style.css` nutzen: `--text`, `--muted`, `--surface`, `--line`, `--accent`.

## 5. Ausprobieren

```bash
npm run dev
```

Das Widget erscheint im Panel unter „+ Widgets“. Größe wählen und auf eine Zelle ziehen.

```bash
npm run build
```

Läuft der Build ohne Fehler, passt das Widget zum Vertrag.
