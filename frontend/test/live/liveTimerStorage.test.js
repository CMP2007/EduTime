import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_KEY,
  STORAGE_UNAVAILABLE,
  clearStoredTimer,
  readStoredTimer,
  saveTimer,
} from '../../src/live/liveTimerStorage.js';

function validTimer(overrides = {}) {
  return {
    version: 1,
    themeId: 'theme-1',
    notes: 'Clase de prueba',
    startedOn: '2026-12-03',
    status: 'paused',
    accumulatedSeconds: 900,
    ...overrides,
  };
}

function brokenStorage() {
  return {
    getItem: vi.fn(() => {
      throw new Error('bloqueado');
    }),
    setItem: vi.fn(() => {
      throw new Error('lleno');
    }),
    removeItem: vi.fn(() => {
      throw new Error('bloqueado');
    }),
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('readStoredTimer', () => {
  it('devuelve null sin clave guardada', () => {
    expect(readStoredTimer(window.localStorage)).toEqual({ timer: null, error: '' });
  });

  it('lee y normaliza un estado válido', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validTimer()));

    expect(readStoredTimer(window.localStorage)).toEqual({
      timer: validTimer(),
      error: '',
    });
  });

  it('descarta y borra un JSON corrupto', () => {
    window.localStorage.setItem(STORAGE_KEY, '{no es json');

    expect(readStoredTimer(window.localStorage)).toEqual({ timer: null, error: '' });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('descarta y borra un estado que no encaja', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validTimer({ status: 'stopped' })));

    expect(readStoredTimer(window.localStorage)).toEqual({ timer: null, error: '' });
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('avisa cuando el almacén no está disponible o lanza al leer', () => {
    expect(readStoredTimer(null)).toEqual({ timer: null, error: STORAGE_UNAVAILABLE });
    expect(readStoredTimer(brokenStorage())).toEqual({
      timer: null,
      error: STORAGE_UNAVAILABLE,
    });
  });
});

describe('saveTimer y clearStoredTimer', () => {
  it('escribe el estado y devuelve true', () => {
    expect(saveTimer(window.localStorage, validTimer())).toBe(true);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY))).toEqual(validTimer());
  });

  it('devuelve false sin lanzar si el almacén falla o no existe', () => {
    expect(saveTimer(brokenStorage(), validTimer())).toBe(false);
    expect(saveTimer(null, validTimer())).toBe(false);
  });

  it('borra la clave y tolera un almacén que lanza', () => {
    window.localStorage.setItem(STORAGE_KEY, '{}');
    clearStoredTimer(window.localStorage);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();

    expect(() => clearStoredTimer(brokenStorage())).not.toThrow();
    expect(() => clearStoredTimer(null)).not.toThrow();
  });
});
