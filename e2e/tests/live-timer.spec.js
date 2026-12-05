import { createTheme, expect, startLiveTimer, test } from '../fixtures.js';

async function dismissSeedPrompt(page) {
  const startWithoutData = page.getByRole('button', { name: 'Empezar sin datos' });
  // El aviso depende de la carga de sesiones: se espera un momento a que
  // aparezca antes de decidir que no hay nada que descartar.
  await startWithoutData.waitFor({ state: 'visible', timeout: 2000 }).catch(() => {});
  if (await startWithoutData.isVisible()) {
    await startWithoutData.click();
    await expect(page.getByRole('dialog', { name: 'Datos de ejemplo' })).toBeHidden();
  }
}

async function openApp(page) {
  await page.clock.install({ time: new Date('2026-12-03T10:00:00') });
  await page.goto('/');
  await page.getByRole('button', { name: 'Registrar clase en vivo' }).waitFor();
  await dismissSeedPrompt(page);
}

test('inicia, pausa, continúa, recarga, cruza el umbral y finaliza la clase', async ({ page }) => {
  await openApp(page);
  await createTheme(page, 'Matemáticas');
  await startLiveTimer(page, { themeName: 'Matemáticas', notes: 'Clase en vivo' });

  const card = page.getByRole('region', { name: 'Cronómetro de clase en vivo' });
  await expect(card.getByRole('timer')).toHaveText('00:00:00');
  await expect(card.getByText('En marcha', { exact: true })).toBeVisible();
  await expect(card.getByText('Menos de 15 min')).toBeVisible();

  await page.clock.fastForward(60_000);
  await expect(card.getByRole('timer')).toHaveText('00:01:00');

  await card.getByRole('button', { name: 'Expandir controles del cronómetro' }).click();
  await card.getByRole('button', { name: 'Pausar' }).click();
  await expect(card.getByText('En pausa', { exact: true })).toBeVisible();

  await page.clock.fastForward(60_000);
  await expect(card.getByRole('timer')).toHaveText('00:01:00');

  await card.getByRole('button', { name: 'Continuar' }).click();
  await expect(card.getByText('En marcha', { exact: true })).toBeVisible();

  // De 1:00 a 14:29; luego un segundo más para cruzar el mínimo.
  await page.clock.fastForward(809_000);
  await expect(card.getByRole('timer')).toHaveText('00:14:29');
  await expect(card.getByText('Menos de 15 min')).toBeVisible();

  await page.clock.fastForward(1_000);
  await expect(card.getByRole('timer')).toHaveText('00:14:30');
  await expect(card).toHaveClass(/live-timer--ready/);
  await expect(card.getByText('Menos de 15 min')).toHaveCount(0);
  await expect(card.getByText('Duración válida')).toHaveCount(0);

  await page.reload();
  await dismissSeedPrompt(page);

  const restored = page.getByRole('region', { name: 'Cronómetro de clase en vivo' });
  await expect(page.getByText(/El cronómetro se ha restaurado en pausa/)).toBeVisible();
  await expect(restored.getByRole('timer')).toHaveText('00:14:30');
  await expect(restored.getByText('En pausa', { exact: true })).toBeVisible();

  await restored.getByRole('button', { name: 'Finalizar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Finalizar clase' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('15m')).toBeVisible();
  await expect(dialog.getByLabel('Temática', { exact: true })).toHaveValue(/.+/);
  await dialog.getByLabel(/Observaciones/).fill('Nota final');
  await dialog.getByRole('button', { name: 'Guardar' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Registrar clase en vivo' })).toBeVisible();

  await page.getByRole('tab', { name: 'Historial' }).click();
  const row = page.getByRole('listitem').filter({ hasText: 'Matemáticas' });
  await expect(row).toBeVisible();
  await expect(row.getByText('15m')).toBeVisible();
});

async function measureLayout(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const box = document.querySelector(selector).getBoundingClientRect();
      // Coordenadas del documento: el scroll no debe confundirse con un
      // desplazamiento de layout.
      return {
        x: box.x + window.scrollX,
        y: box.y + window.scrollY,
        width: box.width,
        height: box.height,
      };
    };

    return {
      header: rect('.app__header'),
      tabs: rect('.tabs'),
      content: rect('.app__content'),
    };
  });
}

function expectSameLayout(actual, expected) {
  for (const key of ['header', 'tabs', 'content']) {
    expect(Math.abs(actual[key].x - expected[key].x)).toBeLessThanOrEqual(1);
    expect(Math.abs(actual[key].y - expected[key].y)).toBeLessThanOrEqual(1);
    expect(Math.abs(actual[key].width - expected[key].width)).toBeLessThanOrEqual(1);
    expect(Math.abs(actual[key].height - expected[key].height)).toBeLessThanOrEqual(1);
  }
}

test('mantiene el layout estable y la tarjeta compacta a 900 px y 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await openApp(page);
  await createTheme(page, 'Historia');

  const before = await measureLayout(page);
  await startLiveTimer(page, { themeName: 'Historia' });

  const card = page.getByRole('region', { name: 'Cronómetro de clase en vivo' });
  const afterStart = await measureLayout(page);
  expectSameLayout(afterStart, before);

  const collapsed = await card.boundingBox();
  expect(collapsed.width).toBeGreaterThan(330);
  expect(collapsed.width).toBeLessThan(390);
  expect(collapsed.height).toBeLessThanOrEqual(96);
  expect(collapsed.width).toBeGreaterThan(collapsed.height);

  await card.getByRole('button', { name: 'Expandir controles del cronómetro' }).click();
  await expect(card.getByRole('button', { name: 'Pausar' })).toBeVisible();

  const expanded = await card.boundingBox();
  expect(expanded.height).toBeLessThanOrEqual(140);
  expect(expanded.height).toBeGreaterThan(collapsed.height);
  expect(expanded.width).toBeGreaterThan(expanded.height);
  expectSameLayout(await measureLayout(page), afterStart);

  // Al mover el foco fuera, la tarjeta se contrae sin mover el resto.
  await page.getByRole('tab', { name: 'Historial' }).focus();
  await expect(
    card.getByRole('button', { name: 'Expandir controles del cronómetro' }),
  ).toBeVisible();
  expectSameLayout(await measureLayout(page), afterStart);

  await page.setViewportSize({ width: 375, height: 800 });
  const mobile = await card.boundingBox();
  const tabs = await page.getByRole('tablist').boundingBox();

  expect(mobile.width).toBeGreaterThan(340);
  expect(mobile.width).toBeLessThan(360);
  expect(mobile.y).toBeGreaterThan(tabs.y + tabs.height);
  expect(mobile.y + mobile.height).toBeGreaterThan(780);
  expect(mobile.y + mobile.height).toBeLessThanOrEqual(790);

  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(1);
});

test('descarta con confirmación y restaura el estado si se cancela', async ({ page }) => {
  await openApp(page);
  await createTheme(page, 'Física');
  await startLiveTimer(page, { themeName: 'Física' });

  const card = page.getByRole('region', { name: 'Cronómetro de clase en vivo' });
  await page.clock.fastForward(60_000);
  await expect(card.getByRole('timer')).toHaveText('00:01:00');

  await card.getByRole('button', { name: 'Expandir controles del cronómetro' }).click();
  await card.getByRole('button', { name: 'Descartar' }).click();

  const dialog = page.getByRole('dialog', { name: 'Descartar la clase en vivo' });
  await expect(dialog).toBeVisible();
  await expect(card.getByText('En pausa', { exact: true })).toBeVisible();

  await dialog.getByRole('button', { name: 'Seguir con la clase' }).click();
  await expect(dialog).toBeHidden();
  await expect(card.getByText('En marcha', { exact: true })).toBeVisible();

  await page.clock.fastForward(1_000);
  await expect(card.getByRole('timer')).toHaveText('00:01:01');

  await card.getByRole('button', { name: 'Descartar' }).click();
  const confirm = page.getByRole('dialog', { name: 'Descartar la clase en vivo' });
  await confirm.getByRole('button', { name: 'Descartar' }).click();

  await expect(card).toBeHidden();
  await expect(page.getByRole('button', { name: 'Registrar clase en vivo' })).toBeVisible();

  await page.getByRole('tab', { name: 'Historial' }).click();
  await expect(page.getByText(/No hay clases registradas/)).toBeVisible();
});
