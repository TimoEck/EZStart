import { t } from '../i18n/messages';

// Shared sheet for settings and overviews: a modal dialog,
// centered on desktop, from the bottom on phones.
const SHEET_CLASS =
  'm-auto w-[min(420px,calc(100vw-2rem))] rounded-widget bg-bg p-5 text-label shadow-2xl backdrop:bg-black/30 ' +
  'motion-safe:open:animate-appear max-[899px]:mb-0 max-[899px]:w-full max-[899px]:max-w-none ' +
  'max-[899px]:rounded-b-none max-[899px]:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-[899px]:shadow-[0_-1px_0_var(--color-separator)]';

/** A group of rows as in iOS Settings. */
export const GROUP_CLASS = 'divide-y divide-separator overflow-hidden rounded-card bg-cell';
export const ROW_CLASS = 'flex min-h-11 items-center justify-between gap-4 px-4 py-2';

let counter = 0;

/**
 * Opens a sheet with a title, “Done” and the given content. Escape, “Done” or a
 * click outside closes it; then it is removed and `onClose` runs.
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

/** Is a sheet open right now? */
export function sheetOpen(): boolean {
  return document.querySelector('dialog[open]') !== null;
}
