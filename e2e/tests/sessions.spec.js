import {
  cardWithTitle,
  createSession,
  createTheme,
  expect,
  gotoTab,
  test,
  todayIso,
} from '../fixtures.js';

// `appPage` abre la aplicación con el aviso de datos de ejemplo descartado.
test('RF-1: alta de una clase actualiza historial y métricas de Inicio', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, {
    themeName: 'Matemáticas',
    date: todayIso(),
    hours: 1,
    minutes: 30,
    notes: 'Repaso de integrales',
  });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h 30m');
  await expect(row).toContainText('Repaso de integrales');

  await gotoTab(page, 'Inicio');
  await expect(cardWithTitle(page, 'Meta de hoy')).toContainText('1h 30m');
  await expect(cardWithTitle(page, 'Esta semana')).toContainText('1h 30m');
});

test('RF-2: sin temática prevalece el error y no se guarda la clase', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('horas', { exact: true }).fill('0');
  await dialog.getByLabel('minutos', { exact: true }).fill('5');
  await dialog.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialog.getByRole('alert')).toHaveText('La temática es obligatoria.');
  await expect(dialog.getByLabel('horas', { exact: true })).toHaveValue('0');
  await expect(dialog.getByLabel('minutos', { exact: true })).toHaveValue('5');

  await dialog.getByLabel('Temática', { exact: true }).selectOption({ label: 'Matemáticas' });
  await dialog.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialog.getByRole('alert')).toHaveText('La clase debe durar al menos 15 minutos.');
  await expect(dialog.getByLabel('horas', { exact: true })).toHaveValue('0');
  await expect(dialog.getByLabel('minutos', { exact: true })).toHaveValue('5');

  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toBeHidden();

  await gotoTab(page, 'Historial');
  await expect(page.getByText('No hay clases registradas con estos filtros.')).toBeVisible();
});

test('RF-3: corregir el campo retira la alerta y el estado inválido', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  const themeSelect = dialog.getByLabel('Temática', { exact: true });
  const hours = dialog.getByLabel('horas', { exact: true });
  const minutes = dialog.getByLabel('minutos', { exact: true });

  await hours.fill('0');
  await minutes.fill('5');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('La temática es obligatoria.');
  await expect(themeSelect).toHaveAttribute('aria-invalid', 'true');

  await themeSelect.selectOption({ label: 'Matemáticas' });
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(themeSelect).not.toHaveAttribute('aria-invalid', 'true');

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('La clase debe durar al menos 15 minutos.');
  await expect(hours).toHaveAttribute('aria-invalid', 'true');
  await expect(minutes).toHaveAttribute('aria-invalid', 'true');

  await minutes.fill('30');
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(hours).not.toHaveAttribute('aria-invalid', 'true');
  await expect(minutes).not.toHaveAttribute('aria-invalid', 'true');

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  await gotoTab(page, 'Historial');
  await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toContainText('30m');
});

test('RF-4: editar una clase actualiza historial y métricas sin duplicar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);
  await row.getByRole('button', { name: 'Editar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar clase' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('horas', { exact: true }).fill('2');
  await dialog.getByLabel('minutos', { exact: true }).fill('0');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  await expect(row).toHaveCount(1);
  await expect(row).toContainText('2h');

  await gotoTab(page, 'Inicio');
  await expect(cardWithTitle(page, 'Meta de hoy')).toContainText('2h');
});

test('RF-14: fallo de red al crear se puede reintentar sin duplicar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await page.getByRole('button', { name: '+ Nueva clase' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva clase' });
  await dialog.getByLabel('Temática', { exact: true }).selectOption({ label: 'Matemáticas' });
  await dialog.getByLabel('Fecha').fill(todayIso());
  await dialog.getByLabel('horas', { exact: true }).fill('1');
  await dialog.getByLabel('minutos', { exact: true }).fill('0');

  await page.route('**/api/sessions', async (route) => {
    if (route.request().method() === 'POST') return route.abort('internetdisconnected');
    return route.continue();
  });

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toHaveText(
    'No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.',
  );
  await expect(dialog.getByLabel('horas', { exact: true })).toHaveValue('1');
  await expect(dialog.getByLabel('minutos', { exact: true })).toHaveValue('0');

  await page.unroute('**/api/sessions');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  await gotoTab(page, 'Historial');
  await expect(page.getByRole('listitem').filter({ hasText: 'Matemáticas' })).toHaveCount(1);
});

test('RF-14: fallo de red al editar se puede reintentar sin duplicar', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, { themeName: 'Matemáticas', hours: 1, minutes: 0 });

  await gotoTab(page, 'Historial');
  await page.getByRole('listitem').filter({ hasText: 'Matemáticas' })
    .getByRole('button', { name: 'Editar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Editar clase' });
  await dialog.getByLabel('horas', { exact: true }).fill('2');
  await dialog.getByLabel('minutos', { exact: true }).fill('0');

  await page.route('**/api/sessions/*', async (route) => {
    if (route.request().method() === 'PUT') return route.abort('internetdisconnected');
    return route.continue();
  });

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('alert')).toHaveText(
    'No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.',
  );

  await page.unroute('**/api/sessions/*');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('2h');
});

test('RF-6: filtros de fecha, temática y observaciones se combinan', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createTheme(page, 'Física');
  await createSession(page, {
    themeName: 'Matemáticas',
    date: '2024-01-10',
    hours: 1,
    minutes: 0,
    notes: 'repaso de integrales',
  });
  await createSession(page, {
    themeName: 'Física',
    date: '2024-01-20',
    hours: 0,
    minutes: 30,
    notes: 'lectura de termodinámica',
  });

  await gotoTab(page, 'Historial');
  const mathRow = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  const physicsRow = page.getByRole('listitem').filter({ hasText: 'Física' });
  await expect(mathRow).toHaveCount(1);
  await expect(physicsRow).toHaveCount(1);

  await page.getByLabel('Desde').fill('2024-01-15');
  await page.getByLabel('Hasta').fill('2024-01-25');
  await expect(mathRow).toHaveCount(0);
  await expect(physicsRow).toHaveCount(1);

  await page.getByRole('button', { name: 'Limpiar' }).click();
  await expect(mathRow).toHaveCount(1);

  await page.getByRole('combobox', { name: 'Temática' }).selectOption({ label: 'Matemáticas' });
  await expect(mathRow).toHaveCount(1);
  await expect(physicsRow).toHaveCount(0);

  await page.getByRole('button', { name: 'Limpiar' }).click();
  await page.getByLabel('Buscar en observaciones').fill('integrales');
  await expect(mathRow).toHaveCount(1);
  await expect(physicsRow).toHaveCount(0);

  await page.getByRole('button', { name: 'Limpiar' }).click();
  await page.getByLabel('Desde').fill('2024-01-01');
  await page.getByLabel('Hasta').fill('2024-01-31');
  await page.getByRole('combobox', { name: 'Temática' }).selectOption({ label: 'Matemáticas' });
  await page.getByLabel('Buscar en observaciones').fill('integrales');
  await expect(mathRow).toHaveCount(1);
  await expect(physicsRow).toHaveCount(0);

  await page.getByRole('button', { name: 'Limpiar' }).click();
  await expect(mathRow).toHaveCount(1);
  await expect(physicsRow).toHaveCount(1);
});

test('RF-7: el rango invertido avisa y conserva el listado anterior', async ({ appPage: page }) => {
  await createTheme(page, 'Matemáticas');
  await createSession(page, {
    themeName: 'Matemáticas',
    date: '2024-01-10',
    hours: 1,
    minutes: 0,
  });

  await gotoTab(page, 'Historial');
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toHaveCount(1);

  // El test unitario de `useSessions` comprueba que no se lanza la consulta;
  // aquí verificamos el efecto visible sin depender de una pausa fija.
  // El filtro intermedio debe seguir incluyendo la clase: solo así el listado
  // anterior (el último válido) no está vacío al invertir el rango.
  const filtered = page.waitForResponse(
    (response) => response.url().includes('/api/sessions?from=2024-01-01'),
  );
  await page.getByLabel('Desde').fill('2024-01-01');
  await filtered;
  await expect(row).toHaveCount(1);
  await page.getByLabel('Hasta').fill('2023-12-31');

  await expect(
    page.getByText('El rango de fechas está invertido: «desde» es posterior a «hasta».'),
  ).toBeVisible();
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('1h');
});
