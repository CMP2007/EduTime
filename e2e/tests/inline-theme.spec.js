import { expect, gotoTab, test } from '../fixtures.js';

test('RF-19: crear una temática desde el formulario la deja seleccionada y permite guardar', async ({ appPage: page }) => {
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('No hay temáticas. Crea una con el botón «+».')).toBeVisible();

  await dialog.getByRole('button', { name: 'Crear temática' }).click();
  await dialog.getByLabel('Nombre de la nueva temática').fill('Historia');
  await dialog.getByRole('button', { name: 'Crear' }).click();

  await expect(dialog).toBeVisible();
  const select = dialog.getByLabel('Temática', { exact: true });
  await expect(select.locator('option:checked')).toHaveText('Historia');

  await dialog.getByLabel('horas', { exact: true }).fill('1');
  await dialog.getByLabel('minutos', { exact: true }).fill('0');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Historia' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h');
});

test('RF-19: Escape cierra solo el alta inline y mantiene el formulario abierto', async ({ appPage: page }) => {
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Crear temática' }).click();

  const input = dialog.getByLabel('Nombre de la nueva temática');
  await expect(input).toBeVisible();
  await input.press('Escape');

  await expect(input).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Crear temática' })).toBeVisible();
});
