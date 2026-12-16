import { ChevronsUpDown, Search } from 'lucide';
import { icon } from '../../core/icon';
import { defineWidget } from '../../core/types';
import { ENGINES, isEngine, searchUrl } from './engines';

/** Suche mit wählbarer Suchmaschine. Öffnet die Ergebnisse im selben Tab. */
export default defineWidget({
  id: 'search',
  name: { de: 'Suche', en: 'Search' },
  description: { de: 'Mit Google, DuckDuckGo oder Bing suchen', en: 'Search with Google, DuckDuckGo or Bing' },
  icon: Search,
  sizes: ['lg', 'md'],
  defaults: { engine: 'google' as string, newTab: false },
  settings: [
    {
      key: 'engine',
      type: 'select',
      label: { de: 'Suchmaschine', en: 'Search engine' },
      options: Object.entries(ENGINES).map(([value, { name }]) => ({ value, label: { de: name, en: name } })),
    },
    { key: 'newTab', type: 'toggle', label: { de: 'Ergebnisse in neuem Tab', en: 'Open results in a new tab' } },
  ],

  mount(el, { config, setConfig, lang }) {
    const de = lang === 'de';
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

    // Pop-up-Button für die Suchmaschine: natives <select>, im Stil angepasst.
    const picker = document.createElement('label');
    picker.className = 'relative flex shrink-0 items-center';
    const select = document.createElement('select');
    select.setAttribute('aria-label', de ? 'Suchmaschine' : 'Search engine');
    select.className =
      'h-9 appearance-none rounded-full bg-cell pl-3 pr-8 text-[15px] font-medium text-label shadow-sm';
    for (const [id, { name }] of Object.entries(ENGINES)) {
      select.add(new Option(name, id, false, id === engine));
    }
    picker.append(select, icon(ChevronsUpDown, 'pointer-events-none absolute right-2.5 size-4 text-label-2'));

    // Die Suchmaschine steht schon im Auswahlfeld, der Platzhalter bleibt deshalb kurz.
    input.placeholder = de ? 'Suchen' : 'Search';
    function updateLabel() {
      input.setAttribute('aria-label', de ? `Mit ${ENGINES[engine].name} suchen` : `Search with ${ENGINES[engine].name}`);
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
      const url = searchUrl(engine, input.value);
      if (!url) return;
      if (config.newTab) window.open(url, '_blank', 'noopener');
      else location.assign(url);
    });

    bar.append(icon(Search, 'size-5 shrink-0 text-label-2'), input, picker);
    form.append(bar);
    el.append(form);
    updateLabel();

    // Beim Öffnen der Seite gleich lostippen können, ohne anderen Elementen den Fokus zu nehmen.
    if (document.activeElement === document.body) input.focus();
  },
});
