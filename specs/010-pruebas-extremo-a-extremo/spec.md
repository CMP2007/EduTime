# Spec 010 — Pruebas de extremo a extremo

> Origen: deuda pendiente B0-7 (`DEUDA_TECNICA.md`)
> Estado: implementada (2026-12-03)

## Contexto y objetivo

StudyTrack ya tiene pruebas unitarias y de integración de sus dos capas, pero ninguna prueba
recorre la aplicación completa en un navegador real: frontend, backend y persistencia funcionando
juntos. Eso deja sin verificar los flujos que solo existen al unir las piezas (crear una clase y
verla en el historial, editar y comprobar que no se duplica, borrar y confirmar, gestionar
temáticas, navegar entre pestañas) y los fallos de red vistos desde la interfaz.

Además, la comprobación del anuncio accesible de los errores del formulario quedó diferida a esta
capa: hasta ahora solo se ha verificado el rol, la asociación y el estado en pruebas de componente,
no lo que el navegador expone realmente a una tecnología de asistencia.

El objetivo es incorporar una suite de extremo a extremo que recorra los flujos principales de la
aplicación en un navegador real, de forma repetible y sin tocar los datos del usuario, y que
verifique la accesibilidad observable de los errores del formulario. Con ella, B0-7 queda cerrado.

## Usuarios / actores

- **Usuario de StudyTrack**: persona que registra clases, las consulta, las edita o las elimina y
  gestiona sus temáticas. Es quien protagoniza los flujos que la suite recorre.
- **Mantenedor del proyecto**: persona que ejecuta la suite antes de cerrar un cambio y usa su
  resultado como puerta de calidad.

## Historias de usuario

- H1: Como mantenedor quiero recorrer los flujos principales en un navegador real para detectar
  regresiones que las pruebas de componente no ven.
- H2: Como mantenedor quiero que la suite use datos desechables y no toque los datos reales para
  poder ejecutarla con seguridad en cualquier momento.
- H3: Como usuario con tecnología de asistencia quiero que los errores del formulario se anuncien
  asociados al campo que debo corregir para saber qué hacer sin ver la pantalla.
- H4: Como mantenedor quiero que un fallo de red al guardar o borrar una clase, o al gestionar una
  temática, sea visible y reintentable en la interfaz real, no solo en una simulación de
  componente.

## Definiciones

- **Suite de extremo a extremo (E2E)**: conjunto de escenarios que arrancan la aplicación completa
  en un navegador real, actúan como un usuario y comprueban el resultado visible y persistido.
- **Almacén temporal**: conjunto de datos desechable, creado para una ejecución y borrado al
  terminar, que nunca coincide con los datos reales del usuario.
- **Árbol de accesibilidad**: representación que el navegador expone a las tecnologías de
  asistencia, con roles, nombres, descripciones y estados de cada elemento.
- **Flujo crítico**: alta, consulta, edición y borrado de una clase, junto con la gestión de las
  temáticas que necesita.

## Requisitos funcionales (EARS)

- RF-1: CUANDO el usuario envía una clase con temática válida, duración válida y fecha de hoy, EL
  SISTEMA la guarda, la muestra en el historial y actualiza los minutos del día y las horas de la
  semana en Inicio.
- RF-2: CUANDO el usuario envía una clase sin temática o con una duración fuera de 15
  minutos–23:59, EL SISTEMA no la guarda, conserva lo ya escrito y muestra un único mensaje de
  error asociado al campo que debe corregir; si la temática y la duración son inválidas a la vez,
  prevalece el error de temática.
- RF-3: CUANDO el usuario corrige el campo de temática o de duración que provocó un error de
  validación, EL SISTEMA retira el mensaje y el estado de inválido de ese campo.
- RF-4: CUANDO el usuario edita una clase y guarda cambios válidos, EL SISTEMA actualiza esa clase
  en el historial y en las métricas de Inicio definidas en RF-1 sin crear una nueva.
- RF-5: CUANDO el usuario solicita eliminar una clase y confirma, EL SISTEMA la elimina del
  historial y de las métricas de Inicio definidas en RF-1; SI cancela, EL SISTEMA no modifica nada.
- RF-6: CUANDO el usuario aplica filtros de fecha, temática o texto en el historial, EL SISTEMA
  muestra solo las clases que cumplen todos los filtros; el filtro de texto busca únicamente en
  las observaciones.
- RF-7: SI el rango de fechas del historial está invertido, ENTONCES EL SISTEMA muestra un aviso,
  no consulta y conserva el listado anterior.
- RF-8: CUANDO el usuario cambia de pestaña, EL SISTEMA actualiza la dirección y muestra la
  pestaña elegida; al recargar la página se conserva esa pestaña.
- RF-9: CUANDO el usuario usa Atrás o Adelante del navegador, EL SISTEMA recorre las pestañas
  visitadas y cierra el formulario de clase, la confirmación de borrado o el gestor de temáticas
  si están abiertos.
- RF-10: CUANDO el usuario crea una temática desde la gestión, EL SISTEMA la añade al catálogo y
  queda disponible para registrar clases.
- RF-11: SI el nombre de una temática está vacío (incluido uno formado solo por espacios), supera
  80 caracteres o coincide con otro ignorando mayúsculas, tildes y espacios de los extremos,
  ENTONCES EL SISTEMA no la crea y muestra el motivo.
- RF-12: CUANDO el usuario renombra una temática que tiene clases, EL SISTEMA muestra el nombre
  nuevo en el historial y en las estadísticas sin alterar las horas registradas.
- RF-13: CUANDO el usuario elimina una temática que tiene clases y elige reasignarlas, EL SISTEMA
  mueve esas clases a la temática elegida; SI elige eliminarlas, EL SISTEMA las borra junto con
  la temática; SI cancela, EL SISTEMA no modifica nada.
- RF-14: SI falla la red al guardar una clase, ENTONCES EL SISTEMA mantiene el formulario abierto
  con el mensaje visible y permite reintentar; un reintento con éxito guarda la clase y cierra el
  formulario.
- RF-15: SI falla la red al eliminar una clase, ENTONCES EL SISTEMA mantiene la confirmación
  abierta con el mensaje visible y permite reintentar; un reintento con éxito elimina la clase y
  cierra la confirmación.
- RF-16: CUANDO el formulario muestra un error de validación de temática o duración, EL SISTEMA
  lo expone en el árbol de accesibilidad como una alerta con el texto del mensaje; en la temática,
  el selector queda con su nombre, marcado como inválido y asociado a la descripción del error; en
  la duración, el grupo conserva su nombre y la descripción del error, y los campos afectados de
  horas y minutos quedan marcados como inválidos.
- RF-17: CUANDO el almacén temporal está vacío, EL SISTEMA ofrece cargar datos de ejemplo; SI el
  usuario descarta el ofrecimiento, EL SISTEMA no escribe nada y el flujo de alta puede continuar.
- RF-18: SI falla la red al crear, renombrar o eliminar una temática desde la gestión, ENTONCES EL
  SISTEMA muestra el mensaje visible, conserva lo escrito o la confirmación abierta y permite
  reintentar; un reintento con éxito completa la operación.
- RF-19: CUANDO el usuario crea una temática desde el formulario de clase, EL SISTEMA la añade al
  catálogo, la deja seleccionada en el formulario y permite guardar la clase con esa temática.
- RF-20: CUANDO el usuario elimina la única temática con clases, EL SISTEMA no ofrece la
  reasignación, permite eliminarlas junto con la temática y muestra el motivo; SI cancela, EL
  SISTEMA no modifica nada.

## Requisitos no funcionales

- **Aislamiento de datos**: cada ejecución usa un almacén temporal vacío y un puerto libre, y lo
  elimina al terminar. La suite nunca lee ni escribe los datos reales del usuario.
- **Repetibilidad e independencia**: cada escenario parte de un estado conocido, puede ejecutarse
  en cualquier orden y la suite completa se puede repetir sin dejar residuos.
- **Determinismo**: las esperas se apoyan en condiciones observables de la interfaz o de la red;
  no se usan pausas fijas como mecanismo de sincronización.
- **Rendimiento**: la suite completa termina en menos de tres minutos en un equipo de desarrollo
  habitual.
- **Accesibilidad**: las comprobaciones de error usan el árbol de accesibilidad del navegador: la
  alerta se comprueba por su rol y su texto; la temática, por su nombre, la descripción del error y
  el estado inválido; la duración, por el nombre y la descripción del grupo y el estado inválido de
  sus campos. No se usan solo atributos del marcado.
- **Compatibilidad**: la suite se ejecuta en Chromium de escritorio e incluye un caso a 375 px de
  ancho; no cubre otros motores ni navegadores antiguos.
- **Seguridad**: no se usan datos personales, secretos ni servicios de terceros; los fallos de red
  se simulan en el propio navegador.
- **Idioma**: textos de interfaz y mensajes en español; identificadores y código en inglés.

## Casos límite

- **Almacén vacío**: aparece el ofrecimiento de datos de ejemplo; descartarlo no escribe nada y
  permite seguir con el alta.
- **Catálogo vacío**: sin temáticas no se puede registrar una clase; el aviso de catálogo vacío se
  muestra y se puede crear una temática desde la gestión.
- **Duración en los límites**: 15 minutos y 23:59 se aceptan; 14 minutos y 24:00 se rechazan.
- **Nombre de temática duplicado**: dos nombres que solo difieren en mayúsculas, tildes o espacios
  de los extremos se consideran el mismo y el segundo no se crea.
- **Temática con clases**: al eliminarla se ofrecen reasignar o eliminar; cancelar no cambia nada.
- **Única temática con clases**: no hay otra temática a la que reasignar, solo cabe eliminarlas
  junto con la temática; cancelar no cambia nada.
- **Alta de temática desde el formulario**: el campo de alta se abre y se cierra sin cerrar el
  formulario; al crearla queda seleccionada y la clase se guarda con esa temática.
- **Diálogo abierto y navegación**: usar Atrás o Adelante con el formulario de clase, la
  confirmación de borrado o el gestor de temáticas abierto lo cierra y muestra la pestaña
  correspondiente.
- **Recarga en pestaña distinta de Inicio**: la pestaña se conserva tras recargar.
- **Fallo de red repetido**: el primer intento falla y el segundo funciona al guardar o borrar una
  clase y al crear, renombrar o eliminar una temática desde la gestión; el mensaje desaparece al
  completarse el reintento.

## Fuera de alcance

- Carga de datos de ejemplo (solo se comprueba que su ofrecimiento se puede descartar).
- Validación de la fecha en la interfaz y asociación accesible de sus errores; los escenarios usan
  fechas válidas y la fecha vacía queda fuera.
- Cobertura exhaustiva de estadísticas, calendario de actividad y periodos.
- Fallos de red en lecturas (historial, estadísticas o temáticas); ya están cubiertos por pruebas
  de componente.
- Comprobación con un lector de pantalla real; se usa el árbol de accesibilidad del navegador.
- Firefox, WebKit, navegadores antiguos y dispositivos móviles reales.
- Pruebas de carga, estrés, regresión visual o accesibilidad completa de toda la interfaz.
- Integración en un servicio de integración continua; la suite se ejecuta en local.
- Cambios de comportamiento, de contrato o de diseño de la aplicación.

## Criterios de finalización

- RF-1 a RF-20 cubiertos por escenarios de la suite de extremo a extremo.
- La suite E2E se ejecuta con un comando propio documentado y termina en verde.
- `npm test` y `npm run lint` siguen en verde desde la raíz.
- Cada escenario nuevo falla si se retira el comportamiento que comprueba (rojo → verde), y la
  reversión se comprueba en la verificación detallada o de cierre.
- La comprobación de accesibilidad usa el árbol del navegador y falla si el error deja de ser una
  alerta, si la temática deja de estar marcada como inválida o asociada, o si la duración pierde el
  nombre o la descripción del grupo o el estado inválido de sus campos.
- El caso a 375 px comprueba que no hay scroll horizontal en las vistas y diálogos recorridos.
- Antes y después de una ejecución, los datos reales del usuario quedan intactos.
- La documentación oficial, la guía operativa, el registro de deuda y el diario del proyecto
  reflejan la nueva capa y el cierre de B0-7.

## Dudas abiertas

- Ninguna bloqueante. [NO BLOQUEANTE] El umbral de «menos de tres minutos» se medirá en el equipo
  del mantenedor; si la suite crece, se revisará en una spec posterior.
