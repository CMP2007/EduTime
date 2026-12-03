import { test, expect } from '../fixtures.js';

test('RF-17: se puede empezar sin datos y continuar con el alta', async ({ page }) => {
  await page.goto('/');

  const prompt = page.getByRole('dialog', { name: 'Datos de ejemplo' });
  await expect(prompt).toBeVisible();
  await prompt.getByRole('button', { name: 'Empezar sin datos' }).click();
  await expect(prompt).toBeHidden();

  await page.getByRole('button', { name: '+ Nueva clase' }).click();
  await expect(page.getByRole('dialog', { name: 'Nueva clase' })).toBeVisible();
});
