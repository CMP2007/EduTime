import {
  cardWithTitle,
  createSession,
  createTheme,
  expect,
  gotoTab,
  test,
} from '../fixtures.js';

const NETWORK_ERROR =
  'No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.';

async function openThemes(page) {
  await page.getByRole('button', { name: 'Temáticas' }).click();
  const dialog = page.getByRole('dialog', { name: 'Temáticas' });
  await expect(dialog).toBeVisible();
  return dialog;
}

function themeRow(dialog, name) {
  return dialog.getByRole('listitem').filter({ hasText: name });
}

test('RF-10: crear una temática desde la gestión la deja disponible en el alta', async ({ appPage: page }) => {
  const dialog = await openThemes(page);
  await dialog.getByLabel('Nombre de la nueva temática').fill('Matemáticas');
  await dialog.getByRole('button', { name: 'Crear' }).click();
  await expect(themeRow(dialog, 'Matemáticas')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: '+ Nueva clase' }).click();
  const form = page.getByRole('dialog', { name: 'Nueva clase' });
  const select = form.getByLabel('Temática', { exact: true });
  await select.selectOption({ label: 'Matemáticas' });
  await expect(select.locator('option:checked')).toHaveText('Matemáticas');
});

test('RF-11: nombre vacío, demasiado largo o duplicado no crea la temática', async ({ appPage: page }) => {
  const dialog = await openThemes(page);
  const input = dialog.getByLabel('Nombre de la nueva temática');
  const create = dialog.getByRole('button', { name: 'Crear' });

  await input.fill('   ');
  await create.click();
  await expect(dialog.getByRole('alert')).toHaveText('El nombre de la temática es obligatorio.');

  await input.fill('a'.repeat(81));
  await create.click();
  await expect(dialog.getByRole('alert')).toHaveText(
    'El nombre de la temática no puede superar 80 caracteres.',
  );

  await input.fill('Matemáticas');
  await create.click();
  await expect(themeRow(dialog, 'Matemáticas')).toBeVisible();

  await input.fill('matematicas');
  await create.click();
  await expect(dialog.getByRole('alert')).toHaveText('Ya existe una temática con ese nombre.');
  await expect(themeRow(dialog, 'Matemáticas')).toHaveCount(1);
});

test('RF-12: renombrar una temática con clases actualiza historial y estadísticas', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Renombrar' }).click();
  await dialog.getByLabel('Nuevo nombre').fill('Física');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(themeRow(dialog, 'Física')).toBeVisible();
  await expect(dialog.getByText('Matemáticas')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Física' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h');
  await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toHaveCount(0);

  await gotoTab(page, 'Estadísticas');
  const subjects = cardWithTitle(page, 'Horas por temática');
  await expect(subjects).toContainText('Física');
  await expect(subjects).toContainText('1h');
});

test('RF-13: eliminar una temática y reasignar sus clases a otra', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createTheme(page, 'Física');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Eliminar' }).click();

  const confirm = page.getByRole('dialog', { name: 'Eliminar temática' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('radio', { name: 'Reasignar las clases a otra temática' }).check();
  await confirm.getByLabel('Temática de destino').selectOption({ label: 'Física' });
  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(confirm).toBeHidden();

  await expect(themeRow(dialog, 'Matemáticas')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Física' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h');
});

test('RF-13: eliminar una temática junto con sus clases', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createTheme(page, 'Física');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Eliminar' }).click();

  const confirm = page.getByRole('dialog', { name: 'Eliminar temática' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('radio', { name: 'Eliminar la temática y sus clases' }).check();
  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(confirm).toBeHidden();

  await expect(themeRow(dialog, 'Matemáticas')).toHaveCount(0);
  await expect(themeRow(dialog, 'Física')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  await gotoTab(page, 'Historial');
  await expect(page.getByText('No hay clases registradas con estos filtros.')).toBeVisible();
});

test('RF-13: cancelar el borrado de una temática no modifica nada', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createTheme(page, 'Física');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Eliminar' }).click();

  const confirm = page.getByRole('dialog', { name: 'Eliminar temática' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirm).toBeHidden();

  await expect(themeRow(dialog, 'Matemáticas')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h');
});

test('RF-18: fallo de red al crear una temática se puede reintentar', async ({ appPage: page }) => {
  const dialog = await openThemes(page);
  const input = dialog.getByLabel('Nombre de la nueva temática');
  const create = dialog.getByRole('button', { name: 'Crear' });

  await page.route('**/api/themes*', async (route) => {
    if (route.request().method() === 'POST') return route.abort('internetdisconnected');
    return route.continue();
  });

  await input.fill('Historia');
  await create.click();
  await expect(dialog.getByRole('alert')).toHaveText(NETWORK_ERROR);
  await expect(input).toHaveValue('Historia');

  await page.unroute('**/api/themes*');
  await create.click();
  await expect(themeRow(dialog, 'Historia')).toBeVisible();
  await expect(dialog.getByRole('alert')).toBeHidden();
});

test('RF-18: fallo de red al renombrar una temática se puede reintentar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Renombrar' }).click();
  const edit = dialog.getByLabel('Nuevo nombre');
  await edit.fill('Física');

  await page.route('**/api/themes/*', async (route) => {
    if (route.request().method() === 'PUT') return route.abort('internetdisconnected');
    return route.continue();
  });

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog.getByRole('alert')).toHaveText(NETWORK_ERROR);
  await expect(edit).toHaveValue('Física');

  await page.unroute('**/api/themes/*');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(themeRow(dialog, 'Física')).toBeVisible();
  await expect(dialog.getByRole('alert')).toBeHidden();
});

test('RF-18: fallo de red al eliminar una temática se puede reintentar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Eliminar' }).click();

  const confirm = page.getByRole('dialog', { name: 'Eliminar temática' });
  await expect(confirm).toBeVisible();

  await page.route('**/api/themes/*', async (route) => {
    if (route.request().method() === 'DELETE') return route.abort('internetdisconnected');
    return route.continue();
  });

  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(confirm.getByRole('alert')).toHaveText(NETWORK_ERROR);
  await expect(confirm).toBeVisible();
  await expect(confirm.getByText('¿Eliminar la temática «Matemáticas»? No tiene clases asociadas.')).toBeVisible();

  await page.unroute('**/api/themes/*');
  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(confirm).toBeHidden();
  await expect(themeRow(dialog, 'Matemáticas')).toHaveCount(0);
});
