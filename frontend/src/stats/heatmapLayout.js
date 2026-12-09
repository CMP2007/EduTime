import { compareDateStrings } from 'domain-dates';
import { weekdayIndex } from '../utils/date.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const CELL_GAP = 3;
const GROUP_GAP = 18;
/** Holgura máxima de llenado aceptada en el reparto adaptativo. */
const FILL_TOLERANCE = 10;

/** Celda mínima del calendario; por debajo se perdería legibilidad. */
export const MIN_CELL_SIZE = 14;

/** Ancho del eje de días (etiquetas lun–dom) a la izquierda de cada grupo. */
export const DAY_AXIS_WIDTH = 19;

/** Diferencia en días entre dos fechas válidas, sin depender de la zona horaria. */
function daysBetween(fromDate, toDate) {
  const [fromYear, fromMonth, fromDay] = fromDate.split('-').map(Number);
  const [toYear, toMonth, toDay] = toDate.split('-').map(Number);
  const fromUtc = Date.UTC(fromYear, fromMonth - 1, fromDay);
  const toUtc = Date.UTC(toYear, toMonth - 1, toDay);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Convierte la lista de días en columnas semanales (7 celdas, empezando en lunes).
 * Coloca cada día por su fecha, no por su posición: los huecos de la serie y el
 * final de la última semana se rellenan con celdas vacías.
 */
export function buildWeekColumns(days) {
  const sortedDays = [...days].sort((a, b) => compareDateStrings(a.date, b.date));
  const firstDate = sortedDays[0].date;
  const lastDate = sortedDays[sortedDays.length - 1].date;
  const byOffset = new Map(
    sortedDays.map((day) => [daysBetween(firstDate, day.date), day]),
  );

  const columns = [];
  let current = [];

  for (let blank = 0; blank < weekdayIndex(firstDate); blank += 1) current.push(null);

  const totalDays = daysBetween(firstDate, lastDate) + 1;
  for (let offset = 0; offset < totalDays; offset += 1) {
    current.push(byOffset.get(offset) ?? null);
    if (current.length === 7) {
      columns.push(current);
      current = [];
    }
  }

  if (current.length) {
    while (current.length < 7) current.push(null);
    columns.push(current);
  }

  return columns.map((cells) => {
    const realDays = cells.filter(Boolean);
    const monthCounts = new Map();
    realDays.forEach((day) => {
      const key = day.date.slice(0, 7);
      monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
    });
    const monthKey = [...monthCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];

    return {
      cells,
      firstDate: realDays[0].date,
      lastDate: realDays[realDays.length - 1].date,
      monthKey,
    };
  });
}

/** Filas de 7 celdas (lun–dom): una por semana del rango. */
export function buildCalendarRows(days) {
  return buildWeekColumns(days).map((column) => column.cells);
}

/**
 * Reparte los grupos en filas con un tamaño de celda dado y devuelve el ancho
 * de la fila más ancha junto al número de filas. El ancho de un grupo es el
 * mayor entre su etiqueta y sus columnas semanales.
 */
function measureLayout(groups, cellSize, availableWidth, sideWidth = 0) {
  let row = 0;
  let maxRow = 0;
  let rows = 0;

  for (const group of groups) {
    const weeks = group.columns * cellSize + (group.columns - 1) * CELL_GAP;
    const width = Math.max(group.labelWidth ?? 0, sideWidth + weeks);

    if (row === 0) {
      row = width;
      rows += 1;
    } else if (row + GROUP_GAP + width <= availableWidth) {
      row += GROUP_GAP + width;
    } else {
      maxRow = Math.max(maxRow, row);
      row = width;
      rows += 1;
    }
  }

  return { width: Math.max(maxRow, row), rows };
}

/** Ancho de la cuadrícula agrupada con un tamaño de celda dado. */
export function layoutWidth(groups, cellSize, availableWidth, sideWidth = 0) {
  return measureLayout(groups, cellSize, availableWidth, sideWidth).width;
}

/**
 * Elige el tamaño de celda que consigue el mayor llenado sin desbordar, pero
 * con el menor número de filas posible: si no, una celda enorme dejaría una
 * sola columna por fila y el ancho de esa fila "llenaría" el panel con huecos
 * entre los meses. Entre los repartos que comparten el mínimo de filas se
 * acepta hasta 10 px de holgura y se queda con la celda mayor.
 * Con ancho 0 (jsdom o panel sin medir) devuelve la celda mínima.
 */
export function computeGroupedCellSize({ availableWidth, groups, sideWidth = 0 }) {
  if (!availableWidth) return MIN_CELL_SIZE;

  const candidates = [];
  for (let cell = MIN_CELL_SIZE; cell <= availableWidth; cell += 1) {
    const layout = measureLayout(groups, cell, availableWidth, sideWidth);
    if (layout.width <= availableWidth) candidates.push({ cell, ...layout });
  }

  if (!candidates.length) return MIN_CELL_SIZE;

  const minRows = Math.min(...candidates.map((candidate) => candidate.rows));
  const sameRows = candidates.filter((candidate) => candidate.rows === minRows);
  const maxWidth = Math.max(...sameRows.map((candidate) => candidate.width));

  return sameRows.filter((candidate) => candidate.width >= maxWidth - FILL_TOLERANCE).pop()
    .cell;
}
