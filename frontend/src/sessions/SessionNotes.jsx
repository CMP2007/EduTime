import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildNotePreview, normalizeNote } from './notePreview.js';
import { useNoteLayout } from './useNoteLayout.js';

/** Nota de una clase con vista reducida, desvanecido y expansión. */
function SessionNotes({ notes, listVersion }) {
  const { containerRef, availableWidth, measure } = useNoteLayout();
  const [expanded, setExpanded] = useState(false);
  const [version, setVersion] = useState(listVersion);
  const noteRef = useRef(null);
  const controlRef = useRef(null);
  const controlHadFocus = useRef(false);

  // Al recargar el listado o cambiar los filtros, todas las notas se reducen.
  if (version !== listVersion) {
    setVersion(listVersion);
    setExpanded(false);
  }

  const preview = useMemo(() => {
    // Sin medida todavía (primer render o jsdom): se muestra completa.
    if (availableWidth <= 0) {
      const text = normalizeNote(notes);

      return text ? { status: 'full', text } : { status: 'empty', text: '' };
    }

    return buildNotePreview(notes, availableWidth, measure);
  }, [notes, availableWidth, measure]);

  const canToggle = preview.status === 'truncated';
  const isExpanded = canToggle && expanded;

  useEffect(() => {
    if (!canToggle && controlHadFocus.current) {
      noteRef.current?.focus();
      controlHadFocus.current = false;
    }
  }, [canToggle]);

  const setControlRef = useCallback((node) => {
    if (node) {
      controlRef.current = node;

      return;
    }

    if (controlRef.current && document.activeElement === controlRef.current) {
      controlHadFocus.current = true;
    }

    controlRef.current = null;
  }, []);

  const toggle = () => {
    if (!canToggle) return;

    setExpanded((current) => !current);
  };

  const handleTextClick = () => {
    if (!canToggle) return;

    const selection = window.getSelection();

    if (selection && selection.toString().length > 0) return;

    toggle();
  };

  if (preview.status === 'empty') return null;

  const fullText = typeof notes === 'string' ? notes.trim() : '';
  const className = [
    'session__notes',
    canToggle ? 'session__notes--collapsible' : '',
    isExpanded ? 'session__notes--expanded' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={containerRef} className={className}>
      <span ref={noteRef} className="session__notes-text" tabIndex={-1} onClick={handleTextClick}>
        {isExpanded ? fullText : preview.text}
      </span>
      {canToggle && (
        <button
          ref={setControlRef}
          type="button"
          className="session__notes-toggle"
          aria-expanded={isExpanded}
          onClick={toggle}
        >
          {isExpanded ? 'Mostrar menos' : 'Mostrar más'}
        </button>
      )}
    </div>
  );
}

export default SessionNotes;
