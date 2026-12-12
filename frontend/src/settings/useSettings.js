import { useCallback, useEffect, useRef, useState } from 'react';
import { useDataRefresh } from '../context/DataRefreshContext.jsx';
import { settingsApi } from './settings.api.js';

/**
 * Carga la configuración de meta y días libres y permite guardarla.
 *
 * `enabled` la carga solo cuando el formulario se abre. Al abrir se vuelve a
 * pedir, así que el formulario nunca monta valores obsoletos. Guardar actualiza
 * la copia local y refresca las estadísticas, que dependen de la configuración.
 */
export function useSettings({ enabled = true } = {}) {
  const { refreshStats } = useDataRefresh();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);
  const controllerRef = useRef(null);

  const reload = useCallback(async () => {
    controllerRef.current?.abort();
    if (!enabled) return;

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    try {
      const data = await settingsApi.get({ signal: controller.signal });
      if (requestId !== requestIdRef.current) return;
      setSettings(data);
      setLoaded(true);
      setError('');
    } catch (requestError) {
      if (requestError?.name === 'AbortError' || requestId !== requestIdRef.current) return;
      setError(requestError.message);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }
    reload();
    return () => controllerRef.current?.abort();
  }, [reload, enabled]);

  const save = useCallback(
    async (input) => {
      const saved = await settingsApi.save(input);
      setSettings(saved);
      setLoaded(true);
      setError('');
      refreshStats();
      return saved;
    },
    [refreshStats],
  );

  return { settings, loading, loaded, error, reload, save };
}
