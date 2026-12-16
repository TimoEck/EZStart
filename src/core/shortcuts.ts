import { t } from '../i18n/messages';
import { GROUP_CLASS, openSheet, ROW_CLASS } from './sheet';

export type ShortcutAction = 'search' | 'edit' | 'help';

/** Was eine Taste auslöst. Gilt nicht beim Tippen und nicht mit Strg, Cmd oder Alt. */
export function shortcutFor(
  e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
  typing: boolean,
): ShortcutAction | null {
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.key === '/') return 'search';
  if (e.key === 'e' || e.key === 'E') return 'edit';
  if (e.key === '?') return 'help';
  return null;
}

/** Steht der Fokus in einem Feld, in das man tippt? */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

function groups(): Array<{ title: string; rows: Array<[keys: string[], label: string]> }> {
  const m = t();
  return [
    {
      title: m.shortcutsEverywhere,
      rows: [
        [['/'], m.shortcutSearch],
        [['E'], m.shortcutEdit],
        [['?'], m.shortcutHelp],
        [['Esc'], m.shortcutClose],
      ],
    },
    {
      title: m.shortcutsEditing,
      rows: [
        [['Tab'], m.shortcutNext],
        [['←', '↑', '→', '↓'], m.shortcutMove],
        [[m.keyDelete], m.shortcutRemove],
      ],
    },
  ];
}

const KEY_CLASS =
  'inline-grid min-w-7 place-items-center rounded-[6px] bg-fill px-1.5 font-sans text-[15px] font-medium leading-7 text-label';

/** Zeigt alle Tastaturkürzel in einem Blatt. */
export function openShortcuts(onClose?: () => void) {
  const content = groups().flatMap(({ title, rows }) => {
    const heading = document.createElement('h3');
    heading.className = 'mb-1.5 mt-4 px-4 text-[13px] text-label-2 first:mt-0';
    heading.textContent = title;

    const list = document.createElement('dl');
    list.className = GROUP_CLASS;
    for (const [keys, label] of rows) {
      const row = document.createElement('div');
      row.className = ROW_CLASS;
      const term = document.createElement('dt');
      term.className = 'text-[17px]';
      term.textContent = label;
      const def = document.createElement('dd');
      def.className = 'flex shrink-0 gap-1';
      def.append(
        ...keys.map((key) => {
          const kbd = document.createElement('kbd');
          kbd.className = KEY_CLASS;
          kbd.textContent = key;
          return kbd;
        }),
      );
      row.append(term, def);
      list.append(row);
    }
    return [heading, list];
  });
  openSheet(t().shortcuts, content, onClose);
}
