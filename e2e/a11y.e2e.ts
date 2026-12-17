import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { customize, expect, panel, test } from './fixtures';

/**
 * Accessibility: axe checks the page against WCAG 2.2 A and AA in its main states.
 * It finds what can be checked automatically (contrast, names, ARIA, structure);
 * keyboard flows are covered by the other tests.
 */
async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`,
  );
  expect(summary, summary.join('\n')).toEqual([]);
}

/** Lets transitions (sheet, panel) finish, so colors are measured in their final state. */
async function settle(page: Page) {
  await page.waitForTimeout(500);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test('start page', async ({ page }) => {
      await page.goto('/');
      await expectNoViolations(page);
    });

    test('search engine menu', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Suchmaschine: Google' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expectNoViolations(page);
    });

    test.describe('first visit', () => {
      test.use({ firstVisit: true });

      test('welcome with templates', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('dialog', { name: 'Willkommen bei EZStart' })).toBeVisible();
        await settle(page);
        await expectNoViolations(page);
      });

      test('tour', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('dialog', { name: 'Willkommen bei EZStart' })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog', { name: 'Anpassen' })).toBeVisible();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('dialog', { name: 'Widgets hinzufügen' })).toBeVisible();
        await settle(page);
        await expectNoViolations(page);
      });
    });

    test('customizing, with the panel', async ({ page }) => {
      await page.goto('/');
      await customize(page);
      await settle(page);
      await expectNoViolations(page);
    });

    test('settings sheet with a list', async ({ page }) => {
      await page.goto('/');
      await customize(page);
      await page.getByRole('button', { name: 'Suche entfernen' }).click();
      await panel(page).getByRole('button', { name: 'Schnellzugriffe hinzufügen' }).click();
      await page.getByRole('button', { name: 'Einstellungen für Schnellzugriffe' }).click();
      const sheet = page.getByRole('dialog', { name: 'Schnellzugriffe' });
      await sheet.getByRole('button', { name: 'Link hinzufügen' }).click();
      await page.keyboard.type('github.com');
      await sheet.getByRole('button', { name: 'Link hinzufügen' }).click();
      await page.keyboard.type('kaputt');
      await sheet.getByRole('button', { name: 'Link hinzufügen' }).focus(); // shows the hint below "kaputt"
      await settle(page);
      await expectNoViolations(page);
    });

    test('keyboard shortcuts overview', async ({ page }) => {
      await page.goto('/');
      await page.locator('body').click({ position: { x: 5, y: 5 } });
      await page.keyboard.press('?');
      await expect(page.getByRole('dialog')).toBeVisible();
      await settle(page);
      await expectNoViolations(page);
    });

    test('Quick Links and the calculator', async ({ page }) => {
      await page.goto('/');
      await customize(page);
      await page.getByRole('button', { name: 'Begrüßung entfernen' }).click();
      await panel(page).getByRole('button', { name: 'Schnellzugriffe hinzufügen' }).click();
      await page.getByRole('button', { name: 'Fertig' }).click();
      await page.getByRole('searchbox').fill('= 2 * 21');
      await expectNoViolations(page);
    });

    test('To-Dos with open and done tasks', async ({ page }) => {
      await page.goto('/');
      await customize(page);
      await page.getByRole('button', { name: 'Begrüßung entfernen' }).click();
      await panel(page).getByRole('button', { name: 'Aufgaben hinzufügen' }).click();
      await page.getByRole('button', { name: 'Fertig' }).click();
      const input = page.getByRole('textbox', { name: 'Neue Aufgabe' });
      for (const task of ['Zahnarzt anrufen', 'Milch kaufen']) {
        await input.fill(task);
        await input.press('Enter');
      }
      await page.getByRole('checkbox', { name: 'Milch kaufen' }).check();
      await page.getByRole('checkbox', { name: 'Zahnarzt anrufen' }).hover(); // shows ×
      await settle(page);
      await settle(page);
      await expectNoViolations(page);
    });
  });
}

test('phone, customizing @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await settle(page);
  await expectNoViolations(page);
});
