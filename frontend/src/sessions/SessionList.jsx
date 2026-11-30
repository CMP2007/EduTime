import { useState } from 'react';
import SessionRow from './SessionRow.jsx';

function SessionList({ sessions, loading, error, onEdit, onDelete }) {
  // Cada listado nuevo (recarga o cambio de filtros) invalida las expansiones
  // anteriores, aunque las filas sigan montadas.
  const [listVersion, setListVersion] = useState(0);
  const [previousSessions, setPreviousSessions] = useState(sessions);

  if (sessions !== previousSessions) {
    setPreviousSessions(sessions);
    setListVersion((current) => current + 1);
  }

  if (loading) return <p className="muted">Cargando clases…</p>;
  if (error) return <p className="error">{error}</p>;
  if (!sessions.length) return <p className="muted">No hay clases registradas con estos filtros.</p>;

  return (
    <ul className="sessions">
      {sessions.map((session) => (
        <SessionRow
          key={session.id}
          session={session}
          listVersion={listVersion}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}

export default SessionList;
