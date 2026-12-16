import { ChevronsUpDown, Download, Upload } from 'lucide';
import './style.css';
import type { Drag } from './core/drag';
import { createGrid } from './core/grid';
import { icon } from './core/icon';
import {
  addWidget, findFreeSpot, moveWidget, newUid, removeWidget, resizeWidget, updateConfig, type Layout,
} from './core/layout';
import { createPanel } from './core/panel';
import { widgets } from './core/registry';
import { openSettings } from './core/settings';
import { sheetOpen } from './core/sheet';
import { isTyping, openShortcuts, shortcutFor } from './core/shortcuts';
import { loadLayout, parseLayout, saveLayout, serializeLayout } from './core/storage';
import type { Size } from './core/types';
import { initLang, LANG_NAMES, LANGS, loadLangChoice, saveLangChoice, text, type LangChoice } from './i18n';
import { t, type Messages } from './i18n/messages';

// Sprache zuerst festlegen, alles danach zeichnet in ihr.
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

// Feste Texte der Seite (data-i18n="schlüssel") in der Sprache füllen.
document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
  const value = t()[el.dataset.i18n as keyof Messages];
  if (typeof value === 'string') el.textContent = value;
});
toggleBtn.title = t().keyHintE;

let layout: Layout = loadLayout(new Set(widgets.keys()));

/** Neues Layout übernehmen: speichern und neu zeichnen. */
function commit(next: Layout, fresh?: string) {
  if (next === layout) return;
  layout = next;
  saveLayout(layout);
  grid.render(layout, fresh);
  emptyEl.hidden = layout.length > 0;
}

function add(type: string, size: Size, col: number, row: number) {
  const uid = newUid();
  commit(addWidget(layout, { uid, type, size, col, row, config: {} }), uid);
}

// Entfernen und Importieren lassen sich ein paar Sekunden lang widerrufen.
let undoLayout: Layout | null = null;
let toastTimer = 0;

function commitWithUndo(next: Layout, message: string) {
  undoLayout = layout;
  commit(next);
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
  undoLayout = null;
}

undoBtn.addEventListener('click', () => {
  if (undoLayout) commit(undoLayout);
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
      // Neu zeichnen, damit das Widget die Änderung sofort zeigt.
      onChange: (patch) => commit(updateConfig(layout, uid, patch)),
      onClose: () => grid.focusSettings(uid),
    });
  },
  onConfig(uid, patch) {
    // Nur speichern; das Widget aktualisiert seine Anzeige selbst.
    layout = updateConfig(layout, uid, patch);
    saveLayout(layout);
  },
});

createPanel($('#widget-list'), (type, size) => {
  const spot = findFreeSpot(layout, size);
  statusEl.textContent = spot ? '' : t().noFreeCell;
  if (spot) add(type, size, spot.col, spot.row);
});

// Layout als Datei exportieren und importieren.
const exportBtn = $<HTMLButtonElement>('#layout-export');
const importBtn = $<HTMLButtonElement>('#layout-import');
const fileInput = $<HTMLInputElement>('#layout-file');
exportBtn.prepend(icon(Download, 'size-4'));
importBtn.prepend(icon(Upload, 'size-4'));

exportBtn.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([serializeLayout(layout)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `ezstart-layout-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
});

importBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  const imported = parseLayout(await file.text(), new Set(widgets.keys()));
  if (!imported) {
    statusEl.textContent = t().invalidFile;
    return;
  }
  statusEl.textContent = '';
  commitWithUndo(imported, t().imported);
});

// Sprache von Hand wählen. Die Seite lädt danach neu, damit alles in der neuen Sprache erscheint.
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
  // Ein offenes Blatt behandelt seine Tasten selbst (Escape schließt nur das Blatt).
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
      e.preventDefault(); // sonst landet der Schrägstrich im Suchfeld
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

// Offline und sofortiges Laden (nur im Build, damit die Entwicklung nicht aus dem Speicher kommt).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.warn('EZStart: Offline-Modus nicht verfügbar.', error);
  });
}
