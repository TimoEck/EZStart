import { endDrag, startDrag } from './drag';
import { widgets } from './registry';
import { SIZE_LABEL, type Size } from './types';

const PLUS =
  '<svg viewBox="0 0 14 14" class="size-3.5" aria-hidden="true"><path d="M7 1.5v11M1.5 7h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

/** Das Widget-Panel: eine Karte je Widget, zum Ziehen ins Raster oder Hinzufügen per +. */
export function createPanel(list: HTMLElement, onAdd: (type: string, size: Size) => void) {
  for (const widget of widgets.values()) {
    let size: Size = widget.sizes[0];

    const card = document.createElement('li');
    card.className =
      'grid cursor-grab grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2.5 rounded-card bg-cell p-3.5 ' +
      'hover:ring-1 hover:ring-separator active:cursor-grabbing';
    card.draggable = true;
    card.addEventListener('dragstart', (e) => startDrag(e, { kind: 'new', type: widget.id, size }));
    card.addEventListener('dragend', endDrag);

    const icon = document.createElement('span');
    icon.className = 'grid size-10 place-items-center rounded-control bg-fill text-[22px]';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = widget.icon;

    const text = document.createElement('div');
    text.className = 'grid min-w-0';
    const name = document.createElement('strong');
    name.className = 'text-[17px] font-semibold leading-snug';
    name.textContent = widget.name;
    text.append(name);
    if (widget.description) {
      const description = document.createElement('span');
      description.className = 'text-[13px] text-label-2';
      description.textContent = widget.description;
      text.append(description);
    }

    const add = document.createElement('button');
    add.type = 'button';
    add.className =
      'relative grid size-8 place-items-center rounded-full bg-fill text-label hover:bg-accent-fill hover:text-on-accent ' +
      "before:absolute before:-inset-1.5 before:content-['']";
    add.innerHTML = PLUS;
    add.setAttribute('aria-label', `${widget.name} hinzufügen`);
    add.addEventListener('click', () => onAdd(widget.id, size));

    // Segmented Control für die Größe.
    const sizes = document.createElement('div');
    sizes.className = 'col-start-2 col-end-4 inline-flex w-max rounded-[9px] bg-fill p-0.5';
    sizes.setAttribute('role', 'radiogroup');
    sizes.setAttribute('aria-label', `Größe für ${widget.name}`);
    for (const option of widget.sizes) {
      const segment = document.createElement('button');
      segment.type = 'button';
      segment.className =
        'h-7 min-w-12 rounded-[7px] px-2.5 text-[13px] font-medium text-label ' +
        'aria-checked:bg-cell aria-checked:shadow-sm motion-safe:transition-colors';
      segment.textContent = SIZE_LABEL[option];
      segment.setAttribute('role', 'radio');
      segment.setAttribute('aria-checked', String(option === size));
      segment.addEventListener('click', () => {
        size = option;
        sizes.querySelectorAll('[role=radio]').forEach((s) => s.setAttribute('aria-checked', String(s === segment)));
      });
      sizes.append(segment);
    }

    card.append(icon, text, add, sizes);
    list.append(card);
  }
}
