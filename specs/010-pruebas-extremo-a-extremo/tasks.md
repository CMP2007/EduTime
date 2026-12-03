# Tasks 010 — Pruebas de extremo a extremo

> Spec: `specs/010-pruebas-extremo-a-extremo/spec.md` · Plan: `specs/010-pruebas-extremo-a-extremo/plan.md`
> Estado: completada (2026-12-03)

Cada tarea es un cambio pequeño y verificable. El campo «Test» indica qué prueba debe existir
antes de dar la tarea por hecha; si el test no falla sin el cambio (rojo), la tarea no está
terminada. La mutación por reversión se comprueba en la verificación detallada o de cierre.

## T1 — Almacén de datos aislado por configuración

- [x] Añadir en `backend/src/storage/fileStore.js` la resolución de `STUDYTRACK_DATA_DIR` para
      `sessionsFile` y `themesFile`; sin la variable, conservar `backend/data`.
- [x] Confirmar que `writeData` mantiene `mkdir(..., { recursive: true })`; su test existente ya
      cubre la creación de un directorio anidado, no lo dupliques.
- [x] Añadir casos en `backend/test/fileStore.test.js`: ruta por defecto y ruta configurada. Extrae
      una función pura `resolveDataDir(env)` para poder probarla sin depender de la caché de módulos
      de Node.
- [x] Comprobar la mutación: al retirar la lectura de `STUDYTRACK_DATA_DIR`, `fileStore.test.js`
      falla (14/15); restaurado, 15/15 en verde.
- Test: RF de aislamiento (NFR de la spec) y principio 5 de persistencia.
- Hecho cuando: `npm run test --workspace backend` en verde y los tests nuevos fallan si se ignora
  `STUDYTRACK_DATA_DIR` (la creación de directorios ya está cubierta por el test existente).

## T2 — Infraestructura de Playwright y primer escenario

- [x] Instalar `@playwright/test@1.58.2` como dependencia de desarrollo exacta en la raíz y añadir
      el script `test:e2e`.
- [x] Instalar Chromium con `npx playwright install chromium` (paso manual, sin `postinstall`).
- [x] Crear `e2e/playwright.config.js` con backend `3101`, frontend `5174`,
      `VITE_PROXY_TARGET=http://127.0.0.1:3101`, `webServer` en la raíz, `reuseExistingServer:
      false`, un worker, `fullyParallel: false` y `trace: 'retain-on-failure'`. Como
      `@playwright/test@1.58.2` no admite `webServer` por proyecto, `e2e/startBackend.js` limpia
      `e2e/.data` antes de importar el backend; `globalSetup` vuelve a limpiar tras el arranque.
- [x] Crear `e2e/startBackend.js`, `e2e/globalSetup.js` (crea y vacía `e2e/.data` una vez),
      `e2e/globalTeardown.js` (elimina `e2e/.data` al terminar) y `e2e/fixtures.js` (fixture
      automático que vacía el almacén **por API** antes de cada test, página base y helpers). No
      borres `e2e/.data` entre tests: la caché en memoria del backend quedaría desincronizada.
- [x] Ignorar `e2e/.data/` y `test-results/` en `.gitignore`.
- [x] Añadir a `eslint.config.js` un bloque para `e2e/**/*.js` con `globals.node` y
      `globals.browser` (la suite usa `process`, `fs` y `path`; los callbacks de `page.evaluate`
      usan `document` y `window`); así `npm run lint` no falla por globals desconocidos.
- [x] Añadir `e2e/tests/seed-prompt.spec.js` con RF-17: descartar el aviso de datos de ejemplo, el
      almacén sigue vacío y el alta puede continuar.
- Test: RF-17 y aislamiento entre tests.
- Hecho cuando: `npm run test:e2e` ejecuta el escenario en verde, arranca ambos servicios y no toca
  `backend/data`.

## T3 — Alta, validación y corrección de clases

- [x] Crear `e2e/tests/sessions.spec.js` con el alta de una clase de fecha de hoy y comprobar
      historial, minutos del día y horas de la semana (RF-1).
- [x] Cubrir el envío sin temática y con duración inválida, incluida la precedencia del error de
      temática (RF-2).
- [x] Cubrir la corrección del campo afectado y la retirada de alerta y estado inválido (RF-3).
- Test: RF-1, RF-2 y RF-3.
- Hecho cuando: los escenarios pasan con `npx playwright test e2e/tests/sessions.spec.js` y fallan
  si no se actualizan las métricas de Inicio o si no se retira el error.

## T4 — Edición de clase y fallo de red al guardar

- [x] Añadir a `sessions.spec.js` la edición de una clase y comprobar que el historial y las
      métricas cambian sin duplicar (RF-4).
- [x] Simular el fallo de red al guardar un alta y una edición con `page.route(...).abort()`;
      comprobar formulario abierto, mensaje visible y reintento con éxito (RF-14).
- Test: RF-4 y RF-14.
- Hecho cuando: el escenario pasa, el reintento guarda una sola clase y el mensaje desaparece.

## T5 — Borrado de clase y fallo de red al borrar

- [x] Crear `e2e/tests/delete-session.spec.js` con la confirmación y cancelación del borrado (RF-5).
- [x] Simular el fallo de red al borrar, comprobar la confirmación abierta, el mensaje y el
      reintento con éxito (RF-15).
- Test: RF-5 y RF-15.
- Hecho cuando: cancelar no modifica nada, confirmar elimina la clase y actualiza las métricas de
  Inicio, y el reintento tras el fallo completa el borrado.

## T6 — Filtros y rango de fechas invertido

- [x] Añadir a `sessions.spec.js` los filtros de fecha, temática y texto sobre observaciones,
      combinados (RF-6).
- [x] Cubrir el rango de fechas invertido: aviso, sin nueva consulta y listado anterior intacto
      (RF-7).
- Test: RF-6 y RF-7.
- Hecho cuando: cada filtro reduce el listado correctamente y el rango invertido no borra el
  listado previo.

## T7 — Navegación, historial y caso móvil

- [x] Crear `e2e/tests/navigation.spec.js` con el cambio de pestaña, la actualización de la
      dirección y la conservación de la pestaña al recargar (RF-8).
- [x] Cubrir Atrás/Adelante cerrando el formulario, la confirmación de borrado y el gestor de
      temáticas (RF-9).
- [x] Ejecutar un caso de navegación con viewport `375 × 667` (alcance móvil aprobado) y comprobar
      que no hay scroll horizontal en las vistas y diálogos recorridos.
- Test: RF-8, RF-9 y caso móvil.
- Hecho cuando: la URL y la pestaña se conservan, los diálogos se cierran, no hay scroll horizontal
  a 375 px y el caso móvil pasa.

## T8 — Gestión de temáticas y fallos de red

- [x] Crear `e2e/tests/themes.spec.js` con la creación desde la gestión y su disponibilidad para
      registrar clases (RF-10).
- [x] Cubrir nombre vacío o solo espacios, más de 80 caracteres y duplicado ignorando mayúsculas,
      tildes y espacios extremos (RF-11).
- [x] Cubrir el renombrado de una temática con clases, sin alterar horas (RF-12), y el borrado con
      reasignación, eliminación y cancelación (RF-13).
- [x] Simular fallos de red al crear, renombrar y eliminar temáticas, con reintento posterior
      (RF-18).
- Test: RF-10 a RF-13 y RF-18.
- Hecho cuando: los escenarios pasan y cada reintento completa la operación sin duplicados.

## T9 — Alta inline y única temática con clases

- [x] Crear `e2e/tests/inline-theme.spec.js`: abrir y cerrar el campo sin cerrar el formulario,
      crear la temática, comprobar que queda seleccionada y guardar la clase (RF-19).
- [x] Crear `e2e/tests/delete-only-theme.spec.js`: sin reasignación disponible, eliminar la
      temática junto con sus clases y comprobar que cancelar no modifica nada (RF-20).
- Test: RF-19 y RF-20.
- Hecho cuando: la clase se guarda con la temática creada inline y el borrado de la única temática
  se comporta como describe la spec.

## T10 — Accesibilidad y cierre

- [x] Crear `e2e/tests/accessibility.spec.js` con el snapshot del árbol de accesibilidad para la
      alerta, la temática y la duración (RF-16), incluida la retirada del estado inválido (RF-3).
- [x] Ejecutar la suite completa y comprobar que no deja residuos en `e2e/.data`.
- [x] Actualizar `DEUDA_TECNICA.md` (estado de B0-7) y `MEMORY.md` con lo aprendido y el comando
      `npm run test:e2e`.
- [x] Documentar la suite en `README.md` y `AGENTS.md`: comando, instalación de Chromium,
      aislamiento en `e2e/.data` y `STUDYTRACK_DATA_DIR`. `EJECUCION.md` se elimina por ser una
      guía temporal.
- Test: RF-3 y RF-16; cierre de la matriz RF → test.
- Hecho cuando: `npm test`, `npm run lint` y `npm run test:e2e` están en verde y la deuda queda
  actualizada.

## Orden y dependencias

T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10.

T1 debe cerrarse antes de T2 porque la suite necesita el almacén aislado. T2 es la base de todas
las tareas E2E. T3 y T4 comparten `sessions.spec.js`; T5 crea su propio archivo. T8 y T9 comparten
la gestión de temáticas, pero se separan por flujo (gestión frente a inline/única temática). T10
depende de que existan los errores de validación de T3 y de que la suite completa sea estable.
