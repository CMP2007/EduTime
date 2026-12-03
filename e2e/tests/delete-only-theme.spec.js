import {
  createSession,
  createTheme,
  expect,
  gotoTab,
  test,
} from '../fixtures.js';

async function openThemes(page) {
  await page.getByRole('button', { name: 'Temáticas' }).click();
  const dialog = page.getByRole('dialog', { name: 'Temáticas' });
  await expect(dialog).toBeVisible();
  return dialog;
}

function themeRow(dialog, name) {
  return dialog.getByRole('listitem').filter({ hasText: name });
}

test('RF-20: la única temática con clases solo permite eliminarlas con ella', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  const dialog = await openThemes(page);
  await themeRow(dialog, 'Matemáticas').getByRole('button', { name: 'Eliminar' }).click();

  const confirm = page.getByRole('dialog', { name: 'Eliminar temática' });
  await expect(confirm).toBeVisible();
  await expect(
    confirm.getByRole('radio', { name: 'Reasignar las clases a otra temática' }),
  ).toBeDisabled();
  await expect(
    confirm.getByText(
      'No hay otra temática a la que reasignar las clases. Solo puedes eliminarlas junto con la temática.',
    ),
  ).toBeVisible();

  await confirm.getByRole('radio', { name: 'Eliminar la temática y sus clases' }).check();
  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(confirm).toBeHidden();

  await expect(themeRow(dialog, 'Matemáticas')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  await gotoTab(page, 'Historial');
  await expect(page.getByText('No hay clases registradas con estos filtros.')).toBeVisible();
});

test('RF-20: cancelar el borrado de la única temática no modifica nada', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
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
