import HeatCell from './HeatCell.jsx';
import { WEEKDAYS } from '../utils/date.js';

/** Cabecera lun–dom que se repite al colocar dos semanas por fila. */
function weekdayHeader() {
  return WEEKDAYS.map((weekday) => (
    <span key={weekday} className="heatmap__weekday" aria-hidden="true">
      {weekday}
    </span>
  ));
}

/**
 * Cuadrícula de 7 columnas (lun–dom) con una única etiqueta de rango o mes.
 * El mes agrupa dos semanas por fila y separa cada semana como un segmento.
 */
function HeatmapCalendar({
  rows,
  label,
  selectedDate,
  today,
  onSelectDate,
  weeksPerRow = 1,
}) {
  const pairWeeks = weeksPerRow === 2;
  const pairs = [];

  if (pairWeeks) {
    for (let index = 0; index < rows.length; index += 2) {
      pairs.push([rows[index], rows[index + 1] ?? null]);
    }
  }

  const renderDay = (day, rowIndex, dayIndex, block = '') => (
    <HeatCell
      key={day ? `${block}${day.date}` : `empty-${rowIndex}-${block}${dayIndex}`}
      day={day}
      selected={Boolean(day) && day.date === selectedDate}
      today={Boolean(day) && day.date === today}
      onSelect={onSelectDate}
    />
  );

  const renderWeek = (cells, rowIndex, block) => (
    <div className="heatmap__calendar-week" key={`week-${rowIndex}-${block}`}>
      {cells.map((day, dayIndex) => renderDay(day, rowIndex, dayIndex, block))}
    </div>
  );

  return (
    <div className="heatmap__body">
      <span className="heatmap__calendar-label">{label}</span>
      <div className="heatmap__calendar">
        {pairWeeks ? (
          <>
            <div className="heatmap__calendar-row">
              <div className="heatmap__calendar-week">{weekdayHeader()}</div>
              <div className="heatmap__calendar-week">{weekdayHeader()}</div>
            </div>
            {pairs.map(([first, second], rowIndex) => (
              <div className="heatmap__calendar-row" key={`row-${rowIndex}`}>
                {renderWeek(first, rowIndex, 'a')}
                {second ? (
                  renderWeek(second, rowIndex, 'b')
                ) : (
                  <div className="heatmap__calendar-week" />
                )}
              </div>
            ))}
          </>
        ) : (
          <>
            {weekdayHeader()}
            {rows.flatMap((row, rowIndex) =>
              row.map((day, dayIndex) => renderDay(day, rowIndex, dayIndex)),
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default HeatmapCalendar;
