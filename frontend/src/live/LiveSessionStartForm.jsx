import { useEffect, useId, useState } from 'react';
import { NOTES_MAX } from 'domain-constants';
import Modal from '../components/Modal.jsx';
import CreatedThemesNotice from '../themes/CreatedThemesNotice.jsx';
import ThemeSelect from '../themes/ThemeSelect.jsx';
import { useThemes } from '../themes/useThemes.js';

/**
 * Formulario para empezar una clase en vivo: solo temática y nota opcional.
 * No pide fecha ni duración porque las pone el cronómetro.
 */
function LiveSessionStartForm({ open, onClose, onStart }) {
  const {
    themes,
    loaded,
    error: themesError,
    reload,
    createTheme,
  } = useThemes({ enabled: open });
  const [themeId, setThemeId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [createdThemes, setCreatedThemes] = useState([]);
  const [showNotice, setShowNotice] = useState(false);
  const errorId = useId();

  useEffect(() => {
    if (open) {
      setThemeId('');
      setNotes('');
      setError('');
      setCreatedThemes([]);
      setShowNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const waitingForThemes = !loaded && !themesError;
  const startDisabled = Boolean(themesError) || themes.length === 0;

  async function handleCreateTheme(name) {
    const created = await createTheme(name);
    setCreatedThemes((current) => [...current, created.name]);
    return created;
  }

  function requestClose() {
    if (createdThemes.length > 0) {
      setShowNotice(true);
      return;
    }
    onClose();
  }

  function closeNoticeAndForm() {
    setShowNotice(false);
    onClose();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!themeId) {
      setError('La temática es obligatoria.');
      return;
    }

    setError('');
    onStart({ themeId, notes: notes.trim() });
  }

  return (
    <>
      <Modal title="Registrar clase en vivo" onClose={requestClose} labelledBy="live-start-title">
        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="live-start-theme">Temática</label>

            {waitingForThemes && <p className="muted">Cargando temáticas…</p>}

            {themesError && (
              <div className="session-form__themes-error">
                <p className="error" role="alert">{themesError}</p>
                <button type="button" className="button button--ghost" onClick={reload}>
                  Reintentar
                </button>
              </div>
            )}

            <ThemeSelect
              id="live-start-theme"
              themes={themes}
              value={themeId}
              onChange={(nextThemeId) => {
                setThemeId(nextThemeId);
                if (error) setError('');
              }}
              allowCreate={!themesError}
              onCreate={handleCreateTheme}
              describedBy={error ? errorId : undefined}
              invalid={Boolean(error)}
              disabled={Boolean(themesError)}
            />

            {!waitingForThemes && !themesError && themes.length === 0 && (
              <p className="muted">No hay temáticas. Crea una con el botón «+».</p>
            )}
          </div>

          <label className="field">
            <span className="field__label">
              Observaciones <span className="muted">(opcional, {NOTES_MAX} máx.)</span>
            </span>
            <textarea
              className="control control--textarea"
              rows={2}
              maxLength={NOTES_MAX}
              value={notes}
              placeholder="Notas de la clase…"
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>

          {error && <p className="error" role="alert" id={errorId}>{error}</p>}

          <div className="modal__actions">
            <button type="button" className="button button--ghost" onClick={requestClose}>
              Cancelar
            </button>
            <button type="submit" className="button button--primary" disabled={startDisabled}>
              Empezar
            </button>
          </div>
        </form>
      </Modal>

      {showNotice && (
        <CreatedThemesNotice names={createdThemes} onClose={closeNoticeAndForm} />
      )}
    </>
  );
}

export default LiveSessionStartForm;
