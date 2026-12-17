import { Check, ChevronDown, Search } from 'lucide';
import { icon } from '../../core/icon';
import { defineWidget } from '../../core/types';
import { defineTexts } from '../../i18n';
import { calcExpression, evaluate } from './calc';
import { ENGINES, type EngineId, engineLogo, isEngine, searchUrl } from './engines';

/**
 * Search with a choice of engine. Opens results in the same tab, or a new one if set.
 * Input starting with `=` is a calculation: the result shows in the field, Enter copies it.
 */
export default defineWidget({
  id: 'search',
  name: { de: 'Suche', en: 'Search' },
  description: {
    de: 'Mit Google, DuckDuckGo, Ecosia und mehr suchen',
    en: 'Search with Google, DuckDuckGo, Ecosia and more',
  },
  icon: Search,
  sizes: ['lg', 'md'],
  defaults: { engine: 'google' as string, newTab: false },
  texts: defineTexts({
    de: {
      placeholder: 'Suchen',
      engine: 'Suchmaschine',
      searchWith: (engine: string) => `Mit ${engine} suchen`,
      calcHint: 'Mit = am Anfang rechnen, z. B. = 19 * 1,19',
      copied: 'Kopiert',
    },
    en: {
      placeholder: 'Search',
      engine: 'Search engine',
      searchWith: (engine) => `Search with ${engine}`,
      calcHint: 'Start with = to calculate, e.g. = 19 * 1.19',
      copied: 'Copied',
    },
  }),
  settings: [
    {
      key: 'engine',
      type: 'select',
      label: { de: 'Suchmaschine', en: 'Search engine' },
      options: Object.entries(ENGINES).map(([value, { name }]) => ({ value, label: { de: name, en: name } })),
    },
    { key: 'newTab', type: 'toggle', label: { de: 'Ergebnisse in neuem Tab', en: 'Open results in a new tab' } },
  ],

  mount(el, { config, setConfig, t, locale }) {
    let engine = isEngine(config.engine) ? config.engine : 'google';

    const form = document.createElement('form');
    form.setAttribute('role', 'search');
    form.className = 'flex size-full items-center justify-center px-[5cqw]';

    const bar = document.createElement('div');
    bar.className =
      'flex h-12 w-full max-w-2xl items-center gap-2 rounded-full bg-fill pl-4 pr-1.5 ' +
      'focus-within:ring-2 focus-within:ring-accent/50';

    const input = document.createElement('input');
    input.type = 'search';
    input.name = 'q';
    input.enterKeyHint = 'search';
    input.setAttribute('aria-keyshortcuts', '/');
    input.autocomplete = 'off';
    input.className =
      'min-w-0 flex-1 bg-transparent text-[17px] text-label placeholder:text-label-2 focus-visible:outline-none ' +
      '[&::-webkit-search-cancel-button]:hidden';

    // Pop-up button for the engine: only its logo, to leave room for the query.
    // The menu lists logo and name. A native <select> can't show logos.
    const picker = document.createElement('button');
    picker.type = 'button';
    picker.setAttribute('aria-haspopup', 'menu');
    picker.setAttribute('aria-expanded', 'false');
    picker.className =
      'flex h-9 shrink-0 items-center gap-0.5 rounded-full bg-cell pr-1.5 pl-2 shadow-sm ' +
      'hover:ring-1 hover:ring-separator';
    const pickerLogo = document.createElement('span');
    pickerLogo.className = 'flex';
    picker.append(pickerLogo, icon(ChevronDown, 'size-3.5 text-label-2', 2.5));

    const menu = document.createElement('div');
    menu.popover = 'auto';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', t.engine);
    menu.className =
      'fixed inset-auto m-0 min-w-52 rounded-card bg-cell p-1 text-label shadow-2xl ring-1 ring-separator';
    const items = (Object.keys(ENGINES) as EngineId[]).map((id) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitemradio');
      item.tabIndex = -1;
      item.dataset.engine = id;
      item.className =
        'flex h-11 w-full items-center gap-3 rounded-control px-3 text-left text-[17px] ' +
        'hover:bg-fill focus-visible:bg-fill focus-visible:outline-none';
      const name = document.createElement('span');
      name.className = 'flex-1';
      name.textContent = ENGINES[id].name;
      item.append(engineLogo(id, 'size-5'), name, icon(Check, 'size-4 text-accent-fill dark:text-accent', 2.5));
      item.addEventListener('click', () => {
        menu.hidePopover();
        choose(id);
      });
      return item;
    });
    menu.append(...items);

    function showEngine() {
      pickerLogo.replaceChildren(engineLogo(engine, 'size-5'));
      picker.setAttribute('aria-label', `${t.engine}: ${ENGINES[engine].name}`);
      for (const item of items) {
        const on = item.dataset.engine === engine;
        item.setAttribute('aria-checked', String(on));
        item.lastElementChild?.classList.toggle('invisible', !on);
      }
    }

    // Which item gets focus when the menu opens: the current engine, or the last one for ArrowUp.
    let focusOnOpen: 'current' | 'last' = 'current';

    // Below the button, right-aligned with it; above when there is no room below.
    function placeMenu() {
      const r = picker.getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      const below = r.bottom + 6 + m.height <= window.innerHeight;
      menu.style.top = `${below ? r.bottom + 6 : Math.max(6, r.top - 6 - m.height)}px`;
      menu.style.left = `${Math.max(6, Math.min(r.right - m.width, window.innerWidth - m.width - 6))}px`;
    }

    // The browser opens and closes the menu on click, and returns focus to the button.
    picker.popoverTargetElement = menu;
    picker.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      focusOnOpen = e.key === 'ArrowUp' ? 'last' : 'current';
      // Already open (focus not moved in yet): go into it instead of opening again.
      if (menu.matches(':popover-open')) items[focusOnOpen === 'last' ? items.length - 1 : 0].focus();
      else menu.showPopover();
    });
    menu.addEventListener('toggle', (e) => {
      const open = (e as ToggleEvent).newState === 'open';
      picker.setAttribute('aria-expanded', String(open));
      if (open) {
        placeMenu();
        const current = items.findIndex((i) => i.dataset.engine === engine);
        items[focusOnOpen === 'last' ? items.length - 1 : current].focus();
        focusOnOpen = 'current';
      } else if (menu.contains(document.activeElement) || document.activeElement === document.body) {
        picker.focus();
      }
    });
    menu.addEventListener('keydown', (e) => {
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const go = (i: number) => items[(i + items.length) % items.length].focus();
      if (e.key === 'ArrowDown') go(at + 1);
      else if (e.key === 'ArrowUp') go(at - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(items.length - 1);
      else if (e.key === 'Tab') menu.hidePopover();
      else return;
      if (e.key !== 'Tab') e.preventDefault();
    });
    window.addEventListener('resize', () => menu.matches(':popover-open') && placeMenu());

    // The engine is already shown in the picker, so the placeholder stays short.
    input.placeholder = t.placeholder;
    input.title = t.calcHint;

    // Result of a calculation, read out by screen readers as it changes.
    const result = document.createElement('output');
    result.className = 'shrink-0 pr-3 text-[17px] font-semibold tabular-nums text-label';
    result.hidden = true;
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 10 });
    // Copied as shown, but without thousands separators, so it pastes as one number.
    const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 10, useGrouping: false });
    let value: number | null = null;
    let copiedTimer = 0;

    function updateResult() {
      clearTimeout(copiedTimer);
      const expression = calcExpression(input.value);
      value = expression === null ? null : evaluate(expression);
      result.hidden = value === null;
      result.textContent = value === null ? '' : `= ${format.format(value)}`;
      picker.hidden = expression !== null;
    }
    input.addEventListener('input', updateResult);
    function updateLabel() {
      input.setAttribute('aria-label', t.searchWith(ENGINES[engine].name));
    }

    function choose(id: EngineId) {
      engine = id;
      setConfig({ engine });
      showEngine();
      updateLabel();
      input.focus();
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (calcExpression(input.value) !== null) {
        // A calculation isn't searched; Enter copies the result.
        if (value === null) return;
        navigator.clipboard?.writeText(plain.format(value)).then(() => {
          result.textContent = t.copied;
          copiedTimer = window.setTimeout(updateResult, 1200);
        });
        return;
      }
      const url = searchUrl(engine, input.value, locale);
      if (!url) return;
      if (config.newTab) window.open(url, '_blank', 'noopener');
      else location.assign(url);
    });

    bar.append(icon(Search, 'size-5 shrink-0 text-label-2'), input, result, picker);
    form.append(bar);
    el.append(form, menu);
    showEngine();
    updateLabel();

    // Start typing right when the page opens, without stealing focus from other elements.
    if (document.activeElement === document.body) input.focus();
  },
});
