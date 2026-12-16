import { createElement, type IconNode } from 'lucide';

/**
 * Zeichnet ein Lucide-Symbol (https://lucide.dev). Die Farbe kommt aus der
 * Textfarbe (`currentColor`), die Größe aus der Klasse, z. B. `size-5`.
 */
export function icon(node: IconNode, className: string, strokeWidth = 2): SVGElement {
  return createElement(node, { class: className, 'stroke-width': strokeWidth, 'aria-hidden': 'true' });
}
