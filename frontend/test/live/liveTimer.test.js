import { describe, expect, it } from 'vitest';
import {
  MAX_SECONDS,
  elapsedSeconds,
  formatTimer,
  isBelowMinimum,
  proposedMinutes,
  validateStoredTimer,
} from '../../src/live/liveTimer.js';

function stored(overrides = {}) {
  return {
    version: 1,
    themeId: 'theme-1',
    notes: '',
    startedOn: '2026-12-03',
    status: 'running',
    accumulatedSeconds: 0,
    ...overrides,
  };
}

describe('formatTimer', () => {
  it('pinta HH:MM:SS con dos cifras por bloque', () => {
    expect(formatTimer(0)).toBe('00:00:00');
    expect(formatTimer(59)).toBe('00:00:59');
    expect(formatTimer(3661)).toBe('01:01:01');
    expect(formatTimer(MAX_SECONDS)).toBe('23:59:00');
  });

  it('recorta valores negativos, por encima del máximo o no finitos', () => {
    expect(formatTimer(-5)).toBe('00:00:00');
    expect(formatTimer(MAX_SECONDS + 1)).toBe('23:59:00');
    expect(formatTimer(Number.NaN)).toBe('00:00:00');
    expect(formatTimer(Number.POSITIVE_INFINITY)).toBe('00:00:00');
  });
});

describe('proposedMinutes e isBelowMinimum', () => {
  it('redondea al minuto más cercano (14:29 → 14; 14:30 → 15)', () => {
    expect(proposedMinutes(869)).toBe(14);
    expect(proposedMinutes(870)).toBe(15);
    expect(proposedMinutes(0)).toBe(0);
    expect(proposedMinutes(MAX_SECONDS)).toBe(1439);
  });

  it('marca por debajo del mínimo solo con menos de 15 minutos', () => {
    expect(isBelowMinimum(14)).toBe(true);
    expect(isBelowMinimum(15)).toBe(false);
  });
});

describe('elapsedSeconds', () => {
  it('calcula desde timestamps, sin acumular ticks', () => {
    expect(elapsedSeconds(60, 1000, 61000)).toBe(120);
    expect(elapsedSeconds(0, 1000, 1999)).toBe(0);
  });

  it('nunca resta el tiempo ya medido si el reloj del sistema retrocede', () => {
    expect(elapsedSeconds(60, 10000, 5000)).toBe(60);
  });
});

describe('validateStoredTimer', () => {
  it('acepta un estado en marcha o en pausa válido', () => {
    expect(validateStoredTimer(stored())).toEqual(stored());
    expect(validateStoredTimer(stored({ status: 'paused', accumulatedSeconds: 90 }))).toEqual(
      stored({ status: 'paused', accumulatedSeconds: 90 }),
    );
  });

  it('normaliza al máximo como detenido', () => {
    expect(validateStoredTimer(stored({ status: 'paused', accumulatedSeconds: MAX_SECONDS }))).toEqual(
      stored({ status: 'stopped', accumulatedSeconds: MAX_SECONDS }),
    );
    expect(validateStoredTimer(stored({ status: 'running', accumulatedSeconds: MAX_SECONDS }))).toEqual(
      stored({ status: 'stopped', accumulatedSeconds: MAX_SECONDS }),
    );
  });

  it('acepta una nota de 500 caracteres y un tiempo menor de 15 minutos', () => {
    expect(validateStoredTimer(stored({ notes: 'a'.repeat(500), accumulatedSeconds: 1 }))).not.toBeNull();
  });

  it('rechaza estados incompletos o con tipos incorrectos', () => {
    expect(validateStoredTimer(null)).toBeNull();
    expect(validateStoredTimer('texto')).toBeNull();
    expect(validateStoredTimer(stored({ version: 2 }))).toBeNull();
    expect(validateStoredTimer(stored({ themeId: '' }))).toBeNull();
    expect(validateStoredTimer(stored({ themeId: 7 }))).toBeNull();
    expect(validateStoredTimer(stored({ notes: null }))).toBeNull();
    expect(validateStoredTimer(stored({ notes: 'a'.repeat(501) }))).toBeNull();
    expect(validateStoredTimer(stored({ startedOn: '2026-02-31' }))).toBeNull();
    expect(validateStoredTimer(stored({ startedOn: '1989-12-31' }))).toBeNull();
    expect(validateStoredTimer(stored({ status: 'stopped' }))).toBeNull();
    expect(validateStoredTimer(stored({ status: 'otro' }))).toBeNull();
    expect(validateStoredTimer(stored({ accumulatedSeconds: -1 }))).toBeNull();
    expect(validateStoredTimer(stored({ accumulatedSeconds: 1.5 }))).toBeNull();
    expect(validateStoredTimer(stored({ accumulatedSeconds: MAX_SECONDS + 1 }))).toBeNull();
    expect(validateStoredTimer(stored({ accumulatedSeconds: '90' }))).toBeNull();
  });
});
