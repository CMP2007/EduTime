import { validateStoredTimer } from './liveTimer.js';

export const STORAGE_KEY = 'studytrack.live-timer.v1';
export const STORAGE_UNAVAILABLE =
  'No se puede guardar el cronómetro en este navegador. Si recargas la página, se perderá.';

/** Devuelve el almacén local del navegador o `null` si no está disponible. */
export function defaultStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Lee el cronómetro guardado.
 *
 * - Sin clave: `{ timer: null, error: '' }`.
 * - JSON corrupto o estado inválido: se borra la clave y se devuelve `null`.
 * - Almacén no disponible o que lanza: `{ timer: null, error: STORAGE_UNAVAILABLE }`.
 *
 * @param {Storage | null} [storage]
 * @returns {{ timer: ReturnType<typeof validateStoredTimer>, error: string }}
 */
export function readStoredTimer(storage = defaultStorage()) {
  if (!storage) return { timer: null, error: STORAGE_UNAVAILABLE };

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { timer: null, error: STORAGE_UNAVAILABLE };
  }

  if (raw === null) return { timer: null, error: '' };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    removeKey(storage);
    return { timer: null, error: '' };
  }

  const timer = validateStoredTimer(parsed);
  if (!timer) {
    removeKey(storage);
    return { timer: null, error: '' };
  }

  return { timer, error: '' };
}

/**
 * Guarda el estado ya normalizado por el hook. Nunca lanza hacia el hook.
 *
 * @param {Storage | null} storage
 * @param {object} timer
 * @returns {boolean}
 */
export function saveTimer(storage, timer) {
  if (!storage) return false;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(timer));
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {Storage | null} storage
 * @returns {void}
 */
export function clearStoredTimer(storage) {
  if (!storage) return;
  removeKey(storage);
}

function removeKey(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Borrar es best-effort: si el almacén falla, el hook ya avisa al guardar.
  }
}
