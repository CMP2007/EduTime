import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../src/api/ApiError.js';
import { DataRefreshProvider, useDataRefresh } from '../../src/context/DataRefreshContext.jsx';
import { useSettings } from '../../src/settings/useSettings.js';
import { buildSettings } from '../fixtures/contracts.js';

const { settingsApiMock } = vi.hoisted(() => ({
  settingsApiMock: { get: vi.fn(), save: vi.fn() },
}));

vi.mock('../../src/settings/settings.api.js', () => ({ settingsApi: settingsApiMock }));

let statsVersion;

function VersionProbe() {
  const { versions } = useDataRefresh();
  statsVersion = versions.stats;
  return null;
}

function wrapper({ children }) {
  return (
    <DataRefreshProvider>
      <VersionProbe />
      {children}
    </DataRefreshProvider>
  );
}

beforeEach(() => {
  settingsApiMock.get.mockReset();
  settingsApiMock.save.mockReset();
  settingsApiMock.get.mockResolvedValue(buildSettings());
  statsVersion = undefined;
});

describe('useSettings · carga', () => {
  it('carga la configuración vigente al habilitar el formulario', async () => {
    const { result } = renderHook(() => useSettings(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(settingsApiMock.get).toHaveBeenCalledWith({ signal: expect.any(AbortSignal) });
    expect(result.current.settings).toEqual(buildSettings());
    expect(result.current.loaded).toBe(true);
    expect(result.current.error).toBe('');
  });

  it('no pide nada mientras el formulario está cerrado', () => {
    const { result } = renderHook(() => useSettings({ enabled: false }), { wrapper });

    expect(settingsApiMock.get).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.settings).toBeNull();
  });

  it('vuelve a cargar al reabrir y no publica valores obsoletos', async () => {
    settingsApiMock.get
      .mockResolvedValueOnce(buildSettings({ goalMinutes: 120 }))
      .mockResolvedValueOnce(buildSettings({ goalMinutes: 240 }));

    const { result, rerender } = renderHook(
      ({ enabled }) => useSettings({ enabled }),
      { wrapper, initialProps: { enabled: true } },
    );

    await waitFor(() => expect(result.current.settings?.goalMinutes).toBe(120));

    rerender({ enabled: false });
    rerender({ enabled: true });

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.settings?.goalMinutes).toBe(240));
    expect(settingsApiMock.get).toHaveBeenCalledTimes(2);
  });

  it('publica el error de la carga y lo limpia al reintentar', async () => {
    settingsApiMock.get
      .mockRejectedValueOnce(new ApiError('Configuración inválida', 422))
      .mockResolvedValueOnce(buildSettings({ goalMinutes: 90 }));

    const { result } = renderHook(() => useSettings(), { wrapper });

    await waitFor(() => expect(result.current.error).toBe('Configuración inválida'));
    expect(result.current.loaded).toBe(false);

    await act(async () => {
      await result.current.reload();
    });

    expect(result.current.error).toBe('');
    expect(result.current.settings?.goalMinutes).toBe(90);
  });
});

describe('useSettings · guardado', () => {
  it('guarda, actualiza la copia local y refresca las estadísticas', async () => {
    const saved = buildSettings({ goalMinutes: 240, quota: 1, fixedDays: [5] });
    settingsApiMock.save.mockResolvedValue(saved);

    const { result } = renderHook(() => useSettings(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(statsVersion).toBe(0);

    await act(async () => {
      await result.current.save(saved);
    });

    expect(settingsApiMock.save).toHaveBeenCalledWith(saved);
    expect(result.current.settings).toEqual(saved);
    expect(statsVersion).toBe(1);
  });

  it('propaga el fallo sin cambiar la configuración cargada', async () => {
    settingsApiMock.save.mockRejectedValue(new ApiError('No se pudo guardar', 500));

    const { result } = renderHook(() => useSettings(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.save(buildSettings({ goalMinutes: 90 }))).rejects.toThrow(
      'No se pudo guardar',
    );
    expect(result.current.settings).toEqual(buildSettings());
  });
});
