import { test as base, expect } from '@playwright/test';

const API_URL = 'http://127.0.0.1:3101/api';

export function todayIso() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Localiza una tarjeta por el título visible de su cabecera. */
export function cardWithTitle(page, title) {
  return page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

/** Cambia de pestaña y espera a que quede seleccionada. */
export async function gotoTab(page, name) {
  const tab = page.getByRole('tab', { name });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

export async function createTheme(page, name) {
  await page.getByRole('button', { name: 'Temáticas' }).click();
  const dialog = page.getByRole('dialog', { name: 'Temáticas' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Nombre de la nueva temática').fill(name);
  await dialog.getByRole('button', { name: 'Crear' }).click();
  await expect(dialog.getByText(name, { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialog).toBeHidden();
}

export async function createSession(
  page,
  { themeName, date = todayIso(), hours = 1, minutes = 30, notes = '' },
) {
  await page.getByRole('button', { name: '+ Nueva clase' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Temática', { exact: true }).selectOption({ label: themeName });
  await dialog.getByLabel('Fecha').fill(date);
  await dialog.getByLabel('horas', { exact: true }).fill(String(hours));
  await dialog.getByLabel('minutos', { exact: true }).fill(String(minutes));
  if (notes) await dialog.getByLabel(/Observaciones/).fill(notes);
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();
}

/**
 * Vacía el almacén a través de la API. No borres `e2e/.data` entre tests: el
 * backend mantiene una caché en memoria y seguiría sirviendo datos viejos.
 */
/** Inicia el cronómetro de clase en vivo desde la cabecera. */
export async function startLiveTimer(page, { themeName, notes = '' }) {
  await page.getByRole('button', { name: 'Registrar clase en vivo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Registrar clase en vivo' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Temática', { exact: true }).selectOption({ label: themeName });
  if (notes) await dialog.getByLabel(/Observaciones/).fill(notes);
  await dialog.getByRole('button', { name: 'Empezar' }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole('region', { name: 'Cronómetro de clase en vivo' }),
  ).toBeVisible();
}

export async function resetStore(request) {
  const sessionsResponse = await request.get(`${API_URL}/sessions`);
  expect(sessionsResponse.ok()).toBe(true);
  const sessions = await sessionsResponse.json();
  for (const session of sessions) {
    const response = await request.delete(`${API_URL}/sessions/${session.id}`);
    expect(response.ok()).toBe(true);
  }

  const themesResponse = await request.get(`${API_URL}/themes`);
  expect(themesResponse.ok()).toBe(true);
  const themes = await themesResponse.json();
  for (const theme of themes) {
    const response = await request.delete(`${API_URL}/themes/${theme.id}`);
    expect(response.ok()).toBe(true);
  }

  // La configuración no tiene borrado: guardar la predeterminada hoy sustituye
  // la versión del día (y recupera el archivo si una prueba lo dejó inválido).
  const settingsResponse = await request.put(`${API_URL}/settings`, {
    data: { goalMinutes: 180, quota: 0, fixedDays: [] },
  });
  expect(settingsResponse.ok()).toBe(true);
}

export const test = base.extend({
  // Auto: vacía el almacén antes de cada test. No lo quites.
  cleanStore: [
    async ({ request }, use) => {
      await resetStore(request);
      await use();
    },
    { auto: true },
  ],

  // Página ya abierta y con el aviso inicial descartado.
  appPage: async ({ page, cleanStore: _cleanStore }, use) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Empezar sin datos' }).click();
    await expect(page.getByRole('dialog', { name: 'Datos de ejemplo' })).toBeHidden();
    await use(page);
  },
});

export { expect };
