import { ChevronsUpDown } from 'lucide';
import { icon } from './icon';
import type { Setting } from './types';

/** Eine Einstellung ohne Bezug auf ein bestimmtes Widget. */
export type AnySetting = Setting<Record<string, unknown>>;

/**
 * Wandelt einen Wert aus dem Einstellungs-Blatt in einen gültigen Config-Wert.
 * Gibt `undefined` zurück, wenn der Wert nicht passt; dann wird nichts gespeichert.
 */
export function normalizeSetting(setting: AnySetting, value: unknown): unknown {
  switch (setting.type) {
    case 'toggle':
      return value === true;
    case 'select':
      return setting.options.some((option) => option.value === value) ? value : undefined;
    case 'text':
      return typeof value === 'string' ? value.trim().slice(0, setting.maxLength ?? 200).trim() : undefined;
  }
}

interface SheetOptions {
  title: string;
  settings: AnySetting[];
  config: Record<string, unknown>;
  /** Jede Änderung wird sofort übernommen. */
  onChange(patch: Record<string, unknown>): void;
  onClose(): void;
}

// Desktop: Fenster in der Mitte. Handy: Blatt von unten.
const SHEET_CLASS =
  'm-auto w-[min(420px,calc(100vw-2rem))] rounded-widget bg-bg p-5 text-label shadow-2xl backdrop:bg-black/30 ' +
  'motion-safe:open:animate-appear max-[899px]:mb-0 max-[899px]:w-full max-[899px]:max-w-none ' +
  'max-[899px]:rounded-b-none max-[899px]:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-[899px]:shadow-[0_-1px_0_var(--color-separator)]';
const ROW_CLASS = 'flex min-h-11 items-center justify-between gap-4 px-4 py-2';
// Schalter wie in iOS: das Kästchen ist die Spur, ein Geschwister-Element der Knopf.
const SWITCH_CLASS =
  'peer block h-[31px] w-[51px] cursor-pointer appearance-none rounded-full bg-fill ' +
  'motion-safe:transition-colors checked:bg-positive';
const KNOB_CLASS =
  'pointer-events-none absolute left-0.5 top-0.5 size-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.2)] ' +
  'motion-safe:transition-transform peer-checked:translate-x-5';
const FIELD_CLASS =
  'min-w-0 max-w-[60vw] bg-transparent text-right text-[17px] text-label-2 placeholder:text-label-2/60 focus-visible:outline-none focus-visible:text-label';

let counter = 0;

/** Öffnet das Einstellungs-Blatt eines Widgets als modalen Dialog. */
export function openSettings({ title, settings, config, onChange, onClose }: SheetOptions) {
  const id = `settings-title-${++counter}`;
  const dialog = document.createElement('dialog');
  dialog.className = SHEET_CLASS;
  dialog.setAttribute('aria-labelledby', id);

  const header = document.createElement('div');
  header.className = 'mb-4 flex items-center justify-between gap-4';
  const heading = document.createElement('h2');
  heading.id = id;
  heading.className = 'text-[17px] font-semibold';
  heading.textContent = title;
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'h-11 rounded-full px-4 text-[17px] font-semibold text-accent-fill dark:text-accent';
  done.textContent = 'Fertig';
  done.addEventListener('click', () => dialog.close());
  header.append(heading, done);

  const list = document.createElement('div');
  list.className = 'divide-y divide-separator overflow-hidden rounded-card bg-cell';

  for (const setting of settings) {
    const row = document.createElement('label');
    row.className = ROW_CLASS;

    const text = document.createElement('span');
    text.className = 'grid text-[17px]';
    text.textContent = setting.label;
    if (setting.hint) {
      const hint = document.createElement('span');
      hint.className = 'text-[13px] text-label-2';
      hint.textContent = setting.hint;
      text.append(hint);
    }

    const save = (value: unknown) => {
      const normalized = normalizeSetting(setting, value);
      if (normalized !== undefined) onChange({ [setting.key]: normalized });
    };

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
        select.add(new Option(option.label, option.value, false, option.value === config[setting.key]));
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
      input.placeholder = setting.placeholder ?? '';
      if (setting.maxLength) input.maxLength = setting.maxLength;
      input.enterKeyHint = 'done';
      input.addEventListener('input', () => save(input.value));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') dialog.close();
      });
      control = input;
    }

    row.append(text, control);
    list.append(row);
  }

  dialog.append(header, list);
  // Klick neben das Blatt schließt es.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClose();
  });

  document.body.append(dialog);
  dialog.showModal();
}
