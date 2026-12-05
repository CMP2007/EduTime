import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataRefreshProvider } from '../../src/context/DataRefreshContext.jsx';
import LiveSessionStartForm from '../../src/live/LiveSessionStartForm.jsx';
import { buildTheme } from '../fixtures/contracts.js';

const { themesApiMock } = vi.hoisted(() => ({
  themesApiMock: { list: vi.fn(), create: vi.fn(), rename: vi.fn(), remove: vi.fn() },
}));

vi.mock('../../src/themes/themes.api.js', () => ({ themesApi: themesApiMock }));

const THEMES = [
  buildTheme({ id: 'theme-1', name: 'Matemáticas' }),
  buildTheme({ id: 'theme-2', name: 'Física' }),
];

function renderForm(props = {}) {
  const onClose = props.onClose ?? vi.fn();
  const onStart = props.onStart ?? vi.fn();

  render(
    <DataRefreshProvider>
      <LiveSessionStartForm open onClose={onClose} onStart={onStart} {...props} />
    </DataRefreshProvider>,
  );

  return { onClose, onStart };
}

async function renderReadyForm(props = {}) {
  const result = renderForm(props);
  await screen.findByLabelText('Temática');
  return result;
}

beforeEach(() => {
  themesApiMock.list.mockReset();
  themesApiMock.create.mockReset();
  themesApiMock.list.mockResolvedValue(THEMES);
});

describe('LiveSessionStartForm · apertura y validación', () => {
  it('muestra temática y observaciones, sin fecha ni duración', async () => {
    await renderReadyForm();

    expect(screen.getByRole('dialog', { name: 'Registrar clase en vivo' })).toBeTruthy();
    expect(screen.getByLabelText('Temática')).toBeTruthy();
    expect(screen.getByLabelText(/Observaciones/)).toBeTruthy();
    expect(screen.queryByLabelText('Fecha')).toBeNull();
    expect(screen.queryByText('Duración')).toBeNull();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeTruthy();
  });

  it('exige una temática y asocia el error al selector', async () => {
    const { onStart } = await renderReadyForm();

    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));

    const error = screen.getByRole('alert');
    expect(error.textContent).toBe('La temática es obligatoria.');
    expect(screen.getByLabelText('Temática').getAttribute('aria-describedby')).toBe(error.id);
    expect(screen.getByLabelText('Temática').getAttribute('aria-invalid')).toBe('true');
    expect(onStart).not.toHaveBeenCalled();
  });

  it('entrega la temática y la nota recortada al empezar', async () => {
    const { onStart } = await renderReadyForm();

    fireEvent.change(screen.getByLabelText('Temática'), { target: { value: 'theme-2' } });
    fireEvent.change(screen.getByLabelText(/Observaciones/), {
      target: { value: '  Integrales  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));

    expect(onStart).toHaveBeenCalledWith({ themeId: 'theme-2', notes: 'Integrales' });
  });
});

describe('LiveSessionStartForm · catálogo y alta inline', () => {
  it('desactiva Empezar sin temáticas y permite crear una', async () => {
    themesApiMock.list.mockResolvedValue([]);
    themesApiMock.create.mockResolvedValue(buildTheme({ id: 'theme-new', name: 'Química' }));

    await renderReadyForm();

    const start = screen.getByRole('button', { name: 'Empezar' });
    expect(start.disabled).toBe(true);
    expect(screen.getByText(/No hay temáticas/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Crear temática' }));
    fireEvent.change(screen.getByLabelText('Nombre de la nueva temática'), {
      target: { value: 'Química' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(screen.getByLabelText('Temática').value).toBe('theme-new'));
    expect(screen.getByRole('button', { name: 'Empezar' }).disabled).toBe(false);
  });

  it('muestra el error de carga, desactiva Empezar y permite reintentar', async () => {
    themesApiMock.list.mockRejectedValueOnce(new Error('No se pudo cargar el catálogo.'));
    themesApiMock.list.mockResolvedValueOnce(THEMES);

    await renderForm();

    expect(await screen.findByText('No se pudo cargar el catálogo.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Empezar' }).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Empezar' }).disabled).toBe(false));
  });
});

describe('LiveSessionStartForm · cancelación', () => {
  it('cancela sin iniciar cronómetro ni crear clase', async () => {
    const { onClose, onStart } = await renderReadyForm();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('avisa de las temáticas creadas antes de cerrar', async () => {
    themesApiMock.create.mockResolvedValue(buildTheme({ id: 'theme-new', name: 'Química' }));
    const { onClose } = await renderReadyForm();

    fireEvent.click(screen.getByRole('button', { name: 'Crear temática' }));
    fireEvent.change(screen.getByLabelText('Nombre de la nueva temática'), {
      target: { value: 'Química' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));
    await waitFor(() => expect(screen.queryByLabelText('Nombre de la nueva temática')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    const notice = await screen.findByRole('dialog', { name: 'Temáticas creadas' });
    expect(within(notice).getByText('Química')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(within(notice).getByRole('button', { name: 'Entendido' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
