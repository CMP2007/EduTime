import { useCallback, useEffect, useState } from 'react';

/** Ancho del content box: clientWidth sin el padding horizontal. */
function contentWidth(element) {
  if (!element) return 0;

  const styles = window.getComputedStyle(element);
  const padding = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);

  return Math.max(0, element.clientWidth - padding);
}

/**
 * Mide el ancho disponible del panel de la cuadrícula.
 * Devuelve la referencia que hay que colocar en el panel y el ancho medido;
 * sin medidas (jsdom o panel oculto) devuelve 0. La referencia es una callback
 * ref: si el panel aparece después del montaje (por ejemplo, cuando la vista
 * termina de cargar), la medición se repite y se empieza a observar.
 */
export function useHeatmapWidth() {
  const [element, setElement] = useState(null);
  const [width, setWidth] = useState(0);
  const ref = useCallback((node) => {
    setElement(node);
  }, []);

  useEffect(() => {
    if (!element) return;

    const update = () => {
      const next = contentWidth(element);

      setWidth((current) => (current === next ? current : next));
    };

    update();

    let observer;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(element);
    }

    window.addEventListener('resize', update);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [element]);

  return { ref, width };
}
