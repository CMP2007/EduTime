import { isValidDateString } from 'domain-dates';
import { formatDateRange, monthNameFromKey } from '../utils/date.js';
import HeatmapCalendar from './HeatmapCalendar.jsx';
import HeatmapGroups from './HeatmapGroups.jsx';
import { buildCalendarRows, buildWeekColumns } from './heatmapLayout.js';
import { HEATMAP_LEVEL_COUNT } from './heatmapLevel.js';

/** Agrupa las columnas semanales por mes, con la etiqueta de cabecera. */
function groupColumns(columns, multiYear) {
  const groups = new Map();

  columns.forEach((column) => {
    const months = new Set(
      column.cells.filter(Boolean).map((day) => day.date.slice(0, 7)),
    );

    months.forEach((monthKey) => {
      if (!groups.has(monthKey)) {
        const label = multiYear
          ? `${monthNameFromKey(monthKey)} ${monthKey.slice(0, 4)}`
          : monthNameFromKey(monthKey);
        groups.set(monthKey, { key: monthKey, label, columns: [] });
      }

      groups.get(monthKey).columns.push(column);
    });
  });

  return [...groups.values()];
}

function ActivityHeatmap({
  days = [],
  rangeKey = 'week',
  from = '',
  to = '',
  selectedDate = null,
  today = null,
  availableWidth = 0,
  onSelectDate,
}) {
  if (!days.length) return <p className="muted">Sin datos para este rango.</p>;

  const validDays = days.filter((day) => isValidDateString(day.date));
  if (!validDays.length) return <p className="muted">Sin datos para este rango.</p>;

  const columns = buildWeekColumns(validDays);
  const rangeFrom = from || columns[0].firstDate;
  const rangeTo = to || columns[columns.length - 1].lastDate;
  const fromYear = rangeFrom.slice(0, 4);
  const toYear = rangeTo.slice(0, 4);
  const multiYear = fromYear !== toYear;
  const yearLabel = multiYear ? `${fromYear}–${toYear}` : fromYear;
  const isCalendar = rangeKey === 'week' || rangeKey === '2w' || rangeKey === 'month';

  let content;

  if (isCalendar) {
    const label =
      rangeKey === 'month'
        ? monthNameFromKey(columns[0].monthKey)
        : formatDateRange(rangeFrom, rangeTo);

    content = (
      <HeatmapCalendar
        rows={buildCalendarRows(validDays)}
        label={label}
        selectedDate={selectedDate}
        today={today}
        onSelectDate={onSelectDate}
        weeksPerRow={rangeKey === 'month' ? 2 : 1}
      />
    );
  } else {
    const groups = groupColumns(columns, multiYear);

    content = (
      <HeatmapGroups
        groups={groups}
        mode={rangeKey === '3m' ? 'adaptive' : 'fixed'}
        availableWidth={availableWidth}
        selectedDate={selectedDate}
        today={today}
        onSelectDate={onSelectDate}
      />
    );
  }

  return (
    <div className={`heatmap${isCalendar ? ` heatmap--calendar heatmap--calendar-${rangeKey}` : ''}`}>
      <div className="heatmap__top">
        <span className="heatmap__year">{yearLabel}</span>
      </div>

      {content}

      <div className="heatmap__legend">
        <span className="muted">Menos</span>
        {Array.from({ length: HEATMAP_LEVEL_COUNT }, (_, value) => (
          <span key={value} className={`heatmap__cell heatmap__cell--l${value}`} />
        ))}
        <span className="muted">Más</span>
      </div>
    </div>
  );
}

export default ActivityHeatmap;
