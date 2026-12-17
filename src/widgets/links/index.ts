import { Link as LinkIcon, Plus, Settings } from 'lucide';
import { icon } from '../../core/icon';
import { defineWidget } from '../../core/types';
import { defineTexts } from '../../i18n';
import { checkAddress, fixEntries, iconCandidates, type Link, toLinks } from './links';

/** Narrowest a tile may get (px), including the gap. Links that don't fit in the row are hidden. */
const TILE_WIDTH = 72;

/**
 * App-icon-style tile: the site's own icon once it loads, until then (or if it
 * never does) the first letter of the name.
 */
function tileIcon(link: Link): HTMLElement {
  const box = document.createElement('span');
  box.className =
    'relative grid size-[clamp(36px,38cqh,64px)] place-items-center overflow-hidden rounded-[22%] bg-fill ' +
    'text-[clamp(16px,16cqh,28px)] font-semibold text-label-2 ' +
    // Hover marks just the icon, in its own shape, instead of the whole column.
    'group-hover:ring-[5px] group-hover:ring-fill motion-safe:transition-shadow';
  box.textContent = link.label.charAt(0).toUpperCase();

  const candidates = iconCandidates(link.url);
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.hidden = true;
  img.addEventListener('load', () => {
    if (img.naturalWidth < 2) return img.dispatchEvent(new Event('error'));
    // Touch icons fill the tile; small favicons sit in the middle.
    img.className = img.naturalWidth >= 120 ? 'absolute inset-0 size-full object-cover' : 'size-[58%] object-contain';
    box.textContent = '';
    box.append(img);
    img.hidden = false;
  });
  img.addEventListener('error', () => {
    const next = candidates.shift();
    if (next) img.src = next;
  });
  img.src = candidates.shift()!;
  return box;
}

/** Your own links as app-style tiles with the sites' icons. */
export default defineWidget({
  id: 'links',
  name: { de: 'Schnellzugriffe', en: 'Quick Links' },
  description: { de: 'Deine Links mit dem Symbol der Seite', en: 'Your links with the site icons' },
  icon: LinkIcon,
  sizes: ['md', 'lg', 'sm'],
  defaults: { links: [] as Array<{ name: string; url: string }>, newTab: false },
  texts: defineTexts({
    de: {
      noLinks: 'Noch keine Links.',
      addLinks: 'Links hinzufügen',
      noValidAddress: 'Die Links haben keine gültige Adresse.',
      checkLinks: 'Links prüfen',
    },
    en: {
      noLinks: 'No links yet.',
      addLinks: 'Add Links',
      noValidAddress: 'The links have no valid address.',
      checkLinks: 'Check Links',
    },
  }),
  settings: [
    {
      key: 'links',
      type: 'list',
      label: { de: 'Links', en: 'Links' },
      addLabel: { de: 'Link hinzufügen', en: 'Add Link' },
      maxItems: 12,
      // Address first: it is what makes a link, and what people type first.
      fields: [
        {
          key: 'url',
          kind: 'url',
          label: { de: 'Adresse', en: 'Address' },
          placeholder: { de: 'Adresse, z. B. github.com', en: 'Address, e.g. github.com' },
          maxLength: 2000,
          check: (value, item) => checkAddress(value, item.name ?? ''),
        },
        {
          key: 'name',
          label: { de: 'Name', en: 'Name' },
          placeholder: { de: 'Name (optional)', en: 'Name (optional)' },
          maxLength: 40,
        },
      ],
    },
    { key: 'newTab', type: 'toggle', label: { de: 'In neuem Tab öffnen', en: 'Open in a new tab' } },
  ],

  // Addresses typed into the name field (as the first version invited) move to the address field.
  upgrade(config) {
    if (!Array.isArray(config.links)) return config;
    const entries = config.links.filter((entry) => typeof entry === 'object' && entry !== null);
    return { ...config, links: fixEntries(entries) };
  },

  mount(el, { config, t, openSettings }) {
    const entries = config.links;
    const links = toLinks(entries);
    el.className = 'flex size-full items-center justify-center px-[3cqw]';

    if (!links.length) {
      // Entries that exist but have no usable address must not look like "no links".
      const unusable = entries.length > 0;
      const empty = document.createElement('div');
      // In a narrow widget (an SM one on a phone) only a round button shows; the texts stay for screen readers.
      empty.className = 'flex flex-col items-center gap-3 px-4 text-center @max-[10rem]:px-0';
      const message = document.createElement('p');
      message.className = 'text-[15px] text-label-2 text-balance @max-[10rem]:sr-only';
      message.textContent = unusable ? t.noValidAddress : t.noLinks;
      // Straight to the settings, instead of explaining where to find them.
      const open = document.createElement('button');
      open.type = 'button';
      open.className =
        'inline-flex h-9 max-w-full items-center gap-1.5 rounded-full bg-accent-fill px-4 text-[15px] font-semibold ' +
        'text-on-accent motion-safe:transition-opacity hover:opacity-90 @max-[10rem]:size-11 @max-[10rem]:justify-center @max-[10rem]:px-0';
      const label = document.createElement('span');
      label.className = 'truncate @max-[10rem]:sr-only';
      label.textContent = unusable ? t.checkLinks : t.addLinks;
      open.append(icon(unusable ? Settings : Plus, 'size-4 shrink-0', 2.5), label);
      open.addEventListener('click', openSettings);
      empty.append(message, open);
      el.append(empty);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'grid w-full auto-cols-fr grid-flow-col gap-1';
    for (const link of links) {
      const a = document.createElement('a');
      a.href = link.url.href;
      a.className = 'group grid max-w-full justify-items-center gap-1.5 rounded-control p-1';
      if (config.newTab) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      a.append(tileIcon(link));
      if (link.name) {
        const name = document.createElement('span');
        name.className = 'max-w-full truncate text-[13px] text-label';
        name.textContent = link.name;
        a.append(name);
      } else {
        // Icon only: the host still names the link for screen readers and on hover.
        a.setAttribute('aria-label', link.label);
        a.title = link.label;
      }

      const item = document.createElement('li');
      item.className = 'grid min-w-0 justify-items-center';
      item.append(a);
      list.append(item);
    }
    el.append(list);

    // Show as many links as fit side by side; hidden ones are out of the tab order too.
    const items = [...list.children] as HTMLElement[];
    const fit = () => {
      const count = Math.max(1, Math.floor(list.clientWidth / TILE_WIDTH));
      items.forEach((item, index) => (item.hidden = index >= count));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(list);
    return () => observer.disconnect();
  },
});
