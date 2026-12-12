# Deuda técnica — registro histórico

> **Qué es.** Este documento conserva los 70 hallazgos de la auditoría de calidad que se hizo
> sobre StudyTrack antes de adoptar SDD, y cómo se resolvió cada uno. Es un registro histórico:
> no se añaden ítems nuevos ni se reabre. El trabajo futuro se planifica con specs (`specs/`).
>
> **Estado.** 70 de 70 resueltos; 0 pendientes. El proyecto sigue en desarrollo: no tener deuda
> abierta no significa que esté terminado.

## Cómo leerlo

- **ID** `B<n>-<m>`: bloque `n` de la auditoría y hallazgo `m`; se mantiene aunque cambie el orden.
- **Severidad**: impacto estimado al detectar el hallazgo; se conservan los matices originales
  (`baja-media`, `media-alta`, `muy baja`, `trivial`).
- **Resolución**: qué se hizo y la evidencia que lo demuestra (spec, commit o tests). Las
  referencias citan archivo y símbolo, no números de línea.
- **Alcance**: los ítems son anteriores a SDD. Las specs 001–010 son el trabajo posterior que
  aplicó la metodología y cerró parte de esta deuda.
- **Contexto**: el detalle cronológico de cada cierre está en `MEMORY.md` y en la spec
  correspondiente; aquí solo se conserva lo esencial.

## Balance

Los 70 ítems se cerraron entre el 17 de octubre y el 3 de diciembre de 2026. Diez specs
concentran los cambios de comportamiento; el resto se resolvió con configuración, refactors o
tests sin cambio observable. No queda ningún ítem en curso ni pendiente.

## Bloque 0 — Mapa general y arquitectura

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B0-1 | Constantes de dominio duplicadas entre backend y frontend | media | Fuente única en `packages/domain-constants`, importada por backend y frontend; refactor `46c0d4c`. |
| B0-2 | Sin tests ni linter configurado | alta | Tests de backend con `node --test` y ESLint con flat config; commit `6e4c1d5`. |
| B0-3 | Persistencia acoplada al proceso (condiciones de carrera) | media-alta | Repositorio fábrica con lectura *single-flight*, cola de escrituras y tmp único; commit `158b325` y tests del repositorio. |
| B0-4 | `README.md` desincronizado con la regla real de racha | baja | README corregido: racha = días consecutivos con meta cumplida (≥180 min), viva hasta fin del día y con récord. |
| B0-5 | Patrón `version` / refresh por props (invalidación gruesa) | media | `DataRefreshContext` con versiones por recurso; `App` refresca y los hooks descartan respuestas obsoletas con `requestId`. |
| B0-6 | Sin TypeScript ni validación del contrato de datos | media-alta | `packages/domain-contracts` con JSDoc y validadores en runtime; se valida en el borde del frontend y en tests del backend. Spec 002. |
| B0-7 | Sin tests de frontend ni E2E | alta | Vitest + Testing Library + jsdom y 31 escenarios E2E con Playwright (`npm run test:e2e`); la comprobación del árbol de accesibilidad sustituye al lector de pantalla real. Spec 010. |

## Bloque 1 — Cimientos y configuración

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B1-1 | Falta `"engines"` (versión de Node) en los `package.json` | baja-media | `engines` de Node y npm en los tres `package.json` (2026-10-30). |
| B1-2 | Sin scripts de `test`/`lint` en los paquetes | baja | Scripts en raíz y por workspace; commit `6e4c1d5`. |
| B1-3 | Proxy de Vite acoplado al puerto `3001` | baja | `VITE_PROXY_TARGET` con `3001` como valor por defecto; después se añadió `loadEnv` (B1-10). |
| B1-4 | `.gitignore` con entradas redundantes de `node_modules` | trivial | Solo queda `node_modules/`; se retiraron las entradas por workspace. |
| B1-5 | Estructura/funcionalidades duplicadas: `README.md` vs `AGENTS.md` | baja | `README.md` es la fuente oficial; `AGENTS.md` conserva lo operativo y remite a él. |
| B1-6 | Configuración de red permisiva (`cors()` abierto + `--host 0.0.0.0`) | baja | CORS eliminado, frontend en `localhost` y backend en `127.0.0.1` por defecto. Spec 003. |
| B1-7 | El proxy de Vite no se usa: URL absoluta de la API | baja | `client.js` usa `/api` relativa y el proxy reenvía al backend. Spec 003. |
| B1-8 | Dependencias con vulnerabilidades conocidas (`esbuild`/`vite`) | media | Actualizados `concurrently` y `source-map-js`; Vite 8.3.4 y plugin React 6.1.2; `npm audit` sin vulnerabilidades. |
| B1-9 | Mayores de dependencias pendientes (`react` 19, `express` 5, `concurrently` 10) | media | `concurrently` 10.0.6, `express` 5.3.0 y React 19.3.1; `npm dedupe` y versiones exactas (commits `cded6f2`, `b6a9e51`, `eaa9b69`). |
| B1-10 | El proxy de Vite no lee `.env` | baja | `loadEnv(mode, rootDir, 'VITE_')` lee el `.env` de la raíz; el entorno del proceso tiene prioridad. Spec 003. |
| B1-11 | Bind del backend a todas las interfaces (`*:3001`) | baja | `serverConfig` usa `127.0.0.1` por defecto y `HOST` queda como override explícito. Spec 003. |

## Bloque 2 — Backend: arranque y composición

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B2-1 | JSON malformado responde 500 en lugar de 400 | media | El handler respeta cualquier 4xx y traduce `entity.parse.failed` a 400; tests de `app`. |
| B2-2 | `app.js` acoplado a `ValidationError` de sessions | baja-media | `AppError` en `errors.js`; el handler decide por `error.status` (2026-10-25). |
| B2-3 | Boilerplate de `try/catch` en cada ruta | baja | Retirados: Express 5 reenvía los rechazos `async` al middleware de errores (2026-11-07); tests de `app`. |
| B2-4 | Sin logging de peticiones/errores | baja | `createRequestLogger` registra método, ruta, estado y duración; los 500 se registran saneados (2026-11-07). |

## Bloque 3 — Backend: persistencia y tiempo

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B3-1 | Fichero JSON corrupto se trata como vacío | media-alta | `readData` distingue `ENOENT` de contenido inválido y falla sin tocar el fichero; commit `158b325` y tests de `fileStore`. |
| B3-2 | `fromDateString` no valida la entrada | baja | Valida con `domain-dates` y lanza `RangeError`; tests de `date` y `app`. Spec 004. |
| B3-3 | `enumerateDays` trunca en silencio a 4000 días | baja | `MAX_RANGE_DAYS = 4000` y `RangeError` en vez de truncar; tests de `date`. Spec 004. |
| B3-4 | Periodos inválidos degradan en silencio a `week` | baja | `statsService` valida `period`/`heatmap` y responde 400; `getRange` lanza `RangeError` con periodos desconocidos (2026-10-25). |

## Bloque 4 — Backend: dominio de sesiones

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B4-1 | `sessionsService.getById` sin usar (código muerto) | baja | Eliminado; no tenía consumidor y no existe `GET /api/sessions/:id` (2026-11-10). |
| B4-2 | Update parcial de duración exige horas y minutos juntos | baja-media | La parte ausente vale 0; `PUT` sin duración conserva y ajusta a 15–1439; `durationMinutes` directo se ignora. Spec 005. |
| B4-3 | `clone` superficial en el repositorio | baja | `structuredClone` en salida y entrada de `findAll`/`findById`/`insert`/`update`; tests del repositorio (2026-11-10). |
| B4-4 | Filtros `from`/`to` sin validar | baja | `normalizeFilter` valida las fechas y rechaza el rango invertido con 400; tests del servicio y de `app`. Spec 004. |
| B4-5 | El seed se persiste sin pasar por la validación del servicio | baja | `validateSessionInput` se comparte entre servicio y `buildSeed`; la semilla se valida antes de escribirla (2026-11-10). |

## Bloque 5 — Backend: dominio de estadísticas

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B5-1 | Sin tests en la lógica crítica de estadísticas | alta | `stats.service.test.js` cubre racha, meta, periodos, resumen y heatmap con repositorio simulado; commit `6e4c1d5`. |
| B5-2 | Agrupación por temática por título exacto (sin normalizar) | baja | Catálogo con `themeId` estable y nombre único normalizado; las estadísticas agrupan por `themeId`. Spec 006. |
| B5-3 | Racha recalculada en cada petición (sin caché) | baja | `createStreakMemo` memoiza por día de referencia y fechas con meta; de ~9 ms a ~1,5 ms con 3650 clases (2026-11-15). |
| B5-4 | Meta diaria fija (180) y duplicada backend/frontend | baja | `GOAL_MINUTES` en `domain-constants`; backend y frontend la importan de ahí (refactor `46c0d4c`). La meta pasó a ser configurable en la feature 014 (versiones por fecha); `GOAL_MINUTES` queda como valor por defecto. |

## Bloque 6 — Frontend: arranque y orquestación

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B6-1 | Sin Error Boundary (un error deja la pantalla en blanco) | media | `ErrorBoundary` con fallback en español envuelve el `main` con `key={tab}`; tests del componente. |
| B6-2 | Error de borrado no gestionado (se traga el fallo) | media | `catch` guarda `deleteError` y `ConfirmDialog` lo muestra con `role="alert"`; tests de `App` y del diálogo. |
| B6-3 | Sin enrutado/URL (recargar siempre vuelve a Inicio) | baja | Hash `#/inicio`, `#/historial`, `#/estadisticas` con normalización y Atrás/Adelante. Spec 007. |
| B6-4 | `App` accede a la API directamente (mezcla capas) | baja | Escrituras en `useSessionMutations`; `App` solo orquesta pestaña, diálogos y avisos. Spec 007. |
| B6-5 | Fecha cruda `YYYY-MM-DD` en el diálogo de borrado | baja | `buildDeleteMessage` usa `formatDateLong` y omite la fecha si no es válida. Spec 007. |
| B6-6 | Sin test del reintento tras un error de guardado o borrado | baja | Dos casos de reintento en `App.test.jsx` (guardado y borrado), verificados por mutación (2026-11-18). |

## Bloque 7 — Frontend: red y datos

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B7-1 | `request` pierde el código de estado HTTP | media | `ApiError` con `status` en archivo propio; `request` lo lanza con el estado de la respuesta; tests de `client`. |
| B7-2 | Sin cancelación ni orden de respuestas (race en los hooks) | baja-media | `requestId` para descartar respuestas viejas y `AbortController` en los tres hooks de lectura; 20 tests y 11 mutaciones (2026-11-18). |
| B7-3 | Merge de cabeceras frágil (`Content-Type` se puede borrar) | baja | `request` fusiona las cabeceras del llamador con las de por defecto; tests de `client` (2026-11-18). |
| B7-4 | `Content-Type` enviado también en peticiones `GET` | muy baja | Solo se añade cuando hay `body`; `GET` y `DELETE` sin cuerpo dejan de enviarla (2026-11-18). |

## Bloque 8 — Frontend: utilidades y componentes base

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B8-1 | Formateadores de fecha sin validar (producen `Invalid Date`) | baja-media | `fromDateString` devuelve `null`, los formateadores `''` y `weekdayIndex` `null`; el heatmap omite días inválidos. Spec 004. |
| B8-2 | `Modal` sin focus trap, sin restaurar foco ni bloquear scroll | media | Foco inicial, trampa de Tab, restauración al disparador y bloqueo del scroll; el fondo ya no cierra. Spec 001. |
| B8-3 | `goalProgress` sin límite inferior (acepta negativos) | baja | Acotado a 0–100 con `Math.max(0, Math.min(100, …))`; tests de `time` (2026-11-18). |
| B8-4 | Lógica «lunes = 0» duplicada (`formatDateLong` vs `weekdayIndex`) | baja | Helper único `weekdayIndexFromDate` compartido por ambas funciones; test de coherencia (2026-11-18). |
| B8-5 | `combineDuration` convierte valores inválidos en `0` en silencio | muy baja | `combineDuration` se retira; `parseDurationInput` valida y devuelve enteros listos para enviar. Spec 008. |

## Bloque 9 — Frontend: feature Historial

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B9-1 | Validación de dominio duplicada en `SessionForm` | baja-media | `SessionForm` importa `DURATION_MIN` y `NOTES_MAX` de `domain-constants`; no quedan copias locales (2026-11-17). |
| B9-2 | Búsqueda sin `debounce` (una petición por pulsación) | media | `useDebouncedValue` espera 300 ms antes de consultar; el campo responde al instante (2026-11-20). |
| B9-3 | Límite de duración: mensaje y máximo no validado en JS | baja | El formulario valida 1439 min con su propio mensaje y `noValidate`; tests de `durationInput` y `SessionForm`. Spec 008. |
| B9-4 | Mensajes de error del formulario sin rol accesible | baja | Un solo `role="alert"` con `id`, `aria-describedby` y `aria-invalid` en los controles afectados. Spec 008. |
| B9-5 | Filtros `from`/`to` sin comprobar rango invertido | baja | `useSessions` detecta el rango invertido, cancela la petición y no consulta; `HistoryView` muestra un aviso. Spec 004. |
| B9-6 | `Number(...)` con fallback a 0 enmascara entradas inválidas | muy baja | El envío usa los enteros de `parseDurationInput`; ya no hay conversión silenciosa a 0. Spec 008. |

## Bloque 10 — Frontend: feature Inicio/Estadísticas

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B10-1 | `StatsPanel` refiltra el periodo en cliente y carga todas las clases | media | Pide las clases con el rango `from`/`to` de `/api/stats`; `useSessions` acepta `enabled` para esperar al rango (2026-11-21). |
| B10-2 | `PERIOD_OPTIONS` duplica `PERIODS` del backend | baja | `PERIODS` y `PERIOD_OPTIONS` en `domain-constants`; `PeriodFilter` y `stats.service` importan de ahí (2026-11-17). |
| B10-3 | Umbrales del heatmap (`level`) hardcodeados sin documentar | baja | Escala en `heatmapLevel.js` con `HEATMAP_THRESHOLDS` (60, 120 y meta) y leyenda derivada; tests (2026-11-22). |
| B10-4 | `buildColumns` asume serie contigua y no rellena la última semana | baja | Rejilla construida por fecha, con orden, huecos internos y última semana completa; tests (2026-11-22). |
| B10-5 | Tarjetas con `?? 0` silencian cambios de forma del contrato | baja | La validación de B0-6 hace visible el error en vez de pintar 0; los `?? 0` quedan como defensa local. Spec 002. |
| B10-6 | El error/estado de `useSessions` en `StatsPanel` no se muestra | baja-media | `StatsPanel` combina `loading`/`error` de `useSessions` y `useStats` antes de pasarlos a `SessionList`; tests. |

## Bloque 11 — Frontend: estilos

| ID | Debilidad | Severidad | Resolución |
|----|-----------|-----------|------------|
| B11-1 | Colores hardcodeados mezclados con variables CSS | baja | Tokens semánticos en `:root`; ninguna hoja usa literales de color fuera de él; tests de estilos (2026-11-26). |
| B11-2 | Estilos de elemento globales (`input/select/textarea`) con posible fuga | baja | Declaraciones compartidas en `.control` y variante `.control--textarea`; 17 controles con clase explícita; tests. |
| B11-3 | `styles.css` monolítico (771 líneas) | baja-media | `frontend/src/styles/` con `index.css` como manifiesto y 12 hojas por responsabilidad, ninguna de más de 200 líneas; tests (2026-11-26). |
| B11-4 | Sin `:focus-visible` ni `prefers-reduced-motion` | baja | `prefers-reduced-motion` respetado; foco visible en botones, enlaces y `.control` con teclado. Spec 009. |
| B11-5 | Valores mágicos de layout sin tokens | baja | 16 tokens de layout en `tokens.css` más `--note-fade-width`; las hojas los consumen con `var(...)`. Spec 009. |
| B11-6 | Notas del historial sin vista reducida ni expansible | muy baja | Nota en una línea con desvanecido y «Mostrar más»/«Mostrar menos» cuando no cabe; el `textarea` mantiene `resize: none` por diseño. Spec 009. |
| B11-7 | Barra de pestañas con overflow horizontal a 375 px | baja | La media query de 560 px hace que `.tabs` envuelva los botones; medido sin scroll a 375 y 320 px; fix `e7babd3`. |
| B11-8 | El campo de duración del formulario desborda su contenedor a 375 px | baja | `min-width: 0`, `width: var(--duration-input-width)` y `max-width: 100%`; medido a 375 px sin desbordamiento. Spec 009. |

## Cierre

No quedan ítems pendientes. La deuda descrita aquí es anterior a SDD y se considera cerrada. Las
funcionalidades nuevas y los cambios de comportamiento se planifican con `/feature` y specs; este
registro no se amplía. Si aparece deuda nueva, debe abrirse una spec o un issue y no reabrir este
documento.
