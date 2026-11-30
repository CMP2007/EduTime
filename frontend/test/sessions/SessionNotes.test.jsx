import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SessionNotes from '../../src/sessions/SessionNotes.jsx';

const { layout } = vi.hoisted(() => ({
  layout: {
    availableWidth: 100,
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

function renderNote(notes, listVersion = 1) {
  return render(<SessionNotes notes={notes} listVersion={listVersion} />);
}

function noteText(container) {
  return container.querySelector('.session__notes-text');
}

beforeEach(() => {
  layout.availableWidth = 100;
});

describe('SessionNotes · vista reducida (RF-10, RF-15 y RF-19)', () => {
  it('reduce la nota larga y muestra «Mostrar más»', () => {
    layout.availableWidth = 20;
    const { container } = renderNote('Primera parte de una nota larga');

    expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeTruthy();
    expect(container.querySelector('.session__notes--collapsible')).toBeTruthy();
    expect(container.textContent).toContain('Primera parte de una');
    expect(container.textContent).not.toContain('nota larga');
  });

  it('sustituye los saltos de línea por espacios en la vista reducida', () => {
    layout.availableWidth = 12;
    const { container } = renderNote('Primera línea\nSegunda línea');

    expect(noteText(container).textContent).not.toContain('\n');
    expect(noteText(container).textContent).toBe('Primera');
  });

  it('anuncia solo la parte visible de la nota reducida', () => {
    layout.availableWidth = 10;
    renderNote('uno dos tres cuatro');

    expect(screen.queryByText(/tres/)).toBeNull();
    expect(screen.queryByText(/cuatro/)).toBeNull();
  });
});

describe('SessionNotes · nota completa (RF-11)', () => {
  it('muestra la nota entera y sin control cuando cabe', () => {
    layout.availableWidth = 1000;
    const { container } = renderNote('Nota corta');

    expect(screen.queryByRole('button')).toBeNull();
    expect(container.textContent).toBe('Nota corta');
  });

  it('la muestra completa cuando cabe justo en el ancho disponible', () => {
    layout.availableWidth = 7;
    renderNote('uno dos');

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('uno dos')).toBeTruthy();
  });
});

describe('SessionNotes · nota vacía (RF-12)', () => {
  it.each(['', '   ', '\n\t ', undefined])('no pinta nada con la nota %o', (notes) => {
    layout.availableWidth = 1000;
    const { container } = renderNote(notes);

    expect(container.firstChild).toBeNull();
  });
});

describe('SessionNotes · expandir y reducir (RF-13, RF-14, RF-16 y RF-21)', () => {
  it('expande al pulsar «Mostrar más» y conserva el foco', () => {
    layout.availableWidth = 10;
    renderNote('uno dos tres cuatro');
    const button = screen.getByRole('button', { name: 'Mostrar más' });
    button.focus();

    fireEvent.click(button);

    const expanded = screen.getByRole('button', { name: 'Mostrar menos' });
    expect(expanded.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/cuatro/)).toBeTruthy();
    expect(document.activeElement).toBe(expanded);
  });

  it('expande al pulsar la línea de la nota', () => {
    layout.availableWidth = 10;
    const { container } = renderNote('uno dos tres cuatro');

    fireEvent.click(noteText(container));

    expect(screen.getByRole('button', { name: 'Mostrar menos' })).toBeTruthy();
    expect(container.textContent).toContain('cuatro');
  });

  it('vuelve a la vista reducida al pulsar «Mostrar menos»', () => {
    layout.availableWidth = 10;
    const { container } = renderNote('uno dos tres cuatro');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menos' }));

    expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeTruthy();
    expect(container.textContent).not.toContain('cuatro');
  });

  it('conserva los saltos de línea en la vista expandida', () => {
    layout.availableWidth = 12;
    const { container } = renderNote('Primera línea\nSegunda línea');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    expect(noteText(container).textContent).toContain('\n');
    expect(noteText(container).textContent).toContain('Segunda línea');
  });

  it('expande cada nota de forma independiente', () => {
    layout.availableWidth = 10;
    render(
      <>
        <SessionNotes notes="uno dos tres" listVersion={1} />
        <SessionNotes notes="cuatro cinco seis" listVersion={1} />
      </>,
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Mostrar más' })[0]);

    expect(screen.getAllByRole('button', { name: 'Mostrar menos' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Mostrar más' })).toHaveLength(1);
  });
});

describe('SessionNotes · cambios de ancho y de datos (RF-17, RF-18 y RF-23)', () => {
  it('vuelve a la nota completa cuando el ancho crece, aunque estuviera expandida', () => {
    layout.availableWidth = 10;
    const { rerender } = renderNote('uno dos tres');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    layout.availableWidth = 1000;
    rerender(<SessionNotes notes="uno dos tres" listVersion={1} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('uno dos tres')).toBeTruthy();
  });

  it('mantiene la expansión si vuelve a no caber', () => {
    layout.availableWidth = 10;
    const { rerender } = renderNote('uno dos tres');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    layout.availableWidth = 1000;
    rerender(<SessionNotes notes="uno dos tres" listVersion={1} />);
    layout.availableWidth = 10;
    rerender(<SessionNotes notes="uno dos tres" listVersion={1} />);

    expect(screen.getByRole('button', { name: 'Mostrar menos' })).toBeTruthy();
  });

  it('vuelve a la vista reducida cuando cambia la versión del listado', () => {
    layout.availableWidth = 10;
    const { rerender } = renderNote('uno dos tres', 1);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    rerender(<SessionNotes notes="uno dos tres" listVersion={2} />);

    expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeTruthy();
  });

  it('pasa el foco a la nota si el control desaparece mientras lo tenía', () => {
    layout.availableWidth = 10;
    const { rerender } = renderNote('uno dos tres');
    screen.getByRole('button', { name: 'Mostrar más' }).focus();

    layout.availableWidth = 1000;
    rerender(<SessionNotes notes="uno dos tres" listVersion={1} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(document.activeElement).toBe(screen.getByText('uno dos tres'));
  });
});

describe('SessionNotes · selección de texto (RF-25)', () => {
  it('no alterna la vista si hay una selección activa', () => {
    layout.availableWidth = 10;
    const { container } = renderNote('uno dos tres');
    const selection = vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'uno' });

    fireEvent.click(noteText(container));

    expect(screen.getByRole('button', { name: 'Mostrar más' })).toBeTruthy();
    selection.mockRestore();
  });
});

describe('SessionNotes · palabra larga sin espacios', () => {
  it('reduce por carácter y expande el texto completo', () => {
    layout.availableWidth = 10;
    const { container } = renderNote('https://ejemplo.com/ruta/larga');

    expect(noteText(container).textContent).toBe('https://ej');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));

    expect(noteText(container).textContent).toBe('https://ejemplo.com/ruta/larga');
  });
});
