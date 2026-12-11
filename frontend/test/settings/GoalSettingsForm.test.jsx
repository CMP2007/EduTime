import { useRef, useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../src/api/ApiError.js';
import GoalSettingsForm from '../../src/settings/GoalSettingsForm.jsx';
import { buildSettings } from '../fixtures/contracts.js';

const { useSettingsMock } = vi.hoisted(() => ({
  useSettingsMock: vi.fn(),
}));

vi.mock('../../src/settings/useSettings.js', () => ({ useSettings: useSettingsMock }));

function mockSettings(overrides = {}) {
  const value = {
    settings: buildSettings(),
    loading: false,
    loaded: true,
    error: '',
    reload: vi.fn(),
    save: vi.fn(),
    ...overrides,
  };
  useSettingsMock.mockReturnValue(value);
  return value;
}

function Harness({ onSaved = vi.fn(), recovery = false, initialValues = null }) {
  const [open, setOpen] = useState(true);
  const triggerRef = useRef(null);

  return (
    <>
      <button ref={triggerRef} type="button" data-goal-settings-toggle>
        Ajustes
      </button>
      <GoalSettingsForm
        open={open}
        onClose={() => setOpen(false)}
        onSaved={onSaved}
        returnFocusRef={triggerRef}
        recovery={recovery}
        initialValues={initialValues}
      />
    </>
  );
}

function renderForm(props = {}) {
  return render(<Harness {...props} />);
}

function hoursInput() {
  return screen.getByRole('spinbutton', { name: /horas/i });
}

function minutesInput() {
  return screen.getByRole('spinbutton', { name: /minutos/i });
}

beforeEach(() => {
  useSettingsMock.mockReset();
});

describe('GoalSettingsForm · carga', () => {
  it('muestra «Cargando configuración…» hasta tener datos', () => {
    mockSettings({ settings: null, loading: true, loaded: false });

    renderForm();

    expect(screen.getByText('Cargando configuración…')).toBeTruthy();
    expect(screen.queryByRole('spinbutton', { name: /horas/i })).toBeNull();
  });

  it('muestra el error de carga y permite reintentar', () => {
    const value = mockSettings({ settings: null, loading: false, loaded: false, error: 'Configuración inválida' });

    renderForm();

    expect(screen.getByRole('alert').textContent).toBe('Configuración inválida');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(value.reload).toHaveBeenCalledTimes(1);
  });
});

describe('GoalSettingsForm · valores y validación', () => {
  it('precarga la configuración vigente y enfoca el primer campo', () => {
    mockSettings({
      settings: buildSettings({ goalMinutes: 240, quota: 2, fixedDays: [5] }),
    });

    renderForm();

    expect(hoursInput().value).toBe('4');
    expect(minutesInput().value).toBe('0');
    expect(screen.getByRole('spinbutton', { name: /cupo semanal/i }).value).toBe('2');
    expect(screen.getByRole('checkbox', { name: 'sábado' }).checked).toBe(true);
    expect(document.activeElement).toBe(hoursInput());
  });

  it('trata un campo vacío como 0 y exige una meta de al menos 15 minutos', () => {
    mockSettings();

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '' } });
    fireEvent.change(minutesInput(), { target: { value: '' } });

    expect(screen.getByText(/entre 15 y 1439 minutos/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(true);

    fireEvent.change(minutesInput(), { target: { value: '15' } });

    expect(screen.queryByText(/entre 15 y 1439 minutos/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(false);
  });

  it('rechaza horas fuera de 0–23 y minutos fuera de 0–59', () => {
    mockSettings();

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '24' } });
    expect(screen.getByText(/horas deben ser un número entero entre 0 y 23/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(true);

    fireEvent.change(hoursInput(), { target: { value: '0' } });
    fireEvent.change(minutesInput(), { target: { value: '60' } });
    expect(screen.getByText(/minutos deben ser un número entero entre 0 y 59/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(true);
  });

  it('rechaza decimales y valores negativos', () => {
    mockSettings();

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '1.5' } });
    expect(screen.getByText(/horas deben ser un número entero/)).toBeTruthy();

    fireEvent.change(hoursInput(), { target: { value: '-5' } });
    expect(screen.getByText(/horas deben ser un número entero/)).toBeTruthy();
  });

  it('acepta el mínimo de 15 minutos y el máximo de 1439', () => {
    mockSettings();

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '0' } });
    fireEvent.change(minutesInput(), { target: { value: '15' } });
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(false);

    fireEvent.change(hoursInput(), { target: { value: '23' } });
    fireEvent.change(minutesInput(), { target: { value: '59' } });
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(false);
  });

  it('muestra el aviso de salud desde 600 minutos y lo retira al bajar', () => {
    mockSettings();

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '9' } });
    fireEvent.change(minutesInput(), { target: { value: '59' } });
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.change(minutesInput(), { target: { value: '0' } });
    fireEvent.change(hoursInput(), { target: { value: '10' } });
    expect(screen.getByRole('status').textContent).toMatch(/10 h o más es muy exigente/);

    fireEvent.change(hoursInput(), { target: { value: '9' } });
    fireEvent.change(minutesInput(), { target: { value: '59' } });
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('GoalSettingsForm · días libres', () => {
  it('con cupo 0 deshabilita y desmarca los días fijos', () => {
    mockSettings({ settings: buildSettings({ quota: 2, fixedDays: [5] }) });

    renderForm();

    const saturday = screen.getByRole('checkbox', { name: 'sábado' });
    expect(saturday.checked).toBe(true);
    expect(saturday.disabled).toBe(false);

    fireEvent.change(screen.getByRole('spinbutton', { name: /cupo semanal/i }), {
      target: { value: '0' },
    });

    expect(saturday.checked).toBe(false);
    expect(saturday.disabled).toBe(true);
    expect(screen.getByText('Con cupo 0 no hay días libres fijos.')).toBeTruthy();
  });

  it('no permite guardar más días fijos que el cupo', () => {
    mockSettings({ settings: buildSettings({ quota: 1, fixedDays: [5] }) });

    renderForm();

    fireEvent.click(screen.getByRole('checkbox', { name: 'domingo' }));

    expect(screen.getByText(/No puedes fijar más días libres que el cupo/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(true);
  });
});

describe('GoalSettingsForm · guardado y cierre', () => {
  it('guarda la configuración normalizada y devuelve el foco', async () => {
    const value = mockSettings();
    value.save.mockResolvedValue(
      buildSettings({ goalMinutes: 240, quota: 2, fixedDays: [5, 6] }),
    );
    const onSaved = vi.fn();

    renderForm({ onSaved });

    fireEvent.change(hoursInput(), { target: { value: '4' } });
    fireEvent.change(minutesInput(), { target: { value: '0' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: /cupo semanal/i }), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'sábado' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'domingo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));

    expect(value.save).toHaveBeenCalledWith({
      goalMinutes: 240,
      quota: 2,
      fixedDays: [5, 6],
    });
    expect(screen.queryByRole('spinbutton', { name: /horas/i })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ajustes' }));
  });

  it('mantiene el formulario y los valores si el guardado falla', async () => {
    const value = mockSettings();
    value.save.mockRejectedValue(new ApiError('No se pudo guardar la configuración', 500));

    renderForm();

    fireEvent.change(hoursInput(), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('No se pudo guardar la configuración')).toBeTruthy();
    expect(hoursInput().value).toBe('4');
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(false);
  });

  it('cancela con el botón y devuelve el foco', () => {
    mockSettings();

    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('spinbutton', { name: /horas/i })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ajustes' }));
  });

  it('descarta con Escape y devuelve el foco', () => {
    mockSettings();

    renderForm();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('spinbutton', { name: /horas/i })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ajustes' }));
  });

  it('descarta al hacer clic fuera del formulario', async () => {
    mockSettings();

    render(
      <>
        <Harness />
        <button type="button">Fuera</button>
      </>,
    );

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Fuera' }));

    expect(screen.queryByRole('spinbutton', { name: /horas/i })).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ajustes' })),
    );
  });

  it('no descarta al hacer clic dentro del formulario', () => {
    mockSettings();

    renderForm();

    fireEvent.mouseDown(hoursInput());

    expect(screen.getByRole('spinbutton', { name: /horas/i })).toBeTruthy();
  });
});

describe('GoalSettingsForm · recuperación', () => {
  it('arranca con 180/0/[] sin esperar la carga', () => {
    mockSettings({ settings: null, loading: true, loaded: false, error: 'inválida' });

    renderForm({ recovery: true });

    expect(hoursInput().value).toBe('3');
    expect(minutesInput().value).toBe('0');
    expect(screen.getByRole('spinbutton', { name: /cupo semanal/i }).value).toBe('0');
    expect(screen.getByRole('button', { name: 'Guardar' }).disabled).toBe(false);
  });

  it('usa los valores iniciales que recibe en modo recuperación', () => {
    mockSettings({ settings: null, loading: true, loaded: false, error: 'inválida' });

    renderForm({
      recovery: true,
      initialValues: { goalMinutes: 120, quota: 1, fixedDays: [5] },
    });

    expect(hoursInput().value).toBe('2');
    expect(screen.getByRole('checkbox', { name: 'sábado' }).checked).toBe(true);
  });
});
