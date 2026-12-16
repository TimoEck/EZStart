import { createElement, type IconNode } from 'lucide';

/**
 * Draws a Lucide icon (https://lucide.dev). The color comes from the text
 * color (`currentColor`), the size from the class, e.g. `size-5`.
 */
export function icon(node: IconNode, className: string, strokeWidth = 2): SVGElement {
  return createElement(node, { class: className, 'stroke-width': strokeWidth, 'aria-hidden': 'true' });
}
