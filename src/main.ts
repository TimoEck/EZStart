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

const gridEl = document.querySelector<HTMLElement>('#grid')!;
const panelEl = document.querySelector<HTMLElement>('#panel')!;
const listEl = document.querySelector<HTMLElement>('#widget-list')!;
const statusEl = document.querySelector<HTMLElement>('#panel-status')!;
const toggleBtn = document.querySelector<HTMLButtonElement>('#panel-toggle')!;
const closeBtn = document.querySelector<HTMLButtonElement>('#panel-close')!;

let layout: Layout = loadLayout(new Set(widgets.keys()));

/** Neues Layout übernehmen: speichern und neu zeichnen. */
function commit(next: Layout) {
  if (next === layout) return;
  layout = next;
  saveLayout(layout);
  grid.render(layout);
}

function add(type: string, size: Size, col: number, row: number) {
  commit(addWidget(layout, { uid: newUid(), type, size, col, row, config: {} }));
}

const grid = createGrid(gridEl, {
  onDrop(drag: Drag, col, row) {
    if (drag.kind === 'new') add(drag.type, drag.size, col, row);
    else commit(moveWidget(layout, drag.uid, col, row));
  },
  onRemove: (uid) => commit(removeWidget(layout, uid)),
  onConfig(uid, patch) {
    // Nur speichern; das Widget aktualisiert seine Anzeige selbst.
    layout = updateConfig(layout, uid, patch);
    saveLayout(layout);
  },
});

createPanel(listEl, (type, size) => {
  const spot = findFreeSpot(layout, size);
  statusEl.textContent = spot ? '' : 'Für diese Größe ist kein Platz mehr frei.';
  if (spot) add(type, size, spot.col, spot.row);
});

function setEditing(editing: boolean) {
  document.body.classList.toggle('is-editing', editing);
  panelEl.inert = !editing;
  toggleBtn.setAttribute('aria-expanded', String(editing));
  toggleBtn.textContent = editing ? 'Fertig' : '+ Widgets';
  statusEl.textContent = '';
  grid.setEditing(editing);
}

toggleBtn.addEventListener('click', () => setEditing(!document.body.classList.contains('is-editing')));
closeBtn.addEventListener('click', () => setEditing(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setEditing(false);
});

grid.render(layout);
setEditing(false);
