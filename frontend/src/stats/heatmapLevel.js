// @ts-check
import { GOAL_MINUTES } from 'domain-constants';

/**
 * Escala de intensidad del calendario de actividad (heatmap).
 *
 * Los cortes dependen de la meta vigente de cada día: 1/3 y 2/3 de la meta,
 * redondeados al minuto, y la propia meta como último corte.
 *
 * - nivel 0: 0 minutos (día sin clases);
 * - nivel 1: de 1 minuto al primer corte;
 * - nivel 2: desde el corte de 1/3;
 * - nivel 3: desde el corte de 2/3;
 * - nivel 4: desde la meta diaria (nivel máximo).
 *
 * Es una escala solo visual: se traduce en las clases `heatmap__cell--l<n>` de
 * `styles/heatmap.css` y no altera los datos ni las estadísticas.
 */

/** Cortes de intensidad para una meta diaria. */
export function heatmapThresholds(goalMinutes = GOAL_MINUTES) {
  const goal = Math.max(1, Math.round(goalMinutes || GOAL_MINUTES));
  return [Math.round(goal / 3), Math.round((goal * 2) / 3), goal];
}

/** Cortes por defecto, con la meta diaria de referencia. */
export const HEATMAP_THRESHOLDS = heatmapThresholds(GOAL_MINUTES);

/** Nivel máximo de intensidad: un nivel por corte, por encima del nivel 0. */
export const HEATMAP_LEVEL_MAX = HEATMAP_THRESHOLDS.length + 1;

/** Número de niveles de intensidad, incluido el 0 (día sin clases). */
export const HEATMAP_LEVEL_COUNT = HEATMAP_LEVEL_MAX + 1;

/** Nivel de intensidad (0 a 4) de un día según sus minutos y su meta. */
export function heatmapLevel(minutes, goalMinutes = GOAL_MINUTES) {
  if (!minutes) return 0;
  return heatmapThresholds(goalMinutes).filter((threshold) => minutes >= threshold).length + 1;
}
