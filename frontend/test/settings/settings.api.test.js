import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContractError } from 'domain-contracts';
import { request } from '../../src/api/client.js';
import { settingsApi } from '../../src/settings/settings.api.js';
import { buildSettings } from '../fixtures/contracts.js';

vi.mock('../../src/api/client.js', () => ({ request: vi.fn() }));

describe('settingsApi · contrato en el borde', () => {
  beforeEach(() => {
    request.mockReset();
  });

  it('devuelve la configuración cuando cumple el contrato', async () => {
    request.mockResolvedValue(buildSettings());

    await expect(settingsApi.get()).resolves.toEqual(buildSettings());
    expect(request).toHaveBeenCalledWith('/settings');
  });

  it('reenvía el signal de cancelación al cliente HTTP', async () => {
    request.mockResolvedValue(buildSettings());
    const controller = new AbortController();

    await settingsApi.get({ signal: controller.signal });

    expect(request).toHaveBeenCalledWith('/settings', { signal: controller.signal });
  });

  it('tolera campos adicionales', async () => {
    request.mockResolvedValue(buildSettings({ extra: true }));

    await expect(settingsApi.get()).resolves.toBeTruthy();
  });

  it('guarda con PUT y el cuerpo serializado', async () => {
    const input = buildSettings({ goalMinutes: 240, quota: 2, fixedDays: [5, 6] });
    request.mockResolvedValue(input);

    await expect(settingsApi.save(input)).resolves.toEqual(input);
    expect(request).toHaveBeenCalledWith('/settings', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  });

  it('rechaza con ContractError y la ruta si falta un campo', async () => {
    const settings = buildSettings();
    delete settings.goalMinutes;
    request.mockResolvedValue(settings);

    const error = await settingsApi.get().catch((requestError) => requestError);

    expect(error).toBeInstanceOf(ContractError);
    expect(error.issue).toMatch(/goalMinutes/);
    expect(error.message).toMatch(/\/api\/settings/);
  });

  it('rechaza si un tipo no coincide', async () => {
    request.mockResolvedValue(buildSettings({ fixedDays: 'sábado' }));

    const error = await settingsApi.get().catch((requestError) => requestError);

    expect(error).toBeInstanceOf(ContractError);
    expect(error.issue).toMatch(/fixedDays/);
  });
});
