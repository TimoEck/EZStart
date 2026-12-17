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

/** Where a drag can land: the grid. Positions are the pointer's, in the window. */
export interface DropTarget {
  /** Highlights the spot; returns whether the drag fits there. */
  over(drag: Drag, x: number, y: number): boolean;
  drop(drag: Drag, x: number, y: number): void;
  clear(): void;
}

let target: DropTarget | null = null;

export function setDropTarget(next: DropTarget): void {
  target = next;
}

/** How far the pointer moves before a press counts as a drag, in pixels. */
const SLOP = 8;

/**
 * Dragging with mouse, finger or pen, the same way everywhere: a copy of the
 * element follows the pointer, and the cells it would take are highlighted.
 * (The browser's own drag and drop doesn't reach the grid on iOS, and on
 * desktops its drag image covers the highlight.)
 *
 * With `hold` (ms), a finger drag starts only after a long press, for elements
 * in a scrolling list, so a swipe still scrolls. Otherwise moving starts the
 * drag; for fingers the element then needs `touch-action: none`.
 */
export function pointerDrag(el: HTMLElement, getDrag: () => Drag | null, { hold = 0 } = {}): void {
  let dragging = false;
  // Keeps the page from scrolling while dragging with a finger. Registered up front:
  // browsers decide at the touch's start whether a script may stop the scroll.
  el.addEventListener(
    'touchmove',
    (e) => {
      if (dragging) e.preventDefault();
    },
    { passive: false },
  );

  el.addEventListener('pointerdown', (down) => {
    if (!down.isPrimary || down.button !== 0) return;
    if ((down.target as Element).closest('button, a, input, select, textarea')) return;
    const found = getDrag();
    if (!found) return;
    const drag: Drag = { ...found, grab: grabbed(el, down.clientX, found.size) };
    const mouse = down.pointerType === 'mouse';
    // No text selection or dragging of images inside; focus as a click would.
    if (mouse) {
      down.preventDefault();
      if (el.tabIndex >= 0) el.focus({ preventScroll: true });
    }

    let ghost: HTMLElement | null = null;
    let offset = { x: 0, y: 0 };
    let spot: [number, number] | null = null;
    const wait = hold && !mouse;
    const timer = wait ? setTimeout(begin, hold) : 0;

    function begin() {
      const rect = el.getBoundingClientRect();
      offset = { x: down.clientX - rect.left, y: down.clientY - rect.top };
      ghost = el.cloneNode(true) as HTMLElement;
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.classList.add('drag-ghost');
      Object.assign(ghost.style, { width: `${rect.width}px`, height: `${rect.height}px` });
      place(down.clientX, down.clientY);
      document.body.append(ghost);
      dragging = true;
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
        if (wait) return finish();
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
      // A drag isn't also a click.
      if (dragged) {
        const swallow = (click: Event) => click.stopPropagation();
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 400);
      }
    }

    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || !ghost) return;
      e.preventDefault();
      e.stopPropagation();
      finish();
    }

    function finish() {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey, true);
      dragging = false;
      if (ghost) {
        ghost.remove();
        ghost = null;
        target?.clear();
        document.body.classList.remove('is-dragging');
      }
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    // Escape cancels a drag (and doesn't also end customizing).
    window.addEventListener('keydown', onKey, true);
  });
}
