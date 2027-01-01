# Construcción y mantenimiento

## Aplicación

Se ha usado Node 26 con npm y Python 3.12 en macOS. El flujo web usa Node 24 en Ubuntu. Para compilar con el mapa publicado, desde la raíz en macOS o Bash con curl, shasum y unzip disponibles, ejecuta lo siguiente.

```sh
npm ci --ignore-scripts
bash tools/world.sh
npm test
npm run build
npm run dev
```

El mapa procede del [paquete fechado](https://github.com/Ale-Newport/JustDrive/releases/tag/map-261220). El [paquete de terreno](relieve.md) se descarga por separado. El script verifica ambos ZIP y después los archivos con sus manifiestos. En Windows se pueden extraer los dos ZIP en public y ejecutar `node tools/prepare.mjs`. Esta preparación cambia la extensión de gzip a bin para evitar que el servidor descomprima antes de verificar. El identificador de archivo en el manifiesto conserva la extensión original.

Para ejecutar desde el código fuente, instala el runtime oficial fijado mediante `node node_modules/electron/install.js` y luego usa `npm run desktop`. La distribución cruzada actual se prepara desde macOS con los archivos oficiales comprobados mediante sus huellas, ditto, plutil y codesign.

Para preparar una versión de prueba desde un Mac, compila la web y usa el comando siguiente con NSIS disponible para Windows. Puedes seleccionar una sola plataforma. Si `makensis` está fuera de la ruta habitual, indica la ruta absoluta mediante `MAKENSIS` y la carpeta de recursos mediante `NSISDIR`.

```sh
npm run build
node tools/package.mjs --candidate darwin-arm64 darwin-x64 win32-x64
```

La carpeta `release/<versión>-dev.<identificador>` incluye los ZIP elegidos. Con `win32-x64` se genera también el instalador por usuario. El identificador son los diez primeros caracteres hexadecimales del SHA-256 de `dist/index.html`. Identifica la portada de la compilación, no todos los archivos del mapa. Para comprobar un paquete completo utiliza su propia suma de verificación. Si se repite el comando con la misma portada se regeneran los paquetes en la misma carpeta.

**JustDrive Pruebas** tiene un perfil separado del de JustDrive. En Windows tiene su propia carpeta de instalación, acceso directo y registro de desinstalación. En macOS se conserva el nombre de archivo `JustDrive.app` dentro del ZIP y cambia el identificador de la aplicación. Extrae el ZIP en una carpeta independiente. El comando de prueba no sustituye la copia de `release/JustDrive.app` ni publica una versión en GitHub.

Para obtener solo una aplicación local de prueba en Apple Silicon, usa `npm run build` y luego `node tools/package.mjs darwin-arm64 --preview`. El comando comprueba la firma local y sustituye `release/JustDrive.app`, la única aplicación que se conserva en la carpeta. El número de versión contiene los primeros diez caracteres de la huella SHA-256 del HTML compilado, que referencia los fragmentos de Vite. Este identificador no comprueba el contenido completo del paquete. Las carpetas intermedias se crean en `.cache/`, donde Spotlight no busca. Para generar los archivos distribuibles se utiliza la variante sin `--preview`.

```sh
npm run build
node tools/package.mjs darwin-arm64 win32-x64 darwin-x64
cd release
shasum -a 256 JustDrive-*.zip > SHA256SUMS
```

GitHub Pages usa la opción GitHub Actions. El flujo [pages.yml](../.github/workflows/pages.yml) descarga el mapa, ejecuta las pruebas, compila con rutas relativas, sube dist y despliega. Requiere permisos de lectura, escritura de Pages y token OIDC para el despliegue. Para un fork modifica el origen de descarga si mantienes tu propia base. El código local puede publicarse con `git push origin main` cuando se haya revisado. Ninguna clave se incluye en el cliente.

## Reconstrucción de datos

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r geo/requirements.txt
.venv/bin/python geo/fetch.py
.venv/bin/python geo/compare.py
.venv/bin/python geo/build.py
.venv/bin/python geo/relief.py --fetch
node tools/prepare.mjs
node --import tsx tools/coverage.mjs
.venv/bin/python -m unittest discover geo
```

Los nombres y sumas originales están en [sources.json](../geo/sources.json). La disponibilidad histórica de los PBF de Geofabrik tiene límites. Si se retira la fecha, utiliza el paquete derivado publicado o genera un candidato de una fecha nueva. Los datos originales y los paquetes grandes permanecen fuera del historial Git.

* **Sistema de referencia.** Entrada WGS84. Transformación PROJ a REGCAN95 / UTM 28N. En el plano local, x es el este menos 410000 y z es 3120000 menos el norte. La altura es y. El grupo 3D se desplaza en sentido opuesto al coche para conservar precisión. No se escalan las distancias entre pueblos.
* **Grafo.** positions guarda pares Int32 de decímetros, edges guarda ternas UInt32 de nodo inicial, final e índice de vía, ambos little endian. Un tramo de ejecución es el índice de terna más uno y su signo el sentido. El grafo conecta por identificador OSM y conserva oneway, rotondas, accesos, etiquetas de carriles, puentes y túneles. No crea una intersección por el mero cruce geométrico. Las restricciones simples por nodo se usan en las rutas. Hay dos relaciones complejas sin resolver. Faltan conectividad fina de carril y validación de accesos temporales. Puede haber errores en los giros y en vías de acceso limitado.
* **Relieve.** En Las Palmas prevalece el [MDT local](palmas.md). El [MDT insular](relieve.md) se carga por sectores próximos en una ventana de 2,4 km a cada lado del jugador. Las dos geoceldas GLO-30, interpoladas a malla de 25 m, permanecen como respaldo y base cartográfica. El sistema traza perfiles separados entre extremos de cadenas de puentes y túneles. La geometría del terreno se recorta contra prismas orientados siguiendo las rasantes. Las caras de objetos que invaden el túnel se separan en otra capa para la cámara de superficie. Sigue siendo posible encontrar solapamientos, especialmente en portales, uniones y obras que no tienen etiquetas.
* **Firme y ruedas.** La corrección transversal conserva las cotas del eje y atenúa las pendientes laterales del terreno hacia un 2 % estimado donde hay una sola calzada aislada. Mezcla ejes próximos en cruces y excluye viales de servicio, puentes y túneles. La altura bajo cada rueda determina pendiente, peralte y desplazamiento diagonal. Los límites del modelo son 32 %, 10 % y 45 mm. La transferencia diagonal conserva la carga de cada eje. Se limita para evitar cargas negativas. La vista del conductor acompaña el balanceo. Estas aproximaciones no equivalen a mediciones del vehículo ni de la sección vial.
* **Imagen y sonido.** La calidad media y alta añade un horizonte con relieve y reflejos en lluvia. Una cámara de resolución reducida refleja la escena sobre el plano tangente local. El [motor del limpiaparabrisas](../core/wipers.ts) conserva la fase al cambiar de cámara y completa el ciclo al desconectarse. El agua se regenera según la última pasada por cada punto y se seca progresivamente bajo cubierta. El [paso HDR](../apps/web/lighting.ts) intersecta los rayos de la cámara con el plano de cristal y consulta el color de la escena detrás de cada gota. La profundidad impide que el efecto se superponga a los retrovisores, pilares o brazos. Sin HDR se dibuja un plano transparente con la misma máscara y sin refracción. Las [salpicaduras](../apps/web/spray.ts) en media y alta usan un máximo compartido de 1.792 partículas en coordenadas del mundo. El sonido de rodadura en lluvia responde a la fuerza del agua. La síntesis en Web Audio combina armónicos de combustión, motor eléctrico, rodadura, deslizamiento, lluvia y vehículos cercanos. Los controles y las luces quedan en las nuevas muestras de repetición. Los informes antiguos pueden carecer de esos campos.
* **Sectores.** Un índice de 160 m agrupa los tramos. La sesión solicita teselas de edificios de 1 km y genera 9 o 25 sectores de 160 m según calidad, descarta los lejanos y conserva el grafo y el relieve. El primer punto de cada edificio determina su tesela. Hay detalle procedural en fachadas, palmeras, bordillos y luminarias. Son estimaciones visuales. La escala de altura de cubiertas puede sobreestimar edificios. La escena no es fotogramétrica.
* **Cobertura.** [Informe por municipio](cobertura.md). El mapa de calidad muestra datos disponibles sobre anchura y cantidad de carriles. El extracto carece de aval oficial de exactitud. No se han certificado señales ni calculado porcentajes frente a un censo real completo.

## Examen y clases

El núcleo no depende de la pantalla y se prueba con un conductor simulado en [exam-drive.test.ts](../tests/exam-drive.test.ts).

- [ahead.ts](../core/ahead.ts) recorre la calle por delante del coche y devuelve lo que se acerca: señales, glorietas, pasos, curvas, cambios de límite, incorporaciones, salidas y túneles.
- [watch.ts](../core/watch.ts) busca faltas. El tutor y el examinador reciben los mismos datos.
- [examiner.ts](../core/examiner.ts) lleva las cuatro partes de la prueba y elige el recorrido más variado de 24.
- [coach.ts](../core/coach.ts) decide qué explicar y cuándo, con los textos de [rulebook.ts](../core/rulebook.ts) y las zonas de [zones.ts](../core/zones.ts). Los artículos corresponden al texto consolidado del 26 de junio de 2026, que cambió la numeración. No los copies de manuales anteriores.

## Auditoría del mapa

`node --import tsx tools/audit-map.mjs` busca en toda la isla calles superpuestas, calzadas en el mar, picos, edificios sobre la calzada y calles sin salida legal. `--check` falla si hay más de los admitidos en `tools/audit-map.json`. Las correcciones se aplican al cargar y no modifican los datos de origen:

- `core/quays.json` da altura a los muelles que el terreno aún tenía como mar. Lo genera `geo/quays.py`.
- `core/links.json` recupera accesos, pistas y vías privadas que el importador descartaba aunque fueran la única entrada o salida de una calle. Donde ni así había salida legal, da doble sentido al tramo más corto que la abre. Ese doble sentido es una **estimación**, no un dato del mapa. Lo genera `geo/links.py` a partir del extracto fijado de OpenStreetMap.
- `core/mends.json` une 14 cruces a la misma altura que no tenían nudo, redondea 9 curvas dibujadas como un solo vértice y deja un carril por sentido en un tramo de la GC-500 contrastado con la ortofoto. Lo genera `tools/mends.mjs`. [core/mends.ts](../core/mends.ts) lo aplica al cargar y numera los tramos nuevos detrás de los existentes. También da firme de tierra y 3 m de ancho a las pistas sin datos.
- `core/couples.json` ajusta el ancho de las calzadas dobles que no cabían entre sus ejes. Lo genera `tools/couples.mjs`.
- `geo/towns.py` recorta la parte de los edificios que ocupaba la calzada, con los ejes y anchos que dibuja el simulador (`tools/axes.mjs`).
- [Network.halves](../core/network.ts) reconoce dónde se juntan dos calzadas, también si la señal prohíbe cambiar de sentido, y evita que los carriles de una pisen la otra.
- `core/paint.ts` une tres finales de calle que el mapa dibuja encima de otra sin conectarlos.

Cada paso depende del anterior. Si cambias uno, repite los siguientes en este orden y termina con la auditoría:

```sh
.venv/bin/python geo/links.py
node --import tsx tools/mends.mjs
node --import tsx tools/couples.mjs
node --import tsx tools/grades.mjs
node --import tsx tools/levels.mjs
node --import tsx tools/joints.mjs
node --import tsx tools/alignment.mjs
node --import tsx tools/bumps.mjs
node --import tsx tools/loops.mjs
.venv/bin/python geo/towns.py
node --import tsx tools/audit-map.mjs --check
```

## Interfaz

Los colores y medidas están al principio de [style.css](../apps/web/style.css). El menú y la salida ocupan `--rail` y `--dock`, y [map.ts](../apps/web/map.ts) los lee para centrar la isla en el hueco libre. El relieve se tiñe una vez al cargar y se aplana al acercarse. Los números de carretera llevan el color de su categoría en España. La tipografía es Barlow, con licencia OFL.

En marcha, [drive.css](../apps/web/drive.css) agrupa abajo a la derecha el mapa, la marcha, la velocidad y el límite. Las indicaciones aparecen arriba como un cartel azul, y los avisos dicen la gravedad de la falta. En pantallas táctiles, el examen, las clases y la conducción libre añaden dos filas de mandos, y **Mandos** despliega la segunda.

## Circuitos del tráfico

[tools/loops.mjs](../tools/loops.mjs) calcula circuitos cerrados sobre el grafo de sentidos permitidos según una demanda supuesta por categoría de vía. La referencia son cuatro coches por kilómetro en una carretera terciaria. El resultado ocupa 160 kB en `public/fleet/loops.bin`. Contiene 9.621 circuitos, con 9.336 m de mediana y 83.192 m de máximo.

La [flota](../core/fleet.ts) convierte cada circuito en un horario. La posición de un coche lejano es una función del tiempo, sin simulación. A menos de 300 m lo mueve el [modelo de tráfico](../core/traffic.ts), que acumula su retraso respecto al horario. Al alejarse conserva ese retraso, así que no salta. El número del circuito decide la carrocería, el color y la matrícula.

La [red de carreteras](../core/network.ts) guarda las entradas legales de cada nudo en un vector de tramos con signo. Un segundo vector marca el comienzo de cada lista y lleva un elemento extra con el total. La carga cuenta las llegadas mientras prepara las salidas y recorre los tramos en sentido descendente para rellenar las listas en orden ascendente. Por cada tramo se guarda el sentido nominal y, si la vía lo permite, el inverso. En un bucle de doble sentido se conserva primero el positivo.

El número de brazos físicos se cuenta aparte, incluso cuando una señal prohíbe entrar por alguno de ellos. El [tráfico](../core/crossroads.ts) usa los mismos datos que los [avisos de prioridad](../core/ahead.ts). El cálculo de la distancia de parada puede retroceder por el tramo anterior cuando solo hay una entrada posible sin cambiar de sentido. Los datos se comparten también con el ejercicio de adelantamiento. Se deben consultar como vistas de solo lectura.

Para comprobar el orden de todas las entradas, los brazos y las prioridades, ejecutar `node --import tsx --test tests/crossroads.test.ts`. La [prueba](../tests/crossroads.test.ts) recorre las aristas en orden directo. También repite la consulta sobre una vista de la red que falla si se vuelve a leer un extremo o el sentido de una calle.

En los cruces corrientes, [core/crossroads.ts](../core/crossroads.ts) enlaza los carriles con una curva y decide la preferencia. Por orden mandan la glorieta, el STOP, el ceda, la categoría de la vía, seguir por la misma calle y la derecha. Si un coche espera más de 25 s, el que llega con sitio para frenar le deja pasar.

Para cada pareja de giros se guarda en qué puntos se tocarían las dos carrocerías. Con eso, dos coches que ya están dentro del cruce saben cuántos metros les faltan para encontrarse y pasa primero el que llega antes. La misma regla vale cuando ninguno tiene preferencia, como en un brazo estrecho en el que uno sale y otro entra. En una incorporación, el coche de la vía principal empieza a frenar en cuanto el del ramal está dentro, según la diferencia de velocidad. Los ramales de autopista se toman con una aceleración lateral un 50 % mayor que una esquina.

Donde las dos calzadas de una carretera se juntan en una sola, el mapa acerca los ejes hasta que coinciden. [Network.point](../core/network.ts) aparta a cada conductor hacia su derecha para que siempre queden 2,7 m entre ellos. En un cruce muy cerrado, quien espera se detiene antes de invadir la salida contraria.

```sh
node --import tsx tools/loops.mjs
node --import tsx tools/loops.mjs --check
```

## Aceras y aparcamiento

Fuera del rectángulo medido de Siete Palmas, [core/pavements.ts](../core/pavements.ts) calcula en cada punto la distancia al bordillo de todas las calles próximas. La malla corta esa distancia con el bordillo, la losa, el rebaje de los pasos y las fachadas. Las esquinas se redondean y las isletas terminan donde miden 1,7 m.

La acera mide 2,3 m y se prolonga hasta la fachada si está a menos de 7,6 m. Donde caben, se añaden plazas en línea de 2,05 m. Sus extremos se abren en chaflán y las de dos tramos seguidos se unen en las curvas. OpenStreetMap no indica qué calles tienen aparcamiento. La ocupación, el modelo y la separación de cada plaza son fijos y estimados.

Donde el mapa no tiene farolas, [core/street-lamps.ts](../core/street-lamps.ts) las reparte cada 30 m a lo largo de toda la calle, aunque el mapa la divida en muchos tramos. Se ponen junto al bordillo o detrás de los coches aparcados, lejos de los pasos de peatones, y cambian de lado donde no hay acera. Antes no había ninguna en las calles con aparcamiento a los dos lados. Su posición es estimada.

## Marcas viales leídas en la ortofoto

El mapa sitúa los pasos de peatones y las líneas de STOP con varios metros de error, y le faltan muchos. Los [programas de geo/paint](../geo/paint/README.md) los buscan en la ortofoto PNOA de toda la isla, a 26 cm por píxel, y guardan el resultado en [core/paint.json](../core/paint.json). No se ha calcado Google Maps, porque sus condiciones lo prohíben.

| Dato | Cantidad |
|---|---:|
| Pasos con forma y posición medidas | 9.298 |
| Pasos añadidos que faltaban en el mapa | 1.695 |
| STOP añadidos | 1.599 |
| Ceda el paso añadidos | 610 |
| Señales del mapa movidas a su línea | 1.239 |
| Señales del mapa confirmadas en su sitio | 1.259 |
| Señales del mapa con el tipo corregido | 4 |
| Cruces con el semáforo llevado del centro a sus entradas | 45, con 26 entradas estimadas |
| Calles con el ancho medido | 15.805 |
| Calles con el tipo de línea leído | 7.461 |

[core/paint.ts](../core/paint.ts) mueve el nudo de la señal, así que el tráfico, las personas y la pintura usan el mismo punto. Las señales nuevas parten el tramo en dos sin cambiar el número de los demás.

Las líneas largas se cortan donde entrarían en la calzada de otra calle. El borde de la vía principal sigue, discontinuo, ante la boca de la menor. Donde se juntan las dos calzadas de una carretera se dibuja una sola línea entre ambas.

La foto no enseña postes, semáforos ni tiempos. Tampoco se lee nada bajo árboles, coches o sombras muy oscuras, y ahí queda lo que dice el mapa.

## Edificios de los demás municipios

[geo/towns.py](../geo/towns.py) lee las huellas y las plantas del Catastro de los 21 municipios, quita las que ya están en el mapa y recorta 16.026 que invadían una calle. Añade 118.855 volúmenes en 1.070 piezas de 1 km, 7 MB en total, que el [juego carga](../core/towns.ts) al acercarse. No guarda direcciones, titulares ni referencias de parcela. Fachadas, colores y altura por planta son estimaciones.

```sh
.venv/bin/python geo/towns.py --fetch
.venv/bin/python geo/towns.py --check
```

## De la rueda al agua y a los retrovisores

[El equilibrio del freno](../core/vehicle.ts) considera las cuatro ruedas cuando hay presión de pedal. Se calcula la fuerza disponible con la dirección, la reacción vertical, la temperatura y el agarre de cada apoyo. En la prueba con sólo freno de estacionamiento sigue actuando el eje trasero. El viento y la pendiente introducen fuerzas y momentos que deben poder compensarse simultáneamente.

[Las rodadas](../core/wheel-wake.ts) unen las posiciones consecutivas con una curva cúbica cuando las velocidades de los extremos concuerdan con la trayectoria. Cada límite se comparte entre dos tramos. La interpolación del cuadrado de la velocidad con la distancia aproxima una aceleración constante y permite estimar cuándo pasa la rueda por cada celda. La reposición empieza en ese instante. No se conectan cambios de sentido, pérdidas de apoyo ni saltos de posición.

En las calzadas seleccionadas de Hoya y Pintor Felo Monzón se recortan [las 57 rejillas](../core/grate-grid.ts) contra la malla de agua de 6,25 cm. El recorte se calcula una sola vez. La adherencia sigue usando el área de neumático apoyada sobre el metal. La huella que deja el agua usa la fracción de metal de la propia celda. Fuera de estos tramos se conserva el cálculo a partir del apoyo. El factor del 65 % es una aproximación pendiente de medir.

[FrameRoot](../apps/web/frame-root.ts) permite que las vistas del mismo instante compartan la transformación del mundo. La cabina, las cámaras y las luces que se desplazan entre vistas permanecen fuera del grupo. La primera pasada actualiza los objetos y un bloque `finally` restablece el comportamiento normal incluso si falla el dibujo. Cualquier cambio futuro de posición, escala o rotación de un objeto de ese grupo debe ocurrir antes de `beginViews()` o iniciar otra actualización. La visibilidad puede cambiar entre pasadas.

[FrameHistory](../apps/web/frame-budget.ts) mantiene los 240 intervalos recientes y una cola circular de inicios del último segundo. Cada inicio entra y sale una vez. Al llegar un fotograma tardío se cierran todas las ventanas completas que lo incluyen. Los máximos de sesión persisten al pausar. La pausa descarta sólo los inicios incompletos. El control de resolución adaptativa sigue separado de estas estadísticas.

## Luz directa, resistencia por rueda y rodadas

[El filtro de los focos](../apps/web/spotlight.ts) aprovecha la visibilidad que calcula Three.js cuando la energía incidente es cero. Se omite la evaluación del material para ese foco. Las texturas proyectadas, la consulta de sombras y las derivadas permanecen en su orden original. La sustitución se aplica al bloque compartido al abrir la vista. Es idempotente y se conserva la versión de Three.js si no se reconoce la llamada esperada. Al actualizar la dependencia conviene repetir el contraste de píxeles y la traza de programas.

El último coche de un modelo puede salir antes de que entre otro. [Dos materiales invisibles](../apps/web/vehicle-light.ts) conservan las variantes de una y dos caras hasta cerrar la escena. La geometría sin vértices declara posición y normal para que coincidan las claves de compilación. Si faltan las normales, el controlador prepara una variante plana y se bloquea al necesitar la otra en marcha.

[La rodadura](../core/vehicle.ts) usa la carga de cada contacto menos la parte que sostiene el agua. La fuerza se opone a la proyección de la velocidad local del buje sobre la rueda orientada. Se suma su momento con los mismos brazos que en el contacto neumático. Entre 1 y 3,6 m/s la transición sigue al modelo de guiñada. En maniobra lenta la pérdida longitudinal se limita a la velocidad que queda para no invertirla al parar. La rodadura pasiva no se contabiliza como energía recuperada por el motor. Los coeficientes son parámetros del simulador pendientes de ensayo instrumental.

En [la rejilla de agua](../core/wheel-wake.ts), cada centro de celda recibe un instante de paso y una intensidad interpolados a lo largo de la huella. El agua se repone desde ese instante. Dos pasadas en un mismo intervalo se combinan en orden temporal. El modelo descarta saltos, pérdidas de contacto y ruedas paradas. La física sigue a 120 Hz, las marcas se actualizan con el tráfico a 30 Hz y las repeticiones utilizan sus muestras de 10 Hz. No se modifican las sesiones guardadas.

## Detalle por cámara y contacto en los rebajes

La [selección de detalle](../apps/web/street-detail.ts) usa la distancia desde el ojo a la caja del bloque con el origen flotante aplicado. A campo normal, la vista principal cambia al modelo compacto al superar 173 m y recupera el completo al volver a 151 m. El zoom amplía esos límites. Los espejos, la superficie reflectante de la calzada y la sonda de entorno tienen sus propias distancias de 46, 28 y 20 m. Las vistas auxiliares simplifican además las copas y el parque móvil estacionado. No avanzan la histéresis del conductor.

El [filtro del tráfico lejano](../apps/web/traffic-visibility.ts) copia una vez por paso las transformaciones y el color de cada coche. Antes de que Three.js suba las instancias de una cámara, comprueba la esfera que contiene la carrocería en la posición de cada coche. Esto conserva la identidad del tráfico al pasar de un retrovisor vacío a otro con vehículos. Las instancias con sombras compartidas mantienen el conjunto completo. Los faros reciben una versión de cuatro triángulos de cada pieza de copa. La sombra solar conserva la curvatura original.

[Los grupos grandes de mobiliario](../apps/web/street-bounds.ts), el parque y la Ciudad Deportiva comparten los atributos de vértice entre sus partes. Solo se separan los índices. Los tres vértices de cada triángulo amplían la caja de su grupo, incluso en los tramos diagonales largos. Así los espejos, la cabina y los faros pueden omitir una parte completa sin abrir cortes en los límites.

El [control de resolución](../apps/web/frame-budget.ts) agrupa intervalos de animación en ventanas de unos 900 ms. Baja de nivel si la media supera 17,55 ms y al menos el 14 % supera 18,5 ms. Una interrupción de 125 ms reinicia la muestra. Los niveles del renderizado HDR son 100, 90, 80 y 72 % por eje, con un mínimo de 720 píxeles en el eje corto cuando la ventana lo permite. La composición final conserva las dimensiones de salida. La recuperación exige varias ventanas con margen para evitar reasignaciones continuas. Con menos resolución también se espacian las actualizaciones de reflejos del firme y del entorno. Se mantienen los pasos de la simulación.

En [los rebajes](../core/surface.ts) se integra la altura del pavimento sobre una huella rectangular orientada con cada rueda. La longitud depende de la carga. Las medias de bordes opuestos dan las derivadas a lo largo y a lo ancho de la rueda, que se giran al sistema del chasis. La regla de Simpson de 3 × 3 se refina a 5 × 5 reutilizando los nueve puntos si la segunda diferencia central supera 4 mm en algún eje. El [control independiente](../tests/ramp-reference.ts) emplea 40 × 40 puntos medios. Es una comparación numérica, pendiente de calibración con neumáticos instrumentados.

[El agua desplazada](../core/wheel-wake.ts) admite dos alturas por celda a partir de 1,2 m de separación. La segunda utiliza un mapa disperso y una capa de la textura existente. La [repetición](../apps/web/replay-wake.ts) procesa las muestras del vehículo y los agentes a 10 Hz, incluidas las intermedias si el reproductor salta un fotograma. Al retroceder reconstruye el historial desde el inicio de la incidencia. No se repite la física ni se escriben cambios en la grabación. Se desconoce la huella anterior a la primera muestra y se corta el trazo si hay un salto temporal superior a 101 ms.

## Agua desplazada por las ruedas

Con acumulación de agua durante la conducción, [el modelo local](../core/wheel-wake.ts) conserva la fracción desplazada de la película en coordenadas métricas. Se actualiza a 30 Hz con las huellas barridas de las cuatro ruedas, el tráfico próximo y las guaguas. Cada pasada empieza detrás de la zona de apoyo. La velocidad, la carga, el abrigo y el drenaje modulan la retirada. Se evita unir posiciones si el recorrido exige un salto o si la rueda se queda sin apoyo. El tráfico ordinario usa carga nominal y las guaguas aportan cuatro razones de carga.

En cada paso de 1/120 s se promedian cuatro muestras bilineales de la fracción restante sobre la huella orientada. El resultado multiplica la profundidad antes de calcular elevación hidráulica y arrastre. Se mantiene la adherencia de base del firme mojado. La emisión de gotas usa el resultado de cada rueda del jugador y calcula el agua disponible para el resto de los vehículos. La visualización de la repetición lee las muestras grabadas de la sesión y no reconstruye el historial de agua en el suelo.

El déficit máximo es del 80 %. Se repone exponencialmente con una constante de 1,8 s y se retira de la memoria pasados 8 s, con un barrido cada cuarto de segundo. Los parámetros son de simulación. El índice conserva una cota por celda y filtra por diferencia de altura. Dos vías superpuestas pueden sustituirse en la memoria, sin transferir la huella a la otra altura.

En calidad media y alta, [la textura](../apps/web/wake-map.ts) dedica 512 × 512 celdas a 32 m de lado. Se usa una textura de dos capas para mantener el límite de 16 unidades de textura en las calles con iluminación y sombras. La primera repite el árido a escala constante. La segunda guarda déficit, cota local y ocupación. Dividir la cota filtrada por la ocupación evita mezclar el suelo con las celdas vacías. La huella atenúa el reflejo y se desvanece en los últimos tres metros. La calidad baja conserva el cálculo físico.

## Agua en los retrovisores exteriores

La [vista](../apps/web/view.ts) calcula el abrigo de cada espejo a partir de su posición tridimensional, con la pendiente del vehículo y la dirección de la lluvia. Se toma una franja de 19,6 cm paralela al eje transversal. La exposición de cada lado se integra por separado en [el modelo de lluvia](../core/wipers.ts). Se añaden viento lateral y agua pulverizada en el lado correspondiente. El ritmo de movimiento de las gotas comparte el reloj del parabrisas.

El [material de espejo](../apps/web/mirror.ts) desplaza la lectura del reflejo en dos escalas y atenúa el borde de cada gota. El tamaño proyectado filtra las gotas pequeñas. El aviso de ángulo muerto y las ayudas de ajuste se dibujan encima. Las dos presentaciones del mismo espejo comparten los datos de humedad. El interior queda protegido.

## Contacto sobre los reductores

El [perfil transversal elevado](../core/calming.ts) se evalúa sobre la longitud y el ancho proyectados del neumático, con su ángulo de dirección y su carga. La proyección de una huella rectangular sobre el eje de la vía da una distribución trapezoidal o uniforme. En cada intervalo entre quiebros se integra el producto de esa distribución y la altura por la regla de Simpson. El perfil es lineal o cuadrático a trozos. Con las mismas muestras se obtiene la pendiente por integración por partes. La pendiente se proyecta en los ejes de la carrocería. La proporción sobre las franjas de una meseta usa el recorte de polígonos de las demás marcas.

## Carga de las guaguas y movimiento de cabina

Las líneas 24, 26 y 35 usan el [reparto por rueda](../core/coach-contact.ts) en cada paso de tráfico. En llano, en reposo y sin torsión, cada apoyo recibe un cuarto del peso. Se estima la aceleración normal con la pendiente y el peralte. La transferencia longitudinal depende de la aceleración y de la altura del centro de gravedad dividida por la batalla. En el reparto lateral intervienen la aceleración de giro y la vía. La torsión modifica las dos diagonales en sentidos contrarios. Se acota en el primer apoyo que se descarga, manteniendo las sumas por eje y por lado. La altura del centro de gravedad de 1,18 m y la compresión estática de 10 cm son hipótesis de trabajo.

El integrador usa el último reparto conocido durante un paso. Cada huella delantera gira con su mangueta. La carga cambia la longitud muestreada sobre las bandas y el peso relativo con el que entra la adherencia en el [límite de frenada](../core/traffic-ride.ts). La componente normal de la gravedad se aplica una sola vez. La carga también interviene en la [estela de las ruedas](../apps/web/spray.ts).

Al dibujar se vuelven a muestrear las cotas en la posición actual. A 30 Hz y 9 m/s, usar el apoyo de la integración anterior desplazaría la consulta 30 cm. La [carcasa](../apps/web/tyre.ts) toma la tangente de su propio contacto. La textura rueda sobre la zona aplanada, la llanta gira rígida y la rodadura sigue usando el radio libre. El modelo tiene cuatro apoyos equivalentes. No calcula la presión interna, el deslizamiento individual de ruedas gemelas ni la elasticidad real de una guagua concreta.

El [avance del conductor](../core/head-motion.ts) sigue un muelle con amortiguación crítica. La entrada voluntaria es independiente del balanceo producido por la aceleración. El recorrido hacia delante se limita a 20 cm, con un tope de 23 cm desde la posición nominal al incluir el ajuste manual del asiento. El desplazamiento lateral máximo es de 6,5 cm y sigue el seno del ángulo de mirada. Se traslada el ojo en los ejes inclinados de la cabina y se compensa el mismo vector en el grupo interior. Los [retrovisores](../apps/web/view.ts) usan el ojo desplazado. El coche y su envolvente de colisión conservan la misma posición.

## Lluvia en las puertas

Las [ventanillas](../apps/web/door-glass.ts) siguen la inclinación del montante delantero y llegan hasta el pilar central. Los vértices para calidad baja y el ensayo de intersección del rayo en media y alta comparten dimensiones. La cámara puede girar y desplazarse. La prueba de profundidad descarta el salpicadero, la puerta y los montantes que quedan entre el ojo y la gota. En media y alta se desvía la lectura del color en pantalla según la orientación de la ventanilla. En baja se mezcla una capa transparente sin refracción.

El [cálculo de abrigo](../core/rainfall.ts) recorta tres tramos a lo largo del centro de cada cristal lateral y mide la unión de las sombras de lluvia de tableros y portales. La película se seca por separado a ambos lados. Las escobillas solo actúan en la luna delantera. El viento transversal modifica el aporte en cada puerta y la componente longitudinal del aire relativo inclina el deslizamiento de las gotas. Es una aproximación visual que reutiliza la estimación de aerosol de cada extremo del parabrisas.

## Agua en la huella y reflejo del asfalto

La [física](../core/vehicle.ts) usa el ángulo de cada rueda y la relación de su carga con la estática del mismo eje. La [longitud de contacto](../core/paint-area.ts) es el 70 % del ancho de banda por la raíz de la relación, con el multiplicador limitado de 0,7 a 1,3. [Cuatro puntos de Gauss](../core/water.ts) estiman la media de la depresión bajo el rectángulo orientado. Cada eje se evalúa en ambos signos de su semiextensión dividida por la raíz de tres. La cobertura de pintura, la rejilla y la mezcla de materiales ya están integradas en la consulta del suelo y se aplican una vez.

La [estela de agua](../apps/web/spray.ts) toma el espesor calculado para cada rueda del jugador. En las guaguas también se tienen en cuenta la carga y el giro de cada apoyo. En el tráfico sin reparto dinámico se utiliza la huella nominal orientada. El [sombreado](../apps/web/weather.ts) y la física usan la misma función de acumulación, retención por superficie y divisor `1 + 6 × pendiente`. El dibujo toma la pendiente de la normal de la malla y la física usa el plano del coche y el drenaje local. La imagen no permite leer el espesor exacto que soporta un neumático.

El reflejo plano a 416 × 234 o 768 × 432 conserva una pirámide de resoluciones. El muestreo combina el centro con dos lecturas laterales de pesos 0,4, 0,3 y 0,3. La huella proyectada de un píxel atenúa antes la rugosidad de frecuencia alta que la de frecuencia media. La ondulación avanza con el tiempo de imagen aunque se reutilice la vista reflejada. Los cambios de plano y distancia de visión invalidan la imagen anterior. Las carreteras que codifican la distancia al carril con un identificador superior a 19,5 vuelven a recibir el reflejo. La selección conserva la restricción de color del material de calzada.

## Enlaces de los pasillos de Donante

Los [ocho puntos del mapa](palmas.md#curvas-detrás-del-edificio-de-donante) definen dos polilíneas. La [malla](../apps/web/pilar.ts) corta los dos márgenes a inglete, cubre 72 cm del enlace genérico y comparte el perímetro con las filas de aparcamiento. La altura procede de la misma rejilla de elevación para ambos sentidos. Una interpolación de Hermite desplaza progresivamente el muestreo transversal alrededor de las cotas locales de planta de 76,5 y 87 m. El conductor puede separarse de la guía sin cambiar de superficie al cruzar el límite de una arista.

El [tráfico](../core/pilar-lanes.ts) enlaza los dos giros de cada pasillo por tangencia. La velocidad objetivo en curva corresponde a 1,40 m/s² de aceleración lateral en seco y 1,05 con lluvia. Al entrar o salir de las curvas se toma la distancia al tramo intermedio según el sentido de marcha. El límite sube gradualmente hasta 20 o 18 km/h al despejar el giro. Al incorporarse a Guillermo, la [decisión de frenar](../core/traffic.ts) reserva el espacio del morro respecto a la espera prevista a 2,68 m del final del primer arco, con 48 cm de tolerancia. Si llega un coche lejano desde la miniglorieta cuando ya se ha superado ese margen, el primero continúa la incorporación. Se conserva la detección de vehículos por delante.

## Muestreo del asfalto y del enlucido

En el vértice, [el material de calle](../apps/web/world.ts) resta un origen común de 45.800 m en X y 10.800 m en Z. La interpolación conserva mejor los milímetros y las derivadas entre píxeles en los barrios estudiados. El origen es independiente del sector y de la cámara. Las marcas, el mapa y el relieve mantienen sus coordenadas anteriores.

En el [árido del asfalto](../apps/web/aggregate.ts), las derivadas que eligen el nivel de textura se amplían un 35 % para la escala fina y un 17 % para la gruesa. En los lotes de arquitectura, las caras verticales usan la elevación y el eje horizontal más largo del paño. Dos campos de ruido interpolado, rotados entre sí y atenuados por la superficie que cubre un píxel, sustituyen a las celdas oblicuas de color constante. Se reduce también el contraste de detalle. La [medición en movimiento](pruebas.md#asfalto-fachadas-y-apoyo-de-las-ruedas) conserva la escena y separa el error de muestreo de la variación de luminosidad propia de la textura.

En las viviendas ordinarias, la clave de pintura identifica la casa. La de las ventanas se calcula con los extremos del paño, la fila y el vano. La malla detallada y el material de menor detalle vuelven a compartir esta segunda clave. El número de orden de la fachada se sigue usando para variar su decoración.

## Fachadas

En calidad media y alta, [house.ts](../apps/web/house.ts) reconstruye cada pared con huecos reales de 13 cm de fondo, alféizares, cajas de persiana, balcones de obra o de hierro, aparatos de aire acondicionado y bajantes. Una clave que sale de la posición de la casa elige su pintura entre 21 tonos y el resto de los rasgos, así que una casa no cambia entre visitas. El sombreador añade suciedad bajo los aleros y los alféizares, salpicaduras junto al suelo y el grano del revoco. Todo es una estimación: el mapa solo da la planta y la altura.

El mapa dibuja muchas manzanas de casas adosadas como un solo edificio. `frontages` reparte sus lados largos y bajos en casas de unos 9 m, cada una con su pintura, su puerta y sus rasgos. La casa de una esquina ocupa los dos lados. En la isla son 11.380 manzanas y unas 95.300 casas. Uno de cada cinco edificios de este tipo se deja entero. En los bloques altos se conserva la pintura y se pone un portal cada 21 m, en 4.828 edificios. Las casas pueden tener garaje donde la calle es casi llana, rejas en las ventanas de la planta baja y un pretil de altura propia. La zona medida de Siete Palmas no cambia.

Un edificio que salva más desnivel que tres cuartos de su altura se construye escalonado. `terraces`, en [skyline.ts](../apps/web/skyline.ts), corta la planta en franjas a lo largo de la pendiente y separa los brazos de las plantas en U. Afecta a 17.892 de los 194.379 edificios revisados. Antes, un bloque de cuatro plantas sobre el acantilado de Arguineguín formaba una pared de 99 m.

Los edificios lejanos comparten ese reparto, usan la misma pintura y reciben el mismo sol, cielo y suelo que los cercanos. Antes tenían una luz fija y otros colores.

![Casas adosadas, comercios y azoteas en la Avenida de Canarias de Vecindario](media/isla-casas.jpg)

En calidad baja las ventanas se pintan sobre la pared. Hasta la 0.4.1 bastaba con un túnel en el sector de 160 m para que ninguna pared de ese sector tuviera ventanas, como en Fernando Guanarteme. Ahora solo afecta a las paredes que tocan el túnel.

## Comercios, tejados y azoteas

[apps/web/town-front.ts](../apps/web/town-front.ts) viste los edificios fuera de la zona medida, en calidad media y alta. Las fachadas a menos de 11 m de una vía principal, o de 7,5 m de una calle, pueden tener locales con escaparate, toldo y rótulo. Los 16 rótulos son genéricos, como Panadería o Farmacia, sin marcas. De noche se encienden. Las casas bajas por encima de 260 m pueden llevar tejado a cuatro aguas, y las demás tienen azotea con casetón, depósito y antena. Dónde hay un comercio y cómo es cada cubierta son estimaciones fijas para cada edificio.

Donde la calle queda muy por debajo de la casa, las ventanas continúan hasta la planta de la calle. Las papeleras, los contenedores y las farolas que el mapa sitúa en la calzada o en una plaza de aparcamiento se apoyan en la acera más cercana.

## Muretes entre calzadas

Donde dos calzadas casi se tocan y van a distinta altura, [ledges.ts](../core/ledges.ts) coloca un murete de hormigón en el borde de la más alta. Se exige que sean casi paralelas, que la separación no pase de 1,4 m y que el desnivel supere 30 cm. No se coloca donde otra calle las cruza ni donde se unen. En toda la isla son 10,2 km en 827 tramos. El asfalto que rellena el hueco queda a la altura de la calzada baja, porque antes subía en cuña y tapaba su línea. El murete es una estimación: la ortofoto no enseña qué separa las calzadas.

![Murete entre las dos calzadas de la carretera general en Arguineguín](media/isla-murete.jpg)

## Terreno y vegetación

[geo/aerial.py](../geo/aerial.py) recorta la ortofoto PNOA en piezas de 2,56 km a 5 m por píxel, y el [terreno](../apps/web/ground-photo.ts) toma de ahí su color. El sombreador devuelve la calidez que pierde la foto de vuelo y sustituye por color de tierra las sombras de los barrancos, donde la foto es negra.

El mismo programa cuenta en cada cuadrado de 20 m la parte cubierta por árboles, césped y matorral. [core/plants.ts](../core/plants.ts) reparte con eso ocho tipos de planta según la altitud y la vertiente: pino, palmera, frondosa, cardón, tabaiba, retama, pitera y hierba seca. La cantidad viene de la foto. El sitio exacto, el tamaño y la especie de cada planta son estimados y siempre los mismos. Ninguna nace en una calzada, una acera ni una plaza de aparcamiento.

```sh
.venv/bin/python geo/aerial.py --fetch
```

La acera termina ahora en un talud de tierra de hasta 3 m que baja hasta el terreno, en lugar de quedar en el aire. Las laderas usan ruido en tres dimensiones para no estirarse en las pendientes, y las montañas lejanas tienen barrancos y estratos dibujados por el sombreador. No representan los de cada montaña. La inclinación que separa la roca de la hierba se obtiene desde la cámara: con las coordenadas del mapa, redondeadas a 4 mm, la ladera salía punteada.

## Señales y barreras de las carreteras

[geo/signs.py](../geo/signs.py) extrae de OpenStreetMap los destinos y números de las salidas, los puntos kilométricos y los radares. [core/roadside.ts](../core/roadside.ts) decide dónde va cada elemento y [apps/web/road-furniture.ts](../apps/web/road-furniture.ts) lo dibuja.

| Elemento | Cantidad | Procedencia |
|---|---:|---|
| Carteles de destino | 298, 76 en banderola | Texto del mapa, sitio estimado |
| Hitos kilométricos | 55 | Mapa |
| Radares fijos | 17 | Mapa |
| Quitamiedos | 588 km, 57 como muro de mampostería | Estimados donde el terreno cae junto a la calzada |
| Hitos de arista | 33.236 | Estimados cada 50 m en las vías principales |
| Paneles de curva | 6.972 | Estimados en giros de más de 46° en 24 m |
| Avisos de curva peligrosa | 2.170 | Estimados 75 m antes |
| Señales de velocidad | 309 | Límite del mapa, sitio estimado |

Las señales son retrorreflectantes con los faros encendidos. Se puede chocar con las barreras. Antes de colocar una se comprueba que no toque a un coche que circula por el centro de su carril, ni en esa calle ni en otra a la misma altura.

## Personas en las aceras

[core/strolls.ts](../core/strolls.ts) sigue la línea de la acera a 1,55 m del bordillo y obtiene un recorrido cerrado alrededor de la manzana o uno de ida y vuelta. La posición de cada persona depende solo del tiempo. En los pasos, [core/rest-walk.ts](../core/rest-walk.ts) da un paseo a quien espera entre dos cruces y lo trae de vuelta antes del siguiente.

Un número fijo decide ropa, complexión y ritmo. Hasta 14 personas a menos de 42 m usan el modelo detallado. Las demás se dibujan en una sola llamada con la misma ropa y el mismo paso.

## Rasantes, viaductos y túneles

El modelo del terreno no conoce las obras de una carretera. Una autopista que en la realidad va en trinchera o sobre un viaducto subía y bajaba con la ladera. [tools/grades.mjs](../tools/grades.mjs) mueve cada calle lo mínimo para que no supere la pendiente de su categoría, medida sobre 60 m a cada lado, y guarda los metros en [core/grades.json](../core/grades.json).

- **Viaductos.** Donde harían falta más de 4,5 m de relleno se supone que falta un puente en el mapa. Son 355 tramos y 10,7 km. Una carretera que ya pasa por debajo de un puente del mapa nunca se convierte en viaducto.
- **Cuestas de pueblo.** Una calle conserva su pendiente si toda la ladera es así. Caraballo sigue subiendo entre el 20 y el 27 %.
- **Túneles sin tierra encima.** 29 tramos marcados como túnel pasan a ser calle abierta, porque ni el terreno ni un edificio los cubren. Uno cruza bajo la GC-23 en Siete Palmas y se excava, aunque quede dentro del rectángulo medido.
- **Techo solo donde lo hay.** Los demás túneles se dibujan como una trinchera con muros hasta que el suelo cubre el techo. Bajan hasta un 7 % entre las bocas y, si aun así asoman, la rampa empieza antes de la boca. En Julio Luengo había 251 y 216 m al aire en los dos tubos y quedan 18 y 30 m.

- **Túneles que empiezan bajo otra vía.** El mapa pone la boca de dos túneles en el centro de la carretera de encima, en Camino Llanos de Parra y en un ramal de la Avenida Marítima. Su último tramo también se cubre.
- **GC-3 en Siete Palmas.** Una esquina del rectángulo medido nunca se midió y la autopista cruzaba allí un terraplén de 15 m. Ahora pasa en trinchera bajo sus dos puentes.

El [perfil de puentes y túneles](../core/profiles.ts) solo toma la cota del terreno en los extremos que lo tocan. Un cruce en mitad de un viaducto queda colgado entre ellos, y la calle que se le une sube hasta él. La boca de un túnel toma la cota de su propia rampa, aunque otra calle pase justo por encima.

| Longitud por encima de esa pendiente | Antes | Ahora |
|---|---:|---:|
| Autopista, 12 % | 4,53 % | 0,09 % |
| Autovía, 12 % | 3,21 % | 0,06 % |
| Primaria y secundaria, 20 % | 1,61 % | 0,02 % |

Un último paso alisa los baches que se notarían a la velocidad de cada vía. Limita la aceleración vertical a 2,2 m/s² en las vías principales y a 4,5 en las calles de barrio, con el menor movimiento posible. Lo que esto no resolvía lo corrige después [el cálculo conjunto de toda la red](#una-sola-superficie-para-toda-la-red).

El terreno se dibuja con una malla de 5 m y en las laderas asomaba a través del asfalto. [tools/bumps.mjs](../tools/bumps.mjs) recorre 3,7 millones de paneles de calzada y guarda en [core/bumps.json](../core/bumps.json) los 1.188 puntos donde hay que bajarlo. El mayor recorte es de 8,87 m, y en tres paneles no basta.

### Uniones con una calle mayor

Un ramal o una bocacalle comparte unos metros de asfalto con la vía a la que se une. Cada uno llevaba su propia rasante y en la unión quedaba un escalón. [tools/joints.mjs](../tools/joints.mjs) da a la calle menor la altura de la mayor mientras comparten calzada, limita después su pendiente y guarda el resultado en [core/joints.json](../core/joints.json). Cambia 14.795 tramos.

La misma herramienta rebaja el terreno que tapaba el tablero de los puentes. Mide los dos bordes y el centro cada 2 m y repite el cálculo cuatro veces, porque rebajar un puente mueve el terreno de su vecino. Ese rebaje solo fija hasta dónde puede llegar la tierra. Nunca mueve la calzada de otra calle, y el extremo del puente conserva la cota de la calle que llega.

### Una sola superficie para toda la red

Los pasos anteriores corrigen cada calle por separado, y entre una y otra seguían quedando escalones y baches. [tools/alignment.mjs](../tools/alignment.mjs) calcula ahora las 244.884 aristas a la vez con [geo/alignment.py](../geo/alignment.py) y guarda el resultado en public/roads/alignment.bin, 1,7 MB. [core/alignment.ts](../core/alignment.ts) lo lee durante la conducción.

- Cada calle es una cadena de curvas suaves de 12 m como máximo, con altura, pendiente y peralte en cada punto. Se apoya en el terreno como una regla flexible, más rígida cuanto mayor es la vía.
- En un cruce todos los brazos comparten un mismo plano. No puede haber escalón entre ellos.
- Los puentes y los túneles continúan la pendiente de la calle que llega.
- Donde un puente deja menos de 5 m, ceden las dos calles hasta que cabe un vehículo alto.
- Donde una curva vertical sigue siendo brusca para su categoría, el cálculo aumenta la rigidez y repite, catorce veces en total.

En algunos cañones la calle se separa varios metros del modelo de terreno, porque una celda de 5 m no distingue la plataforma de la carretera de la ladera. El talud o el muro se dibuja hasta la cota nueva.

[tools/roughness.mjs](../tools/roughness.mjs) recorre cada carril cada medio metro y compara la altura con el plano que mejor ajusta la calle a ambos lados. Los reductores de velocidad se dibujan aparte y no entran en la cuenta. Con `--check` falla si queda un escalón de más de 10 cm en un metro o un bache de más de 20 cm. Las [medidas](pruebas.md#firme-sin-escalones) están en las pruebas.

### Orden

Las herramientas se ejecutan en este orden, porque cada una parte de la anterior. Después hay que repetir [tools/loops.mjs](#circuitos-del-tráfico), que depende de los puentes añadidos, y geo/towns.py.

```sh
node --import tsx tools/grades.mjs
node --import tsx tools/levels.mjs
node --import tsx tools/joints.mjs
node --import tsx tools/alignment.mjs
node --import tsx tools/bumps.mjs
```

Con `--check` comparan el resultado con lo guardado sin escribir nada. Son estimaciones: no reproducen el proyecto de ninguna carretera.

### Seguir la calle a su altura

El juego busca qué calle hay bajo el coche. Antes elegía la más cercana en planta y penalizaba el paso de calle a túnel. Si otra vía cruzaba por encima, el coche subía a ella durante unos metros. Ocurría en 454 de 1.049 recorridos por puentes y túneles, con saltos de hasta 17,5 m.

Ahora [Network.nearest](../core/network.ts) compara la altura de cada candidata con la de la calle seguida y prefiere la continuación directa. Junto a las bocas se comprueba en cada paso de la física, no diez veces por segundo. Quedan 18 recorridos con más de 1 m de error. En los casos revisados, el mapa hace nacer un ramal dentro del propio carril, como en Julio Luengo.

Las ruedas que cruzan la boca antes que el centro del coche leían la altura de la ladera y el coche recibía durante unas décimas la pendiente máxima del modelo. La calle prolonga ahora la cota del puente o del túnel más allá de su extremo. La cámara exterior hace lo mismo al salir.

![Entrada a tres túneles en la versión anterior, arriba, y en esta, abajo](media/isla-tuneles.jpg)

## Cruces a distinto nivel

El modelo del terreno tiene la misma cota encima y debajo de casi todos los puentes. [tools/levels.mjs](../tools/levels.mjs) busca los cruces en planta entre tramos de distinto nivel y guarda en [core/clearances.json](../core/clearances.json) los metros que faltan para llegar a 5,6 m. Los de la zona medida de Siete Palmas no se tocan.

[core/levels.ts](../core/levels.ts) reparte la corrección en rampas por las calles conectadas. La pendiente añadida objetivo es del 5,5 % en autopistas y del 7 al 9 % en las demás. Si la vía de arriba es menor y la de abajo es una autopista, sube la de arriba. En los demás casos baja la inferior. Junto a otra calle o a las casas se dibuja un muro de hormigón con barandilla y en el campo, un talud. La boca de los túneles tiene un frente propio y, si el terraplén de un puente invadiría la calle de abajo, se cierra con un estribo.

Las calles que quedan fijas en un cruce también lo quedan para los cruces vecinos. Sin esa condición, León y Castillo bajaba 5,5 m con la Avenida Marítima. Dos ramales de superficie que pasan sobre una zanja se tratan como un puente corto. El [techo de los túneles excavados](../core/tunnel.ts) baja de 5 m hasta 3,6 m donde la calle de encima deja menos sitio, y la tierra que cerraría la boca no se dibuja.

Al terminar, la herramienta busca escalones en las calles próximas y prueba cada cruce en el sentido contrario. El [cálculo conjunto](#una-sola-superficie-para-toda-la-red) los elimina después.

Dos bocas contiguas, como las de Julio Luengo y su ramal, comparten un solo [frente de hormigón](../apps/web/embankments.ts).

| Altura libre estimada | Antes | Ahora |
|---|---:|---:|
| Menos de 1 m | 222 | 1 |
| De 1 a 3 m | 162 | 0 |
| De 3 a 4,5 m | 55 | 3 |
| 4,5 m o más | 136 | 573 |

El de menos de 1 m es entre dos vías de servicio, en 51625, 29622, donde haría falta una zanja de más de 8 m. Los otros tres dejan 4,0, 4,3 y 4,4 m. Fuera de esta cuenta hay 13 cruces entre pasillos de aparcamiento que el mapa marca a distinto nivel sin puente ni túnel. Se quedan a la misma altura.

Las cifras describen el modelo. No sirven como gálibo de las estructuras reales.

```sh
node --import tsx tools/levels.mjs --list
node --import tsx tools/levels.mjs --check
```

## Rotonda de Gregorio Toledo

El [perfil del anillo](../core/gregorio.ts) toma 96 azimuts en el MDT de 5 m. La altura procede del radio de 30,5 m y la pendiente transversal se estima entre 26 y 35 m. Las dos series se filtran circularmente y se interpolan con derivadas compartidas. En las dos calzadas de Archivero se prolonga la pendiente transversal del paseo al cruzar el paso superior. La [malla](../apps/web/gregorio.ts) usa una sola superficie con hueco central para evitar solapes al girar. Las aristas virtuales que unen las bocas quedan fuera del cálculo de bordillos.

La [pintura](../core/gregorio.ts) conserva las interrupciones del [vuelo reciente](palmas.md#rotonda-de-gregorio-toledo). El mapa, las mallas y el área de los cuatro apoyos parten de los mismos trazos. La altura visual de la pintura evita parpadeos y el espesor físico simulado alcanza 1 mm cuando se cubre toda la huella.

Las [25 trayectorias](../core/gregorio-lanes.ts) se parametrizan por distancia. Cada una recorre una secuencia válida de tramos del grafo y enlaza con el carril exterior. Dos primeras salidas muy próximas tienen una curva propia para evitar una vuelta de más. La cesión utiliza la distancia al punto de cruce con la línea de entrada. En Manzanilla los dos sentidos comparten el paso y su identificador local negativo. Se conserva el control de colisión ante el jugador incluso donde los dos recorridos guiados dejan margen para pasar en paralelo.

Para repetir los [ensayos de conducción y tráfico](pruebas.md#cinco-brazos-de-gregorio-toledo) con los datos preparados, ejecuta desde la raíz los siguientes comandos. El primero necesita los originales del IGN y el extracto de OSM en la caché.

```sh
.venv/bin/python geo/gregorio.py --check
node --import tsx --test tests/gregorio.test.ts
node --import tsx tools/gregorio-drive.mjs --full
node --import tsx tools/gregorio-flow.mjs --full
node --import tsx tools/gregorio-walk.mjs --full
```

Con Vite en el puerto 5173, usa `node tools/check-menu-map.mjs` y `node tools/park-front.mjs --saramago --jpeg diegoPilarGregorioPlan diegoPilarGregorioVista diegoPilarGregorioNorte`. Repite con `--low` y con `--night --rain`. Las salidas de las pruebas de navegador y escritorio aceptan `--gregorio-north` y `--gregorio-south`.

## Apoyos y esperas en Archivero

Al salir de la zona de influencia de la glorieta, el cambio al terreno sin filtrar descargaba una de las ruedas en la bajada. La [rasante de Archivero](../core/profesor-grade.ts) se calcula ahora sobre dos perfiles separados 21,42 m, con muestras cada 5 m, filtro binomial y tramos de Hermite. Entre las calzadas se interpola la altura. Los perfiles alcanzan los 210 m desde el paso de la glorieta de Albahaca. Entre los metros 183 y 207, pasados los pasos superiores, se vuelve gradualmente al relieve exterior. El peralte añadido de hasta el 2 % es una aproximación. La suspensión conserva sus parámetros.

La [pintura de los pasos](../core/archivero.ts) procede de los fragmentos iluminados de la ortofoto. Los neumáticos y el dibujo comparten el contorno de esas franjas. El tablero, los rebajes, el borde que alcanza el flanco del neumático y la suela del peatón se sitúan en el mismo sistema local. El sombreado del paseo calcula las juntas a partir de dos proyecciones independientes sobre el plano de la calle. El [extractor](../geo/archivero.py) ajusta orientación, separación y fase para cada vuelo.

En cada extremo, el [recorrido peatonal](../core/paired-crossing.ts) incluye dos cruces y el paseo intermedio. Los dos peatones pueden actuar de forma independiente. El peatón solicita el paso de su lado, comprueba los vehículos que se acercan y libera esa calzada al llegar al paseo. Vuelve a evaluar el tráfico al otro lado. El [cálculo del espacio libre](../core/archivero-queue.ts) proyecta la esquina trasera del vehículo de delante y tiene en cuenta la longitud del que llega. Con varios enlaces cortos seguidos, medir solo la distancia al siguiente nodo dejaba parte de la guagua sobre las franjas.

La [línea 35](../core/transit.ts) acepta una petición de parada si todavía hay recorrido para frenar antes de la pintura. Conserva la decisión hasta que se despeja el paso aunque cambie la adherencia. Si la petición llega tarde, el peatón espera a que pase la guagua. El desplazamiento hasta el ceda permite que la parte trasera deje libre el cruce.

Hay 181 m de calzada entre los pasos de la subida. La [anticipación de tráfico](../core/traffic.ts) conserva la cola en el paso de abajo si el cruce siguiente queda fuera de los 72 m de previsión. En la entrada de la glorieta, la 35 compara la distancia a la línea con la distancia de frenado a la velocidad actual. Se toma la menor deceleración entre la disponible en las ruedas y 4,75 m/s². Si ya no es posible parar en la línea, un vehículo que acaba de entrar en la zona de previsión al otro lado de la glorieta no impone una parada instantánea. El barrido de la carrocería contra obstáculos cercanos sigue activo.

## Salida de una guagua junto a una bicicleta

Las guaguas incluyen las bicicletas activas del mismo nivel de circulación al comprobar su trayectoria. Se amplía la anchura del ciclista en 43 cm por lado para detectar el conflicto. Al salir de una parada con maniobra de reincorporación se comprueba también si una bicicleta que se acerca en el mismo sentido va a alcanzar la zona trasera en 2,6 s. Mientras el ciclista sigue junto a las puertas, la guagua espera. Los [ensayos de las paradas 704 y 736](pruebas.md#dos-paradas-en-siete-palmas) utilizan aproximaciones guiadas para aislar estos encuentros. Las distancias y tiempos son parámetros de simulación.

## Rasante y tráfico en la glorieta de Albahaca

La [rasante](../core/profesor-grade.ts) parte de 72 muestras del modelo del terreno de 5 m sobre una circunferencia de 19,5 m de radio. El muestreo interior limita la influencia del talud oriental. Una curva cúbica periódica cierra la vuelta. Las aproximaciones de Archivero y Albahaca se enlazan mediante curvas de Hermite. Para la curva de Albahaca se filtran también las alturas a lo largo de la calzada. La caída radial del 1,1 % es una hipótesis del simulador.

En el [tablero](../apps/web/profesor.ts) la isleta es un hueco. Los mismos contornos definen el límite de la calzada, los bordillos y el apoyo en los rebajes. La altura estimada pasa de 148 a 19 mm en el centro de los dos rebajes. Se mantiene la respuesta de las ruedas sobre la pintura mojada con una altura física máxima de 1 mm. La separación de 16 mm que usa el dibujo evita el parpadeo de la pintura sobre el asfalto.

Los [nueve recorridos](../core/profesor-lanes.ts) unen tres entradas y tres salidas, incluidos los retornos. En Albahaca y Profesor Reina el nodo común del grafo se desdobla en dos tangentes para el tráfico. La IA sigue el carril exterior y calcula el punto de detención sobre la curva ya suavizada. Las guaguas de la [línea 35](../core/transit.ts) anticipan los dos giros junto a Albahaca para dejar espacio al voladizo. La reserva de paso sigue el ángulo hasta la incorporación física. El conductor que ya circula por el anillo puede avanzar cuando la guagua espera detrás del ceda. Falta modelar decisiones de cambio de carril y contrastar el radio de giro y la espera con observaciones reales.

## Gotas hasta el borde superior del parabrisas

El cristal frontal seguía un plano vertical a 92 cm del ojo de referencia y terminaba por debajo del techo en la imagen. La [superficie nueva](../apps/web/door-glass.ts) es un trapecio que sigue la inclinación y el estrechamiento de los montantes. El marco de las ventanillas conserva sus coordenadas. El talón y la punta de cada escobilla se miden en metros sobre la superficie inclinada, con el origen en su eje. La [prueba geométrica](../tests/windscreen.test.ts) proyecta 450 rayos desde los dos asientos delanteros y comprueba los cuatro extremos del caucho en 121 posiciones.

En [Alta y Media](../apps/web/weather.ts) se intersecta el rayo del ojo con el cristal antes de desviar la muestra del entorno. En Baja se dibuja la malla con la misma función de gotas y sin muestreo refractado de la escena. El contraste con la profundidad reserva espacio para las piezas del guarnecido que se solapan con el plano del cristal. En Baja sólo se desplaza la profundidad proyectada, manteniendo las coordenadas de las gotas y de las escobillas.

Cada impacto tiene posición, radio y duración independientes. Las gotas pequeñas se adhieren al vidrio. En las grandes el borde superior se estira y el agua que baja forma un hilo sinuoso. La luz se concentra en el borde inferior. Tras el paso de la goma vuelven primero las gotas finas, luego las más grandes y por último los regueros. Es una aproximación visual que comparte el abrigo bajo puentes, el viento y el tiempo del motor. No resuelve el caudal de cada gota ni su fusión con gotas vecinas.

Con el servidor de desarrollo en el puerto 5173, ejecutar `node tools/windscreen.mjs` en otra terminal. El [ensayo](../tools/windscreen.mjs) compara la misma escena con y sin película en Hoya sin retirar la lluvia exterior. Guarda los fotogramas en `.cache/parabrisas` antes y durante el barrido. Comprueba diez franjas del cristal, el techo, el retrovisor interior, el salpicadero, la zona barrida y la superior que queda fuera del arco. Los [resultados y capturas](pruebas.md#lluvia-desde-el-asiento-del-conductor) muestran la diferencia en píxeles.

## Cubierta parcial del parabrisas

El [cálculo de lluvia](../core/rainfall.ts) proyecta cada tablero siguiendo la velocidad de caída y el viento. Recorta los intervalos cubiertos sobre una línea horizontal de 1,65 m en el parabrisas y une los solapamientos. En los huecos integra la exposición de la boca del túnel en tres puntos por intervalo. Esto permite simular la junta entre dos losas, una entrada oblicua o una cubierta que termina a mitad de la luna.

Los [limpiaparabrisas](../core/wipers.ts) mantienen la película de lluvia y el tiempo de abrigo por separado en tres franjas de 55 cm. Se interpola en coordenadas del cristal antes de aplicar el barrido de ambas escobillas. Los dos modos de [dibujo de las gotas](../apps/web/weather.ts) comparten estos datos. La inclinación vertical de cada parabrisas y los aleros que carecen de geometría en el mapa siguen pendientes.

## Rasante de Profesor Reina y agua por rueda

El extremo sur aprovecha los últimos 17 m de 25530 y continúa por 25531, 25532 y 25533. La guía y la calzada se enlazan con 25534 manteniendo la tangente en los empalmes. Se conserva la pendiente longitudinal del modelo de terreno suavizado y se atenúa el efecto transversal de la ladera. La línea donde se detiene el vehículo se referencia al nodo de la red. La boca del rebaje, las marcas y el recorrido a pie se referencian al paso medido. Mezclar ambos orígenes altera los márgenes de frenado hasta 84 cm.

La [malla del talud](../apps/web/reina-bank.ts) sigue la misma diagonal que los triángulos del terreno de 5 m. Cada celda usa su posición como semilla. Los bordes de las piedras se apoyan de forma independiente y las matas se inclinan y ramifican a partir de una raíz. La calidad baja conserva una parte de esas posiciones. Para la revisión gráfica en ventanas de 3 × 3 sectores, las comprobaciones del norte y del talud se solapan entre las coordenadas locales 10374 y 10378. Algunos tramos que atraviesan el límite 10400 pertenecen al sector donde está el centro del tramo.

El [índice de bocas](../core/shelter.ts) es común al viento y la lluvia y está disponible también sin la capa urbana. Se recorre la red conectada a cada boca hasta 24 m. La proyección longitudinal sobre la normal de entrada se evalúa en cada apoyo y a 70 cm por delante del coche para el cristal. La interpolación cúbica recorre los siguientes intervalos desde el exterior hasta el interior.

| Magnitud | Exposición completa | Fin de la transición |
| --- | ---: | ---: |
| Viento | −12 m | +8 m |
| Lluvia directa en el cristal | −0,80 m | +1,30 m |
| Agua en el pavimento general | −1,50 m | +10 m |

Las funciones específicas de la GC-23 y del ramal tienen precedencia en el pavimento. Las transiciones son hipótesis de simulación. El material y la posición de cada rueda determinan el agua disponible para la física y para las salpicaduras. Se conserva la separación entre la vía cubierta y las calzadas superiores que comparten posición en planta.

En la [estela de las guaguas](../apps/web/spray.ts) cada emisión conserva su velocidad horizontal. Para una racha constante durante un fotograma se integra la diferencia respecto al viento con una tasa de 2,35 s⁻¹, también durante la fracción del fotograma en que nace la gota. Las gotas grandes siguen además una parábola vertical. La niebla fina se emite a 40 Hz desde los dos neumáticos traseros, dura hasta 2,4 s y usa una reserva circular de 768 muestras. La superposición de densidades se convierte en exposición mediante `1 − exp(−suma)`.

Para las salpicaduras, el centro del parabrisas y dos puntos a 62 cm de él conservan depósitos independientes. La interpolación se hace sobre el cristal, de modo que mirar a un lado no cambia de lugar la estela. El barrido y la refracción se aplican después. Esta intensidad visual carece de unidades y no se utiliza para evaluar la conducción.

## Giros de Reina Mercedes y pasos de Felo

Los puntos de [Reina Mercedes](../core/mercedes.ts) se expresan en la ventana de Profesor Reina y se trasladan al marco de Virgen del Pilar. En el enlace entre cada STOP y su paso se comparte la tangente entre segmentos cortos. Las [seis trayectorias](../core/mercedes-lanes.ts) enlazan dos rectas mediante una cúbica, tabulan la longitud de arco y conservan la secuencia de vías. En dos giros se reserva espacio para el voladizo junto a un estacionado. El coche se desplaza 28 u 86 cm hacia el interior del carril y recupera gradualmente la alineación durante 12 m. El tráfico regula la velocidad antes de la curva y mantiene el intermitente al cruzar el nodo. En [el ensayo físico](../tools/pilar-drive.mjs) cada vehículo conserva su transmisión y su dirección. La curva sirve de referencia para mirar hacia delante.

Para comprobar si el giro queda libre se proyectan los coches sobre el tramo 25534. Los puntos en los que se cruzan las carrocerías están desplazados respecto a los nodos compartidos. El giro a la izquierda desde Profesor Reina espera antes de abandonar su carril. El tráfico de la urbanización comprueba el hueco desde el STOP, antes de invadir el paso. La estimación incluye la velocidad de aproximación y 6 m adicionales para una guagua. Si alguien ya ha entrado, el tráfico que llega después le permite terminar. Los umbrales regulan los agentes virtuales y deben contrastarse sobre el terreno.

Para reproducir el [bloque de la urbanización](palmas.md#urbanización-residencial-reina-mercedes), la extracción comprueba la huella de la tesela 45_10, la unión de las quince partes y los solapes. La geometría cercana, la lejana y el cálculo de luz comparten la misma lista de cubiertas. Al modificar la lista hay que regenerar el atlas con `node --import tsx tools/skylight.mjs` y comprobar el binario. El mapa insular sigue en map-261220.

En [Felo Monzón](../core/avenue-crossings.ts), el tráfico alto asigna dos trayectorias a cada pareja de pasos. Los extremos se desplazan 53 cm a cada lado a lo largo de los bordillos. La segunda persona empieza 0,18 s después. Cada una comprueba si puede pasar, orienta la mirada y frena con sus propios apoyos. La reserva de la calzada permanece activa mientras alguien la solicite. En la mediana, los perfiles de las dos aceras definen la línea que une las franjas de pavimento. El [control de apoyos](../tools/check-refuge.mjs) comprueba el eje y las dos trayectorias laterales de ida y vuelta sobre los triángulos de la escena.

### Estela en el parabrisas

El [agua en suspensión](../apps/web/spray.ts) se emite desde las ruedas traseras de las guaguas con lluvia, calidad media o alta, agua en la calzada y velocidad de rodadura superior a 4 m/s. La emisión se reparte en intervalos de 25 ms. Se conservan hasta 768 muestras de 2,4 s, con arrastre, viento y dispersión lateral. La cabina consulta la nube justo delante del conductor y descarta las muestras con más de 2 m de diferencia vertical. La velocidad propia también afecta a la acumulación en el [cristal](../core/wipers.ts). Las gotas se retiran en la zona que acaba de barrer cada escobilla. La intensidad es un parámetro visual entre cero y uno. No se usa para inferir distancias de visibilidad ni para calificar la conducción.

### Segunda parada en Doctor Julio Barry

La guagua de [este ensayo](../tools/barry-convoy.mjs) utiliza el modelo de circulación del simulador sobre un recorrido específico. Se vuelve a calcular la longitud de cada tramo tras ajustar la posición transversal en curva. La orientación sigue la cuerda entre ejes. Los controles se vuelven a situar en las nuevas distancias acumuladas. El [barrido geométrico](../tools/check-barry.mjs) compara la envolvente de la guagua cada 10 cm con los bordillos altos y un turismo de 5,10 × 2,06 m cada 8 cm en la ruta contraria. La prueba dinámica añade la espera, la aceleración y una segunda frenada del jugador tras avanzar 3,75 m. Esta ruta no se añade a la oferta de transporte.

## Guaguas en cola y visibilidad en los pasos

El [conductor de la guagua](../core/transit.ts) comprueba la carrocería sobre la trayectoria futura cada 70 cm. Si detecta solape, divide nueve veces el intervalo entre la última muestra libre y la ocupada. El intervalo final mide como máximo 1,37 mm a lo largo de la guía. Esto reduce los saltos de la distancia de frenado. La búsqueda discreta aún puede omitir un roce breve entre dos muestras.

Se planifica una separación de 2,10 m con la cola. Si hace falta terminar la frenada dentro de ese margen, quedan 70 cm de recorrido hasta el contacto previsto. Se mantienen los límites más restrictivos de líneas de detención, andenes y fin de recorrido. La [reserva del giro en Barry](../core/barry-lanes.ts) incluye la aproximación por −228915, −228914 y −228913 cuando la guagua avanza hacia la curva o espera detrás de otro vehículo. Una guagua detenida sola fuera de la curva puede dejar libre la salida.

La [comprobación peatonal](../core/walk-motion.ts) invierte el sentido de la visual al pasar por detrás de la guagua. Cada obstáculo puede provocar una pausa distinta. Al girar un vehículo se comprueba también el barrido de la carrocería durante un máximo de 1,65 s. Se utiliza la velocidad de guiñada o una estimación a partir de dirección, batalla y velocidad, limitada a 1,1 rad/s. Se muestrea el arco cada 80 ms como máximo y se amplía la envolvente para cubrir el desplazamiento del peatón y de las esquinas en medio intervalo. Es una extrapolación local con velocidad y giro constantes.

### Agua en las ruedas

El [modelo de agua](../core/water.ts) calcula la lámina de cada rueda según el material, la pendiente, el peralte, el drenaje y la exposición a la lluvia. El [efecto visual](../apps/web/spray.ts) usa la lámina del neumático del jugador o muestrea el firme en los cuatro apoyos de cada vehículo próximo. La posición del tráfico es el centro entre ejes. Se corrige el desplazamiento respecto al centro de masas usado por el cálculo del coche.

La orientación de la rueda y su radio de giro determinan el punto de salida y la velocidad de las gotas. Después se integra el arrastre horizontal hacia la velocidad del viento y la caída vertical bajo gravedad. No se emiten gotas en túneles, sin lámina o por debajo de 2,6 m/s. La [rueda de la guagua](../apps/web/coach-wheel.ts) incluye flanco curvo, cuatro canales, llanta perforada y tuercas. La forma y densidad de la nube son una elección visual.

![Vista del ensayo de salpicaduras a la altura de la rueda trasera](media/felo-rueda.jpg)

### Mediciones del menú y de WebGL

Al presentar toda la isla, [el mapa](../apps/web/map.ts) resuelve el centro en pantalla una vez por dibujo. Antes consultaba las dimensiones del lienzo para cada coordenada proyectada de los 240.946 segmentos. Al ampliar Hoya se reutilizan el contorno del firme y los 1.058 trazos de [Virgen del Pilar y su entorno](../core/pilar.ts), agrupados por anchura. Se reservan los ocho pasos y las líneas de detención para evitar que los nombres de las salidas los tapen.

La opción `--trace-menu` del [ensayo de escritorio](../tools/benchmark-desktop.mjs) añade marcas de tiempo a una [compilación temporal](../tools/scene-study.mjs). Esta opción requiere `--trace-startup`. La espera hasta que se habilita el botón se mide en el proceso de prueba y las fases del mapa en el navegador. Sus relojes tienen orígenes diferentes. Para medir el uso efectivo de los programas se observan `linkProgram` y la primera llamada a `useProgram`. El observador de arranque se desmonta antes de conducir y el ensayo comprueba que sigue activo el registro de la marcha.

## Preparación de materiales de la cabina y del firme

La tarjeta gráfica tiene que traducir cada material antes de dibujarlo por primera vez, y Three.js espera a cada uno por turno. Con la isla completa eran unos noventa. Al arrancar se [piden todos a la vez](../apps/web/programs.ts), se espera sin bloquear el navegador y después se preparan las cámaras. Se restaura el destino anterior, incluida la cara y el nivel de mipmap, incluso si falla la compilación. Un material que no responda en unos tres minutos se deja para el primer dibujo.

Sin iluminación HDR, los retrovisores y la cámara de marcha atrás usaban luz lineal y la pantalla usaba sus propios colores, así que casi todos los materiales se traducían dos veces. Ahora esas [vistas guardan los colores de la pantalla](../apps/web/mirror.ts) y el cristal deshace la conversión antes de aplicar su tinte. Con iluminación HDR no hacía falta, porque los espejos y la imagen ya compartían la luz lineal.

El [cielo](../apps/web/sky.ts) se dibuja el último de los objetos opacos, al fondo del rango de profundidad. Sus nubes son lo más caro de la escena y así solo se calculan donde no las tapan la calle, el coche o la cabina. Por debajo del horizonte no se calculan.

La [prueba de preparación](../tests/programs.test.ts) utiliza un renderizador de prueba. Los tiempos con una tarjeta gráfica real están en [pruebas](pruebas.md#primer-arranque).

## Segunda llegada al paso y vehículos largos

La [marcha](../core/walk-motion.ts) conserva la distancia recorrida cuando llega otro vehículo durante el arranque. Un segundo frenado a velocidad muy baja podía prolongar la marcha más de veinte segundos en una sola zancada. Ahora se calcula la velocidad máxima que deja espacio para frenar dentro del paso. El perfil integra la aceleración, el tramo a velocidad constante y la deceleración dentro de cada intervalo. Si no cabe el paso, el [pie en vuelo](../apps/web/street-gait.ts) aterriza antes y parte de ese apoyo al reanudar. Tras 0,66 s detenido puede recogerse el pie atrasado durante 0,43 s. Los tiempos se han elegido para la animación.

En Siete Palmas el mismo cálculo se aplica a la conexión por la mediana. Solo se pide paso en las calzadas. Junto a una guagua que cede el paso, se proyecta una visual hacia un punto del carril contiguo situado 18 m aguas arriba. El modelo calcula dónde se despeja la esquina delantera o trasera de la guagua y busca un apoyo próximo desde el que mirar. La predicción de conflictos sigue recibiendo los vehículos del entorno, incluidos los que todavía no se ven. El cálculo de visibilidad se limita al plano horizontal y a guaguas casi paradas.

El [parabrisas de la guagua](../apps/web/coach-glass.ts) tiene dos escobillas verticales. Cada una se mueve con dos brazos de igual longitud. La película de agua calcula el tiempo desde el último barrido a partir del ángulo y del sentido de giro de la escobilla. Los focos nocturnos no activan por sí solos el movimiento. La frecuencia y la densidad de gotas son aproximaciones visuales.

En [Doctor Julio Barry](../core/barry-lanes.ts), una guagua de 10,4 m que llega desde la plaza invade parte del carril opuesto en la curva del modelo. El coche que espera ante el STOP mantiene la espera también para girar a la derecha. Se comprueban el tramo, la dirección y la posición. Se incluye el posible arranque de una guagua detenida en ese tramo. Falta distinguir una inmovilización prolongada de una detención breve dentro del carril.

El [ensayo de frenada](../tools/barry-brake.mjs) usa el mismo [control de dirección y pedales](../tools/pilar-path.mjs) que los recorridos sin tráfico. El coche del jugador avanza con el contacto de las cuatro ruedas, el cambio asistido y los frenos a 120 Hz. El controlador y las decisiones de los demás actores se actualizan a 30 Hz. Las distancias entre actores se comparan a esa segunda frecuencia con el centro de la carrocería corregido por la posición del centro de masa. La guagua de ensayo utiliza una trayectoria prescrita y se estudia en una serie independiente.

## Interrupción de un cruce y contacto en los rebajes

[El peatón](../core/walk-motion.ts) acumula distancia y velocidad durante cada tramo. Para estimar una invasión se proyectan los movimientos relativos sobre los dos ejes de cada vehículo. Se intersectan los intervalos de ocupación hasta 2,35 s o hasta el final de la cebra. Se emplean las dimensiones del modelo del jugador y su centro entre ejes, las de cada turismo y las de la [guagua](../core/bus-body.ts). Se añaden 84 cm por lado para hombros, adelanto del pie y holgura. Si el coche ya está cediendo se comprueba si aún puede detenerse con una desaceleración de 2,5 m/s². Son parámetros de simulación. El predictor extrapola el rumbo actual y puede fallar ante una maniobra tardía o un cambio brusco de dirección.

La detención busca el siguiente intervalo de doble apoyo. Si ambos pies siguen apoyados y otra zancada invadiría la trayectoria, la persona puede quedarse donde está. [La marcha](../apps/web/street-gait.ts) mantiene las dos suelas en sus estaciones y reduce el balanceo de los brazos. El torso acompaña el giro de la cabeza. Hay 0,36 s de espera desde la última previsión de conflicto y la velocidad se recupera a 1,85 m/s². La reserva de la calzada termina al alcanzar la acera. Un cambio de luz puede retrasar la entrada en la calzada siguiente.

En la curva entre el aparcamiento y el paso del jardín, [el tráfico](../core/traffic.ts) anticipa la frenada desde la cadena de tramos sin bifurcación que empieza en 228913. Los dos últimos suman solo 11,22 m. Para [salir del STOP hacia los portales](../core/barry-lanes.ts), se conserva durante 0,75 s la vigilancia de la fila detenida ante el paso. Así se cubre el arranque desde velocidad nula.

[El contacto de cada rueda](../core/pilar.ts) interpola el borde por separado a ambos lados de los siete pasos. La fracción de goma sobre baldosa usa la anchura, la dirección y la longitud de la huella bajo carga. Se suaviza la entrada al desnivel en los 18,5 cm a cada lado del labio y se calculan las pendientes en los ejes del coche. Los tramos de bordillo de al menos 72 mm siguen actuando como obstáculos rígidos. En el aparcamiento se recorta el apoyo al encontrar el contorno opuesto de la isla. El perfil enlaza con la plataforma a 129 mm y con la acera del buzón a 132 mm.

Para reproducir los [ensayos](pruebas.md#espera-peatonal-en-hoya-y-siete-palmas) con las capas preparadas, ejecuta en la raíz del proyecto los comandos siguientes. Las dos últimas órdenes necesitan el servidor local del puerto 5173 y Chrome.

```sh
node --import tsx --test tests/crossing-motion.test.ts tests/street-gait.test.ts tests/reina.test.ts tests/pilar-ramps.test.ts tests/barry.test.ts
node --import tsx tools/pilar-ramps.mjs
node --import tsx tools/barry-flow.mjs --shared --full
node --import tsx tools/plaza-flow.mjs --full
node --import tsx tools/plaza-flow.mjs --queue --full
node tools/park-front.mjs --saramago diegoPilarBarryPlan diegoPilarBarryWait diegoPilarBarryWatch diegoPilarBarryClear
node tools/park-front.mjs --mall pause pauseWalk pauseClear zebra0 zebra1 zebra4 zebra5
```

## De la cuesta de Doctor Julio Barry a los refugios de Siete Palmas

[Barry](../geo/barry.py) reutiliza los tres recortes de la plaza y el PBF de Canarias. Comprueba el orden de los nodos, la dirección del STOP y los atributos de los pasos. Busca el ángulo de repetición de las franjas y guarda en [barry.json](../core/barry.json) la posición transversal, la anchura y el intervalo de cada trazo legible. Si falta un intervalo, [el modelo](../core/barry.ts) consulta la franja homóloga de 2021. El control de prioridad y la huella de cada neumático usan el mismo borde de la línea.

El [evaluador de STOP](../core/marked-stop.ts) comprueba a 10 Hz la esquina delantera más próxima a la línea. En la bajada solo se arma sobre −57014 y −57013. Para dar por hecha la parada exige menos de 0,5 km/h en los 1,66 m previos al borde. Al atravesarlo por encima de 3 km/h sin detenerse registra un aviso. Son umbrales de práctica. Las [seis curvas del tráfico](../core/barry-lanes.ts) enlazan las tangentes de entrada y salida. El coche que baja espera al menos 1,5 s ante el STOP y comprueba el tráfico. El giro a la izquierda desde la plaza espera a que pase la parte trasera del vehículo que sale hacia la cuesta.

Para salir a la izquierda hacia los portales, el tráfico calcula hasta dónde podría llegar en seis segundos un vehículo que ya ha empezado a moverse. Se supone una aceleración de 1,6 m/s² hasta 6 m/s. Si ya supera esa velocidad se conserva la actual. Se reserva espacio para que la parte trasera del vehículo salga del carril que atraviesa. El acceso desde el sur tiene en cuenta la curva junto a la pista porque su tangente inicial pasa lejos del centro del cruce. Las constantes proceden del ensayo local y siguen pendientes de validación con tráfico real.

La [corrección de altura](../core/barranco.ts) acerca el punto de consulta del MDT al eje de cada acceso hasta un 78 % de la distancia transversal. La mezcla se desvanece en los extremos y al alejarse del eje. Conserva la rasante longitudinal como referencia. Las [marcas de la pista](../apps/web/barry.ts) se proyectan sobre su propia losa. Para el solar y la franja del bloque, el extractor selecciona celdas de 1 m con al menos un 24 % de muestras de brillo inferior a 90 sobre 255. Las piedras y matas se apoyan en el triángulo correspondiente de la malla de terreno de 5 m, según su diagonal. La calidad baja dibuja una celda de cada cuatro.

El [modelo de marcha](../apps/web/street-gait.ts) reparte el resto del paso entre las zancadas de cada tramo. En los últimos 1,28 m de un tramo con giro, la pelvis empieza a orientarse hacia el siguiente. Cada pie conserva el punto de apoyo en la calle hasta que se levanta. Los dos llegan juntos al final antes de reanudar la marcha. El [recorrido comercial](../core/mall.ts) proporciona la altura de cada calzada y del refugio. El giro visual conserva el instante de solicitud del segundo cruce.

Con la caché geográfica preparada y el servidor de desarrollo abierto en el puerto 5173, reproduce los [ensayos](pruebas.md#cruce-de-doctor-julio-barry-y-refugios-de-siete-palmas) con los siguientes comandos.

```sh
.venv/bin/python geo/barry.py --check
node --import tsx --test tests/barry.test.ts tests/street-gait.test.ts
node --import tsx tools/pilar-drive.mjs --barry
node --import tsx tools/barry-flow.mjs --full
node --import tsx tools/barry-flow.mjs --full --queue
node --import tsx tools/barry-flow.mjs --full --moving
node tools/park-front.mjs --saramago diegoPilarBarryPlan diegoPilarBarryHill diegoPilarBarryStop diegoPilarBarryWest diegoPilarBarryEast diegoPilarBarryCourt diegoPilarBarrySolar diegoPilarBarryPlaza diegoPilarPlazaPlan
node tools/park-front.mjs --mall zebra0 zebra1 zebra4 zebra5
node tools/browsers.mjs http://127.0.0.1:5173/ --barry-stop --night --water
node tools/browsers.mjs http://127.0.0.1:5173/ --barry-east --night --water
```

Repite las dos órdenes de captura con `--rain`, `--night --rain` y `--night --low`. Si Playwright se instaló en la caché local del proyecto, usa `export PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/pw"` antes de las pruebas multinavegador.

## Pasos y giro de la plaza Barranco La Ballena

El [extractor](../geo/reina_oeste.py) lee la copia local de Canarias en `.cache/canarias.pbf` y los tres recortes `reina-oeste*.jpg` de [north.json](../geo/north.json). Compara las etiquetas del aparcamiento, sentido, niveles y equipamiento. Mide los extremos de cada franja mediante cortes longitudinales. Los huecos en los [perfiles de las curvas](../core/reina-oeste.json) indican muestras sin contraste suficiente.

La [geometría física](../core/barranco.ts) prolonga el perímetro de Virgen del Pilar e incluye el hueco de la isleta. El mismo conjunto de marcas alimenta el dibujo y los contactos de los neumáticos. Se suaviza la elevación transversal cerca del eje de Profesor Reina. Se conserva la pendiente longitudinal del modelo digital. Las rampas ajustan la altura de la plataforma, con el pavimento de advertencia apoyado en la misma superficie.

El [recorrido](../core/barranco-lanes.ts) usa cúbicas parametrizadas por distancia. En la curva del extremo sur el centro de la trayectoria transitable se separa más de ocho metros del eje cartográfico. La búsqueda de calle proyecta el coche sobre los ocho tramos del pasillo al conducir. Las consultas de inicio de sesión siguen usando las coordenadas del grafo. Las [pruebas](../tests/barranco.test.ts) recorren el pasillo a intervalos de 20 cm con radio de búsqueda de ocho metros y comprueban los empalmes en ambos sentidos.

La entrada se separa del carril antes del nodo de giro. El vehículo de tráfico simulado frena ante el primer paso si su distancia de parada lo permite. Si ya está comprometido, el peatón espera a que el vehículo pase. La barra de salida se localiza por bisección sobre la trayectoria curva. El tráfico espera al menos 1,5 s y mantiene la espera si hay un peatón, una cola en la salida o una aproximación desde la izquierda. Los dos identificadores negativos son internos de la simulación peatonal. No se crean controles en el mapa ni se califican faltas por esa barra.

El [ciclo de marcha en calle](../apps/web/street-gait.ts) depende de la distancia acumulada. Cada paso avanza 64 cm y durante 6,4 cm de avance hay apoyo doble. Son parámetros de animación. El pie en contacto conserva una estación fija en la trayectoria recta. La fase de vuelo interpola entre los dos apoyos con velocidad nula en los extremos y gira el zapato alrededor del tobillo. La altura de la pelvis se limita según el alcance de las dos piernas. Las escaleras conservan sus propios apoyos. A menos de 26 m, una [malla de ropa](../apps/web/trousers.ts) enlaza los dos lados de cada rodilla y sustituye los volúmenes separados de las piernas.

En los dos pasos del aparcamiento y los dos de Profesor Reina y Virgen del Pilar se consulta la altura bajo cada pie, incluido el desnivel del rebaje. La elevación de 16 mm de la pintura es una separación de dibujo entre superficies. El contacto de los neumáticos mantiene el espesor de simulación de 1 mm con cobertura total. El [control de geometría](../tools/check-pilar.mjs) compara el perfil usado por los peatones con los triángulos del suelo en tres líneas por paso. También recorre dos trayectos desde los rebajes hacia el buzón y el parque. Las dos ampliaciones del pavimento son aproximaciones visuales.

Con el mapa preparado, ejecuta desde la raíz las comprobaciones siguientes. Las de navegador necesitan el servidor de desarrollo en 127.0.0.1 y los motores de Playwright de la máquina de prueba.

```sh
.venv/bin/python geo/reina_oeste.py --check
node --import tsx --test tests/barranco.test.ts tests/reina.test.ts tests/street-gait.test.ts
node --import tsx tools/skylight.mjs --check
node --import tsx tools/pilar-drive.mjs --plaza
node --import tsx tools/plaza-flow.mjs --full
node --import tsx tools/plaza-flow.mjs --full --queue
node tools/park-front.mjs --saramago diegoPilarPlazaPlan diegoPilarPlazaRoof diegoPilarPlazaFirst diegoPilarPlazaLast diegoPilarPlazaSign
node tools/park-front.mjs --saramago --night --rain diegoPilarPlazaAisle diegoPilarPlazaSouth
node tools/park-front.mjs --saramago --night --low diegoPilarPlazaPlan diegoPilarRadaPlan diegoPilarPlan
node tools/streaming.mjs http://127.0.0.1:5173/ --plaza-lot --night
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --plaza-out
node tools/benchmark-desktop.mjs --plaza-south --night --trace-startup --trace-frames
```

En Siete Palmas, la opción `--irregular` del [ensayo de tres grupos](../tools/valeriano-spillback.mjs) retrasa las incorporaciones por brazo en 0,40, 1,90, 4,60 y 7,25 s. Se alterna el orden según la salida, el tipo de coche y el reparto de destinos. Son solicitudes de incorporación. La entrada efectiva puede tardar más si quedan vehículos o peatones en el paso.

```sh
node --import tsx tools/valeriano-spillback.mjs --irregular --full
node --import tsx tools/valeriano-spillback.mjs --irregular --full --rain
```

## Isleta de Profesor Reina y salidas de Valeriano

La [extracción de Profesor Reina](../geo/profesor_reina.py) parte de `.cache/canarias.pbf` y de los tres recortes `pablo-rada*.jpg` de [north.json](../geo/north.json). Usa la misma proyección que [Pablo Rada](#rasante-y-prioridad-en-pablo-rada). El perfil oblicuo se remuestrea con interpolación bilineal. Se descartan los extremos de franja que no abarcan el centro o que dan longitudes fuera de 3,5 a 4,7 m. Se publican las medidas derivadas y [sus limitaciones](palmas.md#el-parque-entre-profesor-reina-y-virgen-del-pilar).

La malla del [firme local](../core/reina.ts) mezcla el perfil del terreno al aproximarse a los dos ejes y recupera la superficie original en los bordes. Las pruebas comparan la torsión de los cuatro apoyos y los cambios de pendiente al avanzar 25 cm. El conductor automático aplica los mandos a cada vehículo y mantiene activo el cálculo de las cargas y el deslizamiento de las ruedas. El eje discontinuo de la incorporación, las barras y los huecos de los pasos entran en la misma lista de trazos para dibujar y para calcular el porcentaje de pintura bajo la rueda.

En el [ramal](../core/reina-lanes.ts), una búsqueda por bisección localiza la intersección de la trayectoria con la barra inclinada. La reserva del ceda usa la distancia a la pintura durante dos segmentos consecutivos. En la incorporación se comprueba la carrocería cada 18 cm por delante sobre la curva cuando la tangente apunta hacia el tráfico opuesto. La comprobación evita que dos coches en carriles separados se detengan indefinidamente uno frente al otro. La normal en la bisectriz corrige un retroceso de unos 5 cm entre los segmentos 25542 y 25543. Al identificar la calle, se proyecta la posición sobre las curvas de cada carril junto a la isleta. Es especialmente importante en 224653, cuyo eje importado atraviesa el carril de quienes siguen por 224658.

En [Valeriano](../core/valeriano-orbit.ts), un conductor que ha pasado su salida busca un hueco desde 69 m antes de la bifurcación en la vuelta siguiente. En el primer intento empieza a 53 m. Si vuelve a perder la salida, busca desde 87 m. En todos los casos el último punto de inicio queda a 42 m de la salida y el cambio necesita 32 m de arco exterior. Se mantienen el destino y los márgenes de los dos carriles. El [ensayo con tres grupos](../tools/valeriano-spillback.mjs) añade cuatro coches después del regreso del peatón. Algunos orígenes están encima de una cebra y esperan a que se despeje antes de insertar un coche. En circulación libre también se evita generar un turismo a menos de 9 m de un peatón que cruza en estos barrios.

Para reproducir las comprobaciones desde la raíz con el mapa preparado, ejecuta las pruebas de núcleo y, con el servidor local en el puerto 5173, las capturas en Chrome.

```sh
.venv/bin/python geo/profesor_reina.py --check
node --import tsx --test tests/reina.test.ts tests/valeriano-orbit.test.ts
node --import tsx tools/pilar-drive.mjs --reina
node --import tsx tools/reina-flow.mjs --full
node --import tsx tools/valeriano-spillback.mjs --multi --full
node --import tsx tools/valeriano-spillback.mjs --multi --full --rain
node --import tsx tools/valeriano-queues.mjs
node --import tsx tools/valeriano-queues.mjs --rain
node tools/park-front.mjs --saramago diegoPilarReinaPlan diegoPilarReinaWest diegoPilarReinaPalm diegoPilarReinaAerial
node tools/park-front.mjs --saramago --night --rain diegoPilarReinaWalk diegoPilarReinaStop
node tools/park-front.mjs --avenue --night --rain paseoOrbitDriver paseoOrbitWait paseoOrbitBack
node tools/streaming.mjs http://127.0.0.1:5173/ --reina-south --night
node tools/streaming.mjs http://127.0.0.1:5173/ --reina-west --night
node tools/streaming.mjs http://127.0.0.1:5173/ --reina-give --night
node tools/benchmark-desktop.mjs --reina-south --night --trace-startup --trace-frames
```

## Rasante y prioridad en Pablo Rada

Los dos sentidos de [Pablo Rada](palmas.md#pablo-rada-y-el-aparcamiento-oeste) y la calle transversal comparten [una misma superficie de apoyo](../core/pilar.ts). Se interpolan las muestras de terreno en una retícula de 5 m con funciones cúbicas. En la parte recta se reduce hasta el 34 % la distancia transversal a la que se consulta el modelo de elevación para limitar la influencia de la pista y el talud. El ajuste pierde peso al enlazar con el relieve original. La pendiente longitudinal conserva las variaciones del terreno suavizado. Harían falta cotas de calzada independientes para comprobar el peralte.

Las [cuatro trayectorias](../core/rada-lanes.ts) usan curvas cúbicas por tramos y una tabla de distancias. El avance se mide por longitud recorrida, con el ángulo de la tangente calculado a ambos lados de la posición. Se conserva el identificador de cada enlace para señales y rutas. Cada coche tiene su propio índice de tramo. La aproximación considera el espacio desde el parachoques y la curva limita la velocidad antes del giro.

El [tráfico](../core/traffic.ts) que llega desde el norte debe permanecer casi parado durante al menos 1,5 s junto a la barra y esperar a que la zona de cruce quede libre. Al girar hacia el este también tiene en cuenta la petición peatonal y los coches inmóviles que van a girar desde el oeste. La primera batería de encuentros detectó un bloqueo mutuo. Durante el giro desde el paso de peatones, la tangente del coche apuntaba momentáneamente al vehículo que esperaba en el STOP. Para un jugador quieto se comprueba ahora el espacio entre las carrocerías sobre los siguientes 14 m de curva, a intervalos de 20 cm. Si invade la salida, el tráfico espera. Para los vehículos guiados se reconoce la cola del carril contrario aún sin permiso para entrar.

La superficie de asfalto, la isla y las marcas se generan desde el [contorno local](../core/pablo-rada.ts). Cuando un límite casi paralelo al eje norte cambia mucho dentro de una franja de 50 cm, se subdividen también sus aristas oblicuas. Esto evita que un triángulo largo cruce un cambio de pendiente. Los [ensayos de contacto](pruebas.md#giros-y-arranque-en-pablo-rada) comparan los neumáticos con la malla enviada a la GPU.

## Contacto y tráfico junto a los pasos

En la [calle Virgen del Pilar](palmas.md#paso-oeste-de-virgen-del-pilar) hay dos referencias longitudinales. El grafo conserva el nodo de OpenStreetMap. Las [bandas y el itinerario del peatón](../core/pilar-west.ts) se sitúan en el marco de la ortofoto. Para cada sentido se resta del espacio disponible la distancia del nodo a la barra, media longitud de la carrocería y 93 cm de margen del modelo. El coche comprueba el cruce en el enlace siguiente porque los dos últimos segmentos sólo miden 13,70 y 11,60 m. Ante una solicitud tardía, un vehículo que ya ha sobrepasado su distancia de frenado puede desalojar el paso mientras la persona sigue en la acera. Una vez iniciado el cruce, se mantiene la reserva para ambos sentidos. También se respeta el espacio necesario al otro lado si hay un coche detenido.

[El suelo y los neumáticos](../core/pilar.ts) reciben la misma lista de bandas, pictogramas, flechas y plazas. El renderizado añade variación al árido, manchas y desconchones. Esos detalles de color dejan intacta la fracción de contacto. En los dos vados, el bordillo baja de 13,4 a 1,9 cm, con un perfil común para el borde visible, el peatón y el contacto con el coche. Las cotas del rebaje son estimaciones. El nivel bajo prescinde de los botones en relieve, los hilos de la red y los arbustos pequeños.

En **Siete Palmas**, al liberarse el paso de salida de Valeriano, un seguidor podía tener que frenar antes de que su predecesor acabara de salir. Para anticiparlo se calcula la distancia que le queda al coche delantero para recorrer 11,5 m más allá del nodo. Se usa una velocidad de previsión entre 1,45 y 6 m/s, sumando 0,75 m/s a la del líder. El tiempo resultante permite limitar la velocidad del seguidor para que se aproxime poco a poco a su punto de espera, 6,20 m antes del nodo.

El [límite de aproximación](../core/valeriano-queue.ts) se aplica de 25 a 6,20 m del paso en 56491, 19412, 26572 y 56554. La distancia se mide por el enlace curvo donde existe y se prolonga por su única salida. El mínimo de 0,68 m/s sólo acota esta previsión. Las demás restricciones de velocidad, frenado y prioridad siguen pudiendo detener el coche. Los valores son parámetros del simulador. Los [ensayos de cola](pruebas.md#salida-de-la-cola-en-valeriano) distinguen entre un vehículo que termina su primera frenada y otro que ya había parado, arrancado y vuelto a parar. La prueba con bloqueo del carril de salida mantiene el mismo grupo de vehículos desde la ida hasta la vuelta del peatón.

## Visibilidad de sectores y coste de los materiales

El [recorte de las calles](../apps/web/street-bounds.ts) conserva la esfera de las mallas fijas y añade una caja del volumen real. En las copas instanciadas agrupa por cuadrados de 40 m, incluye las escalas y giros de cada ejemplar y reserva 1,5 m para el viento. La cámara comprueba estas cajas en las coordenadas del fotograma tras mover el origen. Si se ve un grupo, se envía la malla entera. Se aplica también a los espejos, reflejos y sombras. Este cálculo presupone vértices e instancias fijos tras construir la malla, salvo la flexión del viento.

En las calles, el asfalto y las aceras se dibujan antes de la malla de terreno que queda debajo. Los [materiales ordinarios](../apps/web/pavement.ts) conservan las coordenadas curvas de las franjas y omiten el cálculo de las rejillas y las máscaras de desgaste específicas de otras calles. Si algún código de pavimento es inferior a −3,5 o hay textura de desgaste, se escoge el programa completo para el lote pavimentado. Se ha conservado la iluminación de las farolas. Sustituir su código GLSL por un bucle de longitud variable bajó la cadencia a 35,17–49,05 Hz en una prueba nocturna desde Diego y se descartó.

El [estudio de escena](../tools/scene-study.mjs) crea una copia temporal con Vite en `.cache` y la abre con Electron. Activa una sola variante cada vez y repite en orden inverso. Los tiempos incluyen la simulación, el compositor y el resto de la escena. El tráfico se mueve entre las muestras. La opción `--study` es independiente de los dos arranques habituales de [benchmark-desktop](../tools/benchmark-desktop.mjs). No se expone el acceso de diagnóstico en la web distribuida.

```sh
npm run build
node tools/benchmark-desktop.mjs --study --pilar-south --night
node tools/benchmark-desktop.mjs --study --valeriano-west --night
node tools/benchmark-desktop.mjs --pilar-south --night --trace-startup --trace-frames
```

Antes de optimizar, la vista fija desde Diego dio 63,03 y 62,44 Hz. Sin los elementos del paseo y las matas del parque se obtuvieron 61,81 y 59,06 Hz. Sin las copas de árboles se midieron 62,71 y 64,24 Hz. Sin el horizonte urbano fueron 63,80 y 62,15 Hz. Al ocultar los lotes principales del suelo se alcanzaron 89,25 y 92,07 Hz. Esto llevó a revisar el material de la calzada y las superficies ocultas. En Valeriano también pesaron las fachadas cercanas, con 88,04 y 85,61 Hz al ocultarlas frente a 75,75 y 73,33 Hz con la escena completa.

Tras los cambios, la misma vista de Diego dio 68,75 y 66,75 Hz completa, 67,87 y 66,39 Hz sin el paseo, 69,66 y 67,49 Hz sin copas y 68,12 y 64,21 Hz sin horizonte. Ocultar los lotes principales del suelo dio 77,73 y 71,82 Hz. La variación entre pasadas desaconseja interpretar diferencias pequeñas como una mejora asegurada.

En el recorrido aparte, con lluvia, tráfico alto y salida a las 22:38 en un M2 Max a 1.920 × 1.080, las ocho ventanas del primer arranque dieron 62,93–70,30 Hz y las ocho del segundo, 64,68–70,03 Hz. Se observaron 1.444 intervalos, con un máximo de 27,9 ms en esas ventanas. La revisión anterior dio 59,57–66,90 Hz en conjunto. La preparación del recorrido pasó de 8,570 a 9,291 s al abrir con un perfil nuevo y de 2,668 a 2,845 s al repetir. Los tiempos de preparación excluyen el menú. Las pruebas breves incluyen el coche detenido y no miden una ruta continua entre barrios.

## Miniglorieta de Diego y Donante Altruista

La [extracción de Pilar](../geo/pilar.py) verifica los extremos y las etiquetas del PBF del proyecto, ajusta las tres circunferencias del PNOA y contrasta el resultado con [pilar.json](../core/pilar.json). Desde la raíz, con el entorno geográfico, el PBF y los tres recortes de [north.json](../geo/north.json) en la caché, se puede repetir la serie.

```sh
.venv/bin/python geo/pilar.py --check
node --import tsx --test tests/pilar.test.ts
node --import tsx tools/pilar-drive.mjs
node --import tsx tools/pilar-drive.mjs --south
node --import tsx tools/pilar-brake.mjs
node --import tsx tools/pilar-traffic.mjs --full
node --import tsx tools/pilar-free.mjs 72 --drain
```

[El perfil local](../core/pilar.ts) interpola una malla de 37 × 26 muestras del MDT de 5 m. Bajo la parte occidental se estrecha la ventana transversal hacia el eje para limitar la influencia de la ladera vecina. En los bordes se mezcla progresivamente con el relieve existente. La [malla visible](../apps/web/pilar.ts) se corta por los vértices del perímetro y por secciones de medio metro. La pintura procede de los mismos trazos que consulta cada rueda. La huella usa el ángulo de dirección y el ancho de la banda de rodadura. La contribución del relieve pintado varía de cero a un milímetro.

Los [seis giros](../core/pilar-lanes.ts) usan curvas cúbicas parametrizadas por distancia. Se conservan las aristas de navegación y se proyecta la línea de cesión sobre la curva. Mientras un coche atraviesa la zona común, los demás esperan antes de su propia línea. Para conceder el siguiente turno se comprueban también la posición del jugador y las guaguas. Es una regla conservadora de simulación. El tráfico toma la salida norte al incorporarse desde Donante y usa giros cortos en el aparcamiento. Estas preferencias de los agentes no recortan las opciones del jugador.

Para repetir las vistas con el servidor local de desarrollo, usar `node tools/park-front.mjs --saramago diegoPilarPlan diegoPilarTop diegoPilarTurn diegoPilarPlant diegoPilarStop`. Se pueden añadir `--night --rain` o `--low --night`. La vista de planta activa la [comprobación de alturas](../tools/check-pilar.mjs). En las herramientas que usan el selector de salidas se admiten `--pilar-south`, `--pilar-east`, `--pilar-west` y `--donante`.

### Salida del pasillo hacia Diego

El eje de 188710 cambiaba unos 53° al empezar 188711. La guía actual reparte esa curva a ambos lados de la unión y enlaza después con un giro a la derecha de radio aproximado de 4,94 m. La trayectoria cruza el extremo del tramo de enlace y termina 4,80 m dentro del acceso sur de la miniglorieta, en la parte común a las dos salidas y a 5,32 m del ceda. Al cambiar de tramo el tráfico suma esos 4,80 m al avance del paso de simulación para evitar que el coche retroceda al inicio del acceso.

En los últimos metros de la salida se estrecha la franja de relieve que afecta al apoyo transversal. La referencia de este ajuste es la coordenada sur local de 21,7 m. La corrección máxima del 28 % se reduce al alejarse del eje, tanto hacia la miniglorieta como hacia los edificios. Es una interpolación del relieve disponible, sin una medición independiente de peralte.

Las [pruebas del enlace](../tests/donante.test.ts) incluyen una parada a la entrada de la miniglorieta con el paso ocupado. Un segundo escenario coloca un coche esperando en el ceda. Antes de girar se comprueba que la cola ha rebasado la zona de incorporación. El tramo de comprobación se extiende hacia el norte hasta la coordenada sur local de 7 m. La maniobra usa el mismo acelerador, el freno y el intermitente que las demás guías de tráfico.

### Calzada y aparcamientos de Donante Altruista

El [extractor](../geo/donante.py) usa las tres imágenes de la miniglorieta y el mismo PBF. En el sistema de Pilar, el origen de las plazas está 14,10 m al este y 12,13 m al sur. El eje longitudinal forma 0,916 rad hacia el sur desde el este. Son referencias de ajuste. La mediana transversal reduce la influencia de los coches y un segundo barrido recoge la parte corta que sobresale. Se elige como máximo una cresta por posición inicial. Se ajusta el paso de cada fila por separado, se descartan residuos de 14 cm o más y se vuelve a ajustar. Los anchos de cresta corresponden al 36 % de la prominencia en la señal suavizada. La anchura gráfica se decide aparte.

[El modelo](../core/donante.ts) comparte el perímetro entre la malla, los bordillos y las colisiones. Los cuatro empalmes con el viario general se solapan unos 8 cm. Los tramos se identifican con el mapa actual. Si cambia el grafo, hay que comprobar las conexiones, el sentido de cada tramo y las secciones de empalme. Para la física se interpola otra cuadrícula de 35 × 29 muestras a 5 m en los ejes de las plazas. Una curva de Hermite concentra el muestreo transversal alrededor de las calzadas. Los pesos se desvanecen en los bordes para volver al relieve común. La compresión, los perfiles de bordillo y los radios de giro son ajustes del simulador.

En el [acceso este](../core/pilar-lanes.ts), el arco de radio aproximado de 5,23 m comienza antes de terminar el pasillo. El tráfico cede al carril que sale de Diego antes de ocuparlo con el morro. En las dos salidas de aparcamiento, la distancia al coche que espera se mide a lo largo de los tramos comunes incluso cuando la curva lo saca del campo de seguimiento recto. Se reserva espacio para las dos carrocerías y para la reacción según la velocidad de acercamiento y el estado del firme. Para dar paso en la miniglorieta también se comprueba la salida elegida. Una caja orientada a 3,7 m del punto de liberación detecta otro vehículo en el mismo sentido. La [prueba de colas](../tools/pilar-queue.mjs) coloca al jugador en cada uno de los seis giros, lo frena durante dos segundos y mantiene la parada catorce segundos. Se siguen admitiendo vehículos a lo largo del ensayo hasta alcanzar tres por acceso, siempre que quede espacio.

```sh
python3 geo/donante.py --check
node --import tsx --test tests/donante.test.ts tests/pilar.test.ts
node --import tsx tools/pilar-drive.mjs --donante
node --import tsx tools/pilar-queue.mjs --full
node --import tsx tools/pilar-traffic.mjs --full
node --import tsx tools/pilar-free.mjs 72 --drain
```

Con Vite en el puerto 5173, la vista de planta activa la [comparación de cotas](../tools/check-donante.mjs). Las cuatro vistas de tráfico usan la [máscara de profundidad](../tools/check-cross-traffic.mjs). Se dibuja la escena sin el coche observado y se conserva la profundidad. Después se cuentan los píxeles de su geometría opaca con y sin los obstáculos. La comparación usa una cámara de inspección a 1,24 m, orientada al otro vehículo. Se excluyen cristales, sombras transparentes, geometría instanciada y el interior del vehículo del observador. El área visible mide la obstrucción geométrica en ese fotograma. La legibilidad con lluvia, la percepción y los tiempos de reacción necesitan otros ensayos.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarDonantePlan diegoPilarDonanteAisle diegoPilarDonanteView diegoPilarDonanteEast diegoPilarStop diegoPilarDonanteLeft diegoPilarDonanteMerge diegoPilarDonanteExit diegoPilarDonanteAdvance diegoPilarPlan diegoPilarParkPlan diegoPilarWest
```

Repetir con `--low`, con `--rain --night` y con `--low --rain --night`.

## Jardinería y salidas bloqueadas en Valeriano

La [ficha geográfica](palmas.md#el-jardín-de-valeriano-y-la-fila-de-diego) describe los seis recortes necesarios en `.cache`. Con el entorno de geografía y el modelo local disponibles, `.venv/bin/python geo/palms.py --check` comprueba la reproducción exacta de `core/palms.json`. Sin la opción de comprobación se regenera la ficha. La huella SHA-256 de referencia es `c8aeb520d5153d62381b0bec14b60f2ad865d5983a0285e81b56c208d22a2e7e`.

El [jardín](../apps/web/valeriano.ts) interpola 96 direcciones sobre las 192 divisiones del anillo y conserva 34 filas desde el centro hasta 16,5 m. La última muestra se extiende hasta el inicio del pavimento. El color de vértice reserva dos componentes para identificar la tierra y una para la fracción de verde. Las [copas](../apps/web/palms.ts) se agrupan por sector. Cada instancia representa 22, 31 o 44 hojas según la calidad. El viento actúa sobre las puntas y se aplica también al mapa de profundidad en media y alta. Los cuatro árboles del paso mantienen los obstáculos del cruce en sus alcorques.

El [seguidor de la salida](../core/valeriano-queue.ts) aproxima la curva por segmentos de hasta 80 cm y abarca hasta 21 m del enlace siguiente. Los vehículos a menos de 32 m de su salida comprueban si el espacio hasta la trasera del que les precede permite avanzar. Se proyecta el largo y el ancho según la orientación de la carrocería. Para el coche del jugador se corrige la posición desde el centro de masas hasta el centro de la carrocería, incluso si el mapa todavía señala el anillo. La separación objetivo añade a 1,60 m el avance relativo en 0,49 s en seco o 0,68 s con lluvia. El regulador limita la desaceleración de estos coches a 5 m/s². Son parámetros de simulación. También se adelantó la espera en los accesos para dejar libre la trayectoria de giro. El centro del coche queda a unos 3,09 m por fuera del radio exterior.

Para repetir la prueba completa con el jugador detenido durante 39 s y dos tandas de cuatro conductores, ejecuta desde la raíz del proyecto los siguientes comandos.

```sh
node --import tsx tools/valeriano-spillback.mjs --full
node --import tsx tools/valeriano-spillback.mjs --full --rain
node --import tsx tools/valeriano-queues.mjs
node --import tsx tools/valeriano-queues.mjs --rain
node --import tsx tools/valeriano-merge.mjs
node --import tsx tools/valeriano-drive.mjs
```

### Primer uso de los materiales

Tras `npm run build`, ejecuta `node tools/benchmark-desktop.mjs --valeriano-east --night --trace-startup --trace-frames`. El [instrumento de arranque](../tools/startup-trace.mjs) clasifica cada programa al enviarlo a WebGL, cronometra las llamadas síncronas de más de 2 ms y separa los reflejos, el asfalto, los retrovisores y la composición final de cada cámara. Al terminar la preparación restaura las funciones de WebGL. El informe conserva tiempos, rasgos del material y longitudes de código. La espera del hilo principal puede incluir trabajo previo que el controlador tenía en cola.

Los lotes exclusivos de fachadas, tienda y mobiliario omiten las funciones de asfalto, isla y terreno en [el material de la ciudad](../apps/web/world.ts). La clave de caché distingue esta variante. Los lotes que incluyen firme conservan el programa completo.

## Cruce de Pacuco Penichet

Con las fuentes de la [ficha geográfica](palmas.md#pacuco-penichet-y-el-paso-de-las-palmeras) en la caché, ejecuta `python geo/penichet.py` en el entorno de geografía. El proceso comprueba los sentidos, la posición del STOP en la secuencia de nodos, tres enlaces consecutivos y seis árboles. El resultado de referencia tiene SHA-256 `c76b57969176f681fbf5dcad90e418734a168e4931a1b01555a52c0decbbb442`.

En [el modelo](../core/penichet.ts) el eje de la pintura pasa por 16 máximos de brillo. Se interpola con cúbicas de Hermite hasta la transición norte. El paso usa su propio eje, girado 0,293 radianes. La malla y la integración del contacto emplean los mismos trazos. Las franjas tienen un milímetro de relieve en la simulación. El firme parte de la cuadrícula del MDT de 5 m, suavizada en dos direcciones y mezclada con el perfil contiguo en los bordes. El peralte y la irregularidad de la grava son estimaciones.

El [renderizador](../apps/web/penichet.ts) corta el contorno completo de la intersección a intervalos máximos de medio metro y en cada vértice. Empareja las intersecciones de cada corte para conservar el entrante del acceso oriental. La acera se estrecha en la punta. La textura del asfalto distingue las rodadas, las zonas de giro y la pintura desgastada. El decorado añade 9 vehículos en la calle y 20 en la explanada, todos con colisión.

El [tráfico](../core/diego-lanes.ts) recorre las curvas según la distancia acumulada. En la incorporación de Pacuco hace la parada, conserva el intermitente y espera a que se despeje el carril. Al salir hacia Alférez toma la diagonal en sentido hacia la parada 76. Los itinerarios escogidos para los coches simulados evitan cruzar la vía principal por la izquierda. El grafo conserva las alternativas para el conductor. Los tiempos de espera y las distancias de seguridad del modelo aún requieren calibración con observaciones.

## Aparcamiento y freno de mano

[RowModels](../apps/web/row-models.ts) recibe los índices de [parked-detail.bin](../apps/web/parked-detail.bin). Se generan fuera del juego con el simplificador de mallas de Three.js sobre las doce carrocerías originales. Para una modificación de geometría regenera el archivo y comprueba su contenido con las dos primeras órdenes. La última ejecuta la prueba dinámica de las salidas.

```sh
node --import tsx tools/parking-detail.mjs
node --import tsx tools/parking-detail.mjs --check
node --import tsx tools/parking-hold.mjs
```

El binario comprimido de 222.018 bytes guarda la versión 2, el número de modelos, seis selecciones de índices por coche y los [índices para la vista cercana](#geometría-de-aparcamiento-y-cesiones-en-hoya). Cada selección conserva el número original de vértices para descartar una malla incompatible. El coche completo ya está disponible durante la descarga y se conserva si falla. La pintura mantiene el material de cada ejemplar. Los acabados fijos se unen a las ruedas después de aplicar el recorrido de cada suspensión. Cristales, placas y sombra de contacto permanecen en ambas distancias. El cambio al coche simplificado se activa al superar 38 m tanto del conductor como de la cámara y se desactiva a 32 m de cualquiera de ellos.

[World](../apps/web/world.ts) agrupa los edificios por el centro de sus vértices en cuatro cuadrantes de cada sector de 160 m en calidad media y alta. Cada cámara puede descartar grupos completos sin partir ningún edificio. Las huellas de colisión, los cortes de los túneles y la publicación de sectores siguen compartiendo el mismo límite. [View](../apps/web/view.ts) revisa en cada fotograma si la luz solar tiene intensidad o si aún falta reservar el mapa de sombras. Así deja de actualizarlo desde la segunda imagen sin luz, incluso si el reloj está parado.

En [la física](../core/vehicle.ts), con freno de mano y velocidad inferior a 0,028 m/s se busca una solución estática para los cuatro contactos. El intervalo longitudinal de cada neumático cruza el límite de adherencia con el par del semieje y la frenada disponible. La fuerza lateral descuenta el efecto del viento y considera los peraltes locales. El cálculo itera hasta doce veces para compensar el momento de guiñada entre ambos ejes. Cuando falta margen o el coche se está acelerando al deslizar, continúa la integración dinámica. El selector P mantiene su bloqueo independiente. La distribución es aproximada y puede rechazar equilibrios que exijan otro reparto. Faltan contrastes de par, cargas y adherencia con vehículos instrumentados.

## Acceso norte de Diego Betancor Suárez

Para reproducir el [registro del tramo](../core/diego-giro.json), usa el entorno de `geo/requirements.txt`, el PBF de [sources.json](../geo/sources.json) y los tres recortes `diego-giro*.jpg` de [north.json](../geo/north.json). Ejecuta `python geo/diego_giro.py` desde la raíz. El [extractor](../geo/diego_giro.py) comprueba el sentido del ramal, el orden de las paradas en la relación, las referencias de los edificios, los puntos de residuos y la concordancia transversal de las doce franjas que aparecen en los tres vuelos. [Medidas y límites](palmas.md#acceso-norte-y-parada-76).

Las [secciones transversales](../core/diego-norte.ts) cierran las dos caras de la isleta en una punta común. El ancho se anula solo en sus extremos. La geometría usa los mismos cortes para las caras del bordillo, la franja de losetas y el firme. El muestreo del MDT se concentra alrededor del eje al lado de la parada para limitar la influencia del terreno elevado junto a la acera. La corrección desaparece gradualmente a ambos lados. Es un ajuste de simulación. La altura de la pintura, de 1 mm en el modelo de contacto, se pondera por la superficie cubierta de cada huella. La malla blanca se dibuja a 16 mm para evitar solapamientos en pantalla.

El [guiado al aparcamiento](../core/diego-lanes.ts) recorre cinco curvas cúbicas con una única distancia acumulada a través de tres aristas. La entrada automática solo se genera desde el carril que circula hacia el sur. El grafo conserva las conexiones del jugador. La [guagua](../core/transit.ts) se separa progresivamente del eje cerca de la parada, abre con el vehículo quieto y recupera el carril antes del paso. El inicio de la ruta depende de la posición del jugador. El servicio parcial puede arrancar más adelante para evitar la aparición de un vehículo demasiado cerca del conductor. Se comprueba la distancia al jugador, a los coches y a otras guaguas antes de insertarlo.

![Trayectoria de entrada desde Diego junto a la isleta y los contenedores en JustDrive](media/diego-entrada.jpg)

## Paso doble en Diego Betancor Suárez

El [extractor](../geo/diego_norte.py) usa la base de Diego girada 33,5 milirradianes alrededor del cruce de la vía principal. Para reproducir las medidas se necesitan las dependencias de `geo/requirements.txt`, el extracto fijado en `geo/sources.json` y las tres ortofotos `diego-norte*.jpg` de [north.json](../geo/north.json). Desde la raíz, ejecuta `python geo/diego_norte.py` y comprueba el cambio en [el registro](../core/diego-norte.json). Se verifican las dos vías, los cruces, las conexiones de los accesos, los edificios y los puntos de residuos. Para cada banda se exige concordancia transversal de los perfiles disponibles dentro de 17 cm. [Origen y límites de las medidas](palmas.md#dos-pasos-al-norte-de-sargento-provisional).

Los cuatro bordes de [la sección de la calle](../core/diego-norte.ts) delimitan las dos calzadas, la cuña de incorporación y el refugio. El [generador de la escena](../apps/web/diego-norte.ts) comparte los cortes de la sección con los bordillos y las marcas con el recorte de la huella de cada neumático. El material visual añade desgaste y rodadas. La dinámica integra la fracción de pintura, la pendiente del rebaje y el apoyo en la acera. La franja central baja a una cota única de 19 mm, sin sumar dos rampas enfrentadas. El [interpolador sobre el MDT5](../core/terrain-grid.ts) también se usa en la miniglorieta. El ajuste se desvanece en los extremos.

El [recorrido peatonal](../core/school-crossings.ts) enlaza las dos filas con un desplazamiento diagonal corto. En el refugio se libera la primera calzada antes de solicitar paso en la segunda. En cada salida se comprueba la aproximación del jugador, los turismos y las guaguas. Para la línea 24 se añadieron tres aristas y unos 86,8 m al [trayecto de Puerto](../core/transit.ts). El autobús mantiene la espera en la nueva línea aunque el centro del vehículo quede a menos de 9,7 m del nodo. La ruta es parcial y el horario de aparición es simulado.

Los [giros del tráfico](../core/diego-lanes.ts) usan curvas parametrizadas por distancia. En el acceso estrecho del este se simula la salida a la derecha. En la vía del aparcamiento se generan coches aguas arriba del paso y se guía la salida hacia el sur. La IA de paso evita entrar por los ramales estrechos y no recorre todas las combinaciones posibles del grafo. El jugador conserva las conexiones importadas. Se calcula el margen del paragolpes en la arista anterior al STOP, dado que el último tramo de 2,78 m es demasiado corto para la espera completa. Son decisiones de simulación pendientes de contraste con aforos y maniobras reales.

## Circulación por Sargento Provisional

El nodo de la miniglorieta une tres vías en el [grafo](../core/network.ts). Al dibujar el firme se recortan los tramos sustituidos en los cuatro brazos. Los bordillos siguen cuatro cadenas de curvas cúbicas con la calzada a la derecha. Se subdividen usando como cota de la velocidad paramétrica el triple de la mayor distancia entre controles sucesivos. Así la longitud de cada cuerda se mantiene por debajo de 32 cm incluso cuando la curva se acelera en un extremo. La [malla](../apps/web/mini.ts) se corta por todos los vértices y se rellena en una cuadrícula transversal común. Los extremos de las cadenas quedan abiertos para circular entre tramos.

La [rasante](../core/mini.ts) interpola el MDT local de 5 m con una superficie de B-splines cúbicas. Cada consulta combina 16 muestras. Las transiciones laterales siguen la perpendicular a cada empalme y la entrada sur se mezcla con el perfil del apartadero desde los 99 m. Los dibujos de neumáticos y el desgaste del material son visuales. Los 203 trazos geométricos de pintura alimentan tanto la malla como el cálculo de la fracción de contacto de cada rueda. En el anillo hay pintura a ras de suelo. El contacto con la acera se calcula con 606 segmentos de bordillo y dos rebajes, donde el apoyo cambia gradualmente.

Las [nueve trayectorias](../core/mini-lanes.ts) combinan curvas de entrada y salida con arcos tangentes. Se conserva la distancia recorrida al cambiar de arista. Los turismos comparten una reserva de paso que se mantiene hasta que el primero sale de la zona de conflicto. Si el jugador o una guagua están cerca del centro se pospone la siguiente reserva. Es una simplificación conservadora que puede hacer esperar a dos coches con giros compatibles. Para la línea 24 se anticipa la reducción a unos 15,7 km/h en la curva y se comprueba la carrocería completa en la trayectoria suavizada.

La [prueba de conducción](../tools/mini-drive.mjs) usa los pedales y la dirección del vehículo físico a 120 Hz. El controlador busca un punto situado 3,10 m por delante de la proyección de la carrocería sobre la guía. Usa el cambio de rumbo en los siguientes metros para reducir la velocidad antes del giro. Los límites de seguimiento y las [distancias de frenada](pruebas.md#miniglorieta-de-sargento-provisional) son resultados de simulación.

## El apartadero de Diego Betancor Suárez

La [sección del apartadero](../core/parada.ts) empieza a 42,50 m del paso del colegio y termina 15 m después del siguiente nodo de cruce. Las posiciones longitudinales y transversales comparten el eje del colegio. El centro de calzada se estimó con seis cortes de la línea blanca. Los carriles se ajustan a las flechas a 72 m y enlazan con el tramo del colegio y las curvas de acceso a la miniglorieta. Para la altura se aplica el mismo filtro a intervalos de 5 m que en el tramo anterior. El bombeo nominal es del 0,9 %.

El [contacto](../core/diego.ts) y el dibujo comparten 129 trazos que incluyen la línea en zigzag, las letras, los dos óvalos, las flechas y el paso. La huella girada de cada neumático aporta una sola vez el área de los trazos que se solapan. En los dos rebajes el bordillo baja de 122 a 18 mm y se calcula el apoyo gradual desde la calzada. Los resaltos decorativos de las baldosas quedan fuera del cálculo.

La [trayectoria de la línea 24](../core/transit.ts) se construye sobre once aristas consecutivas de la misma vía. Se añaden tres tramos al norte del paso de Parque Atlántico, comprobando la conexión y el sentido. La referencia de muestreo es de 42 cm sobre el eje del grafo. Se suaviza la guía antes de medir la distancia. Se reduce el radio del filtro al pasar por el apartadero para conservar la alineación con el bordillo. Los 10,4 m de carrocería se tuvieron en cuenta al modelar la entrada y la salida. El centro avanza hasta quedar a 1,12 m antes de la proyección de la parada sobre la guía. Se reserva espacio para las puertas delantera y central.

La guagua avisa a la derecha, frena en función de las ruedas y la pendiente, baja la suspensión y abre durante parte de una parada simulada de nueve segundos. Antes de salir señala la reincorporación y comprueba la trayectoria que ocupará. El [peatón](../core/school-crossings.ts) distingue el aviso de paso del inicio de la marcha. Si la guagua ya está demasiado cerca, espera a que pase la parte trasera. Una guagua que aún puede frenar deja su frontal antes del paso. Si se ha medido una línea de detención se usa como referencia. En el acceso norte de Sargento Provisional se usa un margen simulado.

La guía mide 395,28 m en dirección sur y la simulación fija el final en el metro 367,28. La distancia visible depende del punto de aparición y de la posición del jugador. Cerca del final el vehículo se detiene y se retira cuando el conductor se ha alejado. La continuación hasta la siguiente parada y el resto de la línea quedan pendientes. El modelo no representa horarios ni aforos.

## Rasante y neumáticos en Diego Betancor Suárez

Los cuatro segmentos de la [calle](../core/diego.ts) mantienen su eje de navegación. Las dos trayectorias se separan hasta los centros estimados a partir de los trazos de las flechas. Al pasar junto a la entrada oriental, el eje del aparcamiento llega a estar más cerca que el eje de la propia calle. Si el seguimiento ya está en Diego Betancor Suárez, [la orientación pesa más al valorar ese ramal](../core/network.ts). Al girar y alinearse con el ramal, el término angular desaparece.

La calzada y la vía del patio comparten el [filtro del terreno](../core/profile.ts). Se toman cotas cada 5 m y se suavizan con los pesos 1, 4, 6, 4 y 1 normalizados. Se enlazan las cotas con una curva de Hermite. En la calle se rebaja la superficie a los lados del eje de pintura con una pendiente transversal de diseño del 0,9 % y una coronación redondeada. La corrección se desvanece en los extremos y antes de invadir el perfil de la vía del patio.

El [dibujo del firme](../apps/web/diego.ts) y la [integración del área bajo cada rueda](../core/paint-area.ts) comparten 55 rectángulos. Incluyen las 15 franjas, las dos líneas de detención, el eje continuo y discontinuo y los trazos de ambas flechas. En los solapes se calcula la unión. El rectángulo de contacto gira con la rueda y cambia de longitud según su carga. Se interpola la adherencia entre asfalto y pintura según la fracción cubierta. La cota física añade hasta 1 mm de pintura. La malla visual se eleva 16 mm para evitar el parpadeo al dibujar dos caras próximas.

Los [dos rebajes](media/diego-rebaje.jpg) comparten un perfil entre el pavimento, los apoyos del coche y el peatón. En el centro del paso se ha simulado un resalto de 18 mm que alcanza 139 mm a 1,52 m del borde, con transición continua en el modelo de la rueda. El bordillo convencional conserva la colisión independiente por rueda. Las alturas y los coeficientes de rozamiento se han elegido para el simulador.

En el [paso escolar](../core/school-crossings.ts) se evalúan las dos aproximaciones antes de iniciar la marcha. El [tráfico](../core/traffic.ts) anticipa la detención desde el tramo anterior. La distancia disponible descuenta la posición del borde próximo de la línea y la mitad de la longitud de cada coche. La solicitud y la ocupación se registran por separado para que un vehículo demasiado próximo pueda salir mientras el peatón espera en la acera.

## Sombras al aparecer el primer peatón

En la preparación de cámaras se usaban instancias vacías para las extremidades. La prenda del torso usa una malla independiente que puede quedar fuera del volumen visible de los faros, aunque el peatón ya esté activo. En la salida norte, al entrar esa malla por primera vez en la proyección, WebGL enlazaba una variante de profundidad con las caras invertidas.

La [preparación de cámaras](../apps/web/view.ts) conserva en el primer peatón las dos mallas para los pases de luz y sombra. Si la calle está vacía, el [modelo](../apps/web/pedestrian.ts) envía cero instancias y un intervalo de dibujo vacío para el torso. Al activarse recupera los índices de la prenda. Después de preparar las cámaras vuelve a aplicarse el descarte de objetos fuera de la vista. El [ensayo de escritorio](../tools/benchmark-desktop.mjs) puede registrar los tipos de programa, las opciones del material y los enlaces posteriores a la carga sin guardar el código del programa gráfico.

## Rasante y contacto con las tapas de Hoya

El [perfil de la vía de servicio](../core/fondo-saco.ts) toma como origen el segundo nodo de la vía 158895456. La estación crece hacia Diego Betancor Suárez. El eje del pasillo usa el punto medio de los dos bordes ajustados. Entre las estaciones 63 y 72 m el ancho converge al de la sección genérica. Dos curvas enlazan el último bordillo con las aceras de la calle transversal. La malla de [la calle](../apps/web/fondo-saco.ts) y la detección de contactos usan los mismos vértices. La línea original sigue disponible para enrutamiento y para cotejar el extracto.

Se toman cotas del terreno cada 5 m y se promedian cinco muestras con pesos 1, 4, 6, 4 y 1 divididos por 16. Una curva cúbica de Hermite enlaza los resultados con derivadas centradas. Se adoptó un peralte del 1,1 % en la recta. El perfil recupera gradualmente la superficie existente al llegar a la calle transversal y la cota del paseo en el extremo opuesto. La plaza, la escalera entre jardines y las [dos canchas](../apps/web/patio-alto.ts) tienen superficies propias para evitar que los triángulos del terreno de 5 m aparezcan por encima del pavimento.

Cada tapa se trata como un disco. Se gira su centro al sistema de la rueda y se calcula el área que queda dentro de la huella rectangular. Para cada esquina se integra la menor de dos alturas, la del borde del rectángulo y la del arco del círculo. La suma con signo de las cuatro integrales da el área cubierta. La anchura se mantiene y la longitud varía con la carga. El ángulo incluye el giro de la rueda.

La fracción cubierta alimenta el [modelo existente de rejillas](../core/surface.ts). A plena cobertura se aplica un rebaje de 8 mm y un coeficiente de adherencia de 0,77 en seco o 0,36 en mojado. Una diferencia centrada a 6 cm a cada lado estima la pendiente que percibe cada apoyo. Son parámetros de simulación. La ortofoto permite estimar la posición y el radio aparente, sin información sobre adherencia o profundidad. El [ensayo](pruebas.md#la-vía-de-servicio-de-hoya) mantiene el mismo relieve en ambos controles de frenada.

## Rasante y tráfico en Valeriano García Vilela

El [perfil del paseo](../core/paseo.ts) continúa bajo los cuatro pasos de los extremos. Cada calzada conserva su propio eje y los recorridos de la línea 26 mantienen sus cinco tramos por sentido. La [calzada de entrada](../apps/web/valeriano.ts) enlaza los dos bordes exteriores con la circunferencia de la glorieta. La mediana y los dos bordillos usan los mismos puntos en la malla y en el cálculo del contacto con las ruedas.

El [perfil de la glorieta](../core/valeriano.ts) toma 96 cotas del terreno vial en la divisoria. Se pasa tres veces el filtro simétrico de pesos 1, 4, 6, 4, 1 normalizados por 16. Una curva B-spline cúbica periódica evita saltos de altura, pendiente y curvatura en la unión de la última muestra con la primera. Se estima una caída del 1,3 % hacia fuera y en el acceso norte se recupera progresivamente el perfil del paseo entre 31 y 48 m de radio. El neumático recibe la fracción de pintura de su huella aunque el centro del coche cambie de vía sobre el cebreado.

Los [ocho enlaces del tráfico](../core/valeriano-lanes.ts) usan curvas cúbicas tangentes a los carriles de acceso y al exterior de la glorieta. El avance se calcula por distancia recorrida. Para elegir la velocidad se estima la curvatura en 48 intervalos. El [cálculo de prioridad](../core/circle-gap.ts), compartido con la glorieta del Doctor Manuel Paradas Fariñós, mide la separación sobre el arco y reserva espacio antes de que el coche entre en el carril exterior. En los accesos cortos a Valeriano, el conductor consulta esa reserva desde el tramo anterior.

### Encuentro del jugador con una incorporación

En [Valeriano](../core/valeriano-lanes.ts), una entrada muy corta deja poco margen de frenada. Al cambiar de carril, el segmento que el mapa asigna al conductor puede alternar entre el acceso y el anillo. La cesión al jugador ahora usa directamente la posición sobre el anillo entre 20,4 m y el borde exterior. La comprobación de nivel sigue activa. La cola consulta la misma reserva desde la arista anterior.

Se expresa la distancia angular y la velocidad del conductor sobre el radio de 27,429 m. Se toma como horizonte la longitud del tramo común dividida por la velocidad de referencia del ramal, más 2,25 s en seco o 2,70 s en mojado. La reserva suma la longitud común, 8 m y el avance estimado en ese tiempo, con un mínimo de 21 m. La reserva termina cuando el jugador rebasa la unión en 8 m. Un turismo que ya ha rebasado la espera en más de 1,7 m continúa con el seguimiento del vehículo precedente.

Para los coches que ya circulan se proyectan sobre el radio las velocidades longitudinal y transversal reales del jugador. Si el desplazamiento radial sostenido durante 1,65 s reduce la separación entre carriles a 3,15 m o menos, el [planificador](../core/valeriano-orbit.ts) considera al jugador al buscar hueco y al seguir al coche que le precede. Así distingue un giro hacia el otro carril de una corrección compensada por deriva lateral.

Una vez detenido el coche, las velocidades dejan de describir la zona que sigue ocupando. Entre los radios de 23 y 27,429 m, si el morro apunta hacia el otro carril y el coseno del ángulo con la tangente supera 0,7, se añade al margen de 3,15 m la proyección radial de 2,4 m de carrocería. Se aplica al seguimiento y a la búsqueda de hueco. La orientación del vehículo cuenta aunque el jugador deje de girar el volante. Los 2,4 m son una aproximación común a las doce carrocerías. En el [ensayo](../tools/valeriano-stop.mjs), la separación entre vehículos sí se mide con el contorno de cada modelo.

### Medianeras en la curva de la plaza

El [levantamiento de los bloques](palmas.md#edificios-y-patios-de-valeriano-garcía-vilela) divide 843 lados en 1.485 tramos. En cada tramo se proyectan cinco puntos a 32 cm hacia el exterior. Se toma la segunda mayor altura vecina en plantas para descartar un contacto aislado. Las aperturas empiezan por encima de esa cota. Se conservan las fachadas específicas de Pintor Felo Monzón y Fondos del Segura en sus alineaciones. El detalle alto incorpora antepechos, vuelos, cristales con profundidad aparente y remates en las azoteas. El bajo conserva la silueta, las divisiones de planta, las ventanas y los patios.

### Cambios de carril y vuelta adicional

El [planificador de Valeriano](../core/valeriano-orbit.ts) recorre las veinte aristas del anillo desde la entrada y ordena las cuatro salidas del grafo. Cada coche sortea su destino una sola vez. Los pesos del 27, 40, 24 y 9 % son hipótesis de simulación. Se mantienen por fuera los recorridos cortos. Para la tercera y la cuarta salida se admite usar el interior si hay al menos 97 m de arco disponible. Siete de los dieciséis movimientos cumplen ese criterio.

La distancia de referencia sigue el carril de radio 27,429 m incluso durante el giro por el de 23 m. Para pasar de un radio a otro se interpola sobre 32 m de arco con el polinomio `10t³ − 15t⁴ + 6t⁵`. La primera y segunda derivadas se anulan en ambos extremos. La orientación sigue la tangente de la espiral. El avance físico por unidad de referencia es `√((r / 27,429)² + (dr/ds)²)`. Se evalúa en el punto medio del paso para evitar cambios artificiales de velocidad entre carriles. El [movimiento de las ruedas y de la carrocería](../core/traffic-ride.ts) se calcula sobre la trayectoria resultante.

Tras 8 m se comprueba el hueco interior. Si está ocupado, el turismo sigue por fuera. Para regresar al carril exterior se enciende el intermitente a 60 m de la salida y se busca hueco entre 53 y 42 m antes del enlace. Se usa la velocidad proyectada de los vehículos que van delante y detrás, incluido el jugador, y se reserva más espacio ante una guagua. El cambio ocupa los dos carriles. Si se agota el margen se añade una circunferencia al destino y el coche vuelve a intentarlo en la vuelta siguiente. No hay un límite artificial de vueltas.

El [tráfico](../core/traffic.ts) anticipa la velocidad de cada enlace. En el anillo el límite del controlador baja de 5,5 a 4,7 m/s con lluvia. Los turismos ambientales siguen guías con límites de frenada y aceleración. El vehículo del jugador mantiene la dinámica completa por rueda. Los ensayos de [circulación y control de dirección](pruebas.md#dos-carriles-en-valeriano-garcía-vilela) separan los dos modelos.

El [material de la glorieta](../apps/web/valeriano.ts) proyecta dos huellas sobre el asfalto a lo largo de los ocho enlaces y las ocho transiciones entre carriles. Reutiliza el segundo canal de la textura local de la avenida en el interior de la plaza. La [respuesta al desgaste](../apps/web/pavement.ts) afecta al color, la pintura y el aspecto en mojado. La huella visual representa un desgaste acumulado hipotético. El contacto con la pintura se calcula mediante las mismas líneas geométricas que forman el dibujo.

### Ajuste de los accesos oeste, sur y este

En los brazos oeste, sur y este se añadieron tres perfiles de 96 muestras a 55, 63 y 71 m de radio. El radio de referencia del extremo exterior es 63 m. La diferencia de altura entre los otros dos perfiles dividida por 16 aproxima allí la pendiente radial. Un polinomio cúbico de Hermite la enlaza con la caída del anillo a 31 m. Entre 55 y 71 m el modelo recupera progresivamente el terreno local. El peso angular conserva el perfil del paseo al norte. Esta transición reduce el cambio brusco de pendiente al cruzar el paso. La altura absoluta y la pendiente siguen pendientes de medición sobre el terreno.

El [modelo de calzada y mediana](../core/radiales.ts) usa una dirección común desde el anillo hacia cada brazo. El lado de entrada tiene coordenada transversal negativa. La [malla](../apps/web/radiales.ts) une el borde circular con los dos bordillos exteriores. Cada refugio empieza en una punta y se ensancha hasta llegar al paso. De 63 a 82 m se recupera la anchura del grafo. En el oeste faltan datos de carriles en las vías de enlace y se mantiene el estrechamiento al salir del tramo detallado. Los recorridos de los coches se ajustan a los mismos ejes sin sustituir las aristas.

La máscara del asfalto y la huella de cada neumático comparten los trazos. Al pasar por un rebaje el apoyo cambia de asfalto a baldosa sobre el ancho de la huella. El escalón simulado baja de 145 a 21 mm y el contacto rígido lateral queda desactivado donde el labio mide 72 mm o menos. La [ruta peatonal](../core/avenue-crossings.ts) enlaza los dos pasos con una travesía de la isleta. La solicitud de paso se activa para cada sentido por separado y el peatón espera a que se despeje la segunda calzada.

## Alumbrado de las calles

El [constructor de geometría](../apps/web/world.ts) distingue la pintura, las ópticas exteriores y las luces de túnel mediante una etiqueta por triángulo. Se añade al color durante la construcción y se transporta como 0, 2 o 4 sumados al rojo lineal. Se recupera en el sombreador de vértices antes de interpolar el color. Así dos objetos del mismo tono pueden responder de forma distinta al reloj. En el [modelo de farola](../apps/web/street-pole.ts) los dos difusores comparten una fuente bajo la carcasa. La base, la tapa de registro, el fuste octogonal y los cinco tramos del codo parten de una sola cota.

El [alumbrado](../apps/web/street-lighting.ts) pasa de apagado a plena potencia entre +5° y −3° de altura solar. El mismo factor controla los difusores, el baño de luz de la calle y los [focos próximos](../apps/web/night.ts) que afectan también a vehículos y peatones. Estos últimos se limitan a uno, tres o cinco según calidad. La GC-23 conserva luces de túnel independientes. Algunas instalaciones y monumentos tienen iluminación propia.

Al encenderse, al cambiar de sector de 160 m o al cargar o retirar farolas, se indexan los puntos de luz en 100 × 100 celdas de 8 m. Una textura común guarda el inicio y tamaño de cada lista y las posiciones y alturas de sus fuentes. Cada haz puede alcanzar celdas de sectores contiguos. El sombreador evalúa como máximo ocho por celda mediante ocho bloques condicionales. Si coinciden más, se prioriza la menor distancia al centro de la celda dividida por la altura de montaje. El [recorrido de cámaras](../tools/park-front.mjs) cuenta las celdas que exceden ese límite.

Para cada superficie se pondera el ángulo de incidencia, el cono y la distancia al cuadrado. El radio termina a dos veces la altura estimada sobre el firme. El flujo se desvanece entre 0,85 y 3 m por debajo de esa cota, para limitar la luz que recibe la calle inferior de Alférez. En el asfalto mojado se añade un brillo según la normal, el ángulo de observación, el grano y la película de agua. Es una aproximación. Dos luminarias a distintas alturas pueden interferir y no se calculan sombras individuales de los objetos ante cada farola.

## Frenada y apoyos de las guaguas

Las líneas 26 y 35 conservan su [trayectoria guiada](../core/transit.ts). El autobús de 10,40 m lee cuatro alturas con batalla de 5,20 m y vía de 2,04 m. Se estiman 27,5 cm de ancho efectivo de contacto y 1,18 m de altura del centro de gravedad. El [modelo de tráfico](../core/traffic-ride.ts) combina adherencia local, peralte, pendiente y aceleración lateral para calcular la reserva de frenada. Los límites de planificación son 1,55 m/s² en seco y 1,29 en lluvia. La reserva para una emergencia llega a 4,75 m/s² si hay adherencia suficiente.

En una parada prevista la distancia efectiva para calcular la desaceleración es el mayor de `0,75 × d` y `d − 0,105 m`, siendo `d` la distancia restante. Las dos expresiones coinciden a 42 cm del objetivo. En el último tramo, solicitar `v² / (1,5 × d)` lleva a una velocidad proporcional a `d^(2/3)`. Así se reduce la presión de freno hasta detenerse sin cortar de golpe la velocidad al llegar a la puerta. Ante una cola o un peatón tiene prioridad la detención a tiempo.

El [modelo visible](../apps/web/bus.ts) calcula el giro de los neumáticos interiores y exteriores con el recorrido y el cambio de rumbo, conserva la dirección al parar y suma el movimiento de suspensión a la inclinación del terreno. Se articula el descenso para el embarque por separado. Las repeticiones antiguas sin ángulos de rueda conservan el giro estimado por distancia recorrida. La guiñada sigue el trazado. Faltan una simulación del tren motriz y medidas de suspensión de la flota real.

## Apartarse en la lateral de Alférez

En la [recta](../core/alferez-terrace.ts) la coordenada longitudinal crece hacia el sur y la transversal hacia el muro. Dos desplazamientos de 17 m con pendiente y curvatura nulas en los extremos enlazan el carril de los accesos con el del centro. La trayectoria pasa de +0,196 m a −1,87 m respecto al eje del mapa y vuelve al terminar la fila larga. Los 86 trazos de [aparcamiento](palmas.md#aparcamiento-en-la-lateral-de-alférez) se comparten entre el dibujo y el cálculo de adherencia de los neumáticos.

Los seis rebajes de garaje bajan el bordillo de 144 a 27 mm en un frente de 3,44 m. A cada lado hay una transición de 81 cm. A 84 cm del borde se recupera la altura ordinaria de la acera. La malla y la superficie bajo la huella de cada neumático se calculan con el mismo perfil. Se apartó una rejilla que quedaba sobre la rampa. Los portones permanecen cerrados.

El [control del encuentro](../core/terrace-meeting.ts) comprueba el tramo, el lado, la distancia y la orientación del jugador. También se aplica al tráfico normal que ya se encuentra en la lateral. Se conservan las reservas de acceso en las dos bocas.

* Los dos huecos quedan entre los centros de los aparcados en los metros 50 y 81, y 95 y 126. El vehículo busca un punto de espera a 3 m del centro del hueco en su sentido de marcha. Necesita entre 18,5 y 37 m de aproximación y 6 m adicionales hasta el jugador.
* El eje trasero describe un desplazamiento lateral de 2,50 m durante 18,5 m de entrada. La salida ocupa 19 m. Para una fracción de recorrido `t` la curva de entrada es `1 − (1 − t)⁴ (1 + 4t + 10t²)`. Su derivada determina el rumbo. Se proyecta media batalla para obtener la posición central y se usa la componente longitudinal de la velocidad para avanzar por la recta del grafo.
* El tráfico limita la entrada a 3,35 m/s en seco y 2,95 m/s en mojado. Se integra la orden de detenerse con el frenado habitual. El intermitente indica el desplazamiento y se apaga durante la espera. Si el jugador permanece a su altura, el coche sigue detenido. En el cruce normal, cuando el jugador ha pasado más de 7,5 m, el otro coche señaliza durante un segundo antes de reincorporarse. También se comprueba si el jugador abandona la lateral o se aleja.
### Cómo se aparta el coche marcha atrás

Si el hueco de delante ya queda demasiado cerca, el [tráfico](../core/traffic.ts) reserva espacio adicional para el jugador que aún avanza. En la recta se puede iniciar la retirada una vez parado el coche, con el jugador de frente a entre 4 y 8 m entre centros, a menos de 0,25 m/s y a menos de 95 cm del eje de paso. El punto de espera tiene que quedar entre 10 m antes y 6 m después del centro de uno de los dos huecos, según el sentido de marcha.

El coche reserva la franja por la que va a pasar, con margen para los voladizos. Si el jugador se retira antes de que el coche empiece a retroceder, el plan puede cancelarse. Si la franja vuelve a ocuparse, el coche frena y reinicia la cuenta. Con la franja libre se encienden los pilotos blancos al cabo de medio segundo y el coche empieza a retroceder un segundo después.

El [eje trasero](../core/terrace-meeting.ts) se desplaza 2,50 m de lado en 14,50 m longitudinales. Si `t` crece de 0 en el hueco a 1 en la recta, la ordenada es `−1,87 + 2,50 (1 − t)³ (1 + 3t − 10t³ + 16t⁴)` en metros. Su derivada fija el rumbo. La curva limita el barrido del morro hacia la acera de los garajes. Al retroceder se invierte la contribución de la pendiente al [frenado](../core/traffic-ride.ts) y se conserva el signo de la velocidad en la rotación de las ruedas. El límite es de 1,45 m/s en seco y de 1,24 m/s en mojado. Una vez que el jugador ha pasado y hay espacio, el vehículo vuelve por la misma curva de frente a un máximo de 2,40 y 2,10 m/s respectivamente.

Los [pilotos](../apps/web/car.ts) se orientan con la carrocería. Un [foco trasero](../apps/web/night.ts) del coche propio proyecta luz roja o blanca en función de la maniobra. En calidad media y alta, el tráfico comparte otro foco nocturno entre los coches situados a menos de 29 m. Se da preferencia al que retrocede y, en su defecto, al más cercano que frena. Se guarda la marcha atrás de los agentes en la repetición.

El cálculo sirve para esta recta y los dos huecos modelados. Si el giro hacia delante ya ha comenzado o falta espacio detrás, aún puede quedar bloqueado el paso.

## Actualización de los retrovisores

Cada pasada de un espejo vuelve a dibujar el entorno. En cabina se llegaron a enviar tres vistas adicionales en un mismo fotograma aunque el cristal derecho quedara fuera de la pantalla. El [planificador de los espejos](../apps/web/mirror.ts) toma los límites de las tres mallas en coordenadas de la cabina, incluidos los soportes inclinados de las puertas. Los contrasta con los seis planos de la cámara después de colocar el asiento, mover la cabeza y aplicar el aumento de la mirada lateral.

Al preparar las cámaras se dibujan las tres vistas. Al conducir se omiten los cristales completamente fuera del encuadre. Cuando uno vuelve a entrar, se actualiza en ese fotograma. Si coinciden varios, se adelanta parte de las siguientes actualizaciones para repartirlas entre fotogramas. Los plazos siguen siendo de 60 ms en calidad media y alta y de 125 ms en baja, con la espera adicional hasta el primer fotograma disponible. Se mantienen las resoluciones de las tres texturas y la geometría del reflejo.

## Ventanas y siluetas a distancia

Las [fachadas](../apps/web/world.ts) y el [horizonte](../apps/web/skyline.ts) consultan la [cobertura por muestra](../apps/web/distance-coverage.ts) al dibujar cada vista. En un búfer con varias muestras por píxel, la transición entre distancias utiliza `alphaToCoverage`. En retrovisores, reflejos y demás destinos con una sola muestra se descartan píxeles completos y se conserva la opacidad de los restantes. Así, una pasada por el espejo no altera la siguiente vista de cabina.

Cada lateral del [horizonte](../apps/web/skyline.ts) utiliza cuatro vértices. La longitud arranca en cero en cada esquina y la altura se mide desde la cubierta. La triangulación del techo recupera el primer vértice de cada grupo, incluidos los patios. Así se puede ajustar un número entero de huecos por pared sin estirar la textura a través del ángulo. En comparación con la versión anterior, cada lateral añade dos posiciones y pasa de cuatro a dieciséis valores de fachada.

El [material de las fachadas lejanas](../apps/web/distant-walls.ts) estima con `fwidth` el tamaño del píxel. Para integrar cada hueco periódico evalúa una primitiva en los dos bordes del píxel, por separado en horizontal y vertical. Al alejar la cámara, la fracción de vidrio converge al 30,3 % y la de luces nocturnas al 25,3 %. Las persianas, los balcones, la luz interior y el reparto de ventanas son elecciones gráficas comunes a la isla. El modelo no identifica la ocupación de viviendas individuales.

## Frenada en el extremo norte de Alférez

La [geometría](../core/alferez-norte.ts), el detector de la práctica y el tráfico utilizan la misma [recta ajustada](../core/norte-frame.ts). El STOP se orienta hacia el conductor que sale por el enlace 188669. La normal a la raya queda oblicua al avance. Se parte del centro de la carrocería, que puede estar desplazado respecto al centro de masas. A su distancia perpendicular se le restan media anchura de la raya y las proyecciones de la semilongitud y la semianchura del coche. El resultado mide el espacio libre de la primera esquina que cruza.

* En [conducción libre](../apps/web/drive.ts) se evalúa el paso a 10 Hz. Se reconoce la detención por debajo de 0,5 km/h en los últimos 1,66 m antes de la pintura. Cruzar a más de 3 km/h sin esa detención genera una sola incidencia. Volver a alejarse más de 2,15 m o salir de la aproximación reinicia la evaluación.
* El [tráfico](../core/traffic.ts) anticipa la frenada desde el enlace anterior. Su objetivo es dejar unos 66 cm hasta la pintura. El margen normal se convierte en distancia de frenada con una proyección estimada de 0,55 en la curva. El tiempo de espera del modelo es de 1,5 s. La aceptación de hueco depende del tráfico de la vía principal.
* El paso utiliza las franjas extremas y el desplazamiento del nodo para calcular una espera distinta por sentido. El [peatón](../core/school-crossings.ts) comprueba las dos direcciones y espera si el vehículo ya está demasiado cerca para parar. Para evitar bloquear el paso en cola se reserva espacio para el frontal completo.
* En las tres mallas de asfalto se reutilizan los vértices de las costuras con el tramo de las palmeras y la calle lateral. Los rebajes se aplican al apoyo de las ruedas. El [paseo superior](../apps/web/alferez-norte.ts) utiliza la distancia sobre la polilínea y la bisectriz de los giros. Se interpolan las cotas entre la entrada, el cambio de sentido y la salida con ayuda del [modelo del terreno](../core/alferez-terrace.ts). La calzada queda fuera de esa corrección.

Para repetir las comprobaciones prepara el mapa y las tres imágenes `saramago.jpg`, `saramago21.jpg` y `saramago18.jpg` en `.cache` según [el manifiesto](../geo/north.json). Las pruebas de navegador requieren el servidor de desarrollo en el puerto 5173.

```sh
.venv/bin/python geo/alferez_norte.py
node --import tsx --test tests/alferez-norte.test.ts
node --import tsx tools/alferez-mouth-drive.mjs --north
node --import tsx tools/pirez-rise-traffic.mjs --north
node --import tsx tools/terrace-traffic.mjs
for mode in "" "--rain" "--night" "--low"
do
  node tools/park-front.mjs --saramago $mode
done
for start in --north --north-up --north-down
do
  node tools/browsers.mjs http://127.0.0.1:5173/ --water "$start"
  node tools/streaming.mjs http://127.0.0.1:5173/ "" "$start"
done
npm run build
node tools/benchmark-desktop.mjs --north
```

## Unión de la lateral de Alférez con La Feria

La [sección compartida](../core/mouth-frame.ts) une tres mallas. En los primeros metros las dos calles tienen bordes independientes. Las dos caras de la isleta convergen en un único vértice. Al sur se reutiliza el primer corte oblicuo de la intersección con La Feria. Así se evita que la acera de una calle atraviese el aparcamiento de la otra. Se reparten los 33 trazos de aparcamiento entre los dos materiales y se suma la huella parcial de las dos zonas al cruzar el límite. El [jardín](../apps/web/streets.ts) se subdivide hasta que cada lado mide menos de 1,6 m. Sus vértices intermedios siguen la rasante bajo la vegetación.

La [formación de la calzada](../core/pirez-fork.ts) adelanta el cambio de peralte y suaviza la banda oriental mediante un perfil cúbico entre las estaciones 33 y 53 m. La aportación se reduce hasta desaparecer antes del área central de La Feria. El desplazamiento del carril lateral se ajustó en un máximo de 36 cm para mantener la separación con las plazas sin tocar la isleta.

El eje recto de la lateral cruza el carril de bajada. La búsqueda anterior podía cambiar de calle durante unos centímetros al circular de frente. El [seguimiento del giro](../core/terrace-traffic.ts) compara el rumbo y la distancia al arco de los agentes de tráfico. Proyecta dos veces la posición sobre su tangente y conserva el segmento previo en caso de empate dentro del arco. No se modifican los identificadores del grafo.

El recorrido automático en cabina acelera y frena en línea recta. En la lateral frena antes de llegar al primer vehículo aparcado. El ensayo del giro completo aplica también la dirección. La prueba contra la web pública requiere que la compilación local y la desplegada coincidan.

Con el mapa preparado y las ortofotos `saramago21.jpg`, `saramago18.jpg` y `saramago.jpg` en `.cache`, se puede reconstruir el análisis. Las comprobaciones del navegador usan el servidor de desarrollo en el puerto 5173.

```sh
.venv/bin/python geo/alferez_mouth.py
node --import tsx --test tests/alferez-mouth.test.ts
node --import tsx tools/alferez-mouth-drive.mjs
node --import tsx tools/terrace-traffic.mjs
for mode in "" "--rain" "--night" "--low"
do
  node tools/park-front.mjs --saramago $mode
  node tools/park-front.mjs --alferez $mode
done
for start in --mouth --mouth-up --mouth-down
do
  node tools/browsers.mjs http://127.0.0.1:5173/ --water "$start"
done
npm run build
node tools/benchmark-desktop.mjs --mouth
for start in --mouth --mouth-up --mouth-down
do
  node tools/streaming.mjs https://ale-newport.github.io/JustDrive/ "$(basename dist/assets/index-*.js .js)" "$start"
done
```

## Peatones y rasantes en el paseo de Siete Palmas

La [superficie de Pintor Felo Monzón](../core/paseo.ts) parte de dos perfiles de la red, a 11,46 m al oeste y 12,36 m al este del eje del paseo. Cada perfil toma una muestra cada dos metros. El filtro simétrico de pesos 1, 4, 6, 4, 1 conserva las rampas de pendiente constante y amortigua los cambios de plano del terreno. Se calcula una derivada centrada para cada muestra interior y se interpola con curvas cúbicas de Hermite.

Ambas calzadas tienen una caída estimada del 1,3 % hacia el exterior. Entre los seis metros a cada lado del eje se unen alturas y pendientes bajo la mediana. En los extremos se recupera progresivamente el relieve anterior. El perfil se conserva en memoria para cada red. La malla de la calle, los cuatro neumáticos y el apoyo de los coches estacionados consultan la misma función de altura. La rugosidad de las rejillas y el contacto parcial con la pintura se siguen evaluando por separado.

![Dos calzadas y el tramo central de la avenida con tráfico](media/paseo-vista.jpg)

Cada calzada proyecta su borde interior sobre la [misma retícula de pavimento](../apps/web/paseo.ts). En el lado oeste, la anchura disponible en los pasos es de unos 2,14 a 2,25 m. La rampa termina a 2,10 m del bordillo. En el lado este y las aceras exteriores termina a 2,66 m. La animación de los pies usa la altura de ese perfil y la distancia recorrida, incluida la travesía entre las dos calzadas.

Con tráfico activo, [once peatones](../core/paseo-walk.ts) circulan por la derecha a un máximo de 1,24 m/s. Dos rectas de 303 m y dos medias vueltas de 92 cm de radio forman un recorrido cerrado. Cada peatón estima la distancia libre al que le precede y comprueba la trayectoria de quien atraviesa el paseo. Si los dos van a coincidir, frena y después recupera el paso. La densidad y los tiempos son parámetros de simulación. La población se vuelve a crear al regresar a la zona.

El [modelo de peatón](../apps/web/pedestrian.ts) combina una malla de ropa con piezas articuladas. El torso gira con la zancada y la mirada cambia durante la espera. Cada caminante del paseo conserva su vestuario aunque cambie la lista de personas visibles. Los detalles de la cara y de las correas se dibujan a menos de 26 m de la posición del jugador. La [comprobación de apoyos y cruces](pruebas.md#pruebas-del-paseo-de-siete-palmas) incluye cambios de carril y frenadas.

## Unión de los carriles de Germán Pirez y Alférez

En la confluencia, un coche que seguía por Alférez aparecía momentáneamente en Germán Pirez. El eje más próximo pasaba a ser el del ramal, aunque el coche no hubiera cambiado de carril. El [seguimiento](../core/network.ts) compara ahora la distancia y la orientación respecto a cada [trayectoria](../core/pirez-fork.ts). Conserva la aproximación anterior mientras ambas tangentes coinciden y sigue el carril de salida en cuanto se separan. La búsqueda inicial de un punto de partida mantiene el criterio general.

Las dos curvas de Germán Pirez enlazan con los carriles desplazados de Alférez. Se integra la distancia recorrida en cada curva para que la velocidad no dependa de la separación entre nodos. En el otro extremo se interpola la unión con el enlace siguiente para corregir un salto de 24,8 mm y 0,91 grados. El [firme](../apps/web/pirez-street.ts) comparte vértices con las aceras de los dos brazos. Las dos caras de la punta comparten borde y trasdós, y la zona ajardinada queda fuera de la calzada.

![La punta de la isleta entre los dos pasos](media/confluencia-jardin.jpg)

En la rasante se muestrean cuatro perfiles longitudinales cada dos metros. El central mantiene una caída transversal del 1,3 %. Los otros tres, a 7,15, 8,15 y 9,15 m hacia el oeste, fijan la cota y la inclinación junto a la incorporación. Una interpolación de Hermite enlaza los perfiles mientras la vía inferior sube. Se atenúa la corrección antes de la lateral y de las calzadas contiguas. Los parámetros se ajustaron sobre el terreno digital. Faltan cotas de campo.

El [tráfico](../core/traffic.ts) calcula el hueco disponible hasta el borde próximo de la barra con la longitud de cada vehículo. El tiempo de espera empieza al bajar de 0,06 m/s cerca de la marca. Se exigen 1,45 s y espacio libre para arrancar. Se consideran el jugador y los vehículos que llegan por el carril de Alférez, con un mínimo de 14 m de anticipación y un margen de 11 m después de la incorporación. Los conductores automáticos evitan cruzar el cebreado en sentido contrario. El enrutador conserva las conexiones originales.

En La Feria, el [control de prioridad](../core/alferez-lanes.ts) amplía la anticipación al girar desde el oeste hacia el paso norte. La [guagua](../core/transit.ts) proyecta la longitud y la anchura del vehículo oblicuo sobre su eje transversal antes de descartar un posible obstáculo. Así tiene en cuenta el extremo trasero de un coche que aún ocupa su trayectoria.

## Dos niveles de circulación en Alférez

La calzada de [las palmeras](../core/palm-crossing.ts) y la [lateral de las viviendas](../core/alferez-terrace.ts) discurren a unos once metros entre ejes. Una pendiente única cruzaba la acera y levantaba las ruedas de la calle superior. En el enlace 188669 se alcanzaban los tres topes del plano de contacto, un 32 % de pendiente, un 10 % de inclinación transversal y 45 mm de alabeo. Esto también impedía estimar el efecto de los neumáticos al girar.

Se muestrea el terreno cada dos metros sobre dos ejes. Se aplica un filtro simétrico con pesos 1, 4, 6, 4 y 1 y se interpolan las cotas y las tangentes con cúbicas de Hermite. Se unen los perfiles en las dos bocas de la lateral. Se estima un bombeo transversal del 1,6 %. El cambio de nivel se concentra detrás del muro, entre ambas aceras. El terreno gráfico grueso desciende bajo el muro para que sus triángulos no crucen la calzada. En el modelo la lateral queda unos 4,42 m por encima del eje del paso de Alférez. Se requiere medición de campo para validar esta separación.

La [malla del muro](../apps/web/alferez-terrace.ts) sigue el borde alto y alcanza la acera inferior con una segunda banda de vértices. Cada tramo tiene un polígono de colisión que incluye el pretil. Las entradas a las viviendas escalonan sus zócalos con el firme. El pavimento y los apoyos usan las mismas coordenadas para la pintura y los imbornales. En la primera prueba el rebaje de la acera inferior añadía hasta 20 mm de elevación a una de las veinte rejillas nuevas. Ahora su influencia termina al fondo de la propia acera.

![La vía de servicio sobre la calzada y las viviendas junto al muro](media/palmeras-lateral.jpg)

El [tráfico de la lateral](../core/terrace-traffic.ts) usa los seis enlaces del grafo. En las dos bocas se interpolan las posiciones y tangentes de los carriles desde siete metros antes hasta siete metros después de la unión. Si un vehículo ya ha elegido la vía estrecha, el siguiente coche generado sigue por la principal. También lo hace si el conductor ocupa la lateral. Para girar a la izquierda se comprueba la llegada de vehículos por el carril opuesto. Al salir se anticipan hasta dos segmentos para dejar libre la confluencia. Son decisiones de la simulación. El mapa mantiene accesibles ambos sentidos. Si el jugador entra en sentido contrario, el tráfico puede [apartarse en un hueco libre](#apartarse-en-la-lateral-de-alférez) si dispone de espacio para iniciar la maniobra.

Un [único peatón](../core/school-crossings.ts) pasa de Germán Pirez a Alférez o vuelve por el mismo camino. Tras la primera acera libera la calzada y tarda 9,76 s en recorrer el [enlace a pie](../core/palm-steps.ts). El desnivel simulado de 1,98 m se divide en quince contrahuellas de 13,2 cm con una huella central de unos 28 cm. El pie de apoyo se fija al escalón mientras el otro avanza. Al llegar a la segunda acera se comprueba de nuevo el tráfico antes de cruzar.

## Rasante compartida junto a Alférez

La [subida de Germán Pirez](../core/pirez-rise.ts) enlaza con la [curva del aparcamiento](../core/pirez-court.ts) en posición y rumbo. Se usan coordenadas y tangentes de Hermite para que el modelo de tráfico pueda medir la distancia de cada carril por separado. El centro del paso se sitúa aproximadamente un metro después del nodo de la red. Cada línea de detención conserva su propia distancia a ese nodo.

El primer ajuste de altura actuaba con un radio fijo. Al acercarse las calles, el firme de Germán Pirez arrastraba hacia abajo la cota de las ruedas izquierdas de los coches de Alférez. Se reconstruyeron dos perfiles a partir de la explanación previa, muestreada cada dos metros. En la calzada inferior se aplican los pesos 1, 4, 6, 4 y 1 divididos entre 16, con pendiente por diferencia centrada. Entre las estaciones 76 y 124 se une la última muestra filtrada al plano de Alférez igualando la cota y su derivada. La transición transversal se estrecha al cerrarse la isleta. A partir de la estación 124 ambas calzadas comparten superficie.

La solución mantiene el apoyo al cambiar de segmento. Al recorrer el eje en mil pasos se observa una diferencia máxima de 1,48 m entre la rasante y la consulta directa del terreno. El perfil es una estimación de la calzada sobre una ladera. La pendiente local calculada a partir de los apoyos llega al 17,1 %. Falta medir la calle y comprobar el encuentro final con Alférez.

Las [aceras](../apps/web/pirez-street.ts) y el cálculo de las ruedas usan el mismo contorno. Cada rebaje desciende a 22 mm. El apoyo varía al cruzar el borde según la anchura y el giro de la rueda. Los ocho sumideros comparten sus extremos con la máscara de metal del asfalto. Los [muros, las palmeras y las pistas](../apps/web/pirez-rise.ts) se cargan por sectores. En las pistas el material combina juntas, zonas descoloridas y pérdida de pintura a partir de las coordenadas del suelo. La versión de detalle alto separa las hojas de cada palma.

Cuando el [peatón](../core/school-crossings.ts) se acerca a la calzada, el [tráfico](../core/traffic.ts) mide el espacio desde el frontal de cada coche hasta su barra, incluso si queda un segmento corto por recorrer antes del paso. El margen para detenerse depende de la velocidad, el intervalo de cálculo y la deceleración disponible según la carga, la pendiente y el agarre. Si ya no hay distancia para parar y el peatón sigue esperando, el coche puede despejar el paso. La decisión se mantiene al cambiar de segmento. En cuanto el peatón comienza a cruzar, los dos sentidos tienen que ceder hasta que llegue a la otra acera.

## Rasante y frenada en la curva de Germán Pirez

El [perfil de la calle](../core/pirez-court.ts) recorre 97,12 m desde el enlace con el paso hasta la subida. Las aceras se ajustan por separado y los extremos de cada subdivisión se copian literalmente. En la primera versión un error de redondeo en la última abscisa del lado oeste eliminaba un corte. El motor acababa uniendo dos extremos por encima de la entrada al aparcamiento. Ahora la boca queda abierta entre los metros 0,46 y 16,05, con 23 divisiones compartidas por [la malla de la calzada y la del acceso](../apps/web/pirez-court.ts). Se omite la superficie genérica de la misma parcela para evitar superponer dos asfaltos.

Los seis contornos generan 399 tramos de bordillo. La pintura y las seis rejillas intervienen en el apoyo de cada neumático, incluida la fracción de goma que queda fuera de una raya al atravesarla en diagonal. Las rejillas se modelan con un desnivel de 8 mm y el bordillo con 14,4 cm. El buscador de calle amplía su radio a 46 m dentro del recinto para que se pueda llegar al fondo. La excepción de circulación fuera de la calzada solo se admite sobre el área de maniobra asociada a Germán Pirez. Los coches aparcados y el cerramiento conservan sus colisiones.

En la curva, la interpolación directa de la ladera descargaba casi por completo una rueda. Se toma una cota del terreno cada dos metros sobre el eje común y se filtra con pesos 1, 4, 6, 4 y 1 divididos entre 16. Entre muestras se interpola con la altura y la pendiente centrada. Se aplica una caída transversal del 1,6 % y se vuelve gradualmente al relieve exterior entre los 3,8 y 8,6 m de distancia al eje. El recinto toma su altura de la zona central del pasillo, con un 0,6 % de caída longitudinal y una ligera concavidad transversal. Estas pendientes son estimaciones que requieren contraste topográfico.

El [perfil de velocidad del tráfico](../core/court-speed.ts) mide cada carril por separado con muestras espaciadas unos 16 cm. Guarda la distancia acumulada y permite recuperar la posición en el segmento de la red. Así el [avance de los turismos](../core/traffic.ts) consume la distancia recorrida en el exterior de la curva y traslada al siguiente segmento la que sobra al cruzar el nodo. En nueve segmentos por sentido, incluida la subida a Alférez, se estima la curvatura por variación del rumbo. Se calcula un objetivo de aceleración lateral de 2,35 m/s² en seco y de 1,76 m/s² con lluvia. Una pasada desde la salida hasta la entrada reduce la velocidad con antelación aplicando `v² ≤ v_siguiente² + 2 a Δs`, con 1,95 y 1,60 m/s² de deceleración respectivamente. Cada agente se adapta además al tráfico que le precede. Este cálculo deja el control de los pedales y la dirección del jugador en sus manos.

## Aulaga y el ensanchamiento de Albahaca

En [el perfil de Aulaga](../core/aulaga.ts) el tramo nuevo va de 177,60 a 257,06 m sobre el eje del instituto. El [visor](../apps/web/pirez-street.ts) comparte 51 cortes con la embocadura de la vía lateral. Los dos perfiles exteriores se estrechan hasta una sección estimada de 3,90 m en la curva. Las tres polilíneas de acera aportan 276 tramos sólidos. El [talud oriental](../apps/web/aulaga-bank.ts) tiene 38 secciones de dos metros con colisión de carrocería. La explanación del [terreno](../core/formation.ts) se amplía hasta 9,78 m del eje cartográfico para evitar que la pendiente atraviese la acera.

En los márgenes de Aulaga se calcula la distancia firmada al segmento más próximo. La normal cambia con la curva. Su proyección sobre la huella, orientada según la dirección de la rueda, da la fracción de apoyo sobre grava. Esa fracción mezcla la adherencia y el desnivel local. En Albahaca se usa la misma geometría para pintar el cebreado y calcular su intersección con el neumático.

Los seis [movimientos de Aulaga](../core/pirez-lanes.ts) tienen una reserva de paso independiente de la de Germán Pirez. Los vehículos que ya han cruzado y pasan a la segunda intersección cambian de reserva a 173 m del origen del instituto. Se conserva la distancia longitudinal en ese marco, con búsqueda en la curva de destino. Proyectar el centro del vehículo sobre el segmento de la red introducía un salto de hasta cuatro centímetros. En la cola se sigue midiendo la separación por distancia sobre la trayectoria al empezar a divergir los coches.

Con los recortes del [instituto](palmas.md#la-isleta-pintada-de-aulaga) en la caché y el mapa preparado se puede reproducir el análisis. Las capturas y la prueba de navegadores requieren el servidor de desarrollo en el puerto 5173. La prueba de Electron usa la compilación local.

```sh
.venv/bin/python geo/aulaga.py
node --import tsx --test tests/aulaga.test.ts
node --import tsx tools/aulaga-braking.mjs
for site in --aulaga --pirez
do
  for group in --single --queue
  do
    for weather in --dry --rain
    do
      node --import tsx tools/pirez-traffic.mjs "$site" "$group" "$weather"
      node --import tsx tools/pirez-traffic.mjs "$site" "$group" "$weather" --linked
    done
  done
done
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/park-front.mjs --saramago
node tools/park-front.mjs --saramago --low
node tools/park-front.mjs --saramago --rain
node tools/park-front.mjs --saramago --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --aulaga
npm run build
node tools/benchmark-desktop.mjs --aulaga
```

## Germán Pirez y las dos esquinas de Albahaca

La [sección del cruce](../core/pirez.ts) prolonga Albahaca desde los 148 hasta los 177,60 m en el eje del instituto. La rama hacia el este ocupa otros 23,38 m a partir del borde de la calzada. El perfil norte continúa hacia Aulaga y el este continúa por la curva del aparcamiento. Cada esquina une el asfalto mediante un abanico y redondea el bordillo con sus propios radios. Las siete polilíneas del [visor](../apps/web/pirez-street.ts) también definen los 146 tramos de contacto alto de los neumáticos. Los cerramientos del [recinto](../apps/web/pirez-lot.ts) se comprueban contra la carrocería.

Se proyecta la huella de cada rueda sobre 613 trazos y 68 rejillas en el conjunto de Albahaca, Aulaga, Germán Pirez y los accesos a Alférez. El paso transversal usa el mismo perfil de baldosa y rebaje que el del instituto. La contribución del rebaje al apoyo se atenúa entre los 2,54 y 5,60 m de profundidad para que el final de la acera no introduzca un escalón artificial bajo el eje trasero.

Las [seis trayectorias](../core/pirez-lanes.ts) se recorren por distancia sobre curvas cúbicas. Se ordenan los conflictos por aproximación, maniobra y distancia a la espera. Se anticipa el tráfico prioritario que alcanzaría esa posición en menos de 3,6 s y se proyecta el movimiento del jugador y de las guaguas durante cinco segundos. Una segunda entrada hacia el este espera si hay un coche entre la esquina y el paso. La petición del peatón sigue activa hasta que recorre los 8,74 m entre ambas aceras. Las velocidades, separaciones y los tiempos de decisión son parámetros del simulador.

Para reproducir el levantamiento se usan las tres imágenes del IES descritas en [las fuentes de Las Palmas](palmas.md#germán-pirez-y-el-ceda-de-albahaca). Las pruebas de navegador local usan el servidor de desarrollo.

```sh
.venv/bin/python geo/pirez.py
node --import tsx --test tests/{pirez,school-walk}.test.ts
node --import tsx tools/arena-braking.mjs --pirez
node --import tsx tools/arena-braking.mjs --pirez --forty
node --import tsx tools/arena-braking.mjs --pirez --bands
node --import tsx tools/central-ramp.mjs --pirez
node --import tsx tools/pirez-traffic.mjs
node --import tsx tools/pirez-traffic.mjs --rain
node --import tsx tools/pirez-traffic.mjs --queue
node --import tsx tools/pirez-traffic.mjs --queue --rain
node tools/park-front.mjs --saramago
node tools/park-front.mjs --saramago --low
node tools/park-front.mjs --saramago --rain
node tools/park-front.mjs --saramago --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --pirez
npm run build
node tools/benchmark-desktop.mjs --pirez
```

## Albahaca junto al IES José Saramago

El [análisis de tres vuelos](../geo/school_walk.py) usa el eje local de [la línea 35](../core/transit.json). La coordenada longitudinal aumenta desde Hoya hacia el norte y la transversal hacia el este. La anchura de las marcas se estima a media prominencia y sus extremos por el gradiente de brillo entre la franja y las dos zonas de asfalto vecinas. Los códigos de origen 0, 1, 2 y −1 corresponden a máxima actualidad, 2021, 2018 y estimación. Los campos de contraste histórico del paso siguen el orden 2021, 2018. Para los paños de la acera se toma 2021 de referencia y se compara con máxima actualidad y 2018.

La [malla](../apps/web/school-street.ts) comparte [166 trazos](../core/saramago.ts) con la vista de distrito y la cobertura de pintura bajo las ruedas. Las rejillas llevan índices posteriores a los de Alférez y Siete Palmas. La calzada reparte el ancho en diez partes. Al sur, seis llegan al vial de Hoya y cuatro enlazan con el acceso lateral. Los sectores recortan la superficie por tramos longitudinales. Para evitar saltos al acceso cuando su eje se acerca al carril general, el seguimiento de la vía ya recorrida penaliza 2,45 m la candidatura lateral durante la confluencia.

El borde baja de 144 a 22 mm a lo largo de 1,07 m. El paso a la baldosa resta 8 mm y la pendiente recupera la cota superior entre 0,84 y 2,54 m de profundidad. La huella efectiva sobre el metal de cada rejilla reduce el agarre y baja el apoyo hasta 8 mm. Son parámetros de simulación. El contacto continuo con el bordillo alto se limita al tramo recto entre −7,50 y 148 m.

En el arranque desde la parada 670 hacia La Ballena, el coche está a 78 cm de cambiar de sector. La [ventana inicial](../apps/web/sector-queue.ts) toma el sector situado 12 m por delante como centro. Se mantiene la cuadrícula de 3 × 3 o 5 × 5 y, por tanto, se conservan los obstáculos del sector inicial. Se descarta la previsión al cambiar de sector o alejarse 12 m, incluso si se retrocede. Se han añadido [pruebas](../tests/sector-queue.test.ts) de salida diagonal, marcha atrás y salto de posición.

Cada [peatón](../core/school-crossings.ts) espera al menos un segundo y comprueba la velocidad proyectada en ambos sentidos, la distancia de frenada y la ocupación del paso. Recorre 13,74 m a 1,31 m/s. La petición permanece hasta alcanzar la acera opuesta. Los turismos y las guaguas calculan la distancia de espera desde la barra del sentido correspondiente. La [práctica de la línea 35](../core/bus-lesson.ts) usa circulación preparada y mide el margen hasta el extremo de la primera franja que intersectaría la proyección longitudinal del paragolpes, incluyendo el giro del coche.

```sh
.venv/bin/python geo/school_walk.py
node --import tsx --test tests/{school-walk,transit,traffic,footprint}.test.ts
node --import tsx tools/arena-braking.mjs --saramago
node --import tsx tools/arena-braking.mjs --saramago --forty
node --import tsx tools/arena-braking.mjs --saramago --bands
node --import tsx tools/central-ramp.mjs --saramago
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node --import tsx tools/transit.mjs
node tools/park-front.mjs --saramago
node tools/park-front.mjs --saramago --low
node tools/park-front.mjs --saramago --rain
node tools/park-front.mjs --saramago --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --bus
npm run build
node tools/benchmark-desktop.mjs --saramago
node tools/benchmark-desktop.mjs --saramago --trace-frames --trace-programs
```

Las pruebas de navegador requieren el servidor local de desarrollo en el puerto 5173. [Resultados y límites](pruebas.md#albahaca-y-las-paradas-663-y-670).

## Pintor Felo Monzón junto a las paradas 637 y 700

El [extractor](../geo/avenue_walk.py) proyecta dos vuelos sobre cada eje local. Los máximos de intensidad de las franjas se comparan con los huecos a 50 cm. Para cada extremo se busca una transición a menos de 49 cm de la posición inicial. Un origen de −1 indica que se ha usado la mediana del grupo. En las bandas se estima el centro y el ancho mediante medianas de los perfiles aceptados. La búsqueda de los óvalos usa 80 puntos por elipse y dos controles a escalas 0,75 y 1,25. Las letras, el significado de las marcas y las cotas de los vados no se deducen de estas medidas.

La [calzada](../apps/web/avenue.ts) se divide en ocho partes a lo ancho. A lo largo se incorporan los dos extremos de cada paso, los cambios de pendiente y los dos bordes de la guía táctil. Los ejes de ambas calzadas comparten un origen para rasterizar la pintura sobre el asfalto a 20 texeles por metro. El [modelo de contacto](../core/avenue.ts) utiliza los segmentos originales en metros, el ángulo de la rueda y el área de apoyo según la carga. Los dos semáforos toman de la misma fuente la barra, su anchura y el eje peatonal. Se evita superponer las antiguas filas de puntos.

Los volúmenes de colisión se registran en el sector que construye cada poste. Se aproximan mediante cilindros verticales. Cada farola aporta un punto de luz al conjunto del que se eligen los focos próximos. La comprobación de Chrome recorre los sectores cargados para verificar los postes, los focos, la posición de las rejillas y la cobertura real de los triángulos. La [calibración de las copas](../geo/canopy.py) requiere las ortofotos y el paquete de detalle. Genera primero los pasos para excluir los accesos del muestreo de árboles. Tras regenerar las copas, actualiza el atlas de luz.

```sh
.venv/bin/python geo/avenue_walk.py
.venv/bin/python geo/canopy.py
node --import tsx tools/skylight.mjs
node --import tsx --test tests/{avenue,avenue-walk,footprint,signals}.test.ts
node --import tsx tools/arena-braking.mjs --avenue
node --import tsx tools/central-ramp.mjs --avenue
node --import tsx tools/signal-queues.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/park-front.mjs --avenue
node tools/park-front.mjs --avenue --low
node tools/park-front.mjs --avenue --rain
node tools/park-front.mjs --avenue --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --avenue
npm run build
node tools/benchmark-desktop.mjs --avenue
```

La [serie de pruebas](pruebas.md#las-paradas-637-y-700-en-siete-palmas) requiere el servidor local de Vite en el puerto 5173 para las capturas y navegadores. La prueba de Electron carga la compilación local.

## Pintor Felo Monzón y la glorieta de Siete Palmas

El [extractor](../geo/mall_walk.py) parte de los ocho centros de [mall.json](../core/mall.json). Compara las ortofotos de máxima actualidad y de 2021, conserva los extremos medidos o estimados y registra la procedencia de cada franja. El [modelo](../core/mall.ts) centra cada trayectoria peatonal entre la primera y la última franja y conserva la orientación de la fila. El paso, las líneas de detención, la ocupación de los coches y el perfil de la acera se proyectan sobre los cuatro ejes dirigidos.

La [glorieta](../apps/web/farinos.ts) comparte el corte transversal de cada calzada. En el primer ensayo faltaba asfalto bajo el centro de una franja. Una recta entre esquinas opuestas dejaba fuera parte de la fila al cambiar de rumbo. Cada acceso termina ahora en sus propias secciones de cinco paneles por semicalzada. Entre los dos bordes interiores se tiende una superficie continua bajo el refugio. En los cuatro extremos exteriores del conjunto la malla se enlaza con una sección completa del firme genérico.

El [material de la calle](../apps/web/street-mask.ts) rasteriza los trazos y el canal de desagüe sobre los propios triángulos del asfalto. Conserva una cuadrícula común de 20 texeles por metro y recorta la textura de cada sector a su geometría. La pintura de la glorieta y la avenida se combina una sola vez. Las 31 rejillas del cruce de Alférez y las 26 del frente comercial usan el mismo programa gráfico y dos intervalos de índices. Las alturas y los porcentajes de la huella se calculan en metros con la orientación de cada neumático, independientemente de la textura.

Para reproducir el análisis se necesitan las dos imágenes y el extracto fijados en los manifiestos del proyecto. Los comandos de generación actualizan los JSON derivados. Los demás comprueban frenada, suspensión, circulación, geometría y tiempos de fotograma.

```sh
.venv/bin/python geo/mall_walk.py
.venv/bin/python geo/farinos.py
node --import tsx --test tests/{mall,mall-walk,farinos,avenue}.test.ts
node --import tsx tools/arena-braking.mjs --mall
node --import tsx tools/central-ramp.mjs --mall
node --import tsx tools/mall-traffic.mjs
node --import tsx tools/mall-traffic.mjs --wet
node --import tsx tools/farinos-traffic.mjs
node --import tsx tools/transit-traffic.mjs
node tools/park-front.mjs --mall
node tools/park-front.mjs --mall --low
node tools/park-front.mjs --mall --rain
node tools/park-front.mjs --mall --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --mall
npm run build
node tools/benchmark-desktop.mjs --mall
node tools/benchmark-desktop.mjs --mall --trace-programs --trace-frames
```

En el límite sur del atlas de luz urbana hay sectores con sombra de arbolado calculada aparte. Para evitar dos enlaces de programas al iniciar la marcha, el material del suelo usa el mismo código dentro del atlas y en esa transición. Una variable uniforme indica si debe muestrear la sombra de las copas. La [prueba de programas](../tests/horizon.test.ts) compara ambas fuentes y sus claves de caché en suelo normal y pavimento con marcas, y comprueba la selección de textura.

Las vistas en Chrome y las pruebas de navegadores requieren el servidor de desarrollo. Consulta las [mediciones y limitaciones](pruebas.md#ocho-pasos-en-siete-palmas).

## Alférez y el cruce de La Feria

El [extractor](../geo/alferez_walk.py) usa los ejes de [alferez.json](../core/alferez.json) y los ficheros locales `alferez.jpg` y `alferez21.jpg` en `.cache`. La [lectura](../geo/central_walk.py) comprueba las sumas y las dimensiones a partir de [las peticiones WMS](../geo/north.json). Con los recursos de la red, el relieve y la capa de Las Palmas preparados, se puede repetir la serie desde la raíz.

```sh
.venv/bin/python geo/alferez_walk.py
GRADE_REPORT=1 node --import tsx --test tests/alferez.test.ts tests/alferez-walk.test.ts
node --import tsx tools/arena-braking.mjs --alferez
node --import tsx tools/central-ramp.mjs --alferez
node --import tsx tools/alferez-traffic.mjs
node --import tsx tools/alferez-traffic.mjs --wet
```

El [firme](../apps/web/alferez.ts) usa una textura RG8 por sector, recortada con un margen mínimo de un metro y origen entero a 20 muestras por metro. El rojo reúne la pintura y el verde mide la cercanía al bordillo en los últimos 72 cm. Los triángulos próximos a cada rejilla guardan su índice. El [material](../apps/web/pavement.ts) calcula el marco, los orificios y los tornillos en coordenadas métricas dentro del mismo triángulo. La textura del asfalto mantiene el grano fino cerca de la cámara. Al retirar un sector se libera su textura.

Las [huellas de neumático](../core/alferez.ts) se recortan contra la unión de los trazos. La cobertura de cada rejilla controla la pérdida de agarre y una depresión simulada de hasta 8 mm. La acera baja de 147 a 24 mm en cada rebaje. Tras el borde hay una franja a 12 mm y una pendiente hasta 138 mm. La altura de apoyo suaviza los cambios de pendiente. Al converger las normales en las esquinas se mide la distancia al conjunto del borde bajo para conservar el apoyo de la rueda trasera. La altura se funde con el terreno en tres metros tras la acera.

En un radio de 22 m del cruce, [la superficie](../core/network.ts) usa directamente el modelo del terreno de 5 m. Entre 22 y 45 m se recupera progresivamente el ajuste transversal de cada calle con interpolación cúbica. Esto evita que dos proyecciones opuestas sobre los ejes de las calles generen un escalón en la curva. La prueba `GRADE_REPORT` compara los dos perfiles antes de limitar la torsión en el vehículo.

Las cuatro primeras órdenes siguientes necesitan Vite en el puerto 5173. La primera admite `--rain`, `--night` o `--low` y nombres de vista como `grate` o `zebra0`. La última requiere Electron y una compilación actualizada.

```sh
node tools/park-front.mjs --alferez
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/ --alferez
node tools/streaming.mjs http://127.0.0.1:5173/ --alferez
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --alferez
node tools/benchmark-desktop.mjs --alferez
```

## Cruces de La Feria y eje norte de Hoya

El [extractor](../geo/feria_walk.py) parte de los cuatro marcos de [feria.json](../core/feria.json) y del sistema de referencia del semáforo de Hoya. Usa los ficheros locales `feria.jpg`, `feria21.jpg`, `hoya-feria18.jpg` y `estanques.jpg` en `.cache`. Las descargas y sumas están en [north.json](../geo/north.json). La lectura comprueba el SHA-256, la caja del WMS y el tamaño de píxel. Las observaciones se reproducen con los siguientes comandos desde la raíz.

```sh
.venv/bin/python geo/feria_walk.py
node --import tsx --test tests/feria.test.ts tests/feria-walk.test.ts
node --import tsx tools/arena-braking.mjs --feria
node --import tsx tools/central-ramp.mjs --feria
node --import tsx tools/feria-traffic.mjs
node --import tsx tools/feria-traffic.mjs --wet
```

[El perfil de cada entrada](../core/feria.ts) se expresa en metros desde el centro de la isla. El desplazamiento transversal es positivo a la derecha al salir. Los intervalos de pintura llevan la fuente y un indicador de sustitución de los extremos cuando hay sombra. Los trazos se transforman a coordenadas locales de la glorieta para el mapa y para calcular la unión de las áreas que cubren la huella del neumático. En el empalme con Hoya se suman las dos partes de la huella separadas por la junta. El siguiente tramo comparte proyección con el paso central.

[La malla de la glorieta](../apps/web/feria.ts) usa una textura R8 de 1.600 × 2.720 a 20 muestras por metro. El sector también contiene el eje de Hoya con otro origen y otra densidad. Se separan los materiales y se comparte el programa de sombreado. Los 128 trazos se filtran sobre los triángulos del firme. En los rebajes, los límites del tramo plano y de los abanicos laterales se insertan en la propia malla y en los segmentos de colisión. La altura pasa de 27 mm en el borde a 15 mm en las losetas y sube a 135 mm en el fondo. El [apoyo](../core/surface.ts) suaviza el salto de la esquina, calcula ambas pendientes y pondera la adherencia por la superficie pisada. La altura se funde con el terreno a lo largo de los siguientes tres metros. El cambio de material termina al salir de la acera.

Con Vite en el puerto 5173, la primera orden genera 19 vistas. Admite también `--low`, `--rain` y `--night`. La última prueba requiere la compilación web reciente y Electron.

```sh
node tools/park-front.mjs --feria
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/ --feria
node tools/streaming.mjs http://127.0.0.1:5173/ --feria
node tools/benchmark-desktop.mjs --feria
```

Para investigar las pausas, repite el último comando con `--trace-frames` o `--trace-programs`. El primero registra las tareas de los fotogramas largos mediante `PerformanceObserver` y el segundo comprueba cuándo se enlazaron los programas de WebGL. Ambas opciones pueden afectar a la medida.

## Semáforo central de Hoya

El [extractor](../geo/central_walk.py) utiliza el PBF insular del manifiesto de fuentes, la capa de detalle de Las Palmas y los recortes `hoya-parque18.jpg`, `hoya-feria18.jpg`, `hoya-central21.jpg` y `hoya-central.jpg` de [north.json](../geo/north.json). Con las fuentes en `.cache/` y las dependencias geográficas instaladas, se puede reproducir la medición y ejecutar los ensayos desde la raíz.

```sh
.venv/bin/python geo/central_walk.py
node --import tsx --test tests/central-walk.test.ts tests/signals.test.ts
node --import tsx tools/central-ramp.mjs
node --import tsx tools/drain.mjs --central
node --import tsx tools/arena-braking.mjs --central
node --import tsx tools/signal-queues.mjs
```

Las [filas y los bordes de detención](../core/lights.ts) se proyectan al mismo sistema que los trazos del parque antes de calcular el área cubierta. La distancia a la línea se mide desde la esquina adelantada del vehículo hasta el borde de pintura más cercano. El tráfico y el ejercicio usan ese límite. La [curva del bordillo](../core/light-frame.ts) interpola las ordenadas de los tramos importados. La pendiente se proyecta en los ejes longitudinal y transversal del vehículo. La fracción de rueda sobre la acera se calcula con el giro de cada rueda y la escala de la huella.

El [pavimento de la plaza](../apps/web/signal-plaza.ts) conserva las coordenadas del cruce en cada triángulo. El [material](../apps/web/pavement.ts) evalúa las dos bandas de piedra y filtra las juntas a distancia. Las baldosas de botones se prolongan con nervaduras sobre la propia pendiente del rebaje. En los [semáforos](../apps/web/lights.ts) se agrupan por acabado las piezas fijas y se conservan independientes las lentes y los halos. La [calle privada](../apps/web/hoya-private.ts) se genera por sectores sin añadir conexiones de tráfico.

Con Vite en el puerto 5173, `node tools/park-front.mjs --central` recorre 25 cámaras. Admite `--rain`, `--low` y `--night`. Para revisar solo la pintura y las ópticas, ejecuta `node tools/park-front.mjs --central dots lens`. Las dos prácticas completas se comprueban con `node --import tsx tools/signal.mjs` y `node --import tsx tools/signal.mjs --night`. Para probar la salida libre en la versión publicada, `node tools/streaming.mjs https://ale-newport.github.io/JustDrive/ --central` selecciona la plaza de Hoya con lluvia y tráfico alto.

## Parque Juan Pablo II y calzada de Hoya

Para repetir la [extracción de la plaza](palmas.md#escalinata-y-jardines-de-juan-pablo-ii) se necesitan en `.cache/` los recortes `hoya-parque18.jpg`, `hoya-sur21.jpg` y `hoya-sur.jpg` de [north.json](../geo/north.json) y el ráster `mdt5.tif` de [palmas.json](../geo/palmas.json). Los lectores comprueban las huellas SHA-256 antes de muestrear. Con el entorno geográfico preparado, desde la raíz se puede ejecutar lo siguiente.

```sh
.venv/bin/python geo/park_plaza.py
node --import tsx --test tests/park-front.test.ts
node --import tsx tools/drain.mjs
node --import tsx tools/arena-braking.mjs --hoya
```

[La plaza](../apps/web/parque.ts) interpola las juntas sobre la superficie de cada terraza y separa los dos perfiles laterales del tramo central. El recorte de la malla de terreno evita que el relieve suavizado atraviese las gradas. Se conserva el modelo de alturas de la calzada. En calidad media y alta se atenúa la iluminación indirecta bajo las copas con la misma función que en la calle.

[El rasterizador](../apps/web/paint-mask.ts) proyecta cada rectángulo en su orientación y combina las intersecciones por máximo. El Arena usa un canal. En [Hoya](../apps/web/home-mask.ts) hay dos canales RG8 a 22 muestras por metro, con pintura blanca en el rojo y metal en el verde. El fondo de las tres plazas azules reutiliza el canal verde en una zona sin rejillas. Se recorta cada sector en metros enteros, con margen para el filtrado. Las coordenadas de la calzada se calculan después de ensanchar el estacionamiento y resolver las uniones. La máscara reutiliza el muestreador del desgaste y se libera con el material. La [física](../core/home.ts) intersecta la huella orientada con los rectángulos originales en metros, sin consultar los píxeles.

En cada rejilla de 64 × 34 cm, la fracción de huella apoyada en metal controla el rebaje de hasta 8 mm, la adherencia y la reducción local de la película de agua hasta un 65 %. Las diferencias de altura a 6 cm a cada lado dan las pendientes longitudinal y transversal que recibe la rueda. La adherencia de referencia del metal es de 0,77 en seco y 0,36 en mojado. Son parámetros de prueba. Se representa el efecto conjunto de las ocho barras en el contacto, sin resolver cada hueco ni el caudal de drenaje.

Con Vite en el puerto 5173, `node tools/park-front.mjs` admite `--rain`, `--night` y `--low`. Para ver solo la escalinata y el paso, ejecuta `node tools/park-front.mjs steps crossing`. Con `crossing` se comprueban los triángulos cargados y, cuando hay luz diurna, el contraste de la pintura en WebGL. `node tools/crossing.mjs` y `node tools/parking.mjs` recorren las prácticas desde la interfaz.

## Calzada de Matías Vega Guerra

Para [regenerar el tramo](palmas.md#matías-vega-guerra-y-el-paso-del-arena), guarda en `.cache/` el PBF `canarias.pbf` de [sources.json](../geo/sources.json) y los JPEG `matias21.jpg` y `matias.jpg` de [north.json](../geo/north.json). Se comprueba cada huella antes del cálculo. El paquete del mapa sigue siendo el mismo.

```sh
.venv/bin/python geo/matias.py
node --import tsx --test tests/arena.test.ts tests/matias.test.ts
node --import tsx tools/arena-braking.mjs
node --import tsx tools/arena-run.mjs
node --import tsx tools/cycle-traffic.mjs --all
```

[El perfil](../core/matias.ts) define las dos aceras, los tres pasos y los trazos en coordenadas longitudinales y transversales. La vista ampliada del mapa agrupa los caminos por grosor. El modelo del neumático recorta la huella rectangular girada contra la unión de los trazos. El peso modifica la longitud de esa huella. La orientación del bordillo se toma de la tangente local. La sección vertical de la rueda limita el contacto con el canto. En las rampas se reduce la altura de 134 a 28 mm y se reparte el apoyo entre el adoquín y el asfalto. Estas alturas son hipótesis de simulación.

[La máscara](../apps/web/arena-mask.ts) rasteriza los mismos trazos en ocho filas R8 de 80 m útiles, con un metro repetido a cada extremo, a 22 muestras por metro. Los paneles se cortan al cambiar de fila para que las coordenadas interpoladas conserven la continuidad de la línea. El material calcula el desgaste y recibe el reflejo del firme al mojarse. La textura mide 1.804 × 3.872 píxeles y se libera con el material. La calzada y las aceras sustituyen la malla genérica del tramo cuando están disponibles los datos de la Ciudad Deportiva.

Con Vite en el puerto 5173, `node tools/matias.mjs` admite `--rain`, `--night` y `--low`. Usa `--steps` para aislar las tres vistas cenitales, `--walk` para los dos cruces de los extremos y `--buildings` para las plazas. La práctica se comprueba con `node --import tsx tools/rain.mjs`. Después de compilar, `node tools/benchmark-desktop.mjs --arena` mide dos salidas desde el carril bici en Electron.

## Óvalo de La Ballena

Con los tres archivos fijados en [sources.json](../geo/sources.json) y [north.json](../geo/north.json) ya preparados en la caché, regenera la geometría y ejecuta los ensayos ampliados desde la raíz.

```sh
.venv/bin/python geo/diaz.py
DIAZ_SWEEP=1 node --import tsx --test tests/diaz.test.ts
```

El [generador](../geo/diaz.py) reproyecta el PBF, calcula normales de la elipse y busca los máximos de luminosidad frente al asfalto a 40 cm a cada lado. En el anillo ajusta una curva periódica al carril exterior. En los accesos traza cúbicas con tangentes compartidas y las subdivide sin desplazar los controles de la red. Cada fila de [diaz.json](../core/diaz.json) conserva la vía de OSM y las dos coordenadas que identifican la arista. Si al cargar faltan coincidencias, se conserva la geometría genérica. La numeración interna de las aristas solo se usa como referencia del paquete de pruebas actual.

* [Superficie y dinámica](../core/diaz.ts). La calzada superior se interpola con una superficie de B-splines cúbicas sobre el MDT de 5 m. Se desvanece en los últimos cinco metros del rectángulo de ajuste. La GC-23 conserva sus perfiles longitudinales independientes. Las ruedas consultan los mismos segmentos de pintura que el mapa y la malla, incluyendo una prolongación de la pintura del ramal para los instantes en que los ejes quedan a distintos lados de la unión.
* [Tráfico](../core/diaz-traffic.ts). Se tabulan 128 intervalos por Bézier para invertir longitud y calcular el rumbo con la derivada. En cada incorporación se recorren los predecesores y se reserva espacio hasta que se despeja la parte trasera del vehículo precedente. Los siete retranqueos se ajustaron en simulación para las trayectorias de las furgonetas. El tráfico generado en el exterior evita aparecer ya dentro de una curva de incorporación. El jugador puede ocupar ambos carriles. La circulación autónoma usa el exterior.
* [Escena](../apps/web/diaz.ts). Se triangula la calzada con un hueco interior y se subdividen las caras largas para seguir el terreno. La textura de desgaste representa dos huellas de neumáticos y depósitos junto a los bordillos. La misma función de desgaste se usa en Harald Flick con otra ventana de coordenadas. El sombreado local de las luces del óvalo se compila solo para los dos lotes de geometría que lo utilizan. Las doce luminarias tienen un aporte distante que acompaña a las luces dinámicas. El efecto de los dos proyectores centrales se restringe por posición y altura.

Con el servidor de desarrollo en el puerto 5173, `node tools/diaz.mjs` admite `--night`, `--low` y `--rain`. Después de compilar, `node tools/benchmark-desktop.mjs --diaz` mide dos arranques locales en la aproximación oeste. El perfil `--slope` conserva la prueba más larga en la ladera de Hoya.

## Cruce de Harald Flick

Los [datos de planta](../core/harald.json) se regeneran con el PBF de [Canarias](../geo/sources.json), `alferez-sur.jpg` y `alferez-sur21.jpg` de [north.json](../geo/north.json). Para [los edificios](../core/harald-blocks.json) se necesitan también `35017.zip` de [palmas.json](../geo/palmas.json) y la tesela `45_11.bin` de map-261220. El generador comprueba el cruce de las dos vías, las franjas y las tres huellas en la cartografía local.

```sh
.venv/bin/python geo/harald.py
.venv/bin/python geo/harald_blocks.py
node --import tsx tools/skylight.mjs
HARALD_SWEEP=1 node --import tsx --test tests/harald.test.ts
```

La [calzada](../apps/web/harald.ts) sustituye los últimos 14,34 m del tramo de Alférez y continúa hasta dos cortes en las salidas sur y este. Se conserva la trayectoria original del tramo superior. Los triángulos del cruce se subdividen por la arista más larga para seguir el terreno. Los 86 trazos alimentan la vista del mapa, la escena y el cálculo del porcentaje de pintura bajo cada rueda. La máscara de desgaste de 320 × 320 texeles usa el recorrido de las seis parejas de huellas y el borde de la calzada. Sus intensidades son visuales. Los bordillos de más de 72 mm se comprueban contra cada rueda. En los cuatro rebajes se interpola la cota y se calculan las dos componentes de pendiente según la orientación de la rueda y del bordillo.

El [generador](../geo/harald.py) ajusta curvas cúbicas con tangentes fijadas en los extremos y continuidad de segunda derivada. Se convierten en segmentos Bézier y se tabulan a 96 intervalos por segmento. La [distancia recorrida](../core/harald-lanes.ts) determina el avance, incluso en la transición entre dos aristas. La velocidad de referencia en el cruce se limita a 4,35 m/s y se reduce en los radios pequeños. Se usa una reserva para cada trayectoria incompatible. Cinco pares pueden circular a la vez según el barrido de dos furgonetas. Se comprueba también la trayectoria rectilínea prevista del jugador durante tres segundos. Una vez dentro del cruce se mantiene el control de distancia al vehículo precedente.

Se han modelado una espera mínima de 1,5 s en el giro de Harald hacia el norte y cruces peatonales de 12,8 m a 1,35 m/s con cuatro segundos de espera previa. En las aproximaciones se tiene en cuenta la velocidad de entrada al giro para decidir si cabe pasar antes de que el peatón pise la calzada. Tres distancias a las barras se estimaron proyectando los puntos medios sobre el carril. Al llegar desde el sur se adoptaron 3,90 m por falta de una lectura clara bajo las copas.

## Alférez Provisional y la ladera

Con los ficheros de map-261220 y lp-1 preparados, se necesitan en `.cache` el PBF de [Canarias](../geo/sources.json), el [ZIP de edificios 35017](../geo/palmas.json) y los cuatro JPEG `alferez-sur`, `alferez-sur21`, `hoya-sur` y `hoya-sur21` de [north.json](../geo/north.json). Los lectores contrastan las huellas antes de procesar. Desde la raíz se reproduce con

```sh
.venv/bin/python geo/alferez_sur.py
node --import tsx tools/skylight.mjs
node --import tsx --test tests/alferez-sur.test.ts tests/sector-queue.test.ts
```

En [el tramo sur](../core/alferez-sur.ts), la distancia longitudinal se acumula sobre las cinco cuerdas originales. La transversal es positiva hacia el oeste. El ajuste se filtra con una gaussiana de 5 m de desviación, recortada a 15 m, y se funde con el grafo en los primeros y últimos 14 m. Se tabula en 545 intervalos. Se interpola la dirección y se recuperan las coordenadas del vehículo con tres proyecciones sobre la tangente local. Las [marcas](../core/markings.ts) se expresan respecto al primer punto para el mapa, el renderizado y el recorte de la huella de cada neumático.

El código de material de la [malla](../apps/web/pavement.ts) distingue ejes constantes y paneles curvos. Los códigos negativos llevan posición longitudinal y distancia transversal por vértice, desde el eje para el asfalto y desde el bordillo para las losas. Los dos pasos se dibujan en el propio material del asfalto y la canaleta. El programa de fragmentos toma los centros y anchos de `upperCrossings`, usa la distancia longitudinal interpolada para descartar el resto de la vía y evalúa cada rectángulo en la tangente local del paso. Así recibe la sombra de las ruedas y el reflejo del agua sin elevar la pintura 46 mm. Las otras 396 marcas conservan su geometría superpuesta. El desgaste visual no reduce el área nominal de pintura en la física.

Los bordillos de Alférez se indexan en bandas de 8 m con margen de 4 m. En los pasos descienden de 144 a 20 mm. El perfil de la baldosa vuelve a 124 mm a tres metros del borde. Los tramos de más de 72 mm usan reacción rígida y la altura local para calcular la sección de rueda y el brazo del impulso. Ese cálculo de altura se comparte con los contornos poligonales de La Feria, Fariños y la estación de Hoya de la Gallina. Las cotas del rebaje son parámetros de simulación.

En movimiento, [la cola](../apps/web/sector-queue.ts) devuelve un sector lejano a la espera si han transcurrido al menos 6 ms al acabar una fase de construcción. Las comprobaciones separan rampas, galerías, edificios, vegetación y terreno del resto de la calzada. Se publican al final sus obstáculos, troncos y farolas. Si cambia el radio de carga, se descarta la geometría parcial que haya salido de él. El valor de 6 ms es el umbral para ceder el turno entre fases. Una fase individual puede superarlo.

## Contacto parcial del neumático

Cada paso de conducción de 1/120 s contiene cuatro pasos de suspensión. Al inicio se calcula por rueda el recorrido hasta la pérdida de contacto. Es la precarga normal, incluida la transferencia de peso, dividida por la masa estática asignada a la rueda y por la rigidez normalizada de 580 s⁻². Con el reparto nominal en llano son unos 16,9 mm. En pendiente, con peralte o con una rueda más alta que las demás, cada esquina puede partir de una compresión distinta.

[La integración radial](../core/vehicle.ts) aproxima la compresión como una función lineal durante 1/480 s. Se intersectan dos intervalos, el de compresión positiva y el de fuerza positiva de muelle y amortiguador. Se integra la reacción lineal en ese intervalo y se divide por la duración del paso completo. Así una rueda que toma contacto a mitad de paso transmite sólo parte del impulso. La precarga se resta antes de actualizar la masa no suspendida, con el fin de conservar el equilibrio al aparecer sobre un plano elevado.

La fuerza disponible para dirigir, acelerar o frenar depende del promedio de los cuatro pasos. Al dibujar importa el instante final. La distancia libre es el exceso de altura del buje respecto al plano de la rueda una vez descontado aquel recorrido. [La cubierta](../apps/web/tyre.ts), [el buje](../apps/web/car.ts), [la sombra](../apps/web/contact-shade.ts) y [el agua](../apps/web/spray.ts) usan esa distancia. Puede quedar carga media después de un despegue, con el neumático ya redondeado y sin emitir nuevas gotas. La [prueba de aterrizaje](../tests/axle.test.ts) verifica la coherencia interna. Faltan valores de rigidez y amortiguación medidos por neumático y presión.

## Carga de las ruedas, suspensión y frenado

En [el modelo dinámico](../core/vehicle.ts) cada eje de rotación de la carrocería tiene un único estado amortiguado para la transferencia inercial. La posición de los muelles determina el cabeceo y el balanceo. Las reacciones verticales incluyen también el amortiguador y la fracción transmitida directamente por los brazos. Al crear el vehículo se inicializa el apoyo en pendiente. Se descuenta de la variación de velocidad longitudinal la contribución del sistema de referencia giratorio y del arrastre aplicado en el centro de masa. Se conserva la respuesta independiente de las masas suspendidas y de las ruedas al perfil de la vía.

El ABS gradúa la apertura de salida de cada rueda por el deslizamiento y su variación en un paso. Durante la modulación en recta, una integral limitada a ±0,02 rad complementa el error de velocidad de guiñada. Se atenúa con el giro del volante y se borra al soltar el freno. El control descarga el lado que agrava el desvío. Al cesar la intervención, recupera como máximo 2,7 veces la carga nominal por segundo en fuerza equivalente de frenado. El rumbo resulta de las fuerzas en las ruedas. El control puede alargar la distancia hasta la parada.

La [cubierta del jugador](../apps/web/tyre.ts) consta de 80 secciones angulares con 48 puntos por perfil. La textura gira con la rueda y se modifica la geometría del arco inferior en el sistema de la mangueta. Para un radio libre R y una longitud de huella L, el aplanamiento es R − √(R² − L²/4). L usa el ancho y la escala de carga de [la superficie de contacto](../core/paint-area.ts). Por debajo del 49 % de la carga de referencia se prolonga la raíz cuadrada del cociente de cargas hasta llegar a cero. La transmisión sigue usando el radio de rodadura nominal.

Se resuelve la altura del buje a lo largo del eje de suspensión con la normal local del firme, la inclinación del chasis y el radio cargado. Se permite una separación al perder apoyo y se limita el recorrido gráfico a ±115 mm. El disco acompaña a la llanta y la pinza sigue a la dirección. El tráfico emplea ruedas simplificadas. La deformación es geométrica y queda por calibrar con presiones y medidas reales.

El [reflejo del firme mojado](../apps/web/weather.ts) se calcula sobre un plano con pendiente y peralte. El recorte oblicuo de la cámara reflejada excluye lo que queda bajo el plano. Al cambiar de cámara, posición o proyección en pausa se vuelve a calcular la vista aunque el reloj de simulación siga detenido. Un único plano local sigue siendo una aproximación en cambios de rasante. Al preparar las cámaras en lluvia se presenta también el [aerosol](../apps/web/spray.ts) con un intervalo de dibujo vacío. Así el programa se enlaza antes de la primera emisión de gotas.

## Carrocerías, tráfico y contacto

La [chapa](../apps/web/coach-skin.ts) es una sola superficie: el contorno en planta, recorrido por su longitud, y una sección vertical en cada punto con los pliegues de las puertas, los pasos de rueda y el hombro. Las normales se calculan en esa superficie y no en los triángulos, y por eso los reflejos no se quiebran. Las [juntas, los cristales, los pilares, el techo y los retrovisores](../apps/web/coachwork.ts), el [frontal](../apps/web/front.ts) y la [zaga](../apps/web/tail.ts) se apoyan en ella. Las doce formas son originales y no copian ningún modelo real. Los coches de tráfico de un mismo modelo comparten la geometría y cambian la pintura y la matrícula. Las piezas se construyen en coordenadas locales con el eje delantero hacia −Z. Cada modelo fija la inclinación del parabrisas, la coronación, los pilares y la luneta mediante [su perfil](../core/body.ts). El plano del cristal central conserva la referencia óptica de la práctica de retrovisores de Hoya. Capó, calandra, tomas de aire y luces se proyectan sobre la misma superficie curva. Los faldones y embellecedores posteriores se ajustan tras el último eje para respetar el voladizo. La caja de contacto sigue excluyendo espejos y pequeños salientes. La suspensión y la dirección conservan sus pivotes en metros al escalar la carrocería.

El centro luminoso se calcula por área de los triángulos de una óptica y se refleja al otro lado. Se descarta la parte central de las tiras de posición. Los dos proyectores del jugador y el único haz combinado de cada coche cercano siguen la orientación del chasis desde delante del paragolpes. Son distribuciones sintéticas. La [sonda de la calle](../apps/web/reflections.ts) guarda también versiones reducidas de la imagen, para que el reflejo no forme grano donde la chapa se curva, y añade una película de suciedad cerca de las ruedas y rugosidad variable. Con lluvia, el relieve de las gotas modifica la normal según la posición en el panel. El efecto se atenúa a distancia y cuando la huella de un píxel supera el detalle. El agua de los paneles es visual y depende del clima seleccionado.

En conducción libre, el identificador de cada turismo es el número de su [circuito](#circuitos-del-tráfico) y no cambia nunca. El [planificador](../core/traffic.ts), la vista, el radar de marcha atrás, la colisión, las guaguas y las repeticiones usan el mismo índice estable. Las muestras anteriores y los ejercicios de posiciones fijas conservan la selección por orden. La distancia de seguimiento rectilínea incluye la proyección de la carrocería precedente y la posición del centro de masa del jugador.

El [modelo simplificado del tráfico](../core/traffic-ride.ts) toma cuatro muestras centradas en la batalla. Pondera el agarre por reparto estático, descuenta la aceleración transversal en la curva y considera la pendiente al planificar la frenada y limitar la aceleración. Se mantiene una reserva de frenado hasta un máximo de 5 m/s². La carrocería toma la inclinación del firme y el desnivel de los cuatro apoyos, con dos osciladores amortiguados para cabeceo y balanceo. La trayectoria de cada rueda se obtiene a partir del arco del centro del eje trasero, el ancho de vía y la batalla. Los recorridos mantienen el signo al retroceder. La IA normal sigue guiada por carriles a 30 Hz. El modelo completo del jugador integra fuerzas por rueda a 120 Hz e incluye la película de agua y la transmisión.

La inercia de guiñada del jugador se aproxima por 0,225 × masa × batalla² tanto en la conducción como en los [impactos](../core/contact.ts). Si el límite de velocidad angular impide separar los cuerpos, el impulso lineal cubre la diferencia. A partir de 1 m/s de cierre se limita el giro residual de cada rueda con la velocidad proyectada sobre su dirección después del choque. El impulso de la carrocería no arranca una rueda bloqueada. El otro coche permanece controlado por su planificador, sin intercambio completo de momento entre dos cuerpos libres.

En el paso sur de [Alférez Provisional](../core/alferez-sur.ts), el nodo del grafo y el centro de las franjas distan unos 53 cm sobre el eje. Las dos líneas transversales de la reconstrucción están a 247,20 m y 255,70 m del origen. El tráfico toma la línea correspondiente al sentido de marcha y deja 85 cm de margen previsto hasta ella desde el parachoques. El peatón espera cuatro segundos sobre el rebaje antes de cruzar. Si la parte trasera no puede salir del paso antes de que arranque el peatón, el coche planifica la parada también desde el segmento anterior. La espera, el ciclo de 41 s, la velocidad de 1,35 m/s y los márgenes son parámetros de simulación. La [fuente geométrica](palmas.md#alférez-provisional-y-la-ladera-de-hoya) sigue siendo la interpretación de las imágenes aéreas.

## Banda del parque, contacto lateral y flota

Con el entorno geográfico activo, guarda en `.cache` los JPEG de [north.json](../geo/north.json) de Hoya central y sur de 2021 y máxima actualidad, `hoya-parque18.jpg` de 2018 y los tres `hoya-borde` de 2009, 2012 y 2015. Cada lector exige el SHA-256 del manifiesto. Para regenerar los perfiles y comprobar sus consumidores, ejecuta desde la raíz

```sh
.venv/bin/python geo/park_west.py
.venv/bin/python geo/hoya_plot.py
node --import tsx --test tests/park-west.test.ts tests/fleet.test.ts
node --import tsx tools/parking-profile.mjs
```

En el marco de [Hoya](../core/home.ts), la coordenada longitudinal crece hacia el sur y la transversal hacia el parque. El solar se mide hacia el este, con signo opuesto. La trayectoria sur pasa al centro entre la marca del parque y el eje pintado en 18 m. Regresa a la tangente de acceso 10 m antes de la línea de detención. La transición de 9 m del borde se completa antes del rebaje. El [grafo](../core/network.ts) orienta el vehículo según la tangente a la trayectoria desplazada. Las prácticas y el tráfico utilizan esa misma referencia. Las marcas renderizadas intervienen en el área de pintura bajo cada rueda.

El [contacto de la rueda](../core/parking.ts) proyecta una sección rectangular a la altura simulada del bordillo h, con 0,144 m por defecto. Sus semiejes son el 6,7 % del ancho del vehículo y la semicuerda √(h·(2R−h)), con radio de rueda R. El giro desplaza el punto de aplicación del impulso. Se utiliza el punto medio de los cortes de la pared con los dos lados de la esquina que penetra, limitando el desplazamiento hasta el centro de cada lado. Una cara paralela recibe el impulso en su centro. En los tramos con ancho variable se aproxima la tangente en 8 cm, sin cruzar las discontinuidades de las entradas. El modelo sigue siendo rígido y carece de deformación lateral y de subida real al bordillo.

[ParkedFleet](../apps/web/fleet.ts) conserva una plantilla por modelo y escena. Las piezas fijas de los coches apagados comparten malla con color, metalicidad y rugosidad por vértice. Cada copia conserva su pintura, matrícula y posiciones de los cuatro apoyos. Los coches que circulan tienen materiales de luces independientes. La medición de geometría en Node y los tiempos de Electron se describen en las [pruebas](pruebas.md#hoya-y-fondos-con-dos-hileras).

## Calzadas con aceras de ancho variable

El [generador de calzadas](../apps/web/round-deck.ts) de las glorietas y de los cruces de Siete Palmas admite ahora un segundo contorno con el fondo de cada acera. En [Hortensia y Acacia](../core/acacia.ts) cada punto del bordillo tiene su pareja junto a la fachada. Un ancho fijo se cruzaba consigo mismo en las esquinas de las bahías de aparcamiento. La malla se extiende hasta los extremos del contorno, en lugar de usar un intervalo fijo.

La altura del firme combina dos perfiles longitudinales. Acacia toma la rasante de Hortensia en los últimos 19 m. Con una transición más corta, la torsión del apoyo casi duplicaba la del terreno en mitad del giro. El perfil lateral termina bajo la calzada principal. En una versión previa seguía hasta la otra acera y hundía 22 cm la entrada de un garaje.

En la [isleta de Cocotero](../core/cocotero.ts) se juntan tres calzadas y una combinación de perfiles dejaba una cresta en la unión. Allí se ajusta una única superficie de cuarto grado al terreno, con una diferencia máxima de 9 cm, que se desvanece en las calles contiguas. Los dos STOP comparten el tramo de llegada y la bifurcación no tiene nodo propio en el grafo. Por eso cada línea se comprueba según la posición y el rumbo del coche. El [tráfico](../core/cocotero-lanes.ts) recorre curvas que enlazan varios tramos del grafo.

Los [rebajes](../core/mimosa.ts) de pasos y vados próximos se unen con la menor de sus alturas. Las ruedas, los peatones y la imagen usan la misma función.

## Asfalto y portales en pendiente

La [textura del árido](../apps/web/aggregate.ts) se genera una vez con 7.900 elipses de semilla fija en una matriz de 256 × 256. Las partículas que tocan un borde continúan en el opuesto. Los tres canales distinguen el ligante, la cara iluminada de las piedras y el borde oscuro. El material del firme mezcla dos escalas con distinta orientación. Se usan derivadas de la proyección para elegir el nivel de detalle, filtrado anisótropo y atenuación del relieve aparente al alejarse. La [prueba en Violeta](../tools/check-road-grain.mjs) compara la misma proyección con y sin un desplazamiento horizontal de medio píxel.

Los [seis diseños de portal](../apps/web/entrance.ts) comparten las proporciones de puerta y vidrio en ambas calidades. La altura del umbral toma en cuenta la inclinación junto a la fachada. Para detectar cambios al ajustar el pavimento se lanzan rayos desde ambos extremos del umbral de nueve portales de Violeta hasta las baldosas generadas. Estos diseños son procedimentales. No se dispone de un inventario de puertas reales.

## Luz ambiental en Siete Palmas y Hoya

El [generador de luz ambiental](../tools/skylight.mjs) usa los dieciséis sectores de map-261220 entre 44_9 y 47_12, las partes de edificios, el arbolado y las alturas de terreno de lp-1. Tras preparar esos paquetes y las ortofotos, ejecuta `.venv/bin/python geo/canopy.py` y luego `node --import tsx tools/skylight.mjs`. Las [medidas de las copas](palmas.md#arbolado-de-hoya-y-fondos-del-segura) alimentan tanto la malla de luz como la geometría de las ramas. Se rasterizan 4.758 contornos en una cuadrícula con 72 m de margen por lado. Para cada techo se toma la mayor cota del perímetro y la altura del renderizador, que admite plantas catastrales y estimaciones. En el bloque alto de Hoya se usan las nueve cotas de cubierta que comparte la escena con el horizonte. Se excluyen los contornos deportivos para evitar cubrir el campo abierto del estadio.

Al ampliar la zona 192 m al norte para cubrir Nardo y Hortensia, la cota mínima bajó a 63,26 m. El antiguo origen de 64 m dejaba la muestra fuera de rango. La lectura y la generación usan ahora metros sobre el mismo cero que el terreno. Se mantuvo la referencia original al intersectar las aristas con las filas para conservar el redondeo de los contornos. La [prueba de luz](../tests/street-light.test.ts) cubre los 355 vértices de acera de Nardo y los siete pasos del conjunto. Una segunda ampliación de 96 m al norte alcanza el cruce de Acacia y conserva sin cambios las celdas anteriores. Para comprobar la regeneración usa `node --import tsx tools/skylight.mjs --check`.

Para cada celda se toma un punto a 55 cm del terreno. Se calcula la tangente de la mayor elevación en 32 direcciones hasta unos 65 m. Para una superficie horizontal y un cielo uniforme, la proporción obstruida de cada sector es el cuadrado del seno de ese ángulo. Se suaviza la media con pesos 1, 2, 1 por eje. Se conserva un 23 % como aproximación al rebote de luz y se combina el resultado con la proyección suavizada de las copas. Es una aproximación visual. No predice iluminancia ni modela la reflexión entre fachadas.

La [textura](../apps/web/street-sky.bin) tiene 1.408 × 1.792 muestras de dos bytes a intervalos de 1,5 m. Cubre 2.112 × 2.688 m. Su esquina noroeste está en 454800 E, 3110368 N, EPSG:4083. Los canales guardan la pérdida de luz y la cota del terreno redondeada a metros, sin desplazamiento. El [lector](../apps/web/skylight.ts) comprueba la fecha del mapa y el tamaño de los datos. Comparte la textura entre los sectores próximos en calidad media y alta. El sombreado se desvanece en los últimos 71 m de cada borde y entre 1,35 y 12,5 m sobre el terreno. Solo afecta a la componente difusa indirecta de los materiales que lo incorporan. La sombra solar, los faros, los vehículos y las luces de las calles conservan su propio cálculo. Se libera la textura al cerrar el mundo. Si la carga falla, siguen disponibles el sombreado local anterior y las luces directas.

Para reproducir el archivo se ejecuta `node --import tsx tools/skylight.mjs`. La opción `--check` compara los dos canales descomprimidos con la versión distribuida. El programa obtiene el intervalo de teselas de las dimensiones y del margen de captura.

En [el arbolado](../apps/web/streets.ts) se añaden cuatro valores de coma flotante por grupo de hojas en calidad media y alta. Tres describen su posición relativa respecto al centro de la copa y el cuarto es el inverso del radio. La normal de una envolvente elipsoidal suaviza los cortes de iluminación entre las distintas ramas. Se conserva la oscilación de las hojas y se distingue la parte inferior, más oscura y fría. Las palmeras mantienen sus hojas radiales y las matas quedan fuera del ajuste.

Fuentes y condiciones de [los datos geográficos](palmas.md#datos-y-licencias). La malla de luz deriva del mapa de © colaboradores de OpenStreetMap bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), de medidas del Sistema Cartográfico Nacional y de la Dirección General del Catastro.

## Paso del estadio y adelantamiento

El [paso libre](palmas.md#acceso-este-del-estadio) y el [circuito](uso.md#adelantamientos-en-circuito-cerrado) comparten un eje. Las plazas en espiga, la flecha, el paso, la línea previa y los rebajes solo se activan en la calle. El peatón alterna sentidos y revisa la distancia y velocidad de los vehículos antes de entrar. La cola se retiene antes de la línea si un vehículo lento ocupa la salida. El horario del peatón es sintético. Se conserva su posición en las muestras de incidentes.

La [altura del bordillo](../core/fondos.ts) usa los mismos vértices que la malla, desde 14 cm hasta 2,9 cm en el centro del rebaje. En el tramo bajo se aplica la rampa y su gradiente al contacto de cada rueda. La suspensión recibe la elevación y el chasis las componentes longitudinal y lateral de la pendiente en su propio marco. La transición de la acera llega a 13,7 cm a 1,79 m hacia dentro. La física de los dos rebajes, en Hoya y en el estadio, calcula qué fracción del rectángulo de contacto ha rebasado la tangente local del bordillo. Los semiejes se proyectan sobre la normal teniendo en cuenta el ángulo de dirección de cada rueda. La integral de la suma de dos distribuciones uniformes da esa fracción. El agarre, la resistencia de rodadura, la vibración y la retención de agua se mezclan por superficie. La forma y los coeficientes requieren mediciones reales.

En el [tema 22](../core/overtake.ts) se calculan ambos coches a 120 Hz con cuatro ruedas, motor, cambio, freno, agua y viento. El turismo lento arranca cuando el alumno supera 0,72 m/s. Su consigna baja de 3,92 a 2,50 m/s y vuelve a 3,70 m/s. Frena ante un retorno demasiado próximo. El coche de demostración usa la misma entrada de pedales y dirección que el alumno. Su referencia lateral cambia suavemente durante 44 m en cada traslado de carril.

El ejercicio comprueba los extremos de ambas carrocerías sobre el eje local, la distancia entre los contornos orientados y los dos bordes de la raya de 15 cm. Exige 0,8 s de señal previa a cada cruce y señal continua hasta despejar la pintura, al menos 9 m o 1,45 s al salir y 14 m o 2,2 s del turismo al volver, el mayor en cada caso. El mínimo lateral del ejercicio es 82 cm. El informe conserva el primer motivo de interrupción, los márgenes de salida y regreso, la diferencia de velocidad al alcanzar al turismo, el tiempo de centrado y los máximos de velocidad y aceleración lateral. No se puntúa como examen. El evaluador no conoce el punto al que mira el alumno.

## Carretera General a Tamaraceite

Con los dos vuelos de [north.json](../geo/north.json), el extracto canario y los edificios de Las Palmas en `.cache`, ejecuta `.venv/bin/python geo/tamaraceite.py`. El script verifica las fuentes y produce [tamaraceite.json](../core/tamaraceite.json). El [perfil](../core/tamaraceite.ts) conecta por identificador de vía y coordenadas de los nodos en planta. Las tres curvas cúbicas comparten con el ramal de la GC-23 el [interpolador de Hermite](../core/profile.ts). El desnivel longitudinal se estima a partir de muestras del MDT cada 12 m. El bombeo en recta es del 1,7 % y cede al peralte hacia el interior de las curvas, limitado en los nodos al 3,3 %. La aplicación de estos parámetros al tramo real está pendiente de medición.

Para la transición a la grava se proyectan los dos semiejes de la huella rectangular sobre la normal al borde. La suma de esas dos distribuciones uniformes tiene densidad trapezoidal. La integral por el lado exterior proporciona una fracción entre cero y uno. Por rueda, esta fracción regula adherencia seca y húmeda, rodadura, relieve, vibración y retención de agua. La pintura utiliza su propio recorte de polígonos. Malla, marcas y contactos siguen las mismas curvas. La anchura del margen y su material son supuestos de trabajo.

La [horquilla](../core/tamaraceite-access.ts) recibe estaciones por longitud acumulada, tangentes compartidas entre tramos, dos alineaciones intermedias y una rasante que reparte el desnivel del talud. Se proyecta cada rueda contra cuerdas separadas por medio metro de estación. Los cuatro vértices de la carrocería se contrastan con los muros. Los accesos y la plataforma son una reconstrucción parcial. La prueba automática usa una trayectoria hacia el interior de ambos giros para compensar el barrido delantero.

En [Carreteras secundarias](../core/bend-lesson.ts) el controlador común a las dos prácticas calcula el giro desde el eje trasero. El alumno y el turismo contrario responden a la transmisión y a las fuerzas de cada rueda a 120 Hz. El ejercicio detecta dos zonas de curvatura superior a 0,007 por metro y añade 4 m de margen por extremo. Los radios estimados tras promediar tangentes son de 67,3 y 73,3 m. Las distancias del aviso siguen el centro del carril. El encuentro empieza cuando el alumno arranca y se mide entre rectángulos orientados.

## Continuidad en el enlace de la GC-23

Con las dos teselas JPEG de [north.json](../geo/north.json) en `.cache`, la orden `.venv/bin/python geo/ramal.py` verifica sus huellas, informa del contraste y regenera [las curvas, marcas y posiciones](../core/ramal.json). El fichero contiene observaciones del PNOA. [Ramp](../core/ramal.ts) exige la secuencia completa de 15 segmentos y las ramas de la calzada opuesta, los dos tableros y las galerías. Si cambia el mapa y falla la comprobación de conjunto, se conserva la representación ordinaria.

Se interpola el avance por el eje z local, creciente hacia el sur. La rama por la que llega cada coche distingue las dos trayectorias al llegar al mismo nodo. La posición sobre el segmento terminal vuelve gradualmente al marco de la siguiente cuerda. En el enlace se conserva la capa al pasar bajo el puente. La [malla](../apps/web/ramal.ts) y las cuatro huellas usan los mismos trazos. Las ruedas reciben una fracción de pintura, una cota por rueda y exposición a lluvia según la distancia a cada losa inclinada. La rasante y el peralte solo se aplican al nivel inferior.

Los [conductores de Autovías](../core/motorway.ts) ajustan pedales y dirección anticipando la curva desde el eje trasero. El tráfico del ejercicio usa el integrador de 120 Hz, suspensión, transmisión asistida y giro de ruedas del modelo de conducción. La separación se mide entre rectángulos orientados. Se verifica el contorno completo del jugador por las cuatro esquinas. La práctica se puede reproducir con `node --import tsx tools/motorway.mjs http://127.0.0.1:5173/`. Para inspeccionar los dos sentidos, el recinto y los tableros ejecuta `node tools/structures.mjs http://127.0.0.1:5173/ --ramal --hour=15`.

El [abrigo de la lluvia](../core/rainfall.ts) sigue hasta doce tableros elevados próximos. Se proyecta cada gota en sentido inverso a su caída hasta la intersección con el plano inclinado de la calzada superior. Se descartan las intersecciones posteriores al paso de la gota y las que quedan fuera de los límites del tablero. Los [trazos del mundo](../apps/web/weather.ts) se calculan respecto de la cámara y la entrada de agua en el parabrisas respecto del coche. El movimiento del observador afecta a las estelas. La trayectoria atmosférica usa solo la velocidad de caída supuesta de 12,8 m/s y el viento del vehículo en ese instante. No se simulan las turbulencias entre pilares ni la escorrentía.

## Óptica de cabina

Las tres vistas comparten [un modelo geométrico](../core/mirrors.ts). En el asiento de referencia se obtiene la normal del espejo como bisectriz de las direcciones hacia el ojo y la escena. Con otra posición de asiento o desplazamiento de cabeza, el rayo incidente cambia y se refleja en esa normal. La [transformación de la carrocería](../core/body.ts) aplica guiñada, cabeceo y balanceo a origen, dirección y ejes de la imagen. Se conserva la inversión horizontal al proyectar. Los laterales tienen una ligera distorsión en la periferia, fuera de las marcas de ajuste. Los tres cristales usan texturas generadas por cámaras de la escena. Para evitar la obstrucción del modelo exterior, la vista central comienza en la abertura trasera. El interior y los soportes comparten dimensiones entre vehículos. La óptica aproxima un campo angular alrededor del rayo central de cada espejo.

En [la lección de Hoya](../core/fitting.ts) la referencia central está al 60 % del recorrido entre la base y el borde superior del parabrisas del coche de detrás. Las dos referencias exteriores están a 53,5 cm de la base de los conos. Se aceptan errores menores que el 13 % de la semianchura y el 19 % de la semialtura del encuadre. La búsqueda por grados enteros solo dirige la demostración y las pistas. Cualquier par de ángulos dentro de la tolerancia permite avanzar. Se revisan los tres encuadres antes de crear el informe.

## Actualización de reflejos y espejos

En alta, al avanzar con pasos de hasta 9 ms, el [reflejo del suelo](../apps/web/weather.ts) puede adelantarse un paso si la carrocería no ha renovado una cara del mapa de entorno. Cuando queda margen para dibujar un espejo, el [selector de vistas](../apps/web/mirror.ts) puede adelantarse hasta dos pasos. Se mantienen los plazos, las resoluciones, la invalidación por cambios de cámara y el modo de carga limitada.

El [ensayo de cámaras](../tests/fitting.test.ts) comprueba las frecuencias de 30, 60, 90, 120 y 144 Hz, también con saltos. El [banco de Electron](../tools/benchmark-desktop.mjs) admite opciones de diagnóstico independientes de la aplicación distribuida.

- `--trace-passes` crea una compilación temporal, sigue las vistas por fotograma y mide los tiempos de CPU de preparación y envío. En la GC-23 distingue entre tramos abiertos y cubiertos. `passes.byCell` agrupa por sector al entrar en la función de dibujo. Da la distribución de tiempos de CPU por vista y las coincidencias de cámaras auxiliares en cada sector.
- `--trace-gpu` añade consultas `EXT_disjoint_timer_query_webgl2` a una de cada cuatro llamadas de cada cámara principal o auxiliar. El código consulta resultados en fotogramas posteriores. `passes.gpu.bySecond` agrupa cada consulta por el segundo del fotograma que la lanzó, medido desde el primer aviso del compositor. Cada grupo incluye `slowestDraw`, el mayor intervalo de CPU entre dos inicios de dibujo de ese segundo. El último grupo puede tener un único fotograma sin intervalo completo. Descarta los intervalos invalidados por el controlador y los resultados aún pendientes al cerrar. Los valores del controlador pueden incluir esperas y no se suman para calcular FPS.
- `--trace-startup` registra la espera en WebGL durante la apertura. Identifica las cargas con datos de al menos 65.536 píxeles. `--sync-uploads` añade en una pasada aparte una llamada a `finish()` antes de cada una. Se registra por separado el coste de la llamada y el de entregar los datos. El segundo modo altera la cola de trabajo. Ninguno mide por sí mismo el ancho de banda de la GPU.

## Comparación de dos paquetes en el mismo circuito

Tras extraer los ZIP de pruebas, ejecuta el mismo guion con el mismo Electron en los dos paquetes. El argumento `--candidate-dir` apunta al directorio `Contents/Resources/app` de la aplicación de Mac o a `resources/app` en Windows. El comprobador lee la versión del paquete de pruebas, registra el nombre del módulo de entrada y utiliza el perfil temporal habitual. Por ejemplo, en macOS, con ambas carpetas de extracción en la raíz del proyecto, se puede ejecutar esta secuencia.

```sh
for carpeta in anterior actual
do
  node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs \
    --candidate-dir "$carpeta/JustDrive/JustDrive.app/Contents/Resources/app"
done
```

Para comparar el mismo control de velocidad conviene ejecutar las dos pasadas con el mismo código del comprobador. Conserva el orden de las pruebas, el tiempo de carga, las velocidades muestreadas y la distancia. El perfil es nuevo en cada lanzamiento pero los controladores y el sistema pueden reutilizar cachés.

## Reflejos bajo carga y extremo norte del solar

En Alta con HDR y ajuste automático, [FrameBudget](../apps/web/frame-budget.ts) observa las mismas marcas de tiempo que la escala de la escena. Modera los reflejos si en unos 240 ms hay al menos cinco intervalos por encima de 18,5 ms o si dos ventanas consecutivas contienen al menos dos cada una. Los intervalos de 125 ms o más reinician el muestreo. Siguen figurando en el historial de fluidez. Una interrupción intencionada como abrir el menú reinicia el detector.

En modo reducido se piden al menos 31 ms entre caras del entorno y 46 ms entre imágenes del firme mojado, con excepciones por cambio de inclinación o entrada y salida de túnel. A paso lento, el entorno ya espaciaba las caras fuera de los túneles. A 120 Hz se puede adelantar una imagen del firme para separar ambos trabajos. La escala, la física y los retrovisores conservan sus propios plazos. Se recupera la cadencia normal al acumular tres segundos de ventanas con menos de dos retrasos por ventana y volver a escala completa. Solo una carga sostenida puede reducir la resolución. La [traza de Electron](../tools/benchmark-desktop.mjs) guarda las transiciones observadas en `continuous.reflectionRate` con el índice de imagen.

Con Vite en el puerto 5173, ejecutar estas órdenes de una en una. El [control con reloj sintético](../tools/reflection-pressure.mjs) cuenta envíos reales de WebGL en tres fases. Para la frecuencia de presentación hay que usar la traza de Electron.

```sh
node tools/street-cost.mjs --rain --reflection-pressure --street-tree --solar-north --walk-pairs
node tools/street-cost.mjs --rain --reflection-pressure --street-tree
node tools/street-cost.mjs --rain --reflection-pressure --street-tree --mall --night --gallery
node tools/street-cost.mjs --rain --reflection-pressure --street-tree --tunnel --night
node tools/street-cost.mjs --solar-north --north-lot
```

El [levantamiento del solar](../geo/hoya_solar.py) utiliza los dos vuelos ya registrados en [north.json](../geo/north.json). Desde la raíz, `.venv/bin/python geo/hoya_solar.py` regenera las [polilíneas y manchas](../core/hoya-spur.json). Se comparan el eje y dos bandas paralelas a 3,8 m a ambos lados. Se toman 50 muestras en el tramo central de cada segmento. Se conserva la mediana de las diferencias por brazo. La densidad y la altura de las matas son recreaciones. El apoyo del matorral y las piedras se interpola sobre los mismos dos triángulos de cada cuadrícula de 5 m del solar. La sombra difusa de las manchas se calcula en el material del terreno y las ramas aprovechan el dibujo agrupado del arbolado.

Además de las distancias fijas, `node --import tsx tools/landing-start.mjs --mixed` simula 2.304 arranques en los dos pasos, con semilla 734275. Combina los doce vehículos con una distancia de 5,50 a 8,50 m, una presión del acelerador del 46 al 100 % y arranque entre los pasos 237 y 617 a 120 Hz desde el inicio del cruce. La prueba conserva la trayectoria del coche incluso si alcanza al peatón. Compara el reloj de marcha sin reacción y el adaptado. Para comparar revisiones se cotejan los mismos parámetros y la misma trayectoria de control en cada fila. La orden admite una semilla de 32 bits tras el argumento. Se usó `node --import tsx tools/landing-start.mjs --mixed 20270101` para validar la decisión ya fijada. Para repetir el control en `0faede4`, usar en esa copia el mismo archivo de prueba de la revisión nueva.

### Arranque progresivo de los turismos

En las aproximaciones urbanas con perfil de conductor, [takeUp](../core/manners.ts) modula la aceleración disponible al soltar el freno. Parte del 46 % en el perfil prudente, 53 % en el previsor, 65 % en el regular y 79 % en el decidido. En mojado la fracción inicial se multiplica por 0,88. Hasta 0,72 m/s se aproxima progresivamente al límite previo de cada conductor. El cálculo mantiene las restricciones de adherencia y pendiente, la reacción al abrirse un hueco y la frenada que pida la cola. Se conserva la indicación de freno si ya estaba aplicada al salir desde reposo y el coche aún no supera 0,05 m/s. Las maniobras de marcha atrás tienen su propio control.

Para comparar, ejecutar `node --import tsx tools/district-queues.mjs --substeps --starts --strict` en cada revisión con el mismo archivo de prueba. El registro incluye la primera muestra de velocidad positiva y el primer paso por encima de 0,05 m/s. La prueba `node --import tsx tools/district-queues.mjs --trace --starts 27` permite comprobar la espera corta de Hoya en ambos sentidos.

### Tareas del navegador al iniciar la marcha

Con la aplicación compilada, `node tools/benchmark-desktop.mjs --gc23 --night --trace-programs --trace-presentation --trace-pressure --trace-tasks` recoge tareas completas de al menos 1 ms con la misma referencia temporal del compositor. Se limita a la salida corta norte. El [registro](../tools/frame-tasks.mjs) clasifica los 18 solapamientos mayores de cada intervalo por proceso, hilo y tipo, omitiendo argumentos, identificadores y nombres de usuario. Los eventos de inicio y fin separados quedan fuera. El coste de observación puede alterar la carga de trabajo. Hay que separar estos ensayos de los recorridos normales.

## Carga del equipo y pausas del navegador

Con `--trace-pressure` se puede estudiar la carga de CPU de todo el equipo en cada segundo de captura. La [herramienta de análisis](../tools/pressure-bins.mjs) opera sobre los archivos ya cerrados y agrupa por separado las versiones y las salidas que inspeccionan el tráfico. Conserva todos los intervalos. Los umbrales del 50 % y el 80 % solo dividen la tabla. La carga incluye el juego y otras aplicaciones.

```sh
node tools/pressure-bins.mjs docs/alta-v79.json docs/alta-v79b.json docs/alternas-v79.json
```

Las dos series temporales se inician y terminan con unos milisegundos de diferencia. Para estimar cuál era la carga se toman todas las muestras que pueden solaparse con el segundo en que empezó el intervalo, admitiendo ese desfase y 1 ms por redondeo. Si abarcan más de una banda, la fila queda como `mixed`. Si falta un contador o el reloj de CPU abarca menos tiempo que la conducción, figura como `unknown`. Se aplica el mismo criterio a la ventana del mayor pico, conservando su duración completa. Las observaciones de CPU son medias entre dos lecturas.

[El resumen de los recorridos](../tools/high-routes.mjs) conserva en `longFrames` las pausas que detectó el navegador, incluso cuando no identificó scripts. Sus tiempos empiezan al iniciar el observador. Los de `continuous.peaks` parten de la primera llamada de animación. Son mediciones distintas de un posible mismo episodio y no se suman.

## Visibilidad de calles por grupos de triángulos

[DrawSpan](../apps/web/draw-span.ts) construye una jerarquía al preparar los lotes estáticos con desvanecimiento por distancia. Cada hoja encierra ocho triángulos consecutivos. Los niveles superiores agrupan ocho cajas cada vez. Se guardan los mínimos y máximos en seis valores de 32 bits con 26 cm de margen. Las pruebas de los dos extremos descienden hasta las hojas. El descarte por distancia solo se aplica con traslación pura, material con niebla y sin sustitución de material.

En la vista principal y los espejos se inspecciona el interior de los intervalos opacos de al menos 4.096 triángulos en bloques de 512. Para separar dos llamadas deben quedar fuera al menos tres bloques consecutivos. La primera llamada usa el intervalo de la geometría. La devolución de control después del dibujo restaura ese intervalo y envía los demás grupos con la misma cámara, material y matrices, en el orden de origen. Se reservan los grupos al preparar la calle. Las sombras conservan el recorte de extremos con el volumen de la luz. La captura de la calzada mojada conserva el lote entero.

Para comparar con las cajas anteriores de 64 triángulos, arranca Vite y ejecuta una orden cada vez. [El control de píxeles](../tools/span-cost.mjs) repite cada versión y distingue los píxeles que varían al repetir la misma imagen. La opción `--street-tree` permite comprobar solo geometría e imagen en lugar de `--tree-gpu`. Los tiempos emparejados de GPU con cámara quieta excluyen navegación y simulación.

```sh
node tools/street-cost.mjs --solar-north --walk-pairs --rain --tree-gpu
node tools/street-cost.mjs --rain --tree-gpu
node tools/street-cost.mjs --mall --night --gallery --rain --tree-gpu
node tools/street-cost.mjs --tunnel --night --rain --tree-gpu
```

## Coincidencias en el dibujo de espejos y reflejos

A baja velocidad una cara del mapa de entorno y un espejo podían coincidir cada ocho pasos, incluso cuando había tiempo libre entre medias. [MirrorRefresh](../apps/web/mirror.ts) detecta esa coincidencia en Alta, con la calzada mojada activa, sin reducción de calidad y cuando faltan más de dos pasos para la siguiente cara. Durante los 60 ms siguientes puede aprovechar un hueco libre para adelantar un único espejo hasta dos pasos. Mantiene el plazo de los demás y el refresco inmediato al girar la cabeza. Un salto atrás en la repetición cancela el adelanto.

Para determinar qué se dibujó al mismo tiempo, el [observador](../tools/scene-study.mjs) guarda el índice del fotograma al iniciar cada consulta de GPU. El instante por sí solo resulta ambiguo cuando se presentan dos imágenes con el mismo reloj de física. Con `--trace-mix` se mide una de cada cuatro llamadas de cada cámara y cambia la posición elegida dentro del grupo. En `gpu.byViewSet`, `span` mide el intervalo entre comienzos del dibujo. Las duraciones de las consultas de GPU no se suman para calcular los FPS.

```sh
node tools/benchmark-desktop.mjs --moving --sunset --trace-mix --trace-work --trace-clock --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-mix --trace-work --trace-clock --trace-programs
```

Con `--trace-pressure` el proceso de pruebas lee los contadores de tiempo de CPU de todo el equipo aproximadamente cada segundo. `pressure.host.intervals` guarda el final del intervalo y el porcentaje de tiempo ocupado, ponderado por el tiempo de cada núcleo. Un valor nulo indica contadores discontinuos o sin avance. La lectura incluye el juego, carece de datos de procesos y solo sirve como contexto. Se inicia antes que la captura de fotogramas, por lo que ambos intervalos de un segundo pueden estar desfasados. El monitor de energía de Electron conserva su propio reloj. Ninguna de las dos mediciones da la temperatura ni la ocupación de la GPU.

## Visitas en las dos galerías de Siete Palmas

[galleryWalks](../apps/web/gallery-walk.ts) divide las fachadas por los huecos de las puertas, el rótulo de acceso y las lamas de ventilación. Busca tramos continuos de 5,8 a 15 m sobre la acera, a 1,04 m de la fachada. Se cotejan la anchura del paseo, el fondo de la acera y la distancia a los apoyos, incluidos los de las caras vecinas. Las posiciones se calculan con independencia de la cámara y del nivel de detalle de los expositores.

[visitors](../apps/web/gallery-walk.ts) usa la hora de salida, la preferencia de peatones y la actividad del distrito. Cada caminante acelera y frena en 0,55 s. Las parejas avanzan en fila con 20 centésimas de desfase. Al detenerse miran el escaparate, conversan o consultan el móvil. Una [bolsa de papel](../apps/web/shopping-bag.ts) sujeta por las asas sigue la mano izquierda de algunos visitantes. Comparte geometría y se oculta al reasignar el modelo a otra persona.

## Espera antes de pisar el paso de Hoya

En conducción libre, [Traffic](../core/traffic.ts) guarda dos demoras en segundos, una por paso. Durante los últimos 0,55 s de la mirada desde la acera, [checkLanding](../core/landing-watch.ts) vuelve a proyectar el cuerpo de cada vehículo sobre los ejes locales de las bandas. Tiene en cuenta el sentido de marcha, la anchura, los voladizos y el tiempo para despejar el carril afectado. Un vehículo parado sobre el paso también prolonga la pausa. El jugador puede frenar o seguir, de modo que se comprueba su velocidad actual en cada decisión.

Un turismo simulado que termina su tramo en ese mismo paso puede reservar la parada. Para confiar en esa reserva debe poder frenar a 2,7 m/s² y conservar al menos 3,1 m más el avance de un paso de simulación. Tratarlo siempre como si fuese a mantener la velocidad produjo esperas innecesarias en 19 de 48 recorridos. Durante los primeros pasos se sigue también el giro reservado o la continuación única hasta dos tramos antes de las franjas. Al norte, proyectar en línea recta desde la curva hacía que pareciese que el conductor iba a invadir el paso. Sin esa comprobación la cola del sur provocaba pausas de hasta 7,45 s en la semilla 27.

La proyección del coche del jugador incluye hasta 2,4 s de aceleración positiva con un límite de 3,8 m/s². En el primer paso se comprueba si queda sitio para detenerse en 0,26 s. Se reservan 30 cm antes del bordillo. Si se ha bajado de la acera, solo se permite iniciar la pausa en la franja exterior de las bandas, con 80 cm hasta el carril y comprobando la separación lateral con el vehículo que se acerca. Se tarda 0,36 s en recuperar el ritmo. Dentro del carril puede cambiar de ritmo sin detenerse.

Si el coche del jugador arranca en línea casi recta a menos de 19 m durante la primera parte del cruce, se estima cuándo pasarán el frontal y la zaga. La decisión considera la orientación y anchura del coche, la aceleración y el desfase entre acompañantes. En el primer carril se puede acelerar el paso. Antes del segundo se puede acortar si queda espacio hasta que pase la zaga. Si otro vehículo en movimiento se acerca al paso en el momento de decidir, se descarta la maniobra. Al soltar el embrague, la aceleración inicial puede durar poco. Antes del segundo carril se actualiza la estimación del tiempo hasta que pasa la zaga. Si el coche pierde empuje y sigue rodando, se comprueba si queda hueco por delante antes de volver a acelerar el paso. Se recupera el ritmo habitual cuando el vehículo pasa, se detiene o se aleja, al aproximarse a la otra acera o tras un máximo de 4,5 s de paso rápido o 7,5 s de paso corto. Se trata de una reacción a un arranque imprevisto, sin control del freno del jugador.

Si el centro del coche está a 8 m o menos del paso en el eje de la vía, la reacción empieza al superar 0,20 m/s. Más lejos se exigen 0,33 m/s. En ambos casos se necesita una aceleración de más de 0,95 m/s². Si no da tiempo a cruzar antes de que llegue el coche, al acercarse al segundo carril se puede reducir la marcha al 15 % de su ritmo habitual. Para ello, el arranque tiene que producirse a menos de 8 m y deben quedar más de 1,31 m hasta el lateral del coche. Si el primer ritmo elegido no basta para librar el frontal, el límite de velocidad de referencia pasa de 2,38 a 3,04 m/s. La distancia real por muestra de la pareja incluye la aceleración al inicio, la deceleración antes de la acera y un desfase longitudinal de hasta 19 cm. El límite de desplazamiento por muestra a 120 Hz se comprueba con la derivada máxima de ese desfase. Una pérdida de empuje con el motor en marcha debe durar al menos 0,18 s antes de replantear el cruce del segundo carril. El motor calado permite adelantar la evaluación, conservando el avance por inercia.

La dirección de la mirada depende del lado de llegada del coche y del sentido de cruce. Su intensidad sigue la transición del paso y se atenúa a medida que el peatón se apresura. La inclinación del tronco alcanza 0,17 rad. Se compensa la rotación en el pantalón, se desplazan cuello, hombros y mochila y se conserva la posición de las suelas. El pantalón corto reutiliza los anillos de la pernera para formar rodilla, gemelo y tobillo con una segunda sección de color. Al cambiar de persona se restituyen los tonos y el perfil. Con Vite activo, `node tools/street-cost.mjs --solar-north --hurry` comprueba la orientación real del cráneo y del torso en las dos figuras tras dibujar la escena. Repetir con `--solar-south` y con `--night --rain`.

La demora acumulada, que puede ser negativa al apresurarse, se descuenta del tiempo del paso en las dos aproximaciones, incluida la anticipación en el tramo anterior. El dibujo y los contactos usan esas mismas posiciones. La repetición guarda las demoras y, durante la frenada, la espera y la reanudación, la hora, el ritmo relativo, el estado de la pausa y la decisión de cambiar de velocidad. El reloj peatonal interpola a 120 Hz entre las decisiones de 30 Hz. Una grabación antigua sin ese dato conserva la sincronización original.

## Fachadas por sectores y luz sobre el pavimento

[sectorSpan](../apps/web/draw-span.ts) calcula durante la carga cajas de 64 o 128 triángulos consecutivos en lotes de calle de al menos 1.536 triángulos. Mantiene el orden, la geometría compartida y un margen de 25 cm. Se conserva desde el primer grupo que puede verse hasta el último. Cada cámara y cada sombra recuperan el intervalo original tras el dibujo. Se excluyen los lotes con grupos, intervalos o funciones de dibujo propias, así como los sectores que llegan durante la marcha. Las pruebas por parejas aconsejaron conservar el intervalo completo de estos lotes al dibujar el reflejo oblicuo de la calzada.

El recorte se aplica también a los hijos de los lotes divididos, al parque y al complejo deportivo. En los lotes ordinarios cuyo material descarta por distancia a la cámara, se usa el punto más cercano de cada caja de 64 triángulos. La exclusión radial se limita a traslaciones, niebla lineal y material propio con niebla. Se mantiene el tratamiento por profundidad de los hitos y la proyección independiente de las sombras. El [comparador de vistas](../tools/span-cost.mjs) restaura los intervalos anteriores sobre las mismas mallas y comprueba la imagen frontal, el retrovisor y el reflejo en orden A, B, B, A.

En la [recta del solar](../apps/web/hoya-landing.ts) los dos vados y la acera usan la distancia longitudinal desde el extremo sur para colocar las juntas. El bordillo tiene dos caras verticales y un bisel de 26 mm. Las losas húmedas de Hoya y Felo reutilizan un nivel borroso de la [textura de la calzada](../apps/web/weather.ts). El brillo depende de la película de agua, el ángulo de visión y las juntas. Se atenúa entre 12 y 32 m para limitar el error de proyectar la acera sobre el plano de la carretera.

Los [faros con textura](../apps/web/spotlight.ts) dejan de iluminar fuera de los límites de profundidad o de las coordenadas del proyector. Ahí aparecía la intensidad completa de la lámpara en una franja a los pies del coche. Se conserva la lectura de la textura para que el cálculo de las derivadas siga siendo válido. Se puede comparar el mismo encuadre de Pintor Felo Monzón [antes](media/felo-haz-anterior.png) y [después](media/felo-haz-76.png).

## Visibilidad de los centros comerciales y el relieve

[DrawSpan](../apps/web/draw-span.ts) acota el principio y el final de una llamada de dibujo. En la avenida de Pintor Felo Monzón se indexan los vértices coincidentes al preparar los centros comerciales en la carga inicial. Al viajar se puede usar el orden original sin indexar. Las cajas de 768 triángulos se calculan sobre las posiciones reales en ambos casos. [El horizonte](../apps/web/horizon.ts) calcula cajas de diez por diez celdas que incluyen el borde compartido. Se publican al mismo tiempo que la malla de relevo.

Cada cámara vuelve a calcular la intersección en coordenadas locales, incluida la proyección oblicua del reflejo. Hay un margen de 25 cm. El descarte por profundidad de niebla se limita al comercio y se omite en las sombras. Después de cada pasada se restituye el rango de la malla. [La comparación WebGL](../tools/span-cost.mjs) conserva las sombras, alterna el orden de las parejas de medidas y comprueba los cuatro canales de cada píxel en dos destinos de dibujo.

Con el servidor de desarrollo en el puerto 5173, ejecutar una sola prueba cada vez. Para medir las otras cámaras fijas, sustituir `--mall` por `--solar-north`, `--tunnel` o dejar el lugar por defecto.

```sh
node tools/street-cost.mjs --mall --rain --night --wet-gpu
node tools/street-cost.mjs --mall --shop-steps
node tools/street-cost.mjs --solar-north --walk-pairs
node tools/street-cost.mjs --solar-south --walk-pairs --rain --night
```

## Cruces en pareja y frenada con carga

[Los dos residentes](../core/traffic.ts) conservan la reserva del paso y comparten el reloj de la simulación. Siguen dos trazados separados 1,08 m. Su velocidad aumenta y disminuye en el primer y último 6 % del tiempo de cruce. La ventaja entre ambos alcanza 38 cm. Las dos figuras se incorporan a la lista de personas de la escena, que se consulta también al comprobar los contactos. La dirección de la mirada está programada. En conducción libre, la [decisión de salir](../core/landing-watch.ts) puede alargar la última pausa si se aproxima un vehículo.

[El apoyo](../apps/web/street-gait.ts) interpola las dos caras de cada franja antes de colocar la suela. [La sombra de contacto](../apps/web/sole-shade.ts) usa una sola malla con capacidad para 28 suelas, oculta la sombra de un pie al separarse 12,5 cm del suelo y reduce su opacidad entre los 20 y los 30 m de cámara. [La prueba de los vados](../tools/landing-people.mjs) contrasta las alturas con los triángulos dibujados, con la demanda fija de las 17:40 y con dos ciclos por paso.

```sh
node --import tsx tools/landing-brake.mjs --pairs
node --import tsx tools/district-queues.mjs --solar-through --starts --substeps --pairs --strict
node --import tsx tools/district-queues.mjs --solar --starts --substeps --pairs --strict
node --import tsx tools/loaded-stop.mjs
node --import tsx tools/loaded-stop.mjs --wet-control
```

Para repetir [las frenadas con carga](../tools/loaded-stop.mjs), las ruedas parten en rodadura a 40 km/h, en punto muerto, 68 m antes del extremo del tramo. Se mantiene la dirección centrada y una demanda de freno de 0,46 o 1 hasta un segundo después de la detención. La distancia integra el movimiento del centro de masa. La deriva lateral se calcula en la referencia de la carrocería para que un pasajero a un lado no cambie el punto inicial. Se incluyen las siete configuraciones y los dos sentidos del tramo 26556. El segundo comando mantiene la adherencia de firme mojado al retirar el agua. Acumula la magnitud de las cuatro fuerzas de resistencia en N·s e identifica la fracción máxima de carga soportada por el agua en cada ensayo.

## Frenada ante los pasos del solar y visibilidad del arbolado

En las aproximaciones a los nodos 27324 y 27325, [Tráfico](../core/traffic.ts) reserva la línea de detención al detectar la demanda de cruce. Las colas, los semáforos y el resto de restricciones siguen limitando la velocidad por separado. [El cálculo de velocidad](../core/manners.ts) toma la distancia disponible hasta el punto de parada del centro del coche. Los perfiles usan 1,25, 1,50, 1,85 y 2,08 m/s² como valores de planificación, con una reducción del 10 % en mojado. También se respeta el límite de planificación que fijan la pendiente y el apoyo de las ruedas.

La velocidad prevista para el paso siguiente reserva lo que recorrerá el coche a esa velocidad. Si la desaceleración necesaria supera la habitual, el controlador pide un 7 % más que la necesaria mientras esta última quede por debajo del 60 % de la capacidad de frenado. Si la alcanza, aplica la curva de emergencia. La integración limita siempre la frenada al agarre calculado. Los márgenes son parámetros de simulación. Se verifican con una [prueba de bajada en mojado](../tests/hoya-landing.test.ts) y con las [256 aproximaciones](cesiones-v74.json).

```sh
node --import tsx tools/landing-brake.mjs
node --import tsx tools/district-queues.mjs --solar-through --starts --substeps --strict
node --import tsx tools/district-queues.mjs --solar --starts --substeps --strict
node --import tsx tools/fleet-cost.mjs
```

La primera prueba observa a un coche a 8,4 m/s con un peatón en el paso. La segunda cubre ambos sentidos de la recta desde 9 m antes del primer cruce hasta 9 m después del segundo. El coche de prueba sigue el carril y frena ante peatones y vehículos. Sus topes de 4,95 y 6,25 m/s hacen coincidir la llegada con el peatón del extremo opuesto. La tercera repite tres arranques y paradas por salida. La cuarta mide únicamente las búsquedas de [la flota](../core/fleet.ts). La lista de candidatos se renueva al recorrer 160 m o cambiar el número de circuitos. La comprobación de distancia para activar cada circuito sigue siendo exacta. La [transición a simulación local](../core/transfer-bends.ts) usa la misma curva a ambos lados de los giros desde Ceros e Isaac Newton hacia la carretera de los Tarahales.

En Alta, [las copas](../apps/web/canopy-batches.ts) se agrupan por la posición del tronco cuando el sector tiene al menos 1.024 instancias y se extiende 55 m o más en un eje. Un grupo de menos de 192 instancias se combina con otro. Se conserva el margen de 1,5 m para el viento. La prueba de GPU agrupa de nuevo las mismas hojas en la misma escena para comparar la vista principal manteniendo fijas las sombras, los reflejos y los espejos.

Con el servidor de desarrollo en el puerto 5173, se puede añadir `--mall`, `--tunnel` o `--solar-north` a cada orden de `street-cost`. Las dos primeras cuentan los seis fotogramas. La tercera mide 96 pares con consultas de GPU y compara los píxeles. La última orden usa Electron y una compilación temporal instrumentada.

```sh
node tools/street-cost.mjs --night --rain --whole-canopy
node tools/street-cost.mjs --night --rain
node tools/street-cost.mjs --night --rain --canopy-gpu
node tools/benchmark-desktop.mjs --moving --sunset --trace-work --trace-presentation --trace-programs --inspect-ms 51000
```

[El registro de trabajo](../tools/drive-work.mjs) separa los pasos de simulación, la actualización de la población, las decisiones a 30 Hz, la preparación de la escena, los vehículos lejanos, el dibujo y el resto de la llamada. El intervalo desde su final hasta la entrada en la siguiente llamada puede incluir la espera de sincronización, otros procesos y el compositor. Para observar la presentación efectiva se necesita además `--trace-presentation`. Las marcas no se incluyen en el juego distribuido.

## Geometría de aparcamiento y cesiones en Hoya

En la vista cercana, la pintura, las molduras y las cuatro ruedas de cada modelo comparten únicamente vértices idénticos en todos sus atributos. El [generador](../tools/parking-detail.mjs) guarda los índices completos como diferencias de 16 bits. Durante la lectura se valida el orden de aparición y se obtiene la primera copia de cada vértice. Al preparar el primer ejemplar de un modelo, [RowModels](../apps/web/row-models.ts) copia una vez sus atributos compactos. La pintura lejana reutiliza esos datos y traduce sus índices originales. Los coches de las filas que se cargan al acercarse usan la geometría cercana sin quedar retenidos en el registro de coches fijos.

La descarga opcional crece en 121.701 bytes respecto a `157523f`. El coche de origen sigue en memoria. El [ensayo WebGL](../tools/parking-cost.mjs) cuenta el tamaño de los atributos e índices enviados para esas seis piezas por coche, sin estimar la memoria total de la aplicación. Con Vite activo en el puerto 5173, `node tools/parking-cost.mjs` compara dos cámaras con los mismos coches en la misma escena. Para cada vista alterna 96 pares tras 24 fotogramas de calentamiento. La lectura de píxeles se hace fuera de las consultas de GPU.

Los dos paseos del solar comparten un registro independiente del sector en el que esté el conductor. Los horarios de [actividad de barrio](../core/district-demand.ts) añaden de cero a tres coches por sentido en los circuitos que recorren el segmento 26556. Los seis identificadores se añadieron al final del horario para conservar el perfil y la hora de los demás. Las cesiones de [Lomo La Plana y Tarahales](../core/crossroads.ts) consultan la trayectoria de quien tiene preferencia también en los segmentos anteriores al cruce. La espera se hace 65 cm antes de entrar en la curva, con margen variable por conductor y por adherencia. Si el coche ya no tiene recorrido para frenar, termina el giro.

```sh
node --import tsx tools/district-queues.mjs --solar --starts --substeps --strict
node tools/benchmark-desktop.mjs --solar-north --sunset --trace-flow --trace-programs
node tools/benchmark-desktop.mjs --solar-south --night --crawl --trace-flow --trace-programs
```

La primera orden mantiene idénticos el arranque y las tres frenadas del coche de prueba por semilla. Usa los dos cruces en sus instantes reales y espera de pie en los descansos. El resto de los paseos necesita la escena. Las otras dos órdenes prueban los dos destinos del menú en Electron con registro del movimiento de los actores. Para comprobar las aceras con Vite, ejecuta `node tools/park-front.mjs aparcamientoHoya --jpeg` y repite con `--night --rain`.

## Acabados del tráfico y sección de los dos pasos de Hoya

[La agrupación de piezas](../apps/web/traffic-trim.ts) conserva las normales y el orden de los triángulos. Afecta a los ocho modelos de tráfico detallado. La malla lleva color, metal, rugosidad, emisión y canal de luz por vértice. Cada triángulo toma valores constantes y cada coche dispone de dos uniformes propios para las luces. La carcasa pintada, las lunas, el ocupante, las ruedas, la luz de freno principal y las dos placas de una cara siguen separados. El modelo original también se usa para estacionar y se deja intacto.

La primera versión de la agrupación cambió cuatro píxeles por empates de profundidad entre el embellecedor y la pintura. Al conservar la prioridad del material negro, [la comparación WebGL](../tools/traffic-finish.mjs) vuelve a exigir igualdad exacta en las 32 imágenes. La geometría agrupada ocupa una caja más grande alrededor del vehículo y puede enviar algún triángulo adicional en los límites del encuadre. Los [recuentos por cámara](acabados-v72.json) separan ese efecto del ahorro de llamadas.

Con Vite en el puerto 5173 y Chrome disponible se pueden reproducir las vistas. La lectura de píxeles se hace fuera del ensayo de rendimiento.

```sh
node tools/traffic-finish.mjs
node tools/street-cost.mjs --rain --night
node tools/street-cost.mjs --rain --night --mall
node tools/street-cost.mjs --rain --night --tunnel
node --import tsx --test tests/traffic-cars.test.ts tests/vehicle-light.test.ts tests/hoya-landing.test.ts tests/guillermo-exit.test.ts
```

[El perfil de Hoya](../core/hoya-landing.ts) transforma a la bisectriz las dos aceras y las barras de espera. Cada banda se pinta una vez sobre ambos tramos. La fracción de la huella de cada neumático sobre el paso o la barra regula su adherencia. La altura del labio y la inclinación local intervienen en el apoyo de la rueda incluso en la parte estrecha del acceso. Se prueba el cambio de referencia a mitad de la recta y se comprueba que la franja de aparcamiento se cierra antes de las curvas siguientes.

La posición del vecino se calcula con el mismo reloj desde los dos sentidos. Los ciclos de 41 y 35 s y las velocidades de 1,19 y 1,39 m/s son parámetros de simulación. El vecino llega a la acera opuesta, pasea por el espacio libre y vuelve por el mismo paso. El conductor puede anticipar su llegada durante 2,6 s y comprueba si tiene sitio al salir del cruce. La [inspección de aparcamiento](../tools/park-front.mjs) cruza las plazas con las fachadas y los postes cargados.

## Transferencia de coches en curva y contacto en los pasos de Hoya

Al iniciar una práctica, [Traffic](../core/traffic.ts) sitúa cada coche que ya ha empezado a girar en la curva de su salida prevista antes de comprobar los huecos. Cada reintento vuelve a calcularla. En marcha se respeta la posición ya visible del horario. [La flota](../core/fleet.ts) y la simulación comparten las [trayectorias de Guillermo Santana Rivero](../core/guillermo-exit.ts) y [tres transiciones](../core/transfer-bends.ts) de la zona industrial. La pareja de enlaces distingue los coches que continúan por el anillo de los que entran desde la avenida. La interpolación de alturas del tráfico lejano pasa a consulta directa en esos enlaces porque la posición puede alejarse del eje ordinario.

En [la primera decisión](../core/traffic-motion.ts), el desplazamiento del vehículo recoge solo una fracción de la distancia al objetivo. Se suma la parte restante de ese desplazamiento a la fracción correspondiente de un paso a velocidad constante sobre la tangente. La proyección se aplica hasta 25 ms e incluye el giro de las cuatro ruedas. Se utiliza una sola vez, ligada al chasis y al agente. Se descartan saltos, giros fuertes, marcha atrás y cambios de enlace. En los pasos siguientes se sigue usando la cuerda entre las dos últimas decisiones. El controlador conserva sus posiciones de 30 Hz.

En [los vados](../core/hoya-landing.ts) los dos tramos de cada banda se cortan en la bisectriz del giro y comparten extremos con [la malla de calle](../apps/web/hoya-landing.ts). El cálculo de apoyo recorta el rectángulo orientado de contacto con las bandas. En [la rotonda](../core/escaleritas.ts) usa los segmentos de los círculos y las marcas de la isleta. Se calcula el área de unión para que los solapes cuenten una sola vez. La carga anterior y la dirección de cada rueda modifican la huella. Los coeficientes del firme y el milímetro de espesor son parámetros de simulación.

### Repetir las entradas y salidas de Guillermo

Con los datos preparados y desde la raíz, los dos primeros comandos reproducen las 24 semillas por trayecto. El estudio de Escaleritas calcula el máximo de la variación de rumbo por paso y el producto de la velocidad media por el valor absoluto de la velocidad angular. Este último estima la aceleración lateral de la trayectoria del tráfico. Los límites de las pruebas sirven para detectar regresiones en el modelo.

```sh
node --import tsx tools/escaleritas-flow.test.mjs --exit --substeps --study 42 17 251 27 73 809 1547 113 8 41 931 1777 225 3141 190 999 1 207 907 13 436 629 0 3912
node --import tsx tools/district-queues.mjs --substeps --starts --strict
node --import tsx tools/distant-road.mjs 75
node --import tsx tools/cycle-crossings.mjs
node --import tsx --test tests/guillermo-exit.test.ts tests/traffic-motion.test.ts tools/escaleritas-flow.test.mjs
```

Para comparar con `ed3e624` se ejecutó el mismo observador de la glorieta sobre una copia separada de ese código. Las trazas urbanas de referencia están en [movimiento-v70.json](movimiento-v70.json). El campo `first` de [movimiento-v71.json](movimiento-v71.json) corresponde al arranque y las ruedas de `8b2e7fe`. El campo `after` incorpora además las curvas compartidas. El error se calcula a los 25 ms frente a la interpolación entre dos decisiones consecutivas una vez conocidas ambas. Los tiempos de fotograma se miden por separado.

## Geometría de los coches y el mobiliario de calle

El [molde](../apps/web/car.ts) de cada turismo en movimiento comparte geometrías con los coches aparcados. Los índices de aparcamiento se generaron sobre triángulos en su orden original. Al compactar los vértices repetidos del tráfico se cambiaban también las ruedas y la pintura de los modelos estacionados. Si se creaba la fila después de preparar el tráfico, [la unión de acabados](../apps/web/fleet.ts) leía parte de esos vértices como triángulos consecutivos. La cantidad de vértices del panel combinado podía dejar de ser múltiplo de tres. También fallaba la selección de detalle para vehículos lejanos.

Ahora [la plantilla de tráfico](../apps/web/traffic-cars.ts) compacta una copia al preparar cada modelo. Todos los coches en marcha de la misma carrocería siguen compartiendo esa copia. El molde conserva el orden de las caras y los índices de [la fila de aparcamiento](../apps/web/row-models.ts) siguen señalando los mismos puntos. La [prueba de integración](../tests/row-models.test.ts) crea las doce carrocerías antes y después de preparar la circulación y compara los paneles y cada rueda.

Cada [sector de calle](../apps/web/frame-root.ts) fija sus transformaciones locales después de colocar el último elemento. Cuando cambia el origen se recorre la lista en orden de padres a hijos. Los objetos con transformación identidad copian la matriz del padre y los demás conservan la multiplicación habitual. Se actualizan las dos versiones de cada fachada, aunque una quede oculta, para que las cámaras auxiliares puedan alternarlas. Las luces de los semáforos siguen cambiando de estado. Los actores y las cámaras móviles viven fuera de estos grupos. Cualquier futuro elemento articulado debe quedar fuera de la lista fija. [La prueba de calle](../tools/street-cost.mjs) reconstruye las matrices con posición, cuaternión y escala de cada nodo, y comprueba los 16 componentes.

El [perfil lejano](../apps/web/distant-road.ts) se usa solo para la altura y la inclinación visual de coches de horario a más de 190 m. Las dos estaciones sobre el carril distan como máximo 48 cm de progresión en el eje. Un cambio de arista, relieve o modelo de rasante invalida las muestras. Ante un cambio brusco de pendiente, rumbo, altura o separación se vuelve al cálculo directo. Se comparten la altura y la pendiente entre la carrocería y sus luces. La posición horizontal, el rumbo y la transferencia a la circulación física siguen usando el carril original. [La herramienta de contraste](../tools/distant-road.mjs) compara el centro y una estimación del error vertical en el extremo de la carrocería con el cálculo directo en cada instante.

En Hoya y Siete Palmas, [los troncos y ramas](../apps/web/streets.ts) reciben una textura volumétrica de grietas y zonas de corteza más clara. El detalle se desvanece según el tamaño de un píxel sobre la superficie. La etiqueta de la madera ocupa el signo del canal azul en la copia de color enviada a la GPU. El material recupera ese componente antes de iluminar la madera. Las ramas principales suavizan el codo con los mismos cuatro anillos, sin mover el pie del árbol ni la punta de la rama.

## Continuidad en los cruces escolares y el carril bici

Los [pasos escolares](../core/school-crossings.ts) y los [cruces con mediana](../core/paired-crossing.ts) conservan la autorización de cada tramo al avanzar entre decisiones. La trayectoria de la escalera se vuelve a evaluar con la fracción del peldaño y la del paso doble con la diagonal del refugio. El apoyo en el bordillo se calcula en la nueva posición. La simulación, los contactos del alumno y el registro comparten la postura que se dibuja.

En [Matías Vega Guerra](../core/cycling.ts) se calcula el avance de las bicicletas sobre el eje del carril y el arco de vuelta. Las bielas se quedan quietas al dejar de pedalear. La bicicleta empieza a reducir la velocidad antes del giro con una deceleración de planificación de 1,7 m/s². En el paso central se comprueba la longitud de las guaguas antes de conceder el cruce al peatón. Al terminar el recorrido se respeta la pausa de 18 s y se vuelve a consultar el tráfico para cruzar en sentido inverso. En la versión previa la propia retirada del peatón podía conceder el regreso en el mismo instante, con lo que reaparecía al otro lado con la travesía ya consumida.

En las [incorporaciones simples](../core/crossroads.ts) con dos entradas de sentido único y una salida, el ramal secundario añade un margen al tiempo de paso del vehículo prioritario. [El perfil](../core/manners.ts) usa la separación preferida por encima del mínimo de 0,75 s, la anticipación en la frenada y la reserva en mojado. Se conservan el orden de prioridad, el límite de detención y la obligación de completar una maniobra ya iniciada. Son parámetros de simulación pendientes de calibración en calle.

## Matrices de las luces en cada vista

En Three.js r188, al cambiar de material, el envío de matrices de sombras vuelve a empaquetar el conjunto y ejecuta `uniformMatrix4fv`. En el [tratamiento de las luces](../apps/web/light-blocks.ts) se conserva el primer envío para cada programa y pasada del renderizador, siempre que se mantenga el objeto que contiene las matrices. El filtro abarca las matrices de focos y las sombras de luces direccionales, puntuales y solares en programas estándar. Se comprueba el tipo de la matriz y el tamaño del conjunto. Los objetos que cambian de posición entre materiales, las cámaras y las texturas mantienen su propia actualización. La vía de XR queda fuera de esta reutilización. En los retrovisores, las seis caras del entorno, el agua y la cámara principal cada llamada a `renderer.render` renueva la validez.

Para verificar la optimización con Vite en el puerto 5173 se ejecutan estas comparaciones por separado.

```sh
node tools/park-front.mjs --mall facade mall --night --rain --matrix-gpu
node tools/park-front.mjs entradaHoya houses --night --rain --matrix-gpu
node tools/park-front.mjs --mall --rain --dusk --matrix-gpu facade mall
node tools/park-front.mjs --rain --matrix-gpu houses
```

En [la comprobación de luces](../tools/light-cost.mjs), `--matrix-gpu` cambia únicamente la vía de envío de las matrices en las parejas cronometradas. La verificación aparte intercepta la llamada WebGL, comprueba los componentes de cada matriz omitida contra la última enviada y captura dos dibujos de cada opción para distinguir la variación de la propia escena. La segunda cámara se desplaza 35 cm, gira 0,095 rad y reduce la intensidad de los focos al 36 %. `sent` y `previous` incluyen todas las matrices de 4 × 4 del dibujo, también las de los objetos. `verified` cuenta las llamadas que se pudieron omitir. El recuento de píxeles compara los cuatro canales de la imagen HDR.

## Muestreo de CPU en circulación

```sh
node tools/benchmark-desktop.mjs --moving --sunset --trace-cpu --trace-programs
node tools/benchmark-desktop.mjs --mall --sunset --trace-cpu --trace-programs
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-cpu --trace-programs
```

El [muestreo de CPU](../tools/route-cpu.mjs) solicita una muestra cada 1.000 µs al perfilador de V8 en el proceso de dibujo de Electron. Se realiza una compilación temporal con mapas de origen ocultos que se leen localmente. El controlador de la travesía se inserta en la misma línea del código de entrada para conservar el número de línea original. En la web publicada quedan fuera tanto los mapas como la sonda. Los registros agregados conservan hasta 40 filas por grupo.

- `self` agrupa por función en ejecución, incluyendo la inactividad y el trabajo nativo identificado por el perfilador.
- `caller` agrupa por la función más cercana del proyecto en la pila de la muestra. Si no aparece ninguna se asigna a `(external)`.
- `inclusive` cuenta una sola vez cada función del proyecto en la pila, aunque aparezca repetida. Una misma muestra puede figurar en varias filas.

Las frecuencias de muestreo dependen de la actividad del proceso. Solo indican dónde investigar. Las salidas con sonda se separan de las pruebas habituales en Alta.

## Pasos peatonales entre decisiones

En [el avance peatonal](../core/walker-motion.ts), el controlador proporciona la velocidad y la distancia autorizada al crear la pose de cada caminante. A los 8,33, 16,67 y 25 ms se prolongan únicamente los desplazamientos autorizados. Se respeta el límite de la fase de aproximación al bordillo, la longitud de cada tramo, el punto de detención intermedio y el refugio. Para el paseo se evalúa la curva original a la nueva distancia, incluida la vuelta por el origen. En la calzada se actualizan juntos pies, cuerpo y distancia acumulada. En espera se conserva el apoyo. Las personas de las rutas que ya se evalúan en tiempo continuo siguen por su trayectoria original.

El avance se usa en el contacto, el dibujo y la instantánea del alumno. La próxima decisión se toma a partir de la simulación de 30 Hz. Las repeticiones usan las posiciones grabadas y las lecciones con tráfico programado conservan sus propios tiempos. En [el ensayo de colas](../tools/district-queues.mjs), `--substeps --starts --strict` comprueba también los tres pasos intermedios del alumno frente a los peatones. En Electron, `--trace-flow` contrasta desplazamientos entre imágenes consecutivas de la misma persona en los dos grupos de cruces y el parque. Solo se comparan personas caminando dentro de 170 m, con uno a tres pasos entre imágenes y sin reinicios de trayectoria.

## Movimiento del tráfico entre decisiones

En conducción libre, examen y clase sin guion, el tráfico elige su trayectoria a 30 Hz y el coche del alumno se integra a 120 Hz. Mantener la última posición durante tres pasos concentra el avance de los cuatro en una sola imagen. En `core/traffic-motion.ts`, cada vehículo cercano conserva el último desplazamiento y el giro de menor amplitud. Para los tres pasos siguientes se usa ¼, ½ o ¾ de ese desplazamiento. Es una extrapolación limitada a 25 ms que se descarta al llegar la siguiente decisión. Se conserva el apoyo calculado por la IA, se desenvuelve el giro de la rueda en el sentido de marcha y se prolonga la rodadura de las guaguas. El primer paso sin historia, un cambio de objeto, una discontinuidad temporal o un salto de posición o rumbo mantienen la pose real. Los coches detenidos sin desplazamiento conservan su pose.

La prueba de contacto del alumno y el dibujo usan la misma posición a cada paso. Los conductores, las señales, los peatones y la selección de vehículos lejanos siguen recibiendo el estado de la simulación. No se adelanta el tiempo de decisión. La grabación copia las suspensiones y sus ángulos antes de reutilizar la memoria del fotograma. Las escenas con tráfico programado y las repeticiones mantienen su reloj.

Para repetir la prueba entre decisiones en las mismas 24 semillas se ejecuta lo siguiente desde la raíz del proyecto.

```sh
node --import tsx tools/escaleritas-flow.test.mjs --substeps --study 42 17 251 27 73 809 1547 113 8 41 931 1777 225 3141 190 999 1 207 907 13 436 629 0 3912
node --import tsx tools/district-queues.mjs --substeps --starts --strict
```

`tools/between-steps.mjs` prueba el contacto en cada paso intermedio. Para medir el error geométrico guarda la proyección a 25 ms y espera a conocer la decisión siguiente. La referencia es el punto al 75 % del segmento entre las dos decisiones reales. En Electron se añade `--trace-flow` para comparar el avance entre imágenes de cada vehículo cercano, también disponible con `--trace-walks`. El contador `movement` exige la misma identidad, más de 1 m/s, menos de cuatro pasos entre imágenes y hasta 170 m del alumno en ambas muestras. Se consideran inmóviles los cambios menores de 0,1 mm. Los desplazamientos de más de 20 cm incluyen avances normales a velocidad de autovía.

## Preparación de las ruedas en cabina

La malla de contacto, el giro, la deformación y el ajuste visual de las ruedas del alumno se preparan cuando una vista va a usar el exterior. En cabina se hace una vez antes de los retrovisores laterales que tocan en esa imagen. Si el entorno o el reflejo del asfalto ya han recorrido la escena, se actualizan las matrices del coche antes de dibujar el lateral. El espejo central oculta el exterior. El plano de la carretera, la postura del chasis, los mandos y el cálculo de las fuerzas en las ruedas siguen activos.

Con `--trace-passes`, `passes.playerBody` cuenta los fotogramas y las pasadas con la carrocería habilitada, las proyecciones en fotogramas sin exterior y las vistas que reciben una proyección atrasada. Una pasada con el coche habilitado puede quedar fuera de campo. El tiempo acumulado en `ms` mide solo la proyección de la sombra de contacto en CPU. Para separar el ritmo del bucle de la presentación de Chromium se añade `--trace-presentation` en una salida aparte.

## Cesiones en superficie sobre el paso inferior de Escaleritas

El mapa sitúa el ceda de la avenida en el extremo de un tramo previo a la entrada en la [rotonda](../core/escaleritas.ts). En el acceso este, del ceda al nodo del anillo solo hay 5,59 m. El conductor comprueba si el tramo que une ambos acaba en ese anillo y si su anterior está señalizado. Se reutiliza el recorrido que consulta para seguir a la cola. Se reservan media longitud del coche y otros 80 cm hasta el ceda, y se amplía en 4 m la distancia de comprobación del tráfico que circula por la rotonda. Si ya no es posible detenerse con una deceleración de 4,5 m/s² se termina la maniobra. Se mantiene la comprobación de vehículos delante.

Para los pasos de la avenida con personas que regresan a la acera, [el cálculo de frenado](../core/traffic.ts) usa el reloj del itinerario en curso. Reconoce la aproximación al bordillo durante los últimos 2,6 s antes de iniciar el cruce si el coche no puede dejar atrás el paso con su parte trasera. La previsión se aplica en el último tramo y desde el anterior. Se restringe a pasos sin semáforo de los accesos superiores. Los márgenes son parámetros de simulación.

```sh
node --import tsx --test tools/escaleritas-flow.test.mjs
node --import tsx tools/escaleritas-flow.test.mjs --study 42 17 251 27 73 809 1547 113 8 41 931 1777 225 3141 190 999 1 207 907 13 436 629 0 3912
```

[El ensayo](../tools/escaleritas-flow.test.mjs) sitúa al jugador en la GC-23 hacia el sur a las 22:38. Se recorren 448 m en 35 s a 30 Hz, con aceleración constante durante los primeros 6 s hasta los 14 m/s. La posición del jugador está prescrita. Se comprueba el contacto de los participantes simulados entre sí y con las personas mientras atraviesan los pasos de los tramos 60339 y 64188 dentro de 170 m. No incluye los paseos sobre aceras ni evalúa la física del jugador. La [travesía instrumentada](#localizar-contactos-en-la-travesía) comprueba por separado la conducción con los mandos y la escena completa.

## Localizar contactos en la travesía

```sh
node tools/benchmark-desktop.mjs --gc23-south --through --night --trace-flow --trace-programs
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-flow --trace-programs
node --test tools/flow-trace.test.mjs
```

El [controlador](../tools/corridor.mjs) mueve volante y pedales. La [sonda de circulación](../tools/flow-trace.mjs) de la compilación temporal conserva en `flow.incidents` el primer y último paso con contacto, la cantidad de muestras y la pose de ambos participantes cuando se produjo la mayor penetración. La pareja puede haberse separado entre muestras. La identidad de la persona en pasos sin identificador se aproxima por su estilo, que se puede repetir. Conviene verificar también coordenadas y hora de cruce.

Las comprobaciones de vehículos se hacen en cada paso a 30 Hz, con la geometría de cada modelo y el filtro de nivel del simulador. Se usa una caja de 39 × 46 cm para los peatones próximos al jugador, una vez por paso visible. Un solape registrado en el recorrido del paso inferior puede producirse entre dos agentes de la calle de arriba. Hay que comprobar sus tramos en el grafo antes de atribuirlo a la circulación del túnel. En [el control anterior y posterior](encuentros-v66.json) se aplicó la misma sonda a ambas versiones.

## Prueba de colas e incorporaciones

```sh
node --import tsx tools/district-queues.mjs --strict
node --import tsx tools/district-queues.mjs 17 113 1777 3141 --trace
```

[El ensayo](../tools/district-queues.mjs) usa la red, los circuitos y la circulación a 30 Hz. Parte de la posición del Centro Comercial Siete Palmas y de la salida inicial de Hoya. El jugador sigue el carril y arranca a los 8, 33 y 58 s hasta 9 km/h. Frena hasta pararse a los 20, 45 y 70 s. Se impone el mismo movimiento en las dos versiones para comprobar las decisiones de los demás participantes. Se cuentan solapes de las huellas orientadas a la misma altura, incluidos los autobuses activos, y los contactos del tráfico con los peatones de los dos controladores de la avenida y del paso del parque. Se registra por separado el contacto con el jugador. La opción `--trace` imprime el avance, la velocidad, la distancia, las luces de freno y la espera del seguidor.

La medida del seguidor se limita a menos de 6 m de separación, un desplazamiento lateral máximo de 1,70 m y un coseno de diferencia de rumbo de al menos 0,94. Se cuenta como espera próxima una separación menor de 3,5 m, jugador parado y seguidor por debajo de 0,05 m/s. Se comprueba que mantenga los pilotos de freno y no haya dos encendidos en menos de diez pasos consecutivos. Con `--strict` también se comprueba que, en las semillas 113 y 3141, el coche que cede llegue a detenerse con los pilotos encendidos y complete la incorporación detrás del que tiene preferencia.

En [la circulación del barrio](../core/traffic.ts) se consulta la lista de tramos que ya se usa para seguir al coche de delante. Se comprueban los enlaces cortos, de hasta 18 m, dentro de los próximos 45 m. La [regla de incorporación](../core/crossroads.ts) busca dos entradas y una única salida de sentido único sin semáforo, señal de prioridad ni glorieta. Los cruces con trayectoria guiada conservan su propio control. En los accesos con giro, la orientación del coche puede coincidir con la de la vía principal antes de tener espacio para incorporarse. Durante la aproximación de un vehículo prioritario se conserva la línea de espera.

Al acercarse a una cola, el [modelo de seguimiento](../core/manners.ts) interpola la distancia de cada conductor hacia un mínimo de 2,08 m mientras la velocidad del líder baja de 2 m/s a cero. Se evitan órdenes alternas de acelerar y frenar frente al límite común de parada de 2,02 m. Los tiempos de reacción y márgenes son parámetros de simulación pendientes de contrastar con observaciones.

### Tiempo hasta que el seguidor arranca

```sh
node --import tsx tools/district-queues.mjs --starts --strict
```

La opción `--starts` añade el sentido de vuelta en Hoya (tramo −20021, fracción 0,18). Conserva los conductores y salidas del horario, sin reasignar perfiles. Registra cada arranque tras al menos 0,8 s consecutivos en que ambos coches están completamente parados a menos de 3,5 m de separación. Empieza a contar cuando el líder inicia la marcha y termina en el primer paso en que el seguidor supera los 0,05 m/s. La unidad de `steps` es 1/30 de segundo. Si se pierde el seguimiento o el líder vuelve a detenerse antes, queda el valor nulo. Se mide el retardo conjunto de la situación, la decisión del conductor y el movimiento del coche. Los resultados dependen del itinerario y de los conductores que llegan a colocarse detrás del jugador.

## Apoyo de los paseantes de Hoya del Enamorado

Las aceras junto al parque tienen [baldosas propias](../apps/web/hoya.ts). En ese tramo la generación de itinerarios de la malla general dejaba ambas aceras vacías. Los [dos paseos](../core/hoya-walk.ts) se cargan juntos con el parque. Siguen el eje de referencia de la calle, del metro 15 al 142 por el este y del 25 al 184 por el oeste. En el este la trayectoria se separa hasta 19 cm más del bordillo para rodear la rejilla del árbol en el metro 63,8. Cada persona permanece en su acera. Las franjas de [actividad de Hoya](../core/district-demand.ts), los ritmos de 1,21 y 1,37 m/s y los tiempos de espera al girar son parámetros de simulación. La hora se fija al salir. En la repetición de una incidencia se recuperan esa hora y la densidad guardada en las nuevas muestras.

La [escena](../apps/web/world.ts) conserva los cuatro vértices de las franjas que pisan los peatones, agrupados por acera y por panel de tres metros. Al volver a cargar el sector se sustituyen los de la misma posición. Se proyecta el punto de apoyo en los ejes locales, se elige el triángulo según la diagonal y se interpola su altura. Se mantiene la separación visual de 18 mm que ya usa el modelo del peatón. La [prueba del recorrido](../tests/hoya-walk.test.ts) muestrea un ciclo por acera cada décima de segundo con la densidad de las 18 h. Comprueba los márgenes a las farolas, a las rejillas, a los muros residenciales y a quienes vienen en sentido contrario.

```sh
node tools/benchmark-desktop.mjs --moving --sunset --trace-walks --trace-plates --trace-programs
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-walks --trace-plates --trace-programs
```

La opción `--trace-walks` incluye `--trace-flow`. Tras la medida de tiempos, [la sonda](../tools/flow-trace.mjs) coloca una huella en cada sentido cada dos metros de recorrido. En las 288 posiciones comprueba que existe baldosa, que la huella no está bloqueada y que el apoyo queda a 18 ± 2 mm de la superficie consultada sobre la geometría de la escena. El ensayo usa la posición de referencia del cuerpo. La animación de giro y la flexión de cada pie requieren además inspección visual.

## Construcción de los coches que entran en detalle

El [conjunto de coches de tráfico](../apps/web/traffic-cars.ts) utiliza ocho modelos, con colores de tela, ropa y piel que se repiten cada ocho variantes y pelo cada tres. Para un mismo índice de modelo el identificador de variante avanza 248 unidades cada ocho plazas. Cada 24 plazas coinciden la carrocería y el interior. Se preparan esos 24 casos al cargar una sesión en alta con tráfico. Los demás modos y la apertura del tráfico a mitad de sesión pueden usar la misma caché bajo demanda.

Las matrículas y las pinturas se calculan con el número completo de cada coche. La geometría del interior se clona para que el rango de dibujo del cinturón pueda cambiar sin alterar otro vehículo y el descarte de una instancia respete las demás. La [prueba de identidad](../tests/traffic-cars.test.ts) compara posiciones, normales, colores y el texto de las placas con el constructor directo. También comprueba la independencia de los pilotos, la liberación de geometría y una segunda preparación sin trabajo adicional.

La [chapa y el soporte de la matrícula](../apps/web/car.ts) proyectan sombra. El plano de los caracteres solo la recibe, para evitar dibujar por segunda vez la superficie en el mapa de sombras de los faros. Al preparar la primera cámara se presenta un [acabado de dos caras sin vértices](../apps/web/vehicle-light.ts), con su propio material de profundidad. Así se enlaza esa variante sin tener que esperar a que otro vehículo entre en el haz. Se oculta el grupo al cambiar de cámara y se libera el material de profundidad con el acabado. Las [pruebas](../tests/vehicle-light.test.ts) comprueban que solo hay un emisor en ese grupo y que se libera el recurso.

### Encuentros al salir y cambios de distancia

Al salir en Alta, [la conducción](../apps/web/drive.ts) consulta la flota lejana antes de preparar las cámaras. [La vista](../apps/web/view.ts) deja los coches detallados de la salida en su sitio. Para los demás se consulta la posición que les asigna su circuito a los 5, 10 y 15 segundos. Solo para ordenar la carga se supone que el jugador avanza recto a 5 m/s. Se conservan candidatos cuya separación mínima prevista sea de 230 m o menos. La puntuación suma a ese mínimo el 15 % de la distancia actual para dar preferencia a los más cercanos.

Se preparan como máximo diez coches con su propia pintura, ocupantes y matrícula. La reserva queda fuera de la escena y comparte el límite de 36 coches retenidos con los ya vistos. Se descartan primero las reservas de menor prioridad. El radio de detalle en Alta sigue en 170 m con un 10 % adicional al alejarse tras aparecer. Un coche que se desvía o llega antes de lo esperado puede construirse al entrar en ese radio. La previsión carece de efecto sobre las decisiones de los conductores, las luces y el movimiento.

Una actualización de la física puede sustituir la lista de vehículos próximos. Para dibujar, se consulta esa lista después del último paso de física del fotograma, como ya se hacía con las siluetas lejanas. Las repeticiones mantienen los participantes guardados. [El alumbrado nocturno](../apps/web/night.ts) conserva las fuentes más próximas y una más para graduar la última luz. La selección de la luz trasera se hace entre todos los vehículos a menos de 29 m, con prioridad para la marcha atrás, incluso si otros dos coches ocupan los proyectores delanteros.

Para comprobar el relevo de modelos y las matrículas se usan ejecuciones independientes de las [ocho salidas de rendimiento](#repetir-las-ocho-mediciones-en-alta).

```sh
node tools/benchmark-desktop.mjs --gc23 --night --trace-flow --trace-plates --trace-programs
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-flow --trace-plates --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-flow --trace-plates --trace-programs
```

Con `--trace-flow`, la [copia temporal](../tools/scene-study.mjs) incorpora un [observador](../tools/flow-trace.mjs). Cuenta las altas en el tráfico simulado tras el primer fotograma y los retornos a silueta lejana. Registra aparte las bajas que ya no están en ninguno de los dos conjuntos. Contrasta los participantes de cada fotograma con la simulación y comprueba la unicidad de los identificadores. Comprueba contactos entre vehículos simulados a cada paso de tráfico y registra los contactos del jugador con ellos y con peatones en los puntos donde se resuelve la colisión. El seguimiento empieza al entrar en la conducción e incluye el tiempo anterior al comienzo de la traza de cadencia.

Al atardecer se sustituye `--night --crawl` por `--sunset`. La sonda también mide la separación entre las carrocerías del jugador y los vehículos que le siguen. Cuenta los que circulan en la misma dirección a menos de 32 m por detrás y a menos de 1,70 m del eje lateral, con un coseno de la diferencia de rumbo superior a 0,94. Se excluyen otros niveles de carretera.

Los peatones se toman de la lista real que alimenta la escena. Se conserva una muestra por cada paso de tráfico que llega a dibujarse. Se cuentan las personas en un radio de 170 m, también las situadas detrás del conductor, y se registra el máximo a 42 m. Frente a los vehículos simulados se usa la misma huella de 39 × 46 cm que con el jugador. La distancia mínima solo se estudia cuando ambos centros distan a lo sumo 10 m en cada eje horizontal y pasan la prueba de nivel. Un cruce a desnivel, un peatón en una escalera o una detección con separación nula requieren revisión de la geometría local.

Con `--trace-plates`, [el observador de texturas](../tools/display-uploads.mjs) registra los envíos WebGL desde lienzos de 448 × 112 durante la traza de cadencia. Incluye los coches aparcados. Cada registro guarda la duración de la llamada en CPU, el intervalo entre fotogramas que la contiene y hasta dos posteriores. La coincidencia temporal por sí sola no determina la causa de un tirón. Para comparar con otro paquete de pruebas, usar `--candidate-dir` junto a `--gc23` o `--gc23-south` sin `--through`, `--trace-flow` ni trazas que requieran modificar el ejecutable.

Para investigar los [tiempos de construcción](pruebas.md#activación-del-tráfico-en-pintor-felo-monzón) después de compilar, ejecutar en una sesión de escritorio con Electron.

```sh
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-passes --trace-programs
```

El objeto `passes.traffic` identifica cada alta con el índice de coche, el fotograma desde cero, el sector, la distancia recorrida, el instante y la duración de la función en milisegundos. La sonda se instala únicamente en la copia de diagnóstico y se retira al terminar. La duración de la llamada de JavaScript incluye la construcción de la instancia y su acabado. La subida posterior de geometría y el dibujo se miden por separado.

Con `--trace-passes`, `passes.slowestDraws` guarda las ocho separaciones mayores entre comienzos de dibujo consecutivos. `passes.firstSeconds` conserva la mayor de cada uno de los diez primeros segundos. El registro usa el origen temporal de los intervalos de animación y `probeOffsetMs` indica el desfase del reloj de altas de tráfico respecto a ese origen. El número de dibujo permite asociar un vehículo nuevo con la pasada correspondiente.

El reloj de la función de dibujo usa `performance.now()`. El tiempo entre dos llamadas se divide en ejecución de `render` y tiempo fuera de esa función. La espera de presentación, otras tareas del navegador y la simulación pueden intervenir en este último. La GPU trabaja de forma asíncrona. Las llamadas de dibujo de cada vista se cronometran por separado y su suma puede ser menor que el tiempo de la función completa. El registro descarta el último dibujo si falta el siguiente y ordena las duraciones cuando termina la prueba.

```sh
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-passes --trace-programs
node tools/benchmark-desktop.mjs --moving --sunset --trace-passes --trace-programs
```

### Consultas al controlador durante la marcha

La opción `--trace-passes` registra en `passes.firstReads` las llamadas de Three a `getProgramInfoLog` posteriores al inicio de la medición. Anota el número de fotograma, el instante respecto de la sonda, la duración de CPU de la llamada, si el programa estaba al iniciar la marcha y si tiene la clave de un material de vehículo. Las dos últimas propiedades valen `null` si la biblioteca no expone el programa. Solo se observan consultas que realiza el motor. Se conserva el resultado para el llamador y se retira la sonda al terminar.

Para estudiar el primer reflejo de un coche en Hoya, repetir la salida de noche del apartado anterior y comparar `passes.traffic`, `passes.firstSeconds` y `passes.firstReads`. Una consulta puede aparecer varios fotogramas después de que se cree el coche. Una lista vacía de programas nuevos es compatible con una consulta tardía si el programa ya estaba enlazado y aún no se había utilizado. Los tiempos de CPU incluyen las esperas del controlador. Véanse las [mediciones en Hoya](pruebas.md#primer-reflejo-de-tráfico-en-hoya).

## Recorrer ambos pasos inferiores sin reiniciar

Tras compilar, en una sesión de escritorio con Electron, ejecutar por separado los dos diagnósticos. No abrir los vídeos durante las mediciones.

```sh
node tools/benchmark-desktop.mjs --gc23-south --through --night --trace-programs
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-programs
```

Para asociar las pausas de memoria a cada intervalo de pantalla en la travesía completa, usar el mismo controlador con una sola sonda por ejecución. Se puede sustituir `--gc23` por `--gc23-south` en ambos comandos.

```sh
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-memory --trace-programs
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-gpu --trace-clock --trace-programs
```

[El perfilador](../tools/route-memory.mjs) empieza a los 250 ms de iniciar el recorrido largo y pide detener la captura al finalizar el controlador. Mantiene las ventanas de las mediciones cortas. El registro `memoryFrames` contiene una fila por intervalo completo dentro de la ventana. Incluye inicio relativo, duración y sector al inicio, seguido del tiempo solapado con llamadas de JavaScript y con cada clase de recolección en el hilo principal, todo en milisegundos. Solo hay sector cuando se activa el controlador de la travesía. Las llamadas anidadas cuentan una vez y las pausas que cruzan el límite se reparten entre imágenes. Las tres columnas pueden solaparse y no deben sumarse. La cadencia observada es la de las llamadas del navegador. La instrumentación y el cierre de la captura pueden alterarla.

La salida `memoryFrames.cleanup` divide el cierre del perfil en recepción de la traza (`trace`), parada y recuperación del muestreo de asignaciones (`heap`) y cálculo del resumen (`summary`). Se usan los tiempos de la página al volver de cada operación. La columna `overlapMs` indica cuánto del intervalo de pantalla coincidió con cada fase. No mide tiempo de CPU. Si el mismo intervalo cruza dos operaciones, figura una sola vez. Se esperan dos llamadas de pantalla después de la recogida para poder ver el último intervalo completo.

Al añadir `--heap-first` al comando de memoria se intercambian las dos primeras operaciones. Así se comprueba si el salto acompaña a la misma operación al cambiar el orden. La ventana de las imágenes termina antes de pedir la primera parada. Por defecto, el muestreo de asignaciones sigue activo mientras llega la traza, de modo que el recuento de bytes incluye parte del cierre. Solo deben compararse volúmenes obtenidos con el mismo protocolo. Los ensayos con estas sondas quedan fuera del informe ordinario de Alta.

El [controlador](../tools/corridor.mjs) se inserta en una compilación temporal, sigue los puntos del carril derecho y aplica volante, acelerador y freno en el paso de física. Se comprueba que alcanza los dos segmentos cubiertos y se detiene. El registro incluye los cambios de sector, la desviación respecto al carril, el conjunto de programas gráficos y los intervalos del navegador. Las medidas internas de CPU dejan fuera la espera asíncrona de la GPU. Las [ocho pruebas ordinarias](#repetir-las-ocho-mediciones-en-alta) se hacen aparte con la compilación distribuida.

En las salidas de la GC-23 en alta, [DepartureWindow](../apps/web/sector-queue.ts) recorre ambos márgenes de la calzada elegida a intervalos máximos de cuatro metros. Une las ventanas de 5 × 5 sectores necesarias. Se prepara el primer dibujo antes de presentar la cabina y durante la marcha se muestran los sectores del entorno activo. Se liberan las filas sobrepasadas. Desde 8 GiB declarados, o si falta el dato, se prepara la unión completa. Si el navegador comunica menos de 4 GiB de memoria se mantiene la preparación corta de una fila adicional. La cifra del navegador es una aproximación y puede no representar la memoria disponible para la GPU.

Entre 4 y menos de 8 GiB se guarda un conjunto de sectores dentro de la ventana completa. Se calcula la distancia de cada muestra de los dos arcenes al punto más cercano del rectángulo de cada sector. Se reservan los que estén a 284 m o menos para cubrir 280 m entre muestras. Al cambiar de sector se eliminan únicamente elementos de la reserva. Se recupera la ventana normal al salir de la ruta preparada. Puede haber menos detalle de calle más allá de los 280 m. Se conserva el horizonte de edificios. Las [pruebas](../tests/sector-queue.test.ts) recorren cada sentido a intervalos de un metro y comprueban tanto los arcenes como el centro, la liberación de sectores y la vuelta a la ventana normal.

Para medir ese recorrido en un equipo con más memoria se puede sustituir el valor de `navigator.deviceMemory` en la página de prueba antes de elegir la salida. Esta prueba selecciona el algoritmo de carga. El sistema operativo y la GPU siguen disponiendo de sus recursos físicos.

```sh
node tools/benchmark-desktop.mjs --gc23-south --through --night --trace-programs --reported-4gb
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-programs --reported-4gb
```

[Skyline](../apps/web/skyline.ts) adelanta la petición de las teselas de edificios que pueden hacerse visibles desde los próximos sectores. El [relieve](../apps/web/horizon.ts) calcula cinco de las 161 filas por fotograma desde 81 m del centro de la cuadrícula. En cada tanda acumula las normales de los triángulos en el orden de los índices y deja sin normalizar la última fila hasta recibir la siguiente. Así se distribuye el trabajo de 51.200 triángulos sin cambiar la iluminación en las uniones. Al cruzar a 125 m se transfiere la geometría entera con sus normales. Un salto de posición o la llegada de nuevos datos de relieve puede exigir terminar la actualización en un solo fotograma. La altura de los pies al andar también descarta de antemano las caras de acera cuya envolvente queda fuera de las muestras.

## Ruedas retenidas y regulación de la frenada

Con el freno de mano y la rueda trasera inmóvil, la [fuerza de contacto](../core/vehicle.ts) se orienta en sentido opuesto a la velocidad en la huella. Se incluye el término de giro del chasis a la distancia de cada rueda. La magnitud se limita a 0,8 veces la adherencia disponible y se reduce al aproximarse a la parada. En la [prueba de derrape](../tests/parking-hold.test.ts) se parte de una fuerza lateral residual contraria a la maniobra. Se comprueban dirección, potencia, módulo, bloqueo y disipación en los dos frenos traseros de los doce vehículos, en dos sentidos, hacia ambos lados, en seco y en mojado. Son 96 casos y 192 ruedas.

```sh
node --import tsx tools/emergency-wake.mjs --effects > efectos.json
```

El [ensayo](../tools/brake-effects.mjs) sustituye en memoria únicamente los puntos de intervención del integrador. Comprueba que cada sustitución sea única y que los dos extremos por posición de pedal reproduzcan la referencia normal. Cada rueda recibe en cada paso una petición anterior al ABS y la fracción conservada por la válvula. Cuando la referencia pide cero se comprueba que la válvula entrega cero y se transfiere la fracción neutra. El coche se sigue integrando con sus cargas y límites de contacto. Los [resultados](pruebas.md#frenada-sobre-las-rodadas-en-la-gc-23) incluyen los cruces con el arrastre y la pérdida de carga. El ensayo no está incluido en la aplicación.

Para [separar la corrección del giro](pruebas.md#corrección-del-giro-en-la-gc-23) dentro de la petición de freno, ejecutar el ensayo ampliado.

```sh
node --import tsx tools/emergency-wake.mjs --yaw > giro.json
```

Antes de aplicar el alivio se registra `demandBrake` por rueda y paso. Incluye el reparto de frenada, la asistencia, la temperatura y la regeneración. Tras aliviar la presión para corregir el giro se registra `requested` y tras la válvula del ABS, `modulated`. En los cruces se aplica a la demanda de una de las pasadas la fracción `requested / demandBrake` de la otra y después `modulated / requested` de la referencia elegida para el ABS. Si el denominador es cero, el numerador también debe serlo y se usa una fracción de uno.

Por cada posición del pedal se conservan las 18 paradas de `--effects` y se añaden 16. Para cada uno de los doce cambios de petición se promedian las dos órdenes de sustitución de la demanda inicial y el alivio por giro. Se comprueba que la suma de ambas contribuciones reproduzca el efecto de la petición y que el alivio aporte cero cuando está inactivo en ambas referencias.

Para completar las [ocho bocas y los dos giros](pruebas.md#corrección-del-volante-en-las-ocho-bocas), ejecutar la variante siguiente.

```sh
node --import tsx tools/emergency-wake.mjs --yaw-routes > giro-bocas.json
```

Cada grupo reúne dos referencias y 32 combinaciones. La salida guarda referencias, contadores y efectos medios para cada grupo. `steerSign` indica el signo de la primera mitad de un ciclo sinusoidal de amplitud 0,04 que comienza 0,2 s antes de pisar el pedal y termina 0,4 s después. `extra` indica la mayor prolongación del mando final entre las dieciséis combinaciones de alivio por giro, en pasos de 1/120 s. Se conserva la estela de rodadas de 30 Hz que recibe la física. Las variantes de presión omiten la comparación con la repetición de 10 Hz y el control de 120 Hz, que se calculan aparte en `--following`.

### Comparar el pedal y el giro en las ocho bocas

El [ensayo](../tools/emergency-wake.mjs) mueve el volante durante 0,6 s, con una senoide de amplitud 0,04 sobre el recorrido normalizado. Aplica el freno 0,2 s después de empezar a girar. Se conserva la física de 120 Hz, el conductor de delante y el mismo estado al inicio de las dos frenadas. Los datos se mantienen separados por modelo, tramo y sentido de la primera corrección.

```sh
node --import tsx tools/emergency-wake.mjs --yaw-band > .cache/banda.json
node --import tsx tools/emergency-wake.mjs --yaw-fleet > .cache/flota.json
node --import tsx tools/emergency-wake.mjs --yaw-band --yaw-fleet > .cache/todas.json
node tools/pedal-report.mjs .cache/todas.json .cache/flota.json .cache/pedal.json .cache/Frenada.html
node --test tools/pedal-report.test.mjs
```

La banda corta cubre el Urbano en Escaleritas con 33 posiciones desde el 78 hasta el 86 % de pedal. Las dos opciones juntas repiten la misma banda con los doce coches. El ensayo de flota cubre las ocho bocas al 82 y al 100 %. El [visor](../tools/pedal-report.html) acepta cualquiera de las dos bandas como primer archivo y comprueba la coincidencia del punto común al 82 % con la flota antes de escribir los resultados. El cambio entre posiciones consecutivas se calcula para cada espesor de agua por separado. La diferencia entre películas compara las dos distancias en la misma posición del pedal.

## Regenerar el extremo oriental de Guillermo

Con las tres imágenes de Guillermo del [manifiesto](../geo/north.json) disponibles en la caché geográfica, generar primero la base y después la continuación. Quitar `--check` actualiza las salidas. Las dos palmeras nuevas requieren actualizar también el atlas de iluminación.

```sh
python3 geo/pilar.py --check
python3 geo/guillermo.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/pilar-park.test.ts tests/street-light.test.ts tests/shop-walk.test.ts
```

Con Vite en el puerto 5173, `node tools/park-front.mjs --saramago --jpeg diegoPilarEastWalk diegoPilarEastPlan diegoPilarTrailEast diegoPilarRow diegoPilarParkPlan` genera las vistas del parque y la comprobación de superficies. Repetir con `--rain --night` y con `--low` en pasadas separadas.

Para contrastar el paso oriental y la maniobra en curva, ejecutar también las siguientes pruebas.

```sh
node --import tsx --test tests/guillermo.test.ts tools/guillermo-mesh.test.mjs tests/donante-bend.test.ts
node tools/park-front.mjs --saramago --jpeg diegoPilarGuillermo diegoPilarPasoPlan diegoPilarPaseo diegoPilarPaso
node tools/park-front.mjs --saramago --jpeg diegoPilarAcceso diegoPilarPalmeras diegoPilarSalida
```

El segundo comando necesita Vite en el puerto 5173. El primero construye la calle en memoria. [La sonda](../tools/check-guillermo.mjs) intersecta los triángulos de calzada, pintura y acera y distingue la cota de las rejillas de los alcorques. El clasificador de adhesión y las colisiones del vehículo se comprueban por separado.

### Comparar la geometría con tres vuelos

El [visor del parque](../tools/park-view.mjs) utiliza los nueve JPEG de `diego-palmas`, `guillermo-east` y `guillermo-acceso` de [north.json](../geo/north.json) en `.cache`. Cada nombre lleva los sufijos `18`, `21` o ningún sufijo antes de la extensión `.jpg`. Verifica las huellas SHA-256, el sistema de referencia y el tamaño de los recortes antes de generar la página.

```sh
.venv/bin/python geo/guillermo_access.py --check
node --import tsx tools/park-view.mjs
```

Abre `.cache/parque.html`. La vista combina las ortofotos PNOA del © Sistema Cartográfico Nacional y el IGN, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), con la proyección en planta de las 224 lamas y los 24 apoyos de [la geometría de alta](../apps/web/pilar-park.ts). En Donante compara las dos líneas del paseo con los bordes detectados en cada vuelo. En la senda, comprueba los perfiles perpendiculares al eje de muestreo. Selecciona «Acceso al aparcamiento» para seguir los cambios del eje de la avenida y aislar los puntos medidos de los interpolados. Pulsa sobre el plano para leer las coordenadas UTM. Las cubiertas proyectadas y los puntos de contacto del suelo se comparan por separado porque puede haber desplazamiento por la perspectiva de la toma. El visor funciona sin conexión y queda fuera de los archivos que se cargan al conducir.

### Reproducir las salidas de Guillermo

```sh
node --import tsx --test tools/guillermo-turn.test.mjs
node --import tsx tools/guillermo-turn-view.mjs
```

La primera orden comprueba los 48 giros con los datos del mundo preparados para las pruebas. La segunda verifica la huella de `.cache/guillermo-acceso.jpg` y genera `.cache/giros.html`. Abre ese archivo local para seleccionar coche, sentido y agua. Puedes ocultar la ortofoto o la geometría, seguir el coche y recorrer el tiempo con el teclado. El [visor](../tools/guillermo-turn.html) interpola muestras de posición, orientación y ángulo de las ruedas delanteras cada 50 ms y la muestra final. Las comprobaciones de bordillos, pintura, parada y márgenes usan todos los pasos de la simulación.

En la vista **Aparcamiento** se comparan las dos filas, las siluetas de los coches simulados y los dos pasos interiores con la ortofoto. **Cruce** encuadra la maniobra y **Seguir coche** permite inspeccionar la posición de las ruedas. Desactiva **Geometría** para ver la ocupación que había en el vuelo. La marca de detención sobre el firme actual puede haber cambiado desde la captura.

## Medir las cargas del cuadro y el mapa

```sh
npm run build
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs --trace-displays
```

El [observador](../tools/display-uploads.mjs) se activa solo en la prueba de diagnóstico. En Alta reconoce los lienzos de 1024 × 384 y 1024 × 600 en las llamadas a `texImage2D` y `texSubImage2D`. Suma el tiempo de envío en CPU dentro de cada intervalo de animación. Clasifica los intervalos en cuatro grupos según se haya enviado el cuadro, el mapa, ambos o ninguno. Se ignoran los dos extremos incompletos. El campo `both` cuenta intervalos con los dos lienzos distintos y `maxPixels` recoge el pico de píxeles enviados en un intervalo. Los percentiles de `uploadMs` toman la posición inferior sobre los intervalos con envío.

El coste del controlador y de la GPU puede continuar después de que la función de WebGL retorne. La [comparación de Felo](pruebas.md#cuadro-de-instrumentos-y-navegador-en-felo) mide las llamadas y los intervalos de animación por separado. El comprobador de las ocho salidas rechaza los registros con este diagnóstico.

## Pasajero trasero y transferencia lateral

Los perfiles 5 y 6 de [carga](../core/payload.ts) trasladan una persona de 75 kg a 37 cm del plano medio, a la misma altura y distancia del eje que la pareja del perfil 2. La posición del centro de masa se calcula en los dos ejes horizontales. La inercia de guiñada se refiere al nuevo centro. La pose inicial de la carrocería, las huellas en el firme y el trazado de marcha atrás parten de los mismos puntos físicos.

El momento estático alrededor del eje longitudinal se reparte entre los dos ejes según su rigidez al balanceo. Para cada uno se combina la del muelle y la barra estabilizadora con la rigidez radial del neumático en serie. La diferencia de carga se suma a la rueda del lado ocupado y se resta de la opuesta. En las 24 combinaciones de plaza y vehículo ensayadas los muelles permanecen fuera del tope en reposo. El cálculo dinámico añade la precarga de cada rueda al evaluar el tope y conserva la diferencia de masa suspendida entre lados.

Con Vite en el puerto 5173, `node --import tsx tools/load-practice.mjs --seat` comprueba las dos plazas en el garaje, selecciona la derecha y carga una sesión con incidente, reintento y repetición. Para ensayar el reparto en frenada, ejecutar `node --import tsx --test tests/load-practice.test.ts tests/guillermo-parking.test.ts`.

## Coches estacionados y carga por eje

La vista, el contacto y el sensor de marcha atrás comparten una [selección local](../core/parked-neighborhood.ts) de los coches aparcados. Los índices fijos conservan el orden del catálogo. La selección se rehace al cambiar de catálogo o al desplazarse más de 16 m en cualquiera de los dos ejes. Incluye 140 m a cada lado para poder aplicar el corte de visibilidad de 124 m desde la posición actual. Para las filas que llegan con los sectores, la reserva es de 25 m, con un filtro estricto de 9 m por eje en cada paso. Cada cambio de filas invalida esa parte, incluso si se cancela una carga con el jugador parado.

Para repetir los perfiles con el paquete de producción, ejecutar en serie y guardar por separado las dos salidas de cada comando.

```sh
node tools/benchmark-desktop.mjs --gc23 --night --trace-frames --trace-programs --trace-memory
node tools/benchmark-desktop.mjs --gc23 --night --trace-programs --trace-gpu --trace-clock
```

El [modelo de carga](../core/payload.ts) guarda el índice en los ajustes y en las muestras del incidente. Cada ficha base conserva la masa, el centro de gravedad y la inercia originales. La fila trasera representa dos plazas simétricas a 37 cm del plano medio y 79 cm del suelo. El maletero lleva la carga centrada a 51 cm del suelo. Las distancias longitudinales de 73 cm y 1,72 m se escalan respecto a una batalla de 2,85 m. Son posiciones aproximadas comunes a las doce carrocerías.

El [equilibrio vertical](../core/spring.ts) resuelve por rueda la compresión adicional del muelle y del neumático con la rigidez en vacío. A los 84 mm entra el tope progresivo por tramos. La postura parte del equilibrio con carga y la dinámica usa la nueva masa. Al trasladar el centro de gravedad se mantiene la posición física inicial del habitáculo y los paragolpes en planta. Las muestras antiguas usan el coche base. Faltan datos reales por vehículo para calibrar las rigideces y comprobar la transferencia de peso con un ocupante lateral.

Con Vite en el puerto 5173, `node --import tsx tools/load-practice.mjs` comprueba en Chrome la selección de carga, los cambios de modelo, la recarga de página, la exportación y la repetición de una incidencia en Hoya. Admite también la URL y el nombre del módulo de producción sin la extensión como argumentos.

## Reflejos al maniobrar y cadencia a 120 Hz

Las seis caras de la sonda de entorno comparten una posición y la escena muestra el último cubo terminado. En Alta se cambia a marcha lenta por debajo de 1,7 m/s y se vuelve a la cadencia rápida a partir de 2 m/s. A 120 Hz regulares, una cara cada cuatro pasos completa cinco cubos por segundo en vez de diez. A 2 m/s el coche recorrería 40 cm en ese tiempo. El intervalo de la sonda en parado sigue en 85 ms. En el túnel se mantiene la cadencia rápida en movimiento. Entrar o salir, retroceder en el tiempo o saltar más de 50 m descarta la captura incompleta antes de decidir si corresponde dibujar.

El [programador](../apps/web/reflections.ts) adelanta el reflejo del firme hasta dos pasos para situarlo entre las caras a baja velocidad. Una variación de pendiente, balanceo o cámara mantiene prioridad sobre ese reparto. Los espejos visibles conservan su plazo. En la [prueba de cámaras](../tests/fitting.test.ts) se alternan sentidos de marcha, velocidades, frecuencias de presentación, pasos repetidos y pausas.

El [reloj de física](../apps/web/physics-clock.ts) conserva hasta 2,25 ms adicionales de saldo cuando un intervalo cercano a un paso de 120 Hz acaba de completar el segundo paso. Permite absorber el par de 10,4 y 6,3 ms. El saldo total en ese caso queda por debajo de 10,584 ms. Con tres o más pasos disponibles se conserva el umbral anterior de 0,5 ms. Para reproducir las trazas de la revisión con 0,5 ms, usar `tools/study-clock.mjs --from-half-ms`. El analizador incluye en el cálculo de la fase inicial el margen de esa versión y vuelve a comprobar todos los incrementos de la referencia.

```sh
node --import tsx --test tests/fitting.test.ts tests/physics-clock.test.ts
node tools/benchmark-desktop.mjs --mall --sunset --trace-gpu --trace-clock --trace-programs > .cache/felo-tarde.log
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-gpu --trace-clock --trace-programs > .cache/hoya-noche.log
node --import tsx tools/study-clock.mjs .cache/felo-tarde.log .cache/hoya-noche.log
node --import tsx --test tests/payload.test.ts tests/guillermo-parking.test.ts
```

## Comparar el coste de los escaparates de Felo Monzón

Con Vite en el puerto 5173 y el historial de Git disponible, preparar la referencia local en una carpeta nueva. Ejecutar en serie con el equipo libre.

```sh
ref=$(mktemp -d .cache/galeria-XXXXXX)
git archive 9c20a89 -- core apps/web package.json | tar -xf - -C "$ref"
for view in southDoors facade mall
do
  node tools/park-front.mjs --mall --shop-gpu="$ref" --night --rain "$view"
done
node tools/windscreen.mjs .cache/vidrio-control --gpu
```

Con la misma cámara puede separarse el coste del orden de dibujo. En este control, el propio fragmento actual sustituye al material de referencia.

```sh
for view in southDoors facade mall
do
  node tools/park-front.mjs --mall --shop-gpu=identity --night --rain "$view"
done
```

El control compara primero el material y su copia con la ordenación original de Three (`originalOrder`). Después asigna a ambos la [misma posición en la lista de opacos](../tools/paired-gpu.mjs). Esta segunda lectura exige cero diferencias al comparar el RGB del destino HDR, también al repetir el dibujo original. Para las comparaciones de versiones distintas se usa siempre el orden corregido y se exige algún píxel diferente entre versiones. La prueba unitaria contrasta el criterio de ordenación con el de la versión instalada de Three tanto en profundidad normal como invertida. [Mediciones y descartes](pruebas.md#corrección-del-coste-de-los-escaparates-de-felo).

[El ensayo de la galería](../tools/shop-cost.mjs) fija la cámara, la iluminación, los objetos y las texturas auxiliares a 1920 × 1080. Sustituye el fragmento `shopWindow` del material comercial y conserva los demás programas. En las comparaciones de versiones registra las coordenadas de hasta cuatro píxeles inestables por descarte. Cronometra solo el dibujo de la vista principal, con las sombras ya calculadas. El [muestreo por parejas](../tools/paired-gpu.mjs) se comparte con el ensayo del parabrisas. Tras 24 dibujos de preparación alterna 96 parejas en ambos órdenes y recoge las consultas pendientes en imágenes posteriores. Una diferencia positiva significa que tardó más el material actual.

Los tres encuadres se miden por separado y se conservan los rechazos anteriores a las consultas de GPU. Si aparece `unstable`, se registra la lectura rechazada. Para comparar la revisión anterior con su propia referencia se puede usar `55dde78` y las cámaras `sliding`, `southDoors` y `galeria` desde el código de `9c20a89`. Con el cambio más reciente en las baldas, la cámara `sliding` muestra cero píxeles diferentes respecto a `9c20a89` y el control la rechaza.

## Cadencia de la física frente a la del navegador

La descripción siguiente corresponde al margen de 0,5 ms de la revisión `9c20a89`. El [ajuste de 2,25 ms](#reflejos-al-maniobrar-y-cadencia-a-120-hz) solo cambia el caso de dos pasos disponibles.

El integrador usa pasos de 1/120 s. A 120 Hz, una secuencia de intervalos de 8,3, 8,4 y 8,3 ms puede alternar entre repetir una postura y avanzar dos pasos en la imagen siguiente. El efecto se aprecia también con FPS altos. `PhysicsClock` acumula los segundos que recibe del bucle de conducción, con el mismo límite de 180 ms por imagen. Si cabe un paso más de lo que indica el intervalo redondeado al múltiplo más cercano y acaba de vencer hace menos de 0,5 ms, se deja pendiente. Se conserva el saldo completo, incluida la pequeña corrección de redondeo de coma flotante. En marcha, el desfase queda por debajo de un paso más 0,5 ms. La cámara libre y la reproducción de incidentes usan sus propios tiempos.

```sh
node --import tsx --test tests/physics-clock.test.ts tools/scene-study.test.mjs
node tools/benchmark-desktop.mjs --moving --sunset --trace-clock --trace-programs > .cache/reloj-hoya.log
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-clock --trace-programs > .cache/reloj-felo.log
node tools/benchmark-desktop.mjs --gc23-south --night --trace-clock --trace-programs > .cache/reloj-sur.log
node tools/benchmark-desktop.mjs --gc23 --night --trace-clock --trace-programs > .cache/reloj-norte.log
node --import tsx tools/study-clock.mjs .cache/reloj-*.log
```

La compilación temporal con `--trace-clock` registra en `passes.timing` la hora de presentación del navegador en milisegundos, el contador de pasos, un indicador de velocidad absoluta de al menos 0,1 m/s y los bits 1, 2, 4 y 8 de sonda, firme mojado, espejo interior y lateral. El análisis compara imágenes consecutivas y cuenta como regulares los intervalos a ±0,5 ms de 1/120 s. `uneven` cuenta los regulares con un número de pasos distinto de uno. `swaps` cuenta los pares consecutivos regulares 0→2 y 2→0, con posible solapamiento. `onDouble` cuenta coincidencias de sonda y firme en imágenes con dos pasos. Las mediciones oficiales de FPS excluyen estos perfiles instrumentados.

Solo para registros del acumulador original se puede añadir `--replay` a la orden de análisis. El programa acota el saldo inicial compatible con todos los intervalos, elige el punto medio y exige reproducir **cada** incremento original. Después evalúa el reloj actual con esos mismos tiempos. Esta comparación mantiene fijos los instantes del navegador. La prueba independiente en Electron incorpora las variaciones de carga y de presentación.

## Reconstrucción de la curva y contacto con el firme en Guillermo

La [curva de Guillermo](palmas.md#curva-de-guillermo-santana-rivero-desde-el-aparcamiento) interpola la posición con polinomios cúbicos. Cada nodo intermedio comparte la tangente entre la entrada y la salida. Los extremos conservan la dirección de las rectas. A 3,12 m del centro, la red puede devolver el firme o el terreno por redondeo en el límite. Por eso el canto exterior conserva su posición y toma la altura de unos milímetros hacia dentro de la acera. La última losa del paseo anterior comparte la sección transversal inicial.

Con Vite en el puerto 5173, ejecutar por separado las vistas desde ambos sentidos, la planta y las comprobaciones de apoyo. Repetir las vistas de calle añadiendo `--night --rain` y luego `--low`. La prueba de agua guarda parejas de imágenes con la misma cámara. Compara los píxeles antes de comprimir y verifica por separado las dos esquinas superiores, la visibilidad del habitáculo y la zona barrida.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarPasilloPaseo diegoPilarPasilloTalud diegoPilarPasilloAro diegoPilarPasillosPlan diegoPilarDonantePlan
node tools/windscreen.mjs .cache/parabrisas
node --import tsx --test tests/guillermo-parking.test.ts tools/guillermo-mesh.test.mjs
```

La sonda de la curva recorre las dos rodadas de cada sentido a 79 cm del centro de su carril. Contrasta la altura superior de los triángulos con `net.roadHeight` y admite hasta 24 mm de diferencia. En la acera admite 12 mm sobre el pavimento y 32 mm en los sectores de detalle con rejillas. El ensayo de frenada usa copias del mismo estado al detectar el paso a 8,60 m del nodo. El valor `first` es el primer índice de integración que aplica freno y termina invadiendo la línea. El tiempo sin frenar es `(first - 1) / 120` s. Los campos `prior` y `firstOver` son márgenes mínimos en metros.

La opción `--gpu` fija Hoya del Enamorado a 1920 × 1080 el 21 de diciembre de 2026 a las 17:40. Tras componer el habitáculo conserva las texturas de la calle, la profundidad, la oclusión ambiental y el resplandor. Repite exclusivamente la última pasada en el lienzo. Alterna la versión actual y un control con el orden ABBA y BAAB. Tras 24 pasadas de calentamiento registra 96 parejas. Usa `EXT_disjoint_timer_query_webgl2` y recupera las consultas en fotogramas posteriores. Una interrupción del temporizador o una cola sin respuesta invalida la ejecución.

De forma predeterminada el control desactiva la película. Con `--reference` se conservan ambos cristales mojados y se sustituyen únicamente los fragmentos `droplets` y `refraction` del material de referencia. Se pueden usar estas dos revisiones para repetir [la comparación](pruebas.md#coste-aislado-del-vidrio-en-hoya) con Vite activo.

```sh
for commit in f7aace6 5fdedc4
do
  ref=$(mktemp -d .cache/vidrio-XXXXXX)
  git archive "$commit" -- core apps/web package.json | tar -xf - -C "$ref"
  node tools/windscreen.mjs ".cache/vidrio-$commit" --gpu --reference="$ref"
done
node tools/windscreen.mjs .cache/vidrio-control --gpu
```

El fichero `gpu.json` guarda muestras individuales en nanosegundos y resúmenes en milisegundos. Una diferencia positiva en `pairedMs` indica mayor coste con el material actual. La opción de comparación solo acepta copias locales en una subcarpeta de `.cache`. La prueba requiere una GPU con soporte de temporizadores WebGL 2.

## Tiempo de preparación de las calzadas

La [sonda de separación](../tools/study-halves.mjs) admite una copia opcional del código anterior dentro del árbol local. Se comparten los datos de la misma isla. La comparación exige el mismo orden y los mismos valores de la tabla, además de la misma pose de carril en los extremos y puntos intermedios del muestreo. Para repetir el contraste con la revisión de referencia desde la raíz del proyecto, usar un directorio temporal nuevo.

```sh
old=$(mktemp -d .cache/old-network-XXXXXX)
git archive f7aace6 -- core apps/web tests/network-fixture.ts package.json | tar -xf - -C "$old"
node --expose-gc --import tsx tools/study-halves.mjs "$old"
```

En Electron, cerrar Vite y realizar una medición cada vez. Las marcas de `--trace-menu` rodean la construcción de la tabla en una compilación temporal. Las filas `separation` se excluyen al reunir las ocho salidas de cadencia. La segunda orden perfila las pasadas con temporizadores asíncronos de la GPU.

```sh
for location in moving mall gc23-south gc23
do
  node tools/benchmark-desktop.mjs --"$location" --night --trace-startup --trace-menu --startup-only
done
node tools/benchmark-desktop.mjs --moving --sunset --trace-gpu --trace-programs
```

## Medir las plazas bajo las palmeras de Guillermo

El [ajuste de las divisiones](../geo/guillermo_bays.py) utiliza `.cache/guillermo-acceso.jpg` de la [serie del parque](#comparar-la-geometría-con-tres-vuelos). La comparación de pintura y bordillo no necesita acceso a la ortofoto una vez generado [el fichero de medidas](../core/guillermo-bays.json). Cada fila guarda metros al este y al sur de la esquina de la imagen, ángulo en radianes y número de muestras aceptadas. El umbral es diez de las 46 muestras por línea. Se comparan diecisiete orientaciones y trece desplazamientos por cada uno de los veinte puntos iniciales.

```sh
.venv/bin/python geo/guillermo_bays.py --check
node --import tsx --test tests/guillermo-parking.test.ts tests/pilar.test.ts tools/guillermo-mesh.test.mjs
```

Con Vite en el puerto 5173, la vista elevada muestra la unión del retorno con el tramo `76372`. Las dos últimas cámaras ejecutan las sondas en sectores completos. Repetir con `--night --rain` y con `--low` en sesiones separadas.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarPasilloPalmas diegoPilarPasilloAcera diegoPilarPasilloPlazas diegoPilarPasillosPlan diegoPilarDonantePlan
```

## Medir el horizonte y el tráfico lejano

La [prueba del relieve](../tools/horizon-study.mjs) carga dos revisiones del código y los mismos datos del mundo desde la raíz actual. La referencia se extrae en un directorio nuevo bajo `.cache` para resolver las mismas dependencias. Se necesita el historial local con la revisión de referencia.

```sh
ref=$(mktemp -d .cache/relieve-XXXXXX)
git archive 378f825 -- core apps/web tests/network-fixture.ts package.json | tar -xf - -C "$ref"
node --import tsx tools/horizon-study.mjs "$ref"
node --import tsx --test tests/horizon.test.ts tests/terrain.test.ts tests/circuits.test.ts
```

Se cargan las cuatro teselas de 5 m `6-1`, `6-2`, `7-2` y `7-1`. Se comparan `residentHeight` y `groundHeight` sobre 200.000 posiciones deterministas repartidas entre la isla y la capital. Para cada uno de los cuatro puntos de observación se preparan las texturas iniciales y se alterna la posición 52 m hacia el este y de vuelta. Se alterna también el orden de las revisiones. Se comprueba cada textura completa. De los catorce panoramas de cada lugar, los tres primeros sirven de calentamiento. Las 352 llamadas restantes por versión y lugar dan los percentiles de lote. El recuento de consultas se hace aparte, sin el contador en el tramo cronometrado.

Las 1.024 direcciones siguen ocupando las mismas posiciones de la textura. Se calculan 32 por lote, separadas por un ángulo de 11,25 grados. Así cada lote incluye tanto direcciones al océano como direcciones que atraviesan la isla. El primer panorama se completa de una vez. La caché de la última tesela se invalida al instalar o descargar datos.

La posición de cada coche lejano se reutiliza solo para dibujarlo. La caché se rehace al cambiar de tramo o de sentido. Los agentes activos y las consultas que conservan resultados reciben posiciones independientes. Para observar las asignaciones del dibujo con la [sonda de memoria](../tools/route-memory.mjs), compilar la web y ejecutar cada medición por separado con Electron.

```sh
npm run build
node tools/benchmark-desktop.mjs --gc23-south --night --trace-frames --trace-programs --trace-memory
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-memory
node --test tools/route-memory.test.mjs tools/high-routes.test.mjs
```

El registro `memoryTrace` marca la ventana en el reloj del recorrido. La ventana prevista en la GC-23 va de 7,5 a 14,8 s y en los recorridos urbanos largos de 44,5 a 56 s. Chromium muestrea cada 128 KiB en promedio, incluyendo objetos recogidos. Las asignaciones se acumulan en bytes y la atribución a `distant` incluye hasta seis niveles de llamadas. Las recogidas y los tiempos de ejecución pertenecen al proceso y al hilo de la marca de la página. Iniciar y detener la sonda puede bloquear ese hilo. Por ello `high-routes.mjs` rechaza estos registros al construir el informe de fluidez.

Para medir por separado la construcción de la tabla de distancias entre calzadas, ejecutar `node --expose-gc --import tsx tools/study-halves.mjs`. La [prueba de separación](pruebas.md#primera-consulta-de-separación-de-calzadas) limita el cronómetro a la primera consulta y a una serie de cien mil consultas posteriores.

## Medir las esquinas compartidas de las fachadas

[Batch](../apps/web/world.ts) emite cada rectángulo como dos triángulos. [La compactación](../apps/web/pack-panels.ts) busca las dos esquinas repetidas de la diagonal. Compara los valores numéricos de todos los atributos de esas esquinas. Conserva separadas las normales diferentes, los límites del revoco, los cristales de distintas habitaciones y los cambios de material. Los ceros con signo opuesto se consideran iguales. Se conserva el orden de los triángulos y la precisión de las posiciones.

Solo se aplica en la carga inicial y al cambiar de ubicación. Se omiten los lotes de menos de 900 vértices y los que ahorrarían menos del 20 % de vértices. La preparación de nuevos sectores durante la marcha mantiene los originales para evitar una pausa de CPU. La [división espacial](../apps/web/street-bounds.ts) calcula cada celda a partir de los tres índices del triángulo. Las pruebas de portales vuelven a leer las esquinas [en el orden de dibujo](../tools/check-hill.mjs).

Para repetir el diagnóstico en una compilación temporal con Electron se puede ejecutar lo siguiente desde la raíz.

```sh
node tools/benchmark-desktop.mjs --study --panels --moving --night
node tools/benchmark-desktop.mjs --study --panels --mall --night
node tools/benchmark-desktop.mjs --study --panels --gc23-south --night
```

El [observador](../tools/scene-study.mjs) compara cada valor reconstruido a través del índice con la secuencia original. Comprueba también el número de componentes, su representación y la normalización. Los bytes incluyen los índices nuevos antes de repartir el lote entre celdas. La duración de la compactación excluye el recorrido de verificación. Para medir FPS se usa el protocolo de producción por separado.

## Medir la cabina y los halos

La [prueba de cabina](../tools/study-cabin.mjs) usa una compilación efímera. En una vista de conducción cuenta las llamadas de dibujo de WebGL que pertenecen a la cabina y a la cámara principal durante 75 intervalos. Se incluyen líneas y rótulos. De noche compara adicionalmente el filtro de halos con la suma de las trece muestras originales. Se congela la imagen de entrada de cada orientación y se lee el mismo destino de media precisión para ambos filtros. La lectura se hace antes de la composición del parabrisas. Una segunda ejecución de referencia debe coincidir con la primera.

```sh
node --import tsx --test tests/cabin-trim.test.ts
node tools/benchmark-desktop.mjs --study --cabin --moving
node tools/benchmark-desktop.mjs --study --cabin --mall --night
node tools/benchmark-desktop.mjs --moving --sunset --trace-gpu --trace-programs --trace-displays
```

La última orden estudia el tiempo de renderizado de Hoya en otra sesión con observación de CPU, GPU y texturas. La [comparación de costes e imágenes](pruebas.md#coste-y-aspecto-de-la-cabina-y-de-los-halos) distingue estas pruebas de las ocho salidas ordinarias. Con Vite activo en el puerto 5173 se puede repetir la matriz de visibilidad mediante `node tools/dashboard-visibility.mjs`.

## Comparar los picos de imagen con la actividad de dibujo

Con `node tools/benchmark-desktop.mjs --gc23-south --night --trace-passes --trace-programs` se usa una compilación temporal con un observador de CPU. Se puede sustituir `--gc23-south` por `--gc23`, `--moving --crawl` o `--mall --crawl`. Para comparar el atardecer se cambia `--night --crawl` por `--sunset`.

En `passes.peakWindows` se guardan los cinco intervalos más largos de `requestAnimationFrame` y los pares de dibujos consecutivos que coinciden con ellos, con un margen de 16,67 ms a cada lado. Los pares están en orden de ejecución. Se incluyen los que empezaron antes y solapan la ventana. Se usa el origen de tiempo de la ruta para ambos relojes. Se conservan distancia, sector, estado bajo cubierta si se conoce y tiempos de las pasadas. El cruce de datos tiene lugar al finalizar, sin añadir lecturas del reloj durante la conducción.

El tiempo entre inicios de dibujo incluye la actualización de la simulación y las esperas del navegador. La duración fuera de `render` no permite calcular la de la GPU. El diagnóstico puede alterar la cadencia y se mantiene separado de la [serie de producción](#repetir-las-ocho-mediciones-en-alta).

## Memoria en los primeros segundos de Hoya

El muestreo normal a baja velocidad empieza a los 44,5 s. Para estudiar una pausa anterior se puede añadir `--memory-early` al [banco de pruebas de Electron](../tools/benchmark-desktop.mjs). Transcurridos 250 ms se inicia el perfil y se toman 36 s desde la primera marca. Así se cubren los segundos 4 y 31 sin incluir las operaciones de cierre. Esta opción solo es válida con `--trace-memory` en la prueba de baja velocidad de Hoya o Felo. Los tiempos se comparan solo entre ventanas equivalentes. En la GC-23 se conservan la ventana de 7,3 s y el seguimiento hasta el final de la travesía completa.

```sh
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs --trace-memory --memory-early
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs --trace-memory --memory-early
```

Para [comparar los paquetes](pruebas.md#comparación-de-las-dos-versiones-en-hoya) se usó `--candidate-dir` con un directorio distinto para cada versión. Cada uno contenía `dist`, el mismo lanzador `apps/desktop/main.cjs` y los metadatos de `justdrive-pruebas` con la versión identificada. Las pasadas de referencia se hicieron sin las dos opciones de memoria.

## Luces sin potencia en la vista principal

La [variante experimental](../tools/beam-source.ts) añade una comprobación uniforme del color de cada proyector antes de calcular la dirección, la atenuación, el mapa y la sombra. Three.js multiplica el color de la luz por la intensidad antes de enviarlo al programa. Si las tres componentes son cero, todos los fragmentos de la llamada pueden saltarse ese foco. Cuando se enciende, los mapas y las sombras siguen usando las derivadas implícitas en su posición original. La prueba por fragmento de `directLight.visible` queda al final. La [versión de juego](../apps/web/spotlight.ts) conserva la prueba por fragmento y prescinde de la nueva condición uniforme por las [pausas en Hoya](pruebas.md#comparación-de-las-dos-versiones-en-hoya). No cambia la cantidad de luces ni se compila otra variante al pisar el freno, cambiar las luces o entrar un coche en la zona.

[La comparación de imágenes y tiempos](../tools/beam-cost.mjs) aplica la condición al código de producción solo durante el ensayo y comprueba que se ha encontrado el bloque de focos. Crea para cada material dos objetos con el mismo identificador y atributos, y distintos programas y oyentes de liberación. Congela los mapas de sombras. Lee el color HDR dos veces por versión y separa los píxeles inestables antes de medir. Los comandos se ejecutan en serie con Vite en el puerto 5173.

```sh
node tools/park-front.mjs --mall --rain --night --beam-gpu=identity facade mall
node tools/park-front.mjs --mall --rain --night --beam-gpu=off facade mall southDoors
node tools/park-front.mjs --rain --night --beam-gpu=off entradaHoya houses
node tools/park-front.mjs --mall --rain --dusk --beam-gpu=off facade mall
node tools/park-front.mjs --rain --beam-gpu=off entradaHoya houses
node tools/park-front.mjs --rain --night --beam-gpu=identity entradaHoya houses
```

## Válvula de retención en pendiente

[El controlador](../core/hill-assist.ts) se evalúa dentro del paso físico después de calcular las cuatro fuerzas normales. Suma a la pendiente longitudinal la contribución local de cada apoyo ponderada por su carga. Si se está subiendo en primera o marcha atrás, la componente que se opone al avance debe ser de al menos 0,245 m/s². Se requiere reposo longitudinal, lateral y de giro, motor encendido y una petición efectiva de pedal de al menos 0,15 durante la aplicación. La presión disponible incluye el estado del servofreno.

Cuando decae la presión del circuito, la válvula puede conservar la alcanzada en el paso anterior un máximo de 1,5 s. Se abre si la tracción en el sentido elegido supera la componente de la pendiente en 0,13 m/s², si el coche se mueve o si deja de cumplir las condiciones. La descarga sigue la constante de tiempo hidráulica de 31 ms. El equilibrio con el agarre de cada rueda y la pérdida de eficacia por temperatura se siguen calculando. Se mantienen los movimientos del pedal del conductor, el embrague y la posibilidad de calar el motor. Los umbrales son parámetros de simulación pendientes de calibración física.

```sh
node --import tsx --test tests/hill-assist.test.ts tests/oblique-ramps.test.ts
node tools/hill-assist.mjs
node tools/hill.mjs
```

Para las dos últimas pruebas, iniciar Vite en el puerto 5173. [Resultados de los controles y las maniobras](pruebas.md#arranque-asistido-en-subida-y-salida-en-marcha-atrás).

## Parámetros de luz por cámara

En Three.js r188, al volver a un programa se recorren otra vez todos los campos de los haces y sombras. [El control por pasada](../apps/web/light-blocks.ts) conserva la primera llamada a cada bloque de luces de ese programa. Evita las siguientes si se mantienen el contador de renderizado y la referencia a los datos. Así se conservan las comparaciones de Three.js antes de escribir en WebGL. Se mantiene la secuencia de dibujo original, incluidos los materiales transparentes.

Este ajuste depende de la representación interna de los uniformes estructurados de Three.js r188. Solo se instala tras el enlace de programas y en materiales estándar de iluminación. Se omite al cambiar la revisión, faltar el bloque o estar activa la presentación XR. Los mapas, las unidades de textura y los materiales propios conservan sus actualizaciones. Cada vista de JustDrive usa una llamada separada al renderizador, incluidas las caras del cubo, los espejos y la reflexión de la carretera. Si se incorporan varias cámaras dentro de una misma llamada, habrá que desactivar esta ruta para ellas o incluir la cámara en la comprobación.

Con Vite en el puerto 5173, ejecutar por separado las comparaciones en Chrome.

```sh
node tools/park-front.mjs --mall southDoors facade mall --night --rain --light-gpu
node tools/park-front.mjs entradaHoya houses --night --rain --light-gpu
node tools/park-front.mjs --saramago diegoPilarPasilloInteriorCurva --night --rain --light-gpu
node tools/park-front.mjs --mall --rain --dusk --light-gpu facade mall
node tools/park-front.mjs --rain --light-gpu houses
```

[El estudio](../tools/light-cost.mjs) compara la misma imagen antes y después del cambio y repite ambas lecturas para medir la variación de la propia escena. Luego desplaza la cámara 35 cm, gira 0,095 rad y reduce la intensidad de los focos al 36 %. Repite las lecturas y compara los campos de luz que recibiría el programa en cada actualización omitida de esa vista. Retira los contadores antes de cronometrar. Para cada posición original se alterna el orden del control y la versión ajustada en 96 pares. La columna de CPU mide la duración de la llamada al renderizador, incluidas posibles esperas del controlador. La de GPU procede de consultas asíncronas. Una diferencia negativa indica menor tiempo con el ajuste.

Los componentes de color de difusión, emisión, niebla y luces, y los parámetros escalares de [materiales estándar](../apps/web/light-blocks.ts), se comparan por programa antes de entrar en las funciones genéricas de Three.js. Cada valor se conserva por componente para detectar cambios aunque se reutilice el mismo objeto de color. Al recibir un vector o un array en su lugar, se invalida la comparación para el color siguiente. Quedan fuera las matrices de uniformes y los muestreadores de texturas. Las [pruebas](../tests/programs.test.ts) cubren la sustitución del formato, la identidad de cada programa y la instalación repetida.

La misma herramienta registra en `scenes[].numeric` las llamadas de dos dibujos, empezando con la caché de componentes vacía. Para cada valor repetido compara los componentes con la caché interna que habría consultado Three.js. Después desactiva la optimización numérica, vuelve a dibujar dos veces y compara los cuatro canales de cada píxel HDR. Conserva la variación de las repeticiones del mismo modo por separado. El tiempo de GPU de `--light-gpu` sigue comparando la agrupación de luces por cámara. Para las asignaciones de memoria se usa otra ejecución con `--trace-memory --memory-early`.

## Estado térmico durante las pruebas de cadencia

Ejecuta `node tools/high-routes.mjs --pressure` para repetir [las ocho mediciones en Alta](#repetir-las-ocho-mediciones-en-alta) con el estado del sistema y sin activar la traza de presentación. Para un solo recorrido, añade `--trace-pressure` al comando de `benchmark-desktop.mjs`. Si quieres contrastar con las marcas del compositor, añade también `--trace-presentation` en una ejecución aparte. El [observador](../tools/thermal-observer.mjs) se activa en el proceso principal de Electron justo antes del primer fotograma de la muestra y se desconecta después del último. Registra el estado térmico y la alimentación al inicio y al final, y recibe los cambios de estado, de alimentación y de límite de CPU que notifica el sistema. Las marcas de esos eventos cuentan milisegundos desde que se instaló el observador. El proceso de dibujo queda libre de consultas al sistema.

Al terminar se agrupan los intervalos de animación según el segundo en que empiezan, aunque una pausa atraviese el límite del segundo. Se cuentan los intervalos totales, los menores de 10 ms y los superiores a 1000/60 + 0,1 ms. Se guarda el mayor por segundo. El resumen verifica la suma de intervalos y excesos y el máximo de la serie. Para resumir seis registros guardados, añade sus rutas en orden tras `--pressure`. Se rechazan registros mezclados con las trazas de presentación y los perfiles internos de dibujo.

El estado térmico es una categoría del sistema operativo. Una lectura nominal puede coincidir con cambios de frecuencia de la GPU o esperas en el compositor. Si no llegan eventos de límite de CPU se desconoce el valor numérico de ese límite. La traza sirve para detectar coincidencias, sin establecer la causa de un intervalo largo.

## Instantes de presentación del compositor

Las series ordinarias miden la separación entre marcas de `requestAnimationFrame`. Para comprobar qué notifica el compositor de la ventana de Electron, usar [el modo de presentación](../tools/presentation.mjs) en procesos adicionales. Hacer las mediciones de memoria, compilación y arranque por separado.

```sh
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs --trace-presentation
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs --trace-presentation
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs --trace-presentation
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs --trace-presentation
node tools/benchmark-desktop.mjs --gc23 --through --night --trace-programs --trace-presentation
node tools/benchmark-desktop.mjs --gc23-south --through --night --trace-programs --trace-presentation
```

El instrumento abre una traza mínima en el proceso de prueba con las marcas de usuario y `disabled-by-default-display.framedisplayed`. Guarda los tiempos de `Display::FrameDisplayed` y usa dos marcas para trasladarlos al reloj de la página. Tras el último callback espera 100 ms para recibir notificaciones pendientes. Solo conserva las marcas comprendidas en el recorrido. Rechaza la medición si Chromium informa de pérdidas, falta alguno de los dos extremos por 250 ms o más, hay varios hilos emisores o los relojes divergen 0,5 ms o más.

La salida contiene el recuento de marcas repetidas, el desfase de los extremos y los intervalos entre marcas únicas en orden temporal. Se conserva la separación entre dos presentaciones aunque entre ellas se hayan ejecutado más callbacks. El resumen calcula el peor segundo igual que en el [análisis de fotogramas](../tools/frame-series.mjs). Para cruzar ambos relojes se usa `presentation.peaks` con origen en el primer callback. Los picos dentro de `presentation.summary` toman como origen la primera presentación. La lista `seconds` recoge las ventanas con incumplimientos en cualquiera de las dos series y las de interés en Hoya y Felo. Una marca del compositor no demuestra que la imagen haya cambiado ni mide la latencia física del panel.

## Cristales y ruedas en lluvia

Al dibujar un material transparente de dos caras, Three.js cambia la cara activa, invalida la versión del material y vuelve a comprobar los parámetros del programa. Los cristales de los coches cercanos y de las pistas de pádel conservan las dos pasadas, primero la trasera y luego la delantera. Ambos objetos usan el mismo búfer de vértices. Cada uno mantiene su material y recibe los mismos datos de faros y entorno. Los modelos lejanos opacos conservan una sola malla.

Para comparar en Chrome con el servidor de desarrollo abierto en 5173, ejecutar en serie desde la raíz.

```sh
node tools/park-front.mjs --mall southDoors facade mall --night --rain --glass-gpu
node tools/park-front.mjs entradaHoya houses --night --rain --glass-gpu
node tools/park-front.mjs --saramago diegoPilarPasilloInteriorCurva --night --rain --glass-gpu
```

[Medición de los cristales](cristales-60.json) en Alta, a 1920 × 1080. Se comparan 96 pares por cámara con el control de dos caras y el dibujo separado en la misma escena. Se cuentan los píxeles distintos en HDR y los que cambiaron al repetir el mismo modo. Se repite la comparación dejando pasar solo los dibujos del cristal. En las seis cámaras, las lunas aisladas dieron cero píxeles distintos y las mismas llamadas de dibujo. En la escena completa, cuatro vistas coincidieron. En la fachada hubo un píxel distinto y uno inestable. En el pasillo interior fueron 654 distintos y 1.353 inestables. La variación de GPU entre pares osciló entre −0,0318 y +0,0050 ms de mediana según la cámara. No se puede atribuir una mejora de tiempo de GPU a este cambio.

En una captura de diagnóstico de 48 imágenes fijas en Hoya a las 17:40 y otra a las 22:12, con 3 mm de lluvia y el vehículo a 12 m del origen de la calle, se instrumentó la llamada de Three.js a `getParameters`. El contador por tanda pasó de 3.039 a 5 en ambos horarios. Desaparecieron 2.912 consultas de los vehículos y 122 de las pistas. Las llamadas de dibujo en la captura de tarde fueron 27.697 en cada versión. En la nocturna fueron 27.841 y 27.871. Son capturas independientes del servidor de desarrollo.

Al cambiar la presión sobre una rueda, la normal de cada fila de la carcasa depende de la zona de transición de la huella. [La carcasa](../apps/web/tyre.ts) conserva ese factor y acumula las filas modificadas hasta que la GPU recibe los cambios, incluso si una cámara oculta la rueda. Para contrastar la versión anterior (`5a71af7`) y la nueva (`065b0b5`) se usaron los dos ejes de cada coche y la rueda de guagua con 256 estados por geometría. En los 6.400 estados se compararon byte a byte posición y normal de 24.883.200 vértices, sin diferencias. Los rangos de normales marcados para actualizar bajaron de 29.304.000 a 12.816.864 valores de 32 bits. Se contó con una subida por paso y se vaciaron los rangos tras cada lectura. Es una cuenta de atributos solicitados. El envío real depende de la frecuencia de dibujo y de si la rueda está a la vista. En cinco ejecuciones locales de Node con el orden anterior y luego nuevo, la mediana de tiempo acumulado en el método de giro fue de 292,6 y 49,0 ms respectivamente. La prueba de [rueda oculta](../tests/axle.test.ts) cubre el caso de varias actualizaciones antes de volver a dibujarla.

Para reproducir el control de geometría, arrancar el mismo servidor y ejecutar la siguiente línea. Repetir con `--night --rain` y con `--low`.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarPasilloEsquina diegoPilarPasilloChaflan diegoPilarPasilloInteriorCurva diegoPilarPasilloRetorno diegoPilarPasilloPaseo diegoPilarPasilloAro diegoPilarPasillosPlan
```

Para los perfiles en Electron, usar `npm run build` y detener el servidor de desarrollo. Ejecutar por separado de las series ordinarias.

```sh
node tools/benchmark-desktop.mjs --gc23 --night --trace-frames --trace-programs --trace-memory
node tools/benchmark-desktop.mjs --gc23 --night --trace-programs --trace-gpu --trace-clock
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs --trace-memory
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs --trace-gpu --trace-clock
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs --trace-gpu --trace-clock
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs --trace-gpu --trace-clock
```

## Repetir las ocho mediciones en alta

Desde la raíz, en una sesión de escritorio que pueda abrir Electron, se ejecutan las seis salidas en serie. Se toma un perfil nuevo para cada salida y se reutiliza en una segunda pasada por cada paso inferior.

```sh
npm run build
node tools/high-routes.mjs --strict > rendimiento.json
```

El [comprobador](../tools/high-routes.mjs) escribe el informe aunque incumpla el objetivo y devuelve código 1 con `--strict` si la resolución varió respecto a 1920 × 1080, el peor segundo bajó de 60 FPS o algún intervalo superó 1000/60 + 0,1 ms. Sin esa opción, el resultado queda en `summary.withinBudget`. La tolerancia de 0,1 ms permite el redondeo del reloj. Se mantienen los máximos y los recuentos por encima de 33,43 y 50 ms.

También admite seis rutas de archivos de registro, en orden de Escaleritas, Doctor Juan Díaz Rodríguez, Hoya y Felo de noche, y Hoya y Felo al atardecer. Los registros deben proceder de la misma compilación. Se verifica la cabecera de equipo, la calle, el ajuste de calidad, el movimiento, las distancias, las muestras y el cierre. Los archivos antiguos no contienen la huella de compilación. Al lanzar Electron directamente se comprueba que la entrada de `dist` no cambie entre salidas. Se excluyen del informe las trazas internas de renderizado y las fuentes de programas modificadas.

En cada salida, `memoryPeaks` conserva el valor y el número de la muestra del máximo observado del proceso principal, la pestaña y el proceso de GPU en KiB. Se suman solo procesos del mismo tipo en la misma muestra. El montón de JavaScript se expresa en bytes cuando el navegador lo comunica. Se excluyen el menú y el cierre. Los registros antiguos sin muestras de memoria siguen siendo válidos. Los máximos pueden corresponder a instantes distintos. El proceso de GPU puede compartir memoria con otros procesos y su tamaño residente no determina el consumo de VRAM.

Con `--windows`, el [informe](pruebas.md#cambio-de-orden-y-memoria-de-la-gc-23) conserva además cada ventana de muestreo. Se puede recalcular con seis registros ya recogidos sin volver a abrir Electron. La opción añade `memoryWindows` a cada salida y deja intacto el resumen continuo. Para cada muestra anota velocidad, número de intervalos, p99 y máximo en ms, ocupación por tipo de proceso en KiB y tamaño del montón JavaScript en bytes si está disponible. Las muestras empiezan en cero. Durante el hueco entre dos ventanas el contador continuo sigue activo.

```sh
node tools/high-routes.mjs --windows .cache/run57-{1..6}.log > .cache/windows57.json
```

### Sectores ocultos y cambio de origen

En la GC-23 la reserva contiene más filas que la ventana visible. [StreetSector](../apps/web/frame-root.ts) difiere la propagación de las matrices de un sector completo cuando queda oculto. Al volver a entrar fuerza una actualización de todos los descendientes antes de la primera cámara. No se salta la preparación inicial, cuando la reserva se hace visible para preparar sus materiales. Los vehículos, el tablero y los focos conservan su propio ciclo de actualización.

En cada [lote de calle](../apps/web/street-bounds.ts) se conserva la caja en coordenadas del mundo mientras no cambie la matriz. Los retrovisores, focos, reflejos y cámara de cabina reutilizan la transformación. Cada vista comprueba sus propios planos de recorte. Una traslación pura desplaza los dos extremos y una rotación o cambio de escala vuelve a transformar la caja completa. Se mantienen los márgenes de viento.

## Primer dibujo de la GC-23 en los espejos

En la entrada norte bajo Doctor Juan Díaz Rodríguez, la traza de Chromium situó la espera en la presentación de la imagen. Se reprodujo sin enlazar programas nuevos durante la marcha. Al cambiar las fuentes de los sombreadores en un proceso de prueba, el primer dibujo del pavimento mojado en el destino de 8 bits del espejo precedió a una pausa de 1,78 s. La misma variante ya se había usado en la escena HDR. La traza no permite atribuir todo el tiempo a una función concreta del controlador.

Ahora [prepareStreetViews](../apps/web/programs.ts) selecciona un lote de calle por clave de material, máscara de capas y conjunto de atributos. Prefiere los que ya se envían y, a igualdad de condiciones, el de menos índices o vértices. En la primera preparación de la cabina se omite el descarte por volumen de esos lotes y se restituye en `finally`. Se mantienen la cámara, las capas, los planos de recorte, las pruebas de profundidad y la resolución. No se repite el recorrido del árbol en cada fotograma.

Después de ese cambio apareció un intervalo de 91,6 ms al dibujar los primeros peatones y sus sombras. Durante la preparación se envían una instancia fuera de la vista y un triángulo de ropa. Con cero instancias se podía enlazar el programa sin ejecutar el dibujo. La siguiente traza tuvo un máximo de 33,2 ms. Las [mediciones de conducción](pruebas.md#cabina-en-la-gc-23-y-los-dos-barrios) se hicieron por separado.

## Cambio de sector al sur de Escaleritas

El límite de sector en z = 11200 se cruza antes del techo, que empieza en z = 11257,3. La [traza de renderizado](../tools/scene-study.mjs) compara los programas activos al iniciar y terminar la marcha. Las dos claves nuevas eran `streets-oval-skylight-extended-walls` y `streets-oval-skylight-crowded-panels-extended-rain`. Ambas pertenecen a la luz de la glorieta de Doctor Juan Díaz Rodríguez, que entra en el radio de carga desde el sur de la ventana.

[El mundo](../apps/web/world.ts) conserva dos triángulos de preparación con los materiales, capas y atributos de la luminaria y su pavimento mientras esté cargado el atlas local. El coste de iluminación sigue limitado al sector de la glorieta. La [prueba de la GC-23](../tests/gc23.test.ts) compara claves y atributos con la geometría real del tablero, con y sin lluvia.

En alta, al salir desde un tramo del corredor de la GC-23 se carga una fila más en el sentido de avance. Se conservan las cinco filas iniciales, incluidas las que ven los espejos. Al cambiar de sector se recupera la ventana normal y se libera la fila sobrante. En otras salidas se conserva la predicción habitual de 12 m. Las [pruebas de la ventana](../tests/sector-queue.test.ts) cubren ambos sentidos, cambio lateral, retroceso y reinicio. El [ensayo de Escaleritas](pruebas.md#entrada-de-escaleritas-hacia-el-sur) mide el primer cambio. Quedan por medir los siguientes, los accesos desde otras carreteras y el comportamiento con menos memoria.

## Bloqueo de rueda y huellas al cambiar de carril

[El integrador](../core/vehicle.ts) calcula qué fracción del paso de 1/120 s transcurre antes de que el freno detenga cada rueda. La variación de velocidad emplea el impulso total. El ángulo, el trabajo de fricción y la energía recuperable se integran solo durante el giro. Si la rueda invierte el giro, se suman los dos arcos en valor absoluto para el trabajo y con signo para el ángulo. La [prueba de retención](../tests/parking-hold.test.ts) compara ángulo y energía con la solución analítica al 7, 50 y 93 % del paso en ambos sentidos, con las doce carrocerías y sin fuerza del suelo.

Las [rodadas](../core/wheel-wake.ts) se calculan con la velocidad local de cada rueda. La velocidad en el centro regula la intensidad y la del borde trasero de contacto determina la tangente de la curva. Para el tráfico y las guaguas se estima la velocidad angular a partir de la dirección, la batalla y la velocidad de avance. Una grabación antigua sin dirección conserva la aproximación recta.

```sh
node --import tsx tools/emergency-wake.mjs --merge
node --import tsx tools/emergency-wake.mjs --matched
node --import tsx tools/emergency-wake.mjs --pressure
```

El primer modo añade dos coches con velocidad variable y un desplazamiento lateral de 3,2 m en 3,2 s. El segundo mantiene el firme seco hasta el instante de pisar el pedal para comparar láminas de agua partiendo del mismo estado. El tercero repite ese control en el tramo 208424 a nueve posiciones de pedal. Los [resultados](pruebas.md#frenada-con-incorporación-y-control-del-abs) corresponden al modelo virtual.

## Agua por punto de la huella y tráfico en curva

La altura del agua en cada rueda combina el firme y la rodada en los mismos cuatro puntos de Gauss. En [el cálculo de película](../core/water.ts) se evalúa la media de `profundidad × (1 − fracción retirada)` y se mantiene el área de contacto según la carga y el ángulo de la rueda. Así se distingue una huella que drena el lado más profundo de otra que drena el más somero. [La dinámica](../core/vehicle.ts) y [las salpicaduras](../apps/web/spray.ts) comparten el cálculo. La cota del tráfico se pasa explícitamente para separar calzadas superpuestas.

En [la estela](../core/wheel-wake.ts), el vector tangente de los turismos y las guaguas del tráfico usa su velocidad y rumbo al comienzo y al final del intervalo. Al dividir dos barridos consecutivos por la misma normal se reducen los solapes y huecos en curva. Si los vectores no concuerdan con el desplazamiento se conserva el cálculo por cuerda. El coche del conductor sigue incluyendo velocidad lateral y giro de la carrocería.

Para repetir las comprobaciones desde la raíz del proyecto con el mapa preparado, ejecuta las dos modalidades por separado.

```sh
node --import tsx tools/emergency-wake.mjs --tunnels
node --import tsx tools/emergency-wake.mjs --following
```

La primera modalidad compara seco y 3 mm en Hoya, Felo y ocho bocas de la GC-23. La segunda utiliza cinco profundidades en las ocho bocas y guarda también la separación entre centros, el desplazamiento respecto al carril y el ángulo máximo de dirección. Los resultados no certifican distancias de seguridad.

## Ortofoto y sombras con origen móvil

El [mapa de distrito](../apps/web/ground-photo.ts) comparte el bitmap entre el navegador y las texturas del suelo y del horizonte. La primera fila apunta al norte. Si falla la conversión se conserva el JPEG decodificado por el navegador. Si la petición tarda más de ocho segundos, el resto de la isla puede cargarse y la foto se incorpora al terminar. Con Vite activo en el puerto 5173, `node tools/district-photo.mjs` coteja píxeles del mapa y de una textura sRGB en WebGL 2.

Las vistas de agua, espejos y entorno reutilizan el mapa de sombras solar de la pasada principal anterior. [FrameRoot](../apps/web/frame-root.ts) compensa la diferencia entre el origen anterior y el actual en los tres ejes antes de esas vistas. La siguiente pasada principal vuelve a calcular la matriz. [La prueba](../tests/district-render.test.ts) compara la proyección de un poste durante 240 desplazamientos con cambios de dirección y cota. La comprobación geométrica no mide por sí sola el parpadeo de las barandillas finas.

El [filtro solar](../apps/web/spotlight.ts) omite el filtrado de la sombra y la iluminación directa cuando el color de la luz direccional es exactamente cero. Así se conserva la variante del programa durante una puesta de sol. El resto de las luces sigue activo.

## Freno de mano y esfuerzo de la rueda

En [el modelo de vehículo](../core/vehicle.ts), el cable añade una fuerza equivalente en la banda de rodadura de cada rueda trasera igual a tres veces la masa del vehículo en kg, expresada en N. Es el mismo límite que en el cálculo estático. El par disponible se suma al del pedal tras su modulación. El esfuerzo aplicado depende del giro, la reacción del suelo y la inercia equivalente de la rueda. Al perder apoyo, la reacción del suelo desaparece y el cable sigue frenando.

El paso fijo de 1/120 s comprueba si el freno puede equilibrar el par necesario para quedarse quieto. Si no alcanza, integra el deslizamiento. La fracción de fuerza lateral disminuye a medida que se pierde rodadura. El calentamiento usa la fuerza aplicada y la velocidad media en la banda durante el paso. Una rueda bloqueada puede seguir arrastrándose sin disipar más energía en el disco. Quedan por contrastar el límite de par y los coeficientes de deslizamiento con datos instrumentados.

## Dirección y esfuerzos

La [entrada directa](../core/hardware.ts) normaliza por separado cada lado del eje. Exige una lectura dentro del 4,5 % del semirrecorrido bruto al tomar el control. La entrada directa elimina la rampa y la reducción por velocidad del mando virtual. Se mantiene la geometría de Ackermann en la simulación a 120 Hz. Los perfiles anteriores siguen con asistencia salvo que se calibren ambos topes y se active el modo directo.

El [par de diagnóstico](../core/steering.ts) se calcula a partir de las fuerzas de contacto delanteras. Se supone un avance mecánico de 15 mm, un brazo lateral de 12 mm por lado y un avance neumático que disminuye al agotar la adherencia. La contribución del neumático cambia de signo al invertir la marcha. Se combinan los dos momentos ponderados por la derivada de cada ángulo de Ackermann respecto al giro central y se aplica la relación del volante. La contribución de rodadura se atenúa a baja velocidad.

Al maniobrar se estima también la torsión de cada huella delantera. El cambio angular de la rueda más la guiñada del chasis acumulan una deformación limitada a ±0,09 rad. Se relaja exponencialmente a 0,35 por segundo y al recorrer 0,6 anchos de banda de rodadura. La fuerza disponible se reduce con el frenado o el apoyo lateral. Se supone un brazo de 0,30 anchos y se desvanece esta componente entre 0 y 3 m/s. La estimación queda en la telemetría previa a cualquier asistencia. No altera la trayectoria, no está calibrada contra un volante físico ni acciona motores de retorno.

## Alimentación auxiliar y niebla

En cada paso de 1/120 s, el [circuito auxiliar](../core/electrics.ts) combina las cargas como conductancias referidas a 13,5 V. El [motor de arranque](../core/starter.ts) y las luces de freno y señalización comparten la resistencia interna. Durante el giro del motor se desconectan temporalmente los faros, el limpiaparabrisas y la bocina. La carga se integra por amperios y segundos sobre 55 Ah. La corriente de batería positiva corresponde a descarga. Se supone un rendimiento de carga del 88 % y una aceptación máxima de 13 A. Con batería vacía dejan de encenderse los accesorios. El informe de accesorios excluye el trabajo del motor de arranque.

En las variantes térmicas se aproxima el alternador por un regulador de 14,1 V con capacidad proporcional al régimen por encima de 400 rpm y límite de 95 A. El par resistente se obtiene de la potencia de entrada y la velocidad angular. La compensación del ralentí sigue la carga con una constante de tiempo de 160 ms y pierde autoridad al subir de régimen. Las variantes eléctricas emplean un convertidor de 13,85 V y hasta 80 A. El cálculo de consumo añade la demanda a la energía de tracción, con eficiencias del 62 % y 92 % para alternador y convertidor. La batería auxiliar se inicializa al crear cada coche y se copia al recuperar incidentes. Faltan calibración por modelo, consumos en reposo, temperatura y envejecimiento.

La [dispersión de los faros](../apps/web/mist.ts) se integra con 14 o 24 muestras por óptica dentro de la proyección, hasta la primera superficie opaca y un máximo de 105 m. El muestreo se concentra cerca de la lente y utiliza los perfiles angulares de los focos de la escena. La atenuación usa las distancias desde la lámpara a la gota y desde esta al observador, con coeficiente 3 dividido por el alcance elegido. En calidad alta se comprueban además los dos mapas de sombras. Para las farolas se integran dos distribuciones gaussianas por foco activo bajo el difusor, con un máximo de cinco. La [composición](../apps/web/lighting.ts) reconstruye ambas componentes a partir de un búfer a media resolución por eje, pondera la profundidad y mezcla el color antes del ajuste tonal.

El alcance de fundido de la escena es un parámetro gráfico. La dispersión simple emplea factores ajustados visualmente, sin fotometría medida ni sombras volumétricas de las farolas. Los espejos y la vista de marcha atrás mantienen su renderizado directo. La luz del antiniebla se añade al patrón de cruce en las mismas dos proyecciones. Los difusores bajos de la carrocería son independientes. No se simula una óptica antiniebla trasera.

## Preparación, convertidor y servofreno

La [práctica de preparación](../core/preparation.ts) inicia el centro geométrico del coche en la plaza medida. El centro de masa se desplaza según el reparto estático. La [cámara](../apps/web/view.ts) envía la vista de espejo cuando la transición ha superado el 87 %. Las laterales exigen al menos 0,74 rad de giro y menos de 0,38 rad de inclinación. El contador de cada vista conserva la duración continua más larga. Las pulsaciones breves no se suman. La demostración actúa sobre los mandos y espera hasta que la misma cámara confirme el encuadre.

En [la transmisión](../core/vehicle.ts) se encontró que abrir ligeramente el acelerador al salir en una rampa podía reducir el empuje. En primera o atrás, tras seleccionar D o R en un automático térmico, la mezcla de la rama hidráulica con el acoplamiento depende ahora de la velocidad de la turbina. La contribución del [convertidor](../core/converter.ts) se reduce entre 830 y 1.550 rpm y al aproximarse a menos de 120 rpm del motor. El objetivo del regulador de ralentí sube proporcionalmente al acelerador durante el arranque en carga. Se mantiene la contabilidad de energía disipada.

El servofreno térmico parte de una reserva unitaria. Al soltar el pedal con el motor detenido se descuenta 0,36 por carrera completa, proporcional en carreras parciales. La demanda de presión es el esfuerzo normalizado por el factor 0,28 + 0,72 × reserva. En marcha recupera de 0,51 a 0,67 por segundo según las revoluciones. El eléctrico conserva la ayuda. Son parámetros de simulación sin calibración en un vehículo. El modelo no representa fugas ni fallos del circuito. Las sesiones antiguas reciben una reserva inicial completa al recuperar el estado.

En la [vista del instructor](../apps/web/driver.ts) los hombros siguen al asiento y se calcula el codo a partir de las posiciones del hombro y de la palma. El agarre se aproxima para que las manos se mantengan en sus mitades del aro. Quedan por validar el alcance en ajustes extremos y el cambio de mano en curvas cerradas. Las vistas exteriores usan [una malla interior por vehículo](../apps/web/cabin-insert.ts) con un ocupante simplificado en los coches en circulación. Las lunas transparentes respetan la profundidad del habitáculo y la reflexión se desactiva al capturar el entorno.

## Salida de una plaza

En [Incorporación](../core/merge.ts) el turismo que sale primero se integra a 120 Hz con el mismo modelo del jugador, su propia transmisión manual asistida y el terreno bajo sus cuatro ruedas. En el ejemplo ambos controladores proyectan el eje trasero durante el contravolante y después corrigen el desvío del carril. El informe distingue la separación longitudinal respecto al vehículo en movimiento de la [distancia entre dos rectángulos orientados](../core/contact.ts) respecto al coche estacionado. Al solaparse en longitud, la separación física puede seguir siendo positiva.

La primera salida se registra al acumular más de 10 cm de movimiento o cruzar el borde de la franja. El centrado exige avanzar más allá de los 6 m desde el centro del hueco, con desviación lateral inferior a 35 cm, error de rumbo menor de 0,09 rad y velocidad superior a 0,72 m/s. Hay que mantenerlo un segundo y cancelar la señal. El tráfico colocado para este ejercicio no se genera en la circulación libre.

Las muestras del turismo conservan el cabeceo, el balanceo, la altura relativa y el giro de cada neumático. En los vehículos estacionados la corrección del apoyo se incorpora al combinar la geometría, sin añadir cuatro grupos móviles por coche.

## Control de cambios

El flujo [map-review.yml](../.github/workflows/map-review.yml) crea una propuesta mensual. También se puede lanzar manualmente. No tiene permisos de escritura del repositorio. Usa el mapa de producción como referencia, descarga el último extracto, reconstruye un candidato independiente y entrega un informe de diferencias. Para probarlo en local con el mapa instalado ejecuta lo siguiente.

```sh
.venv/bin/python geo/fetch.py --latest
.venv/bin/python geo/build.py .cache/candidate
.venv/bin/python geo/review.py public/world .cache/candidate > .cache/propuesta.json
```

Revisa las altas, bajas, geometrías, etiquetas, giros, controles y fechas. La comparación comprueba primero las huellas SHA-256 de los archivos distribuidos y después contrasta el contenido sin comprimir. El campo packagingOnly cuenta cambios del contenedor que no afectan a los datos. La fecha es la edición de OSM. Las propuestas locales se conservan separadas. Comprueba los avisos en campo, revisa las condiciones de la fuente y vuelve a probar las rutas y los puntos iniciales. Los índices numéricos de segmentos, incluido el inicial 20021, dependen del paquete. Hay que remapearlos mediante ID de vía y posición y migrar favoritos, historial y pruebas antes de cambiar de versión. Actualiza el manifiesto de orígenes, genera un ZIP nuevo con directorio world, publica una versión con atribución y fija el enlace y la huella en tools/world.sh. Conserva el paquete anterior para volver a él con el commit correspondiente. La reconstrucción actual recorre todo el extracto y evita reescribir archivos idénticos. No hay fusión automática de correcciones ni publicación sin revisión.

### Parche y recuperación de posiciones

El trabajo de revisión construye el candidato completo y prepara una distribución incremental. Para probarlo en local a partir de dos mapas ya preparados, usa nombres de salida nuevos. Los comandos no cambian el paquete en uso.

```sh
.venv/bin/python geo/migration.py public/world .cache/candidate .cache/migration.json.gz
.venv/bin/python geo/delta.py build public/world .cache/candidate .cache/sectors.zip
.venv/bin/python geo/delta.py apply public/world .cache/sectors.zip .cache/staging
.venv/bin/python geo/delta.py rollback .cache/staging .cache/sectors.zip .cache/restored
.venv/bin/python geo/review.py public/world .cache/restored
```

El ZIP conserva ambas versiones de los archivos que han cambiado y los manifiestos para validar origen y destino. Ante cambios únicamente en el contenedor gzip se conservan los bytes anteriores y se adapta la huella en el manifiesto de destino. La comparación de staging debe coincidir con el contenido descomprimido del candidato. Tras el rollback deben coincidir también los contenedores originales. Los parches se generan localmente o en Actions con fuentes examinadas. Los hashes verifican integridad, sin autenticar al editor. No se instalan automáticamente.

La migración compara ID de vía, coordenadas dirigidas en decímetros, clase de estructura y acceso. Descarta sentidos prohibidos o condicionales y marca las coincidencias múltiples para revisión. El archivo comprimido enumera los pares de índices que cambiaron y los índices pendientes. Para convertir una copia de un informe exportado añade `--report informe.json` al comando de migración y elige una salida con extensión .json. Se revisan ruta, giros, salida, incidencias, vehículos y mandos guardados. Se conservan la versión original, calificaciones y notas, con migratedTo como edición de destino. Si no se puede reasignar un dato, se interrumpe antes de escribir. Falta integrar la migración en el almacenamiento del navegador. La tarea de Actions nunca lee un informe de usuario.

Al comparar map-261220 consigo mismo se encontraron 405.411 sentidos admitidos por el filtro. Se reconocieron 405.405 de forma unívoca. Los segmentos 240746, 240747 y 240748 de la vía OSM 1590120296 repiten las mismas dos posiciones, dejando seis sentidos ambiguos. Se mantienen pendientes. En pruebas independientes con geometrías sintéticas se invirtieron y permutaron tramos y se comprobaron cambios de dirección, giros prohibidos, altas, bajas, recompresión, datos dañados y recuperación exacta del origen.

## Observaciones de campo

`geo/observations.py` acepta una lista JSON de detecciones ya clasificadas. Cada fila requiere object, code, lon, lat, bearing_grid_deg, date, source y authorized verdadero. La autorización se comprueba por el responsable de los datos antes de importar. El azimut se mide en grados horarios respecto al norte de cuadrícula. Ejecuta `.venv/bin/python geo/observations.py observaciones.json`. El cálculo exige al menos dos observaciones, comprueba línea de base, condición geométrica, sentido, distancia y residuo, agrupa duplicados y devuelve vías candidatas en 14 m. La salida queda pendiente. No atribuye automáticamente orientación de la cara visible, carril ni derecho de uso. No envíes imágenes, caras, matrículas o credenciales.

## Dinámica, tráfico y ampliaciones

El integrador avanza a 120 Hz con acumulador y limita el tiempo recuperable tras una pausa larga. Las fuerzas longitudinales incluyen pendiente, arrastre, rodadura, relación de transmisión, par y acoplamiento del embrague. Cada contacto combina guiado Ackermann, inercia de rueda, fuerzas en el círculo de fricción y amortiguación de suspensión. Las cargas se calculan a partir de las aceleraciones del paso anterior. El ABS limita la fuerza solicitada según la reserva de adherencia. El control de tracción limita el par transferido y el asistente de estabilidad puede frenar selectivamente en automático. Son modelos simplificados. Falta transmisión diferencial acoplada, simulación hidráulica del ABS, respuesta vertical a microperfil, deformación por impacto y validación experimental. Los parámetros describen vehículos genéricos.

En Fondos del Segura y el eje de Hoya del Enamorado se [recorta el área de apoyo](../core/paint-area.ts) contra los rectángulos de pintura. La huella es rectangular, con presión uniforme y anchura igual a la banda de rodadura. A carga nominal, su longitud es 0,70 veces la anchura. En cada rueda se multiplica esa longitud por la raíz cuadrada de la razón entre la reacción vertical del paso anterior y media carga estática de su eje. Se limita el factor a 0,70–1,30 y se conserva la referencia inicial cuando aún no hay cargas. El ángulo de giro también procede del paso anterior a 120 Hz. El modelo aproxima el cambio de superficie de contacto al transferir peso. Quedan pendientes las curvas de carga y presión medidas. Cada trazo resta de la superficie restante las partes que cubre. Las uniones, cruces y óvalos solo cuentan una vez. El cálculo incluye la pendiente del eje de referencia en planta. En Hoya se incluye la pintura del cruce semaforizado en el mismo recorte que el eje del parque. Se aplica el área también a las marcas de los otros cinco cruces modelados en [semáforos](../core/lights.ts). La huella variable se emplea además en los bordillos rebajados, el frente comercial, la estación de prácticas, el ramal sur de la GC-23 y la gravilla y pintura de la GC-340. En calles genéricas se mantiene la muestra central.

El porcentaje cubierto interpola los coeficientes sintéticos del asfalto y la pintura antes de aplicar la exposición a la lluvia y la sustentación. En seco se pasa de 0,97 a 0,86 y en mojado de 0,61 a 0,44. El relieve asignado a la pintura también se pondera por el área, hasta 1 mm. Falta contrastar estas hipótesis con neumáticos, cargas y firmes medidos.

El [modelo opcional de agua](../core/water.ts) usa la velocidad del centro de la rueda respecto del firme, incluido el movimiento por guiñada. La rueda puede desplazar agua incluso si se bloquea. La presión dinámica se aproxima como 500 veces el cuadrado de la velocidad en m/s. La sustentación se limita suavemente al 75 % de la carga. Esa fracción deja de contribuir al límite combinado de frenada y deriva. La suspensión conserva la reacción vertical total. La fuerza de arrastre se opone al movimiento de cada rueda por separado y genera un momento si las dos huellas tienen distinta exposición.

El valor de 222 kPa de referencia, la dependencia con la carga y el ancho, los coeficientes de pérdida y drenaje y el límite de sustentación son elecciones de diseño. Se usa una distribución espacial común para la física y los reflejos. El dibujo aproxima el brillo y omite parte de la atenuación por pendiente y firme. No se resuelven ni el flujo por surcos de neumático ni las roderas que dejan los demás vehículos. Véanse [resultados y límites](pruebas.md#lluvia-y-viviendas-de-hoya).

En [vehicle.ts](../core/vehicle.ts) añade una fila con caja, masa, dimensiones, potencia, par, grupo, resistencia aerodinámica, tracción, pintura y capacidad. Revisa las proporciones de [car.ts](../apps/web/car.ts), la selección en el garaje y las pruebas. Los doce perfiles comparten mallas paramétricas e interior. Para un ejercicio añade un tema en lessons y el predicado de selección en setLesson en [main.ts](../apps/web/main.ts). Los cambios de orden requieren migrar los identificadores locales.

Los agentes cercanos avanzan a 30 Hz, siguen su [circuito](#circuitos-del-tráfico) y ajustan la velocidad a huecos, controles y cruces. La densidad y las fases son sintéticas. Más allá de 300 m la posición sale del horario del circuito. Pueden producirse solapamientos, sobre todo en glorietas pequeñas. Las colisiones se aproximan con envolventes. El motor y la rodadura usan Web Audio. La voz depende de una voz española local disponible en el navegador.


## Paquete de instalación para Windows

Después del empaquetado con win32-x64, ejecuta `node tools/windows.mjs .cache/build-XXXXXX/JustDrive` con la carpeta de la compilación Windows. Requiere NSIS 3, probado con 3.13. En macOS el comando fija un idioma UTF-8, porque sin él makensis se detiene. Se puede ajustar la ruta del binario con MAKENSIS y el directorio de recursos con NSISDIR. El asistente escribe en el perfil local, registra un acceso de inicio y genera una lista explícita de archivos para desinstalar. No borra perfiles ni directorios recursivamente. Para probar una versión publicada ejecuta [desktop.yml](../.github/workflows/desktop.yml) en la revisión con el mismo número de versión.
