import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';

import { createSettingsRepository } from '../../src/settings/settings.repository.js';

const wait = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms));

function buildVersion(effectiveDate, overrides = {}) {
  return {
    effectiveDate,
    goalMinutes: 180,
    quota: 0,
    fixedDays: [],
    ...overrides,
  };
}

function createStore(initial) {
  return {
    readData: async () => {
      await wait();
      if (initial === null) return null;
      return initial.map((version) => ({ ...version }));
    },
    writeData: async () => {
      await wait();
    },
  };
}

afterEach(() => {
  mock.restoreAll();
});

describe('settingsRepository · lectura', () => {
  it('comparte una única lectura entre llamadas concurrentes', async () => {
    const store = createStore([]);
    const readData = mock.method(store, 'readData', async () => {
      await wait(20);
      return [];
    });
    const repository = createSettingsRepository(store);

    const [first, second] = await Promise.all([repository.findAll(), repository.findAll()]);

    assert.deepEqual(first, []);
    assert.deepEqual(second, []);
    assert.equal(readData.mock.callCount(), 1);
  });

  it('un archivo inexistente se lee como vacío y no escribe', async () => {
    const store = createStore(null);
    const writeData = mock.method(store, 'writeData', async () => {});
    const repository = createSettingsRepository(store);

    assert.deepEqual(await repository.findAll(), []);
    assert.equal(writeData.mock.callCount(), 0);
  });

  it('un fallo de lectura no envenena el repositorio', async () => {
    const store = createStore([]);
    let failing = true;
    mock.method(store, 'readData', async () => {
      await wait();
      if (failing) throw new Error('fichero corrupto');
      return [];
    });
    const repository = createSettingsRepository(store);

    await assert.rejects(() => repository.findAll(), /corrupto/);
    failing = false;

    assert.deepEqual(await repository.findAll(), []);
  });
});

describe('settingsRepository · escritura', () => {
  it('añade la versión ordenada por fecha', async () => {
    const store = createStore([buildVersion('2026-01-01')]);
    const repository = createSettingsRepository(store);

    await repository.upsert(buildVersion('2026-12-10'));

    assert.deepEqual(
      (await repository.findAll()).map((version) => version.effectiveDate),
      ['2026-01-01', '2026-12-10'],
    );
  });

  it('sustituye la versión de la misma fecha', async () => {
    const store = createStore([buildVersion('2026-01-01'), buildVersion('2026-12-10')]);
    const repository = createSettingsRepository(store);

    await repository.upsert(buildVersion('2026-12-10', { goalMinutes: 300 }));

    const stored = await repository.findAll();
    assert.equal(stored.length, 2);
    assert.equal(stored[1].goalMinutes, 300);
  });

  it('replaceAll sustituye todo el archivo', async () => {
    const store = createStore([buildVersion('2026-01-01'), buildVersion('2026-02-01')]);
    const repository = createSettingsRepository(store);

    await repository.replaceAll([buildVersion('2026-12-10', { goalMinutes: 240 })]);

    assert.deepEqual(await repository.findAll(), [
      buildVersion('2026-12-10', { goalMinutes: 240 }),
    ]);
  });

  it('devuelve copias y no comparte estructuras con la caché', async () => {
    const store = createStore([buildVersion('2026-01-01', { fixedDays: [5] })]);
    const repository = createSettingsRepository(store);

    const [version] = await repository.findAll();
    version.fixedDays.push(0);

    const [again] = await repository.findAll();
    assert.deepEqual(again.fixedDays, [5]);
  });
});
