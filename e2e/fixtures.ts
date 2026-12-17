import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** The classic layout, as saved on a first visit that kept it. */
const CLASSIC = JSON.stringify({
  app: 'ezstart',
  version: 2,
  grid: { cols: 3, rows: 3 },
  items: ['clock', 'greeting', 'search'].map((type, row) => ({
    uid: `start-${type}`,
    type,
    col: 0,
    row,
    size: 'lg',
    config: {},
  })),
});

/**
 * Every test page:
 * - starts with the classic layout saved, so no welcome appears (see firstVisit);
 * - runs offline: requests to other servers (e.g. Quick Links icons) are blocked;
 * - fails the test if the Content-Security-Policy from public/_headers blocked
 *   anything, so a change that needs a wider policy is noticed here, not live.
 */
export const test = base.extend<{ firstVisit: boolean }>({
  // Tests start as a returning visitor with the classic layout, unless they set firstVisit.
  firstVisit: [false, { option: true }],
  page: async ({ page, firstVisit }, use) => {
    if (!firstVisit) {
      await page.addInitScript((layout) => {
        if (localStorage.getItem('ezstart.layout.v1') === null) localStorage.setItem('ezstart.layout.v1', layout);
      }, CLASSIC);
    }
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => route.abort());
    const blocked: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('Content Security Policy'))
        blocked.push(message.text());
    });
    await use(page);
    expect(blocked, 'blocked by the Content-Security-Policy').toEqual([]);
  },
});
export { expect };

/** A widget on the grid, by the start of its name, e.g. "Uhr". */
export const widget = (page: Page, name: string): Locator =>
  page.locator('#grid').getByRole('article', { name: new RegExp(`^${name},`) });

/** The empty cell in a row and column (1-based). */
export async function cell(page: Page, row: number, col: number): Promise<Locator> {
  const cols = await page.locator('#grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  return page.locator('#grid > div').nth((row - 1) * cols + (col - 1));
}

export async function customize(page: Page) {
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.locator('#panel-toggle')).toHaveAttribute('aria-expanded', 'true');
}

export const panel = (page: Page) => page.locator('#panel');
export const toast = (page: Page) => page.locator('#toast');
