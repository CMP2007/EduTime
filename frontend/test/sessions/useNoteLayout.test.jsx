import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNoteLayout } from '../../src/sessions/useNoteLayout.js';

const originalGetRect = Element.prototype.getBoundingClientRect;

function rect(width) {
  return {
    width,
    height: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
}

function measureElement() {
  return document.querySelector('.note-measure');
}

let layout;

function Harness() {
  layout = useNoteLayout();

  return <div ref={layout.containerRef} data-testid="note" />;
}

beforeEach(() => {
  layout = undefined;
});

afterEach(() => {
  Element.prototype.getBoundingClientRect = originalGetRect;
  vi.unstubAllGlobals();
  document.querySelectorAll('.note-measure').forEach((element) => element.remove());
});

describe('useNoteLayout', () => {
  it('mide el ancho disponible del contenedor al montar', () => {
    Element.prototype.getBoundingClientRect = () => rect(120);

    render(<Harness />);

    expect(layout.availableWidth).toBe(120);
  });

  it('mide el texto con el elemento oculto y su fuente', () => {
    Element.prototype.getBoundingClientRect = () => rect(120);
    render(<Harness />);

    const element = measureElement();
    element.getBoundingClientRect = () => rect(42);

    expect(layout.measure('Hola mundo')).toBe(42);
    expect(element.textContent).toBe('Hola mundo');
  });

  it('actualiza el ancho al redimensionar sin ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    Element.prototype.getBoundingClientRect = () => rect(100);
    render(<Harness />);

    Element.prototype.getBoundingClientRect = () => rect(80);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(layout.availableWidth).toBe(80);
  });

  it('observa el contenedor con ResizeObserver y reacciona al cambio', () => {
    const observers = [];

    class ResizeObserverMock {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    }

    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    Element.prototype.getBoundingClientRect = () => rect(100);
    render(<Harness />);

    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(screen.getByTestId('note'));

    Element.prototype.getBoundingClientRect = () => rect(60);
    act(() => {
      observers[0].callback();
    });

    expect(layout.availableWidth).toBe(60);
  });

  it('limpia el observador y el elemento de medida al desmontar', () => {
    const observers = [];

    class ResizeObserverMock {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    }

    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    Element.prototype.getBoundingClientRect = () => rect(100);
    const { unmount } = render(<Harness />);
    const element = measureElement();

    unmount();

    expect(element.isConnected).toBe(false);
    expect(observers[0].disconnect).toHaveBeenCalled();
  });
});
