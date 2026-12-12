import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';

import { assertSettings } from 'domain-contracts';
import { sessionsRepository } from '../../src/sessions/sessions.repository.js';
import { settingsRepository } from '../../src/settings/settings.repository.js';
import { settingsService } from '../../src/settings/settings.service.js';
import { themesRepository } from '../../src/themes/themes.repository.js';
import { todayString } from '../../src/utils/date.js';

function buildVersion(effectiveDate, overrides = {}) {
  return {
    effectiveDate,
    goalMinutes: 180,
    quota: 0,
    fixedDays: [],
    ...overrides,
  };
}

// Blindaje del disco: los repositorios reales se espían con una implementación
// vacía antes de cada test. Así una escritura cruzada (o una mutación que
// acople el guardado con sesiones/temáticas) se detecta sin tocar backend/data.
let sessionWrites;
let themeWrites;

beforeEach(() => {
  sessionWrites = [
    mock.method(sessionsRepository, 'insert', async () => {}),
    mock.method(sessionsRepository, 'insertMany', async () => {}),
    mock.method(sessionsRepository, 'update', async () => {}),
    mock.method(sessionsRepository, 'remove', async () => {}),
    mock.method(sessionsRepository, 'reassignTheme', async () => {}),
    mock.method(sessionsRepository, 'removeByThemeId', async () => {}),
  ];
  themeWrites = [
    mock.method(themesRepository, 'insert', async () => {}),
    mock.method(themesRepository, 'insertMany', async () => {}),
    mock.method(themesRepository, 'update', async () => {}),
    mock.method(themesRepository, 'remove', async () => {}),
  ];
});

afterEach(() => {
  mock.restoreAll();
});

describe('settingsService · lectura', () => {
  it('sin versiones devuelve la configuración por defecto', async () => {
    mock.method(settingsRepository, 'findAll', async () => []);

    const settings = await settingsService.getCurrent();

    assert.deepEqual(settings, { goalMinutes: 180, quota: 0, fixedDays: [] });
    assert.doesNotThrow(() => assertSettings(settings));
  });

  it('devuelve la configuración vigente hoy', async () => {
    mock.method(settingsRepository, 'findAll', async () => [
      buildVersion('2026-01-01', { goalMinutes: 120 }),
      buildVersion('2026-06-01', { goalMinutes: 240, quota: 2, fixedDays: [6, 5] }),
    ]);

    assert.deepEqual(await settingsService.getCurrent(), {
      goalMinutes: 240,
      quota: 2,
      fixedDays: [5, 6],
    });
  });

  it('falla con 422 y un mensaje explícito si una versión incumple rangos', async () => {
    mock.method(settingsRepository, 'findAll', async () => [
      buildVersion('2026-01-01', { goalMinutes: 0 }),
    ]);

    await assert.rejects(() => settingsService.getCurrent(), (error) => {
      assert.equal(error.name, 'AppError');
      assert.equal(error.status, 422);
      assert.match(error.message, /2026-01-01/);
      assert.match(error.message, /meta/i);
      assert.match(error.message, /Inicio/);
      return true;
    });
  });

  it('falla con 422 si la estructura de una versión está corrupta', async () => {
    mock.method(settingsRepository, 'findAll', async () => [{ effectiveDate: '2026-01-01' }]);

    await assert.rejects(() => settingsService.getCurrent(), { status: 422 });
  });
});

describe('settingsService · guardado', () => {
  it('rechaza entradas inválidas sin tocar el repositorio', async () => {
    const findAll = mock.method(settingsRepository, 'findAll', async () => []);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    await assert.rejects(
      () => settingsService.save({ goalMinutes: 10, quota: 0, fixedDays: [] }),
      { name: 'ValidationError' },
    );

    assert.equal(findAll.mock.callCount(), 0);
    assert.equal(upsert.mock.callCount(), 0);
  });

  it('guarda una versión con vigencia de hoy y la normaliza', async () => {
    mock.method(settingsRepository, 'findAll', async () => []);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    const saved = await settingsService.save({
      goalMinutes: 240,
      quota: 2,
      fixedDays: [6, 5],
      extra: 'ignorado',
    });

    assert.equal(upsert.mock.callCount(), 1);
    assert.deepEqual(upsert.mock.calls[0].arguments[0], {
      effectiveDate: todayString(),
      goalMinutes: 240,
      quota: 2,
      fixedDays: [5, 6],
    });
    assert.deepEqual(saved, { goalMinutes: 240, quota: 2, fixedDays: [5, 6] });
    assert.doesNotThrow(() => assertSettings(saved));
  });

  it('conserva las versiones válidas y descarta solo las inválidas al recuperar', async () => {
    const valid = buildVersion('2026-01-01', { goalMinutes: 120, quota: 1, fixedDays: [5] });
    const invalid = buildVersion('2026-06-01', { goalMinutes: 5000 });
    mock.method(settingsRepository, 'findAll', async () => [valid, invalid]);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);
    const replaceAll = mock.method(settingsRepository, 'replaceAll', async (versions) => versions);

    await settingsService.save({ goalMinutes: 240, quota: 1, fixedDays: [5] });

    assert.equal(upsert.mock.callCount(), 0);
    assert.equal(replaceAll.mock.callCount(), 1);

    const written = replaceAll.mock.calls[0].arguments[0];
    assert.equal(written.length, 2);
    assert.deepEqual(written[0], valid);
    assert.deepEqual(written[1], {
      effectiveDate: todayString(),
      goalMinutes: 240,
      quota: 1,
      fixedDays: [5],
    });
  });

  it('no reescribe el pasado: la versión nueva se añade a las anteriores', async () => {
    const previous = buildVersion('2026-01-01', { goalMinutes: 120 });
    mock.method(settingsRepository, 'findAll', async () => [previous]);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    await settingsService.save({ goalMinutes: 240, quota: 0, fixedDays: [] });

    assert.equal(upsert.mock.callCount(), 1);
    assert.deepEqual(previous, buildVersion('2026-01-01', { goalMinutes: 120 }));
  });

  it('no modifica sesiones ni temáticas al guardar (RF-17)', async () => {
    mock.method(settingsRepository, 'findAll', async () => []);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    await settingsService.save({ goalMinutes: 240, quota: 0, fixedDays: [] });

    assert.equal(upsert.mock.callCount(), 1);
    for (const spy of [...sessionWrites, ...themeWrites]) {
      assert.equal(spy.mock.callCount(), 0);
    }
  });
});
