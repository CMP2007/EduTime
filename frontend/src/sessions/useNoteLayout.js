import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Mide el ancho disponible del contenedor de la nota y el ancho de un texto.
 * Devuelve la referencia del contenedor, el ancho medido y la función de medida.
 */
export function useNoteLayout() {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  const measure = useCallback((text) => {
    const element = measureRef.current;
    const container = containerRef.current;

    if (!element) return 0;

    // El elemento de medida vive fuera del contenedor, así que copia su fuente
    // para que el ancho calculado coincida con el de la nota.
    if (container) {
      const styles = window.getComputedStyle(container);

      element.style.font = styles.font;
      element.style.letterSpacing = styles.letterSpacing;
      element.style.wordSpacing = styles.wordSpacing;
    }

    element.textContent = text;

    return element.getBoundingClientRect().width;
  }, []);

  useEffect(() => {
    const element = document.createElement('span');

    element.className = 'note-measure';
    element.setAttribute('aria-hidden', 'true');
    element.style.cssText = 'position: absolute; visibility: hidden; white-space: nowrap; left: -9999px; top: 0;';
    document.body.appendChild(element);
    measureRef.current = element;

    const update = () => {
      const container = containerRef.current;

      if (!container) return;

      const width = container.getBoundingClientRect().width;

      setAvailableWidth((current) => (current === width ? current : width));
    };

    update();

    let observer;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);

      if (containerRef.current) observer.observe(containerRef.current);
    }

    window.addEventListener('resize', update);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      element.remove();
      measureRef.current = null;
    };
  }, []);

  return { containerRef, availableWidth, measure };
}
