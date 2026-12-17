import { ChevronsUpDown, Search } from 'lucide';
import { icon } from '../../core/icon';
import { defineWidget } from '../../core/types';
import { defineTexts } from '../../i18n';
import { calcExpression, evaluate } from './calc';
import { ENGINES, isEngine, searchUrl } from './engines';

/**
 * Search with a choice of engine. Opens results in the same tab, or a new one if set.
 * Input starting with `=` is a calculation: the result shows in the field, Enter copies it.
 */
export default defineWidget({
  id: 'search',
  name: { de: 'Suche', en: 'Search' },
  description: { de: 'Mit Google, DuckDuckGo oder Bing suchen', en: 'Search with Google, DuckDuckGo or Bing' },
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

    // Pop-up button for the engine: a native <select>, restyled.
    const picker = document.createElement('label');
    picker.className = 'relative flex shrink-0 items-center';
    const select = document.createElement('select');
    select.setAttribute('aria-label', t.engine);
    select.className =
      'h-9 appearance-none rounded-full bg-cell pl-3 pr-8 text-[15px] font-medium text-label shadow-sm';
    for (const [id, { name }] of Object.entries(ENGINES)) {
      select.add(new Option(name, id, false, id === engine));
    }
    picker.append(select, icon(ChevronsUpDown, 'pointer-events-none absolute right-2.5 size-4 text-label-2'));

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

    select.addEventListener('change', () => {
      if (!isEngine(select.value)) return;
      engine = select.value;
      setConfig({ engine });
      updateLabel();
      input.focus();
    });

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
      const url = searchUrl(engine, input.value);
      if (!url) return;
      if (config.newTab) window.open(url, '_blank', 'noopener');
      else location.assign(url);
    });

    bar.append(icon(Search, 'size-5 shrink-0 text-label-2'), input, result, picker);
    form.append(bar);
    el.append(form);
    updateLabel();

    // Start typing right when the page opens, without stealing focus from other elements.
    if (document.activeElement === document.body) input.focus();
  },
});
