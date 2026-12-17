import { SIZE_WIDTH, type Size } from './types';

/**
 * What is being dragged: a new widget from the panel or a widget on the grid.
 * `grab` is which of the widget's cells the pointer holds (0 = leftmost), so it
 * lands where it is dropped rather than starting at the cell under the pointer.
 */
export type Drag = ({ kind: 'new'; type: string } | { kind: 'move'; uid: string }) & { size: Size; grab?: number };

/** Which of the widget's cells is under the pointer, from its position in the element. */
function grabbed(el: Element, clientX: number, size: Size): number {
  const rect = el.getBoundingClientRect();
  const width = SIZE_WIDTH[size];
  return Math.min(width - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * width)));
}

/** Where a touch drag can land: the grid. Positions are the pointer's, in the window. */
export interface DropTarget {
  /** Highlights the spot; returns whether the drag fits there. */
  over(drag: Drag, x: number, y: number): boolean;
  drop(drag: Drag, x: number, y: number): void;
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
  current = { ...drag, grab: grabbed(event.currentTarget as Element, event.clientX, drag.size) };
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
    const found = getDrag();
    if (!found) return;
    const drag: Drag = { ...found, grab: grabbed(el, down.clientX, found.size) };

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
      // Only over the grid, not over the panel or a button above it.
      if (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop-area]')) {
        spot = target?.over(drag, e.clientX, e.clientY) ? [e.clientX, e.clientY] : null;
      } else {
        spot = null;
        target?.clear();
      }
    }

    function onUp(e: PointerEvent) {
      if (e.pointerId !== down.pointerId) return;
      const dropAt = e.type === 'pointerup' ? spot : null;
      const dragged = !!ghost;
      finish();
      if (dropAt) target?.drop(drag, dropAt[0], dropAt[1]);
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
