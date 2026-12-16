import { Settings, X } from 'lucide';
import { currentDrag, endDrag, startDrag, type Drag } from './drag';
import { cellsOf, COLS, makeRoom, resizeWidget, ROWS, type Layout } from './layout';
import { icon } from './icon';
import { widgets } from './registry';
import { lang, locale, text } from '../i18n';
import { t } from '../i18n/messages';
import { SIZE_LABEL, SIZE_WIDTH, type Size } from './types';

export interface GridHandlers {
  onDrop(drag: Drag, col: number, row: number): void;
  onRemove(uid: string): void;
  onResize(uid: string, size: Size): void;
  onSettings(uid: string): void;
  onConfig(uid: string, patch: Record<string, unknown>): void;
}

const CELL_CLASS =
  'rounded-widget border-2 border-dashed border-transparent motion-safe:transition-colors editing:border-separator ' +
  'data-[drop=ok]:border-solid data-[drop=ok]:border-accent data-[drop=ok]:bg-accent/10';

const WIDGET_CLASS =
  'relative z-10 min-w-0 overflow-hidden rounded-widget bg-cell [container-type:size] ' +
  'shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_rgb(0_0_0/0.05)] dark:shadow-none ' +
  'editing:cursor-grab editing:ring-1 editing:ring-separator dragging:pointer-events-none dragging:opacity-50';

const REMOVE_CLASS =
  'absolute left-3 top-3 z-10 hidden size-7 place-items-center rounded-full bg-label text-cell editing:grid ' +
  "before:absolute before:-inset-2 before:content-['']";

const SETTINGS_CLASS =
  'absolute right-3 top-3 z-10 hidden size-7 place-items-center rounded-full bg-bg text-label ring-1 ring-separator editing:grid ' +
  "before:absolute before:-inset-2 before:content-['']";

// Segmented Control für die Größe, unten mittig, nur im Bearbeiten-Modus.
const SIZES_CLASS =
  'absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-[9px] bg-bg p-0.5 ring-1 ring-separator editing:flex';
const SEGMENT_CLASS =
  'h-7 min-w-9 rounded-[7px] px-2 text-[13px] font-medium text-label aria-checked:bg-cell aria-checked:shadow-sm ' +
  'disabled:text-label-2 disabled:opacity-50';

const KEY_MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Das 3×3-Raster: zeichnet die Widgets und nimmt gezogene Widgets an. */
export function createGrid(root: HTMLElement, handlers: GridHandlers) {
  let layout: Layout = [];
  let cleanups: Array<() => void> = [];
  let dropped: string | undefined;
  const cells = new Map<string, HTMLElement>();

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = document.createElement('div');
      cell.className = CELL_CLASS;
      cell.style.gridArea = `${row + 1} / ${col + 1}`;
      cell.addEventListener('dragover', (e) => highlight(e, col, row));
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        const drag = currentDrag();
        clearHighlight();
        if (!drag) return;
        // Das abgelegte Widget erscheint direkt am Ziel, nur die anderen gleiten.
        if (drag.kind === 'move') dropped = drag.uid;
        handlers.onDrop(drag, col, row);
        dropped = undefined;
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

  /** Nur ein passender Platz wird markiert; sonst zeigt der Browser „nicht erlaubt“. */
  function highlight(event: DragEvent, col: number, row: number) {
    const drag = currentDrag();
    if (!drag) return;
    const spot = { col, row, size: drag.size };
    clearHighlight();
    // Passt es, wenn die anderen Widgets der Zeile zur Seite rücken?
    if (!makeRoom(layout, spot, drag.kind === 'move' ? drag.uid : undefined)) return;
    for (const [c, r] of cellsOf(spot)) cells.get(`${c},${r}`)!.dataset.drop = 'ok';
    event.preventDefault(); // erlaubt das Ablegen
    if (event.dataTransfer) event.dataTransfer.dropEffect = drag.kind === 'new' ? 'copy' : 'move';
  }

  function clearHighlight() {
    cells.forEach((cell) => delete cell.dataset.drop);
  }

  function isEditing() {
    return document.body.classList.contains('is-editing');
  }

  /**
   * Zeichnet alle Widgets neu. `fresh` bekommt eine kurze Einblend-Animation;
   * Widgets, die ihren Platz ändern, gleiten von der alten an die neue Stelle.
   */
  function render(next: Layout, fresh?: string) {
    layout = next;
    cleanups.forEach((cleanup) => cleanup());
    cleanups = [];
    const before = new Map<string, DOMRect>();
    root.querySelectorAll<HTMLElement>('article').forEach((el) => {
      before.set(el.dataset.uid!, el.getBoundingClientRect());
      el.remove();
    });

    for (const placement of layout) {
      const widget = widgets.get(placement.type);
      if (!widget) continue;
      const name = text(widget.name);

      const article = document.createElement('article');
      article.className = WIDGET_CLASS + (placement.uid === fresh ? ' motion-safe:animate-appear' : '');
      article.dataset.uid = placement.uid;
      article.style.gridColumn = `${placement.col + 1} / span ${SIZE_WIDTH[placement.size]}`;
      article.style.gridRow = `${placement.row + 1}`;
      article.setAttribute(
        'aria-label',
        t().widgetLabel(name, SIZE_LABEL[placement.size], placement.row + 1, placement.col + 1),
      );
      article.draggable = isEditing();
      article.tabIndex = isEditing() ? 0 : -1;
      article.addEventListener('dragstart', (e) =>
        startDrag(e, { kind: 'move', uid: placement.uid, size: placement.size }),
      );
      article.addEventListener('dragend', endDrag);

      // Tastatur statt Ziehen: Pfeiltasten verschieben, Entf/Rücktaste entfernt.
      article.addEventListener('keydown', (e) => {
        if (!isEditing() || e.target !== article) return;
        const move = KEY_MOVES[e.key];
        if (move) {
          e.preventDefault();
          const drag: Drag = { kind: 'move', uid: placement.uid, size: placement.size };
          // Seitwärts notfalls weiter springen, um an einem breiten Nachbarn vorbeizukommen.
          for (let step = 1; step < (move[0] ? COLS : 2); step++) {
            const col = placement.col + move[0] * step;
            const row = placement.row + move[1] * step;
            if (makeRoom(layout, { col, row, size: placement.size }, placement.uid)) {
              handlers.onDrop(drag, col, row);
              break;
            }
          }
          focus(placement.uid);
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          handlers.onRemove(placement.uid);
        }
      });

      // Im Bearbeiten-Modus tritt der Inhalt zurück und reagiert nicht auf Klicks,
      // damit Verschieben, Größe und Entfernen im Vordergrund stehen.
      const content = document.createElement('div');
      content.className = 'size-full motion-safe:transition-opacity editing:pointer-events-none editing:opacity-40';
      const body = document.createElement('div');
      body.className = 'size-full';
      content.append(body);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = REMOVE_CLASS;
      remove.append(icon(X, 'size-4', 2.5));
      remove.setAttribute('aria-label', t().remove(name));
      remove.addEventListener('click', () => handlers.onRemove(placement.uid));

      article.append(content, remove);

      if (widget.settings?.length) {
        const settings = document.createElement('button');
        settings.type = 'button';
        settings.className = SETTINGS_CLASS;
        settings.dataset.settings = '';
        settings.append(icon(Settings, 'size-4'));
        settings.setAttribute('aria-label', t().settingsFor(name));
        settings.addEventListener('click', () => handlers.onSettings(placement.uid));
        article.append(settings);
      }

      // Größe ändern: nur Größen, die das Widget kann; was in der Zeile nicht passt, ist gesperrt.
      if (widget.sizes.length > 1) {
        const sizes = document.createElement('div');
        sizes.className = SIZES_CLASS;
        sizes.setAttribute('role', 'radiogroup');
        sizes.setAttribute('aria-label', t().sizeOf(name));
        for (const option of widget.sizes) {
          const segment = document.createElement('button');
          segment.type = 'button';
          segment.className = SEGMENT_CLASS;
          segment.textContent = SIZE_LABEL[option];
          segment.setAttribute('role', 'radio');
          segment.setAttribute('aria-checked', String(option === placement.size));
          const fits = option === placement.size || resizeWidget(layout, placement.uid, option) !== layout;
          segment.disabled = !fits;
          if (!fits) segment.title = t().noRoomInRow;
          segment.addEventListener('click', () => {
            handlers.onResize(placement.uid, option);
            focus(placement.uid);
          });
          sizes.append(segment);
        }
        article.append(sizes);
      }
      root.append(article);

      try {
        const cleanup = widget.mount(body, {
          size: placement.size,
          lang: lang(),
          locale: locale(),
          config: { ...widget.defaults, ...placement.config },
          setConfig: (patch) => handlers.onConfig(placement.uid, patch as Record<string, unknown>),
        });
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      } catch (error) {
        console.error(`EZStart: Widget "${widget.id}" konnte nicht gezeichnet werden.`, error);
        body.className = 'grid size-full place-items-center p-4 text-center text-[15px] text-label-2';
        body.textContent = t().widgetFailed;
      }
    }

    slide(before, fresh);
  }

  /** Lässt verschobene oder in der Größe geänderte Widgets von ihrer alten Stelle her gleiten. */
  function slide(before: Map<string, DOMRect>, fresh?: string) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll<HTMLElement>('article').forEach((el) => {
      const uid = el.dataset.uid!;
      const from = before.get(uid);
      if (!from || uid === fresh || uid === dropped) return;
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const sx = from.width / to.width;
      const sy = from.height / to.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
      el.animate(
        [
          { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          { transformOrigin: 'top left', transform: 'none' },
        ],
        { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
      );
    });
  }

  function focus(uid: string) {
    root.querySelector<HTMLElement>(`article[data-uid="${uid}"]`)?.focus();
  }

  function setEditing(editing: boolean) {
    root.querySelectorAll<HTMLElement>('article').forEach((el) => {
      el.draggable = editing;
      el.tabIndex = editing ? 0 : -1;
    });
  }

  /** Fokus zurück auf das ⚙︎ eines Widgets, z. B. nach dem Schließen der Einstellungen. */
  function focusSettings(uid: string) {
    root.querySelector<HTMLElement>(`article[data-uid="${uid}"] [data-settings]`)?.focus();
  }

  return { render, setEditing, focusSettings };
}
