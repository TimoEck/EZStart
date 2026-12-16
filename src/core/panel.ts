import { endDrag, startDrag } from './drag';
import { widgets } from './registry';
import { SIZE_LABEL, type Size } from './types';

/** Das Widget-Panel: eine Karte je Widget, zum Ziehen ins Raster oder zum Anklicken. */
export function createPanel(list: HTMLElement, onAdd: (type: string, size: Size) => void) {
  for (const widget of widgets.values()) {
    let size: Size = widget.sizes[0];

    const card = document.createElement('li');
    card.className = 'card';
    card.draggable = true;
    card.tabIndex = 0;
    card.title = 'Auf eine Zelle ziehen oder anklicken';
    card.addEventListener('dragstart', (e) => startDrag(e, { kind: 'new', type: widget.id, size }));
    card.addEventListener('dragend', endDrag);
    card.addEventListener('click', () => onAdd(widget.id, size));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target === card) onAdd(widget.id, size);
    });

    const icon = document.createElement('span');
    icon.className = 'card-icon';
    icon.textContent = widget.icon;

    const text = document.createElement('div');
    text.className = 'card-text';
    const name = document.createElement('strong');
    name.textContent = widget.name;
    text.append(name);
    if (widget.description) {
      const description = document.createElement('small');
      description.textContent = widget.description;
      text.append(description);
    }

    const sizes = document.createElement('div');
    sizes.className = 'sizes';
    sizes.setAttribute('aria-label', 'Größe');
    for (const option of widget.sizes) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = SIZE_LABEL[option];
      chip.setAttribute('aria-pressed', String(option === size));
      chip.addEventListener('click', (e) => {
        e.stopPropagation(); // Größe wählen, nicht hinzufügen
        size = option;
        sizes.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      });
      sizes.append(chip);
    }

    card.append(icon, text, sizes);
    list.append(card);
  }
}
