import type { Size } from './types';

/** Was gerade gezogen wird: ein neues Widget aus dem Panel oder ein Widget im Raster. */
export type Drag = { kind: 'new'; type: string; size: Size } | { kind: 'move'; uid: string; size: Size };

// Der Browser verrät beim Ziehen über einer Zelle nicht, was gezogen wird.
// Deshalb merken wir es uns hier.
let current: Drag | null = null;

export function startDrag(event: DragEvent, drag: Drag): void {
  current = drag;
  event.dataTransfer?.setData('text/plain', drag.kind === 'new' ? drag.type : drag.uid);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = drag.kind === 'new' ? 'copy' : 'move';
  // Erst nach dem Start Widgets für Mausereignisse durchlässig machen, sonst bricht der Browser ab.
  setTimeout(() => document.body.classList.add('is-dragging'));
}

export function currentDrag(): Drag | null {
  return current;
}

export function endDrag(): void {
  current = null;
  document.body.classList.remove('is-dragging');
}
