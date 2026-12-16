# Neues Widget hinzufügen

Ein Widget ist ein eigener Ordner unter `src/widgets/`. Der Kern findet jeden Ordner mit einer `index.ts` automatisch und zeigt das Widget im Panel an. Am Kern-Code (`src/core/`, `src/main.ts`) wird nichts geändert.

Als Vorlage dient die Uhr: [`src/widgets/clock/index.ts`](../src/widgets/clock/index.ts).

## 1. Ordner anlegen

```text
src/widgets/notiz/
  index.ts
```

Der Ordnername ist frei wählbar, üblich ist der Name des Widgets.

## 2. Widget beschreiben

`index.ts` exportiert als `default` eine Definition, die mit `defineWidget` geprüft wird:

```ts
import { NotebookPen } from 'lucide';
import { defineWidget } from '../../core/types';

export default defineWidget({
  id: 'notiz',                    // eindeutig und fest: steht im gespeicherten Layout
  name: { de: 'Notiz', en: 'Note' },                 // Name im Panel, in jeder Sprache
  description: { de: 'Ein kurzer Text', en: 'A short text' }, // optional
  icon: NotebookPen,              // Symbol im Panel (Lucide)
  sizes: ['sm', 'md'],            // erlaubte Größen, die erste ist vorausgewählt
  defaults: { text: '', mono: false }, // Voreinstellungen
  settings: [                     // optional: Einstellungen hinter ⚙︎
    { key: 'mono', type: 'toggle', label: { de: 'Schreibmaschinenschrift', en: 'Monospaced' } },
  ],

  mount(el, { config, setConfig, lang }) {
    const area = document.createElement('textarea');
    area.className = 'size-full resize-none bg-transparent p-4 text-label placeholder:text-label-2';
    if (config.mono) area.classList.add('font-mono');
    area.value = config.text;
    area.placeholder = lang === 'de' ? 'Notiz …' : 'Note …';
    area.addEventListener('input', () => setConfig({ text: area.value }));
    el.append(area);
  },
});
```

| Feld | Bedeutung |
| --- | --- |
| `id` | Eindeutige Kennung. Nach dem Veröffentlichen nicht mehr ändern, sonst verschwinden gespeicherte Widgets. |
| `name`, `description` | So erscheint das Widget im Panel. Texte gibt es in jeder Sprache (siehe „Sprachen“). |
| `icon` | Symbol im Panel aus [Lucide](https://lucide.dev/icons): auf der Seite suchen, den Namen in PascalCase aus `'lucide'` importieren (`notebook-pen` → `NotebookPen`). |
| `sizes` | Welche Größen das Widget kann: `'sm'` (1 Zelle), `'md'` (2 nebeneinander), `'lg'` (ganze Zeile). |
| `defaults` | Voreinstellungen. Im Widget kommen sie als `config` an, ergänzt um das Gespeicherte. |
| `settings` | Optional. Einstellungen, die im Bearbeiten-Modus über ⚙︎ erreichbar sind (siehe unten). |
| `mount` | Zeichnet das Widget. |

## 3. `mount` schreiben

`mount(el, ctx)` bekommt:

- `el`: ein leeres Element, das die ganze Fläche des Widgets füllt. Das Widget zeichnet nur hier hinein.
- `ctx.size`: die aktuelle Größe (`'sm'`, `'md'` oder `'lg'`), um z. B. bei SM weniger anzuzeigen.
- `ctx.config`: die Einstellungen.
- `ctx.lang`: die Sprache der Oberfläche (`'de'` oder `'en'`) für eigene Texte des Widgets.
- `ctx.locale`: die Locale für Datum und Uhrzeit, z. B. `now.toLocaleDateString(ctx.locale)`.
- `ctx.setConfig(patch)`: ändert Einstellungen und speichert sie sofort. Das Widget wird dabei **nicht** neu gezeichnet; es aktualisiert seine Anzeige selbst.

Braucht das Widget Timer oder Listener außerhalb von `el`, gibt `mount` eine Aufräumfunktion zurück. Sie läuft, bevor das Widget entfernt oder neu gezeichnet wird:

```ts
const timer = setInterval(update, 1000);
return () => clearInterval(timer);
```

## Einstellungen

Was man an einem Widget einstellen kann, beschreibt es nur; das Blatt mit den Bedienelementen baut der Kern. So sehen alle Einstellungen gleich aus. Jeder Eintrag ändert ein Feld in `config` (`key`):

| `type` | Bedienelement | Zusätzliche Felder |
| --- | --- | --- |
| `'toggle'` | Schalter (an/aus) | – |
| `'select'` | Auswahl | `options: [{ value, label }]` |
| `'text'` | Textfeld | `placeholder`, `maxLength` (optional) |

Alle Einträge können `hint` haben: einen kurzen Hinweis unter der Beschriftung. `label`, `hint`, `placeholder` und die `label` der Optionen sind Texte in jeder Sprache. Ändert jemand eine Einstellung, wird das Widget mit der neuen `config` sofort neu gezeichnet; `mount` muss dafür nichts Besonderes tun.

## Sprachen

EZStart gibt es auf Deutsch und Englisch. Jedes Widget bringt seine Texte selbst mit: Alles, was im Panel oder in den Einstellungen steht, ist ein Objekt mit einem Text je Sprache, z. B. `{ de: 'Uhr', en: 'Clock' }`. TypeScript meldet, wenn eine Sprache fehlt, und ein Test prüft, dass kein Text leer ist.

Texte, die das Widget selbst zeichnet, wählt es über `ctx.lang`. Für Datum und Uhrzeit nimmt es `ctx.locale` statt einer festen Locale wie `'de-DE'`.

Eine neue Sprache kommt in `src/i18n/index.ts` (`LANGS`, `LANG_NAMES`) dazu; die Texte des Kerns stehen in `src/i18n/messages.ts`.

## 4. Gestalten

Gestaltet wird mit **Tailwind-Klassen**, direkt im Code des Widgets (`el.className = '…'`). Tailwind findet die Klassen in `src/widgets/` von selbst; eine eigene CSS-Datei braucht ein Widget nicht.

Es gibt nur die Farben aus dem Design-System (`src/style.css`), Tailwinds Standardfarben sind abgeschaltet. Dadurch sieht jedes Widget gleich aus und funktioniert automatisch im Dunkelmodus:

| Klasse | Wofür |
| --- | --- |
| `text-label` | Haupttext |
| `text-label-2` | Nebentext, Beschriftungen |
| `bg-fill` | Flächen für Bedienelemente |
| `border-separator` | Trennlinien |
| `bg-accent-fill text-on-accent` | ein Hauptbutton (sparsam) |
| `rounded-control`, `rounded-card` | Ecken von Bedienelementen und Karten |

Text nicht kleiner als 13 px (`text-[13px]`) und keine dünnen Schriftschnitte für kleinen Text.

Jedes Widget ist ein Container (`container-type: size`). Schriftgrößen lassen sich deshalb an die Widget-Fläche koppeln, z. B. `text-[min(40cqh,25cqw)]`. So passt das Widget in jede Größe.

Animationen nur mit `motion-safe:`, damit die Systemeinstellung „Bewegung reduzieren“ greift.

Symbole im Widget selbst kommen ebenfalls aus Lucide, über die Hilfsfunktion `icon` aus `src/core/icon.ts`:

```ts
import { Sun } from 'lucide';
import { icon } from '../../core/icon';

el.append(icon(Sun, 'size-6 text-label-2'));
```

## 5. Ausprobieren

```bash
npm run dev
```

Das Widget erscheint im Panel unter „Anpassen“. Größe wählen und auf ein freies Feld ziehen.

```bash
npm run build
```

Läuft der Build ohne Fehler, passt das Widget zum Vertrag.
