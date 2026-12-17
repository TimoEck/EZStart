import { cell, customize, expect, panel, test, toast, widget } from './fixtures';

test.describe('first visit', () => {
  test.use({ firstVisit: true });

  test('welcomes with templates; closing keeps the classic layout and focuses the search', async ({ page }) => {
    await page.goto('/');
    const welcome = page.getByRole('dialog', { name: 'Willkommen bei EZStart' });
    await expect(welcome.getByRole('button')).toHaveText([
      'Fertig',
      'Klassisch',
      'Minimal',
      'Produktiv',
      'Leer beginnen',
    ]);
    await expect(welcome.getByRole('switch', { name: 'Kurzer Rundgang danach' })).toBeChecked();
    await welcome.getByRole('switch', { name: 'Kurzer Rundgang danach' }).uncheck();
    // Behind it, the classic layout.
    await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, LG, Zeile 1, Spalte 1');
    await expect(widget(page, 'Begrüßung')).toHaveAccessibleName('Begrüßung, LG, Zeile 2, Spalte 1');
    await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, LG, Zeile 3, Spalte 1');

    await page.keyboard.press('Escape');
    await expect(welcome).toBeHidden();
    await expect(page.getByRole('searchbox')).toBeFocused();
    await page.reload();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(widget(page, 'Begrüßung')).toBeVisible();
  });

  test('picking a template lays it out and keeps it', async ({ page }) => {
    await page.goto('/');
    const welcome = page.getByRole('dialog', { name: 'Willkommen bei EZStart' });
    await welcome.getByRole('switch', { name: 'Kurzer Rundgang danach' }).uncheck();
    await welcome.getByRole('button', { name: 'Produktiv' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 1');
    await expect(widget(page, 'Begrüßung')).toHaveAccessibleName('Begrüßung, MD, Zeile 1, Spalte 2');
    await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, LG, Zeile 2, Spalte 1');
    await expect(widget(page, 'Aufgaben')).toHaveAccessibleName('Aufgaben, MD, Zeile 3, Spalte 1');
    await expect(widget(page, 'Schnellzugriffe')).toHaveAccessibleName('Schnellzugriffe, SM, Zeile 3, Spalte 3');
    await page.reload();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(widget(page, 'Aufgaben')).toBeVisible();
  });
});

test.describe('tour', () => {
  test.use({ firstVisit: true });

  test('follows the welcome, walks through customizing, and Escape ends it', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('dialog', { name: 'Willkommen bei EZStart' }).getByRole('button', { name: 'Minimal' }).click();

    const tour = page.getByRole('dialog', { name: 'Anpassen' });
    await expect(tour).toContainText('1 von 5');
    await expect(tour.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await expect(tour.getByRole('button', { name: 'Zurück' })).toBeHidden();

    // The second step switches customizing on, to show the widget list.
    await tour.getByRole('button', { name: 'Weiter' }).click();
    const add = page.getByRole('dialog', { name: 'Widgets hinzufügen' });
    await expect(add).toContainText('2 von 5');
    await expect(page.locator('body')).toHaveClass(/is-editing/);
    await add.getByRole('button', { name: 'Zurück' }).click();
    await expect(page.getByRole('dialog', { name: 'Anpassen' })).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/is-editing/);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/is-editing/);
    await expect(page.getByRole('searchbox')).toBeFocused();
    await expect(widget(page, 'Begrüßung')).toHaveCount(0);
  });

  test('starts again from the panel, ends with “Fertig” and keeps customizing on', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('dialog', { name: 'Willkommen bei EZStart' }).getByRole('switch').uncheck();
    await page.keyboard.press('Escape');
    await customize(page);
    await panel(page).getByRole('button', { name: 'Rundgang' }).click();

    const titles = [
      'Anpassen',
      'Widgets hinzufügen',
      'Verschieben und einstellen',
      'Vorlagen und mehr',
      'Tastaturkürzel',
    ];
    for (const [i, name] of titles.entries()) {
      const step = page.getByRole('dialog', { name });
      await expect(step).toContainText(`${i + 1} von 5`);
      const last = i === titles.length - 1;
      await expect(step.getByRole('button', { name: 'Überspringen' })).toBeVisible({ visible: !last });
      await step.getByRole('button', { name: last ? 'Fertig' : 'Weiter' }).click();
    }
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('body')).toHaveClass(/is-editing/);
    await expect(panel(page).getByRole('button', { name: 'Rundgang' })).toBeFocused();
  });
});

test('a template from the panel replaces the layout, undoably', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await panel(page).getByRole('button', { name: 'Vorlagen' }).click();
  await page.getByRole('dialog', { name: 'Vorlagen' }).getByRole('button', { name: 'Minimal' }).click();
  await expect(widget(page, 'Begrüßung')).toHaveCount(0);
  await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, LG, Zeile 2, Spalte 1');
  await expect(toast(page)).toContainText('Vorlage „Minimal“ geladen');
  await expect(panel(page).getByRole('button', { name: 'Vorlagen' })).toBeFocused();

  await toast(page).getByRole('button', { name: 'Widerrufen' }).click();
  await expect(widget(page, 'Begrüßung')).toHaveAccessibleName('Begrüßung, LG, Zeile 2, Spalte 1');
});

test('removing can be undone, and added widgets survive a reload', async ({ page }) => {
  await page.goto('/');
  await customize(page);

  await page.getByRole('button', { name: 'Suche entfernen' }).click();
  await expect(widget(page, 'Suche')).toHaveCount(0);
  await expect(toast(page)).toContainText('Suche entfernt');
  await toast(page).getByRole('button', { name: 'Widerrufen' }).click();
  await expect(widget(page, 'Suche')).toBeVisible();

  await page.getByRole('button', { name: 'Suche entfernen' }).click();
  await panel(page).getByRole('button', { name: 'Schnellzugriffe hinzufügen' }).click();
  await expect(widget(page, 'Schnellzugriffe')).toHaveAccessibleName('Schnellzugriffe, MD, Zeile 3, Spalte 1');

  await page.reload();
  await expect(widget(page, 'Schnellzugriffe')).toBeVisible();
  await expect(widget(page, 'Suche')).toHaveCount(0);
});

test('a widget can be dragged from the panel onto a cell', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await page.getByRole('button', { name: 'Suche entfernen' }).click();

  const card = panel(page).getByRole('listitem').filter({ hasText: 'Uhr' });
  await card.getByRole('radio', { name: 'SM' }).click();
  await card.dragTo(await cell(page, 3, 2));
  await expect(widget(page, 'Uhr').last()).toHaveAccessibleName('Uhr, SM, Zeile 3, Spalte 2');
});

test('a widget lands where it is dropped, wherever it was grabbed: LG onto LG swaps', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  // Grabbed in the middle and dropped over the middle of the other LG widget.
  await widget(page, 'Suche').dragTo(widget(page, 'Uhr'));
  await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, LG, Zeile 1, Spalte 1');
  await expect(widget(page, 'Uhr')).toHaveAccessibleName('Uhr, LG, Zeile 3, Spalte 1');
});

test('while dragging, the cells the widget would take are highlighted in the theme color', async ({ page }) => {
  await page.goto('/');
  // A theme only sets its accent; the highlight follows.
  await page.evaluate(() => document.documentElement.style.setProperty('--color-accent', 'rgb(0, 128, 0)'));
  await customize(page);
  const from = (await widget(page, 'Suche').boundingBox())!;
  const to = (await widget(page, 'Uhr').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });

  const highlighted = page.locator('#grid > [data-drop="ok"]');
  await expect(highlighted).toHaveCount(3);
  await expect(highlighted.first()).toHaveCSS('border-top-color', 'rgb(0, 128, 0)');
  // The copy under the pointer lets the highlight show through.
  await expect(page.locator('.drag-ghost')).toHaveCSS('opacity', '0.9');

  await page.keyboard.press('Escape');
  await expect(highlighted).toHaveCount(0);
  await expect(page.locator('.drag-ghost')).toHaveCount(0);
  await page.mouse.up();
  // Cancelled: nothing moved, and customizing is still on.
  await expect(widget(page, 'Suche')).toHaveAccessibleName('Suche, LG, Zeile 3, Spalte 1');
  await expect(page.locator('#panel-toggle')).toHaveAttribute('aria-expanded', 'true');
});

test('widgets resize, move by keyboard and are removed with Delete', async ({ page }) => {
  await page.goto('/');
  await customize(page);

  const clock = widget(page, 'Uhr');
  await clock.getByRole('radio', { name: 'SM' }).click();
  await expect(clock).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 1');

  await clock.focus();
  await page.keyboard.press('ArrowRight');
  await expect(clock).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 2');
  await expect(clock).toBeFocused();

  await page.keyboard.press('Delete');
  await expect(clock).toHaveCount(0);
  await expect(toast(page)).toContainText('Uhr entfernt');
});

test('the grid size can grow, and shrinking removes what has no room, undoably', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  const picker = page.getByRole('combobox', { name: /^Raster/ });

  await picker.selectOption({ label: '4 Spalten × 4 Zeilen' });
  await expect(page.locator('#grid > div')).toHaveCount(16);
  await panel(page).getByRole('button', { name: 'Uhr hinzufügen' }).click();
  await expect(widget(page, 'Uhr').last()).toHaveAccessibleName('Uhr, SM, Zeile 1, Spalte 4');

  await picker.selectOption({ label: '3 Spalten × 3 Zeilen' });
  await expect(page.locator('#grid > div')).toHaveCount(9);
  await expect(widget(page, 'Uhr')).toHaveCount(1);
  await expect(toast(page)).toContainText('1 Widget entfernt, kein Platz mehr');

  await toast(page).getByRole('button', { name: 'Widerrufen' }).click();
  await expect(page.locator('#grid > div')).toHaveCount(16);
  await expect(widget(page, 'Uhr')).toHaveCount(2);
  await expect(picker).toHaveValue('3');
});

test('an old saved layout is brought up to date and saved again', async ({ page }) => {
  // Version 1, before the grid size; an address typed into the name field; a broken setting.
  const old = {
    app: 'ezstart',
    version: 1,
    items: [
      { uid: 'l', type: 'links', col: 0, row: 0, size: 'lg', config: { links: [{ name: 'github.com', url: '' }] } },
      { uid: 'c', type: 'clock', col: 0, row: 1, size: 'lg', config: { hour12: 'yes' } },
    ],
  };
  await page.addInitScript((layout) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('ezstart.layout.v1', layout);
      sessionStorage.setItem('seeded', '1');
    }
  }, JSON.stringify(old));
  await page.goto('/');

  await expect(widget(page, 'Schnellzugriffe').getByRole('link')).toHaveAttribute('href', 'https://github.com/');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ezstart.layout.v1')!));
  expect(saved.version).toBe(2);
  expect(saved.grid).toEqual({ cols: 3, rows: 3 });
  expect(saved.items[0].config.links).toEqual([{ url: 'github.com', name: '' }]);
  expect(saved.items[1].config).toEqual({ hour12: false });
});

test('while customizing, the keyboard skips what is inside the widgets', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  const search = page.getByRole('searchbox');
  // Start at the first widget and tab through all of them.
  await widget(page, 'Uhr').focus();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    await expect(search).not.toBeFocused();
  }
  await page.getByRole('button', { name: 'Fertig' }).click();
  await search.focus();
  await expect(search).toBeFocused();
});

test('while customizing, the buttons of a small widget leave its content uncovered', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem(
      'ezstart.layout.v1',
      JSON.stringify({
        app: 'ezstart',
        version: 2,
        grid: { cols: 3, rows: 3 },
        items: [
          { uid: 'a', type: 'clock', col: 0, row: 0, size: 'sm', config: {} },
          { uid: 'b', type: 'links', col: 1, row: 0, size: 'sm', config: { links: [] } },
        ],
      }),
    ),
  );
  await page.reload();
  await customize(page);
  await page.waitForTimeout(500); // let the content move in between the buttons

  const clock = widget(page, 'Uhr');
  await expect(clock.getByText(/^\d{2}:\d{2}$/)).toBeVisible();
  // The area the widget draws in, not just what it draws now.
  const area = clock.locator('[data-content] > div').first();
  const covers = [
    clock.getByRole('button', { name: 'Uhr entfernen' }),
    clock.getByRole('button', { name: 'Einstellungen für Uhr' }),
    clock.getByRole('radiogroup'),
  ];
  const content = (await area.boundingBox())!;
  for (const control of covers) {
    const box = (await control.boundingBox())!;
    const overlaps =
      box.x < content.x + content.width &&
      content.x < box.x + box.width &&
      box.y < content.y + content.height &&
      content.y < box.y + box.height;
    expect(overlaps, await control.getAttribute('aria-label')).toBe(false);
  }

  // Sizes are offered from small to large, whatever order the widget lists them in.
  await expect(widget(page, 'Schnellzugriffe').getByRole('radio')).toHaveText(['SM', 'MD', 'LG']);
});
