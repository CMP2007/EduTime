import { useLayoutEffect, useState } from 'react';
import { computeAnchoredPosition } from './anchorPosition.js';

/**
 * Mide el hueco del botón de inicio para colocar la tarjeta en esa posición del
 * documento. Solo se recalcula al cambiar el tamaño de la ventana: al hacer
 * scroll la tarjeta se desplaza con la página, no acompaña al usuario.
 */
export function useAnchoredPosition(anchorRef, cardRef) {
  const [position, setPosition] = useState(null);

  useLayoutEffect(() => {
    const anchor = anchorRef?.current;
    if (!anchor) return undefined;

    function update() {
      const card = cardRef.current;
      // `offsetWidth` no incluye la transformación de la animación de apertura.
      const cardWidth = card ? card.offsetWidth || card.getBoundingClientRect().width : 0;
      const anchorRect = anchor.getBoundingClientRect();
      // Se usa la posición del documento: al recargar con scroll restaurado la
      // tarjeta sigue apareciendo arriba, no fuera de la ventana.
      setPosition(
        computeAnchoredPosition(
          { top: anchorRect.top + window.scrollY, right: anchorRect.right },
          cardWidth,
          window.innerWidth,
        ),
      );
    }

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [anchorRef, cardRef]);

  if (!position) return undefined;

  return {
    '--live-timer-top': `${position.top}px`,
    '--live-timer-left': `${position.left}px`,
  };
}
