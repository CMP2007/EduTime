import { useRef, useState } from 'react';
import Card from '../components/Card.jsx';
import GoalSettingsForm from '../settings/GoalSettingsForm.jsx';
import { formatMinutes, GOAL_MINUTES, goalProgress } from '../utils/time.js';

/** Tarjeta «Meta de hoy» con la rueda de ajustes y el formulario en línea. */
function GoalTodayCard({ today, selected, recovery = false, recoveryMessage = '' }) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const minutes = today?.minutes ?? 0;
  const goalMinutes = today?.goalMinutes ?? GOAL_MINUTES;
  const met = Boolean(today?.goalMet);
  const restDay = Boolean(today?.restDay);
  const progress = goalProgress(minutes, goalMinutes);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (!next) toggleRef.current?.focus();
  }

  return (
    <Card
      className="card--center goal-card"
      title={selected ? 'Meta del día' : 'Meta de hoy'}
      description={recovery ? 'Configuración no válida' : `Objetivo: ${formatMinutes(goalMinutes)}`}
    >
      <div className="goal-card__top">
        <button
          ref={toggleRef}
          type="button"
          className="button button--ghost goal-card__settings"
          data-goal-settings-toggle
          aria-label="Cambiar meta y días libres"
          aria-expanded={open}
          onClick={handleToggle}
        >
          <span aria-hidden="true">⚙</span>
        </button>
      </div>

      {recovery ? (
        <div className="goal-card__recovery">
          <p className="error">
            {recoveryMessage || 'La configuración guardada no es válida.'}
          </p>
          <p className="metric__hint">
            Guarda una configuración válida para sustituir la actual.
          </p>
        </div>
      ) : (
        <>
          <div className="metric">
            <span className="metric__value">{formatMinutes(minutes)}</span>
            {!met && <span className="metric__unit">de {formatMinutes(goalMinutes)}</span>}
          </div>

          {met && (
            <p className="goal-status">
              <span className="check-round" aria-hidden="true">
                ✓
              </span>
              {restDay ? 'Día libre con meta cumplida' : '¡Meta cumplida!'}
            </p>
          )}

          {restDay && !met && <p className="goal-rest">Día libre</p>}

          <div
            className="progress"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`progress__bar ${met ? 'progress__bar--done' : ''}`}
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="metric__hint">{progress}% de la meta</p>
        </>
      )}

      {open && (
        <>
          {recovery && (
            <p className="goal-settings__warning" role="status">
              Al guardar, se sustituirá la configuración no válida por la que indiques.
            </p>
          )}
          <GoalSettingsForm
            open={open}
            onClose={() => setOpen(false)}
            returnFocusRef={toggleRef}
            recovery={recovery}
          />
        </>
      )}
    </Card>
  );
}

export default GoalTodayCard;
