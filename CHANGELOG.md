# Changelog

What changed in EZStart, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), version numbers follow [Semantic Versioning](https://semver.org/).

EZStart is in development: versions stay below 1.0 until it is ready for a first stable release. Until then, changes collect under “Unreleased”; when a version is released, they move under its number and date, and `version` in `package.json` goes up (see “Branches, checks and releases” in the README).

## [Unreleased]

### Changed

- The start page is more compact: less space around the grid and between the widgets (on a computer 16 instead of 24 px around and 12 instead of 20 px between, on a phone 12 and 8 instead of 16 and 12), so the widgets get more room

### Fixed

- Greeting: in Safari (every browser on iPhone and iPad, and Safari on the Mac) the empty name couldn't be typed into: the keyboard came up, but nothing appeared
- Greeting: the name is limited to 24 characters, also when typed or pasted straight into the widget; before, any length was taken there and filled the widget. A long word wraps instead of running out of a narrow widget. Longer names saved before are shortened to 24 characters

## [0.5.0] - 2026-12-18

### Added

- Search: more engines to pick from: Ecosia, Brave Search, Startpage, Qwant, Wikipedia (in the page's language) and YouTube, each with its logo (#50)

### Changed

- Search: the engine picker shows only the engine's logo, leaving more room for the query; its menu lists logo and name. The logos are part of EZStart (from Simple Icons, CC0), nothing is loaded from the engines; Bing, which has no free logo, shows a “B” in its color (#49)

## [0.4.0] - 2026-12-18

### Added

- Templates: on the first visit, a welcome offers Classic, Minimal, Productive or starting empty, each shown as a small picture of its grid; closing it keeps Classic. Later, “Templates” in the customize panel loads one in place of the current layout, undoably (#44)
- A short tour after the welcome: bubbles at the real controls explain customizing, adding, moving and adjusting widgets, templates and the keyboard shortcuts (on a phone, tapping instead). It can be skipped and switched off on the welcome, and “Tour” in the customize panel starts it again (#45)

### Changed

- Quick Links without links, in a narrow widget (SM on a phone), show only a round + button instead of text and a button that were cut off (#44)
- The dimming behind sheets has its own color token, `--color-scrim`, instead of a fixed black (#45)

## [0.3.0] - 2026-12-17

### Added

- To-Dos widget: add tasks with Enter, check them off (done ones move to the bottom), delete one or all done ones (#34)

### Changed

- Dragging works the same with mouse, finger and pen: a copy of the widget follows the pointer, and the cells it would take are highlighted, now visible on desktops too (the browser's own drag image covered them). Escape cancels a drag. The highlight has its own color token, `--color-drop`, which follows the accent color unless a theme sets it (#40)
- Customizing on a phone: each widget shows its symbol and name with × and **…**; tapping it opens one sheet with its size, settings and “Remove Widget”, instead of crowding every small widget with buttons (#37)
- Moving a widget onto a row without room to move aside swaps it with the widgets in the way, e.g. an MD widget dragged onto another MD widget trades places with it (#38)
- Quick Links without links show an “Add Links” button that opens their settings directly (“Check Links” if no link has a usable address), instead of explaining where to find them (#35, #36)
- Switches in the settings show their white knob again; it had no color and blended into the track (#36)

### Fixed

- A dragged widget lands where it is dropped, wherever it was grabbed: before, its left edge went to the cell under the pointer, so a wide widget grabbed in the middle often didn't fit and nothing happened (e.g. LG onto LG). Releasing over a gap between cells counts for the nearest cell (#39)
- Dragging with a finger works on phones (it didn't on iPhone): move a widget by dragging it; take one from the panel with a long press, then drag (#37)

## [0.2.0] - 2026-12-17

### Changed

- While customizing, a widget's content moves in between the buttons and the sizes and shrinks to fit, so they no longer cover it; in cells too small for it, the widget's name stands in. Sizes are always offered as SM, MD, LG (#30)
- Security headers: Content-Security-Policy, no referrer, no embedding, no access to camera, microphone or location (#28)
- While customizing, the content of widgets is skipped by the keyboard and screen readers, since it can't be used then; the page has a main heading for screen readers (#27)

### Development

- Widgets bring their own texts with `defineTexts` and get them as `ctx.t`; TypeScript and a test find missing translations (#29)
- The browser tests run with the security headers and fail on anything the policy blocks (#28)
- Accessibility checks with axe in the browser tests (WCAG 2.2 A and AA, light and dark, phone) (#27)

## [0.1.0] - 2026-12-17

First version on [ezstart.netlify.app](https://ezstart.netlify.app) after the rebuild.

### Added

- Start page with widgets on a grid: drag them from the panel onto a free cell or add them with +; sizes SM, MD and LG; widgets in a row move aside to make room (#1, #3)
- Widgets: Clock, Greeting, Search (Google, DuckDuckGo, Bing) and Quick Links with the sites' icons (#1, #2, #12)
- Customizing: move, resize and remove widgets, also by keyboard; removing can be undone (#3)
- Export and import the layout as a file (#3)
- Settings per widget, reached with ⚙︎ while customizing; lists with add, remove and reorder (#5, #12, #14)
- Installable app (PWA) that works offline (#6)
- Keyboard shortcuts: / search, E customize, ? list of shortcuts (#7)
- English and German, following the browser or picked by hand (#8)
- Calculate in the search field: start with `=`, Enter copies the result (#15)
- Grid size: 3×3, 4×3, 3×4 or 4×4; shrinking can be undone (#16)
- Saved layouts from older versions are brought up to date, and widget settings are checked when loading (#19)

### Changed

- Quick Links: the address comes first and the name is optional; entries without a usable address are explained; tiles without a name show only the icon (#13)
- The grid uses the full width of the window (#17)
- README, widget guide and code comments in English (#9, #10, #11)

### Development

- CI runs tests, type checks and the build on every pull request (#4), plus browser tests with Playwright (#18)
- Dependabot opens weekly pull requests for updates (#20)
- Code check and formatting with Biome (#21)
- Changelog (#22)
- Development happens on `dev`; `main` only changes through a release (#24)

[Unreleased]: https://github.com/TimoEck/EZStart/compare/v0.5.0...dev
[0.5.0]: https://github.com/TimoEck/EZStart/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/TimoEck/EZStart/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/TimoEck/EZStart/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/TimoEck/EZStart/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/TimoEck/EZStart/releases/tag/v0.1.0
