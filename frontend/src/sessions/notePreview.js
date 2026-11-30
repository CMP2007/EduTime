/** Une espacios, tabuladores y saltos de línea en un solo espacio. */
export function normalizeNote(text) {
  if (typeof text !== 'string') return '';

  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Calcula la vista reducida de una nota.
 * `measure` recibe un texto y devuelve su ancho en píxeles.
 */
export function buildNotePreview(text, maxWidth, measure) {
  const normalized = normalizeNote(text);

  if (!normalized) return { status: 'empty', text: '' };
  if (maxWidth <= 0) return { status: 'truncated', text: '' };
  if (measure(normalized) <= maxWidth) return { status: 'full', text: normalized };

  // Bisección sobre la longitud: busca el prefijo más largo que cabe.
  let low = 0;
  let high = normalized.length;

  while (low < high) {
    const mid = Math.ceil((low + high) / 2);

    if (measure(normalized.slice(0, mid)) <= maxWidth) low = mid;
    else high = mid - 1;
  }

  const candidate = normalized.slice(0, low);
  const endsAtWord = low === normalized.length || normalized[low] === ' ';
  let preview = candidate;

  // Si el corte cae dentro de una palabra, retrocede a la anterior. Si no hay
  // ninguna (palabra larga o URL), se queda con el corte por carácter.
  if (!endsAtWord) {
    const lastSpace = candidate.lastIndexOf(' ');

    if (lastSpace > 0) preview = candidate.slice(0, lastSpace);
  }

  return { status: 'truncated', text: preview.trimEnd() };
}
