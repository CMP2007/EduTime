// @ts-check
import { GOAL_MINUTES } from 'domain-constants';

export { GOAL_MINUTES };

/** Convierte minutos a un texto legible: 90 -> "1h 30m". */
export function formatMinutes(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes || 0));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

/** Separa minutos totales en { hours, minutes }. */
export function splitDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes || 0));
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/** Porcentaje de la meta diaria (0-100). La meta vigente se pasa por parámetro. */
export function goalProgress(minutes, goalMinutes = GOAL_MINUTES) {
  const goal = goalMinutes > 0 ? goalMinutes : GOAL_MINUTES;
  const percentage = Math.round(((minutes || 0) / goal) * 100);
  return Math.max(0, Math.min(100, percentage));
}
