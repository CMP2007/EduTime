import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DataRefreshProvider } from '../../src/context/DataRefreshContext.jsx';
import StatsDashboard from '../../src/stats/StatsDashboard.jsx';
import { buildStats } from '../fixtures/contracts.js';

const { statsApiMock, todayStringMock } = vi.hoisted(() => ({
  statsApiMock: { get: vi.fn() },
  todayStringMock: vi.fn(() => '2026-10-10'),
}));

vi.mock('../../src/stats/stats.api.js', () => ({ statsApi: statsApiMock }));

vi.mock('../../src/utils/date.js', async (importOriginal) => {
  const actual = await importOriginal();

  return { ...actual, todayString: todayStringMock };
});

const CLAMP_NOTICE =
  'El rango solicitado se ha recortado a los límites admitidos (1990-01-01 – 9999-12-31).';

beforeEach(() => {
  statsApiMock.get.mockReset();
  todayStringMock.mockReturnValue('2026-10-10');
});

function renderDashboard() {
  return render(
    <DataRefreshProvider>
      <StatsDashboard />
    </DataRefreshProvider>,
  );
}

describe('StatsDashboard · aviso de recorte (RF-11)', () => {
  it('muestra el aviso con role="status" y el texto exacto', async () => {
    statsApiMock.get.mockResolvedValue(buildStats({ notice: CLAMP_NOTICE }));

    renderDashboard();

    const notice = await screen.findByRole('status');
    expect(notice.textContent).toBe(CLAMP_NOTICE);
    expect(screen.getByText('Meta de hoy')).toBeTruthy();
  });

  it('no muestra aviso cuando notice es null', async () => {
    statsApiMock.get.mockResolvedValue(buildStats({ notice: null }));

    renderDashboard();

    expect(await screen.findByText('Meta de hoy')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('StatsDashboard · fecha de referencia', () => {
  it('permite elegir la fecha que enfoca las tarjetas', async () => {
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const input = await screen.findByLabelText('Fecha de referencia');
    expect(input.closest('.period-filter').classList.contains('period-filter--end')).toBe(true);
    fireEvent.change(input, { target: { value: '2026-10-15' } });

    await waitFor(() =>
      expect(statsApiMock.get).toHaveBeenLastCalledWith(
        expect.objectContaining({ date: '2026-10-15' }),
      ),
    );
    expect(input.value).toBe('2026-10-15');
    expect(screen.getByText(/Mostrando datos del/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeTruthy();
  });
});

describe('StatsDashboard · rango del calendario', () => {
  it('ofrece 2 semanas entre Semana y Mes, y pide el heatmap 2w al elegirlo', async () => {
    todayStringMock.mockReturnValue('2026-10-15');
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const select = await screen.findByLabelText('Rango');
    expect([...select.options].map((option) => option.textContent)).toEqual([
      'Semana',
      '2 semanas',
      'Mes',
      '3 meses',
      '6 meses',
      'Últimos 12 meses',
      'Año natural (ene–dic)',
    ]);

    fireEvent.change(select, { target: { value: '2w' } });

    await waitFor(() =>
      expect(statsApiMock.get).toHaveBeenLastCalledWith(
        expect.objectContaining({ heatmap: '2w', heatmapDate: '2026-10-15' }),
      ),
    );
  });

  it('resalta el día actual que devuelve el heatmap', async () => {
    todayStringMock.mockReturnValue('2026-10-15');
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const todayCell = await waitFor(() => {
      const cell = document.querySelector('.heatmap__cell--today');
      expect(cell).toBeTruthy();
      return cell;
    });

    expect(todayCell.getAttribute('aria-current')).toBe('date');
    expect(todayCell.getAttribute('title')).toContain('15 oct 2026');
  });
});

describe('StatsDashboard · rango recordado', () => {
  it('arranca con el rango guardado y lo pide a la API', async () => {
    window.localStorage.setItem('studytrack.period.home.v1', 'month');
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const select = await screen.findByLabelText('Rango');
    expect(select.value).toBe('month');
    await waitFor(() =>
      expect(statsApiMock.get).toHaveBeenLastCalledWith(
        expect.objectContaining({ heatmap: 'month' }),
      ),
    );
  });

  it('guarda el rango al cambiarlo sin tocar el de Estadísticas', async () => {
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const select = await screen.findByLabelText('Rango');
    fireEvent.change(select, { target: { value: '3m' } });

    expect(window.localStorage.getItem('studytrack.period.home.v1')).toBe('3m');
    expect(window.localStorage.getItem('studytrack.period.stats.v1')).toBe(null);
  });

  it('ignora un día suelto guardado para Inicio', async () => {
    window.localStorage.setItem('studytrack.period.home.v1', 'day');
    statsApiMock.get.mockResolvedValue(buildStats());

    renderDashboard();

    const select = await screen.findByLabelText('Rango');
    expect(select.value).toBe('week');
  });
});
