/** A link as the widget shows it. */
export interface Link {
  name: string;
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

/** Name to show: the given name, otherwise the host without `www.`. */
export function linkName(name: string, url: URL): string {
  return name.trim() || url.hostname.replace(/^www\./, '');
}

/** Entries from the settings that have a valid address, in order. */
export function toLinks(entries: ReadonlyArray<{ name?: string; url?: string }>): Link[] {
  const links: Link[] = [];
  for (const entry of entries) {
    const url = parseUrl(entry.url ?? '');
    if (url) links.push({ name: linkName(entry.name ?? '', url), url });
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
