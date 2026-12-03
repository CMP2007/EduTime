# Plan 010 — Pruebas de extremo a extremo

> Especificación: [`spec.md`](spec.md) (aprobada, 2026-12-02)
> Estado: aprobado (2026-12-02)

## Enfoque general

Añadir una suite de extremo a extremo con **Playwright** que ejecute Chromium contra la aplicación
real (frontend, backend y persistencia en ficheros), en un entorno aislado: almacén temporal por
ejecución y puertos propios. La suite tendrá un comando separado de `npm test` y no participará en
la puerta de calidad obligatoria.

Se conservan las capas actuales: la suite solo ejerce la interfaz y la API reales. No se añaden
código de producción ni atajos en la aplicación para facilitar las pruebas, salvo la **inyección
explícita de la ruta de datos** en el arranque del backend (una opción de configuración, no un
comportamiento nuevo para el usuario).

## Decisiones técnicas

| Decisión | Elección | Alternativa descartada | Por qué |
| --- | --- | --- | --- |
| Herramienta | Playwright `@playwright/test`, versión fija `1.58.2` | Cypress o Selenium | Playwright es la dependencia aprobada por el usuario; incluye servidores de prueba, intercepción de red y snapshot del árbol de accesibilidad en la misma herramienta. |
| Ubicación | `e2e/` en la raíz, con `e2e/playwright.config.js` y `e2e/tests/*.spec.js` | `frontend/e2e/` bajo el workspace | La suite cruza los dos workspaces y el almacén del backend; ubicarla en la raíz evita que parezca propiedad exclusiva del frontend. |
| Comando | `npm run test:e2e` en la raíz (`playwright test --config=e2e/playwright.config.js`) | Añadirlo a `npm test` | El usuario exige un comando separado. `npm test` sigue siendo solo unitario/integración/contrato. |
| Dependencias | `@playwright/test` como `devDependencies` de la raíz, versión exacta | Instalarlo en `frontend` | La suite no pertenece a un workspace. `save-exact=true` y `ignore-scripts=true` ya fijan versión y evitan instalaciones automáticas. |
| Navegador | Chromium de escritorio; un caso con viewport `375 × 667` | Firefox/WebKit o dispositivos emulados | Coincide con el alcance aprobado. El caso móvil cambia solo el viewport, sin simular un dispositivo. |
| Instalación del navegador | `npx playwright install chromium`, ejecutado manualmente antes de la primera carrera | `npm install` con `postinstall` | `ignore-scripts=true` impide la instalación automática; dejarla como paso manual evita sorpresas y mantiene `npm install` determinista. |
| Arranque de servicios | `webServer` en la raíz con array: backend y frontend, `reuseExistingServer: false`, `timeout: 120 s`; `e2e/startBackend.js` limpia `e2e/.data` antes de importar el backend | `webServer` por proyecto, levantar los servidores a mano o reutilizar los de desarrollo | La suite debe ser repetible y no debe tocar los servidores ni los datos del usuario. `@playwright/test@1.58.2` no admite `webServer` por proyecto; el arranque en raíz obliga a limpiar antes de importar el backend. `reuseExistingServer: false` evita conectarse a procesos ajenos. |
| Puertos | Backend `3101` y frontend `5174`, fijos y libres | Puertos aleatorios | Son los puertos por defecto desplazados; son previsibles para la configuración del proxy y no colisionan con `3001`/`5173` mientras se desarrolla. |
| Almacén aislado | Directorio `e2e/.data/` creado y vaciado al inicio por `startBackend.js` (antes de importar el backend) y de nuevo por `globalSetup`; la ruta se pasa al backend con la variable de entorno nueva `STUDYTRACK_DATA_DIR` | Copiar y restaurar `backend/data` | El usuario trabaja con datos reales; copiarlos y restaurarlos es arriesgado. Una variable de configuración explícita es más simple y no altera el arranque normal. Limpiar antes del arranque evita que un JSON incoherente de una ejecución fallida impida validar los datos. |
| Configuración del backend | `fileStore.js` calcula los ficheros desde `process.env.STUDYTRACK_DATA_DIR` si está definido y **crea el directorio con `mkdir(..., { recursive: true })`** antes de escribir; si no, mantiene `backend/data` | `globalSetup` sobrescribiendo `backend/data` | Separa configuración de datos, permite el arranque aunque el directorio aún no exista y evita cualquier escritura fuera del directorio aislado. Es un cambio pequeño y cubierto por tests unitarios nuevos. |
| Datos iniciales | Cada test parte de un almacén sin datos (el primer test, sin `sessions.json` ni `themes.json`; los siguientes, vaciados por API), de modo que la aplicación ofrece cargar datos de ejemplo; el escenario de RF-17 descarta el ofrecimiento | Crear `[]` al arrancar | Así se comprueba RF-17 sin falsear el estado de primer arranque. |
| Simulación de red | `page.route('**/api/...', route => route.abort('internetdisconnected'))`, se retira con `unroute` antes del reintento | Apagar el backend | Permite fallar solo la petición implicada y reintentar en el mismo navegador sin reiniciar servicios. |
| Accesibilidad | `expect(locator).toMatchAriaSnapshot(...)` sobre el diálogo o el formulario | Comprobar atributos `aria-*` con `toHaveAttribute` | El usuario pidió comprobar el árbol de accesibilidad, no el marcado. El snapshot expone rol, nombre, descripción y `[invalid]`. |
| Aserciones de estado | Por interfaz y por URL; la persistencia se comprueba **dentro del propio test** (recarga de la página o lectura puntual del JSON temporal como apoyo) | Usar `afterAll` para leer el JSON o para aislar el estado | El objetivo es verificar el flujo del usuario y que cada test sea autónomo. `afterAll` no debe ser el mecanismo de aislamiento. |
| Aislamiento entre tests | Contexto y página nuevos por test (comportamiento de Playwright) **más un fixture automático de ámbito test que vacía el almacén por API antes de cada test**; `globalSetup` solo prepara el directorio al inicio | Borrar `e2e/.data` entre tests o confiar en que `globalSetup` deje el almacén limpio para toda la suite | Los repositorios del backend cachean en memoria; borrar archivos por debajo dejaría datos viejos en la caché. La API mantiene archivos y caché coherentes. `globalSetup` se ejecuta una vez; si un test escribe datos, el siguiente los vería. |
| Encadenamiento de escenarios | **Ningún archivo encadena escenarios**: cada test prepara sus propios datos y no depende de otro | Compartir estado entre tests del mismo archivo para ahorrar pasos | Un test que falla no debe arrastrar a los siguientes; el estado compartido oculta fallos y rompe la repetibilidad. |
| Paralelismo | `fullyParallel: false` y un solo worker | Paralelismo por fichero | Varios tests escriben el mismo almacén temporal; el orden y el estado son más importantes que la velocidad. |
| Reportes | Lista por defecto y traza solo en fallo (`trace: 'retain-on-failure'`) | HTML report persistente | Suficiente para depurar sin generar artefactos permanentes. `test-results/` y `e2e/.data/` se ignoran en git. |

## Estructura prevista

```text
e2e/
  playwright.config.js       # puertos, baseURL, webServer, navegador, trazas
  startBackend.js            # limpia e2e/.data antes de importar el backend
  globalSetup.js             # crea y vacía e2e/.data una vez al inicio de la ejecución
  globalTeardown.js          # elimina e2e/.data al terminar la ejecución completa
  fixtures.js                # fixture automático que vacía el almacén por API antes de cada test,
                             # página con aviso de datos de ejemplo descartado y helpers
  tests/
    sessions.spec.js         # RF-1 a RF-4, RF-6, RF-7, RF-14 (red al guardar alta o edición)
    delete-session.spec.js   # RF-5, RF-15 (red al borrar)
    navigation.spec.js       # RF-8, RF-9
    seed-prompt.spec.js      # RF-17
    themes.spec.js           # RF-10 a RF-13, RF-18 (red al gestionar temáticas)
    inline-theme.spec.js     # RF-19
    delete-only-theme.spec.js# RF-20
    accessibility.spec.js    # RF-3, RF-16
```

Un archivo, una responsabilidad, según el principio 3. Los helpers compartidos viven en `fixtures.js`;
no se mezclan flujos de dominio en un mismo archivo.

### Aislamiento de estado

- `globalSetup` se ejecuta **una sola vez por ejecución completa**: crea `e2e/.data/` si no existe y
  elimina su contenido (`sessions.json`, `themes.json` y cualquier resto). No se ejecuta entre tests.
  Como `@playwright/test@1.58.2` no admite `webServer` por proyecto, los servidores viven en la raíz
  y `e2e/startBackend.js` limpia `e2e/.data` **antes de importar** el backend; `globalSetup` vuelve
  a limpiar tras el arranque.
- `globalTeardown` elimina `e2e/.data/` al terminar la ejecución completa, tal como exige el NFR de
  aislamiento. Los servidores se detienen antes, así que no quedan procesos escribiendo.
- `fixtures.js` define un **fixture automático de ámbito test** que vacía el almacén **a través de
  la API** antes de cada test: lista y elimina clases y luego temáticas. No borra `e2e/.data` entre
  tests porque el backend cachea en memoria y quedaría desincronizado. Como `fullyParallel: false`
  y hay un solo worker, no hay carreras entre tests.
- La fixture `appPage` abre la aplicación y, cuando corresponde, descarta el aviso de datos de
  ejemplo para que el test empiece en Inicio. El test de RF-17 usa la fixture base sin descartarlo.
- **Ningún archivo encadena escenarios**: cada test declara los datos que necesita y verifica su
  propio resultado. El estado que escribe un test no se reutiliza en el siguiente.
- La persistencia se comprueba dentro del test (por ejemplo, recargando la página o leyendo el JSON
  temporal de forma puntual). No se usa `afterAll` ni para leer el almacén ni para limpiarlo.

## Cambios en código existente

1. `backend/src/storage/fileStore.js`: aceptar `STUDYTRACK_DATA_DIR` y derivar `sessionsFile` y
   `themesFile` de él. La escritura ya crea el directorio con `mkdir(..., { recursive: true })`;
   se conserva ese comportamiento y se cubre con un test usando la ruta configurada. Sin la
   variable, el comportamiento es el actual (`backend/data`).
2. `backend/test/fileStore.test.js`: nuevos casos para la ruta configurada y para la ruta por defecto
   (la creación de directorios que falten ya está cubierta por el test existente).
3. `package.json`: script `test:e2e`.
4. `eslint.config.js`: añadir un bloque para `e2e/**/*.js` con `globals.node` y `globals.browser`:
   la suite y su configuración usan `process`, `fs` y `path`, y los callbacks de `page.evaluate`
   usan `document` y `window`.
5. `.gitignore`: ignorar explícitamente `e2e/.data/` y `test-results/`.
6. `e2e/playwright.config.js`: los `webServer` de backend y frontend van en la raíz. Como
   `@playwright/test@1.58.2` no admite `webServer` por proyecto, `e2e/startBackend.js` limpia
   `e2e/.data` antes de importar el backend. El del frontend recibe
   `VITE_PROXY_TARGET=http://127.0.0.1:3101` en su entorno, para que el proxy de Vite apunte al
   backend de pruebas y no al de desarrollo. No se modifica `frontend/vite.config.js`, que ya lee
   esa variable del proceso con prioridad sobre `.env`.

La nueva capa se documenta en `README.md` (comando, instalación de Chromium, aislamiento de
datos y `STUDYTRACK_DATA_DIR`) y en `AGENTS.md` (comando, estructura `e2e/` y la misma
configuración). `MEMORY.md` y `DEUDA_TECNICA.md` se actualizan al cerrar. `EJECUCION.md` es una
guía temporal de ejecución: se elimina cuando la feature queda cerrada y lo vigente vive en este
plan y en `tasks.md`.

## Mapa RF → verificación

| RF | Escenario E2E |
| --- | --- |
| RF-1 | Alta con fecha de hoy; historial, minutos del día y horas de semana (Inicio). |
| RF-2 | Envío sin temática y duración inválida; prevalencia de temática; sin guardado. |
| RF-3 | Corregir temática o duración retira alerta e inválido; se cubre también en accesibilidad. |
| RF-4 | Editar una clase; historial y métricas cambian sin duplicar. |
| RF-5 | Borrar con confirmación; cancelar no cambia nada. |
| RF-6 | Filtros de fecha, temática y texto sobre observaciones, combinados. |
| RF-7 | Rango de fechas invertido: aviso, sin consulta y listado anterior intacto. |
| RF-8 | Cambio de pestaña actualiza la dirección y la recarga conserva la pestaña. |
| RF-9 | Atrás/Adelante cierran formulario, confirmación y gestor de temáticas. |
| RF-10 | Crear temática desde la gestión; queda disponible para registrar clases. |
| RF-11 | Crear temática vacía (solo espacios), >80 caracteres y duplicado sin tildes/mayúsculas. |
| RF-12 | Renombrar temática con clases; nombre nuevo en historial y estadísticas, horas iguales. |
| RF-13 | Eliminar temática con clases; reasignar o eliminar; cancelar sin cambios. |
| RF-14 | Fallo de red al guardar una clase (alta y edición): formulario abierto, mensaje y reintento con éxito. |
| RF-15 | Fallo de red al eliminar una clase: confirmación abierta, mensaje y reintento con éxito. |
| RF-16 | Snapshot del árbol de accesibilidad para temática y duración. |
| RF-17 | Aviso de datos de ejemplo descartado; el almacén sigue vacío y el alta puede continuar. |
| RF-18 | Fallo de red al crear, renombrar y eliminar temática desde la gestión; reintento. |
| RF-19 | Alta de temática desde el formulario: creada, seleccionada y clase guardada. |
| RF-20 | Única temática con clases: sin reasignación, eliminar junto con las clases, cancelar sin cambios. |
| NFR móvil | Caso a 375 px: navegación y alta operativas, sin scroll horizontal en vistas y diálogos. |

## Riesgos y mitigaciones

- **El navegador no está instalado**: instrucción explícita en el plan; `npm run test:e2e` fallará
  con un mensaje claro hasta ejecutar `npx playwright install chromium`.
- **Puertos ocupados**: `reuseExistingServer: false` impide reutilizar servicios ajenos; la
  configuración usa puertos distintos a los de desarrollo.
- **El proxy de Vite apunta al backend equivocado**: `webServer` del frontend recibe
  `VITE_PROXY_TARGET=http://127.0.0.1:3101` por entorno; el proceso tiene prioridad sobre `.env`.
- **Tests frágiles por texto**: se usan selectores por rol y nombre accesible, no clases CSS ni
  texto exacto largo. El texto de errores se comprueba con el snapshot de accesibilidad o con
  expresiones regulares cortas.
- **El directorio de datos no existe**: `fileStore.js` lo crea con `mkdir(..., { recursive: true })`
  antes de escribir; la lectura ya devuelve `null` si el fichero no existe.
- **Orden de arranque y limpieza**: los `webServer` de nivel superior arrancan antes de
  `globalSetup`; por eso `e2e/startBackend.js` vacía `e2e/.data` antes de importar el backend y
  `globalSetup` vuelve a limpiar después. `globalTeardown` elimina el directorio al final.
  Los servidores se detienen antes de `globalTeardown`, que elimina el directorio al final.
- **Estado compartido entre tests**: `globalSetup` solo prepara el directorio al inicio de la
  ejecución; la limpieza real ocurre en el fixture automático de ámbito test mediante la API. No se
  borran archivos entre tests porque la caché en memoria del backend seguiría sirviendo datos
  viejos. Con un solo worker y `fullyParallel: false`, cada test empieza con el almacén vacío sin
  carreras.
- **Tests que dependen del orden**: ningún archivo encadena escenarios; cada test crea sus datos y
  verifica su resultado. Un fallo no contamina a los siguientes.
- **Error de duración con distintos campos afectados**: el snapshot se ajusta a `error.fields`
  (`hours`, `minutes` o ambos), tal como acordó el usuario.

## Verificación contra la constitución y convenciones

- **Principio 1 (dependencias justificadas)**: Playwright está aprobado; versión exacta; no se
  instalan navegadores en `postinstall`.
- **Principio 2 (flujo SDD)**: spec aprobada antes de este plan; no se escribe código hasta aprobar
  plan y tareas.
- **Principio 3 (capas y un archivo, una responsabilidad)**: la suite no mezcla dominios en un
  archivo; la inyección de ruta es configuración de almacenamiento, no lógica de negocio.
- **Principio 4 (calidad)**: `npm test` y `npm run lint` siguen siendo obligatorios; `test:e2e` es
  complementario y se ejecuta al final.
- **Principio 5 (persistencia)**: los tests usan ficheros reales en un directorio temporal, con
  escritura atómica ya existente; nunca `backend/data`.
- **Principio 6 (idioma)**: identificadores en inglés; mensajes y documentación en español.
- Convenciones: ES modules, punto y coma, comillas simples, 2 espacios, funciones flecha, estilo
  de commits y puerta de calidad se mantienen.

## Orden de implementación

1. Opción de configuración `STUDYTRACK_DATA_DIR` en `fileStore.js` con tests (rojo → verde).
2. `playwright.config.js`, `startBackend.js` (limpieza antes de importar el backend),
   `globalSetup.js` (creación y vaciado inicial), `globalTeardown.js` (limpieza final),
   `fixtures.js` (limpieza automática por test y página base) y script npm.
3. Escenarios de clases (alta, validación, edición, borrado, filtros y red).
4. Escenarios de navegación, aviso de datos de ejemplo y accesibilidad.
5. Escenarios de temáticas, incluidos inline, única con clases y fallos de red.
6. Verificación final: `npm test`, `npm run lint` y `npm run test:e2e`.

## Desviaciones ejecutadas (2026-12-03)

El plan aprobado se ejecutó con dos ajustes impuestos por la versión fijada `@playwright/test@1.58.2`,
sin cambiar el alcance ni el comportamiento de la aplicación:

1. **Servidores en `webServer` raíz, no en `projects[0].webServer`.** Se comprobó en el código
   instalado (`node_modules/playwright/lib`) que 1.58.2 no admite `webServer` por proyecto, aunque
   la documentación actual lo describa. Los dos servidores se declaran en la raíz de
   `e2e/playwright.config.js` (`reuseExistingServer: false`) y `e2e/startBackend.js` limpia
   `e2e/.data` **antes de importar** `backend/src/server.js`. Así se conserva el propósito original:
   el almacén está vacío antes de que el backend valide los datos. `globalSetup` vuelve a limpiar
   tras el arranque y `globalTeardown` elimina el directorio al final.
2. **Sin `[invalid]` en los snapshots ARIA.** `toMatchAriaSnapshot` de 1.58.2 rechaza ese atributo
   (`Unsupported attribute [invalid]`), aunque la guía lo proponga. El test de accesibilidad
   comprueba rol y nombre con el snapshot, la descripción con `toHaveAccessibleDescription` y el
   estado inválido con `toHaveAttribute('aria-invalid', 'true')` (y su retirada), que es el atributo
   que alimenta el árbol de accesibilidad.

Además, en RF-7 la comprobación de «no se consulta» sigue apoyada en el test unitario de
`useSessions` existente; el test E2E verifica el efecto observable (aviso y listado anterior intacto)
sin pausas fijas y sin recurrir a un recuento de peticiones inestable.

## Cierre documental (2026-12-03)

- `README.md` documenta `npm run test:e2e`, la instalación de Chromium, el almacén aislado
  `e2e/.data` y la variable `STUDYTRACK_DATA_DIR`.
- `AGENTS.md` añade el comando, la estructura `e2e/` y la misma configuración.
- `EJECUCION.md` era una guía temporal de ejecución: se elimina al cerrar la feature. Lo vigente
  queda en este plan y en `tasks.md`.
- La cobertura E2E actual se considera suficiente; los límites numéricos y de duplicados se
  apoyan en los tests unitarios existentes.
- Mutación verificada en la configuración nueva: al retirar la lectura de `STUDYTRACK_DATA_DIR`,
  `backend/test/fileStore.test.js` falla (14/15); restaurado, 15/15 en verde.
