<p align="center">
  <img src="public/favicon.svg" alt="EZStart" width="96" height="96">
</p>

# EZStart

A simple browser start page with widgets on a grid: 3×3 by default, or 4×3, 3×4 or 4×4.

**Try it:** [ezstart.netlify.app](https://ezstart.netlify.app)

- Click **Customize** and drag widgets from the panel onto a free cell (or press **+** to place one in the first free spot)
- Three sizes: **SM** = 1 cell, **MD** = 2 cells side by side, **LG** = 3 cells (the whole row on a 3-column grid)
- Drop a widget on a taken cell and the other widgets in that row move aside, if there is room
- While customizing, move widgets, change their size, adjust them with **⚙︎** and remove them with **×** (undoable); by keyboard with the arrow keys and Delete
- On the first visit, start from a template (Classic, Minimal, Productive or empty); later under **Customize → Templates**, undoably
- A short tour explains customizing; start it again under **Customize → Tour**
- On a phone, drag with a finger (from the panel: press and hold, then drag); tap a widget for its size, settings and removing
- Pick the grid size in the panel under “Grid”; widgets that no longer fit move to a free spot (undoable)
- Export the layout as a file and import it on another device or browser
- Loads instantly and works offline; installable as an app (PWA)
- Keyboard shortcuts: **/** search, **E** customize, **?** list of all shortcuts
- English and German: follows the browser, or pick one in the panel under “Language”
- Light and dark mode from the system setting, designed after Apple's Human Interface Guidelines with Tailwind CSS
- The layout is stored in the browser (`localStorage`)
- No tracking. Nothing is loaded from other servers, except the icons of the sites in your Quick Links
- Security headers ([`public/_headers`](public/_headers)): a Content-Security-Policy lets only EZStart's own scripts run, no referrer is sent, and the page can't be embedded elsewhere

Widgets so far:

- **Clock:** time, plus the date from MD up; settings: 12-hour time, seconds
- **Quick Links:** your own links as app-style tiles with the site's icon (or its first letter if there is none), with or without a name; as many as fit side by side; settings: links (reorder by dragging), open in a new tab
- **Greeting:** “Good morning”, “Good afternoon”, “Good evening” or “Good night” with your name; click the name or use ⚙︎ to change it
- **Search:** with Google, DuckDuckGo, Bing, Ecosia, Brave Search, Startpage, Qwant, Wikipedia or YouTube, picked by their logo; the search field has focus when the page opens; start with `=` to calculate (`= 19 * 1,19` shows 22.61, Enter copies it); settings: search engine, open results in a new tab
- **To-Dos:** type a task and press Enter; check it off and it moves below the open ones; × deletes a task, “Remove Done” clears the checked ones; up to 50 tasks

## Development

EZStart is in development (version 0.x). What changed is in [CHANGELOG.md](CHANGELOG.md).

Requires Node.js 20.19 or later.

```bash
npm install
npm run dev
```

More commands:

```bash
npm test
```

```bash
npm run lint
```

`npm run lint` checks the code and its formatting with [Biome](https://biomejs.dev); `npm run format` formats everything and fixes what can be fixed automatically. The rules are in `biome.json`.

```bash
npm run build
```

The build goes to `dist/` and contains only static files.

Browser tests (Playwright, files in `e2e/`) check the main flows in a real browser against the build: adding, dragging, resizing and removing widgets, the grid size, settings, keyboard shortcuts, the calculator, English, and a phone. [axe](https://github.com/dequelabs/axe-core) checks accessibility (WCAG 2.2 A and AA) in the main states, in light and dark mode and on a phone. Install the browser once, then run them:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

## Branches, checks and releases

- **`dev`** is where development happens: every change, including Dependabot's updates, is a pull request into `dev`. Netlify publishes `dev` at [dev--ezstart.netlify.app](https://dev--ezstart.netlify.app).
- **`main`** is what is live at [ezstart.netlify.app](https://ezstart.netlify.app). It only changes through a release.
- Every pull request and every push to `dev` and `main` runs the code check, tests, type checks, the build and the browser tests on GitHub ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)). A pull request can only be merged when they pass; nobody pushes to `dev` or `main` directly. Pull requests also get a Netlify deploy preview.
- Dependabot opens a pull request into `dev` every Monday when dependencies or GitHub Actions have updates ([`.github/dependabot.yml`](.github/dependabot.yml)); minor and patch updates come grouped.

To release a version:

1. On a branch from `dev`, move the entries under “Unreleased” in [CHANGELOG.md](CHANGELOG.md) under the new version and date, and raise `version` in `package.json` (while in development: `0.x.0` for new features, `0.x.y` for fixes). Merge it into `dev`.
2. Open a pull request from `dev` into `main` titled with the version, e.g. “Release 0.2.0”, and merge it once the checks pass. Netlify publishes it.
3. Create a GitHub release for the merge commit on `main`, with the tag `v0.2.0` and that version's changelog entries as notes; the links in the changelog point to these tags. Then merge `main` back into `dev` with a pull request, so both start from the same commit.

## Adding a widget

A widget is a folder in `src/widgets/`. The core finds it automatically; no core code needs to change. The step-by-step guide is in [docs/new-widget.md](docs/new-widget.md).

## Structure

```text
src/
  core/        grid, panel, drag and drop, storage, widget discovery
  i18n/        languages and core texts (English, German)
  style.css    design tokens (colors, radii) for Tailwind
  widgets/     one folder per widget
  main.ts      wires everything together
```

## Planned

- Browser extension that replaces the new tab page

The old version from 2022 is in the tag [`v0-legacy`](https://github.com/TimoEck/EZStart/tree/v0-legacy).

## License

MIT. Icons: [Lucide](https://lucide.dev) (ISC license).
