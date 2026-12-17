# Adding a widget

A widget is its own folder in `src/widgets/`. The core finds every folder with an `index.ts` automatically and shows the widget in the panel. No core code (`src/core/`, `src/main.ts`) needs to change.

Use the clock as a template: [`src/widgets/clock/index.ts`](../src/widgets/clock/index.ts).

## 1. Create a folder

```text
src/widgets/note/
  index.ts
```

The folder name is up to you; the widget's name is the usual choice.

## 2. Describe the widget

`index.ts` exports a definition as `default`, checked by `defineWidget`:

```ts
import { NotebookPen } from 'lucide';
import { defineWidget } from '../../core/types';
import { defineTexts } from '../../i18n';

export default defineWidget({
  id: 'note',                     // unique and fixed: it is stored in the saved layout
  name: { en: 'Note', de: 'Notiz' },                       // name in the panel, in every language
  description: { en: 'A short text', de: 'Ein kurzer Text' }, // optional
  icon: NotebookPen,              // icon in the panel (Lucide)
  sizes: ['sm', 'md'],            // allowed sizes, the first one is preselected
  defaults: { text: '', mono: false }, // default settings
  texts: defineTexts({            // optional: texts the widget draws itself
    de: { placeholder: 'Notiz …', count: (n: number) => `${n} Zeichen` },
    en: { placeholder: 'Note …', count: (n) => `${n} characters` },
  }),
  settings: [                     // optional: settings behind ⚙︎
    { key: 'mono', type: 'toggle', label: { en: 'Monospaced', de: 'Schreibmaschinenschrift' } },
  ],

  mount(el, { config, setConfig, t }) {
    const area = document.createElement('textarea');
    area.className = 'size-full resize-none bg-transparent p-4 text-label placeholder:text-label-2';
    if (config.mono) area.classList.add('font-mono');
    area.value = config.text;
    area.placeholder = t.placeholder;
    area.title = t.count(config.text.length);
    area.addEventListener('input', () => setConfig({ text: area.value }));
    el.append(area);
  },
});
```

| Field | Meaning |
| --- | --- |
| `id` | Unique identifier. Don't change it once published, or saved widgets disappear. |
| `name`, `description` | How the widget appears in the panel. Each text comes in every language (see “Languages”). |
| `icon` | Panel icon from [Lucide](https://lucide.dev/icons): find it on the site and import its PascalCase name from `'lucide'` (`notebook-pen` → `NotebookPen`). |
| `sizes` | The sizes the widget supports: `'sm'` (1 cell), `'md'` (2 side by side), `'lg'` (the whole row). |
| `defaults` | Default settings. The widget receives them as `config`, merged with what was saved. |
| `texts` | Optional. Texts the widget draws itself, in every language (see “Languages”). |
| `settings` | Optional. Settings reachable via ⚙︎ while customizing (see below). |
| `mount` | Draws the widget. |

## 3. Write `mount`

`mount(el, ctx)` receives:

- `el`: an empty element that fills the widget's whole area. The widget draws only in here.
- `ctx.size`: the current size (`'sm'`, `'md'` or `'lg'`), e.g. to show less at SM.
- `ctx.config`: the settings.
- `ctx.t`: the widget's own `texts` in the current language, e.g. `t.placeholder` or `t.count(3)`.
- `ctx.lang`: the UI language (`'en'` or `'de'`), if the widget needs it for something other than texts.
- `ctx.locale`: the locale for dates and times, e.g. `now.toLocaleDateString(ctx.locale)`.
- `ctx.setConfig(patch)`: changes settings and saves them immediately. The widget is **not** redrawn; it updates its display itself.
- `ctx.openSettings()`: opens the widget's settings sheet, also outside customizing. Useful for an empty state such as “No links yet” with an “Add Links” button.

If the widget needs timers or listeners outside `el`, `mount` returns a cleanup function. It runs before the widget is removed or redrawn:

```ts
const timer = setInterval(update, 1000);
return () => clearInterval(timer);
```

## Settings

A widget only describes what can be set; the core builds the sheet with the controls, so all settings look the same. Each entry changes one field in `config` (`key`):

| `type` | Control | Extra fields |
| --- | --- | --- |
| `'toggle'` | Switch (on/off) | – |
| `'select'` | Picker | `options: [{ value, label }]` |
| `'text'` | Text field | `placeholder`, `maxLength` (optional) |
| `'list'` | List of entries with add and remove, like a list in iOS Settings | `fields: [{ key, label, placeholder?, kind?, maxLength? }]`, `addLabel`, `maxItems` (default 20) |

A `'list'` stores an array of objects with one string per field; entries with every field empty are dropped. `kind: 'url'` gives a field a URL keyboard and turns off autocorrect. Entries can be reordered by dragging the grip (≡) or with the arrow keys on it. The first field is the entry's main line. A field can have `check(value, item)`, which returns a short message shown below the field when the entry can't be used, or null. The Quick Links widget (`src/widgets/links/`) is an example.

Every entry can have a `hint`: a short note below the label. `label`, `hint`, `placeholder`, the options' `label` and a list's `addLabel` and field labels are texts in every language. When someone changes a setting, the widget is redrawn right away with the new `config`; `mount` needs nothing special for that.

### Changing settings later

Saved settings are checked when a layout is loaded or imported: a value that doesn't fit its setting (wrong type, an option that no longer exists) is dropped, so the default from `defaults` applies. Keys that aren't settings stay as they are. `mount` can therefore rely on `config` matching `settings`.

If you rename a setting or change its format, add `upgrade(config)` to the definition. It gets the saved settings, returns them in the current form and runs before the check. It runs on every load, so it must leave settings that are already current unchanged:

```ts
// 'format24' became 'hour12'
upgrade: (config) => ('format24' in config ? { ...config, hour12: !config.format24 } : config),
```

Changes to the layout format itself (not a widget's settings) go into `src/core/migrations.ts` as a new step.

## Languages

EZStart comes in English and German. Every widget brings its own texts: everything shown in the panel or in the settings is an object with one text per language, e.g. `{ en: 'Clock', de: 'Uhr' }`. TypeScript reports a missing language, and a test checks that no text is empty.

Texts the widget draws itself go into `texts`, made with `defineTexts`: one table per language with the same keys. A text with values in it is a function, e.g. `count: (n: number) => \`${n} characters\``. `mount` gets the table for the current language as `ctx.t`, so the widget code has no `lang === 'de' ? … : …`. TypeScript reports a missing or extra text in any language, and a test checks that every table has the same keys and no empty text.

For dates and times the widget uses `ctx.locale` instead of a fixed locale like `'en-US'`.

A new language is added in `src/i18n/index.ts` (`LANGS`, `LANG_NAMES`); the core texts are in `src/i18n/messages.ts`.

## 4. Styling

Style with **Tailwind classes**, right in the widget's code (`el.className = '…'`). Tailwind finds the classes in `src/widgets/` on its own; a widget needs no CSS file.

Only the design system's colors exist (`src/style.css`); Tailwind's default colors are turned off. That way every widget looks consistent and works in dark mode automatically:

| Class | Use for |
| --- | --- |
| `text-label` | Main text |
| `text-label-2` | Secondary text, labels |
| `bg-fill` | Surfaces of controls |
| `border-separator` | Dividers |
| `bg-accent-fill text-on-accent` | One primary button (sparingly) |
| `rounded-control`, `rounded-card` | Corners of controls and cards |

No text smaller than 13 px (`text-[13px]`), and no thin weights for small text.

Every widget is a container (`container-type: size`), so font sizes can follow the widget's area, e.g. `text-[min(40cqh,25cqw)]`. That way the widget fits every size.

Animate only with `motion-safe:`, so the system setting “Reduce motion” applies.

Icons inside the widget also come from Lucide, via the `icon` helper in `src/core/icon.ts`:

```ts
import { Sun } from 'lucide';
import { icon } from '../../core/icon';

el.append(icon(Sun, 'size-6 text-label-2'));
```

While customizing, the core moves the content in between the buttons at the top and the sizes at the bottom, so it has less height than usual. Sizes in container units (`cqh`, `cqw`) follow automatically; if the room gets too small, the core shows the widget's name instead. On phones it always shows the widget's `icon` and name while customizing; size and settings are in one sheet there.

## 5. Try it

```bash
npm run dev
```

The widget shows up in the panel under “Customize”. Pick a size and drag it onto a free cell. To offer it in a template for new users, add it to `TEMPLATES` in `src/core/templates.ts` (3×3 grid; a test checks that every template is a valid layout).

```bash
npm run build
```

If the build passes without errors, the widget matches the contract.

The browser tests (`npm run test:e2e`, see the README) also check accessibility with axe. Once a widget is in the default layout or a test adds it, axe checks its contrast, names and structure in light and dark mode. Use the color tokens from `src/style.css` (`text-label`, `text-label-2`, …), which meet the contrast requirements, and give icon-only buttons an `aria-label`.

EZStart is served with a Content-Security-Policy (`public/_headers`): scripts, styles and data only from the site itself; images also from any `https:` address. A widget that fetches data from an API needs that address added to `connect-src` there. The browser tests use the same headers and fail if the policy blocks something.
