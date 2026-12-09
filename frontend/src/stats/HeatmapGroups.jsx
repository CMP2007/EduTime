import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import HeatCell from './HeatCell.jsx';
import { DAY_AXIS_WIDTH, computeGroupedCellSize } from './heatmapLayout.js';
import { WEEKDAYS } from '../utils/date.js';

function sameWidths(current, next) {
  return current.length === next.length && current.every((value, index) => value === next[index]);
}

/**
 * Grupos de meses. En modo `adaptive` (3 meses) mide las etiquetas y ajusta un
 * único tamaño de celda al ancho disponible; en modo `fixed` (6/12 meses y año)
 * conserva el tamaño global de 14 px.
 */
function HeatmapGroups({
  groups,
  mode = 'fixed',
  availableWidth = 0,
  selectedDate,
  today,
  onSelectDate,
}) {
  const labelRefs = useRef([]);
  const [labelWidths, setLabelWidths] = useState([]);

  useLayoutEffect(() => {
    if (mode !== 'adaptive') return;

    const widths = labelRefs.current.map(
      (element) => element?.getBoundingClientRect().width ?? 0,
    );

    setLabelWidths((current) => (sameWidths(current, widths) ? current : widths));
  }, [mode, groups]);

  const cellSize = useMemo(() => {
    if (mode !== 'adaptive') return null;

    const measuredGroups = groups.map((group, index) => ({
      columns: group.columns.length,
      labelWidth: labelWidths[index] ?? 0,
    }));

    return computeGroupedCellSize({
      availableWidth,
      groups: measuredGroups,
      sideWidth: DAY_AXIS_WIDTH,
    });
  }, [mode, groups, labelWidths, availableWidth]);

  return (
    <div className="heatmap__body">
      <div
        className="heatmap__groups"
        style={cellSize ? { '--heatmap-cell-size': `${cellSize}px` } : undefined}
      >
        {groups.map((group, groupIndex) => (
          <div className="heatmap__group" key={group.key}>
            <span
              className="heatmap__group-label"
              ref={(element) => {
                labelRefs.current[groupIndex] = element;
              }}
            >
              {group.label}
            </span>
            <div className="heatmap__weeks-row">
              <div className="heatmap__days" aria-hidden="true">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday}>{weekday}</span>
                ))}
              </div>
              <div className="heatmap__weeks">
                {group.columns.map((column, columnIndex) => (
                  <div className="heatmap__week" key={`${group.key}-${columnIndex}`}>
                    {column.cells.map((day, dayIndex) => {
                      const inMonth = Boolean(day) && day.date.slice(0, 7) === group.key;
                      const key = day
                        ? `${inMonth ? '' : `out-${group.key}-`}${day.date}`
                        : `empty-${group.key}-${columnIndex}-${dayIndex}`;

                      return (
                        <HeatCell
                          key={key}
                          day={inMonth ? day : null}
                          selected={inMonth && day.date === selectedDate}
                          today={inMonth && day.date === today}
                          onSelect={onSelectDate}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HeatmapGroups;
