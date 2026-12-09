import { describe, expect, it } from 'vitest';

import {
  DAY_AXIS_WIDTH,
  buildCalendarRows,
  buildWeekColumns,
  computeGroupedCellSize,
  layoutWidth,
} from '../../src/stats/heatmapLayout.js';

function makeDay(date, minutes = 0, goalMet = false) {
  return { date, minutes, goalMet };
}

/** Días consecutivos entre dos fechas, sin depender de la zona horaria. */
function rangeDays(from, to) {
  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
  const [toYear, toMonth, toDay] = to.split('-').map(Number);
  const start = Date.UTC(fromYear, fromMonth - 1, fromDay);
  const end = Date.UTC(toYear, toMonth - 1, toDay);
  const days = [];

  for (let time = start; time <= end; time += 24 * 60 * 60 * 1000) {
    const date = new Date(time);
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    days.push(makeDay(`${date.getUTCFullYear()}-${month}-${day}`));
  }

  return days;
}

// 3 meses cuenta hacia atrás desde hoy: cuatro meses naturales con 5 o 6 semanas.
const THREE_MONTH_GROUPS = [
  { columns: 5, labelWidth: 40 },
  { columns: 6, labelWidth: 40 },
  { columns: 5, labelWidth: 40 },
  { columns: 6, labelWidth: 40 },
];

// Reparto real de septiembre a diciembre de 2026 (meses parciales incluidos).
const REAL_THREE_MONTH_GROUPS = [
  { columns: 3, labelWidth: 74 },
  { columns: 5, labelWidth: 50 },
  { columns: 4, labelWidth: 69 },
  { columns: 2, labelWidth: 65 },
];

describe('buildWeekColumns', () => {
  it('coloca una semana de lunes a domingo en una columna de 7 celdas', () => {
    const columns = buildWeekColumns(rangeDays('2026-10-12', '2026-10-18'));

    expect(columns).toHaveLength(1);
    expect(columns[0].cells).toHaveLength(7);
    expect(columns[0].cells[0].date).toBe('2026-10-12');
    expect(columns[0].cells[6].date).toBe('2026-10-18');
    expect(columns[0].monthKey).toBe('2026-10');
  });

  it('alinea el mes al lunes con huecos al inicio y al final', () => {
    const columns = buildWeekColumns(rangeDays('2026-10-01', '2026-10-31'));

    expect(columns).toHaveLength(5);
    expect(columns[0].cells.slice(0, 3)).toEqual([null, null, null]);
    expect(columns[0].cells[3].date).toBe('2026-10-01');
    expect(columns[4].cells[6]).toBeNull();
  });

  it('deja huecos en las fechas que faltan de la serie, sin desplazar los días', () => {
    const columns = buildWeekColumns([makeDay('2026-10-15'), makeDay('2026-10-12')]);

    expect(columns).toHaveLength(1);
    expect(columns[0].cells[0].date).toBe('2026-10-12');
    expect(columns[0].cells[1]).toBeNull();
    expect(columns[0].cells[2]).toBeNull();
    expect(columns[0].cells[3].date).toBe('2026-10-15');
  });

  it('separa dos semanas naturales en dos columnas', () => {
    const columns = buildWeekColumns(rangeDays('2026-10-05', '2026-10-18'));

    expect(columns).toHaveLength(2);
    expect(columns[0].cells[0].date).toBe('2026-10-05');
    expect(columns[1].cells[0].date).toBe('2026-10-12');
  });
});

describe('buildCalendarRows', () => {
  it('semana: una única fila de 7 celdas', () => {
    const rows = buildCalendarRows(rangeDays('2026-10-12', '2026-10-18'));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveLength(7);
  });

  it('2 semanas: dos filas con la semana anterior arriba', () => {
    const rows = buildCalendarRows(rangeDays('2026-10-05', '2026-10-18'));

    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveLength(7);
    expect(rows[1]).toHaveLength(7);
    expect(rows[0][0].date).toBe('2026-10-05');
    expect(rows[1][0].date).toBe('2026-10-12');
  });

  it('mes: una fila por semana del mes', () => {
    const rows = buildCalendarRows(rangeDays('2026-10-01', '2026-10-31'));

    expect(rows).toHaveLength(5);
    rows.forEach((row) => expect(row).toHaveLength(7));
  });
});

describe('computeGroupedCellSize', () => {
  it('sin ancho medido devuelve la celda mínima', () => {
    expect(computeGroupedCellSize({ availableWidth: 0, groups: THREE_MONTH_GROUPS })).toBe(14);
  });

  it('crece por encima de 14 px y no desborda a 638 px', () => {
    const cellSize = computeGroupedCellSize({
      availableWidth: 638,
      groups: THREE_MONTH_GROUPS,
    });
    const width = layoutWidth(THREE_MONTH_GROUPS, cellSize, 638);

    expect(cellSize).toBeGreaterThan(14);
    expect(width).toBeLessThanOrEqual(638);
    expect(638 - width).toBeLessThanOrEqual(10);
  });

  it('se ajusta a 271 px sin desbordar', () => {
    const cellSize = computeGroupedCellSize({
      availableWidth: 271,
      groups: THREE_MONTH_GROUPS,
    });
    const width = layoutWidth(THREE_MONTH_GROUPS, cellSize, 271);

    expect(cellSize).toBeGreaterThanOrEqual(14);
    expect(width).toBeLessThanOrEqual(271);
    expect(271 - width).toBeLessThanOrEqual(10);
  });

  it('cuenta el eje de días de cada grupo y reduce la celda para no desbordar', () => {
    const withoutAxis = computeGroupedCellSize({
      availableWidth: 271,
      groups: THREE_MONTH_GROUPS,
    });
    const cellSize = computeGroupedCellSize({
      availableWidth: 271,
      groups: THREE_MONTH_GROUPS,
      sideWidth: DAY_AXIS_WIDTH,
    });
    const width = layoutWidth(THREE_MONTH_GROUPS, cellSize, 271, DAY_AXIS_WIDTH);

    expect(cellSize).toBeGreaterThanOrEqual(14);
    expect(cellSize).toBeLessThan(withoutAxis);
    expect(width).toBeLessThanOrEqual(271);
    expect(271 - width).toBeLessThanOrEqual(10);
  });

  it('respeta el ancho de una etiqueta más ancha que sus columnas', () => {
    expect(layoutWidth([{ columns: 4, labelWidth: 300 }], 14, 638)).toBe(300);
  });

  it('en un panel ancho prefiere una sola fila antes que celdas gigantes', () => {
    const availableWidth = 678;
    const cellSize = computeGroupedCellSize({
      availableWidth,
      groups: REAL_THREE_MONTH_GROUPS,
    });
    const width = layoutWidth(REAL_THREE_MONTH_GROUPS, cellSize, availableWidth);

    // Con el criterio anterior elegía 108 px: una sola columna por fila llenaba
    // el ancho y dejaba huecos enormes entre los meses.
    expect(cellSize).toBeLessThanOrEqual(46);
    expect(width).toBeGreaterThanOrEqual(availableWidth - 10);
    expect(width).toBeLessThanOrEqual(availableWidth);
  });
});
