import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** Tests run offline: requests to other servers (e.g. Quick Links icons) are blocked. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => route.abort());
    await use(page);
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
