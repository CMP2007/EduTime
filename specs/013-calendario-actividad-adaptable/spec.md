# Spec 013 — Calendario de actividad adaptable al periodo

> Origen: petición
> Estado: implementada (2026-12-09)
> Afinaciones visuales aprobadas (2026-12-08/09): 2 semanas al 78 %, mes en dos semanas por fila, días de la semana rotulados, días de varios meses sin mezclarse y fondo base de los recuadros con más contraste. Se reflejan en los RF, el plan y `tasks.md`.

## Contexto y objetivo

Hoy el calendario de actividad de Inicio usa recuadros de tamaño fijo y alineación a la izquierda. En los periodos cortos (semana, mes y 3 meses) la cuadrícula ocupa solo una parte del panel y deja un espacio vacío grande; además, la semana se muestra como una columna vertical de 7 recuadros. Se quiere que el tamaño de los recuadros se adapte al periodo para ocupar el ancho disponible sin desbordar, añadir el periodo de 2 semanas, centrar la cuadrícula, aclarar las etiquetas de 12 meses y año, y destacar el día actual con un borde propio.

## Usuarios / actores

- Estudiante que consulta su actividad en Inicio y en Estadísticas.
- Mantenedor que revisa la coherencia visual y las etiquetas.

## Historias de usuario

- H1: Como estudiante quiero que el calendario aproveche el ancho disponible en los periodos cortos para leer la actividad sin espacio desaprovechado.
- H2: Como estudiante quiero un periodo de 2 semanas para ver la quincena reciente de un vistazo.
- H3: Como estudiante quiero distinguir el día de hoy en el calendario para orientarme.
- H4: Como estudiante quiero entender qué significa cada periodo (12 meses frente a año natural) para elegir el correcto.

## Definiciones

- **Cuadrícula**: conjunto de recuadros que representan días en el calendario de actividad.
- **Panel de la cuadrícula**: espacio disponible para la cuadrícula, a la derecha de los controles del calendario.
- **Recuadro**: unidad visual que representa un día.
- **Semana natural**: de lunes a domingo.
- **Periodo**: intervalo de días que muestra el calendario (semana, 2 semanas, mes, 3, 6, 12 meses o año).
- **Día actual**: fecha de hoy en la zona horaria local del usuario.
- **Borde de día actual**: contorno especial y permanente que distingue el día actual.

## Requisitos funcionales (EARS)

- RF-1: CUANDO el usuario elige el periodo «Semana», EL SISTEMA muestra los 7 días de la semana natural en una fila de 7 recuadros, de lunes a domingo, y ajusta su tamaño para ocupar el ancho disponible del panel sin desbordarlo.
- RF-2: CUANDO el usuario elige el periodo «2 semanas», EL SISTEMA muestra dos filas de 7 recuadros, una por semana natural (la anterior arriba y la actual abajo). La cuadrícula ocupa el 78 % del ancho del panel, se centra y ajusta su tamaño para no desbordar.
- RF-3: CUANDO el usuario elige el periodo «Mes», EL SISTEMA muestra los días del mes en filas de dos semanas (dos segmentos de lunes a domingo, 14 recuadros por fila) y tantas filas como parejas de semanas abarque el mes, ajustando el tamaño para ocupar el ancho disponible sin desbordar.
- RF-4: CUANDO el usuario elige el periodo «3 meses», EL SISTEMA conserva la agrupación por meses y las columnas semanales, y agranda los recuadros hasta ocupar el ancho disponible sin desbordar.
- RF-5: CUANDO el usuario elige «6 meses», «12 meses» o «Año», EL SISTEMA conserva el tamaño de recuadro y la agrupación por meses, añade una columna de días a la izquierda de cada grupo y centra la cuadrícula horizontalmente.
- RF-6: EL SISTEMA mantiene los recuadros cuadrados y del mismo tamaño dentro de un periodo. La semana llena el ancho del panel; 2 semanas usa el 78 % y se centra; el mes reparte dos semanas por fila con un tamaño propio acotado a 36 px como máximo. El fondo base de los recuadros sin actividad se distingue del panel.
- RF-7: EL SISTEMA calcula el tamaño de los recuadros a partir del ancho disponible y del número de columnas, de modo que la cuadrícula ocupe ese ancho sin desbordar el panel en ningún periodo, incluido un ancho de ventana de 375 px.
- RF-8: EL SISTEMA centra horizontalmente la cuadrícula en su panel en todos los periodos.
- RF-9: CUANDO el usuario elige «2 semanas», EL SISTEMA calcula el rango como las dos semanas naturales consecutivas que terminan en la semana de la fecha de referencia del periodo (hoy en el calendario de Inicio; la fecha elegida en Estadísticas).
- RF-10: EL SISTEMA ofrece «2 semanas» entre «Semana» y «Mes» en el selector de rango del calendario de Inicio y en el selector de periodo de Estadísticas.
- RF-11: EL SISTEMA muestra la etiqueta «Últimos 12 meses» para el periodo de 12 meses y «Año natural (ene–dic)» para el periodo de año, en lugar de «12 meses» y «Año», en el selector de periodo. La descripción del periodo en las tarjetas de Estadísticas mantiene el año concreto («Año 2026») para el periodo de año.
- RF-12: MIENTRAS el día actual está dentro del rango mostrado, EL SISTEMA lo resalta en todos los periodos con un borde especial propio, distinto del borde de meta cumplida y del de día seleccionado.
- RF-13: SI el día actual está seleccionado o cumple la meta, ENTONCES EL SISTEMA mantiene visible el borde de día actual junto con el otro resaltado, sin que uno oculte al otro.
- RF-14: SI el día actual no está dentro del rango mostrado, ENTONCES EL SISTEMA no muestra el borde de día actual.
- RF-15: EL SISTEMA conserva la cabecera con el año y las etiquetas de cada semana o mes que ya muestra hoy. En «2 semanas» muestra una única etiqueta con el rango completo de las dos semanas. Cuando el rango cruza un cambio de año, la cabecera muestra ambos años. Además, rotula los días de la semana: cabecera lun–dom en semana, 2 semanas y mes, y columna de días a la izquierda de cada grupo en los periodos agrupados por mes.
- RF-16: EL SISTEMA conserva el comportamiento actual de cada recuadro: muestra su fecha y minutos, se puede pulsar para enfocar las tarjetas y se anuncia a las tecnologías de asistencia.

## Requisitos no funcionales

- Accesibilidad: el día actual se identifica también para lectores de pantalla, no solo por color; los recuadros conservan su nombre accesible con fecha y minutos; el foco y la selección siguen siendo visibles.
- Responsive: sin scroll horizontal a 375 px; la cuadrícula se recalcula al cambiar el ancho de la ventana.
- Rendimiento: cambiar de periodo o redimensionar no añade peticiones al servidor ni bloquea la interacción.
- Idioma: etiquetas y textos en español.
- Consistencia: el periodo «2 semanas» usa el mismo criterio de cálculo (dos semanas naturales lun–dom) y la misma etiqueta en Inicio y en Estadísticas.

## Casos límite

- Mes que empieza o termina a mitad de semana: los huecos se rellenan con recuadros vacíos, sin desplazar los días.
- Periodos agrupados por mes que cruzan un cambio de mes a mitad de semana: cada día se muestra en el grupo de su mes y la columna semanal queda incompleta, con huecos vacíos; no se arrastran días al mes vecino.
- 2 semanas que cruzan un cambio de mes o de año: una única etiqueta con el rango completo y la cabecera de año refleja ambos años si aplica.
- 3 meses que abarca 4 meses naturales por contar hacia atrás desde hoy: se conserva la agrupación actual.
- Ventana estrecha (375 px): los recuadros se reducen; la cuadrícula no desborda ni genera scroll horizontal.
- Sin datos o fechas inválidas: se mantiene el mensaje «Sin datos para este rango.» y se omiten los días inválidos.
- Día actual fuera del rango: no se pinta su borde (por ejemplo, si en el futuro se permite consultar otro rango).
- Cambio de periodo con el día actual seleccionado: el resaltado de hoy y el de selección se conservan si el día sigue en el rango.
- Panel muy ancho: en semana y 3 meses los recuadros crecen para llenar el ancho disponible; 2 semanas usa el 78 % del ancho y se centra; el mes usa un tamaño propio acotado a 36 px y dos semanas por fila. En 6/12 meses y año se conserva el diseño actual con salto de línea y solo se centra.

## Fuera de alcance

- Cambiar los cálculos de los periodos existentes (semana, mes, 3/6/12 meses y año) salvo añadir 2 semanas y las etiquetas.
- Cambiar el contrato de datos más allá del nuevo periodo y las etiquetas.
- Cambiar la interacción de selección, el enfoque de tarjetas, los niveles de actividad o la meta diaria.
- Rediseñar la agrupación de 6/12 meses y año más allá de centrarla y añadir el eje de días a la izquierda.
- Añadir scroll interno o paginación al calendario.
- Cambiar la disposición de los controles del calendario.
- Temas visuales, modo oscuro o animaciones nuevas.

## Criterios de finalización

- RF-1 a RF-16 cubiertos por tests del calendario, del selector de periodos y del rango de 2 semanas.
- `npm test` y `npm run lint` en verde desde la raíz.
- Cada test nuevo falla sin el cambio (rojo → verde); la reversión se comprueba en la verificación detallada o de cierre.
- Comprobación manual en Chrome a 900 px y 375 px con todos los periodos: la cuadrícula se centra, no desborda, el día actual se distingue y las etiquetas son las acordadas.

## Dudas abiertas

- [Resuelta] Color del borde de día actual: naranja `#f97316`, distinto del verde de meta y del índigo de selección; se concretó en el plan.
