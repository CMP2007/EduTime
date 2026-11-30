# Plan 009 — Estilos accesibles, layout adaptable y notas expandibles

> Spec: specs/009-estilos-layout-notas/spec.md
> Estado: aprobado (2026-11-27)

## Contexto técnico

- Los estilos viven en `frontend/src/styles/`: un manifiesto `index.css` y 12 hojas por responsabilidad. `tokens.css` solo contiene colores, sombras y radios; no hay valores de layout compartidos. `frontend/test/styles.test.js` ya guarda el bloque `:root`, la ausencia de colores fuera de él, los controles por clase, el manifiesto, las hojas huérfanas y el límite de 200 líneas.
- `SessionRow` pinta la nota como un párrafo plano. `SessionList` se reutiliza en `HistoryView` y en `StatsPanel`, así que un único componente de nota cubre Historial y Estadísticas.
- `SessionForm` usa `.duration`, `.duration__inputs` y `.duration__item input { width: 80px }`. A 375 px el bloque mide 310,9 px dentro de un formulario de 303 px por el ancho mínimo de su contenido.
- El foco de teclado está en `buttons.css` (`button:focus-visible`, `a:focus-visible`) y `forms.css` (`.control:focus`).
- `frontend/test/setup.js` solo hace limpieza; no hay `ResizeObserver` ni layout real en jsdom. La medición de texto debe aislarse para poder simularla.
- Tests con Vitest + jsdom + Testing Library, sin `globals`; los `*.api.js` se mockean con `vi.mock`.

## Enfoque

1. **Valores de layout compartidos.** Añadir los tokens de la tabla siguiente a `tokens.css` y sustituir los literales en las hojas correspondientes, con los mismos valores para no cambiar la apariencia. Los puntos de ruptura de las media queries no se convierten en tokens porque no pueden usarse dentro de una media query.
2. **Foco visible.** Cambiar `.control:focus` por `.control:focus-visible` y conservar `button:focus-visible, a:focus-visible`. Los campos de texto, selectores y áreas de texto seguirán mostrando el anillo con ratón porque el navegador los considera controles de teclado; botones y enlaces solo lo mostrarán con teclado. No se añade detección de modalidad con JavaScript.
3. **Duración a 375 px.** Dar `min-width: 0` al bloque de duración y a cada elemento de la fila, y hacer que el campo use su ancho preferido con `max-width: 100%`. Horas y minutos siguen en la misma fila; los campos se encogen cuando no caben y conservan su tamaño actual en pantallas anchas.
4. **Lógica pura de la nota.** Crear `notePreview.js` con `normalizeNote` (une espacios, tabuladores y saltos de línea) y `buildNotePreview(text, maxWidth, measure)`. La función devuelve vacío, completo o reducido; para reducir busca por bisección el prefijo más largo que cabe y retrocede hasta la última palabra completa. Si no hay ninguna palabra completa anterior (una sola palabra larga o una URL sin espacios), corta por carácter como último recurso para no desbordar. Recibe la función de medida como parámetro para poder probarla con una medida falsa y determinista.
5. **Medición del ancho.** Crear `useNoteLayout.js`: mide el ancho disponible del contenedor con `ResizeObserver` (y `window.resize` como respaldo) y mide texto con un elemento oculto que hereda la fuente. Expone `availableWidth`, `measure` y se limpia al desmontar. La medida real queda aislada aquí; los tests del componente mockean este hook.
6. **Componente de nota.** Crear `SessionNotes.jsx` con cuatro estados: vacío (no pinta nada), completo (una línea, sin control), reducido (texto recortado, desvanecido y «Mostrar más» superpuesto abajo a la izquierda) y expandido (texto completo con saltos de línea y «Mostrar menos» debajo). El control es un `<button type="button">` con `aria-expanded`; el texto y el botón alternan la vista; si hay una selección de texto activa, el clic no alterna. Cuando la medida indica que la nota cabe, se muestra completa y el control desaparece, aunque antes estuviera expandida; el estado de expansión se conserva internamente, de modo que si vuelve a no caber se muestra expandida. Si el control tenía el foco en ese momento, el foco pasa a la nota (`tabIndex="-1"`) para no perderse. En vista reducida solo se renderiza el texto recortado, de modo que el lector de pantalla no anuncia la parte oculta.
7. **Integración y reinicio.** `SessionRow` sustituye el párrafo por `SessionNotes`. `SessionList` calcula una `listVersion` que incrementa cuando cambia la referencia del array de sesiones y la pasa a cada fila; `SessionNotes` vuelve a la vista reducida cuando cambia esa versión. Así se cumple el colapso al recargar o filtrar sin depender de que el texto cambie.
8. **Estilos de la nota.** `.session__main` recibe `flex: 1` y `min-width: 0` para que la línea de la nota tenga un ancho estable, independiente del texto recortado, y la medición no entre en bucle. Una línea con `white-space: nowrap` y `overflow: hidden`; desvanecido con un pseudo-elemento en el borde derecho que va de `transparent` a `var(--surface)`; control superpuesto con fondo de superficie y foco visible; vista expandida con `white-space: pre-wrap` y `overflow-wrap: anywhere`; botones de la fila centrados verticalmente en la mitad del componente, tanto si la nota está expandida como reducida o si no se puede expandir, y disposición apilada actual en móvil.
9. **Cierre.** Actualizar `README.md` (funcionalidad de notas), `AGENTS.md` (estructura de `sessions/`), `DEUDA_TECNICA.md` (B11-4, B11-5 y B11-8 resueltos; B11-6 reescrito para las notas y resuelto al terminar la funcionalidad de expandir/contraer) y `MEMORY.md`. Ejecutar `npm test`, `npm run lint` y la comprobación manual a 375 px.

## Valores de layout

| Token | Valor | Uso |
|---|---|---|
| `--z-modal` | `50` | Capa de los diálogos |
| `--modal-width` | `520px` | Ancho máximo del diálogo |
| `--modal-width-sm` | `400px` | Variante pequeña del diálogo |
| `--modal-gap` | `16px` | Margen del diálogo y cálculo de su alto máximo |
| `--heatmap-controls-width` | `240px` | Panel de controles del calendario |
| `--heatmap-grid-min-width` | `260px` | Ancho mínimo de la rejilla del calendario |
| `--button-min-height` | `42px` | Alto mínimo de los botones de acción |
| `--textarea-min-height` | `56px` | Alto mínimo del área de texto |
| `--field-grow-min-width` | `180px` | Ancho mínimo de un campo de filtro que se expande |
| `--duration-input-width` | `80px` | Ancho preferido del campo de duración |
| `--icon-button-size` | `38px` | Botón de alta de temática |
| `--app-max-width` | `1040px` | Ancho máximo del contenedor |
| `--app-gutter` | `32px` | Margen lateral del contenedor |
| `--progress-height` | `10px` | Alto de la barra de progreso |
| `--subject-track-height` | `8px` | Alto de la barra de temática |
| `--heatmap-cell-size` | `14px` | Tamaño de la celda del calendario |
| `--note-fade-width` | `32px` | Reserva del desvanecido de la nota (nuevo) |

## Archivos afectados

| Archivo | Cambio |
|---|---|
| `frontend/src/styles/tokens.css` | Añadir los 16 tokens de layout de RF-5 más `--note-fade-width`, que es nuevo de esta funcionalidad. |
| `frontend/src/styles/base.css` | Usar `--app-max-width` y `--app-gutter`. |
| `frontend/src/styles/buttons.css` | Usar `--button-min-height`; conservar el foco visible. |
| `frontend/src/styles/forms.css` | `.control:focus-visible`, `.control:focus-within`, `--field-grow-min-width`, `--textarea-min-height`. |
| `frontend/src/styles/modal.css` | `--z-modal`, `--modal-width`, `--modal-width-sm`, `--modal-gap`. |
| `frontend/src/styles/sessions.css` | `--duration-input-width`, `min-width: 0`, `flex: 1` del bloque principal, estilos de nota y alineación de la fila. |
| `frontend/src/styles/heatmap.css` | `--heatmap-controls-width`, `--heatmap-grid-min-width`, `--heatmap-cell-size`. |
| `frontend/src/styles/cards.css` | `--progress-height`. |
| `frontend/src/styles/stats.css` | `--subject-track-height`. |
| `frontend/src/styles/themes.css` | `--icon-button-size`. |
| `frontend/src/sessions/notePreview.js` | Nuevo: normalización y cálculo del texto reducido. |
| `frontend/src/sessions/useNoteLayout.js` | Nuevo: medida del ancho disponible y del texto. |
| `frontend/src/sessions/SessionNotes.jsx` | Nuevo: vista completa, reducida y expandida. |
| `frontend/src/sessions/SessionRow.jsx` | Usar `SessionNotes` en lugar del párrafo plano. |
| `frontend/src/sessions/SessionList.jsx` | Calcular `listVersion` y pasarla a las filas. |
| `frontend/test/styles.test.js` | Guardas de tokens, foco, duración y nota. |
| `frontend/test/sessions/notePreview.test.js` | Nuevo: lógica pura de reducción. |
| `frontend/test/sessions/useNoteLayout.test.jsx` | Nuevo: medida, respaldo y limpieza. |
| `frontend/test/sessions/SessionNotes.test.jsx` | Nuevo: estados, teclado, selección y lector. |
| `frontend/test/sessions/SessionRow.test.jsx` | Ajustar la integración de la nota. |
| `frontend/test/sessions/SessionList.test.jsx` | Nuevo: reinicio de la expansión al llegar un listado nuevo y conservación si la referencia no cambia. |
| `frontend/test/sessions/HistoryView.test.jsx` | Caso de colapso al cambiar filtros. |
| `README.md` | Documentar la vista reducida y los controles de la nota. |
| `AGENTS.md` | Añadir las notas a la descripción de `sessions/`. |
| `DEUDA_TECNICA.md` | B11-4, B11-5 y B11-8 resueltos; B11-6 reescrito para las notas y resuelto al terminar la funcionalidad de expandir/contraer. |
| `MEMORY.md` | Resumen de la feature y decisiones. |

## Decisiones y alternativas

- **Medida con elemento oculto y función pura.** Es fiel a la fuente y al ancho reales, y la función pura se prueba con una medida falsa. Alternativa descartada: medir con canvas (jsdom no lo implementa y exige otra simulación) y contar caracteres (no depende del ancho real).
- **Estado de expansión local con `listVersion`.** Mantiene el componente simple y permite colapsar al recargar sin estado global. Alternativa descartada: guardar los identificadores expandidos en `SessionList` (más props y más estado compartido).
- **Renderizar solo el texto reducido.** El lector de pantalla anuncia exactamente lo visible y se evita ocultar la mitad del texto con atributos de accesibilidad. Alternativa descartada: renderizar el texto completo y recortarlo solo con estilos (el lector leería lo oculto).
- **Desvanecido con pseudo-elemento y `var(--surface)`.** No usa literales de color y funciona sin máscaras. Alternativa descartada: `mask-image` con `currentColor` (más frágil entre navegadores).
- **Foco con `.control:focus-visible`.** Es el mecanismo estándar y no añade JavaScript. Alternativa descartada: detectar la modalidad del último evento para forzar el anillo en todos los controles.
- **Tokens de layout con propiedades CSS.** Los puntos de ruptura quedan como literales porque no admiten `var()` en la media query; se documenta en `tokens.css`.

## Riesgos

- **jsdom no tiene layout ni `ResizeObserver`.** La medida se aísla en `useNoteLayout`; los tests del componente lo mockean y los de la lógica usan una medida falsa. Se añade un respaldo con `window.resize`.
- **El botón superpuesto puede tapar el inicio de la nota.** Se valida a 375 px y en escritorio; si molesta, se ajusta el fondo o la reserva del texto sin cambiar el comportamiento.
- **El desvanecido debe coincidir con el fondo de la fila.** Se usa `var(--surface)`, el mismo fondo de la sesión; se comprueba en Historial y Estadísticas.
- **Un cambio de token puede alterar la apariencia.** Los valores se copian literales y se comparan los estilos calculados a 375 px y en escritorio antes de cerrar.
- **La medida puede entrar en bucle con el redimensionado.** El bloque principal ocupa el ancho disponible (`flex: 1`), así que el ancho no depende del texto recortado; el elemento de medida está fuera del flujo, el estado solo cambia si cambia el resultado y el observador se limpia al desmontar.
- **`listVersion` puede provocar renderizados extra.** Solo cambia cuando llega un array nuevo de sesiones; el coste es bajo y evita conservar expansiones obsoletas.
- **Tests existentes de `SessionRow`, `HistoryView` y `StatsPanel`.** La nota vacía no pinta nada y los textos de las pruebas no cambian; se ajustan solo los casos que dependan del párrafo anterior.

## Verificación contra la constitución

- **Principio 1 (dependencias):** no se añade ninguna dependencia; se usan React, CSS y APIs del navegador ya disponibles.
- **Principio 2 (spec y código):** la spec `009` está aprobada y cada RF tiene caso en el plan de pruebas.
- **Principio 3 (separación):** lógica pura en `notePreview.js`, medida en `useNoteLayout.js`, presentación en `SessionNotes.jsx` y estilos en las hojas por responsabilidad. `SessionRow` solo compone.
- **Principio 4 (tests y lint):** cada cambio lleva test rojo → verde; la mutación por reversión se hará en la verificación de cierre; `npm test` y `npm run lint` bloquean.
- **Principio 5 (datos y secretos):** no se tocan datos, API ni secretos; las notas ya existen en el modelo.
- **Principio 6 (idioma):** textos de interfaz y comentarios en español; identificadores y nombres técnicos en inglés.

## Plan de pruebas (RF → test)

| RF | Caso |
|---|---|
| RF-1 | `styles.test.js`: regla de foco visible para botones, enlaces y controles, incluido `:focus-within` para el foco interno de los campos de fecha; comprobación manual con Tab. |
| RF-2 | `styles.test.js`: el foco cubre también el control de la nota; `SessionNotes.test.jsx` lo enfoca. |
| RF-3 | `styles.test.js`: `.control:focus-visible` y ausencia de `.control:focus`; comprobación manual ratón/teclado. |
| RF-4 | `styles.test.js`: existe `prefers-reduced-motion`. |
| RF-5 | `styles.test.js`: los 16 tokens de RF-5 y `--note-fade-width` están definidos y se usan. |
| RF-6 | `styles.test.js`: las reglas afectadas usan `var(--token)` y no el literal. |
| RF-7 | `styles.test.js`: `min-width: 0` y `max-width: 100%` en duración; medición manual a 375 px. |
| RF-8 | `styles.test.js`: la fila de duración no cambia a columna; comprobación manual a 375 px. |
| RF-9 | Comprobación manual a 375 px en las tres vistas y los diálogos; guarda de `overflow-wrap` en la nota. |
| RF-10 | `SessionNotes.test.jsx`: nota larga → texto reducido y «Mostrar más». |
| RF-11 | `SessionNotes.test.jsx`: nota corta → texto completo y sin control. |
| RF-12 | `SessionNotes.test.jsx`: vacío, espacios, tabuladores y saltos → no pinta nada. |
| RF-13 | `SessionNotes.test.jsx`: clic en control y en texto → expandida y «Mostrar menos». |
| RF-14 | `SessionNotes.test.jsx`: segundo clic → reducida y «Mostrar más». |
| RF-15 | `SessionNotes.test.jsx`: saltos de línea aplanados en reducida. |
| RF-16 | `SessionNotes.test.jsx`: saltos conservados al expandir; `styles.test.js`: `overflow-wrap: anywhere`. |
| RF-17 | `SessionNotes.test.jsx`: cambio de ancho que hace caber la nota → se colapsa y desaparece el control. |
| RF-18 | `HistoryView.test.jsx`: cambiar un filtro colapsa una nota expandida; `SessionList.test.jsx`: un listado nuevo reduce las notas expandidas. |
| RF-19 | `styles.test.js`: reserva del desvanecido y separación de las acciones; comprobación manual. |
| RF-20 | `styles.test.js`: botones de la fila centrados verticalmente en los tres estados (expandida, reducida y no expandible) y fila apilada en móvil; comprobación manual. |
| RF-21 | `SessionNotes.test.jsx`: dos notas se expanden de forma independiente. |
| RF-22 | `SessionNotes.test.jsx`: en reducida solo está el texto recortado; `aria-expanded` y nombre del botón correctos. |
| RF-23 | `SessionNotes.test.jsx`: el foco sigue en el botón tras alternar; si el control desaparece al ensanchar la ventana, el foco pasa a la nota. |
| RF-24 | Comprobación manual a 375 px: formulario, temáticas, borrado y aviso de datos de ejemplo. |
| RF-25 | `SessionNotes.test.jsx`: con selección activa, el clic en el texto no alterna. |

### Casos límite de la spec

| Caso límite | Caso |
|---|---|
| Nota que cabe exactamente en el ancho disponible | `SessionNotes.test.jsx`: con una medida falsa que devuelve justo el ancho del texto, se muestra completo y sin control. |
| Palabra larga o URL sin espacios | `notePreview.test.js`: sin palabras completas previas, corta por carácter; `SessionNotes.test.jsx` y `styles.test.js`: al expandir, `overflow-wrap: anywhere` evita el desbordamiento. |
| Nota con muchos saltos de línea | `SessionNotes.test.jsx`: reducida ocupa una línea; expandida conserva los saltos (cubre RF-15 y RF-16). |
| Varias notas expandidas a la vez | `SessionNotes.test.jsx`: cada nota mantiene su estado de forma independiente (cubre RF-21). |
| Nota expandida y luego editada o eliminada | `HistoryView.test.jsx`: al recargar el listado vuelve a la vista reducida; si se elimina, desaparece. |
| Foco en el control al reducir la nota | `SessionNotes.test.jsx`: el foco permanece en el control y no salta la página (cubre RF-23). |
| Diálogo más alto que la pantalla | Comprobación manual a 375 px: el contenido se desplaza en vertical por dentro, sin scroll horizontal (cubre RF-24). |
| Nombres de temática largos en los diálogos | `styles.test.js`: guarda de contención (`overflow-wrap`); comprobación manual a 375 px. |
| Foco programático al abrir un diálogo | Comprobación manual con teclado y ratón: se aplica la heurística del navegador, sin forzar el indicador tras un clic. |

## Orden de implementación

1. Tokens de layout y guardas de `styles.test.js`.
2. Foco visible y guardas.
3. Duración flexible y guardas; medición manual a 375 px.
4. `notePreview.js` y sus tests.
5. `useNoteLayout.js` y sus tests.
6. `SessionNotes.jsx` y sus tests.
7. `SessionList`/`SessionRow`: integración, `listVersion` y tests de colapso.
8. Estilos de la nota, guardas y comprobación con Chrome DevTools a 375 px.
9. Documentación, `DEUDA_TECNICA.md`, `MEMORY.md` y validación final.

## Fuera de alcance

Lo indicado en la spec: sin rediseño visual, sin cambiar el área de observaciones del formulario, sin editar notas desde el listado, sin conservar la expansión entre recargas, sin paginación ni cambios de API/modelo, sin E2E reales y sin compatibilidad con navegadores antiguos.
