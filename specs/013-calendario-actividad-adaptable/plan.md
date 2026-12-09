# Plan 013 — Calendario de actividad adaptable al periodo

> Spec: specs/013-calendario-actividad-adaptable/spec.md
> Estado: aprobado (2026-12-07)

## Contexto técnico

- `ActivityHeatmap` construye columnas semanales verticales con `buildColumns` y las agrupa por mes con `groupColumns` (la rama de semanas se elimina al pasar semana, 2 semanas y mes al calendario). Todas las celdas usan `--heatmap-cell-size: 14px` y el panel de la cuadrícula alinea a la izquierda (`justify-content: flex-start`).
- `PERIODS` y `PERIOD_OPTIONS` viven en `packages/domain-constants` y los comparten el selector de Inicio (`HEATMAP_OPTIONS`) y el de Estadísticas (`PeriodFilter`). Añadir `2w` al catálogo lo muestra en ambos sin lógica extra.
- `getRange` en `backend/src/utils/date.js` es la autoridad de los rangos. `stats.service.js` ya valida contra `PERIODS` y construye el heatmap enumerando días, así que el nuevo periodo solo necesita su caso de rango.
- `useNoteLayout` es el precedente de `ResizeObserver` con fallback a `window.resize`; los tests de jsdom lo simulan.
- `heatmap.css` tenía 159 líneas al planificar y 194 al cerrar; el límite del proyecto es 200. Los estilos nuevos deben ser concisos.
- Los tests de frontend usan Vitest + jsdom y mockean `*.api.js`; los de backend usan `node:test` con repositorios simulados.

## Enfoque

1. **Catálogo de periodos (RF-10, RF-11).** Añadir `2w` a `PERIODS` entre `week` y `month`, y su opción `{ key: '2w', label: '2 semanas' }`. Cambiar las etiquetas del selector a `Últimos 12 meses` y `Año natural (ene–dic)`. La etiqueta del rango de año que devuelve `getRange` se mantiene como `Año 2026` para la descripción de las tarjetas de Estadísticas (RF-11).

2. **Rango de 2 semanas (RF-9).** En `getRange` añadir:
   ```js
   case '2w':
     return {
       key: '2w',
       label: '2 semanas',
       from: addDays(startOfWeek(date), -7),
       to: endOfWeek(date),
     };
   ```
   La fecha de referencia es la misma que usan los demás periodos: hoy en Inicio y la fecha elegida en Estadísticas. El rango son dos semanas naturales lun–dom consecutivas, con la anterior primero.

3. **Geometría pura (RF-1 a RF-8, RF-15).** Crear `frontend/src/stats/heatmapLayout.js` con:
   - `buildWeekColumns(days)`: la lógica actual de `buildColumns` (ordenar, alinear al lunes, rellenar huecos y calcular `firstDate`, `lastDate` y `monthKey`). Se mueve desde `ActivityHeatmap` para poder probarla sin DOM.
   - `buildCalendarRows(days)`: usa `buildWeekColumns` y devuelve un array de filas de 7 celdas (lun–dom). Semana = 1 fila, 2 semanas = 2 filas, mes = las semanas que abarque.
   - `computeGroupedCellSize({ availableWidth, groups })`: calcula un único tamaño de celda para 3 meses a partir del ancho disponible, el número de columnas de cada grupo y el ancho de su etiqueta. Constantes: celda mínima 14 px, separación entre celdas 3 px, separación entre grupos 18 px.

   Pseudocódigo del cálculo:
   ```js
   function layoutWidth(groups, cellSize, availableWidth) {
     let row = 0;
     let maxRow = 0;
     for (const group of groups) {
       const weeks = group.columns * cellSize + (group.columns - 1) * 3;
       const width = Math.max(group.labelWidth ?? 0, weeks);
       if (row === 0) row = width;
       else if (row + 18 + width <= availableWidth) row += 18 + width;
       else { maxRow = Math.max(maxRow, row); row = width; }
     }
     return Math.max(maxRow, row);
   }

   function computeGroupedCellSize({ availableWidth, groups }) {
     if (!availableWidth) return 14;
     const candidates = [];
     for (let cell = 14; cell <= availableWidth; cell += 1) {
       const layout = measureLayout(groups, cell, availableWidth);
       if (layout.width <= availableWidth) candidates.push({ cell, ...layout });
     }
     if (!candidates.length) return 14;
     const minRows = Math.min(...candidates.map((candidate) => candidate.rows));
     const sameRows = candidates.filter((candidate) => candidate.rows === minRows);
     const maxWidth = Math.max(...sameRows.map((candidate) => candidate.width));
     return sameRows.filter((candidate) => candidate.width >= maxWidth - 10).pop().cell;
   }
   ```
   Se elige el tamaño que deja **menos filas** y, entre los repartos con ese mínimo, el que **llena más** el ancho (tolerancia de 10 px). No basta con maximizar el ancho de la fila más ancha: con grupos que hacen wrap, una celda enorme deja una sola columna en una fila y ese ancho también "llena" el panel, pero con huecos enormes entre meses (a 678 px de panel elegía 108 px). El mínimo de filas evita ese caso y mantiene el reparto compacto; el barrido es lineal y se memoiza en el componente.

4. **Medición del ancho (RF-7, RF-8).** Crear `frontend/src/stats/useHeatmapWidth.js`:
   - `useRef` sobre el panel de la cuadrícula y estado con el ancho del **content box** (`clientWidth` menos padding).
   - `ResizeObserver` si existe; fallback a `window.addEventListener('resize', ...)`, como `useNoteLayout`.
   - Devuelve `{ ref, width }`. En jsdom, sin medidas, devuelve 0 y el cálculo usa la celda mínima.

5. **Componentes de render (RF-1 a RF-8, RF-12 a RF-16).** Extraer para respetar «un componente por archivo»:
   - `HeatCell.jsx`: celda compartida. Recibe `day`, `selected`, `today` y `onSelect`. Añade `heatmap__cell--today` y `aria-current="date"` cuando es hoy; el `aria-label` conserva fecha y minutos y añade `(hoy)`.
   - `HeatmapCalendar.jsx`: recibe `rows`, `label`, `selectedDate`, `today` y `onSelectDate`. Renderiza una etiqueta única y `.heatmap__calendar` con las celdas en orden lun–dom.
   - `HeatmapGroups.jsx`: recibe `groups`, `mode` (`adaptive` para 3m, `fixed` para 6/12/año), `availableWidth`, `selectedDate`, `today` y `onSelectDate`. Para `adaptive`, mide los anchos de las etiquetas con refs y `useLayoutEffect`, calcula `cellSize` y lo aplica como `--heatmap-cell-size` en `.heatmap__groups`; para `fixed`, no mide y deja el token global de 14 px. La medición ocurre después del render y solo actualiza el estado si cambian los anchos, sin bucles.
   - `ActivityHeatmap.jsx`: orquestador. Elige modo:
     - `week`, `2w`, `month` → calendario.
     - `3m` → grupos adaptativos.
     - `6m`, `12m`, `year` → grupos fijos.
     Conserva la cabecera de año (`2026` o `2025–2026`), la leyenda y el mensaje «Sin datos para este rango.». Para calendario, la etiqueta es el rango completo en semana y 2 semanas (`formatDateRange`) y el nombre del mes en mes (`monthNameFromKey`). Para 2 semanas se muestra una sola etiqueta, nunca una por fila. `groupColumns` se simplifica a la agrupación por meses: la rama `weeks` deja de usarse porque semana, 2 semanas y mes pasan al calendario. El periodo `day` queda fuera del calendario (la UI no lo ofrece) y no añade un modo específico.

6. **Cableado de Inicio (RF-10, RF-12).** En `StatsDashboard`:
   - Usar `useHeatmapWidth` sobre `.heatmap-panel--grid` y pasar `availableWidth` a `ActivityHeatmap`.
   - Pasar `today={todayString()}`.
   - `HEATMAP_OPTIONS` sigue derivándose de `PERIOD_OPTIONS`, así que `2 semanas` aparece entre `Semana` y `Mes` sin cambios adicionales.
   - En Estadísticas, `PeriodFilter` recibe `PERIOD_OPTIONS` y muestra el nuevo periodo y las etiquetas nuevas.

7. **Estilos (RF-1 a RF-8, RF-12, RF-13).** En `heatmap.css`:
   - `.heatmap-panel--grid { justify-content: center; }` para centrar todos los periodos.
   - `.heatmap--calendar { flex: 1 1 auto; width: 100%; }` y `.heatmap--calendar .heatmap__body { width: 100%; }`.
   - `.heatmap__calendar { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; width: 100%; }`.
   - `.heatmap__calendar .heatmap__cell { width: 100%; height: auto; aspect-ratio: 1; }` para celdas cuadradas que llenan el ancho sin desbordar.
   - `.heatmap__cell--today { box-shadow: inset 0 0 0 2px var(--heatmap-today); }`: anillo interior que convive con los `outline` exteriores de meta y selección.
   - `.heatmap__group-label { white-space: normal; overflow-wrap: anywhere; text-align: center; }`: si una etiqueta de mes no cabe en su grupo, hace wrap en lugar de desbordar.
   - En `tokens.css`, añadir `--heatmap-today: #f97316` (naranja, distinto del verde de meta y del índigo de selección). El color vive solo en tokens.
   - La sección «Afinaciones posteriores» sustituye el reparto del mes (dos semanas por fila), el ancho de 2 semanas (78 %) y añade el eje de días y el fondo base con contraste.

8. **Documentación y cierre.** Actualizar `README.md` (periodos, etiquetas, rango `2w`, calendario adaptable y resaltado de hoy). `AGENTS.md` no cambia: la estructura de `stats/` ya es genérica. Al cerrar, anotar decisiones y aprendizajes en `MEMORY.md` y revisar `DEUDA_TECNICA.md` (no se prevé deuda nueva).

## Archivos afectados

| Archivo | Cambio |
|---|---|
| `packages/domain-constants/index.js` | Añadir `2w` a `PERIODS` y `PERIOD_OPTIONS`; etiquetas nuevas de 12 meses y año. |
| `packages/domain-constants/test/constants.test.js` | Comprobar `2w`, orden y etiquetas nuevas. |
| `backend/src/utils/date.js` | Caso `2w` en `getRange`. |
| `backend/test/date.test.js` | Rangos `2w` dentro del mes, cruzando mes y año; `isValidPeriod('2w')`. |
| `backend/test/stats.service.test.js` | Heatmap y periodo `2w`; el contrato `assertStats` acepta la respuesta. |
| `frontend/src/stats/heatmapLayout.js` | Nuevo: `buildWeekColumns`, `buildCalendarRows`, `computeGroupedCellSize`. |
| `frontend/src/stats/useHeatmapWidth.js` | Nuevo: ancho del panel con `ResizeObserver` y fallback. |
| `frontend/src/stats/HeatCell.jsx` | Nuevo: celda con hoy, selección y meta. |
| `frontend/src/stats/HeatmapCalendar.jsx` | Nuevo: cuadrícula de 7 columnas para semana, 2 semanas y mes. |
| `frontend/src/stats/HeatmapGroups.jsx` | Nuevo: grupos de 3/6/12 meses y año; 3m adaptativo. |
| `frontend/src/stats/ActivityHeatmap.jsx` | Orquestador de modos, etiquetas, cabecera y leyenda; `groupColumns` solo por meses. |
| `frontend/src/stats/StatsDashboard.jsx` | Hook de ancho, `availableWidth` y `today`. |
| `frontend/src/styles/heatmap.css` | Centrado, cuadrícula de calendario, wrap de etiquetas y anillo de hoy. |
| `frontend/src/styles/tokens.css` | Token `--heatmap-today`. |
| `frontend/test/stats/heatmapLayout.test.js` | Nuevo: geometría y cálculo de celda. |
| `frontend/test/stats/useHeatmapWidth.test.jsx` | Nuevo: hook con `ResizeObserver` simulado. |
| `frontend/test/stats/ActivityHeatmap.test.jsx` | Reescritura para calendario, grupos, etiquetas, hoy y accesibilidad; cubre también `HeatCell`, `HeatmapCalendar` y `HeatmapGroups`. |
| `frontend/test/stats/StatsDashboard.test.jsx` | `2 semanas` en el selector, petición `heatmap: '2w'` y clase de hoy. |
| `frontend/test/stats/StatsPanel.test.jsx` | `2 semanas` en Estadísticas y etiquetas nuevas. |
| `frontend/test/styles.test.js` | Guardas de centrado, cuadrícula, `aspect-ratio`, wrap de etiquetas y token de hoy. |
| `README.md` | Periodos, etiquetas, `2w` y calendario adaptable. |
| `MEMORY.md` / `DEUDA_TECNICA.md` | Revisión al cerrar; sin deuda nueva prevista. |

## Decisiones y alternativas

- **CSS grid para semana, 2 semanas y mes.** `repeat(7, minmax(0, 1fr))` con `aspect-ratio: 1` llena el ancho sin JS y garantiza celdas cuadradas y del mismo tamaño (RF-6, RF-7). Alternativa descartada: medir con JS también estos periodos; añade complejidad y reflows sin necesidad.
- **JS solo para 3 meses.** La agrupación por meses con etiquetas y salto de línea no se puede repartir con un único grid sin romper los bloques. Se mide el ancho del panel y el de las etiquetas, y se calcula un único tamaño de celda. Alternativa descartada: `flex-grow` proporcional por grupo; haría celdas de distinto tamaño entre grupos o filas, incumpliendo RF-6.
- **Anillo interior para hoy.** `box-shadow: inset` deja libres los `outline` de meta y selección, así los tres resaltados conviven (RF-13). Alternativa descartada: otro `outline`; se solaparía con los existentes.
- **Extraer `HeatCell`, `HeatmapCalendar` y `HeatmapGroups`.** Cada archivo tiene una responsabilidad y se prueba mejor; además corrige el `HeatCell` interno actual. Alternativa descartada: concentrar todo en `ActivityHeatmap`; el archivo crecería mezclando tres modos de render.
- **Etiqueta de mes con wrap.** `white-space: normal; overflow-wrap: anywhere;` evita que una etiqueta más ancha que su grupo desborde; el ancho medido para el cálculo es el ancho renderizado, así que el wrap no fuerza el tamaño de la celda. Alternativa descartada: recortar con elipsis; oculta información.
- **Cobertura de integración para los componentes nuevos.** `HeatCell`, `HeatmapCalendar` y `HeatmapGroups` se prueban a través de `ActivityHeatmap.test.jsx`; no se duplican tests de render por componente. Alternativa descartada: un test por archivo; añade mantenimiento sin cubrir más comportamiento.
- **Sin dependencias nuevas.** React, CSS, Vitest y `node:test` ya cubren todo (principio 1).

## Riesgos

- **El algoritmo de 3 meses puede oscilar o dejar huecos.** Se prueba como función pura con anchos 638, 271, 678 (panel ancho real) y 0; se memoiza y solo recalcula al cambiar ancho o grupos. La medición de etiquetas se estabiliza tras el primer render. Se acepta un hueco de hasta 10 px por el redondeo de la celda. El caso de 678 px apareció en la comprobación manual: sin priorizar el mínimo de filas, el reparto elegía celdas de 108 px y dejaba huecos enormes.
- **El wrap de etiquetas en 3 meses puede partir palabras largas a 375 px.** Es el comportamiento acordado para no desbordar; se comprueba visualmente que sigue siendo legible.
- **`heatmap.css` supera las 200 líneas.** Se mantuvo en 194 líneas compactando reglas; si vuelve a acercarse al límite, se mueve una parte a una hoja propia y se actualiza el manifiesto.
- **jsdom no mide.** Los tests de `ActivityHeatmap` pasan `availableWidth` explícito; el hook se prueba con `ResizeObserver` simulado y el cálculo devuelve 14 px con ancho 0.
- **Desbordamiento a 375 px.** `minmax(0, 1fr)` evita el desbordamiento del calendario; 3 meses mantiene el salto de línea y la celda mínima de 14 px. Se comprueba a mano en Chrome.
- **Contraste del anillo de hoy.** El naranja se separa del verde y del índigo; si no convence, se ajusta el token sin tocar la lógica.
- **2 semanas que cruzan año.** La cabecera usa `fromYear–toYear` y la etiqueta `formatDateRange` incluye ambos años; hay tests de rango y de etiqueta.

## Afinaciones posteriores (2026-12-08/09)

Tras cerrar la implementación, el usuario aprobó ajustes visuales. La validación de 2026-12-09 añadió tests de regresión y comprobó la mutación por reversión: cada regla nueva hace fallar su test al revertirla.

- **2 semanas**: cuerpo al 78 % y `row-gap` de 10 px para reducir altura y separar las filas.
- **Mes en dos semanas por fila**: 14 columnas (dos segmentos lun–dom), 12 px entre segmentos y tope de 14 celdas (`--heatmap-calendar-cell: 36px`). Resultado: 15,8 px a 375, 23,3 px a 768, 32,7 px a 900 y 36 px a 1100–1400, sin desbordar.
- **Días de la semana**: cabecera lun–dom en semana, 2 semanas y mes; eje de días a la izquierda de cada grupo en 3/6/12 meses y año (`DAY_AXIS_WIDTH = 19`), contado en `computeGroupedCellSize` para no desbordar.
- **Meses sin mezclar días**: `groupColumns` deriva los meses reales de cada columna semanal. Una semana que cruza un cambio de mes se repite en ambos grupos; en cada grupo solo se pintan sus días y la columna queda incompleta con huecos vacíos.
- **Contraste del fondo base**: nuevo token `--heatmap-base: #e2e8f0` para los recuadros sin actividad (`l0` y la leyenda); `--track` se mantiene para las barras de progreso.
- **Efecto lateral**: las columnas parciales duplicadas reducen la celda adaptativa de 3 meses (19 px a 900, 21 px a 375). Es el coste de mantener cada día en su mes.
- **Cobertura de regresión (2026-12-09)**: `ActivityHeatmap.test.jsx` cubre las filas 14/14/7 del mes, la cabecera lun–dom, el eje por grupo y la semana que cruza mes; `heatmapLayout.test.js` comprueba que el eje reduce la celda sin desbordar; `styles.test.js` guarda el 78 %, el `row-gap`, el tope de 36 px, `--heatmap-calendar-cell` y `--heatmap-base`. Mutaciones verificadas: quitar el reparto en dos semanas (1 test), la cabecera o el eje (7 tests), no filtrar los días por mes (1 test), volver al 100 %/30 px/fondo antiguo (2 tests) e ignorar `sideWidth` (1 test); las cinco detectadas y restauradas archivo por archivo.

## Verificación contra la constitución

- Principio 1: sin dependencias nuevas; se reutilizan React, CSS, Vitest y `node:test`.
- Principio 2: spec 013 aprobada; cada RF tiene paso y test en el mapa.
- Principio 3: geometría pura (`heatmapLayout`), hook de medición, componentes de render y backend por capas; no se tocan rutas ni servicios salvo el caso de rango.
- Principio 4: cada paso empieza por un test que falla; `npm test` y `npm run lint` en verde; mutación en `/validate`.
- Principio 5: no cambian datos persistidos ni secretos; el nuevo periodo es aditivo.
- Principio 6: textos de UI en español; identificadores y código en inglés.

## Plan de pruebas (RF → test)

| RF | Caso |
|---|---|
| RF-1 | Semana: 7 celdas en una fila, lun–dom; CSS de 7 columnas. |
| RF-2 | 2 semanas: 14 celdas en 2 filas, semana anterior arriba y actual abajo; cuerpo al 78 % y `row-gap` de 10 px (guarda de estilos). |
| RF-3 | Mes: dos semanas por fila (14 columnas), cabecera de 14 días, filas 14/14/7 y huecos al inicio y al final; sin desbordar a 375. |
| RF-4 | 3 meses: se conservan los grupos por mes; la celda calculada es >14 px, no desborda y deja un hueco ≤10 px. |
| RF-5 | 6/12/año: celda fija de 14 px, eje de días por grupo y panel centrado; cada grupo lleva la columna lun–dom. |
| RF-6 | Celdas cuadradas y del mismo tamaño: `aspect-ratio` en calendario, un único `cellSize` en 3m, tope de 36 px en el mes y fondo base `--heatmap-base` en `l0`. |
| RF-7 | `computeGroupedCellSize` con 638, 271 y 0; calendario sin desbordar a 375. |
| RF-8 | `.heatmap-panel--grid` con `justify-content: center`; comprobación manual. |
| RF-9 | `getRange('2w')` con miércoles, cruce de mes y cruce de año. |
| RF-10 | Orden de `PERIODS`; `2 semanas` en el selector de Inicio y en el de Estadísticas; peticiones con `heatmap: '2w'` y `period: '2w'`. |
| RF-11 | Etiquetas `Últimos 12 meses` y `Año natural (ene–dic)`; la tarjeta del año conserva `Año 2026`. |
| RF-12 | Clase `heatmap__cell--today` y `aria-current="date"` en todos los modos. |
| RF-13 | Hoy + meta + selección: las tres clases conviven; CSS con anillo interior y `outline` exterior. |
| RF-14 | Día de hoy fuera del rango: no se pinta la clase de hoy. |
| RF-15 | Cabecera de año; etiqueta única de 2 semanas con rango completo; etiqueta del mes con el nombre actual; ambos años al cruzar; la etiqueta hace wrap si no cabe; cabecera lun–dom en semana, 2 semanas y mes, y eje de días por grupo. |
| RF-16 | Pulsar una celda llama a `onSelectDate`; `title`/`aria-label` conservan fecha y minutos; leyenda de 5 niveles. |

La cobertura de `HeatCell`, `HeatmapCalendar` y `HeatmapGroups` se hace desde `ActivityHeatmap.test.jsx`; no se añaden tests de render duplicados por componente. Los casos límite de meses que no se mezclan se comprueban en `ActivityHeatmap.test.jsx` (semana que cruza septiembre y octubre) y el eje de días en `heatmapLayout.test.js` con `sideWidth`.

## Orden de implementación

1. Tests de constantes y backend (`2w`, etiquetas, rangos) en rojo; implementar `domain-constants` y `getRange`.
2. Tests de `heatmapLayout` en rojo; implementar la geometría pura.
3. Test de `useHeatmapWidth` en rojo; implementar el hook.
4. Tests de `HeatCell`, `HeatmapCalendar`, `HeatmapGroups` y `ActivityHeatmap` en rojo; implementar los componentes, sus modos y simplificar `groupColumns`.
5. Tests de `StatsDashboard` y `StatsPanel` en rojo; cablear `2 semanas`, `availableWidth` y `today`.
6. Guardas de estilos en rojo; añadir centrado, cuadrícula, `aspect-ratio`, wrap de etiquetas y token de hoy.
7. Actualizar `README.md`; ejecutar `npm test` y `npm run lint`; comprobación manual a 900 y 375 px.
8. Al cerrar, actualizar `MEMORY.md` y revisar `DEUDA_TECNICA.md`.

## Fuera de alcance

- Cambiar los cálculos de los periodos existentes salvo añadir `2w` y las etiquetas.
- Cambiar el contrato de datos más allá del nuevo periodo y las etiquetas.
- Cambiar la interacción de selección, el enfoque de tarjetas, los niveles de actividad o la meta diaria.
- Rediseñar la agrupación de 6/12 meses y año más allá de centrarla y añadir el eje de días a la izquierda.
- Añadir scroll interno, paginación, temas visuales, modo oscuro o animaciones.
- Cambiar la disposición de los controles del calendario.
- Añadir un modo de calendario para el periodo `day` (`heatmap=day`); la UI de Inicio no lo ofrece.
