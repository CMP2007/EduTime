/** Nombres de los días con lunes = 0, compartidos por la tarjeta y el formulario. */
export const WEEKDAY_NAMES = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
];

/** Línea de días fijos: «Día libre: sábado» o «Días libres: sábado y domingo». */
export function formatFixedDays(fixedDays = []) {
  const names = [...fixedDays]
    .sort((a, b) => a - b)
    .map((day) => WEEKDAY_NAMES[day])
    .filter(Boolean);

  if (names.length === 0) return '';
  if (names.length === 1) return `Día libre: ${names[0]}`;

  return `Días libres: ${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Línea de sueltos: «Días de descanso disponibles: N». */
export function formatLooseAvailable(looseAvailable = 0) {
  return `Días de descanso disponibles: ${looseAvailable}`;
}
