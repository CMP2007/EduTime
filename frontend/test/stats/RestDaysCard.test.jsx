import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import RestDaysCard from '../../src/stats/RestDaysCard.jsx';

function buildRest(overrides = {}) {
  return {
    quota: 1,
    fixedDays: [],
    looseTotal: 0,
    looseAvailable: 0,
    ...overrides,
  };
}

describe('RestDaysCard · días libres (RF-25 a RF-29)', () => {
  it('muestra solo los días fijos cuando no hay sueltos', () => {
    render(<RestDaysCard rest={buildRest({ fixedDays: [5] })} />);

    expect(screen.getByText('Días libres')).toBeTruthy();
    expect(screen.getByText('Día libre: sábado')).toBeTruthy();
    expect(screen.queryByText(/Días de descanso disponibles/)).toBeNull();
  });

  it('muestra varios días fijos con coma y «y»', () => {
    render(<RestDaysCard rest={buildRest({ quota: 2, fixedDays: [5, 6] })} />);

    expect(screen.getByText('Días libres: sábado y domingo')).toBeTruthy();
  });

  it('muestra solo los sueltos disponibles', () => {
    render(<RestDaysCard rest={buildRest({ quota: 2, looseTotal: 2, looseAvailable: 2 })} />);

    expect(screen.getByText('Días de descanso disponibles: 2')).toBeTruthy();
    expect(screen.queryByText(/^Día libre:/)).toBeNull();
  });

  it('muestra la línea de fijos y la de disponibles en el caso híbrido', () => {
    render(
      <RestDaysCard rest={buildRest({ quota: 3, fixedDays: [5], looseTotal: 2, looseAvailable: 1 })} />,
    );

    expect(screen.getByText('Día libre: sábado')).toBeTruthy();
    expect(screen.getByText('Días de descanso disponibles: 1')).toBeTruthy();
  });

  it('sigue visible cuando no quedan sueltos disponibles', () => {
    render(<RestDaysCard rest={buildRest({ quota: 2, looseTotal: 2, looseAvailable: 0 })} />);

    expect(screen.getByText('Días de descanso disponibles: 0')).toBeTruthy();
  });

  it('no fija una altura propia: usa la rejilla de tarjetas', () => {
    render(
      <div className="cards">
        <RestDaysCard rest={buildRest({ fixedDays: [5] })} />
      </div>,
    );

    const card = screen.getByText('Días libres').closest('.card');

    expect(card.closest('.cards')).toBeTruthy();
    expect(card.style.height).toBe('');
    expect(card.getAttribute('style')).toBeNull();
  });
});
