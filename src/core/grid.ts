import { currentDrag, endDrag, startDrag, type Drag } from './drag';
import { canPlace, cellsOf, COLS, ROWS, type Layout } from './layout';
import { widgets } from './registry';
import { SIZE_WIDTH } from './types';

export interface GridHandlers {
  onDrop(drag: Drag, col: number, row: number): void;
  onRemove(uid: string): void;
  onConfig(uid: string, patch: Record<string, unknown>): void;
}

/** Das 3×3-Raster: zeichnet die Widgets und nimmt gezogene Widgets an. */
export function createGrid(root: HTMLElement, handlers: GridHandlers) {
  let layout: Layout = [];
  let cleanups: Array<() => void> = [];
  const cells = new Map<string, HTMLElement>();

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.gridArea = `${row + 1} / ${col + 1}`;
      cell.addEventListener('dragover', (e) => highlight(e, col, row));
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        const drag = currentDrag();
        clearHighlight();
        if (drag) handlers.onDrop(drag, col, row);
      });
      cells.set(`${col},${row}`, cell);
      root.append(cell);
    }
  }

  root.addEventListener('dragleave', (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) clearHighlight();
  });
  // Auch abgebrochenes Ziehen (aus Panel oder Raster) hinterlässt keine Markierung.
  document.addEventListener('dragend', clearHighlight);

  function highlight(event: DragEvent, col: number, row: number) {
    const drag = currentDrag();
    if (!drag) return;
    const spot = { col, row, size: drag.size };
    const ok = canPlace(layout, spot, drag.kind === 'move' ? drag.uid : undefined);
    clearHighlight();
    for (const [c, r] of cellsOf(spot)) cells.get(`${c},${r}`)?.classList.add(ok ? 'cell--ok' : 'cell--bad');
    if (ok) {
      event.preventDefault(); // erlaubt das Ablegen
      if (event.dataTransfer) event.dataTransfer.dropEffect = drag.kind === 'new' ? 'copy' : 'move';
    }
  }

  function clearHighlight() {
    cells.forEach((cell) => cell.classList.remove('cell--ok', 'cell--bad'));
  }

  function render(next: Layout) {
    layout = next;
    cleanups.forEach((cleanup) => cleanup());
    cleanups = [];
    root.querySelectorAll('.widget').forEach((el) => el.remove());

    for (const placement of layout) {
      const widget = widgets.get(placement.type);
      if (!widget) continue;

      const article = document.createElement('article');
      article.className = 'widget';
      article.dataset.size = placement.size;
      article.dataset.type = placement.type;
      article.style.gridColumn = `${placement.col + 1} / span ${SIZE_WIDTH[placement.size]}`;
      article.style.gridRow = `${placement.row + 1}`;
      article.setAttribute('aria-label', widget.name);
      article.draggable = document.body.classList.contains('is-editing');
      article.addEventListener('dragstart', (e) =>
        startDrag(e, { kind: 'move', uid: placement.uid, size: placement.size }),
      );
      article.addEventListener('dragend', endDrag);

      const body = document.createElement('div');
      body.className = 'widget-body';

      const remove = document.createElement('button');
      remove.className = 'widget-remove';
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `${widget.name} entfernen`);
      remove.addEventListener('click', () => handlers.onRemove(placement.uid));

      article.append(body, remove);
      root.append(article);

      try {
        const cleanup = widget.mount(body, {
          size: placement.size,
          config: { ...widget.defaults, ...placement.config },
          setConfig: (patch) => handlers.onConfig(placement.uid, patch as Record<string, unknown>),
        });
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      } catch (error) {
        console.error(`EZStart: Widget "${widget.id}" konnte nicht gezeichnet werden.`, error);
        body.textContent = 'Widget konnte nicht geladen werden.';
      }
    }
  }

  function setEditing(editing: boolean) {
    root.querySelectorAll<HTMLElement>('.widget').forEach((el) => (el.draggable = editing));
  }

  return { render, setEditing };
}
