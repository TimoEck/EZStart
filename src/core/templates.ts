import { t } from '../i18n/messages';
import { icon } from './icon';
import { cellsOf, type Layout, newUid } from './layout';
import { KNOB_CLASS, SWITCH_CLASS } from './settings';
import { GROUP_CLASS, openSheet, ROW_CLASS } from './sheet';
import type { Widgets } from './storage';
import type { Size } from './types';

type TemplateItem = { type: string; col: number; row: number; size: Size };

/** A ready-made layout for the 3×3 grid. */
export interface Template {
  id: 'classic' | 'minimal' | 'productive' | 'empty';
  items: TemplateItem[];
}

export const TEMPLATES: readonly Template[] = [
  {
    id: 'classic',
    items: [
      { type: 'clock', col: 0, row: 0, size: 'lg' },
      { type: 'greeting', col: 0, row: 1, size: 'lg' },
      { type: 'search', col: 0, row: 2, size: 'lg' },
    ],
  },
  {
    id: 'minimal',
    items: [
      { type: 'clock', col: 0, row: 0, size: 'lg' },
      { type: 'search', col: 0, row: 1, size: 'lg' },
    ],
  },
  {
    id: 'productive',
    items: [
      { type: 'clock', col: 0, row: 0, size: 'sm' },
      { type: 'greeting', col: 1, row: 0, size: 'md' },
      { type: 'search', col: 0, row: 1, size: 'lg' },
      { type: 'todo', col: 0, row: 2, size: 'md' },
      { type: 'links', col: 2, row: 2, size: 'sm' },
    ],
  },
  { id: 'empty', items: [] },
];

export function templateName(template: Template): string {
  const m = t();
  return {
    classic: m.templateClassic,
    minimal: m.templateMinimal,
    productive: m.templateProductive,
    empty: m.templateEmpty,
  }[template.id];
}

/** The template as a layout (for the 3×3 grid), with fresh IDs; widgets that don't exist are left out. */
export function templateLayout(
  template: Template,
  widgets: Widgets,
  uid: (item: TemplateItem) => string = () => newUid(),
): Layout {
  return template.items
    .filter((item) => widgets.has(item.type))
    .map((item) => ({ uid: uid(item), ...item, config: {} }));
}

/** A small picture of the template's grid, with each widget's symbol. */
function preview(template: Template, widgets: Widgets): HTMLElement {
  const grid = document.createElement('div');
  grid.className = 'grid aspect-[4/3] w-full grid-cols-3 grid-rows-3 gap-1 rounded-[10px] bg-bg p-1';
  grid.setAttribute('aria-hidden', 'true');
  for (const item of template.items) {
    const widget = widgets.get(item.type);
    if (!widget) continue;
    const [first, ...rest] = cellsOf(item);
    const block = document.createElement('div');
    block.className = 'grid place-items-center rounded-[6px] bg-fill text-label-2';
    block.style.gridArea = `${first[1] + 1} / ${first[0] + 1} / span 1 / span ${rest.length + 1}`;
    block.append(icon(widget.icon, 'size-4', 1.75));
    grid.append(block);
  }
  return grid;
}

interface PickerOptions {
  /** On the first visit: a welcome; later: replacing the layout. */
  welcome: boolean;
  widgets: Widgets;
  onPick(template: Template): void;
  /** `tour`: on the welcome, whether “Short tour afterwards” is on. */
  onClose?(tour: boolean): void;
}

/** A sheet with the templates side by side, each with a picture of its grid. */
export function openTemplates({ welcome, widgets, onPick, onClose }: PickerOptions): void {
  const hint = document.createElement('p');
  hint.className = 'mb-4 text-[15px] text-label-2';
  hint.textContent = welcome ? t().welcomeHint : t().templatesHint;

  const list = document.createElement('ul');
  list.className = 'grid grid-cols-2 gap-3';
  let dialog: HTMLDialogElement | undefined;
  for (const template of TEMPLATES) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.template = template.id;
    button.className =
      'grid w-full gap-2 rounded-card bg-cell p-2.5 text-left text-[15px] font-semibold ' +
      'hover:ring-1 hover:ring-separator motion-safe:transition-shadow';
    const name = document.createElement('span');
    name.className = 'px-0.5';
    name.textContent = templateName(template);
    button.append(preview(template, widgets), name);
    button.addEventListener('click', () => {
      onPick(template);
      dialog?.close();
    });
    item.append(button);
    list.append(item);
  }

  const content: HTMLElement[] = [hint, list];
  let tour: HTMLInputElement | undefined;
  if (welcome) {
    const row = document.createElement('label');
    row.className = `${GROUP_CLASS} ${ROW_CLASS} mt-4 text-[17px]`;
    const label = document.createElement('span');
    label.textContent = t().tourAfterWelcome;
    tour = document.createElement('input');
    tour.type = 'checkbox';
    tour.setAttribute('role', 'switch');
    tour.className = SWITCH_CLASS;
    tour.checked = true;
    const knob = document.createElement('span');
    knob.className = KNOB_CLASS;
    const control = document.createElement('span');
    control.className = 'relative shrink-0';
    control.append(tour, knob);
    row.append(label, control);
    content.push(row);
  }

  dialog = openSheet(welcome ? t().welcomeTitle : t().templates, content, () => onClose?.(tour?.checked ?? false));
}
