import type { Locator, Page } from '@playwright/test';
import { cell, customize, expect, panel, test, toast, widget } from './fixtures';

/** Drags with a finger (real touch events, so the browser decides on scrolling as on a phone). */
async function fingerDrag(page: Page, from: Locator, to: Locator, { hold = 0, at = 'center' } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const start = at === 'center' ? { x: a.x + a.width / 2, y: a.y + a.height / 2 } : { x: a.x + 30, y: a.y + 30 };
  const end = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  if (hold) await page.waitForTimeout(hold);
  for (let step = 1; step <= 8; step++) {
    const point = { x: start.x + ((end.x - start.x) * step) / 8, y: start.y + ((end.y - start.y) * step) / 8 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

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

test('search engine: logo in the field, logo and name in the menu, kept', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox');
  const picker = widget(page, 'Suche').getByRole('button', { name: 'Suchmaschine: Google' });
  await picker.click();
  const menu = page.getByRole('menu', { name: 'Suchmaschine' });
  await expect(menu.getByRole('menuitemradio')).toHaveText([
    'Google',
    'DuckDuckGo',
    'Bing',
    'Ecosia',
    'Brave Search',
    'Startpage',
    'Qwant',
    'Wikipedia',
    'YouTube',
  ]);
  await expect(menu.getByRole('menuitemradio', { name: 'Google' })).toHaveAttribute('aria-checked', 'true');
  await expect(menu.getByRole('menuitemradio', { name: 'Google' })).toBeFocused();
  // The button shows only the logo, so the query keeps its room.
  await expect(picker).not.toContainText('Google');

  await menu.getByRole('menuitemradio', { name: 'DuckDuckGo' }).click();
  await expect(menu).toBeHidden();
  await expect(search).toBeFocused();
  await expect(search).toHaveAccessibleName('Mit DuckDuckGo suchen');
  const duck = widget(page, 'Suche').getByRole('button', { name: 'Suchmaschine: DuckDuckGo' });
  await expect(duck).toBeVisible();

  // By keyboard: ArrowDown opens on the current engine, Escape closes back to the button.
  await duck.focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'DuckDuckGo' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'Bing' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(menu.getByRole('menuitemradio', { name: 'YouTube' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'Google' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(duck).toBeFocused();
  await expect(duck).toHaveAttribute('aria-expanded', 'false');

  await page.reload();
  await expect(widget(page, 'Suche').getByRole('button', { name: 'Suchmaschine: DuckDuckGo' })).toBeVisible();
  const request = page.waitForRequest(/^https:\/\/duckduckgo\.com\/\?q=Hallo%20Welt$/);
  await page.getByRole('searchbox').fill('Hallo Welt');
  await page.getByRole('searchbox').press('Enter');
  await request;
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

test('on a phone, tapping a widget opens one sheet for size, settings and removing @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  // The widget shows its name instead of crowded controls.
  await expect(widget(page, 'Uhr').getByRole('button', { name: 'Einstellungen für Uhr' })).toBeHidden();
  await expect(widget(page, 'Uhr').getByRole('radiogroup')).toBeHidden();

  await widget(page, 'Uhr').click();
  const sheet = page.getByRole('dialog', { name: 'Uhr' });
  await expect(sheet.getByRole('switch', { name: 'Sekunden anzeigen' })).toBeVisible();
  await sheet.getByRole('radio', { name: 'SM' }).click();
  await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 1');
  await expect(sheet.getByRole('radio', { name: 'SM' })).toHaveAttribute('aria-checked', 'true');

  await sheet.getByRole('button', { name: 'Widget entfernen' }).click();
  await expect(sheet).toBeHidden();
  await expect(widget(page, 'Uhr')).toHaveCount(0);
  await expect(toast(page)).toContainText('Uhr entfernt');

  // The … button opens the same sheet, also for widgets without settings.
  await widget(page, 'Suche').getByRole('button', { name: 'Optionen für Suche' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Suche' }).getByRole('button', { name: 'Widget entfernen' }),
  ).toBeVisible();
});

test('on a phone, widgets are dragged with a finger: from the panel by long press, on the grid right away @mobile', async ({
  page,
}) => {
  await page.goto('/');
  await customize(page);
  await page.getByRole('button', { name: 'Uhr entfernen' }).click();

  // A quick swipe over a card scrolls; it doesn't drag.
  const card = panel(page).getByRole('listitem').filter({ hasText: 'Uhr' });
  await fingerDrag(page, card, await cell(page, 1, 1), { at: 'corner' });
  await expect(widget(page, 'Uhr')).toHaveCount(0);

  await card.scrollIntoViewIfNeeded();
  await fingerDrag(page, card, await cell(page, 1, 2), { hold: 500, at: 'corner' });
  await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 2');

  await fingerDrag(page, widget(page, 'Uhr'), await cell(page, 1, 3));
  await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 3');
  // The drag didn't count as a tap.
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the greeting name can be typed into the empty field on an iPhone @iphone', async ({ page }) => {
  await page.goto('/');
  for (const size of ['LG', 'MD']) {
    if (size === 'MD') {
      await customize(page);
      await widget(page, 'Begrüßung').click();
      await page.getByRole('dialog', { name: 'Begrüßung' }).getByRole('radio', { name: 'MD' }).click();
      await page.getByRole('dialog', { name: 'Begrüßung' }).getByRole('button', { name: 'Fertig' }).click();
      await page.getByRole('button', { name: 'Fertig' }).click();
    }
    const name = widget(page, 'Begrüßung').getByRole('textbox', { name: 'Dein Name' });
    await expect(name).toHaveText('');
    await name.tap();
    await page.keyboard.type('Timo');
    await expect(name).toHaveText('Timo');
    // Emptied while typing, it still takes text.
    for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
    await expect(name).toHaveText('');
    await page.keyboard.type('Ada');
    await expect(name).toHaveText('Ada');
    // Emptied again for the next size.
    for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
    await page.keyboard.press('Enter');
  }
});

test('the greeting name stops at 24 characters and stays inside a narrow widget @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await widget(page, 'Begrüßung').click();
  await page.getByRole('dialog', { name: 'Begrüßung' }).getByRole('radio', { name: 'MD' }).click();
  await page.getByRole('dialog', { name: 'Begrüßung' }).getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();

  const name = widget(page, 'Begrüßung').getByRole('textbox', { name: 'Dein Name' });
  await name.click();
  // One long word, typed past the limit: it stops at 24 characters.
  await page.keyboard.type('Wolfgangwolfgangwolfgangwolfgang');
  await expect(name).toHaveText('Wolfgangwolfgangwolfgang');
  // Pasting stops there too.
  await page.keyboard.insertText(' Schmidt');
  await expect(name).toHaveText('Wolfgangwolfgangwolfgang');
  await page.keyboard.press('Enter');

  // It wraps inside the widget instead of running out of it.
  const [box, text] = [(await widget(page, 'Begrüßung').boundingBox())!, (await name.boundingBox())!];
  expect(text.x).toBeGreaterThanOrEqual(box.x);
  expect(text.x + text.width).toBeLessThanOrEqual(box.x + box.width);

  await page.reload();
  await expect(widget(page, 'Begrüßung').getByRole('textbox', { name: 'Dein Name' })).toHaveText(
    'Wolfgangwolfgangwolfgang',
  );
});

test('on a phone, an MD widget dragged onto another MD widget swaps places with it @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  for (const name of ['Begrüßung', 'Suche']) {
    await widget(page, name).click();
    await page.getByRole('dialog', { name }).getByRole('radio', { name: 'MD' }).click();
    await page.getByRole('dialog', { name }).getByRole('button', { name: 'Fertig' }).click();
  }
  // Grabbed in the middle and dropped over the middle of the other one.
  await fingerDrag(page, widget(page, 'Suche'), widget(page, 'Begrüßung'));
  await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, MD, Zeile 2, Spalte 1');
  await expect(widget(page, 'Begrüßung')).toHaveAccessibleName('Begrüßung, MD, Zeile 3, Spalte 1');
});

test.describe('first visit on a phone', () => {
  test.use({ firstVisit: true });

  test('the Productive template fits, including the narrow Quick Links @mobile', async ({ page }) => {
    await page.goto('/');
    const welcome = page.getByRole('dialog', { name: 'Willkommen bei EZStart' });
    await welcome.getByRole('switch', { name: 'Kurzer Rundgang danach' }).uncheck();
    await welcome.getByRole('button', { name: 'Produktiv' }).click();
    const links = widget(page, 'Schnellzugriffe');
    const add = links.getByRole('button', { name: 'Links hinzufügen' });
    await expect(add).toBeVisible();
    // The button stays inside the narrow widget instead of being cut off.
    const [box, button] = [(await links.boundingBox())!, (await add.boundingBox())!];
    expect(button.x).toBeGreaterThanOrEqual(box.x);
    expect(button.x + button.width).toBeLessThanOrEqual(box.x + box.width);
    await add.click();
    await expect(page.getByRole('dialog', { name: 'Schnellzugriffe' })).toBeVisible();
  });
});

test('the tour on a phone explains tapping and skips the keyboard @mobile', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await panel(page).getByRole('button', { name: 'Rundgang' }).click();
  await expect(page.getByRole('dialog', { name: 'Anpassen' })).toContainText('1 von 4');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Widgets hinzufügen' })).toContainText('Oder tippe auf +');
  await page.keyboard.press('Enter');
  const widgetStep = page.getByRole('dialog', { name: 'Verschieben und einstellen' });
  await expect(widgetStep).toContainText('Tippe es an');
  // The bubble stays inside the screen.
  await page.waitForTimeout(400);
  const box = (await widgetStep.locator('section').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Vorlagen und mehr' })).toContainText('4 von 4');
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
