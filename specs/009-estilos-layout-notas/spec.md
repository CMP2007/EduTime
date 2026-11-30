# Spec 009 — Estilos accesibles, layout adaptable y notas expandibles

> Origen: deuda pendiente (B11-4, B11-5, B11-8) y observación de uso sobre notas largas
> Estado: aprobada (2026-11-27)

## Contexto y objetivo

StudyTrack ya tiene una interfaz consistente y una suite de estilos dividida por responsabilidad. Quedan tres debilidades de la revisión de estilos y una observación de uso:

1. El foco de teclado solo se distingue con claridad en botones y enlaces. Al recorrer un formulario con Tab, los campos no muestran un indicador tan claro como los botones.
2. Algunos valores de layout (capas de los diálogos, anchos máximos, anchos de panel y tamaños de control) están dispersos y se repiten; un ajuste obliga a buscarlos en varios sitios y pueden divergir.
3. A 375 px, el bloque de duración del formulario de clase sobresale unos 8 px de su contenedor. La página no genera scroll horizontal por ese bloque, pero el grupo puede provocar scroll interno.
4. Una nota larga sin espacios ensancha la página en los listados de clases. Ese ensanchamiento desplaza los diálogos que se abren desde Historial y Estadísticas, que parecen desbordados; desde Inicio, donde no hay listado, se ven bien.
5. Las notas se muestran siempre completas. Una nota extensa alarga la fila y no hay forma de reducirla para comparar clases.

Objetivo: cerrar esas debilidades con un comportamiento accesible y adaptable, sin rediseñar la interfaz: foco de teclado visible en todos los controles, valores de layout con una sola fuente, formulario que cabe a 375 px, y notas con vista reducida de una línea, desvanecido y expansión bajo demanda.

Nota de registro: B11-6 se reutiliza en `DEUDA_TECNICA.md` para esta funcionalidad de notas expandibles; el comportamiento del área de observaciones del formulario no cambia.

## Usuarios / actores

- Persona que consulta y compara clases en Historial o Estadísticas.
- Persona que navega con teclado (Tab, Mayús+Tab, Intro, Espacio).
- Persona que usa la aplicación en un móvil o ventana estrecha (375 px).
- Persona que usa un lector de pantalla.

## Historias de usuario

- H1: Como persona que navega con teclado, quiero ver dónde está el foco en cualquier control para no perderme al rellenar el formulario.
- H2: Como persona que usa el móvil, quiero que el formulario y los diálogos quepan en la pantalla sin desplazamientos horizontales.
- H3: Como persona que compara clases, quiero ver una vista corta de cada nota y expandirla solo cuando me interese.
- H4: Como persona que mantiene la interfaz, quiero que los valores de layout tengan una sola definición para que un cambio no se aplique a medias.

## Definiciones

- **Nota**: texto libre de observaciones de una clase.
- **Vista reducida**: representación de la nota en una sola línea visual; si el texto no cabe, el final se desvanece.
- **Vista expandida**: representación de la nota con todo su contenido y sus saltos de línea.
- **Nota que no cabe**: nota cuyo contenido completo no cabe en una línea en el ancho disponible.
- **Nota que cabe**: nota cuyo contenido completo cabe en una línea en el ancho disponible.
- **Espacio disponible**: ancho útil de la fila de la clase, descontando el espacio reservado para los botones de editar y eliminar.
- **Diálogo**: ventana emergente que se superpone al contenido (formulario de clase, temáticas, confirmación de borrado, aviso de datos de ejemplo).
- **Control de la nota**: elemento que alterna entre «Mostrar más» y «Mostrar menos».

## Requisitos funcionales (EARS)

### Foco y movimiento

- RF-1: CUANDO una persona recorre la interfaz con el teclado y el foco llega a un control interactivo, EL SISTEMA muestra un indicador de foco visible y consistente.
- RF-2: EL SISTEMA aplica el indicador de foco a todos los controles interactivos, incluidos botones, enlaces, campos de texto, selectores, áreas de texto y el control de la nota.
- RF-3: CUANDO un botón o un enlace recibe el foco mediante el ratón o el tacto, EL SISTEMA no muestra el indicador reservado a la navegación por teclado. Los campos de texto, selectores y áreas de texto quedan fuera de este comportamiento: muestran el indicador siempre que reciben el foco, porque admiten escritura.
- RF-4: MIENTRAS el sistema operativo indica reducir el movimiento, EL SISTEMA reduce o desactiva las animaciones y transiciones.

### Valores de layout (mantenibilidad)

- RF-5: EL SISTEMA usa un conjunto único de valores de diseño para los siguientes elementos, de modo que cada valor se define una sola vez:
  - capa de los diálogos;
  - ancho máximo del diálogo y su variante pequeña;
  - margen del diálogo respecto al borde de la pantalla;
  - ancho del panel de controles del calendario;
  - ancho mínimo de la rejilla del calendario;
  - alto mínimo de los botones de acción;
  - alto mínimo del área de texto;
  - ancho mínimo de un campo de filtro que se expande;
  - ancho del campo de duración;
  - tamaño del botón de alta de temática;
  - ancho máximo y margen lateral del contenedor de la aplicación;
  - alto de la barra de progreso;
  - alto de la barra de temática;
  - tamaño de la celda del calendario.
- RF-6: CUANDO se ajusta uno de esos valores, EL SISTEMA lo aplica en todos los lugares que lo usan sin cambiar la apariencia por defecto.

### Formulario a 375 px

- RF-7: CUANDO el formulario de clase se muestra en una pantalla de 375 px de ancho, EL SISTEMA muestra el bloque de duración dentro de su contenedor, sin desbordamiento horizontal interno.
- RF-8: MIENTRAS el ancho es de 375 px, EL SISTEMA mantiene los campos de horas y minutos en la misma fila y los ajusta al ancho disponible.
- RF-9: A 375 px, EL SISTEMA no genera desplazamiento horizontal en ninguna de las vistas ni en los diálogos.

### Notas en los listados

- RF-10: CUANDO una clase tiene una nota que no cabe en una línea, EL SISTEMA muestra la vista reducida con un desvanecido al final y un control «Mostrar más» superpuesto en la esquina inferior izquierda de la línea.
- RF-11: CUANDO una clase tiene una nota que cabe en una línea, EL SISTEMA la muestra completa en una sola línea y no muestra el control.
- RF-12: CUANDO una clase no tiene nota o solo contiene espacios en blanco (espacios, tabuladores o saltos de línea), EL SISTEMA no muestra el bloque de nota ni el control.
- RF-13: CUANDO la persona pulsa el control «Mostrar más» o la línea de la nota reducida, EL SISTEMA muestra la vista expandida y el control pasa a «Mostrar menos», situado una línea debajo del texto y alineado a la izquierda.
- RF-14: CUANDO la persona pulsa «Mostrar menos» o la nota expandida, EL SISTEMA vuelve a la vista reducida y el control vuelve a superponerse en la esquina inferior izquierda de la línea. Si la nota ahora cabe en una línea, se muestra completa y el control desaparece.
- RF-15: MIENTRAS la nota no está expandida, EL SISTEMA sustituye los saltos de línea por espacios para ocupar una sola línea visual.
- RF-16: CUANDO la nota está en vista expandida, EL SISTEMA conserva los saltos de línea originales y ajusta las palabras largas para no desbordar.
- RF-17: CUANDO el ancho disponible cambia, EL SISTEMA recalcula si la nota cabe. Si cabe, la muestra completa en una sola línea, sin desvanecido ni control, aunque antes estuviera expandida. Si no cabe, mantiene la vista que corresponda: reducida con «Mostrar más» o expandida con «Mostrar menos» si la persona la había expandido.
- RF-18: CUANDO se recarga el listado o cambian los filtros, EL SISTEMA devuelve todas las notas a la vista reducida.
- RF-19: MIENTRAS la nota está en vista reducida, EL SISTEMA reserva un espacio antes de los botones de editar y eliminar y termina el desvanecido dentro de ese espacio.
- RF-20: EL SISTEMA mantiene los botones de editar y eliminar centrados verticalmente respecto a la fila cuando la fila está en disposición horizontal. CUANDO la fila se apila en pantallas estrechas, EL SISTEMA conserva la disposición actual de los botones a ancho completo.
- RF-21: CUANDO hay varias notas, EL SISTEMA permite expandir o reducir cada una de forma independiente.
- RF-25: CUANDO la persona pulsa la línea de la nota mientras hay una selección de texto activa, EL SISTEMA no alterna la vista.

### Accesibilidad de las notas

- RF-22: CUANDO una persona usa un lector de pantalla y la nota está reducida, EL SISTEMA anuncia solo la parte visible de la nota, cortada en la última palabra completa que quepa, y el estado «Mostrar más». CUANDO la nota está expandida, EL SISTEMA anuncia el texto completo y el estado «Mostrar menos».
- RF-23: CUANDO la persona expande o reduce una nota con el teclado, EL SISTEMA mantiene el foco en el control y no desplaza la página de forma inesperada.

### Diálogos

- RF-24: CUANDO se abre un diálogo desde cualquier vista a 375 px, EL SISTEMA lo muestra dentro del área visible y permite desplazarse por su contenido si es más alto que la pantalla.

## Requisitos no funcionales

- **Accesibilidad**: el indicador de foco debe distinguirse del estado normal y del fondo, y no depender solo de un cambio de color del texto. El control de la nota debe tener un nombre comprensible, comunicar su estado y ser operable con teclado. El foco programático sigue la heurística del navegador: no se fuerza el indicador si la última interacción fue con ratón.
- **Mantenibilidad**: los valores de layout de RF-5 se definen una sola vez y se reutilizan; un cambio no exige buscarlos en varios sitios.
- **Compatibilidad**: el comportamiento se verifica a 375 px de ancho. La apariencia en anchos mayores no cambia salvo los ajustes explícitos de esta spec.
- **Idioma**: los textos visibles nuevos («Mostrar más», «Mostrar menos») están en español.
- **Sin regresión visual**: los colores, tipografías, sombras y radios actuales se mantienen. Los cambios de esta spec son de foco, contención y disposición.
- **Contención de texto**: ningún texto, incluido uno sin espacios, puede ensanchar una vista o un diálogo más allá del ancho disponible.

## Casos límite

- Nota vacía o compuesta solo por espacios en blanco (espacios, tabuladores o saltos de línea): no se muestra bloque ni control.
- Nota que cabe exactamente en el ancho disponible: se muestra completa, sin control.
- Nota de una sola palabra muy larga o una URL sin espacios: se reduce con desvanecido; al expandir, se ajusta sin generar scroll horizontal.
- Nota con muchos saltos de línea: en vista reducida ocupa una sola línea visual; al expandir conserva los saltos.
- Ventana que se ensancha hasta que la nota cabe: se muestra completa en una sola línea, sin desvanecido ni control, aunque antes estuviera expandida.
- Varias notas expandidas a la vez: cada una mantiene su estado de forma independiente.
- Nota expandida y luego editada o eliminada: al recargar el listado vuelve a la vista reducida; si se elimina, desaparece.
- Foco en el control al reducir la nota: el foco permanece en el control y la página no salta.
- Diálogo más alto que la pantalla: se desplaza en vertical por dentro, sin scroll horizontal.
- Nombres de temática largos en los diálogos: se contienen y no ensanchan el diálogo.
- Foco programático al abrir un diálogo: se aplica la heurística del navegador, sin forzar el indicador si la última interacción fue con ratón.

## Fuera de alcance

- Rediseño visual, cambios de paleta, tipografía, sombras o radios.
- Cambiar el comportamiento del área de observaciones del formulario: se mantiene tal cual, con su tamaño actual y su crecimiento automático. B11-6 se reutiliza en el registro de deuda para esta funcionalidad de notas expandibles.
- Editar notas desde el listado.
- Conservar la expansión de una nota entre recargas, cambios de pestaña o sesiones.
- Mostrar notas fuera de los listados de clases.
- Paginación, virtualización o cambio del orden del listado.
- Cambios en la API, el modelo de datos o las reglas de negocio.
- Pruebas de extremo a extremo reales (B0-7); el anuncio con lector de pantalla se comprobará en esa capa.
- Compatibilidad con navegadores antiguos que no admitan las técnicas de contención y foco usadas.

## Criterios de finalización

- RF-1 a RF-25 cubiertos por tests en `frontend/test/` o por comprobación manual cuando dependan de layout real.
- `npm test` y `npm run lint` en verde desde la raíz.
- Cada test nuevo falla sin el cambio (rojo → verde); la mutación por reversión se comprueba en la verificación detallada o de cierre.
- Comprobación manual con Chrome DevTools a 375 px en Inicio, Historial, Estadísticas, formulario de clase, diálogo de temáticas, confirmación de borrado y aviso de datos de ejemplo:
  - ninguna vista ni diálogo genera scroll horizontal de página;
  - el bloque de duración cabe dentro del formulario;
  - las notas se reducen, se expanden y se reducen de nuevo;
  - los botones de editar y eliminar quedan centrados;
  - el foco de teclado se ve en todos los controles.
- Comprobación manual de teclado: recorrer con Tab el formulario y los diálogos, ver el indicador en todos los controles y comprobar que botones y enlaces no lo muestran al hacer clic mientras los campos sí.
- Comprobación manual de notas: nota corta sin control; nota larga con desvanecido; expandir y reducir; nota con saltos de línea; nota sin espacios.
- La apariencia en anchos mayores se mantiene salvo los cambios explícitos de esta spec.

## Dudas abiertas

Ninguna. El ancho objetivo es 375 px; no se valida a 320 px.
