import type { Size } from './types';

/** What is being dragged: a new widget from the panel or a widget on the grid. */
export type Drag = { kind: 'new'; type: string; size: Size } | { kind: 'move'; uid: string; size: Size };

/** Where a touch drag can land: the grid. */
export interface DropTarget {
  /** Highlights the spot; returns whether the drag fits there. */
  over(drag: Drag, col: number, row: number): boolean;
  drop(drag: Drag, col: number, row: number): void;
  clear(): void;
}

// While dragging over a cell, the browser doesn't reveal what is being dragged,
// so we keep track of it here.
let current: Drag | null = null;
let target: DropTarget | null = null;

export function setDropTarget(next: DropTarget): void {
  target = next;
}

export function startDrag(event: DragEvent, drag: Drag): void {
  current = drag;
  event.dataTransfer?.setData('text/plain', drag.kind === 'new' ? drag.type : drag.uid);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = drag.kind === 'new' ? 'copy' : 'move';
  // Make widgets transparent to pointer events only after the drag started, or the browser cancels it.
  setTimeout(() => document.body.classList.add('is-dragging'));
}

export function currentDrag(): Drag | null {
  return current;
}

export function endDrag(): void {
  current = null;
  document.body.classList.remove('is-dragging');
}

/** How far a finger moves before a press counts as a drag, in pixels. */
const SLOP = 8;

/**
 * Dragging with a finger or pen. Phones don't run the browser's drag and drop
 * reliably (on iOS it doesn't reach the grid), so touch drags follow the pointer:
 * a copy of the element moves with the finger, and the cell under it is the target.
 *
 * With `hold` (ms) the drag starts only after a long press, for elements in a
 * scrolling list, so a swipe still scrolls. Without it, moving starts the drag;
 * the element then needs `touch-action: none`.
 */
export function touchDrag(el: HTMLElement, getDrag: () => Drag | null, { hold = 0 } = {}): void {
  let dragging = false;
  // Keeps the page from scrolling while dragging. Registered up front: browsers decide
  // at the touch's start whether a script may stop the scroll.
  el.addEventListener(
    'touchmove',
    (e) => {
      if (dragging) e.preventDefault();
    },
    { passive: false },
  );

  el.addEventListener('pointerdown', (down) => {
    if (down.pointerType === 'mouse' || !down.isPrimary) return;
    if ((down.target as Element).closest('button, a, input, select, textarea')) return;
    const drag = getDrag();
    if (!drag) return;

    // The browser's own drag would take over a long press on iOS.
    const draggable = el.draggable;
    el.draggable = false;
    let ghost: HTMLElement | null = null;
    let offset = { x: 0, y: 0 };
    let spot: [number, number] | null = null;
    const timer = hold ? setTimeout(begin, hold) : 0;

    function begin() {
      const rect = el.getBoundingClientRect();
      offset = { x: down.clientX - rect.left, y: down.clientY - rect.top };
      ghost = el.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      Object.assign(ghost.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        margin: '0',
        zIndex: '50',
        opacity: '0.9',
        pointerEvents: 'none',
        boxShadow: '0 12px 32px rgb(0 0 0 / 0.25)',
      });
      place(down.clientX, down.clientY);
      document.body.append(ghost);
      dragging = true;
      current = drag;
      document.body.classList.add('is-dragging');
    }

    function place(x: number, y: number) {
      ghost?.style.setProperty('transform', `translate(${x - offset.x}px, ${y - offset.y}px) scale(1.04)`);
    }

    function onMove(e: PointerEvent) {
      if (e.pointerId !== down.pointerId) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < SLOP) return;
        // Moved before the long press: that's a scroll, not a drag.
        if (hold) return finish();
        begin();
      }
      place(e.clientX, e.clientY);
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
      if (!cell) {
        spot = null;
        target?.clear();
        return;
      }
      const col = Number(cell.dataset.col);
      const row = Number(cell.dataset.row);
      spot = target?.over(drag!, col, row) ? [col, row] : null;
    }

    function onUp(e: PointerEvent) {
      if (e.pointerId !== down.pointerId) return;
      const dropAt = e.type === 'pointerup' ? spot : null;
      const dragged = !!ghost;
      finish();
      if (dropAt) target?.drop(drag!, dropAt[0], dropAt[1]);
      // A drag isn't also a tap.
      if (dragged) {
        const swallow = (click: Event) => click.stopPropagation();
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 400);
      }
    }

    function finish() {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.draggable = draggable;
      dragging = false;
      if (ghost) {
        ghost.remove();
        ghost = null;
        target?.clear();
        endDrag();
      }
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}
