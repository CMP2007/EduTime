import {
  cardWithTitle,
  createSession,
  createTheme,
  expect,
  gotoTab,
  test,
  todayIso,
} from '../fixtures.js';

/** Comprueba que la página completa no tiene scroll horizontal. */
async function expectNoPageHorizontalScroll(page) {
  const fits = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(fits).toBe(true);
}

/** Comprueba que un elemento (por ejemplo, un diálogo) no desborda a lo ancho. */
async function expectNoHorizontalScroll(locator) {
  const fits = await locator.evaluate((element) => element.scrollWidth <= element.clientWidth);
  expect(fits).toBe(true);
}

test('RF-8: cambiar de pestaña actualiza la dirección y se conserva al recargar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  await expect(page).toHaveURL(/#\/historial$/);
  await expect(page.getByRole('tab', { name: 'Historial' })).toHaveAttribute('aria-selected', 'true');

  await page.reload();
  await expect(page).toHaveURL(/#\/historial$/);
  await expect(page.getByRole('tab', { name: 'Historial' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toHaveCount(1);

  await gotoTab(page, 'Estadísticas');
  await expect(page).toHaveURL(/#\/estadisticas$/);

  await page.reload();
  await expect(page).toHaveURL(/#\/estadisticas$/);
  await expect(page.getByRole('tab', { name: 'Estadísticas' })).toHaveAttribute('aria-selected', 'true');
});

test('RF-9: Atrás cierra el formulario de clase y Adelante recupera la pestaña', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();

  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/inicio$/);
  await expect(page.getByRole('tab', { name: 'Inicio' })).toHaveAttribute('aria-selected', 'true');

  await page.goForward();
  await expect(page).toHaveURL(/#\/historial$/);
  await expect(page.getByRole('tab', { name: 'Historial' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog).toBeHidden();
});

test('RF-9: Atrás cierra la confirmación de borrado', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  await page.getByRole('listitem').filter({ hasText: 'Matemáticas' })
    .getByRole('button', { name: 'Eliminar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Eliminar clase' });
  await expect(dialog).toBeVisible();

  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/inicio$/);
  await expect(page.getByRole('tab', { name: 'Inicio' })).toHaveAttribute('aria-selected', 'true');

  // La clase sigue existiendo: la navegación solo cerró la confirmación.
  await gotoTab(page, 'Historial');
  await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toHaveCount(1);
});

test('RF-9: Atrás cierra el gestor de temáticas', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  await page.getByRole('button', { name: 'Temáticas' }).click();

  const dialog = page.getByRole('dialog', { name: 'Temáticas' });
  await expect(dialog).toBeVisible();

  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/inicio$/);
  await expect(page.getByRole('tab', { name: 'Inicio' })).toHaveAttribute('aria-selected', 'true');
});

test.describe('RF-8/RF-9 a 375 px', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('navegación, diálogos y alta caben sin scroll horizontal', async ({ appPage: page }) => {
    await createTheme(page, 'Matemáticas');

    await expectNoPageHorizontalScroll(page);
    await expect(cardWithTitle(page, 'Meta de hoy')).toBeVisible();

    await gotoTab(page, 'Historial');
    await expectNoPageHorizontalScroll(page);

    await gotoTab(page, 'Estadísticas');
    await expectNoPageHorizontalScroll(page);

    await gotoTab(page, 'Inicio');
    await page.getByRole('button', { name: 'Temáticas' }).click();
    const themesDialog = page.getByRole('dialog', { name: 'Temáticas' });
    await expect(themesDialog).toBeVisible();
    await expectNoHorizontalScroll(themesDialog);
    await themesDialog.getByRole('button', { name: 'Cerrar' }).click();
    await expect(themesDialog).toBeHidden();

    await page.getByRole('button', { name: '+ Nueva clase' }).click();
    const formDialog = page.getByRole('dialog', { name: 'Nueva clase' });
    await expect(formDialog).toBeVisible();
    await expectNoHorizontalScroll(formDialog);

    await formDialog.getByLabel('Temática', { exact: true }).selectOption({ label: 'Matemáticas' });
    await formDialog.getByLabel('Fecha').fill(todayIso());
    await formDialog.getByLabel('horas', { exact: true }).fill('1');
    await formDialog.getByLabel('minutos', { exact: true }).fill('0');
    await formDialog.getByRole('button', { name: 'Guardar' }).click();
    await expect(formDialog).toBeHidden();

    await gotoTab(page, 'Historial');
    await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toHaveCount(1);
    await expectNoPageHorizontalScroll(page);
  });
});
