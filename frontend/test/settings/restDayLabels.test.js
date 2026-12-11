import { describe, expect, it } from 'vitest';

import {
  formatFixedDays,
  formatLooseAvailable,
  WEEKDAY_NAMES,
} from '../../src/settings/restDayLabels.js';

describe('restDayLabels · días fijos', () => {
  it('no devuelve línea si no hay días fijos', () => {
    expect(formatFixedDays([])).toBe('');
    expect(formatFixedDays()).toBe('');
  });

  it('usa singular con un único día', () => {
    expect(formatFixedDays([5])).toBe('Día libre: sábado');
  });

  it('ordena los días y usa coma y «y» antes del último', () => {
    expect(formatFixedDays([6, 5])).toBe('Días libres: sábado y domingo');
    expect(formatFixedDays([0, 5, 6])).toBe('Días libres: lunes, sábado y domingo');
  });

  it('ignora índices fuera del rango de la semana', () => {
    expect(formatFixedDays([5, 9])).toBe('Día libre: sábado');
  });

  it('expone los nombres con lunes = 0', () => {
    expect(WEEKDAY_NAMES).toHaveLength(7);
    expect(WEEKDAY_NAMES[0]).toBe('lunes');
    expect(WEEKDAY_NAMES[6]).toBe('domingo');
  });
});

describe('restDayLabels · sueltos', () => {
  it('muestra los descansos disponibles, incluido 0', () => {
    expect(formatLooseAvailable(2)).toBe('Días de descanso disponibles: 2');
    expect(formatLooseAvailable(0)).toBe('Días de descanso disponibles: 0');
    expect(formatLooseAvailable()).toBe('Días de descanso disponibles: 0');
  });
});
