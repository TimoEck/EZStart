import { Ellipsis, Settings, X } from 'lucide';
import { lang, locale, text } from '../i18n';
import { t } from '../i18n/messages';
import { currentDrag, type Drag, endDrag, setDropTarget, startDrag, touchDrag } from './drag';
import { icon } from './icon';
import { cellsOf, type GridSize, gridSize, type Layout, makeRoom, moveWidget, resizeWidget } from './layout';
import { widgets } from './registry';
import { SIZE_LABEL, SIZE_WIDTH, type Size, sizesInOrder } from './types';

export interface GridHandlers {
  onDrop(drag: Drag, col: number, row: number): void;
  onRemove(uid: string): void;
  onResize(uid: string, size: Size): void;
  onSettings(uid: string): void;
  /** On phones: one sheet with size, settings and remove. */
  onDetails(uid: string): void;
  onConfig(uid: string, patch: Record<string, unknown>): void;
}

const CELL_CLASS =
  'rounded-widget border-2 border-dashed border-transparent motion-safe:transition-colors editing:border-separator ' +
  'data-[drop=ok]:border-solid data-[drop=ok]:border-accent data-[drop=ok]:bg-accent/10';

const WIDGET_CLASS =
  'relative z-10 min-w-0 overflow-hidden rounded-widget bg-cell [container-type:size] ' +
  'shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_rgb(0_0_0/0.05)] dark:shadow-none ' +
  'editing:cursor-grab editing:touch-none editing:select-none editing:[-webkit-touch-callout:none] ' +
  'editing:ring-1 editing:ring-separator dragging:pointer-events-none dragging:opacity-50';

const REMOVE_CLASS =
  'absolute left-3 top-3 z-10 hidden size-7 place-items-center rounded-full bg-label text-cell editing:grid ' +
  "before:absolute before:-inset-2 before:content-['']";

// On phones the widget's options are one sheet (`…`), instead of ⚙︎ and the sizes on the widget.
const PHONE = '(max-width: 899px)';

const SETTINGS_CLASS =
  'absolute right-3 top-3 z-10 hidden size-7 place-items-center rounded-full bg-bg text-label ring-1 ring-separator min-[900px]:editing:grid ' +
  "before:absolute before:-inset-2 before:content-['']";

// Segmented control for the size, bottom center, only while customizing.
const SIZES_CLASS =
  'absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-[9px] bg-bg p-0.5 ring-1 ring-separator min-[900px]:editing:flex';
const SEGMENT_CLASS =
  'h-7 min-w-9 rounded-[7px] px-2 text-[13px] font-medium text-label aria-checked:bg-cell aria-checked:shadow-sm ' +
  'disabled:text-label-2 disabled:opacity-50';

const KEY_MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// Literal class names, so Tailwind finds them. The grid uses the full width of the window.
const COLS_CLASS: Record<number, string> = { 3: 'grid-cols-3', 4: 'grid-cols-4' };
const ROWS_CLASS: Record<number, string> = { 3: 'grid-rows-3', 4: 'grid-rows-4' };

/** The grid: draws the widgets and accepts dropped ones. */
export function createGrid(root: HTMLElement, handlers: GridHandlers) {
  let layout: Layout = [];
  let cleanups: Array<() => void> = [];
  let dropped: string | undefined;
  const cells = new Map<string, HTMLElement>();
  root.dataset.dropArea = '';

  /** Sets the columns and rows and lays out the empty cells for them. */
  function setSize({ cols, rows }: GridSize) {
    root.classList.remove(...Object.values(COLS_CLASS), ...Object.values(ROWS_CLASS));
    root.classList.add(COLS_CLASS[cols], ROWS_CLASS[rows]);
    cells.forEach((cell) => cell.remove());
    cells.clear();
    const fresh = document.createDocumentFragment();
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = document.createElement('div');
        cell.className = CELL_CLASS;
        cell.style.gridArea = `${row + 1} / ${col + 1}`;
        cells.set(`${col},${row}`, cell);
        fresh.append(cell);
      }
    }
    root.prepend(fresh);
  }
  setSize(gridSize());

  // Mouse drags (the browser's drag and drop): over a cell or a gap between cells.
  root.addEventListener('dragover', (e) => {
    const drag = currentDrag();
    if (!drag || !over(drag, e.clientX, e.clientY)) return;
    e.preventDefault(); // allows the drop
    if (e.dataTransfer) e.dataTransfer.dropEffect = drag.kind === 'new' ? 'copy' : 'move';
  });
  root.addEventListener('drop', (e) => {
    e.preventDefault();
    const drag = currentDrag();
    if (drag) drop(drag, e.clientX, e.clientY);
  });

  root.addEventListener('dragleave', (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) clearHighlight();
  });
  // A cancelled drag (from the panel or the grid) leaves no highlight behind either.
  document.addEventListener('dragend', clearHighlight);

  /**
   * Where a widget lands with the pointer at x, y: the cell under the pointer (in a
   * gap, the nearest one), shifted left by where the widget was grabbed and kept
   * inside the grid. Null if the pointer isn't over the grid.
   */
  function landing(drag: Drag, x: number, y: number): { col: number; row: number } | null {
    let nearest: string | undefined;
    let distance = Number.POSITIVE_INFINITY;
    for (const [key, cell] of cells) {
      const r = cell.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < distance) [nearest, distance] = [key, d];
    }
    // Gaps are at most 20 px wide; farther away is outside the grid.
    if (!nearest || distance > 12) return null;
    const [pointerCol, row] = nearest.split(',').map(Number);
    const col = Math.max(0, Math.min(pointerCol - (drag.grab ?? 0), gridSize().cols - SIZE_WIDTH[drag.size]));
    return { col, row };
  }

  /** Highlights the cells the drag would take with the pointer at x, y; returns whether it fits there. */
  function over(drag: Drag, x: number, y: number): boolean {
    clearHighlight();
    const spot = landing(drag, x, y);
    if (!spot || !fits(drag, spot.col, spot.row)) return false;
    for (const [c, r] of cellsOf({ ...spot, size: drag.size })) cells.get(`${c},${r}`)!.dataset.drop = 'ok';
    return true;
  }

  /** Does it fit if the other widgets in the row move aside (or, when moving, swap)? */
  function fits(drag: Drag, col: number, row: number): boolean {
    if (drag.kind === 'new') return !!makeRoom(layout, { col, row, size: drag.size });
    const item = layout.find((p) => p.uid === drag.uid);
    if (item?.col === col && item.row === row) return true;
    return moveWidget(layout, drag.uid, col, row) !== layout;
  }

  function drop(drag: Drag, x: number, y: number) {
    const spot = landing(drag, x, y);
    clearHighlight();
    if (!spot || !fits(drag, spot.col, spot.row)) return;
    // The dropped widget appears right at its target; only the others slide.
    if (drag.kind === 'move') dropped = drag.uid;
    handlers.onDrop(drag, spot.col, spot.row);
    dropped = undefined;
  }

  // Touch drags (see touchDrag) land here too.
  setDropTarget({ over, drop, clear: clearHighlight });

  function clearHighlight() {
    cells.forEach((cell) => delete cell.dataset.drop);
  }

  function isEditing() {
    return document.body.classList.contains('is-editing');
  }

  /**
   * Redraws all widgets. `fresh` gets a short appear animation; widgets that
   * change place slide from their old position to the new one.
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
      touchDrag(article, () => (isEditing() ? { kind: 'move', uid: placement.uid, size: placement.size } : null));
      // On phones, tapping a widget while customizing opens its options.
      article.addEventListener('click', (e) => {
        if (!isEditing() || !matchMedia(PHONE).matches) return;
        if ((e.target as Element).closest('button')) return;
        handlers.onDetails(placement.uid);
      });

      // Keyboard instead of dragging: arrow keys move, Delete/Backspace removes.
      article.addEventListener('keydown', (e) => {
        if (!isEditing() || e.target !== article) return;
        const move = KEY_MOVES[e.key];
        if (move) {
          e.preventDefault();
          const drag: Drag = { kind: 'move', uid: placement.uid, size: placement.size };
          // Sideways, jump further if needed to get past a wide neighbor.
          for (let step = 1; step < (move[0] ? gridSize().cols : 2); step++) {
            const col = placement.col + move[0] * step;
            const row = placement.row + move[1] * step;
            if (fits(drag, col, row)) {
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

      // While customizing, the content steps back and ignores clicks,
      // so moving, resizing and removing come first. It also moves in between
      // the buttons at the top and the sizes at the bottom, so they don't cover it;
      // as the size container it makes the content scale to the room left.
      const content = document.createElement('div');
      content.className =
        'size-full overflow-hidden [container-type:size] motion-safe:transition-[opacity,padding] ' +
        'editing:pointer-events-none min-[900px]:editing:opacity-40 min-[900px]:editing:py-11 max-[899px]:editing:px-2 max-[899px]:editing:pt-9 max-[899px]:editing:pb-2';
      // Inert as well, so keyboard and screen readers skip what can't be used while customizing.
      content.dataset.content = '';
      content.inert = isEditing();
      // The widget sets its own classes on `body`, so the core's go on a frame around it.
      const frame = document.createElement('div');
      frame.className = 'size-full editing:cramped:hidden max-[899px]:editing:hidden';
      const body = document.createElement('div');
      body.className = 'size-full';
      frame.append(body);
      // If the room is too small for the content, the widget's name stands in for it;
      // if there is no room even for that, the middle stays empty rather than overlap.
      // On phones the name and symbol always stand in, so each widget is easy to tell apart.
      const standIn = document.createElement('p');
      standIn.className =
        'hidden size-full content-center justify-items-center gap-1 px-2 text-center text-[15px] font-medium ' +
        'editing:cramped:grid editing:tiny:hidden max-[899px]:editing:grid';
      const standInName = document.createElement('span');
      standInName.className = 'max-w-full truncate';
      standInName.textContent = name;
      standIn.append(icon(widget.icon, 'hidden size-6 text-label-2 max-[899px]:block', 1.75), standInName);
      standIn.setAttribute('aria-hidden', 'true');
      content.append(frame, standIn);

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

      // On phones: one button for all options.
      const options = document.createElement('button');
      options.type = 'button';
      options.className = SETTINGS_CLASS.replace('min-[900px]:editing:grid', 'max-[899px]:editing:grid');
      options.append(icon(Ellipsis, 'size-4', 2.5));
      options.dataset.options = '';
      options.setAttribute('aria-label', t().optionsFor(name));
      options.addEventListener('click', () => handlers.onDetails(placement.uid));
      article.append(options);

      // Resize: only sizes the widget supports; what doesn't fit in the row is disabled.
      if (widget.sizes.length > 1) {
        const sizes = document.createElement('div');
        sizes.className = SIZES_CLASS;
        sizes.setAttribute('role', 'radiogroup');
        sizes.setAttribute('aria-label', t().sizeOf(name));
        for (const option of sizesInOrder(widget.sizes)) {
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
          t: widget.texts?.[lang()] ?? {},
          lang: lang(),
          locale: locale(),
          config: { ...widget.defaults, ...placement.config },
          setConfig: (patch) => handlers.onConfig(placement.uid, patch as Record<string, unknown>),
          openSettings: () => handlers.onSettings(placement.uid),
        });
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      } catch (error) {
        console.error(`EZStart: Widget "${widget.id}" could not be drawn.`, error);
        body.className = 'grid size-full place-items-center p-4 text-center text-[15px] text-label-2';
        body.textContent = t().widgetFailed;
      }
    }

    slide(before, fresh);
  }

  /** Slides moved or resized widgets in from their old position. */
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
    root.querySelectorAll<HTMLElement>('[data-content]').forEach((el) => {
      el.inert = editing;
    });
  }

  /**
   * After the settings sheet closes: back to ⚙︎ (or `…` on phones) while customizing;
   * otherwise (opened from inside the widget) to the widget's first control.
   */
  function focusSettings(uid: string) {
    const article = root.querySelector<HTMLElement>(`article[data-uid="${uid}"]`);
    const target = isEditing()
      ? article?.querySelector<HTMLElement>(matchMedia(PHONE).matches ? '[data-options]' : '[data-settings]')
      : article?.querySelector<HTMLElement>('[data-content] :is(a[href], button, input, select, textarea)');
    target?.focus();
  }

  return { render, setEditing, focusSettings, setSize };
}
