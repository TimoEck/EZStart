import './style.css';
import type { Drag } from './core/drag';
import { createGrid } from './core/grid';
import {
  addWidget, findFreeSpot, moveWidget, newUid, removeWidget, updateConfig, type Layout,
} from './core/layout';
import { createPanel } from './core/panel';
import { widgets } from './core/registry';
import { loadLayout, saveLayout } from './core/storage';
import type { Size } from './core/types';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

const gridEl = $('#grid');
const emptyEl = $('#empty');
const panelEl = $('#panel');
const statusEl = $('#panel-status');
const toggleBtn = $<HTMLButtonElement>('#panel-toggle');
const toastEl = $('#toast');
const toastText = $('#toast-text');
const undoBtn = $<HTMLButtonElement>('#toast-undo');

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

// Entfernen lässt sich ein paar Sekunden lang widerrufen.
let undoLayout: Layout | null = null;
let toastTimer = 0;

function remove(uid: string) {
  const name = widgets.get(layout.find((p) => p.uid === uid)?.type ?? '')?.name ?? 'Widget';
  undoLayout = layout;
  commit(removeWidget(layout, uid));
  toastText.textContent = `${name} entfernt`;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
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
  onConfig(uid, patch) {
    // Nur speichern; das Widget aktualisiert seine Anzeige selbst.
    layout = updateConfig(layout, uid, patch);
    saveLayout(layout);
  },
});

createPanel($('#widget-list'), (type, size) => {
  const spot = findFreeSpot(layout, size);
  statusEl.textContent = spot ? '' : 'Für diese Größe ist kein Feld mehr frei.';
  if (spot) add(type, size, spot.col, spot.row);
});

function setEditing(editing: boolean) {
  document.body.classList.toggle('is-editing', editing);
  panelEl.inert = !editing;
  toggleBtn.setAttribute('aria-expanded', String(editing));
  toggleBtn.textContent = editing ? 'Fertig' : 'Anpassen';
  statusEl.textContent = '';
  grid.setEditing(editing);
}

toggleBtn.addEventListener('click', () => setEditing(!document.body.classList.contains('is-editing')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setEditing(false);
});

grid.render(layout);
emptyEl.hidden = layout.length > 0;
setEditing(false);
