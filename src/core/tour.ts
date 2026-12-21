import { t } from '../i18n/messages';

/** One stop of the tour: a bubble next to a real element of the page. */
export interface TourStep {
  target(): HTMLElement | null;
  title: string;
  text: string;
  /**
   * Runs before the step shows, e.g. to switch on customizing. Returns true if it
   * changed the page, so the tour waits for it to settle (a panel sliding in).
   */
  enter?(): boolean;
}

const GAP = 12;

const DIALOG_CLASS =
  'm-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 text-label backdrop:bg-transparent';
// The hole around the target; its huge shadow dims the rest of the page.
const SPOTLIGHT_CLASS =
  'pointer-events-none fixed rounded-widget shadow-[0_0_0_200vmax_var(--color-scrim)] ring-2 ring-accent ' +
  'motion-safe:transition-[left,top,width,height] motion-safe:duration-300 motion-safe:ease-sheet';
const BUBBLE_CLASS =
  'fixed w-[min(340px,calc(100vw-24px))] rounded-card bg-cell p-4 shadow-2xl ' +
  'motion-safe:transition-[left,top] motion-safe:duration-300 motion-safe:ease-sheet';
const BUTTON_CLASS = 'h-11 rounded-full px-3 text-[15px] font-semibold';

let counter = 0;

/**
 * Shows the steps one after the other. The page behind is dimmed and can't be
 * used meanwhile; Escape or “Skip” end the tour early. `onEnd` runs either way.
 */
export function startTour(steps: TourStep[], onEnd: () => void): void {
  const id = `tour-${++counter}`;
  const dialog = document.createElement('dialog');
  dialog.className = DIALOG_CLASS;
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.setAttribute('aria-describedby', `${id}-text`);

  const spotlight = document.createElement('div');
  spotlight.className = SPOTLIGHT_CLASS;

  const bubble = document.createElement('section');
  bubble.className = BUBBLE_CLASS;
  const title = document.createElement('h2');
  title.id = `${id}-title`;
  title.className = 'text-[17px] font-semibold';
  const text = document.createElement('p');
  text.id = `${id}-text`;
  text.className = 'mt-1 text-[15px] text-label-2';
  const footer = document.createElement('div');
  footer.className = 'mt-3 flex items-center gap-1';
  const progress = document.createElement('span');
  progress.className = 'me-auto whitespace-nowrap text-[13px] text-label-2';
  const skip = button(t().tourSkip, '-my-2 -me-2 h-11 shrink-0 px-2 text-[15px] text-label-2 hover:text-label');
  const back = button(t().tourBack, `${BUTTON_CLASS} text-accent-fill dark:text-accent`);
  const next = button('', `${BUTTON_CLASS} bg-accent-fill px-4 text-on-accent hover:brightness-110`);
  footer.append(progress, back, next);
  const header = document.createElement('div');
  header.className = 'flex items-start justify-between gap-3';
  header.append(title, skip);
  bubble.append(header, text, footer);
  dialog.append(spotlight, bubble);

  let index = 0;
  let target: HTMLElement | null = null;

  function show(i: number) {
    index = i;
    const step = steps[i];
    const changed = step.enter?.() ?? false;
    title.textContent = step.title;
    text.textContent = step.text;
    progress.textContent = t().tourProgress(i + 1, steps.length);
    back.hidden = i === 0;
    skip.hidden = i === steps.length - 1;
    next.textContent = i === steps.length - 1 ? t().done : t().tourNext;
    const measure = () => {
      target = step.target();
      target?.scrollIntoView({ block: 'nearest' });
      place();
      // After placing: a bubble still hidden (the first one) can't take focus.
      next.focus();
    };
    // Measure right away, so the bubble never shows unplaced; only when the page
    // changed, let it settle (a panel sliding in) before measuring.
    if (changed) setTimeout(measure, 380);
    else measure();
  }

  /** Puts the hole around the target and the bubble beside it, inside the window. */
  function place() {
    const view = { w: window.innerWidth, h: window.innerHeight };
    const box = bubble.getBoundingClientRect();
    if (!target) {
      Object.assign(spotlight.style, { left: `${view.w / 2}px`, top: `${view.h / 2}px`, width: '0', height: '0' });
      move((view.w - box.width) / 2, (view.h - box.height) / 2);
      return;
    }
    const r = target.getBoundingClientRect();
    const pad = 4;
    Object.assign(spotlight.style, {
      left: `${r.left - pad}px`,
      top: `${r.top - pad}px`,
      width: `${r.width + pad * 2}px`,
      height: `${r.height + pad * 2}px`,
      borderRadius: getComputedStyle(target).borderRadius,
    });
    const centered = r.left + r.width / 2 - box.width / 2;
    const beside = r.top + r.height / 2 - box.height / 2;
    if (view.h - r.bottom >= box.height + GAP * 2) move(centered, r.bottom + GAP + pad);
    else if (r.top >= box.height + GAP * 2) move(centered, r.top - GAP - pad - box.height);
    else if (r.left >= box.width + GAP * 2) move(r.left - GAP - pad - box.width, beside);
    else if (view.w - r.right >= box.width + GAP * 2) move(r.right + GAP + pad, beside);
    else move(centered, view.h - box.height - GAP);
  }

  function move(x: number, y: number) {
    const box = bubble.getBoundingClientRect();
    const clamp = (v: number, max: number) => Math.max(GAP, Math.min(v, max - GAP));
    bubble.style.left = `${clamp(x, window.innerWidth - box.width)}px`;
    bubble.style.top = `${clamp(y, window.innerHeight - box.height)}px`;
    bubble.style.visibility = '';
  }

  next.addEventListener('click', () => (index < steps.length - 1 ? show(index + 1) : dialog.close()));
  back.addEventListener('click', () => show(index - 1));
  skip.addEventListener('click', () => dialog.close());
  window.addEventListener('resize', place);
  dialog.addEventListener('close', () => {
    window.removeEventListener('resize', place);
    dialog.remove();
    onEnd();
  });

  // Hidden until first placed: unplaced, the bubble would sit at the top left.
  bubble.style.visibility = 'hidden';
  document.body.append(dialog);
  dialog.showModal();
  show(0);
}

function button(label: string, className: string): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label;
  return el;
}
