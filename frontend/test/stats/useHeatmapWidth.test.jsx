import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHeatmapWidth } from '../../src/stats/useHeatmapWidth.js';

const originalClientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');

let clientWidth = 0;
let layout;

function Harness() {
  layout = useHeatmapWidth();

  return <div ref={layout.ref} data-testid="grid" style={{ padding: '10px' }} />;
}

beforeEach(() => {
  clientWidth = 0;
  layout = undefined;
  Object.defineProperty(Element.prototype, 'clientWidth', {
    configurable: true,
    get() {
      return clientWidth;
    },
  });
});

afterEach(() => {
  if (originalClientWidth) {
    Object.defineProperty(Element.prototype, 'clientWidth', originalClientWidth);
  } else {
    delete Element.prototype.clientWidth;
  }
  vi.unstubAllGlobals();
});

describe('useHeatmapWidth', () => {
  it('mide el content box del panel (clientWidth menos padding) al montar', () => {
    clientWidth = 140;

    render(<Harness />);

    expect(layout.width).toBe(120);
  });

  it('mide cuando el panel aparece después del montaje (paneles que cargan datos)', () => {
    clientWidth = 140;

    function LazyHarness() {
      const [ready, setReady] = useState(false);
      layout = useHeatmapWidth();

      return (
        <div>
          <button type="button" onClick={() => setReady(true)}>
            montar
          </button>
          {ready && <div ref={layout.ref} data-testid="grid" style={{ padding: '10px' }} />}
        </div>
      );
    }

    render(<LazyHarness />);

    expect(layout.width).toBe(0);

    fireEvent.click(screen.getByText('montar'));

    expect(layout.width).toBe(120);
  });

  it('observa el panel y actualiza el ancho con ResizeObserver', () => {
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
    clientWidth = 140;
    render(<Harness />);

    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(screen.getByTestId('grid'));

    clientWidth = 180;
    act(() => {
      observers[0].callback();
    });

    expect(layout.width).toBe(160);
  });

  it('escucha window.resize si no hay ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    clientWidth = 140;
    render(<Harness />);

    clientWidth = 100;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(layout.width).toBe(80);
  });

  it('desconecta el observador al desmontar', () => {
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
    const { unmount } = render(<Harness />);

    unmount();

    expect(observers[0].disconnect).toHaveBeenCalled();
  });
});
