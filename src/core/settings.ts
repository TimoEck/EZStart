import { ChevronsUpDown, Menu, Minus, Plus } from 'lucide';
import { text as tr } from '../i18n';
import { t } from '../i18n/messages';
import { icon } from './icon';
import { GROUP_CLASS, openSheet, ROW_CLASS } from './sheet';
import { type ListField, type ListItem, type Setting, SIZE_LABEL, type Size } from './types';

/** A setting not tied to a specific widget. */
export type AnySetting = Setting<Record<string, unknown>>;

type ListSetting = Extract<AnySetting, { type: 'list' }>;

const MAX_TEXT = 200;
const MAX_ITEMS = 20;
let hintCounter = 0;

function cleanText(value: string, maxLength = MAX_TEXT): string {
  return value.trim().slice(0, maxLength).trim();
}

/** Keeps entries that are objects with at least one filled field; every field becomes a trimmed string. */
function normalizeList(setting: ListSetting, value: unknown): ListItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: ListItem[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const item: ListItem = {};
    for (const field of setting.fields) {
      const raw = (entry as Record<string, unknown>)[field.key];
      item[field.key] = typeof raw === 'string' ? cleanText(raw, field.maxLength) : '';
    }
    if (Object.values(item).some(Boolean)) items.push(item);
  }
  return items.slice(0, setting.maxItems ?? MAX_ITEMS);
}

/**
 * Turns a value from the settings sheet into a valid config value.
 * Returns `undefined` if the value doesn't fit; then nothing is saved.
 */
export function normalizeSetting(setting: AnySetting, value: unknown): unknown {
  switch (setting.type) {
    case 'toggle':
      return value === true;
    case 'select':
      return setting.options.some((option) => option.value === value) ? value : undefined;
    case 'text':
      return typeof value === 'string' ? cleanText(value, setting.maxLength) : undefined;
    case 'list':
      return normalizeList(setting, value);
  }
}

interface SheetOptions {
  title: string;
  settings: AnySetting[];
  config: Record<string, unknown>;
  /** Every change is applied immediately. */
  onChange(patch: Record<string, unknown>): void;
  onClose(): void;
  /** On phones the sheet also holds the widget's size … */
  size?: {
    options: Size[];
    current: Size;
    /** Whether the widget has room for a size right now. */
    fits(size: Size): boolean;
    onChange(size: Size): void;
  };
  /** … and removing it. */
  onRemove?(): void;
}

/** The size as a segmented control in its own row. */
function sizeRow(size: NonNullable<SheetOptions['size']>): HTMLElement {
  const group = document.createElement('div');
  group.className = GROUP_CLASS;
  const row = document.createElement('div');
  row.className = ROW_CLASS;
  const label = document.createElement('span');
  label.id = `size-label-${++hintCounter}`;
  label.className = 'text-[17px]';
  label.textContent = t().size;
  const control = document.createElement('div');
  control.className = 'inline-flex rounded-[9px] bg-fill p-0.5';
  control.setAttribute('role', 'radiogroup');
  control.setAttribute('aria-labelledby', label.id);
  let current = size.current;
  const segments = size.options.map((option) => {
    const segment = document.createElement('button');
    segment.type = 'button';
    segment.className =
      'h-8 min-w-12 rounded-[7px] px-2.5 text-[13px] font-medium text-label aria-checked:bg-cell aria-checked:shadow-sm ' +
      'disabled:text-label-2 disabled:opacity-50 motion-safe:transition-colors';
    segment.textContent = SIZE_LABEL[option];
    segment.setAttribute('role', 'radio');
    segment.addEventListener('click', () => {
      size.onChange(option);
      current = option;
      update();
    });
    control.append(segment);
    return segment;
  });
  function update() {
    segments.forEach((segment, i) => {
      const option = size.options[i];
      segment.setAttribute('aria-checked', String(option === current));
      segment.disabled = option !== current && !size.fits(option);
      segment.title = segment.disabled ? t().noRoomInRow : '';
    });
  }
  update();
  row.append(label, control);
  group.append(row);
  return group;
}

// Switch as in iOS: the checkbox is the track, a sibling element is the knob.
export const SWITCH_CLASS =
  'peer block h-[31px] w-[51px] cursor-pointer appearance-none rounded-full bg-fill ' +
  'motion-safe:transition-colors checked:bg-positive';
export const KNOB_CLASS =
  'pointer-events-none absolute left-0.5 top-0.5 size-[27px] rounded-full bg-knob shadow-[0_2px_6px_rgb(0_0_0/0.2)] ' +
  'motion-safe:transition-transform peer-checked:translate-x-5';
const FIELD_CLASS =
  'min-w-0 max-w-[60vw] bg-transparent text-right text-[17px] text-label-2 placeholder:text-label-2/60 focus-visible:outline-none focus-visible:text-label';
const LIST_FIELD_CLASS = 'w-full min-w-0 bg-transparent placeholder:text-label-2/60 focus-visible:outline-none';
const SECTION_TITLE_CLASS = 'mb-1.5 px-4 text-[13px] text-label-2';

function labelText(setting: AnySetting): HTMLElement {
  const text = document.createElement('span');
  text.className = 'grid text-[17px]';
  text.textContent = tr(setting.label);
  if (setting.hint) {
    const hint = document.createElement('span');
    hint.className = 'text-[13px] text-label-2';
    hint.textContent = tr(setting.hint);
    text.append(hint);
  }
  return text;
}

function listInput(field: ListField, value: string, primary: boolean): HTMLInputElement {
  const input = document.createElement('input');
  input.type = field.kind === 'url' ? 'url' : 'text';
  input.value = value;
  input.placeholder = field.placeholder ? tr(field.placeholder) : '';
  input.setAttribute('aria-label', tr(field.label));
  if (field.maxLength) input.maxLength = field.maxLength;
  if (field.kind === 'url') {
    input.inputMode = 'url';
    input.autocapitalize = 'off';
    input.spellcheck = false;
  }
  // The first field is the entry's main line; the others are smaller below it.
  input.className = primary
    ? `${LIST_FIELD_CLASS} text-[17px] text-label`
    : `${LIST_FIELD_CLASS} text-[15px] text-label-2`;
  return input;
}

/**
 * A list setting as in iOS: a titled group with one row per entry, a red minus
 * to remove it, a grip to reorder it and a last row to add one. Changes are saved
 * as you type. Reorder by dragging the grip, or focus it and use the arrow keys.
 */
function listSection(setting: ListSetting, initial: unknown, save: (value: unknown) => void): HTMLElement[] {
  const items: ListItem[] = (normalizeList(setting, initial) ?? []).map((item) => ({ ...item }));
  const max = setting.maxItems ?? MAX_ITEMS;

  const title = document.createElement('h3');
  title.className = SECTION_TITLE_CLASS;
  title.textContent = tr(setting.label);
  // Announces where an entry moved to; inside the sheet, since the page behind it is inert.
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.className = 'sr-only';
  title.append(status);

  const group = document.createElement('ul');
  group.className = GROUP_CLASS;
  group.setAttribute('aria-label', tr(setting.label));

  const add = document.createElement('button');
  add.type = 'button';
  add.className = `${ROW_CLASS} w-full justify-start text-[17px] text-accent-fill disabled:text-label-2 dark:text-accent`;
  add.append(icon(Plus, 'size-5', 2.25), document.createTextNode(tr(setting.addLabel)));
  add.addEventListener('click', () => {
    items.push(Object.fromEntries(setting.fields.map((f) => [f.key, ''])));
    render();
    group.children[items.length - 1]?.querySelector('input')?.focus();
  });

  /** Moves an entry by keyboard and keeps focus on its grip. */
  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const [item] = items.splice(from, 1);
    items.splice(to, 0, item);
    render();
    save(items);
    group.children[to]?.querySelector<HTMLElement>('[data-grip]')?.focus();
    status.textContent = t().movedTo(to + 1, items.length);
  }

  /** Drag by the grip: the row swaps with its neighbor once the pointer passes the neighbor's middle. */
  function startDrag(e: PointerEvent, row: HTMLElement, item: ListItem) {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget as HTMLElement;
    grip.setPointerCapture(e.pointerId);
    const lifted = ['relative', 'z-10', 'rounded-control', 'shadow-lg', 'bg-cell'];
    row.classList.add(...lifted);
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const index = items.indexOf(item);
      const prev = group.children[index - 1] as HTMLElement | undefined;
      const next = index + 1 < items.length ? (group.children[index + 1] as HTMLElement) : undefined;
      const middle = (el: HTMLElement) => el.getBoundingClientRect().top + el.offsetHeight / 2;
      if (prev && ev.clientY < middle(prev)) {
        group.insertBefore(row, prev);
        items.splice(index - 1, 0, ...items.splice(index, 1));
        moved = true;
      } else if (next && ev.clientY > middle(next)) {
        group.insertBefore(next, row);
        items.splice(index + 1, 0, ...items.splice(index, 1));
        moved = true;
      }
    };
    const onEnd = () => {
      grip.removeEventListener('pointermove', onMove);
      grip.removeEventListener('pointerup', onEnd);
      grip.removeEventListener('pointercancel', onEnd);
      row.classList.remove(...lifted);
      if (!moved) return;
      const to = items.indexOf(item);
      render();
      save(items);
      group.children[to]?.querySelector<HTMLElement>('[data-grip]')?.focus();
      status.textContent = t().movedTo(to + 1, items.length);
    };
    grip.addEventListener('pointermove', onMove);
    grip.addEventListener('pointerup', onEnd);
    grip.addEventListener('pointercancel', onEnd);
  }

  function render() {
    group.replaceChildren();
    items.forEach((item, index) => {
      const row = document.createElement('li');
      row.className = 'flex items-center gap-3 py-2 pl-3 pr-4';

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className =
        'relative grid size-[22px] shrink-0 place-items-center rounded-full bg-accent-fill text-white ' +
        "before:absolute before:-inset-2.5 before:content-['']";
      remove.append(icon(Minus, 'size-3.5', 3));
      remove.setAttribute('aria-label', t().removeItem(index + 1));
      remove.addEventListener('click', () => {
        items.splice(index, 1);
        render();
        save(items);
        (group.querySelector<HTMLElement>(`li:nth-child(${Math.min(index + 1, items.length)}) button`) ?? add).focus();
      });

      const fields = document.createElement('div');
      fields.className = 'grid min-w-0 flex-1 gap-0.5';
      const checks: Array<(show: boolean) => void> = [];
      for (const [fieldIndex, field] of setting.fields.entries()) {
        const input = listInput(field, item[field.key] ?? '', fieldIndex === 0);
        fields.append(input);

        // A field's check shows below it once you leave the entry, and clears as soon as it passes.
        let check = (_show: boolean) => {};
        if (field.check) {
          const hint = document.createElement('span');
          hint.id = `list-hint-${++hintCounter}`;
          hint.className = 'text-[13px] text-accent-fill dark:text-accent';
          hint.hidden = true;
          input.setAttribute('aria-describedby', hint.id);
          fields.append(hint);
          check = (show) => {
            const message = field.check!(input.value.trim(), item);
            if (!message) hint.hidden = true;
            else if (show) {
              hint.textContent = tr(message);
              hint.hidden = false;
            }
            input.setAttribute('aria-invalid', String(!!message && !hint.hidden));
          };
        }
        checks.push(check);
        input.addEventListener('input', () => {
          item[field.key] = input.value;
          save(items);
          checks.forEach((c) => c(false));
        });
      }
      // Check when focus leaves the entry, and right away for entries that were saved before.
      fields.addEventListener('focusout', (e) => {
        if (!fields.contains(e.relatedTarget as Node | null)) checks.forEach((c) => c(true));
      });
      if (Object.values(item).some((value) => value.trim())) checks.forEach((c) => c(true));

      const grip = document.createElement('button');
      grip.type = 'button';
      grip.dataset.grip = '';
      grip.className =
        'relative -mr-1.5 grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-control text-label-2 ' +
        "active:cursor-grabbing before:absolute before:-inset-1.5 before:content-['']";
      grip.append(icon(Menu, 'size-5'));
      grip.setAttribute('aria-label', t().moveItem(index + 1));
      grip.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown');
      grip.hidden = items.length < 2;
      grip.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        move(index, index + (e.key === 'ArrowUp' ? -1 : 1));
      });
      grip.addEventListener('pointerdown', (e) => startDrag(e, row, item));

      row.append(remove, fields, grip);
      group.append(row);
    });

    const last = document.createElement('li');
    last.append(add);
    group.append(last);
    add.disabled = items.length >= max;
  }

  render();
  return [title, group];
}

/** Opens a widget's settings sheet as a modal dialog. */
export function openSettings({ title, settings, config, onChange, onClose, size, onRemove }: SheetOptions) {
  const content: HTMLElement[] = [];
  let group: HTMLElement | undefined;
  let dialog: HTMLDialogElement | undefined;
  if (size && size.options.length > 1) content.push(sizeRow(size));

  for (const setting of settings) {
    const save = (value: unknown) => {
      const normalized = normalizeSetting(setting, value);
      if (normalized !== undefined) onChange({ [setting.key]: normalized });
    };

    // A list gets its own titled group; the other settings share one.
    if (setting.type === 'list') {
      const [title, list] = listSection(setting, config[setting.key], save);
      if (content.length) title.classList.add('mt-6');
      content.push(title, list);
      group = undefined;
      continue;
    }
    if (!group) {
      group = document.createElement('div');
      group.className = GROUP_CLASS + (content.length ? ' mt-6' : '');
      content.push(group);
    }

    const row = document.createElement('label');
    row.className = ROW_CLASS;

    let control: HTMLElement;
    if (setting.type === 'toggle') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.className = SWITCH_CLASS;
      input.checked = config[setting.key] === true;
      input.addEventListener('change', () => save(input.checked));
      const knob = document.createElement('span');
      knob.className = KNOB_CLASS;
      control = document.createElement('span');
      control.className = 'relative shrink-0';
      control.append(input, knob);
    } else if (setting.type === 'select') {
      const select = document.createElement('select');
      select.className = `${FIELD_CLASS} cursor-pointer appearance-none`;
      for (const option of setting.options) {
        select.add(new Option(tr(option.label), option.value, false, option.value === config[setting.key]));
      }
      select.addEventListener('change', () => save(select.value));
      select.classList.add('pr-6');
      control = document.createElement('span');
      control.className = 'relative flex min-w-0 items-center';
      control.append(select, icon(ChevronsUpDown, 'pointer-events-none absolute right-0 size-4 text-label-2'));
    } else {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = FIELD_CLASS;
      input.value = String(config[setting.key] ?? '');
      input.placeholder = setting.placeholder ? tr(setting.placeholder) : '';
      if (setting.maxLength) input.maxLength = setting.maxLength;
      input.enterKeyHint = 'done';
      input.addEventListener('input', () => save(input.value));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') dialog?.close();
      });
      control = input;
    }

    row.append(labelText(setting), control);
    group.append(row);
  }

  if (onRemove) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = `${GROUP_CLASS} ${ROW_CLASS} w-full justify-center text-[17px] text-accent-fill dark:text-accent`;
    if (content.length) remove.classList.add('mt-6');
    remove.textContent = t().removeWidget;
    remove.addEventListener('click', () => {
      dialog?.close();
      onRemove();
    });
    content.push(remove);
  }

  dialog = openSheet(title, content, onClose);
}
