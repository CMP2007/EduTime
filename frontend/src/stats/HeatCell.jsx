import { formatDateLong } from '../utils/date.js';
import { formatMinutes } from '../utils/time.js';
import { heatmapLevel } from './heatmapLevel.js';

/** Celda del calendario: nivel de actividad, meta, selección y día actual. */
function HeatCell({ day, selected = false, today = false, onSelect }) {
  if (!day) return <span className="heatmap__cell heatmap__cell--empty" aria-hidden="true" />;

  const description = day.minutes ? formatMinutes(day.minutes) : 'sin clases';
  const dateLabel = `${formatDateLong(day.date)}: ${description}`;
  const className = [
    'heatmap__cell',
    `heatmap__cell--l${heatmapLevel(day.minutes)}`,
    day.goalMet ? 'heatmap__cell--goal' : '',
    selected ? 'heatmap__cell--selected' : '',
    today ? 'heatmap__cell--today' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={className}
      title={dateLabel}
      aria-label={today ? `${dateLabel} (hoy)` : dateLabel}
      aria-current={today ? 'date' : undefined}
      aria-pressed={selected}
      onClick={() => onSelect?.(day.date)}
    />
  );
}

export default HeatCell;
