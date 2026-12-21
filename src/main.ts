import { ChevronsUpDown, Download, LayoutTemplate, Signpost, Upload } from 'lucide';
import './style.css';
import type { Drag } from './core/drag';
import { createGrid } from './core/grid';
import { icon } from './core/icon';
import {
  addWidget,
  DEFAULT_GRID,
  findFreeSpot,
  fitLayout,
  GRID_SIZES,
  type GridSize,
  gridSize,
  type Layout,
  moveWidget,
  newUid,
  removeWidget,
  resizeWidget,
  setGridSize,
  updateConfig,
} from './core/layout';
import { createPanel } from './core/panel';
import { widgets } from './core/registry';
import { openSettings } from './core/settings';
import { sheetOpen } from './core/sheet';
import { isTyping, openShortcuts, shortcutFor } from './core/shortcuts';
import { isFirstVisit, loadLayout, parseLayout, type SavedLayout, saveLayout, serializeLayout } from './core/storage';
import { openTemplates, templateLayout, templateName } from './core/templates';
import { startTour, type TourStep } from './core/tour';
import { type Size, sizesInOrder } from './core/types';
import { initLang, LANG_NAMES, LANGS, type LangChoice, loadLangChoice, saveLangChoice, text } from './i18n';
import { type Messages, t } from './i18n/messages';

// Set the language first; everything after draws in it.
initLang();

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const gridEl = $('#grid');
const emptyEl = $('#empty');
const panelEl = $('#panel');
const statusEl = $('#panel-status');
const toggleBtn = $<HTMLButtonElement>('#panel-toggle');
const toastEl = $('#toast');
const toastText = $('#toast-text');
const undoBtn = $<HTMLButtonElement>('#toast-undo');

// Fill the page's static texts (data-i18n="key") in the language.
document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
  const value = t()[el.dataset.i18n as keyof Messages];
  if (typeof value === 'string') el.textContent = value;
});
toggleBtn.title = t().keyHintE;

const saved = loadLayout(widgets);
let layout: Layout = saved.items;
setGridSize(saved.grid);

/** Takes a new layout: saves and redraws. */
function commit(next: Layout, fresh?: string) {
  if (next === layout) return;
  layout = next;
  saveLayout({ grid: gridSize(), items: layout });
  grid.render(layout, fresh);
  emptyEl.hidden = layout.length > 0;
}

/** Switches to another grid size and takes the layout that fits it. */
function applyGrid(size: GridSize, next: Layout) {
  setGridSize(size);
  grid.setSize(size);
  gridSelect.value = String(GRID_SIZES.findIndex((g) => g.cols === size.cols && g.rows === size.rows));
  layout = [];
  commit(next);
}

function add(type: string, size: Size, col: number, row: number) {
  const uid = newUid();
  commit(addWidget(layout, { uid, type, size, col, row, config: {} }), uid);
}

// Removing, importing and changing the grid can be undone for a few seconds.
let undoState: SavedLayout | null = null;
let toastTimer = 0;

function commitWithUndo(next: Layout, message: string, size = gridSize()) {
  undoState = { grid: gridSize(), items: layout };
  if (size === gridSize()) commit(next);
  else applyGrid(size, next);
  toastText.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}

function remove(uid: string) {
  const widget = widgets.get(layout.find((p) => p.uid === uid)?.type ?? '');
  commitWithUndo(removeWidget(layout, uid), t().removed(widget ? text(widget.name) : 'Widget'));
}

function hideToast() {
  toastEl.hidden = true;
  undoState = null;
}

undoBtn.addEventListener('click', () => {
  if (undoState) applyGrid(undoState.grid, undoState.items);
  hideToast();
});

const grid = createGrid(gridEl, {
  onDrop(drag: Drag, col, row) {
    if (drag.kind === 'new') add(drag.type, drag.size, col, row);
    else commit(moveWidget(layout, drag.uid, col, row));
  },
  onRemove: remove,
  onResize: (uid, size) => commit(resizeWidget(layout, uid, size)),
  onSettings(uid) {
    const placement = layout.find((p) => p.uid === uid);
    const widget = widgets.get(placement?.type ?? '');
    if (!placement || !widget?.settings) return;
    openSettings({
      title: text(widget.name),
      settings: widget.settings,
      config: { ...widget.defaults, ...placement.config },
      // Redraw so the widget shows the change right away.
      onChange: (patch) => commit(updateConfig(layout, uid, patch)),
      onClose: () => grid.focusSettings(uid),
    });
  },
  onDetails(uid) {
    const placement = layout.find((p) => p.uid === uid);
    const widget = widgets.get(placement?.type ?? '');
    if (!placement || !widget) return;
    let removed = false;
    openSettings({
      title: text(widget.name),
      settings: widget.settings ?? [],
      config: { ...widget.defaults, ...placement.config },
      onChange: (patch) => commit(updateConfig(layout, uid, patch)),
      size: {
        options: sizesInOrder(widget.sizes),
        current: placement.size,
        fits: (size) => resizeWidget(layout, uid, size) !== layout,
        onChange: (size) => commit(resizeWidget(layout, uid, size)),
      },
      onRemove() {
        removed = true;
        remove(uid);
      },
      onClose: () => (removed ? toggleBtn.focus() : grid.focusSettings(uid)),
    });
  },
  onConfig(uid, patch) {
    // Only save; the widget updates its display itself.
    layout = updateConfig(layout, uid, patch);
    saveLayout({ grid: gridSize(), items: layout });
  },
});

createPanel($('#widget-list'), (type, size) => {
  const spot = findFreeSpot(layout, size);
  statusEl.textContent = spot ? '' : t().noFreeCell;
  if (spot) add(type, size, spot.col, spot.row);
});

// Export and import the layout as a file.
const exportBtn = $<HTMLButtonElement>('#layout-export');
const importBtn = $<HTMLButtonElement>('#layout-import');
const fileInput = $<HTMLInputElement>('#layout-file');
exportBtn.prepend(icon(Download, 'size-4'));
importBtn.prepend(icon(Upload, 'size-4'));

exportBtn.addEventListener('click', () => {
  const url = URL.createObjectURL(
    new Blob([serializeLayout({ grid: gridSize(), items: layout })], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `ezstart-layout-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
});

importBtn.addEventListener('click', () => fileInput.click());

// Templates: a ready-made layout instead of the current one (undoable).
const templatesBtn = $<HTMLButtonElement>('#layout-templates');
templatesBtn.prepend(icon(LayoutTemplate, 'size-4'));
templatesBtn.addEventListener('click', () =>
  openTemplates({
    welcome: false,
    widgets,
    onPick: (template) =>
      commitWithUndo(templateLayout(template, widgets), t().templateLoaded(templateName(template)), DEFAULT_GRID),
    onClose: () => templatesBtn.focus(),
  }),
);
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  const imported = parseLayout(await file.text(), widgets);
  if (!imported) {
    statusEl.textContent = t().invalidFile;
    return;
  }
  statusEl.textContent = '';
  commitWithUndo(imported.items, t().imported, imported.grid);
});

// The grid size: a few fixed choices. Widgets that no longer fit move or, if there is no room, are removed (undoable).
const gridSelect = $<HTMLSelectElement>('#grid-size');
GRID_SIZES.forEach(({ cols, rows }, index) => gridSelect.add(new Option(t().gridOption(cols, rows), String(index))));
gridSelect.value = String(GRID_SIZES.findIndex((g) => g.cols === gridSize().cols && g.rows === gridSize().rows));
$('#grid-picker').append(icon(ChevronsUpDown, 'pointer-events-none absolute right-0 size-4 text-label-2'));
gridSelect.addEventListener('change', () => {
  const size = GRID_SIZES[Number(gridSelect.value)];
  const fitted = fitLayout(layout, size);
  if (fitted.dropped) commitWithUndo(fitted.layout, t().gridDropped(fitted.dropped), size);
  else if (fitted.moved) commitWithUndo(fitted.layout, t().gridMoved(fitted.moved), size);
  else applyGrid(size, fitted.layout);
});

// Pick the language by hand. The page then reloads so everything appears in the new language.
const languageSelect = $<HTMLSelectElement>('#language');
const choice = loadLangChoice();
for (const value of ['auto', ...LANGS] as LangChoice[]) {
  const label = value === 'auto' ? t().languageAuto : LANG_NAMES[value];
  languageSelect.add(new Option(label, value, false, value === choice));
}
$('#language-picker').append(icon(ChevronsUpDown, 'pointer-events-none absolute right-0 size-4 text-label-2'));
languageSelect.addEventListener('change', () => {
  saveLangChoice(languageSelect.value as LangChoice);
  location.reload();
});

function setEditing(editing: boolean) {
  document.body.classList.toggle('is-editing', editing);
  panelEl.inert = !editing;
  toggleBtn.setAttribute('aria-expanded', String(editing));
  toggleBtn.textContent = editing ? t().done : t().customize;
  statusEl.textContent = '';
  grid.setEditing(editing);
}

toggleBtn.addEventListener('click', () => setEditing(!document.body.classList.contains('is-editing')));

function showShortcuts() {
  const previous = document.activeElement as HTMLElement | null;
  openShortcuts(() => previous?.focus());
}
$('#shortcuts-open').addEventListener('click', showShortcuts);

document.addEventListener('keydown', (e) => {
  // An open sheet handles its own keys (Escape closes only the sheet).
  if (sheetOpen() || e.defaultPrevented) return;
  if (e.key === 'Escape') {
    setEditing(false);
    return;
  }
  const editing = document.body.classList.contains('is-editing');
  switch (shortcutFor(e, isTyping(e.target))) {
    case 'search': {
      const search = gridEl.querySelector<HTMLInputElement>('input[type="search"]');
      if (!search) return;
      e.preventDefault(); // otherwise the slash ends up in the search field
      if (editing) setEditing(false);
      search.focus();
      break;
    }
    case 'edit':
      e.preventDefault();
      setEditing(!editing);
      break;
    case 'help':
      e.preventDefault();
      showShortcuts();
      break;
  }
});

grid.render(layout);
emptyEl.hidden = layout.length > 0;
setEditing(false);

// The tour: a few bubbles at the real controls. It switches customizing on for
// the panel and restores it afterwards.
function tour(onEnd: () => void) {
  const m = t();
  const phone = matchMedia('(max-width: 899px)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const wasEditing = document.body.classList.contains('is-editing');
  const visible = (el: HTMLElement | null) => (el?.getClientRects().length ? el : null);
  // Switches customizing for a step; true if that changed it, so the tour waits for the panel.
  const editing = (on: boolean) => {
    const changed = document.body.classList.contains('is-editing') !== on;
    setEditing(on);
    return changed;
  };
  const steps: TourStep[] = [
    { target: () => toggleBtn, title: m.tourCustomizeTitle, text: m.tourCustomizeText },
    {
      target: () => $('#widget-list > li'),
      title: m.tourAddTitle,
      text: touch ? m.tourAddTextTouch : m.tourAddText,
      enter: () => editing(true),
    },
  ];
  if (layout.length) {
    steps.push({
      target: () => gridEl.querySelector('article'),
      title: m.tourWidgetTitle,
      text: phone ? m.tourWidgetTextPhone : m.tourWidgetText,
    });
  }
  steps.push({
    target: () => $('section[aria-labelledby="layout-title"]'),
    title: m.tourMoreTitle,
    text: m.tourMoreText,
  });
  if (visible($('#shortcuts-open'))) {
    steps.push({ target: () => visible($('#shortcuts-open')), title: m.tourKeysTitle, text: m.tourKeysText });
  }
  // Before the first step, customizing is as it was; the second switches it on.
  steps[0].enter = () => editing(wasEditing);
  startTour(steps, () => {
    setEditing(wasEditing);
    onEnd();
  });
}

const tourBtn = $<HTMLButtonElement>('#tour-start');
tourBtn.prepend(icon(Signpost, 'size-4'));
tourBtn.addEventListener('click', () => tour(() => tourBtn.focus()));

// First visit: pick a template, then (unless switched off) the tour. Closing keeps
// the classic layout; either way it is saved, so the welcome doesn't come back.
if (isFirstVisit()) {
  const focusSearch = () => gridEl.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  openTemplates({
    welcome: true,
    widgets,
    onPick: (template) => applyGrid(DEFAULT_GRID, templateLayout(template, widgets)),
    onClose(withTour) {
      saveLayout({ grid: gridSize(), items: layout });
      if (withTour) tour(focusSearch);
      else focusSearch();
    },
  });
}

// Offline and instant loading (only in the build, so development isn't served from the cache).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('EZStart: offline mode not available.', error);
  });
}
