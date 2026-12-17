import { customize, expect, panel, test, widget } from './fixtures';

test('keyboard shortcuts: E customizes, / searches, ? lists the shortcuts', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('#panel-toggle');
  await page.locator('body').click({ position: { x: 5, y: 5 } });

  await page.keyboard.press('e');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('searchbox')).toHaveValue('');

  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Tastaturkürzel' })).toBeVisible();
});

test.describe('calculator', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('= in the search field calculates, Enter copies the result', async ({ page }) => {
    await page.goto('/');
    const search = page.getByRole('searchbox');
    await search.fill('= 19 * 1,19');
    const result = widget(page, 'Suche').locator('output');
    await expect(result).toHaveText('= 22,61');

    await search.press('Enter');
    await expect(result).toHaveText('Kopiert');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('22,61');
    expect(new URL(page.url()).pathname).toBe('/');
  });
});

test('Quick Links: add links in the settings and reorder them', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await page.getByRole('button', { name: 'Suche entfernen' }).click();
  await panel(page).getByRole('button', { name: 'Schnellzugriffe hinzufügen' }).click();
  await page.getByRole('button', { name: 'Einstellungen für Schnellzugriffe' }).click();

  const sheet = page.getByRole('dialog', { name: 'Schnellzugriffe' });
  for (const address of ['github.com', 'wikipedia.org']) {
    await sheet.getByRole('button', { name: 'Link hinzufügen' }).click();
    await page.keyboard.type(address);
  }
  await sheet.getByRole('button', { name: 'Eintrag 2 verschieben' }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(sheet.getByRole('status')).toHaveText('An Position 1 von 2');
  await sheet.getByRole('button', { name: 'Fertig' }).click();

  const links = widget(page, 'Schnellzugriffe').getByRole('link');
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute('href', 'https://wikipedia.org/');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://github.com/');
});

test.describe('English', () => {
  test.use({ locale: 'en-US' });

  test('follows the browser language', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Customize' })).toBeVisible();
    await expect(widget(page, 'Clock')).toHaveAccessibleName('Clock, LG, row 1, column 1');
  });
});

test('on a phone the panel opens as a sheet and leaves the widget controls usable @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await expect(panel(page)).toBeInViewport();
  // The controls of the widgets stay reachable above the sheet.
  await page.getByRole('button', { name: 'Uhr entfernen' }).click({ trial: true });
  await page.getByRole('button', { name: 'Uhr entfernen' }).click();
  await panel(page).getByRole('button', { name: 'Uhr hinzufügen' }).click();
  await expect(widget(page, 'Uhr')).toBeVisible();
});

test('To-Dos: add, check off, delete, and it is kept', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await page.getByRole('button', { name: 'Begrüßung entfernen' }).click();
  await panel(page).getByRole('button', { name: 'Aufgaben hinzufügen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();

  const todo = widget(page, 'Aufgaben');
  await expect(todo.getByText('Nichts zu tun')).toBeVisible();
  const input = todo.getByRole('textbox', { name: 'Neue Aufgabe' });
  for (const task of ['Zahnarzt anrufen', 'Milch kaufen', 'Reifen wechseln']) {
    await input.fill(task);
    await input.press('Enter');
  }
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');

  // Checked off, a task moves below the open ones.
  await todo.getByRole('checkbox', { name: 'Zahnarzt anrufen' }).check();
  await expect(todo.locator('label')).toHaveText(['Milch kaufen', 'Reifen wechseln', 'Zahnarzt anrufen']);
  await expect(todo.getByRole('checkbox', { name: 'Zahnarzt anrufen' })).toBeFocused();

  await todo.getByRole('button', { name: '„Milch kaufen“ löschen' }).click();
  await page.reload();
  await expect(todo.locator('label')).toHaveText(['Reifen wechseln', 'Zahnarzt anrufen']);
  await expect(todo.getByRole('checkbox', { name: 'Zahnarzt anrufen' })).toBeChecked();

  await todo.getByRole('button', { name: 'Erledigte entfernen' }).click();
  await expect(todo.locator('label')).toHaveText(['Reifen wechseln']);
});

test('Quick Links without links open their settings from the widget', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await page.getByRole('button', { name: 'Begrüßung entfernen' }).click();
  await panel(page).getByRole('button', { name: 'Schnellzugriffe hinzufügen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();

  const links = widget(page, 'Schnellzugriffe');
  await expect(links.getByText('Noch keine Links.')).toBeVisible();
  await links.getByRole('button', { name: 'Links hinzufügen' }).click();

  // Straight into the settings, without customizing first.
  const sheet = page.getByRole('dialog', { name: 'Schnellzugriffe' });
  await expect(sheet).toBeVisible();
  // The switch's knob is drawn (it once had no color and vanished into the track).
  const knob = sheet.getByRole('switch', { name: 'In neuem Tab öffnen' }).locator('+ *');
  await expect(knob).toHaveCSS('background-color', 'rgb(255, 255, 255)');

  await sheet.getByRole('button', { name: 'Link hinzufügen' }).click();
  await page.keyboard.type('github.com');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(sheet).toBeHidden();
  await expect(links.getByRole('link', { name: 'github.com' })).toBeFocused();
});
