import { createTheme, expect, test } from '../fixtures.js';

test('RF-16/RF-3: los errores se exponen en el árbol de accesibilidad y se retiran al corregir', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();

  const theme = dialog.getByRole('combobox', { name: 'Temática' });
  const hours = dialog.getByLabel('horas', { exact: true });
  const minutes = dialog.getByLabel('minutos', { exact: true });
  const duration = dialog.getByRole('group', { name: 'Duración' });

  // 1. Error de temática: alerta, selector inválido y descripción asociada.
  await hours.fill('1');
  await minutes.fill('30');
  await dialog.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialog.getByRole('alert')).toHaveText('La temática es obligatoria.');
  // 1.58.2 no admite `[invalid]` en el snapshot ARIA: el estado inválido se
  // comprueba por el atributo que lo expone al árbol de accesibilidad.
  await expect(theme).toMatchAriaSnapshot('- combobox "Temática"');
  await expect(theme).toHaveAttribute('aria-invalid', 'true');
  await expect(theme).toHaveAccessibleDescription('La temática es obligatoria.');

  // RF-3: corregir la temática retira alerta, estado inválido y descripción.
  await theme.selectOption({ label: 'Matemáticas' });
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(theme).not.toHaveAttribute('aria-invalid', 'true');
  await expect(theme).not.toHaveAccessibleDescription('La temática es obligatoria.');

  // 2. Error de duración: grupo con nombre y descripción; campos inválidos.
  await hours.fill('0');
  await minutes.fill('5');
  await dialog.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialog.getByRole('alert')).toHaveText('La clase debe durar al menos 15 minutos.');
  await expect(duration).toMatchAriaSnapshot('- group "Duración"');
  await expect(duration).toHaveAccessibleDescription('La clase debe durar al menos 15 minutos.');
  await expect(hours).toMatchAriaSnapshot('- spinbutton "horas"');
  await expect(minutes).toMatchAriaSnapshot('- spinbutton "minutos"');
  await expect(hours).toHaveAttribute('aria-invalid', 'true');
  await expect(minutes).toHaveAttribute('aria-invalid', 'true');

  // 3. RF-3: corregir los minutos retira la alerta y los estados inválidos.
  await minutes.fill('30');
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(hours).not.toHaveAttribute('aria-invalid', 'true');
  await expect(minutes).not.toHaveAttribute('aria-invalid', 'true');
  await expect(theme).toMatchAriaSnapshot('- combobox "Temática"');
  await expect(theme).not.toHaveAccessibleDescription('La temática es obligatoria.');

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();
});
