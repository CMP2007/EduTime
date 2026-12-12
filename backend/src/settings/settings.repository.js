import { upsertVersion } from 'domain-settings';
import { createFileStore, settingsFile } from '../storage/fileStore.js';

const defaultStore = createFileStore(settingsFile);

/**
 * Repositorio de versiones de configuración sobre `settings.json`.
 *
 * Replica el patrón de sesiones: caché, lectura única (single-flight) y cola de
 * escrituras. `store` permite inyectar un almacenamiento simulado en tests.
 */
export function createSettingsRepository(store = defaultStore) {
  let cache = null;
  let loadPromise = null;
  let writeChain = Promise.resolve();

  const load = () => {
    if (cache) return Promise.resolve(cache);
    if (!loadPromise) {
      loadPromise = store.readData()
        .then((stored) => {
          cache = stored ?? [];
          return cache;
        })
        .catch((error) => {
          loadPromise = null;
          throw error;
        });
    }
    return loadPromise;
  };

  const persist = (data) => {
    writeChain = writeChain.then(
      () => store.writeData(data),
      () => store.writeData(data),
    );
    return writeChain;
  };

  return {
    async findAll() {
      const list = await load();
      return list.map((version) => structuredClone(version));
    },

    /** Añade la versión o sustituye la de la misma fecha. */
    async upsert(version) {
      const list = await load();
      const next = upsertVersion(list, structuredClone(version));

      await persist(next);
      cache = next;
      return structuredClone(version);
    },

    /** Sustituye todo el archivo; lo usa la recuperación de una configuración inválida. */
    async replaceAll(versions) {
      await load();
      const next = versions.map((version) => structuredClone(version));

      await persist(next);
      cache = next;
      return next.map((version) => structuredClone(version));
    },
  };
}

export const settingsRepository = createSettingsRepository();
