import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

import { assertSettings } from 'domain-contracts';
import app from '../../src/app.js';
import { settingsRepository } from '../../src/settings/settings.repository.js';
import { todayString } from '../../src/utils/date.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
});

afterEach(() => {
  mock.restoreAll();
});

function buildVersion(effectiveDate, overrides = {}) {
  return {
    effectiveDate,
    goalMinutes: 180,
    quota: 0,
    fixedDays: [],
    ...overrides,
  };
}

function put(body) {
  return fetch(`${baseUrl}/api/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('app · configuración', () => {
  it('GET /api/settings devuelve la configuración vigente', async () => {
    mock.method(settingsRepository, 'findAll', async () => [
      buildVersion('2026-01-01', { goalMinutes: 240, quota: 1, fixedDays: [5] }),
    ]);

    const response = await fetch(`${baseUrl}/api/settings`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, { goalMinutes: 240, quota: 1, fixedDays: [5] });
    assert.doesNotThrow(() => assertSettings(body));
  });

  it('GET /api/settings responde 422 si la configuración guardada es inválida', async () => {
    mock.method(settingsRepository, 'findAll', async () => [
      buildVersion('2026-01-01', { quota: 99 }),
    ]);

    const response = await fetch(`${baseUrl}/api/settings`);
    const body = await response.json();

    assert.equal(response.status, 422);
    assert.match(body.error, /no es válida/);
    assert.match(body.error, /Inicio/);
  });

  it('PUT /api/settings guarda la versión de hoy', async () => {
    mock.method(settingsRepository, 'findAll', async () => []);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    const response = await put({ goalMinutes: 240, quota: 2, fixedDays: [5, 6] });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, { goalMinutes: 240, quota: 2, fixedDays: [5, 6] });
    assert.doesNotThrow(() => assertSettings(body));
    assert.equal(upsert.mock.calls[0].arguments[0].effectiveDate, todayString());
  });

  it('PUT /api/settings rechaza una configuración inválida y no escribe', async () => {
    const findAll = mock.method(settingsRepository, 'findAll', async () => []);
    const upsert = mock.method(settingsRepository, 'upsert', async (version) => version);

    const response = await put({ goalMinutes: 10, quota: 0, fixedDays: [] });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /meta/i);
    assert.equal(findAll.mock.callCount(), 0);
    assert.equal(upsert.mock.callCount(), 0);
  });

  it('PUT /api/settings recupera una configuración inválida conservando las válidas', async () => {
    mock.method(settingsRepository, 'findAll', async () => [
      buildVersion('2026-01-01', { goalMinutes: 120 }),
      buildVersion('2026-06-01', { goalMinutes: 0 }),
    ]);
    const replaceAll = mock.method(settingsRepository, 'replaceAll', async (versions) => versions);

    const response = await put({ goalMinutes: 240, quota: 0, fixedDays: [] });

    assert.equal(response.status, 200);
    assert.equal(replaceAll.mock.callCount(), 1);
    assert.equal(replaceAll.mock.calls[0].arguments[0].length, 2);
  });
});
