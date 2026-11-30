import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SessionList from '../../src/sessions/SessionList.jsx';
import { buildSession } from '../fixtures/contracts.js';

const { layout } = vi.hoisted(() => ({
  layout: {
    availableWidth: 10,
    containerRef: { current: null },
    measure: (text) => text.length,
  },
}));

vi.mock('../../src/sessions/useNoteLayout.js', () => ({
  useNoteLayout: () => ({
    containerRef: layout.containerRef,
    availableWidth: layout.availableWidth,
    measure: layout.measure,
  }),
}));

function list(sessions) {
  return (
    <SessionList
      sessions={sessions}
      loading={false}
      error=""
      onEdit={vi.fn()}
      onDelete={vi.fn()}
    />
  );
}

describe('SessionList · versión del listado (RF-18)', () => {
  it('reduce las notas expandidas cuando llega un listado nuevo', () => {
    const session = buildSession({ notes: 'uno dos tres cuatro' });
    const { rerender } = render(list([session]));

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));
    expect(screen.getByRole('button', { name: 'Mostrar menos' })).toBeTruthy();

    rerender(list([{ ...session }]));

    expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeTruthy();
  });

  it('mantiene la expansión si el listado no cambia', () => {
    const session = buildSession({ notes: 'uno dos tres cuatro' });
    const sessions = [session];
    const { rerender } = render(list(sessions));

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));
    rerender(list(sessions));

    expect(screen.getByRole('button', { name: 'Mostrar menos' })).toBeTruthy();
  });
});
