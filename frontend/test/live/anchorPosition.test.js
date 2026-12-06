import { describe, expect, it } from 'vitest';
import { LIVE_TIMER_MARGIN, computeAnchoredPosition } from '../../src/live/anchorPosition.js';

function anchor(overrides = {}) {
  return { top: 84, right: 884, ...overrides };
}

describe('computeAnchoredPosition', () => {
  it('alinea el borde superior y el derecho de la tarjeta con el hueco del botón', () => {
    expect(computeAnchoredPosition(anchor(), 360, 900)).toEqual({ top: 84, left: 524 });
  });

  it('no deja que la tarjeta se salga por la izquierda cuando el botón está a la izquierda', () => {
    expect(computeAnchoredPosition(anchor({ right: 256 }), 360, 900)).toEqual({
      top: 84,
      left: LIVE_TIMER_MARGIN,
    });
  });

  it('separa la tarjeta del borde derecho si el hueco está pegado a la ventana', () => {
    expect(computeAnchoredPosition(anchor({ right: 900 }), 360, 900)).toEqual({
      top: 84,
      left: 900 - 360 - LIVE_TIMER_MARGIN,
    });
  });
});
