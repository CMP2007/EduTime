# Spec 011 — Cronómetro para clases en vivo

> Origen: petición
> Estado: aprobada (2026-12-03, revisada 2026-12-05 y 2026-12-06)

## Contexto y objetivo

Hoy una clase se registra a mano: se elige la temática, se indica la fecha y se escribe la duración. Cuando el estudiante asiste a una clase en vivo, tiene que mirar el reloj y calcular los minutos al terminar, lo que añade fricción y errores.

Esta funcionalidad añade un cronómetro para medir una clase mientras ocurre. El estudiante inicia el cronómetro con la temática y una nota, puede pausarlo y reanudarlo, descartarlo con confirmación o finalizarlo para convertir el tiempo medido en una clase normal. El cronómetro convive con el resto de la aplicación, sigue contando al cambiar de pestaña y se conserva si se recarga la página, restaurándose siempre sin contar.

El 2026-12-05 se ajusta la presentación: el botón de inicio no debe alterar la separación entre el subtítulo y las pestañas, la tarjeta pasa a ser un panel flotante apaisado y compacto que no desplaza el resto de la interfaz, con el estado a la izquierda y el nombre y el reloj a la derecha, sin ✓ cuando la duración es válida (basta el color) y con cierre automático al perder el foco.

El 2026-12-06 se afina el anclaje: la tarjeta ocupa el hueco del botón de inicio en el documento (`position: absolute`, fuera del flujo) y se desplaza con la página al hacer scroll en vez de acompañar al usuario; sus controles se compactan para que la tarjeta abierta no tape el filtro de fecha.

El 2026-12-06 se ajustan la interacción y la presentación: el aviso de restauración se retira al pulsar «Continuar», la tarjeta usa una sombra propia más suave que la de los modales y, como al restaurar se expande sin recibir el foco, también se contrae al pulsar fuera; no lo hace mientras hay un diálogo del cronómetro abierto.

## Usuarios / actores

- **Estudiante**: usuario único de la aplicación que asiste a una clase en vivo y quiere registrar su duración sin calcularla a mano.

## Historias de usuario

- H1: Como estudiante quiero iniciar un cronómetro indicando la temática y una nota para medir una clase en vivo sin anotar la duración al final.
- H2: Como estudiante quiero pausar y reanudar el cronómetro para que las interrupciones no cuenten como tiempo de clase.
- H3: Como estudiante quiero descartar el cronómetro con una confirmación para abandonar una clase empezada por error sin crear ninguna clase.
- H4: Como estudiante quiero finalizar el cronómetro y revisar la clase completa antes de guardarla para corregir la temática, la fecha o la nota.
- H5: Como estudiante quiero que el cronómetro siga disponible al cambiar de pestaña o recargar la página para no perder la medición.
- H6: Como estudiante quiero seguir usando el resto de la aplicación mientras el cronómetro está activo para no bloquear mi trabajo.

## Definiciones

- **Cronómetro activo**: estado que empieza al confirmar el formulario inicial y termina al descartar o guardar la clase. Mientras está activo puede estar en marcha, en pausa o detenido por haber alcanzado el máximo.
- **Tiempo acumulado**: suma de los intervalos en los que el cronómetro está en marcha; no incluye las pausas ni el tiempo con la página cerrada.
- **Duración propuesta**: tiempo acumulado redondeado al minuto más cercano. Es la duración que se usará al guardar la clase.
- **Fecha de inicio**: fecha local del momento en que se confirma el formulario inicial; no cambia si la clase cruza la medianoche.
- **Formulario inicial**: formulario para empezar el cronómetro; solo pide temática y nota opcional, sin fecha ni duración.
- **Formulario final**: formulario completo para guardar la clase medida; muestra la temática, la fecha, la duración y la nota. La temática, la fecha y la nota son editables; la duración es de solo lectura porque la dicta el cronómetro.
- **Tarjeta del cronómetro**: panel flotante que sustituye funcionalmente al botón de inicio mientras hay un cronómetro activo; muestra el nombre vigente de la temática, el tiempo acumulado y el estado. Es apaisada: el nombre y el reloj van a la derecha y el estado a la izquierda. No ocupa espacio en el flujo de la cabecera ni del contenido.
- **Panel flotante**: contenedor fuera del flujo que no altera la posición de la cabecera, las pestañas ni el contenido. En escritorio se ancla al hueco del botón de inicio sobre el documento y se desplaza con la página al hacer scroll; en móvil se muestra abajo y a lo ancho.
- **Estado anterior**: estado del cronómetro justo antes de abrir uno de sus diálogos (en marcha, en pausa o detenido). Sirve para reanudar o mantener la pausa si el diálogo se cancela.

## Requisitos funcionales (EARS)

- RF-1: MIENTRAS no hay un cronómetro activo, EL SISTEMA muestra en la cabecera, debajo de «+ Nueva clase», un botón «Registrar clase en vivo» visible en todas las pestañas. La aparición de este botón no cambia la separación entre el subtítulo y las pestañas.
- RF-2: CUANDO se activa el botón «Registrar clase en vivo», EL SISTEMA abre el formulario inicial con la temática y una nota opcional de 500 caracteres como máximo, sin mostrar los campos de fecha ni de duración. El formulario se confirma con el botón «Empezar».
- RF-3: SI no existe ninguna temática, ENTONCES EL SISTEMA permite crear una desde el propio formulario inicial y no permite empezar el cronómetro sin una temática válida. Si la carga de temáticas falla, el formulario inicial muestra el error y permite reintentar, igual que el formulario manual de clases.
- RF-4: SI se confirma el formulario inicial con una temática válida, ENTONCES EL SISTEMA cierra el formulario, oculta el botón de inicio, muestra la tarjeta del cronómetro en un panel flotante con el nombre vigente de la temática como título pequeño encima del tiempo y empieza a contar desde cero. No se guarda ninguna clase todavía.
- RF-5: SI se cancela el formulario inicial antes de confirmarlo, ENTONCES EL SISTEMA no inicia ningún cronómetro y no crea ninguna clase. Una temática creada desde el formulario inicial permanece en el catálogo, igual que en el formulario manual de clases.
- RF-6: EL SISTEMA muestra la tarjeta del cronómetro contraída al iniciarse y, al activar cualquier zona de la tarjeta fuera de sus controles, la expande para mostrar los botones «Pausar», «Descartar» y «Finalizar» en una fila al pie; al volver a activarla, la contrae. Al salir el foco de la tarjeta o al pulsar fuera de ella, la contrae automáticamente, incluso si se expandió sola al restaurar y no había recibido el foco, salvo que esté abierto el formulario final o la confirmación de descarte. La expansión y la contracción animan el contenedor completo de la tarjeta, no solo el reloj. El título de la tarjeta muestra siempre el nombre vigente de la temática, también después de un renombrado.
- RF-7: MIENTRAS el cronómetro está en marcha, EL SISTEMA incrementa el tiempo mostrado cada segundo con formato de horas, minutos y segundos y con dígitos monoespaciados y tabulares de aspecto digital, sin fuentes externas.
- RF-8: CUANDO se pulsa «Pausar», EL SISTEMA detiene el incremento del tiempo, conserva el tiempo acumulado y sustituye el botón por «Continuar».
- RF-9: CUANDO se pulsa «Continuar», EL SISTEMA reanuda el incremento desde el tiempo acumulado y vuelve a mostrar «Pausar».
- RF-10: CUANDO se pulsa «Descartar», EL SISTEMA abre una confirmación y pausa el cronómetro. Si se confirma, termina el proceso, no guarda ninguna clase, descarta el tiempo acumulado, elimina la tarjeta y vuelve a mostrar el botón de inicio. Si se cancela, el cronómetro vuelve a su estado anterior: si estaba en marcha, se reanuda; si estaba en pausa o detenido, se mantiene así.
- RF-11: CUANDO se pulsa «Finalizar», EL SISTEMA pausa el cronómetro y calcula la duración propuesta.
- RF-12: SI la duración propuesta es menor que 15 minutos, ENTONCES EL SISTEMA muestra un aviso de que no se alcanza el mínimo y no abre el formulario final. El cronómetro vuelve a su estado anterior: si estaba en marcha, se reanuda; si estaba en pausa o detenido, se mantiene así.
- RF-13: SI la duración propuesta es de 15 minutos o más, ENTONCES EL SISTEMA abre el formulario final con el nombre vigente de la temática, la fecha de inicio, la duración propuesta y la nota. La temática, la fecha y la nota son editables; la duración se muestra como solo lectura.
- RF-14: EL SISTEMA aplica al formulario final las mismas reglas de validación y el mismo tratamiento de errores que al formulario manual de clases para la temática, la fecha y la nota. La duración no se edita y ya cumple el rango de 15 minutos a 23:59.
- RF-15: SI se cancela el formulario final, ENTONCES EL SISTEMA descarta los cambios de selección de temática, fecha y nota, conserva el tiempo acumulado y vuelve al estado anterior: si el cronómetro estaba en marcha antes de finalizar, se reanuda; si estaba en pausa o detenido, se mantiene así. Una temática creada desde el formulario final permanece en el catálogo, igual que en el formulario manual de clases.
- RF-16: SI se guarda el formulario final correctamente, ENTONCES EL SISTEMA registra la clase con la duración propuesta como cualquier otra, actualiza el historial y las estadísticas, elimina la tarjeta y vuelve a mostrar el botón de inicio.
- RF-17: SI el guardado del formulario final falla, ENTONCES EL SISTEMA mantiene el formulario abierto con el error visible y el cronómetro en pausa para poder reintentar. Si después se cancela, se aplica RF-15.
- RF-18: CUANDO el tiempo acumulado alcanza las 23 horas y 59 minutos, EL SISTEMA detiene el cronómetro automáticamente, muestra un aviso de que debe finalizarse y deja disponibles «Finalizar» y «Descartar», sin permitir continuar. Si se cancela el formulario final en este estado, el cronómetro no se reanuda.
- RF-19: MIENTRAS hay un cronómetro activo, EL SISTEMA conserva en el almacenamiento del navegador del mismo equipo la temática, la nota, la fecha de inicio, el tiempo acumulado y si estaba en marcha o en pausa. Mientras está en marcha y la página está visible, el guardado se actualiza cada segundo; también se guarda al iniciar, al reanudar, al pausar, al detenerse por alcanzar el máximo, al abrir el formulario final o la confirmación de descarte, y al ocultar, congelar (si el navegador emite ese evento) o cerrar la página. Mientras está en marcha y la página está oculta, el guardado se intenta actualizar cada minuto; el navegador puede espaciarlo más si frena los temporizadores en segundo plano. Si se recarga con la página visible, se pierde como máximo el último segundo; si el equipo se apaga con la página oculta, la pérdida esperada no supera el último minuto, salvo que el navegador haya espaciado ese guardado. Si el navegador no permite guardar, el cronómetro sigue funcionando en memoria y avisa de que no se conservará al recargar.
- RF-20: CUANDO se recarga la página o se vuelve a abrir el navegador con un cronómetro guardado, EL SISTEMA lo restaura sin contar, con el tiempo acumulado del último guardado y la misma temática, nota y fecha de inicio; nunca se reanuda solo. Si estaba en marcha y no había alcanzado el máximo, muestra el aviso «El cronómetro se ha restaurado en pausa. Pulsa Continuar para seguir contando.» y lo retira al pulsar «Continuar». Si el tiempo acumulado es de 23:59, se restaura detenido y muestra el aviso de máximo. La tarjeta se muestra expandida cuando hay un aviso de restauración o de máximo.
- RF-21: SI el estado guardado está incompleto o no es válido, ENTONCES EL SISTEMA lo ignora, no muestra ninguna tarjeta y deja disponible el botón de inicio. Se considera inválido si faltan campos obligatorios, si los tipos no coinciden, si el estado no es en marcha o en pausa, si la fecha no es una fecha real entre 1990-01-01 y 9999-12-31, si la nota supera los 500 caracteres o si el tiempo acumulado no es un entero entre 0 y 86 340 segundos (23:59:00). Un tiempo acumulado menor de 15 minutos no invalida el estado: es un cronómetro en curso. Una temática inexistente tampoco invalida el estado; se resuelve al finalizar (RF-26).
- RF-22: CUANDO se descarta el cronómetro o se guarda la clase final, EL SISTEMA elimina el estado guardado en el navegador.
- RF-23: EL SISTEMA mantiene un único cronómetro activo a la vez y no muestra el botón de inicio mientras exista.
- RF-24: MIENTRAS hay un cronómetro activo, EL SISTEMA permite crear, editar y eliminar clases, abrir la gestión de temáticas y cambiar de pestaña; el cronómetro sigue contando salvo que esté en pausa o detenido. Solo el formulario final y la confirmación de descarte del cronómetro lo pausan; los demás formularios y confirmaciones de la aplicación no lo pausan.
- RF-25: SI la clase medida cruza la medianoche, ENTONCES EL SISTEMA propone como fecha la fecha de inicio y permite cambiarla en el formulario final.
- RF-26: SI la temática del cronómetro deja de existir antes de finalizar o al restaurar el estado guardado, ENTONCES EL SISTEMA mantiene el cronómetro con un aviso de temática eliminada y, al abrir el formulario final, exige elegir otra temática o crear una nueva antes de guardar.
- RF-27: EL SISTEMA no incluye el tiempo del cronómetro en el historial ni en las estadísticas hasta que la clase se guarda.
- RF-28: CUANDO la pestaña vuelve a estar visible después de haber estado en segundo plano, EL SISTEMA muestra el tiempo real transcurrido, sin superar las 23:59; si el tiempo real supera el máximo, el cronómetro queda detenido en 23:59 y muestra el aviso correspondiente.
- RF-29: MIENTRAS el cronómetro está activo, EL SISTEMA muestra la tarjeta con un tratamiento visual rojo cuando la duración propuesta es menor que 15 minutos y verde cuando es de 15 minutos o más. Cuando la duración es menor que 15 minutos, muestra el texto «Menos de 15 min» encima del estado y alineado a la izquierda. Cuando es de 15 minutos o más, no muestra ningún texto adicional ni símbolo: el color verde de la tarjeta es el aviso suficiente.
- RF-30: MIENTRAS hay un cronómetro activo, EL SISTEMA muestra la tarjeta en un panel flotante que no altera la posición de la cabecera, las pestañas ni el contenido. Iniciar, pausar, reanudar, expandir o contraer la tarjeta tampoco desplaza el resto de la interfaz.
- RF-31: EL SISTEMA mantiene la separación entre el subtítulo y las pestañas igual con y sin el botón «Registrar clase en vivo» y con y sin la tarjeta del cronómetro.

## Requisitos no funcionales

- **Accesibilidad**: la tarjeta se puede expandir y contraer con teclado y expone su estado; los botones tienen nombres accesibles; los cambios de estado y los avisos se anuncian con texto; el umbral inválido añade el texto «Menos de 15 min» y el válido se distingue por el color verde; el incremento del tiempo cada segundo no se anuncia de forma continua. La tarjeta se contrae al salir el foco o al pulsar fuera y permanece expandida mientras está abierto el formulario final o la confirmación de descarte. Al abrir el formulario inicial, el foco se coloca en el primer control útil; al cancelarlo, vuelve al botón «Registrar clase en vivo». Al abrir el formulario final o la confirmación de descarte, el foco se coloca en el primer control útil y, al cancelar, vuelve al control de la tarjeta que lo abrió. Al guardar correctamente o al confirmar el descarte, el foco pasa al botón «Registrar clase en vivo» que reaparece.
- **Presentación**: los dígitos del cronómetro usan números monoespaciados y tabulares con aspecto digital, sin fuentes externas, con contraste suficiente y legibilidad a 375 px. La tarjeta es apaisada, más ancha que alta: ocupa un ancho equivalente al de la fila de acciones de la cabecera (Temáticas + Nueva clase) en escritorio, con una tolerancia de 20 px. El nombre y el reloj van a la derecha y el estado a la izquierda; al expandir se conserva esa disposición y los botones quedan en una fila al pie. Contraída no supera 96 px de alto y expandida no supera 140 px, incluido el texto «Menos de 15 min» y sin contar los avisos de restauración, máximo, mínimo, almacenamiento o temática eliminada. La expansión y la contracción animan el contenedor completo y respetan `prefers-reduced-motion`.
- **Móvil**: la cabecera, la tarjeta y el formulario se adaptan a 375 px sin scroll horizontal. El panel flotante se muestra abajo y ocupa el ancho disponible menos el margen lateral; no tapa el botón «Registrar clase en vivo» ni las pestañas y no impide acceder al contenido.
- **Rendimiento**: la actualización visual ocurre una vez por segundo y el guardado periódico cada segundo mientras está en marcha y la página está visible; con la página oculta, el guardado se intenta cada minuto. El guardado es pequeño y el cronómetro debe ser ligero: no debe afectar de forma perceptible al rendimiento del equipo ni a la capacidad de trabajar en otras pestañas. No se fija un umbral numérico adicional y se comprueba manualmente.
- **Idioma**: todos los textos de interfaz, avisos y errores están en español.
- **Privacidad y datos**: el estado del cronómetro se conserva solo en el almacenamiento del navegador del mismo equipo; no se envía al servidor ni se guarda como clase hasta confirmar el formulario final.
- **Persistencia**: el estado se guarda cada segundo mientras el cronómetro está en marcha y la página visible, y se intenta guardar cada minuto mientras está en marcha y la página oculta. Ante un apagón repentino, la pérdida esperada no supera el último segundo con la página visible ni el último minuto con la página oculta; el frenado de temporizadores del navegador puede espaciar el guardado oculto y la durabilidad final depende del navegador y del sistema. No hay sincronización entre navegadores ni equipos.
- **Compatibilidad**: la funcionalidad no introduce dependencias nuevas y funciona con el stack y las versiones actuales del proyecto.

## Casos límite

- Se abre el formulario inicial y se cierra sin confirmar: no hay cronómetro ni clase; una temática creada inline permanece.
- Se recarga la página con el cronómetro en marcha: se restaura sin contar, con el tiempo del último guardado (hasta 1 segundo menos) y se muestra el aviso de restauración en pausa.
- Se recarga la página con el cronómetro ya en pausa: se restaura en pausa con el mismo tiempo y sin aviso.
- Se recarga la página con el formulario final abierto: se descartan los cambios del formulario, se restaura la tarjeta sin contar (aunque el cronómetro estuviera en marcha antes de abrirlo) y no se reabre el formulario.
- Se cancela el formulario final después de cambiar la temática, la fecha o la nota: los cambios se descartan y el cronómetro vuelve a su estado anterior.
- Se cancela la confirmación de descarte: el cronómetro vuelve a su estado anterior, con el tiempo que tenía.
- Se pulsa «Finalizar» con 14:29 acumulados: la duración propuesta es 14 minutos, se avisa, no se abre el formulario y el cronómetro vuelve a su estado anterior.
- Se pulsa «Finalizar» con 14:30 acumulados: la duración propuesta es 15 minutos y se abre el formulario.
- La tarjeta pasa de rojo a verde cuando la duración propuesta alcanza los 15 minutos, es decir, con 14:30 acumulados.
- Se alcanza 23:59:00: el cronómetro se detiene, solo permite finalizar o descartar y, si se cancela el formulario, no se reanuda.
- Se guarda el formulario final y la petición falla: el formulario sigue abierto con el error y el tiempo acumulado intacto.
- La temática se elimina mientras el cronómetro está activo o antes de restaurarlo: la tarjeta avisa de temática eliminada y el formulario final exige elegir o crear otra.
- La temática se renombra mientras el cronómetro está activo: la tarjeta y el formulario final muestran el nombre vigente.
- El estado guardado está corrupto, le faltan campos o tiene valores fuera de rango: se ignora y no aparece ninguna tarjeta.
- El estado guardado tiene menos de 15 minutos: no es inválido; se restaura y la tarjeta muestra el tratamiento rojo hasta alcanzar el mínimo.
- Se activan los controles de la tarjeta: la activación de un botón no contrae la tarjeta.
- Se inicia, pausa, expande o contrae el cronómetro: la cabecera, las pestañas y el contenido no se mueven.
- Se hace scroll con la tarjeta visible: la tarjeta se desplaza con la página y no acompaña al usuario, sin alterar la posición de la cabecera, las pestañas ni el contenido.
- Se pulsa el estado, el umbral o una zona vacía de la tarjeta: se expande o contrae; se pulsa un control: no cambia.
- La tarjeta está expandida y el foco sale de ella o se pulsa fuera: se contrae; si está abierto el formulario final o la confirmación de descarte, no se contrae. También se contrae tras recargar si se expandió sola y se pulsa fuera, aunque no hubiera recibido el foco.
- La tarjeta expandida mantiene el nombre y el reloj a la derecha, el estado a la izquierda y los botones al pie.
- La duración es válida: no aparece ningún texto ni símbolo adicional; el color verde de la tarjeta es el aviso.
- La duración no llega al mínimo: «Menos de 15 min» aparece encima del estado y a la izquierda.
- A 375 px la tarjeta flotante se muestra abajo, no provoca scroll horizontal y deja accesibles el botón de inicio y las pestañas.
- Se prefiere reducir movimiento: la animación de apertura no se percibe.
- Se cambia de pestaña durante la clase: el cronómetro sigue contando y la tarjeta sigue visible en el panel flotante.
- Se abre el formulario manual de clase, la gestión de temáticas o una confirmación de borrado: el cronómetro no se pausa.
- La pestaña permanece oculta varios minutos: al volver, el tiempo mostrado coincide con el tiempo real transcurrido, sin superar el máximo de 23:59.
- La pestaña permanece oculta y el equipo se apaga sin volver a la página: el cronómetro conserva el tiempo del último guardado oculto (como máximo el último minuto, salvo que el navegador haya frenado ese guardado).

## Fuera de alcance

- Varios cronómetros simultáneos o varios cronómetros en paralelo para distintas temáticas.
- Guardar el cronómetro en el servidor, sincronizarlo entre dispositivos o recuperarlo desde otro navegador.
- Sincronizar el cronómetro entre varias pestañas del mismo navegador; se asume una sola pestaña activa con el cronómetro.
- Notificaciones del sistema, alarmas o avisos con la pestaña cerrada.
- Editar retroactivamente la hora de inicio o los intervalos de pausa.
- Cambiar manualmente la duración en el formulario final.
- Crear la clase automáticamente sin revisar el formulario final.
- Pausar el cronómetro automáticamente al cambiar de pestaña o al abrir formularios que no sean los del propio cronómetro.
- Medir clases por tipos, materias o proyectos más allá de la temática existente.
- Cambios en la API, en el modelo de datos o en la persistencia del servidor.

## Criterios de finalización

- RF-1 a RF-31 cubiertos por tests de frontend en `frontend/test/`.
- Un escenario de extremo a extremo cubre iniciar, pausar, continuar, recargar y finalizar el cronómetro, y otro cubre el descarte con confirmación.
- Un escenario de extremo a extremo comprueba que iniciar, expandir y contraer no mueven la cabecera ni las pestañas, que la tarjeta se contrae al perder el foco o al pulsar fuera tras recargar y que respeta los límites de altura y ancho a 900 px y 375 px.
- `npm test` y `npm run lint` en verde desde la raíz.
- Cada test nuevo falla sin el cambio (rojo → verde); la reversión se comprueba en la verificación detallada de cierre.
- Comprobación manual en Chrome a 375 px y 900 px: cabecera sin scroll horizontal, panel flotante estable, tarjeta apaisada expandible con toda la superficie, aviso rojo con texto cuando falta duración y verde por color cuando es válida, cierre al perder el foco o al pulsar fuera, dígitos de aspecto digital y formularios utilizables.
- `README.md` documenta la funcionalidad y sus reglas; `AGENTS.md` solo si cambian estructura, convenciones o comandos; `DEUDA_TECNICA.md` y `MEMORY.md` se actualizan según `AGENTS.md`.

## Dudas abiertas

Ninguna.
