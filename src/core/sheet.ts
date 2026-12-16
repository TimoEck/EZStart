import { t } from '../i18n/messages';

// Gemeinsames Blatt für Einstellungen und Übersichten: modaler Dialog,
// auf dem Desktop in der Mitte, auf dem Handy von unten.
const SHEET_CLASS =
  'm-auto w-[min(420px,calc(100vw-2rem))] rounded-widget bg-bg p-5 text-label shadow-2xl backdrop:bg-black/30 ' +
  'motion-safe:open:animate-appear max-[899px]:mb-0 max-[899px]:w-full max-[899px]:max-w-none ' +
  'max-[899px]:rounded-b-none max-[899px]:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-[899px]:shadow-[0_-1px_0_var(--color-separator)]';

/** Gruppe von Zeilen wie in den iOS-Einstellungen. */
export const GROUP_CLASS = 'divide-y divide-separator overflow-hidden rounded-card bg-cell';
export const ROW_CLASS = 'flex min-h-11 items-center justify-between gap-4 px-4 py-2';

let counter = 0;

/**
 * Öffnet ein Blatt mit Titel, „Fertig“ und dem übergebenen Inhalt. Escape, „Fertig“
 * oder ein Klick daneben schließen es; danach wird es entfernt und `onClose` läuft.
 */
export function openSheet(title: string, content: HTMLElement[], onClose?: () => void): HTMLDialogElement {
  const id = `sheet-title-${++counter}`;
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
  done.textContent = t().done;
  done.addEventListener('click', () => dialog.close());
  header.append(heading, done);

  dialog.append(header, ...content);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClose?.();
  });

  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/** Ist gerade ein Blatt offen? */
export function sheetOpen(): boolean {
  return document.querySelector('dialog[open]') !== null;
}
