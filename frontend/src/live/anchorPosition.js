/** Margen mínimo entre la tarjeta y el borde de la ventana. */
export const LIVE_TIMER_MARGIN = 12;

/**
 * Coloca la tarjeta en el hueco del botón que la abre: su borde superior
 * coincide con el del botón y su borde derecho, también, sin salirse de la
 * ventana por la izquierda. Devuelve coordenadas del documento para
 * `position: absolute`.
 */
export function computeAnchoredPosition(anchorRect, cardWidth, viewportWidth) {
  const maxLeft = Math.max(LIVE_TIMER_MARGIN, viewportWidth - cardWidth - LIVE_TIMER_MARGIN);
  const left = Math.min(Math.max(LIVE_TIMER_MARGIN, anchorRect.right - cardWidth), maxLeft);

  return { top: anchorRect.top, left };
}
