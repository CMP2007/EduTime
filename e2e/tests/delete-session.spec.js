import {
  cardWithTitle,
  createSession,
  createTheme,
  expect,
  gotoTab,
  test,
} from '../fixtures.js';

test('RF-5: confirmar el borrado elimina la clase y actualiza Inicio', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 30 });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);
  await row.getByRole('button', { name: 'Eliminar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Eliminar clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Eliminar' }).click();
  await expect(dialog).toBeHidden();

  await expect(row).toHaveCount(0);
  await expect(page.getByText('No hay clases registradas con estos filtros.')).toBeVisible();

  await gotoTab(page, 'Inicio');
  await expect(cardWithTitle(page, 'Meta de hoy')).toContainText('0m');
  await expect(cardWithTitle(page, 'Esta semana')).toContainText('0m');
});

test('RF-5: cancelar el borrado no modifica la clase ni las métricas', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 30 });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await row.getByRole('button', { name: 'Eliminar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Eliminar clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toBeHidden();

  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h 30m');

  await gotoTab(page, 'Inicio');
  await expect(cardWithTitle(page, 'Meta de hoy')).toContainText('1h 30m');
  await expect(cardWithTitle(page, 'Esta semana')).toContainText('1h 30m');
});

test('RF-15: fallo de red al borrar se puede reintentar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await row.getByRole('button', { name: 'Eliminar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Eliminar clase' });
  await expect(dialog).toBeVisible();

  await page.route('**/api/sessions/*', async (route) => {
    if (route.request().method() === 'DELETE') return route.abort('internetdisconnected');
    return route.continue();
  });

  await dialog.getByRole('button', { name: 'Eliminar' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toHaveText(
    'No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.',
  );
  await expect(row).toHaveCount(1);

  await page.unroute('**/api/sessions/*');
  await dialog.getByRole('button', { name: 'Eliminar' }).click();
  await expect(dialog).toBeHidden();
  await expect(row).toHaveCount(0);
});
