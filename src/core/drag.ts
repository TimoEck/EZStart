import type { Size } from './types';

/** What is being dragged: a new widget from the panel or a widget on the grid. */
export type Drag = { kind: 'new'; type: string; size: Size } | { kind: 'move'; uid: string; size: Size };

// While dragging over a cell, the browser doesn't reveal what is being dragged,
// so we keep track of it here.
let current: Drag | null = null;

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
