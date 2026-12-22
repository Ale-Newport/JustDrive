# Las Palmas · capa lp-1

Esta capa se carga al iniciar la práctica. La red de diciembre de 2026 conserva sus identificadores. En Hoya del Enamorado se mantiene la salida sobre el tramo 20021, en la [vía 32196776](https://www.openstreetmap.org/way/32196776).

## Qué se ha reconstruido

| Evidencia | Transformación y alcance |
|---|---|
| [Servicio WCS MDT del Sistema Cartográfico Nacional](https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) | Cuatro descargas de Elevacion4083_5, valores enteros de metro, recorte de 16 × 18 km que incluye mar, malla de 5 m. El filtro gaussiano de 6,6 m atenúa los escalones del muestreo. La codificación a 5 cm evita perder decimales del filtro. No acredita esa precisión. |
| [Ortofoto de máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) | Textura del terreno de 4096 × 4096 sobre 3,2 × 3,2 km de Siete Palmas. Consulta aparte de 165 × 330 m para situar las hileras, la acera y el aparcamiento. Sin fecha de vuelo confirmada. |
| [Catastro INSPIRE, edificios](https://www.catastro.hacienda.gob.es/webinspire/index.html) | Municipio 35017, 21 de agosto de 2026. Se emplean plantas y geometría transformada, sin referencias catastrales ni direcciones. De 110.917 partes consideradas, se generan 35.545 volúmenes adicionales, y se estima altura para 17.764 huellas OSM sin dato propio. Se excluyeron 3.978 candidatos por proximidad al tráfico antes del último recorte. Una parte no equivale a un edificio. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | La capa indexa 47.577 árboles, 1.432 paradas, 1.233 bancos, 550 polígonos deportivos y elementos de caminos, jardines y barreras en el rectángulo de trabajo. Los objetos que cruzan sectores se asignan por el inicio de su geometría. Es posible que desaparezcan antes de salir del campo visual. |

El parque, la plaza, los bloques residenciales y las pistas se pueden reconocer por su posición relativa. Las copas, especies que faltaban, balcones, aparcamiento, ocupación, luces y acabados son interpretaciones. Los vehículos aparcados tienen posiciones reproducibles en una banda estimada del tramo de salida. Los 3,1 m por planta son una hipótesis. Las partes con patio interior pueden generar un volumen cerrado. No hay reconocimiento oficial de una zona de examen. Se mantienen los avisos sin sanción para datos insuficientes.

La interpolación en la salida produce 168,09 m y una pendiente local del 0,38 % en el sentido de salida. Son resultados del modelo. La malla de 5 m es de terreno desnudo y la referencia insular fuera de ella es un modelo de superficie. La franja de transición de 160 m reduce discontinuidades. Los valores ausentes del mosaico marino se sustituyen por cero. En los 1.553 tramos etiquetados con estructuras se interpola entre extremos de cadenas de grado dos, por separado del suelo. Se desconoce la altura de tablero real, el gálibo y la sección de portales. La malla superficial puede tapar entradas de túneles y algunas rampas pueden quedar desalineadas.

## Hoya del Enamorado

El ejercicio de estacionamiento usa el eje de 213,01 m de la vía 32196776 entre los puntos locales (45831,3 m, 11304,9 m) y (45790,7 m, 11514 m). El origen local resta 410.000 m al este y resta el norte a 3.120.000 m en EPSG 4083. La búsqueda exige la vía y los dos extremos con 30 cm de tolerancia. Esta tolerancia evita trasladar automáticamente la práctica a una vía distinta cuando cambia el mapa.

* Los dos carriles constan en OSM. Su anchura de 3,12 m, la banda de 2,21 m y el hueco libre de 8 m centrado a 47,2 m del extremo norte son decisiones del modelo. La ortofoto permite apreciar la hilera oriental pero las copas ocultan buena parte del suelo. No se conoce la regulación de estacionamiento ni se afirma que exista esa plaza.
* Los rebajes orientales toman como referencia los ejes de servicio [1234386218](https://www.openstreetmap.org/way/1234386218) y [756936039](https://www.openstreetmap.org/way/756936039). La rampa y la anchura de las entradas son estimaciones. El bordillo físico solo se ensaya en el tramo recto de la práctica. La continuidad de los accesos y su uso actual quedan pendientes de inspección.
* Los bloques de cuatro plantas [935899148](https://www.openstreetmap.org/way/935899148), [935899164](https://www.openstreetmap.org/way/935899164) y [935899162](https://www.openstreetmap.org/way/935899162) se distinguen por el arranque de su huella, la altura y el número de vértices. La cubierta rojiza y la disposición general se basan en la ortofoto. Los remates, persianas, portales y balcones son procedurales. Los alcorques se sitúan en los troncos cartografiados. La especie y las dimensiones de las copas se aproximan.

![Estacionamiento completado en el modelo de Hoya del Enamorado](media/hoya-estacionado.jpg)

## Glorieta de Lomo San Lázaro

El tramo de **Hoya del Enamorado** enlaza con la [glorieta OSM 158805040](https://www.openstreetmap.org/way/158805040) y la [isleta 1191300860](https://www.openstreetmap.org/way/1191300860). Se conserva el grafo de 19 segmentos del anillo con sus cuatro accesos y sus cuatro salidas. Se usó una segunda consulta al [servicio PNOA de máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) de 1.200 × 1.200 muestras sobre 240 × 240 m, EPSG 4083, entre (455620, 3108240) y (455860, 3108480). El paso de muestreo es de 20 cm. No implica esa precisión de la observación ni confirma la fecha del vuelo.

* Sobre el centro seleccionado en la imagen, 240 radios muestreados dan una banda clara en torno a 5,5 m. La reconstrucción usa el centro proyectado (455736,58, 3108336,52). El radio exterior de 14,15 m y la división de carriles a 9,55 m son estimaciones visuales. Se reconocen dos árboles sobre la isleta en el extracto OSM. Se omiten objetos puntuales que invaden el firme reconstruido.
* Los seis pasos peatonales están asociados a los nodos ya existentes. Se obtienen 52 máximos claros en perfiles transversales con separación típica de un metro. Las 53 bandas del modelo se completan por periodicidad donde hay sombras. Los cebreados, triángulos, líneas de cesión y rebajes se han aproximado. Se comparten entre el plano y el renderizado las líneas y las franjas que intervienen en el cálculo de adherencia. La altura de bordillo de 14,4 cm es un parámetro de simulación. No se han certificado señales verticales ni cambios de regulación.
* La plaza al suroeste tiene dos sectores circulares distintos. El ajuste robusto a las transiciones claras y oscuras da radios de 14,8 y 14,7 m y un arco interior de 8,8 m. Las gradas, los muretes, las luminarias y las barandillas tienen alturas y acabados aproximados. La ocupación de los aparcamientos es sintética y repetible. No se cambian permisos de acceso ni se añaden viales.
* En las rutas se cuentan nodos con salida accesible en el grafo, a partir de la incorporación. Los ramales próximos de una misma calle pueden contar como salidas distintas. Los vehículos simulados anticipan el cruce con el tráfico que ya circula y usan trayectorias continuas en las 16 combinaciones locales de entrada y salida. La asignación de carril, los tiempos de reacción y las preferencias de giro son hipótesis. No hay aforos ni simulación completa de los dos carriles.

El [extractor](../geo/lazaro.py) incluye la consulta y la huella SHA-256 de la ortofoto. Desde la raíz, ejecuta `python geo/lazaro.py --fetch` en el entorno geográfico para generar [las medidas](../core/lazaro.json). Si cambia la imagen, la herramienta exige revisar los datos antes de sustituirlos. Las dimensiones de detalle y la orientación del eje se comprueban en [la geometría compartida](../core/lazaro.ts). Se aplican las atribuciones del SCNE y OSM indicadas al final.

## Parque Juan Pablo II

![Salida de Hoya y plano del parque en la web](media/juan-pablo-ii.png)

El plano utiliza el [contorno OSM del parque](https://www.openstreetmap.org/way/31508227), dos láminas de agua, trazados deportivos, plazas y otros recintos. La parte tridimensional más detallada corresponde al sector sur visible desde la calle. [Geometría derivada e identificadores originales](../core/parque.json) · [Extracción reproducible](../geo/parque.py).

* La [plaza de las palmeras](https://www.openstreetmap.org/way/583836329), su [continuación](https://www.openstreetmap.org/way/583836330), la [plataforma superior](https://www.openstreetmap.org/way/583836317) y la [zona de ejercicio](https://www.openstreetmap.org/way/583836318) sirven de referencia para modelar terrazas, pavimento, arbolado y aparatos. La [adjudicación municipal de octubre de 2023](https://www.laspalmasgc.es/es/ayuntamiento/prensa-y-comunicacion/notas-de-prensa/nota-de-prensa/El-Ayuntamiento-adjudica-las-obras-de-renovacion-y-mejoras-del-parque-Juan-Pablo-II-en-Siete-Palmas/) describe cambios previstos en alcorques y pavimento. El estado actual queda por confirmar.
* Se conservaron las cuatro esquinas de cada una de las pistas [510315278](https://www.openstreetmap.org/way/510315278) y [510315277](https://www.openstreetmap.org/way/510315277). El modelo nivela los campos y genera cerramiento, porterías, redes y focos. El [Ayuntamiento documenta la intervención en tres pistas](https://www.laspalmasgc.es/es/ayuntamiento/prensa-y-comunicacion/notas-de-prensa/nota-de-prensa/El-Ayuntamiento-invierte-cerca-de-100.000-euros-en-la-renovacion-de-las-canchas-deportivas-del-Parque-Juan-Pablo-II/). Se han detallado dos. El rojo y el verde siguen la apariencia en la ortofoto local. Los acabados, los apoyos y las cotas son estimaciones.
* En la ortofoto de Hoya, dos perfiles longitudinales separados 12 m muestran nueve bandas claras entre 161,0 y 167,6 m desde el extremo norte del tramo. Se interpretan como una zona escalonada. La división en dos peldaños por banda, el desnivel de 2,85 m, el paso central y el pasamanos son hipótesis. No se conoce el número real de escalones ni la accesibilidad de ese punto.
* Sobre la calzada se estiman las franjas entre los metros 206,8 y 210,7. La imagen de 750 × 1.500 píxeles cubre 165 × 330 m. Se promedian los canales RGB, se proyectan muestras sobre el eje local y se busca la serie más larga de filas con al menos diez muestras por encima de 143 sobre 255. En el perfil transversal aparecen siete máximos claros separados aproximadamente un metro. Las tres franjas restantes bajo las copas se extrapolan. La resolución de 22 cm por píxel y las sombras limitan la precisión. La interpolación no implica exactitud decimétrica.
* El paso se muestra como ejercicio, sin semáforo asignado ni penalización. Se desconoce la regulación actual. La detección no cambia los nodos del grafo ni las cifras de controles importados. La acera occidental se prolonga frente a los dos accesos orientales y se rebaja junto al paso. La reacción del neumático al bordillo se limita a la recta, hasta un metro antes de las franjas.

La escena omite árboles, palmeras, bancos y farolas cuando su punto cae dentro del ancho modelado de la vía más 15 cm de margen lateral. Se conservan las coordenadas originales para revisión. La anchura estimada puede ocultar mobiliario que sí existe, especialmente en calles de convivencia.

## Ciudad Deportiva de Siete Palmas

La revisión web posterior a 0.3.0 conserva los vértices de 44 huellas del sector 45_11 para reconocer las piezas deportivas. El [índice generado](../apps/web/venues.json) solo da una coincidencia si todos los vértices coinciden con la geometría revisada. No modifica los identificadores de los recorridos. La ortofoto muestra la configuración de tribuna con cubierta occidental y el resto del graderío al aire libre. Se representa esa configuración. [El proyecto de reforma](https://bis211.com/proyecto/estadio-de-gran-canaria/) requiere su propia reconstrucción y revisión de las obras y de las afecciones al tráfico.

* El [graderío](https://www.openstreetmap.org/way/838329801) se reconstruye cortando el contorno con rayos desde el centro del [terreno de juego](https://www.openstreetmap.org/way/838329851). La [cubierta](https://www.openstreetmap.org/way/838660717) tiene estructura y apoyos independientes. El MDT sitúa el césped cerca de los 192 m y parte de la explanada unos 19 m por encima. Se usaron como referencias la [ficha del estadio](https://xxegc.ciudaddeportivagc.com/genesis/datos-generales.php) para la altura de los mástiles y la [descripción de la iluminación](https://www.atlanticohoy.com/gran-canaria/estadio-gran-canaria-estrena-iluminacion-ultima-generacion-temporada-2024-25_1535397_102_amp.html) para su distribución general. Las posiciones exactas, el número de filas, los módulos de las puertas y la estructura de la tribuna son estimados.
* El [Arena](https://www.openstreetmap.org/way/289163235) toma centro y orientación de su huella. La [memoria de los arquitectos](https://mmft2018.arquitectosgrancanaria.es/proyectos/grancanaria_arena/) establece un cuerpo de 123,5 × 93 m, 21 m sobre la calle occidental, un hueco sur de 90 × 12 m y 12,36 m de desnivel entre plazas. Se ha modelado el volumen exterior, rampas, lucernario y paneles. No se conoce cada apoyo o panel ni la cota exacta de cada puerta.

Las capturas de Chrome muestran los dos puntos de vista después de frenar y girar la cámara en la versión web. Las aproximaciones a los edificios parten de una calle de la red, sin certificar las condiciones de la vía real.

![Tribuna desde Matías Vega Guerra](media/estadio.jpg)

![Gran Canaria Arena desde la calzada](media/arena.jpg)

## Datos y licencias

* MDT y PNOA, © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se han recortado y combinado coberturas, filtrado cotas y adaptado el color durante el renderizado. [Servicios del IGN](https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign).
* La Dirección General del Catastro del Ministerio de Hacienda es autora y propietaria de la información original. [Licencia INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/documentos/Licencia.pdf) y [catálogo provincial](https://www.catastro.hacienda.gob.es/INSPIRE/buildings/35/ES.SDGC.bu.atom_35.xml). Los volúmenes del juego se recalculan a partir de polígonos exteriores simplificados, alturas estimadas y exclusiones contra edificios y vías. El producto no acredita circunstancias reales de inmuebles. La DGC no es responsable de esta adaptación. Los originales se mantienen fuera del repositorio.
* © colaboradores de OpenStreetMap. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Capas derivadas disponibles](../public/palmas) y [paquete insular](https://github.com/Ale-Newport/JustDrive/releases/tag/map-261220). Los datos derivados de OSM están sujetos a ODbL. La licencia de los datos no concede derechos sobre el código del programa.

## Regeneración local

Después de preparar la [base insular](ingenieria.md) y el entorno de Python, ejecutar en la raíz del proyecto.

```sh
.venv/bin/python geo/fetch.py
node tools/prepare.mjs
.venv/bin/python geo/palmas.py --fetch
.venv/bin/python geo/venues.py
.venv/bin/python geo/parque.py
npm test
node --import tsx tools/autodrive.mjs
```

[Entradas y huellas](../geo/palmas.json) y [salidas](../public/palmas/manifest.json) se verifican por SHA-256. La descarga está fechada el 22 de diciembre de 2026. Los servicios de máxima actualidad y el ZIP municipal cambian. Ante una nueva huella, la reconstrucción se interrumpe para comprobar la edición antes de sustituir la versión. Los binarios ya incluidos permiten compilar la aplicación mientras tanto. Las comparaciones mensuales de la red aún no actualizan esta capa.

## Verificación reproducible

Los [ensayos de física](../tests/dynamics.test.ts) exigen que la suma de las cargas iguale el peso en llano, que cada rueda permanezca dentro de su círculo de adherencia, que la rueda interior gire más y que la exterior soporte más carga. Cubren doce aceleraciones distintas, ABS bajo lluvia, parada, arranque manual en pendiente del 7,5 %, frenada regenerativa, inversión de ejes y palanca. La entrada de hardware se prueba con valores sintéticos.

| Recorrido desde Hoya del Enamorado | Tramos | km simulados | Recolocaciones |
|---|---:|---:|---:|
| Maspalomas | 906 | 55,59 | 0 |
| Telde | 550 | 16,76 | 0 |
| Tejeda | 1.650 | 31,53 | 0 |
| Agaete | 1.057 | 34,38 | 0 |
| Teror | 635 | 15,80 | 0 |
| Arucas | 301 | 10,91 | 0 |
| La Aldea de San Nicolás | 3.579 | 61,93 | 0 |

El algoritmo penaliza cambios de rumbo superiores a 2,2 radianes en un único nodo. El conductor de prueba anticipa curvas hasta 50 m. Agaete y Arucas cambiaron de itinerario respecto a la versión anterior. Los dos giros conflictivos de la GC-172 y la GC-20 siguen necesitando inspección. Prueba en seco con el compacto y control a 20 Hz. Excluye gráficos, límites de edificios, aparcamiento, tráfico, cumplimiento de normas y validación de carriles. Las distancias redondeadas suman 226,90 km.

En la aplicación arm64, M2 Max a 1920 × 1080, se midieron 721 fotogramas en 6.006 ms en exterior y 617 en 6.010 ms en cabina. Medias de 120,05 y 102,66 FPS, percentiles 95 de intervalo de 10,2 y 10,1 ms. Chrome 159 recorrió 55 m, generó el aviso del cinturón, guardó el informe, reprodujo el incidente y recuperó el historial tras recargar. Los resultados son de sesiones breves y automatizadas.
