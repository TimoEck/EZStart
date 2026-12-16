import type { Localized } from '../../i18n';

/** A link as the widget shows it. */
export interface Link {
  /** The name to show below the icon; empty if none was given, then the tile shows only the icon. */
  name: string;
  /** Always set: the name, otherwise the host. For screen readers and the letter fallback. */
  label: string;
  url: URL;
}

/**
 * Reads an address as typed: `github.com` becomes `https://github.com/`. Only http and https;
 * otherwise null. Without a scheme the host needs a dot or must be localhost, so a stray word isn't a link.
 */
export function parseUrl(input: string): URL | null {
  const value = input.trim();
  if (!value) return null;
  // `scheme:` counts as a scheme unless a port follows (`localhost:8080`, `example.com:8080`).
  const withScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (withScheme !== value && !url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url;
  } catch {
    return null;
  }
}

/** Why an entry can't become a link, for the hint below the address field; null if it's fine. */
export function checkAddress(url: string, name: string): Localized | null {
  if (!url.trim()) {
    // An address typed into the name field still works (see toLinks).
    return name.trim() && !parseUrl(name) ? { de: 'Adresse fehlt', en: 'Address missing' } : null;
  }
  if (parseUrl(url)) return null;
  return { de: 'Keine gültige Adresse, z. B. github.com', en: 'Not a valid address, e.g. github.com' };
}

/** Label for a link: the given name, otherwise the host without `www.`. */
export function linkLabel(name: string, url: URL): string {
  return name.trim() || url.hostname.replace(/^www\./, '');
}

type Entry = { name?: string; url?: string };

/**
 * Moves an address typed into the name field into the address field. Returns
 * the same array if nothing needed to move, so callers can skip saving.
 */
export function fixEntries<E extends Entry>(entries: E[]): E[] {
  let changed = false;
  const fixed = entries.map((entry) => {
    if (entry.url?.trim() || !parseUrl(entry.name ?? '')) return entry;
    changed = true;
    return { ...entry, url: entry.name?.trim() ?? '', name: '' };
  });
  return changed ? fixed : entries;
}

/**
 * Entries from the settings that have a valid address, in order. If the address
 * is empty but the name is an address (typed into the wrong field), that is used.
 */
export function toLinks(entries: ReadonlyArray<{ name?: string; url?: string }>): Link[] {
  const links: Link[] = [];
  for (const entry of entries) {
    const name = entry.name ?? '';
    const typed = entry.url?.trim() ?? '';
    const url = typed ? parseUrl(typed) : parseUrl(name);
    const shown = typed ? name.trim() : '';
    if (url) links.push({ name: shown, label: linkLabel(shown, url), url });
  }
  return links;
}

/**
 * Where the site's own icons usually are: the large touch icon first, then the classic favicon,
 * and for a subdomain (mail.google.com) the parent domain's favicon.
 */
export function iconCandidates(url: URL): string[] {
  const candidates = [`${url.origin}/apple-touch-icon.png`, `${url.origin}/favicon.ico`];
  const labels = url.hostname.split('.');
  const isIp = /^[\d.]+$/.test(url.hostname);
  if (labels.length > 2 && !isIp) candidates.push(`${url.protocol}//${labels.slice(1).join('.')}/favicon.ico`);
  return candidates;
}
