import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App.jsx';
import { DataRefreshProvider } from '../../src/context/DataRefreshContext.jsx';
import { MAX_SECONDS } from '../../src/live/liveTimer.js';
import { STORAGE_KEY } from '../../src/live/liveTimerStorage.js';
import { MAX_NOTICE } from '../../src/live/useLiveTimer.js';
import { buildSession, buildStats, buildTheme } from '../fixtures/contracts.js';

const { sessionsApiMock, statsApiMock, themesApiMock } = vi.hoisted(() => ({
  sessionsApiMock: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
  statsApiMock: { get: vi.fn() },
  themesApiMock: { list: vi.fn(), create: vi.fn(), rename: vi.fn(), remove: vi.fn() },
}));

vi.mock('../../src/sessions/sessions.api.js', () => ({ sessionsApi: sessionsApiMock }));
vi.mock('../../src/stats/stats.api.js', () => ({ statsApi: statsApiMock }));
vi.mock('../../src/themes/themes.api.js', () => ({ themesApi: themesApiMock }));

const START = new Date('2026-12-03T10:00:00');

function renderApp() {
  return render(
    <DataRefreshProvider>
      <App />
    </DataRefreshProvider>,
  );
}

function card() {
  return screen.getByRole('region', { name: 'Cronómetro de clase en vivo' });
}

function clock() {
  return within(card()).getByRole('timer').textContent;
}

function expand() {
  fireEvent.click(within(card()).getByRole('button', { name: 'Expandir controles del cronómetro' }));
}

function advance(ms) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

async function startLive({ themeId = 'theme-1', notes = 'Nota de la clase' } = {}) {
  fireEvent.click(screen.getByRole('button', { name: 'Registrar clase en vivo' }));
  const dialog = await screen.findByRole('dialog', { name: 'Registrar clase en vivo' });
  fireEvent.change(await within(dialog).findByLabelText('Temática'), {
    target: { value: themeId },
  });
  fireEvent.change(within(dialog).getByLabelText(/Observaciones/), {
    target: { value: notes },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Empezar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

async function openFinalForm() {
  expand();
  fireEvent.click(within(card()).getByRole('button', { name: 'Finalizar' }));
  return screen.findByRole('dialog', { name: 'Finalizar clase' });
}

function seedTimer(overrides = {}) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 1,
      themeId: 'theme-1',
      notes: 'Nota guardada',
      startedOn: '2026-12-03',
      status: 'paused',
      accumulatedSeconds: 900,
      ...overrides,
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(START);
  window.localStorage.clear();

  sessionsApiMock.list.mockReset();
  sessionsApiMock.create.mockReset();
  sessionsApiMock.update.mockReset();
  sessionsApiMock.remove.mockReset();
  statsApiMock.get.mockReset();
  themesApiMock.list.mockReset();
  themesApiMock.create.mockReset();
  themesApiMock.rename.mockReset();
  themesApiMock.remove.mockReset();

  sessionsApiMock.list.mockResolvedValue([buildSession()]);
  statsApiMock.get.mockResolvedValue(buildStats());
  themesApiMock.list.mockResolvedValue([buildTheme({ id: 'theme-1', name: 'Matemáticas' })]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('App · cronómetro en vivo', () => {
  it('muestra «Registrar clase en vivo» en las tres pestañas', async () => {
    renderApp();
    expect(screen.getByRole('button', { name: 'Registrar clase en vivo' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    expect(screen.getByRole('button', { name: 'Registrar clase en vivo' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Estadísticas' }));
    expect(screen.getByRole('button', { name: 'Registrar clase en vivo' })).toBeTruthy();
  });

  it('inicia el cronómetro sin crear ninguna clase y cuenta cada segundo', async () => {
    renderApp();
    await startLive();

    expect(screen.queryByRole('button', { name: 'Registrar clase en vivo' })).toBeNull();
    expect(await within(card()).findByText('Matemáticas')).toBeTruthy();
    expect(clock()).toBe('00:00:00');
    expect(within(card()).getByText('En marcha')).toBeTruthy();
    expect(sessionsApiMock.create).not.toHaveBeenCalled();

    advance(1000);
    expect(clock()).toBe('00:00:01');
  });

  it('sigue contando y visible al cambiar de pestaña interna', async () => {
    renderApp();
    await startLive();
    advance(2000);

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));

    expect(within(card()).getByText('En marcha')).toBeTruthy();
    advance(1000);
    expect(clock()).toBe('00:00:03');
  });

  it('al cambiar de pestaña con el formulario final abierto lo cierra y reanuda el estado anterior', async () => {
    renderApp();
    await startLive();
    advance(900000);
    await openFinalForm();
    expect(within(card()).getByText('En pausa')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Finalizar clase' })).toBeNull(),
    );
    expect(within(card()).getByText('En marcha')).toBeTruthy();
    advance(1000);
    expect(clock()).toBe('00:15:01');
  });

  it('al cambiar de pestaña con la confirmación de descarte abierta la cierra y mantiene la pausa', async () => {
    renderApp();
    await startLive();
    advance(60000);
    expand();
    fireEvent.click(within(card()).getByRole('button', { name: 'Pausar' }));
    fireEvent.click(within(card()).getByRole('button', { name: 'Descartar' }));
    await screen.findByRole('dialog', { name: 'Descartar la clase en vivo' });
    expect(within(card()).getByText('En pausa')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Estadísticas' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Descartar la clase en vivo' })).toBeNull(),
    );
    expect(within(card()).getByText('En pausa')).toBeTruthy();
    advance(5000);
    expect(clock()).toBe('00:01:00');
  });

  it('con 14:29 avisa y no abre el formulario; con 14:30 lo abre con la duración fija', async () => {
    renderApp();
    await startLive();
    advance(869000);

    expand();
    fireEvent.click(within(card()).getByRole('button', { name: 'Finalizar' }));

    expect(screen.getByText('La clase debe durar al menos 15 minutos.')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Finalizar clase' })).toBeNull();
    expect(within(card()).getByText('En marcha')).toBeTruthy();

    advance(1000);
    fireEvent.click(within(card()).getByRole('button', { name: 'Finalizar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Finalizar clase' });
    expect(within(dialog).getByText('15m')).toBeTruthy();
    expect(within(dialog).getByLabelText('Temática').value).toBe('theme-1');
    expect(within(dialog).getByLabelText('Fecha').value).toBe('2026-12-03');
    expect(within(dialog).getByLabelText(/Observaciones/).value).toBe('Nota de la clase');
    expect(within(dialog).queryByRole('spinbutton')).toBeNull();
    expect(sessionsApiMock.create).not.toHaveBeenCalled();
  });

  it('guarda la clase medida, elimina la tarjeta y devuelve el foco al botón de inicio', async () => {
    sessionsApiMock.create.mockResolvedValue(buildSession({ id: 'session-new' }));
    renderApp();
    await startLive();
    advance(900000);
    const dialog = await openFinalForm();

    fireEvent.change(within(dialog).getByLabelText(/Observaciones/), {
      target: { value: '  Nota corregida  ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(sessionsApiMock.create).toHaveBeenCalledWith({
        themeId: 'theme-1',
        date: '2026-12-03',
        hours: 0,
        minutes: 15,
        notes: 'Nota corregida',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('region', { name: 'Cronómetro de clase en vivo' })).toBeNull();

    const startButton = screen.getByRole('button', { name: 'Registrar clase en vivo' });
    await waitFor(() => expect(document.activeElement).toBe(startButton));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('cancelar el formulario final conserva el tiempo y reanuda si estaba en marcha', async () => {
    renderApp();
    await startLive();
    advance(900000);
    const dialog = await openFinalForm();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(card()).getByText('En marcha')).toBeTruthy();
    expect(clock()).toBe('00:15:00');
    expect(sessionsApiMock.create).not.toHaveBeenCalled();
  });

  it('descartar pide confirmación, restaura al cancelar y elimina al confirmar', async () => {
    renderApp();
    await startLive();
    advance(60000);
    expand();
    fireEvent.click(within(card()).getByRole('button', { name: 'Descartar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Descartar la clase en vivo' });
    expect(within(dialog).getByText(/Se perderá el tiempo registrado/)).toBeTruthy();
    expect(within(card()).getByText('En pausa')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Seguir con la clase' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(card()).getByText('En marcha')).toBeTruthy();

    fireEvent.click(within(card()).getByRole('button', { name: 'Descartar' }));
    const confirm = await screen.findByRole('dialog', { name: 'Descartar la clase en vivo' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Descartar' }));

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Cronómetro de clase en vivo' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Registrar clase en vivo' })).toBeTruthy();
    expect(sessionsApiMock.create).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('restaura un cronómetro guardado en pausa con el aviso y sin contar', async () => {
    seedTimer({ status: 'running', accumulatedSeconds: 90 });

    renderApp();

    expect(await screen.findByText(/El cronómetro se ha restaurado en pausa/)).toBeTruthy();
    expect(within(card()).getByText('En pausa')).toBeTruthy();
    expect(clock()).toBe('00:01:30');
    expect(
      within(card()).getByRole('button', { name: 'Contraer controles del cronómetro' }),
    ).toBeTruthy();

    advance(5000);
    expect(clock()).toBe('00:01:30');
    expect(sessionsApiMock.create).not.toHaveBeenCalled();
  });

  it('el aviso de restauración desaparece al pulsar Continuar y vuelve a contar', async () => {
    seedTimer({ status: 'running', accumulatedSeconds: 90 });

    renderApp();
    expect(await screen.findByText(/El cronómetro se ha restaurado en pausa/)).toBeTruthy();

    fireEvent.click(within(card()).getByRole('button', { name: 'Continuar' }));

    expect(screen.queryByText(/El cronómetro se ha restaurado en pausa/)).toBeNull();
    expect(within(card()).getByText('En marcha')).toBeTruthy();

    advance(1000);
    expect(clock()).toBe('00:01:31');
  });

  it('restaura el máximo detenido, con aviso y la tarjeta expandida', async () => {
    seedTimer({ status: 'paused', accumulatedSeconds: MAX_SECONDS });

    renderApp();

    expect(await screen.findByText(MAX_NOTICE)).toBeTruthy();
    expect(within(card()).getByText('Detenido en 23:59')).toBeTruthy();
    expect(
      within(card())
        .getByRole('button', { name: 'Contraer controles del cronómetro' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
    expect(within(card()).queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('al recargar con el formulario final abierto no lo reabre y vuelve en pausa', async () => {
    const view = renderApp();
    await startLive();
    advance(900000);
    await openFinalForm();

    view.unmount();
    renderApp();

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Finalizar clase' })).toBeNull(),
    );
    expect(within(card()).getByText('En pausa')).toBeTruthy();
    expect(clock()).toBe('00:15:00');
    expect(sessionsApiMock.create).not.toHaveBeenCalled();
  });

  it('con la temática eliminada avisa y exige elegir otra antes de guardar', async () => {
    seedTimer({ themeId: 'theme-gone', accumulatedSeconds: 900 });
    sessionsApiMock.create.mockResolvedValue(buildSession({ id: 'session-new' }));

    renderApp();

    expect(await screen.findByText('Temática eliminada')).toBeTruthy();
    expect(screen.getByText(/La temática de esta clase ya no existe/)).toBeTruthy();

    const dialog = await openFinalForm();
    await within(dialog).findByLabelText('Temática');
    expect(
      within(dialog).getByText('La temática de esta clase ya no existe. Elige otra.'),
    ).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(
      within(dialog).getByText('La temática seleccionada ya no existe. Elige otra.'),
    ).toBeTruthy();
    expect(sessionsApiMock.create).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText('Temática'), {
      target: { value: 'theme-1' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(sessionsApiMock.create).toHaveBeenCalledWith(
        expect.objectContaining({ themeId: 'theme-1', minutes: 15 }),
      ),
    );
  });

  it('actualiza el título de la tarjeta al renombrar la temática', async () => {
    themesApiMock.rename.mockImplementation(async (id, name) => {
      themesApiMock.list.mockResolvedValue([buildTheme({ id, name })]);
      return buildTheme({ id, name });
    });

    renderApp();
    await startLive();
    expect(within(card()).getByText('Matemáticas')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Temáticas' }));
    const dialog = await screen.findByRole('dialog', { name: 'Temáticas' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Renombrar' }));
    fireEvent.change(within(dialog).getByLabelText('Nuevo nombre'), {
      target: { value: 'Física' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(within(card()).getByText('Física')).toBeTruthy());
    expect(themesApiMock.rename).toHaveBeenCalledWith('theme-1', 'Física');
  });

  it('abrir el formulario manual o el gestor de temáticas no pausa el cronómetro', async () => {
    renderApp();
    await startLive();
    advance(5000);

    fireEvent.click(screen.getByRole('button', { name: '+ Nueva clase' }));
    expect(within(card()).getByText('En marcha')).toBeTruthy();
    advance(2000);
    expect(clock()).toBe('00:00:07');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    fireEvent.click(screen.getByRole('button', { name: 'Temáticas' }));
    expect(within(card()).getByText('En marcha')).toBeTruthy();
    advance(1000);
    expect(clock()).toBe('00:00:08');
  });
});
