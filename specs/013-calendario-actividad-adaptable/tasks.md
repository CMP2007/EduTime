# Tasks 013 — Calendario de actividad adaptable al periodo

> Spec: specs/013-calendario-actividad-adaptable/spec.md · Plan: specs/013-calendario-actividad-adaptable/plan.md
> Estado: completada (2026-12-09) · T1–T11 en verde y mutación verificada

Cada tarea es un cambio pequeño y verificable. El campo «Test» indica qué prueba debe existir
antes de dar la tarea por hecha; si el test no falla sin el cambio (rojo), la tarea no está
terminada. La mutación por reversión se comprueba en la verificación detallada o de cierre.

## T1 — Catálogo de periodos y etiquetas

- [x] Añadir `2w` a `PERIODS` entre `week` y `month`.
- [x] Añadir `{ key: '2w', label: '2 semanas' }` a `PERIOD_OPTIONS`.
- [x] Cambiar la etiqueta de `12m` a `Últimos 12 meses` y la de `year` a `Año natural (ene–dic)`.
- Test: RF-10 y RF-11 en `packages/domain-constants/test/constants.test.js` (orden, `2w` y etiquetas).
- Hecho cuando: el test de constantes falla sin los cambios y `npm test` de `packages/domain-constants` queda en verde.

## T2 — Rango de 2 semanas y heatmap del backend

- [x] Añadir el caso `2w` a `getRange`: `from: addDays(startOfWeek(date), -7)`, `to: endOfWeek(date)`, `label: '2 semanas'`.
- [x] Añadir tests de `getRange('2w')` con una fecha entre semana, cruzando mes y cruzando año, y `isValidPeriod('2w')`.
- [x] Añadir un test de `statsService.getStats` con `heatmap: '2w'` y `period: '2w'` (14 días, rango correcto y `assertStats`).
- Test: RF-9 y RF-10 en `backend/test/date.test.js` y `backend/test/stats.service.test.js`.
- Hecho cuando: los tests de `2w` fallan sin el caso y `npm test` del backend queda en verde.

## T3 — Geometría pura del calendario

- [x] Crear `frontend/src/stats/heatmapLayout.js` con `buildWeekColumns`, `buildCalendarRows` y `computeGroupedCellSize`.
- [x] Mover `daysBetween` y la lógica de `buildColumns` desde `ActivityHeatmap.jsx`; importar `buildWeekColumns` en `ActivityHeatmap` para que el render actual siga funcionando.
- [x] Implementar la celda mínima de 14 px y la tolerancia de 10 px en el cálculo de 3 meses.
- Test: RF-1, RF-2, RF-3, RF-4, RF-6 y RF-7 en `frontend/test/stats/heatmapLayout.test.js` (filas de 7, huecos, 2 semanas, mes, anchos 638/271/0 y etiquetas).
- Hecho cuando: los tests de geometría fallan sin las funciones y `npm test` de `heatmapLayout` queda en verde.

## T4 — Hook de ancho del panel

- [x] Crear `frontend/src/stats/useHeatmapWidth.js` con `ResizeObserver` y fallback a `window.resize`.
- [x] Medir el content box (`clientWidth` menos padding) y devolver `{ ref, width }`.
- Test: RF-7 y RF-8 en `frontend/test/stats/useHeatmapWidth.test.jsx` (observador simulado, actualización y fallback).
- Hecho cuando: el test del hook falla sin el hook y `npm test` de `useHeatmapWidth` queda en verde.

## T5 — Calendario de semana, 2 semanas y mes

- [x] Crear `HeatCell.jsx` con `today`, `selected`, `goal`, `aria-current="date"` y el `aria-label` con fecha, minutos y «hoy».
- [x] Crear `HeatmapCalendar.jsx` con la cuadrícula de 7 columnas y la etiqueta única.
- [x] Cambiar `ActivityHeatmap.jsx` para usar el calendario en `week`, `2w` y `month`; simplificar `groupColumns` a la agrupación por meses.
- Test: RF-1, RF-2, RF-3, RF-6, RF-8, RF-12, RF-14, RF-15 y RF-16 en `frontend/test/stats/ActivityHeatmap.test.jsx` (7 celdas, 2 filas, mes con huecos, fechas inválidas, «Sin datos», niveles, etiqueta única, hoy dentro y fuera del rango, clic y accesibilidad).
- Hecho cuando: los tests de calendario fallan sin los componentes y `npm test` de `ActivityHeatmap` queda en verde.

## T6 — Grupos y 3 meses adaptativo

- [x] Crear `HeatmapGroups.jsx` con modos `adaptive` y `fixed`, medición de etiquetas y `--heatmap-cell-size`.
- [x] Integrar `3m`, `6m`, `12m` y `year` en `ActivityHeatmap.jsx`.
- [x] Mantener la cabecera de año y la leyenda.
- Test: RF-4, RF-5, RF-6, RF-7, RF-12, RF-13 y RF-16 en `frontend/test/stats/ActivityHeatmap.test.jsx` (3m con celda >14 px y sin desbordar, 6/12/año fijos, hoy + meta + selección y leyenda).
- Hecho cuando: los tests de grupos fallan sin el componente y `npm test` de `ActivityHeatmap` queda en verde.

## T7 — Cableado de Inicio

- [x] Usar `useHeatmapWidth` en `StatsDashboard` sobre `.heatmap-panel--grid`.
- [x] Pasar `availableWidth` y `today={todayString()}` a `ActivityHeatmap`.
- [x] Comprobar que `HEATMAP_OPTIONS` incluye `2 semanas` entre `Semana` y `Mes`.
- Test: RF-10 y RF-12 en `frontend/test/stats/StatsDashboard.test.jsx` (opción del selector, petición `heatmap: '2w'` y clase de hoy con fecha fija).
- Hecho cuando: los tests del dashboard fallan sin el cableado y `npm test` de `StatsDashboard` queda en verde.

## T8 — Estadísticas: periodo y etiquetas

- [x] Añadir tests de `StatsPanel` para `2 semanas` y las etiquetas `Últimos 12 meses` y `Año natural (ene–dic)`.
- [x] Confirmar que no hace falta cambio de producción: `PeriodFilter` ya consume `PERIOD_OPTIONS`.
- Test: RF-10 y RF-11 en `frontend/test/stats/StatsPanel.test.jsx` (botón `2 semanas`, petición `period: '2w'` y etiquetas).
- Hecho cuando: los tests de `StatsPanel` fallan sin el catálogo de T1 y `npm test` de `StatsPanel` queda en verde.

## T9 — Estilos del calendario y de hoy

- [x] Centrar `.heatmap-panel--grid`.
- [x] Añadir `.heatmap--calendar`, `.heatmap__calendar` (7 columnas y `aspect-ratio`) y el wrap de `.heatmap__group-label`.
- [x] Añadir `--heatmap-today` en `tokens.css` y `.heatmap__cell--today` con `box-shadow: inset`.
- Test: RF-5, RF-6, RF-7, RF-8, RF-12, RF-13 y RF-15 en `frontend/test/styles.test.js` (centrado, grid, `aspect-ratio`, wrap, token y anillo).
- Hecho cuando: las guardas de estilos fallan sin los cambios y `npm test` de estilos queda en verde.

## T10 — Documentación y cierre

- [x] Actualizar `README.md`: periodos, `2 semanas`, etiquetas, calendario adaptable, `2w` en la API y resaltado de hoy.
- [x] Anotar decisiones y aprendizajes en `MEMORY.md`; revisar `DEUDA_TECNICA.md`.
- [x] Ejecutar `npm test`, `npm run lint` y la comprobación manual en Chrome a 900 y 375 px.
- [x] Comprobar la reversión de los tests nuevos (rojo → verde) o dejarla anotada para `/validate`.
- Test: criterios de finalización de la spec y matriz RF → test.
- Hecho cuando: `npm test` y `npm run lint` están en verde, la reversión se ha comprobado y la comprobación manual confirma centrado, sin desbordamiento, hoy visible y etiquetas correctas.

### Hallazgos de la verificación manual (2026-12-08)

La comprobación con Playwright (sustituye a chrome-devtools, que no conectaba) a 900, 375 y 1400 px confirmó centrado, ausencia de desbordamiento, anillo de hoy, etiquetas correctas y celdas cuadradas. Detectó dos fallos de integración, corregidos con test previo en rojo:

- `useHeatmapWidth` medía solo al montar, pero en `StatsDashboard` el panel no existe mientras carga (`ref.current` es `null`), así que no se observaba: `availableWidth` quedaba en 0 y 3 meses usaba la celda mínima salvo que ocurriera un `resize`. Ahora usa una *callback ref* y mide/observa cuando el panel aparece.
- `computeGroupedCellSize` maximizaba el ancho de la fila más ancha; con wrap, una celda de 108 px dejaba una columna por fila y "llenaba" el panel con huecos enormes. Ahora prioriza el mínimo de filas y, entre esos repartos, la celda mayor con tolerancia de 10 px (42 px a 678 px de panel en vez de 108).

## Orden y dependencias

T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10.

- T2 depende de T1 (el catálogo debe aceptar `2w`).
- T3 mueve la geometría y deja `ActivityHeatmap` funcionando con las funciones importadas; T5 y T6 dependen de T3.
- T4 es independiente de T3, pero T7 depende de T4.
- T6 depende de T3 y T5; T9 depende de T5 y T6.
- T8 no requiere producción nueva: valida el efecto de T1 en Estadísticas.
- T10 cierra con la suite completa y la comprobación manual.

## Notas de clarificación (2026-12-08)

- T5 cubre RF-14 con dos casos: hoy dentro del rango (borde y `aria-current`) y hoy fuera (ningún recuadro marcado).
- T5 y T6 se pueden dividir en subtareas si superan una sesión corta; el alcance no cambia.
- T8 es una tarea de verificación: no añade producción, valida el efecto de T1 en Estadísticas.
- La reversión de T10 quedó anotada para `/validate` y se completó en T11 (2026-12-09).

## Afinaciones visuales posteriores (2026-12-08)

Peticiones del usuario sobre la implementación ya cerrada. La validación de 2026-12-09 añadió tests de regresión (T11), ejecutó la suite y comprobó la mutación por reversión:

- 2 semanas: cuerpo al 78 % y `row-gap` de 10 px para reducir altura y separar las filas.
- Mes: dos semanas por fila (14 columnas, 12 px entre segmentos, ancho máximo de 14 celdas) para aprovechar el espacio lateral; celda resultante 30 px a 900 y 15,8 px a 375.
- Días de la semana: cabecera lun–dom en semana, 2 semanas y mes; eje de días a la izquierda de cada grupo en 3/6/12 meses y año (`DAY_AXIS_WIDTH = 19`, contado en el reparto adaptativo).
- Varios meses: el agrupado usa los meses reales de cada columna semanal; una semana que cruza de mes se repite como columna incompleta en cada grupo y solo pinta los días de su mes. Verificado por DOM: 0 días fuera de su mes en 3/6/12 meses y año, 0 desbordamientos a 900 y 375 px.
- Efecto lateral: las columnas parciales duplicadas reducen la celda de 3 meses (19 px a 900, 21 px a 375); el mes es fijo y no la acompaña.
- Cierre de medidas (2026-12-09): el tope de celda del mes sube a 36 px y el fondo base usa `--heatmap-base: #e2e8f0` (más contraste con el panel, sin afectar `--track` de las barras). Medido: 15,8 px (375), 23,3 px (768), 32,7 px (900) y 36 px (1100/1400), sin desbordamiento.

## T11 — Tests de regresión de las afinaciones visuales

- [x] Mes: comprobar dos semanas por fila, cabecera de 14 días y filas 14/14/7.
- [x] Rótulos lun–dom en semana, 2 semanas y mes, y eje de días por grupo en 3/6/12 meses y año.
- [x] Separación de meses: una semana que cruza septiembre/octubre solo pinta cada día en su grupo.
- [x] Estilos: 2 semanas al 78 %, `row-gap` de 10 px, tope de 36 px, `--heatmap-base` y ausencia de `--track` en `heatmap.css`.
- [x] Reparto adaptativo: `sideWidth` reduce la celda para no desbordar.
- Test: `frontend/test/stats/ActivityHeatmap.test.jsx`, `frontend/test/stats/heatmapLayout.test.js` y `frontend/test/styles.test.js`.
- Hecho cuando: cada test falla al revertir su regla y `npm test` queda en verde.
- Mutación (2026-12-09): M1 reparto del mes → 1 test; M2 cabecera/eje → 7 tests; M3 filtrado por mes → 1 test; M4 78 %/36 px/fondo → 2 tests; M5 `sideWidth` → 1 test. Restaurado archivo por archivo desde `/tmp/opencode/mut-013`.
