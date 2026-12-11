import Card from '../components/Card.jsx';
import { formatFixedDays, formatLooseAvailable } from '../settings/restDayLabels.js';

const EMPTY_REST = { quota: 0, fixedDays: [], looseTotal: 0, looseAvailable: 0 };

/**
 * Resumen de la semana en curso: días fijos y descansos sueltos disponibles.
 * No fija altura propia; usa la rejilla `.cards` como el resto de tarjetas.
 */
function RestDaysCard({ rest = EMPTY_REST }) {
  const fixedLine = formatFixedDays(rest.fixedDays);
  const looseLine = rest.looseTotal > 0 ? formatLooseAvailable(rest.looseAvailable) : '';

  return (
    <Card title="Días libres" description="Semana en curso">
      {fixedLine && <p className="rest-days__line">{fixedLine}</p>}
      {looseLine && <p className="rest-days__line">{looseLine}</p>}
    </Card>
  );
}

export default RestDaysCard;
