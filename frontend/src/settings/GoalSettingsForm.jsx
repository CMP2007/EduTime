import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  GOAL_MINUTES,
  HEALTH_WARNING_MINUTES,
  HOURS_MAX,
  MINUTES_MAX,
  REST_QUOTA_MAX,
} from 'domain-constants';
import { validateSettingsInput } from 'domain-settings';
import { WEEKDAY_NAMES } from './restDayLabels.js';
import { useSettings } from './useSettings.js';
import { splitDuration } from '../utils/time.js';

const DEFAULT_VALUES = { goalMinutes: GOAL_MINUTES, quota: 0, fixedDays: [] };

function emptyForm() {
  return { hours: '', minutes: '', quota: '0', fixedDays: [] };
}

function toForm(settings) {
  const { hours, minutes } = splitDuration(settings.goalMinutes);
  return {
    hours: String(hours),
    minutes: String(minutes),
    quota: String(settings.quota),
    fixedDays: [...settings.fixedDays].sort((a, b) => a - b),
  };
}

/** Campo vacío vale 0; un valor no entero o negativo se marca como inválido. */
function parseField(value) {
  const text = String(value ?? '').trim();
  if (text === '') return 0;
  if (!/^\d+$/.test(text)) return null;
  return Number(text);
}

/** Valida en vivo y devuelve errores por campo y el total de minutos. */
function validateForm(form) {
  const errors = {};
  const hours = parseField(form.hours);
  const minutes = parseField(form.minutes);
  const quota = parseField(form.quota);

  if (hours === null || hours > HOURS_MAX) {
    errors.hours = `Las horas deben ser un número entero entre 0 y ${HOURS_MAX}.`;
  }
  if (minutes === null || minutes > MINUTES_MAX) {
    errors.minutes = `Los minutos deben ser un número entero entre 0 y ${MINUTES_MAX}.`;
  }

  const goalMinutes = (hours ?? 0) * 60 + (minutes ?? 0);
  const domainErrors = validateSettingsInput({
    goalMinutes,
    quota: quota ?? Number.NaN,
    fixedDays: form.fixedDays,
  });

  for (const error of domainErrors) {
    if (error.field === 'goalMinutes') {
      if (!errors.hours && !errors.minutes) errors.minutes = error.message;
    } else if (!errors[error.field]) {
      errors[error.field] = error.message;
    }
  }

  return { errors, goalMinutes, quota };
}

/**
 * Formulario en línea de la meta diaria, el cupo semanal y los días fijos.
 *
 * Carga la configuración al abrir (salvo en modo recuperación, donde arranca con
 * valores válidos), valida en vivo con las reglas compartidas y mantiene los
 * valores si el guardado falla. Escape y clic fuera descartan y devuelven el foco.
 */
function GoalSettingsForm({
  open,
  onClose,
  onSaved,
  returnFocusRef = null,
  recovery = false,
  initialValues = null,
}) {
  const { settings, loading, loaded, error: loadError, reload, save } = useSettings({
    enabled: open && !recovery,
  });
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const formRef = useRef(null);
  const hoursRef = useRef(null);
  const hoursErrorId = useId();
  const minutesErrorId = useId();
  const quotaErrorId = useId();
  const fixedErrorId = useId();

  const { errors, goalMinutes, quota } = validateForm(form);
  const hasErrors = Object.keys(errors).length > 0;
  const showWarning = goalMinutes >= HEALTH_WARNING_MINUTES;

  const closeAndFocus = useCallback(() => {
    onClose?.();
    returnFocusRef?.current?.focus();
    // Un clic fuera puede mover el foco después del `mousedown`; se devuelve al
    // control de ajustes en cuanto termina el evento.
    queueMicrotask(() => returnFocusRef?.current?.focus());
  }, [onClose, returnFocusRef]);

  const requestClose = useCallback(() => {
    if (saving) return;
    closeAndFocus();
  }, [saving, closeAndFocus]);

  // Al abrir se reinicia el formulario con la configuración vigente. En modo
  // recuperación se usan los valores válidos que entrega el contenedor.
  useEffect(() => {
    if (!open) {
      setForm(emptyForm());
      setSaveError('');
      return;
    }

    if (recovery) {
      setForm(toForm(initialValues ?? DEFAULT_VALUES));
      setSaveError('');
      return;
    }

    if (loaded && settings) {
      setForm(toForm(settings));
      setSaveError('');
    }
  }, [open, recovery, loaded, settings, initialValues]);

  useEffect(() => {
    if (!open) return;
    if (recovery || loaded) hoursRef.current?.focus();
  }, [open, recovery, loaded]);

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      if (formRef.current?.contains(target)) return;
      if (target?.closest?.('[data-goal-settings-toggle]')) return;
      requestClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open, requestClose]);

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      // Sin cupo no hay días fijos: al bajar el cupo a 0 se desmarcan.
      if (field === 'quota' && parseField(value) === 0) next.fixedDays = [];
      return next;
    });
  }

  function toggleFixedDay(day) {
    setForm((current) => ({
      ...current,
      fixedDays: current.fixedDays.includes(day)
        ? current.fixedDays.filter((item) => item !== day)
        : [...current.fixedDays, day].sort((a, b) => a - b),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (hasErrors || saving) return;

    setSaving(true);
    setSaveError('');
    try {
      const saved = await save({
        goalMinutes,
        quota: quota ?? 0,
        fixedDays: [...form.fixedDays].sort((a, b) => a - b),
      });
      onSaved?.(saved);
      closeAndFocus();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  if (!recovery && !loaded && !loadError) {
    return <p className="muted">Cargando configuración…</p>;
  }

  if (!recovery && loadError && !loaded) {
    return (
      <div className="goal-settings__load-error">
        <p className="error" role="alert">{loadError}</p>
        <button type="button" className="button button--ghost" onClick={reload} disabled={loading}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <form className="form-grid" ref={formRef} onSubmit={handleSubmit} noValidate>
      <fieldset className="field duration">
        <legend className="field__label">Meta diaria</legend>
        <div className="duration__inputs">
          <label className="duration__item">
            <input
              className="control"
              ref={hoursRef}
              type="number"
              min="0"
              max={HOURS_MAX}
              placeholder="0"
              value={form.hours}
              onChange={(event) => update('hours', event.target.value)}
              aria-invalid={errors.hours ? 'true' : undefined}
              aria-describedby={errors.hours ? hoursErrorId : undefined}
            />
            <span>horas</span>
          </label>
          <label className="duration__item">
            <input
              className="control"
              type="number"
              min="0"
              max={MINUTES_MAX}
              placeholder="0"
              value={form.minutes}
              onChange={(event) => update('minutes', event.target.value)}
              aria-invalid={errors.minutes ? 'true' : undefined}
              aria-describedby={errors.minutes ? minutesErrorId : undefined}
            />
            <span>minutos</span>
          </label>
        </div>
        {errors.hours && (
          <p className="error" role="alert" id={hoursErrorId}>{errors.hours}</p>
        )}
        {errors.minutes && (
          <p className="error" role="alert" id={minutesErrorId}>{errors.minutes}</p>
        )}
      </fieldset>

      <label className="field">
        <span className="field__label">Cupo semanal de días libres</span>
        <input
          className="control"
          type="number"
          min="0"
          max={REST_QUOTA_MAX}
          value={form.quota}
          onChange={(event) => update('quota', event.target.value)}
          aria-invalid={errors.quota ? 'true' : undefined}
          aria-describedby={errors.quota ? quotaErrorId : undefined}
        />
        {errors.quota && (
          <p className="error" role="alert" id={quotaErrorId}>{errors.quota}</p>
        )}
      </label>

      <fieldset
        className="field goal-settings__days"
        aria-describedby={errors.fixedDays ? fixedErrorId : undefined}
      >
        <legend className="field__label">Días libres fijos</legend>
        <div className="goal-settings__day-options">
          {WEEKDAY_NAMES.map((name, day) => (
            <label className="goal-settings__day" key={name}>
              <input
                className="control control--checkbox"
                type="checkbox"
                checked={form.fixedDays.includes(day)}
                onChange={() => toggleFixedDay(day)}
                disabled={quota === 0}
              />
              <span>{name}</span>
            </label>
          ))}
        </div>
        {quota === 0 && (
          <p className="muted">Con cupo 0 no hay días libres fijos.</p>
        )}
        {errors.fixedDays && (
          <p className="error" role="alert" id={fixedErrorId}>{errors.fixedDays}</p>
        )}
      </fieldset>

      {showWarning && (
        <p className="goal-settings__warning" role="status">
          Una meta de {HEALTH_WARNING_MINUTES / 60} h o más es muy exigente.
          Mantener horarios así durante periodos largos puede ser perjudicial para la salud.
        </p>
      )}

      {saveError && <p className="error" role="alert">{saveError}</p>}

      <div className="modal__actions">
        <button type="button" className="button button--ghost" onClick={requestClose} disabled={saving}>
          Cancelar
        </button>
        <button type="submit" className="button button--primary" disabled={saving || hasErrors}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}

export default GoalSettingsForm;
