# Las Palmas · capa lp-1

Esta capa se carga al iniciar la práctica. La red de diciembre de 2026 conserva sus identificadores. En Hoya del Enamorado se mantiene la salida sobre el tramo 20021, en la [vía 32196776](https://www.openstreetmap.org/way/32196776).

## Qué se ha reconstruido

| Evidencia | Transformación y alcance |
|---|---|
| [Servicio WCS MDS del Sistema Cartográfico Nacional](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) | © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). MDS de 5 m y MDS normalizados de edificación y vegetación de 2,5 m reproyectados y agregados para [Las Ramblas](#las-ramblas-desde-la-parada-404). |
| [Servicio WCS MDT del Sistema Cartográfico Nacional](https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) | Cuatro descargas de Elevacion4083_5, valores enteros de metro, recorte de 16 × 18 km que incluye mar, malla de 5 m. El filtro gaussiano de 6,6 m atenúa los escalones del muestreo. La codificación a 5 cm evita perder decimales del filtro. No acredita esa precisión. |
| [Ortofoto de máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) | Textura del terreno de 4096 × 4096 sobre 3,2 × 3,2 km de Siete Palmas. Consulta aparte de 165 × 330 m para situar las hileras, la acera y el aparcamiento. Sin fecha de vuelo confirmada. |
| [Catastro INSPIRE, edificios](https://www.catastro.hacienda.gob.es/webinspire/index.html) | Municipio 35017, 21 de agosto de 2026. Se emplean plantas y geometría transformada, sin referencias catastrales ni direcciones. De 110.917 partes consideradas, se generan 35.545 volúmenes adicionales, y se estima altura para 17.764 huellas OSM sin dato propio. Se excluyeron 3.978 candidatos por proximidad al tráfico antes del último recorte. Una parte no equivale a un edificio. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | La capa indexa 47.577 árboles, 1.432 paradas, 1.233 bancos, 550 polígonos deportivos y elementos de caminos, jardines y barreras en el rectángulo de trabajo. Los objetos que cruzan sectores se asignan por el inicio de su geometría. Es posible que desaparezcan antes de salir del campo visual. |

El parque, la plaza, los bloques residenciales y las pistas se pueden reconocer por su posición relativa. Las copas, especies que faltaban, balcones, aparcamiento, ocupación, luces y acabados son interpretaciones. Los vehículos aparcados tienen posiciones reproducibles en una banda estimada del tramo de salida. Los 3,1 m por planta son una hipótesis. Las partes con patio interior pueden generar un volumen cerrado. No hay reconocimiento oficial de una zona de examen. Se mantienen los avisos sin sanción para datos insuficientes.

La interpolación en la salida produce 168,09 m y una pendiente local del 0,38 % en el sentido de salida. Son resultados del modelo. La malla de 5 m es de terreno desnudo y la referencia insular fuera de ella es un modelo de superficie. La franja de transición de 160 m reduce discontinuidades. Los valores ausentes del mosaico marino se sustituyen por cero. En los 1.553 tramos etiquetados con estructuras se interpola entre extremos de cadenas de grado dos, por separado del suelo. Se desconoce la altura de tablero real, el gálibo y la sección de portales. La malla superficial puede tapar entradas de túneles y algunas rampas pueden quedar desalineadas.

## Cruce de Harald Flick y Alférez Provisional

En **Punto de partida → Harald Flick · Cruce con Alférez Provisional** se sale hacia el noroeste. Tras el paso de peatones se distingue el triángulo rayado. Enfrente queda el instituto. La vía de la derecha sigue la curva de la fachada residencial. Se puede [ver la aproximación desde la cabina](media/harald-cab.jpg).

![Vista superior del cruce en el simulador, con Alférez al oeste del bloque de cubierta roja](media/harald-plan.jpg)

### Cómo se trazó el cruce

Las vías [Alférez Provisional](https://www.openstreetmap.org/way/158805039) y [Harald Flick](https://www.openstreetmap.org/way/158811042) comparten el [nodo 1709431225](https://www.openstreetmap.org/node/1709431225). Se comprobó el punto común y los dos pasos del extracto de OpenStreetMap frente a los anclajes del simulador. Se usaron dos imágenes del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), 2021 y máxima actualidad, con muestreo de 20 cm y proyección EPSG:4083. Las peticiones y huellas SHA-256 están en [north.json](../geo/north.json). Las imágenes de esta página son capturas del simulador.

* En el [paso sur](https://www.openstreetmap.org/node/4280347149) se ajustaron nueve centros de franja de la imagen de máxima actualidad a una separación de un metro. Se completó la décima, oculta en parte, a partir de la traza visible en 2021.
* En el [paso de Harald Flick](https://www.openstreetmap.org/node/1709431000) se usaron nueve centros de la imagen de máxima actualidad. Los extremos de las franjas, el ancho de 49 cm y la longitud de 4 m son aproximaciones.
* Se trazaron manualmente el rayado, las flechas, el triángulo de ceda el paso y las referencias transversales. La zona rayada cambió entre vuelos. Se reprodujo el contorno más reciente. El texto STOP se redibujó con trazos. Las ramas bajo las copas, los bordillos, los radios de giro, la posición de las luminarias y las pendientes de los rebajes son estimaciones.

![La furgoneta entra en Harald Flick junto a los dos carriles de aproximación](media/harald-queue.jpg)

### Edificios y relieve

Se compararon las tres huellas de OSM con la unión de las partes de [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) del municipio 35017. La cobertura se calcula dividiendo el área de intersección por el área de la huella de OSM. Describe la concordancia entre conjuntos de datos.

| Huella | Partes | Plantas según Catastro | Cobertura |
|---|---:|---|---:|
| [Instituto](https://www.openstreetmap.org/way/756936025) | 6 | 1 a 4 | 99,884 % |
| [Edificio al sur de Harald Flick](https://www.openstreetmap.org/way/757056620) | 2 | 1 y 3 | 99,616 % |
| [Bloque residencial](https://www.openstreetmap.org/way/843259254) | 7 | 4, 6 y 7 | 99,859 % |

Las quince partes se usan en el mapa, el horizonte y el cálculo de luz ambiental. En el instituto se conserva de cerca la [cubierta ya reconstruida](#hoya-del-enamorado-frente-al-ies-los-tarahales). En las plantas segunda, tercera y cuarta, la intersección dividida por la unión de los contornos de ambas fuentes es del 99,70 %, 99,48 % y 96,52 %. En el bloque residencial se identificó un solape de 8,1 m². El cuerpo superior arranca en la cubierta de seis plantas.

Las nueve partes de los otros dos edificios sustituyen a los dos volúmenes simples cercanos. Se mantuvieron los contornos exteriores de OSM para colisiones. Las alturas de 3,1 m por planta, acabados, ventanas, balcones y accesos son de diseño propio. Las trayectorias, la prioridad y los tiempos peatonales son supuestos de simulación. Queda por comprobar sobre el terreno la regulación de cada giro y la señalización actual.

## Alférez Provisional y la ladera de Hoya

En **Punto de partida → Alférez Provisional · Ladera de Los Tarahales** sales hacia el sur. A la derecha queda el solar que baja hasta Hoya del Enamorado. Más adelante se ven el bloque escalonado y el instituto. Al invertir el sentido se circula hacia el paso de la parte norte del tramo.

![Calzada y ladera desde la salida de Alférez Provisional en el simulador](media/alferez-ladera.jpg)

### Eje, carriles y pasos

Se reconstruyeron 272,34 m de la [vía 158805039](https://www.openstreetmap.org/way/158805039) en las aristas 56429 a 56433. Se cotejaron seis vértices del extracto de OpenStreetMap con la vía proyectada. Se compararon imágenes del [PNOA de 2021 y de máxima actualidad](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) del IGN a 20 cm por píxel. Las [peticiones de imagen y sus huellas](../geo/north.json) fijan las dos muestras consultadas.

* Cada 5 m se busca el máximo contraste de la línea central frente a ambos lados, a 45 cm de distancia. En 47 de las 53 estaciones la diferencia entre imágenes es de 18 cm o menos. La mediana de la diferencia absoluta en las 53 fue de 5 cm. La concordancia entre muestras interpoladas no da la precisión absoluta del eje. Se usa el promedio donde concuerdan y la referencia de 2021 en las otras seis. Se suaviza la traza y se vuelve al grafo en los extremos.
* Mirando al sur, las medianas de los bordes candidatos quedan a 5,25 m a la izquierda y 5,40 m a la derecha del eje. Se obtuvieron 10 y 25 votos en ventanas de 20 m de ambas imágenes. Las marcas de aparcamiento se estiman a 3,15 y 3,30 m. Se mantienen 42 y 24 trazos con un segundo candidato a entre 1,70 y 2,37 m. Los huecos pueden deberse a sombra, desgaste u oclusión. La ocupación de 49 plazas es ficticia.
* El paso a 43,8 m se representa con las ocho franjas identificadas en máxima actualidad. Falta en la imagen de 2021 y carece de nodo en el extracto. Solo se reproduce su pintura y los rebajes. En el [paso sur](https://www.openstreetmap.org/node/1709357613) se detectaron diez picos de brillo en 2021 y once en máxima actualidad. La escena reproduce las once franjas de máxima actualidad a 251,55 m del inicio del tramo. Un peatón simulado recorre 12,8 m a 1,35 m/s en un ciclo de 41 s compartido por los dos sentidos.
* Se aislaron once trazos transversales en ventanas inspeccionadas de máxima actualidad. Se situaron tres óvalos por estimación visual. El número 40 procede del atributo de la vía. La orientación y el tamaño de las cifras son interpretativos. No se asignan nuevas sanciones ni se certifica señalización vigente.

### Las once franjas del paso sur

![Paso sur de Alférez en el simulador, visto desde arriba con la persona a la espera y las once franjas visibles](media/alferez-paso-sur.jpg)

Para distinguir las franjas de un bordillo o una línea continua, el [proceso de medición](../geo/alferez_sur.py) aplica el mismo criterio a las dos ortofotos. Se usa una única tangente a través del cambio de dirección de la vía. Se estima el desplazamiento transversal del eje con 18 perfiles antes y otros 18 después del paso. El ajuste medio fue de 24 cm en 2021 y de 26 cm en máxima actualidad, redondeados al centímetro.

En el interior se muestrean 19 perfiles separados 20 cm. Se compara cada pico con la media de los tonos a medio metro a ambos lados. Se exigen al menos 16 niveles de gris de ventaja en 15 perfiles y una diferencia media de 25 frente a otros 16 perfiles exteriores. En 2021 pasan diez franjas. En máxima actualidad pasan once, una en 16 de los 19 perfiles y las demás en todos. La diferencia respecto al exterior va de 35,9 a 97 niveles en la segunda imagen.

Se toman los centros y los anchos a media prominencia de esta última imagen. El [modelo](../core/alferez-sur.json) guarda anchos de 0,42 a 0,52 m. Los decimales de la interpolación exceden la resolución del original. Quedan por contrastar el estado actual y las dimensiones en la calle. Se conserva el mismo nodo peatonal y la misma fase simulada.

### Desnivel hacia Hoya

![Reconstrucción del solar, edificio escalonado e instituto](media/hoya-alta.jpg)

La [huella de 51 vértices](https://www.openstreetmap.org/way/935899176) está etiquetada con una planta. Para la vista cercana, el horizonte, el mapa y la luz ambiental se han usado nueve partes de [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html), de una a cinco plantas. Sus 642,54 m² en planta comparten 640,51 m² con los 662,96 m² de OSM. La colisión conserva el contorno OSM. Se ha supuesto una altura de 3,10 m por planta y apoyos a distintas cotas sobre la pendiente.

Dentro de los cuatro polígonos de tres o más plantas, el 75,27 % de los píxeles en 2021 y el 66,77 % en máxima actualidad cumplen el umbral de teja rojiza del [extractor](../geo/alferez_sur.py). Al desplazar la máscara hasta el mejor ajuste se obtienen 77,22 % y 68,50 %. Se dejan los polígonos en su posición catastral. La prueba respalda la elección del acabado de cubierta, sin determinar las alturas, los huecos ni la fachada.

En la parte alta del [solar de Hoya](../apps/web/hoya-plot.ts) se siguieron trazas claras de forma independiente en las dos imágenes. En tres búsquedas coincidieron a un metro o menos 17 de 35, 34 de 39 y 25 de 32 muestras. Tras descartar grupos cortos se conservaron cinco fragmentos con 72 pares y un punto intermedio interpolado. La malla de tierra sube hasta el borde de la acera. No se ha habilitado una conexión entre calles. Quedan por medir los muros, los accesos, los bordillos, los puntos de luz y los detalles de fachada. Los acabados, alcorques y vegetación son recreaciones.

## Hoya del Enamorado frente al IES Los Tarahales

En **Punto de partida → Hoya del Enamorado · Frente al IES Los Tarahales**, la calle desciende hacia el norte y la salida mira al sur. Al acercarse al paso se ven tres cubiertas de teja a la izquierda. Pasado el cruce, las pistas del parque quedan a la derecha y el pabellón del [IES Los Tarahales](https://www.gobiernodecanarias.org/educacion/centroseducativos/buscador-centros-openlayers/resultados/detalle?codigo=35010427) a la izquierda.

![Paso desde la calle con el recinto a la izquierda](media/paso-tarahales.jpg)

Se cotejaron los [contornos del recinto](https://www.openstreetmap.org/way/158811045) con dos ortofotos del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), máxima actualidad y 2021. El [manifiesto](../geo/north.json) contiene las peticiones y los SHA-256 de `hoya-sur.jpg` y `hoya-sur21.jpg`. Son recortes de 200 × 240 m a 20 cm por muestra en EPSG:4083. La resolución de muestreo y la repetibilidad entre vuelos no miden el error absoluto de posición.

* En las casas [oeste](https://www.openstreetmap.org/way/935899144), [central](https://www.openstreetmap.org/way/935899146) y [este](https://www.openstreetmap.org/way/935899129), OpenStreetMap indica tres plantas y tejado a dos aguas. Cada perfil de color parte del alero visible en su propia foto, para que el desplazamiento del tejado entre vuelos no desplace la planta. Las distancias medias a las cumbreras son 6,6, 6,6 y 6,5 m. La diferencia mayor entre las dos lecturas fue de 0,4 m.
* Sobre el [pabellón](https://www.openstreetmap.org/way/756936027), la media del canal verde en dos franjas longitudinales revela diez picos en cada una. Se tomaron los centros a media prominencia con una ventana local de 17 muestras. La dispersión máxima de las cuatro lecturas de una misma columna fue de 0,22 m. Las dos hileras de diez bandas claras reproducen esa separación irregular. Se adaptaron el [anexo](https://www.openstreetmap.org/way/756936028) y la [pista exterior](https://www.openstreetmap.org/way/756936026).
* Para el [edificio docente](https://www.openstreetmap.org/way/756936025) se recuperaron cinco partes OSM entre dos y cuatro plantas sobre la base de una. Se buscaron pequeñas regiones claras aisladas en ambas imágenes. Tras compensar el desplazamiento mediano entre ellas se conservaron las coincidencias recíprocas a menos de 35 cm, separadas al menos 91 cm del límite de cada contorno. Los 170 centros aceptados dieron una separación residual mediana de unos 13 cm. Se representan como resaltos claros. Las fotos no permiten identificar la función de cada uno.

![Los cinco volúmenes del instituto, las dos filas del pabellón y las casas en una vista técnica](media/tarahales-este.jpg)

Las seis huellas originales siguen activas para las colisiones. El vallado se abre gráficamente en el acceso cartografiado. Se han aproximado las fachadas, las ventanas, las alturas, los muros de contención, los detalles de la pista y el perfil vertical de las cubiertas. La anchura del hueco y el acceso al recinto siguen sin verificación de campo.

Con el extracto fijado en `geo/sources.json`, las dos imágenes en `.cache` y el mapa de producción descomprimido, ejecuta [`.venv/bin/python geo/hoya_sur.py`](../geo/hoya_sur.py) para regenerar [el plano](../core/hoya-sur.json). Los JPEG de referencia se usan para medir. Las capturas de esta sección proceden del motor 3D.

## Dos pasos inferiores de la GC-23

El eje que discurre bajo las glorietas de Fernando Giménez Navarro y Doctor Juan Díaz Rodríguez conserva 12 segmentos de la red de [OpenStreetMap](https://www.openstreetmap.org/copyright). En sentido sur las dos secciones cubiertas miden unos 144 y 133 m en planta. Esta intervención comprende unos 774 m por sentido. Los tubos largos contiguos al norte conservan su modelo anterior.

[El cálculo reproducible](../geo/gc23.py) usa [ortofotos del PNOA](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de máxima actualidad y de 2021. Las [peticiones y sumas SHA-256](../geo/north.json) corresponden a una ventana de 200 × 780 m en REGCAN95, EPSG 4083. Se pidieron 0,20 m por píxel. Ese paso de muestreo no determina la precisión de las posiciones. Datos modificados del Sistema Cartográfico Nacional, [SCNE](https://www.scne.es/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Marcas de borde | Distancia mediana actual | Mediana de 2021 | Pares aceptados actuales |
|---|---:|---:|---:|
| Acceso norte, sentido sur | 10,72 m | 10,74 m | 243 de 245 |
| Acceso norte, sentido norte | 7,15 m | 7,13 m | 225 de 245 |
| Salida sur, sentido sur | 10,65 m | 10,69 m | 114 de 114 |

Se buscó contraste a ambos lados de cada marca y se descartaron los anchos alejados más de 30 cm de la mediana. Se conserva el eje de la red. Se interpolan las anchuras en los espacios sin visibilidad y se estima el enlace de tres a dos carriles hacia el norte. Las pendientes del terreno sobre los tableros no representan la vía inferior. Se tomaron medianas de nueve ventanas de 3 × 5 celdas del MDT5, un control interior estimado de 142,4 m y dos enlaces a la superficie del juego. Una curva cúbica con tangentes compartidas alimenta la calzada, las cámaras y las ruedas.

En la glorieta de Escaleritas, el círculo interior de pintura tiene un radio ajustado de 30,99 m. De 720 direcciones, 709 dieron una observación a menos de 25 cm del ajuste. El radio de 2021 es 30,98 m. En ambas imágenes aparecen máximos de contraste cerca de 35,48 y 40,04 m. La periodicidad dominante en la banda central corresponde a 30 trazos. Los huecos en las bocas, el ancho de pintura y los remates de acera son orientativos.

![La superficie de la glorieta y la trinchera norte en el simulador](media/escaleritas-gc23.jpg)

La posición de la isleta y los cuatro parterres triangulares se contrastaron desde arriba. En el centro hay una interpretación geométrica propia como referencia vertical del entorno de [Argos, el vigía, de Miquel Navarro](https://mappingcanarias.com/las-palmas-de-gran-canaria/mapa/argos-el-vigia). Su altura y forma son aproximadas.

Los muros, la sección interior, los apoyos del viaducto, las luminarias y las cajas de servicio son diseños de simulación. Quedan por medir gálibos, cotas inferiores, arcenes y transiciones. No se asignan infracciones a las barreras. Esta reconstrucción no certifica el estado actual de la vía.

### Incorporación desde la avenida Guillermo Santana Rivero

La nueva embocadura de la rotonda Fernando Giménez Navarro sigue el ensanche de la calzada hasta la primera curva de la avenida. Ocho trazos delimitan la isleta pintada, diez forman el cebreado interior y tres marcan la línea discontinua del ceda. La posición de los trazos se contrastó con los recortes de 20 cm por píxel `ballena.jpg` y `ballena21.jpg` del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), de máxima actualidad y de 2021. Las peticiones y huellas están en [north.json](../geo/north.json).

![Vista elevada del cebreado y el ceda desde la simulación](media/guillermo-isleta.jpg)

Con esos recortes en la caché, `python3 geo/guillermo_island.py` toma 38 muestras por trazo, entre el 13 % y el 87 % de su longitud. En una escala de 0 a 255, el mínimo y la mediana de las 21 medias de brillo fueron 137,54 y 195,63 en el primer recorte y 141,14 y 232,99 en el segundo. La coincidencia con zonas claras respalda los ejes aproximados. Los anchos de pintura, la sección del bordillo, la curva de los coches y el estado de conservación siguen pendientes de medición en calle.

### Aceras de Hoya del Enamorado y Siete Palmas

Se ajustaron 52 uniones en ocho vías de doble sentido. Se mantienen independientes las bocas de cruce y las secciones que ya disponían de un trazado específico. En la calle de la Hoya del Enamorado, los nodos de paso de OpenStreetMap `497649493` y `1714153376` tienen rebajes a ambos lados. Se conserva el [primer modelo de los rebajes](media/hoya-rebajes.jpg) como referencia histórica. La calle actual incorpora diez bandas rectas en cada paso.

#### Dos pasos y 227 metros de calzada junto al solar

El [extractor](../geo/hoya_vados.py) lee dos recortes de 20 cm por píxel del PNOA de IGN y CNIG, [fijados por URL y huella](../geo/north.json) como `hoya-vados.jpg` y `hoya-vados21.jpg`. En el recorte de máxima actualidad se distinguen diez máximos de luminosidad por paso, con un metro entre centros. La anchura a media altura es de 0,52 m al sur y 0,53 m al norte. El contraste con los huecos da longitudes de 4,00 m y 3,96 m. En 2021 se distinguen diez centros al norte y siete al sur. Las centésimas sirven para reproducir el muestreo. La imagen limita la precisión.

![Paso norte, dos rampas y paseo lateral en el juego](media/hoya-vado-norte.jpg)

La pintura mide 4 × 0,52 m por banda sobre la bisectriz de la curva. Conservar el eje OSM deja una diferencia transversal de 0,04 m en el paso sur y 1,18 m en el norte respecto a la foto reciente. Cada lateral gana 2,13 m para estacionar a lo largo de la recta. La franja se estrecha en las curvas de acceso. Los carriles conservan sus 3,12 m. La sección de la acera, los 18 mm del labio rebajado y la baldosa de botones son estimaciones.

![Fila de turismos y arbolado a la altura de los bloques](media/hoya-vados-estacionamiento.jpg)

Los 25 vehículos recrean grupos de ocupación y dejan las entradas de ambos pasos libres. Se han colocado alcorques y contactos para 45 árboles de OSM. Se respeta la posición longitudinal. En la parte de paseo continuo el centro de los troncos queda a 66 cm del bordillo y las rejillas ocupan 81 cm de ancho. Es un ajuste de la sección para que dos personas se puedan cruzar. En las esquinas se limita el desplazamiento al necesario para que quepan los alcorques. La [misma cámara de noche con lluvia](media/hoya-estacionamiento-lluvia.jpg) permite revisar la iluminación y los reflejos.

Al norte del solar, los [dos vuelos del PNOA](../geo/north.json) se han utilizado para contrastar tres trazas y 17 manchas oscuras. En las dos trazas más claras, el eje supera a los márgenes en más de 27 niveles de gris sobre 255 en ambos vuelos. En el ramal transversal la diferencia apenas supera los dos niveles. Su recorrido es aproximado. Se han recreado el matorral, la grava y el color de la tierra. La imagen muestra la vista del juego junto al paso norte desde la [misma posición que antes](media/hoya-solar-80-inicial.png).

![Senderos y vegetación junto a la curva norte del solar de Hoya](media/hoya-solar-80.png)

Los [paseos de 194 y 183 m](../core/hoya-walk.ts) recorren las dos aceras sin atravesar la calzada. Se detienen antes de alcanzar los dos vados. En las [horas de mayor actividad](uso.md#tráfico-por-barrios-y-hora-de-salida), dos vecinos pueden cruzar juntos en cada extremo. Se ven en el [paso norte de día](media/hoya-pareja-norte.png) y en el [paso sur con los faros encendidos](media/hoya-pareja-sur.png). Para estas dos capturas de prueba se fijó la demanda de las 17:40 independientemente de la luz. El ritmo, las pausas, el número de acompañantes y la concentración junto a los bloques son decisiones de simulación. La ortofoto permite situar las hileras de árboles y coches, pero no aporta aforos por hora.

Si el jugador arranca al iniciarse el cruce, quienes siguen en la rampa o en la franja exterior de las bandas pueden pararse y volver a mirar. Si el coche arranca cuando ya han entrado en la calzada, pueden acelerar el paso para dejar libre el primer carril o frenarse antes de entrar en el segundo. Las [pruebas de arranque](esperas-v80.json) incluyen situaciones en las que el vehículo alcanza a la persona. En la nueva [vista desde la calzada](media/hoya-paso-79.png), los dos peatones del paso norte miran hacia el mismo vehículo al acelerar la marcha. El ensayo fuerza la salida del coche para observar la reacción. Los perfiles de cara, la ropa y los movimientos son recreaciones.

![La pareja se apresura en el paso de peatones de la recta del solar en Hoya](media/hoya-paso-79.png)

Las baldosas siguen ambos lados de la recta y enlazan con los vados sin girar la trama. En la [vista con lluvia](media/solar-losas-76.png) se distinguen la cara interior del bordillo, su bisel y el brillo más débil de las juntas. La sección usa las alturas de la simulación de contacto, 12,2 cm en la acera y 14,4 cm en el bordillo. Queda por medir el perfil real.

![Sendas, vegetación baja y cascotes en el solar oriental](media/hoya-vados-solar.jpg)

Las sendas de tierra y los dos apoyos se aproximan en planta a partir de la ortofoto. Los materiales, alturas, grupos de vegetación y cascotes son ilustrativos. Las posiciones de las plantas se excluyen del trazado de las sendas. Falta contrastar los portales, la ocupación horaria y la sección de calle sobre el terreno.

Para repetir la inspección se necesita Vite en el puerto 5173 y los dos recortes en `.cache`.

```sh
.venv/bin/python geo/hoya_vados.py
node tools/park-front.mjs aparcamientoHoya solarHoya rebajeHoyaNorte --jpeg
node tools/park-front.mjs aparcamientoHoya rebajeHoyaNorte --rain --night --jpeg
node tools/park-front.mjs rebajeHoya rebajeHoyaNorte unionHoya unionHoyaSur unionLomo salidaGuillermoAlta salidaGuillermoGiro salidaGuillermoCalle --jpeg
```

## Rotonda Doctor Juan Díaz Rodríguez

El [Ayuntamiento de Las Palmas de Gran Canaria](https://www.laspalmasgc.es/export/sites/laspalmasgc/.galleries/documentos-actas-comisiones/180109-CP_OFRG-DS-20180109-31-O.pdf#page=5) identifica esta glorieta con La Ballena. La [red de OpenStreetMap](https://www.openstreetmap.org/way/158806403) contiene un anillo de dos carriles. El [generador](../geo/diaz.py) comprueba siete vías del anillo con 28 vértices distintos, sus cinco entradas, cuatro salidas y dos ramales laterales. El óvalo queda sobre las dos calzadas de la GC-23 y enlaza al sur con el [ramal de incorporación](#ramal-sur-de-la-gc-23).

![Óvalo, plantaciones y marcas en la simulación](media/diaz-plan.jpg)

### Qué se ha medido

Se emplearon los vuelos de máxima actualidad y de 2021 del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web). Las dos peticiones de 20 cm por píxel y sus sumas están en [north.json](../geo/north.json) como `ballena.jpg` y `ballena21.jpg`. El origen local del modelo es 456405 E, 3108333 N en EPSG 4083. Se distribuyen las medidas derivadas y las capturas del simulador.

* La elipse de referencia ajustada a OSM tiene semiejes de 29,44 y 43,90 m. El residuo cuadrático medio de la aproximación radial escalada es de 0,48 m. La pintura sigue el contorno observado, con variaciones respecto de esa elipse.
* En 631 de 720 transversales hacia el interior, el máximo de contraste frente a ambos lados supera 30 niveles en los dos vuelos y queda a menos de 21 cm de su homólogo. Entre las muestras admitidas, la mediana de la diferencia absoluta es de 5 cm y el percentil 95 de 20 cm. Se interpolan los huecos y se suaviza el resultado. La comparación entre imágenes remuestreadas con la misma referencia no permite inferir precisión centimétrica en la calle.
* Se identificaron 34 máximos candidatos en la divisoria de 2021. Solo siete superan el contraste de 30 en el vuelo de máxima actualidad dentro de 25 cm del ajuste. Se completaron dos huecos con trazos estimados. La separación mediana modelada entre borde interior y divisoria es de 5,71 m y se estrecha en el sur. La visibilidad de esta marca cambia mucho entre vuelos.
* Los radios de los cuatro parterres resultaron de 3,08 a 3,13 m por contraste radial en ambas imágenes. Los bordes exteriores, las cuñas, las líneas de entrada y las 15 bandas oblicuas del sur se trazaron a mano. Los encuentros con los tramos genéricos se adaptan al ancho del grafo. Las dos líneas hacia el ramal terminan en la sección ya reconstruida.

### Qué se ha interpretado

El [catálogo de Manolo González](https://www.manologonzalezescultor.com/obras/) sitúa en esta rotonda *Doble Giro*, de 2001, en bronce y hormigón, con dimensiones de 18,5 × 12 × 4 m. El hito del simulador usa esa referencia de escala, una base escalonada y dos cintas curvas de diseño propio. Su forma, orientación, vegetación, texturas, proyectores y farolas son aproximaciones visuales. La posición de las señales se ha adaptado al nuevo borde a partir de los nodos de OSM.

![Vista nocturna desde el oeste en el simulador](media/diaz-noche.jpg)

Quedan por contrastar in situ las prioridades, anchuras, líneas de detención, estado de la divisoria, radios de giro, alzados, continuidad de aceras y cotas de los dos niveles. La altura superior procede del modelo del terreno suavizado. Las trayectorias y los tiempos de espera son decisiones del simulador. Los resultados se detallan en [pruebas](pruebas.md#la-ballena-en-dos-niveles).

## Curvas de la GC-340

Se sigue la [Carretera General a Tamaraceite en OpenStreetMap](https://www.openstreetmap.org/way/193352294), al oeste de Siete Palmas. La [red de OSM](https://www.openstreetmap.org/copyright) identifica dos carriles, asfalto y una etiqueta de 40 km/h. Ninguna de estas fuentes acredita el límite actual ni la clasificación administrativa del tramo.

El [análisis](../geo/tamaraceite.py) parte de dos ortofotos del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), máxima actualidad y 2021, a 20 cm por píxel. El encuadre en EPSG 4083 va de 454490 a 454690 m al este y de 3108160 a 3108630 m al norte. Los [enlaces y sumas](../geo/north.json) corresponden a los ficheros que empiezan por `tamaraceitesur`. El otro tramo candidato, entre naves industriales al nordeste, no se ha usado.

Se compara cada franja clara con el asfalto a 42 cm a ambos lados. Sobre el vuelo reciente se ajusta cada trazo por separado y se descartan residuos superiores a 16 cm en la última pasada. La comparación histórica toma todos los máximos de contraste que superan el umbral. Los residuos miden la distancia este-oeste al ajuste, con referencia compartida y píxeles interpolados. La precisión absoluta sigue sin determinarse.

| Trazo | Muestras recientes conservadas | Mediana reciente | Muestras de 2021 | Mediana de 2021 |
|---|---:|---:|---:|---:|
| Borde oeste | 1472 | 4,7 cm | 1486 | 7,3 cm |
| Eje | 1648 | 4,5 cm | 1663 | 5,8 cm |
| Borde este | 1438 | 4,6 cm | 1776 | 6,9 cm |

La longitud ajustada es de unos 381 m. Las anchuras medianas proyectadas sobre la normal son de 3,24 y 3,27 m. Se suavizan los 15 m de cada extremo para enlazar con el trazado general. Se recuperaron dos bandas transversales al sur y se aproximaron dos bicicletas con flechas y tres óvalos. Se omiten las cifras dudosas. Ocho puntos brillantes son candidatos a luminarias y se completó el ritmo con siete posiciones estimadas. Cinco torres siguen la [línea 429078993](https://www.openstreetmap.org/way/429078993). Los apoyos, tendidos, alturas, ópticas, vallas, vegetación y secciones laterales se modelaron para la simulación.

En el [acceso lateral](https://www.openstreetmap.org/way/428420530) se mantienen los siete segmentos y se estima una subida continua hasta la plataforma superior. Su condición de paso público, gálibos, firme y rasante requieren comprobación. El [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) aportó 24 partes pequeñas adicionales con geometría sin solapar los volúmenes del juego. Hay siete de una planta, diez de dos, seis de tres y una de cuatro. Dos partes ya existentes en la plataforma comparten la misma cota de apoyo. Huecos, revestimiento, puerta, escalonamiento y cimientos son interpretaciones.

## Ramal sur de la GC-23

El acceso desde la rotonda Doctor Juan Díaz Rodríguez enlaza con la calzada hacia el sur bajo la avenida Cronista Martín Moreno. El nodo compartido por los ejes de [OpenStreetMap](https://www.openstreetmap.org/copyright) provocaba un salto lateral de 5,25 m al pasar del ramal al tramo de cuatro carriles. La nueva representación mantiene el carril añadido a la derecha y el de paso a su izquierda. Se conservan los identificadores y las conexiones de la red.

![Eje del ramal y dos tableros de la avenida en el simulador](media/ramal-avenida.jpg)

[El programa de medición](../geo/ramal.py) toma dos imágenes del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), máxima actualidad y 2021, con píxel de 20 cm. Las [peticiones y huellas SHA-256](../geo/north.json) se denominan `ramal.jpg` y `ramal21.jpg`. En cada fila se busca el máximo local de contraste respecto de los dos lados de la pintura. Se ajustan curvas cúbicas con descarte de valores atípicos. La franja cubierta por los tableros se excluye y se interpola.

| Línea | Perfiles actuales retenidos | Residuo mediano actual | Mediana de la diferencia con los máximos de 2021 |
|---|---:|---:|---:|
| Exterior del ramal y de la curva | 2.206 | 4,8 cm | 12,4 cm |
| Interior del ramal | 932 | 4,6 cm | 7,0 cm |
| Borde de la mediana | 1.947 | 4,5 cm | 10,2 cm |
| Borde derecho previo al enlace | 623 | 5,2 cm | 12,3 cm |

Los residuos miden el ajuste horizontal en la imagen. La resolución del original, la ventana de búsqueda, la georreferenciación de cada vuelo y la propia pintura limitan la precisión geográfica. Las cifras no certifican la posición sobre el terreno.

Se encontraron 14 vértices del cebreado en ambos vuelos con una diferencia longitudinal mediana de 10 cm. Se ajustaron 63 trazos discontinuos en la imagen reciente. Otros seis se interpolaron bajo el paso. La forma de cada V, el firme, las barreras, la sección del puente, los soportes, la iluminación y la especie de las palmeras se interpretan. El tablero conserva sus alturas de red y la rasante bajo él se calcula con muestras exteriores del MDT y una corrección local de hasta 57 cm. El peralte añadido llega al 2,2 %. Faltan nivelación y medición de campo.

En el recinto lateral se recuperaron once separadores de plazas y seis centros de cubiertas largas de color azul en la ortofoto reciente. Se representaron como guaguas originales sin logotipos. Son una muestra estática de la ocupación fotografiada. El ancho y el largo de las carrocerías son estimaciones. El acceso lateral de la red queda abierto en la barrera. No se ha comprobado el permiso de entrada al recinto.

## Hoya del Enamorado

El ejercicio de estacionamiento usa el eje de 213,01 m de la vía 32196776 entre los puntos locales (45831,3 m, 11304,9 m) y (45790,7 m, 11514 m). El origen local resta 410.000 m al este y resta el norte a 3.120.000 m en EPSG 4083. La búsqueda exige la vía y los dos extremos con 30 cm de tolerancia. Esta tolerancia evita trasladar automáticamente la práctica a una vía distinta cuando cambia el mapa.

* OSM recoge dos carriles. En el lado de las viviendas, la mediana de 79 marcas longitudinales está a 3,50 m del eje. El [análisis del borde oriental](../geo/park_edge.py) compara el brillo a ambos lados de la transición de asfalto a acera en diez ventanas de 20 m de la ortofoto PNOA de 2021. Ocho [perfiles](../core/park-edge.json) dan entre 5,60 y 5,75 m, con mediana 5,675 m. En máxima actualidad ninguna ventana supera ambos filtros de contraste. El bordillo de la escena toma la mediana histórica y vuelve al ancho contiguo en los últimos 9 m de cada extremo.
* De estas dos medianas resulta una franja de 2,175 m. El centro de la hilera se desplaza unos 36 cm hacia las viviendas. El carril hacia el norte se centra a 1,95 m del eje, entre la banda y la marca central estimada a 0,40 m, con transición de 18 m. El hueco libre de 8 m a 47,2 m del extremo norte y los coches son simulados. Tanto la regulación actual como el ancho real requieren inspección. La interpolación de brillo en pasos de 5 cm no implica precisión centimétrica.
* Los rebajes orientales toman como referencia los ejes de servicio [1234386218](https://www.openstreetmap.org/way/1234386218) y [756936039](https://www.openstreetmap.org/way/756936039). La rampa y la anchura de las entradas son estimaciones. El bordillo físico solo se ensaya en el tramo recto de la práctica. La continuidad de los accesos y su uso actual quedan pendientes de inspección.
* Los bloques de cuatro plantas [935899148](https://www.openstreetmap.org/way/935899148), [935899164](https://www.openstreetmap.org/way/935899164) y [935899162](https://www.openstreetmap.org/way/935899162) se identifican por sus 36 vértices y la altura del registro. La cubierta combina [las nueve partes de Catastro y los remates contrastados en dos vuelos](#viviendas-frente-al-parque-juan-pablo-ii). Las persianas, portales y balcones son procedurales. Los alcorques se sitúan en los troncos cartografiados. La especie y las dimensiones de las copas se aproximan.

![Estacionamiento completado en el modelo de Hoya del Enamorado](media/hoya-estacionado.jpg)

### Aparcamiento del lado del parque

Los árboles ocultan parte del bordillo oeste. El [análisis de seis ortofotos](../geo/park_west.py) busca la marca longitudinal y el borde claro de la cuneta con respecto al eje pintado de **cada vuelo**. Así se reduce el efecto de los desplazamientos entre imágenes. Para las marcas se mide el contraste respecto a ambos lados a 45 cm de distancia. Para la cuneta se cuentan las muestras donde aumenta el brillo al ir hacia el parque. Los perfiles contiguos están correlacionados.

| Capa del IGN | Marca desde el eje pintado | Cuneta desde el eje pintado | Muestras de contraste en la cuneta |
|---|---:|---:|---:|
| 2009 | 3,15 m | 5,40 m | 96 |
| 2012 | 3,20 m | 5,40 m | 77 |
| 2015 | 3,20 m | 5,35 m | 101 |
| 2018 | 3,15 m | 5,20 m | 53 |
| 2021 | 3,15 m | descartada (5,80 m) | 16 |
| Máxima actualidad | 3,15 m | 5,30 m | 69 |

Las medianas de las marcas y de las cunetas con al menos 50 muestras son 3,15 y 5,35 m. El centro pintado de la escena queda unos 40 cm al este del eje OSM. Esto sitúa la línea a 2,75 m y el bordillo a 4,95 m al oeste del eje OSM, con una banda de 2,20 m. Los extremos enlazan gradualmente con las intersecciones. La calzada, la acera, la franja de desgaste y la respuesta al contacto usan el mismo borde. La cuneta es una referencia indirecta del pie del bordillo.

De [27 trazos candidatos](../core/park-west.json), 17 aparecen en dos o más capas. Se agrupan detecciones en 68 cm y se exige otro trazo a una distancia de 1,74 a 2,40 m. Los casos con una sola detección también necesitan ese ritmo dentro del mismo vuelo. Se mantienen los huecos sin evidencia y se estima un ancho de 11,7 cm. El tráfico en sentido sur pasa a 1,175 m del eje OSM en la parte central. Los 18 coches del parque y los 16 del lado de las viviendas son ocupación simulada. Las posiciones y la regulación del estacionamiento siguen pendientes de inspección.

![Hoya del Enamorado en sentido sur, con el parque a la derecha](media/hoya-dos-filas.jpg)

### Solar de Los Tarahales

Entre los bloques del parque y la hilera de Los Tarahales, el [análisis del solar](../geo/hoya_plot.py) contrasta dos bandas claras de las imágenes de 2021 y de máxima actualidad. Entre 10 y 55,9 m al este del eje OSM se ajusta cada recta con Theil–Sen y mínimos cuadrados tras descartar residuos de 27 cm o más. Se retienen 40 y 39 perfiles al norte, 43 y 44 al sur. Los ajustes difieren como máximo en 4,2 y 7,5 cm respectivamente. Es una medida de concordancia entre imágenes. La resolución de origen, los errores comunes y las sombras limitan la precisión en el terreno.

La traza clara del suelo se sigue por continuidad en 41 secciones separadas un metro. Las diferencias tienen mediana de 40 cm y alcanzan 5,20 m al separarse las trazas. El [modelo](../core/hoya-plot.json) usa 29 coincidencias a un metro o menos y seis secciones intermedias interpoladas. Es un detalle visual sin conexión al grafo de circulación. Las alturas de los muretes, materiales, piedras y vegetación son interpretaciones. Falta contrastar los desniveles y detallar la parte alta del solar.

![Vista lateral desde Hoya hacia el solar y las viviendas de Los Tarahales](media/hoya-solar.jpg)

## Viviendas frente al parque Juan Pablo II

Desde la salida inicial de Hoya del Enamorado se ven los portales a la izquierda. En el sentido ascendente del parque, el bloque central tiene una terraza trasera de casi el doble de superficie que las otras dos. El [generador](../geo/homes.py) comprueba las tres huellas de OSM contra los volúmenes del [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) del municipio 35017. La intersección supera el 96 % de cada huella. Las cifras corresponden a superficies horizontales de las partes según su altura, sin sumar las plantas.

| Bloque de norte a sur | Fondo del patio sobre una planta | Terraza sobre tres plantas | Azotea sobre cuatro plantas | Remates asociados |
|---|---:|---:|---:|---:|
| Norte | 39,6 m² | 101,6 m² | 738,6 m² | 19 |
| Centro | 38,4 m² | 199,7 m² | 645,5 m² | 16 |
| Sur | 39,0 m² | 100,5 m² | 745,2 m² | 20 |

![Vista elevada del simulador con las tres cubiertas y el parque en primer plano](media/azoteas-parque.jpg)

La [malla](../apps/web/hoya.ts) conserva los salientes y el contorno de colisión de OSM en las tres primeras plantas. Se abre un patio sobre la primera y se retranquea la última siguiendo el [polígono de cada parte](../core/homes.json). Las alturas intermedias, los huecos, las piezas de ventilación, los colores y los acabados son interpretaciones. Se han proyectado las plantas en el mapa de detalle.

Las [ortofotos del PNOA](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de 2021 y de máxima actualidad proceden de las peticiones `hoya-central` y `hoya-sur` del [manifiesto](../geo/north.json), a 20 cm por píxel. Las cubiertas se desplazan entre los vuelos. Para cada bloque se buscan manchas claras pequeñas dentro del paño superior, se estima un desplazamiento común por consenso y se emparejan las más próximas en ambas direcciones. En el eje de la calle, la diferencia aparente entre vuelos es de 1,88 a 1,97 m. El filtro de 32 cm sobre el residuo del emparejamiento mide concordancia interna. Las posiciones absolutas se aproximan centrando la fila occidental de cada cubierta en el bloque. Faltan observaciones de altura y función de los 55 remates.

![Portales y banda oriental de aparcamiento en el modelo](media/portales-parque.jpg)

### Accesos de los tres bloques

Los alzados son una interpretación. El 29 de diciembre de 2026 se volvió a ejecutar en memoria la medición de las cubiertas y la calzada. El resultado coincidió byte a byte con [homes.json](../core/homes.json). Las huellas, la división por alturas y los 55 remates proceden de la reconstrucción anterior. No se deducen de la ortofoto las posiciones exactas de las puertas ni la altura de los escalones.

En el modelo, cada bloque muestra un portal frente al parque y otro hacia el terreno posterior. Se retiraron los dos balcones de planta baja que invadían cada entrada. Los 294 restantes y los seis portales conservan su posición en las dos calidades comprobadas. La puerta, los tiradores, el interfono y la franja junto al canto del peldaño siguen el plano horizontal del umbral. El borde exterior se ajusta a la pendiente de las baldosas. Detrás del bloque, dos peldaños adicionales salvan el desnivel hasta la superficie de terreno que dibuja el motor.

| Acceso frente al parque | Acceso posterior |
|---|---|
| ![Entrada y reflejo del arbolado en Hoya del Enamorado](media/hoya-umbral.jpg) | ![Escalones hacia el terreno posterior del bloque central](media/hoya-umbral-trasero.jpg) |

En Hortensia se usó la misma [prueba de altura](pruebas.md#asfalto-fachadas-y-apoyo-de-las-ruedas) para nueve portales contiguos a la acera. La medición excluye las fachadas retranqueadas y los accesos de calles laterales. El ajuste visual no certifica la accesibilidad de los edificios ni cambia el trazado de circulación.

![Desnivel entre el portal y la acera de Hortensia en el simulador](media/hortensia-umbral.jpg)

La ortofoto de 2021 permite seguir 79 trazos junto al aparcamiento. Se aceptan máximos con contraste transversal, longitud compatible y al menos un vecino a entre 1,7 y 2,5 m. Se conservan las interrupciones del perfil. También se aprecian dos óvalos a 43,3 y 74,35 m desde el extremo norte del tramo. Se ha interpretado el numeral como 40 por el atributo de la [vía 32196776](https://www.openstreetmap.org/way/32196776). Su lectura y vigencia requieren comprobación en calle. No generan penalizaciones nuevas.

La [revisión histórica](../geo/parque_history.py) añade las tomas de 2018 del [PNOA histórico](https://centrodedescargas.cnig.es/CentroDescargas/ortofotos-historicas-pnoa) a las de 2021 y máxima actualidad. Entre −6,8 y +70,2 m se muestrea el eje cada 10 cm en los tres vuelos. El pico central supera ambos flancos en al menos 35 niveles en 707, 143 y 47 de las 770 secciones respectivamente. El perfil de 2018 permite aproximar el tramo de línea que faltaba bajo las copas. Siete ventanas de 10 m dan un desplazamiento al este de entre 40 y 50 cm. Los extremos enlazan con las marcas de los dos sectores contiguos. El perfil de 2018 es una referencia histórica. Entre las últimas tomas ha cambiado la pintura junto al semáforo.

En el carril hacia La Feria se ven seis bandas transversales claras en 2018. En el sistema local del parque sus centros están a −13, 4,5, 20, 35,5, 51 y 66,5 m. Para cada máximo se busca una mancha continua que contraste con dos secciones situadas 80 cm antes y después. Se exige también contraste en 2021. Se estiman anchos de 52 a 65 cm y longitudes de 1,20 a 2,70 m. Se representan como pintura en el sentido de bajada hacia el norte. Falta comprobar en la calle su relieve, función y vigencia.

La línea del eje continúa desde los 70,2 m hasta el comienzo del tramo medido al sur, interpolando bajo las sombras. Se retiraron los guiones automáticos del centro y del borde en esta recta. El [trazado](../core/home.ts) de la vista, el plano y el material de contacto es común. Quedan por medir el extremo norte de la línea, sus interrupciones y el ancho efectivo de los carriles. El hueco para la práctica de aparcamiento sigue siendo simulado.

## Glorieta de Lomo San Lázaro

El tramo de **Hoya del Enamorado** enlaza con la [glorieta OSM 158805040](https://www.openstreetmap.org/way/158805040) y la [isleta 1191300860](https://www.openstreetmap.org/way/1191300860). Se conserva el grafo de 19 segmentos del anillo con sus cuatro accesos y sus cuatro salidas. Se usó una segunda consulta al [servicio PNOA de máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) de 1.200 × 1.200 muestras sobre 240 × 240 m, EPSG 4083, entre (455620, 3108240) y (455860, 3108480). El paso de muestreo es de 20 cm. No implica esa precisión de la observación ni confirma la fecha del vuelo.

* Sobre el centro seleccionado en la imagen, 240 radios muestreados dan una banda clara en torno a 5,5 m. La reconstrucción usa el centro proyectado (455736,58, 3108336,52). El radio exterior de 14,15 m y la división de carriles a 9,55 m son estimaciones visuales. Se reconocen dos árboles sobre la isleta en el extracto OSM. Se omiten objetos puntuales que invaden el firme reconstruido.
* Los seis pasos peatonales están asociados a los nodos ya existentes. Se obtienen 52 máximos claros en perfiles transversales con separación típica de un metro. Las 53 bandas del modelo se completan por periodicidad donde hay sombras. Los cebreados, triángulos, líneas de cesión y rebajes se han aproximado. Se comparten entre el plano y el renderizado las líneas y las franjas que intervienen en el cálculo de adherencia. La altura de bordillo de 14,4 cm es un parámetro de simulación. No se han certificado señales verticales ni cambios de regulación.
* La plaza al suroeste tiene dos sectores circulares distintos. El ajuste robusto a las transiciones claras y oscuras da radios de 14,8 y 14,7 m y un arco interior de 8,8 m. Las gradas, los muretes, las luminarias y las barandillas tienen alturas y acabados aproximados. La ocupación de los aparcamientos es sintética y repetible. No se cambian permisos de acceso ni se añaden viales.
* En las rutas se cuentan nodos con salida accesible en el grafo, a partir de la incorporación. Los ramales próximos de una misma calle pueden contar como salidas distintas. Los vehículos simulados anticipan el cruce con el tráfico que ya circula y usan trayectorias continuas en las 16 combinaciones locales de entrada y salida. La asignación de carril, los tiempos de reacción y las preferencias de giro son hipótesis. No hay aforos ni simulación completa de los dos carriles.

El [extractor](../geo/lazaro.py) incluye la consulta y la huella SHA-256 de la ortofoto. Desde la raíz, ejecuta `python geo/lazaro.py --fetch` en el entorno geográfico para generar [las medidas](../core/lazaro.json). Si cambia la imagen, la herramienta exige revisar los datos antes de sustituirlos. Las dimensiones de detalle y la orientación del eje se comprueban en [la geometría compartida](../core/lazaro.ts). Se aplican las atribuciones del SCNE y OSM indicadas al final.

## Parque Juan Pablo II

![Salida de Hoya y plano del parque en la web](media/juan-pablo-ii.png)

El plano utiliza el [contorno OSM del parque](https://www.openstreetmap.org/way/31508227), dos láminas de agua, trazados deportivos, plazas y otros recintos. Se modelan el área de las pistas, el entorno de la cafetería y el sector de los estanques. [Geometría derivada e identificadores originales](../core/parque.json) · [Extracción reproducible](../geo/parque.py).

* La [plaza de las palmeras](https://www.openstreetmap.org/way/583836329), su [continuación](https://www.openstreetmap.org/way/583836330), la [plataforma superior](https://www.openstreetmap.org/way/583836317) y la [zona de ejercicio](https://www.openstreetmap.org/way/583836318) sirven de referencia para modelar terrazas, pavimento, arbolado y aparatos. La [adjudicación municipal de octubre de 2023](https://www.laspalmasgc.es/es/ayuntamiento/prensa-y-comunicacion/notas-de-prensa/nota-de-prensa/El-Ayuntamiento-adjudica-las-obras-de-renovacion-y-mejoras-del-parque-Juan-Pablo-II-en-Siete-Palmas/) describe cambios previstos en alcorques y pavimento. El estado actual queda por confirmar.
* Se conservaron las cuatro esquinas de cada una de las pistas [510315278](https://www.openstreetmap.org/way/510315278) y [510315277](https://www.openstreetmap.org/way/510315277). El modelo nivela los campos y genera cerramiento, porterías, redes y focos. El [Ayuntamiento documenta la intervención en tres pistas](https://www.laspalmasgc.es/es/ayuntamiento/prensa-y-comunicacion/notas-de-prensa/nota-de-prensa/El-Ayuntamiento-invierte-cerca-de-100.000-euros-en-la-renovacion-de-las-canchas-deportivas-del-Parque-Juan-Pablo-II/). Se han detallado dos. El rojo y el verde siguen la apariencia en la ortofoto local. Los acabados, los apoyos y las cotas son estimaciones.

### Escalinata y jardines de Juan Pablo II

![El paso central, las gradas y la plataforma superior en la escena 3D](media/hoya-escalinata.jpg)

El [análisis de la plaza](../geo/park_plaza.py) utiliza las [ortofotos del PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de 2018, 2021 y máxima actualidad. Los [recortes de Hoya](../geo/north.json) tienen píxeles de 20 cm. Las distancias siguen el eje de la calle hacia el sur, desde el extremo norte del segmento 20021. La distancia transversal crece hacia el interior del parque.

* En dos franjas longitudinales de 7 m de ancho, separadas 12 m entre centros, se cuentan ocho y nueve máximos claros en 2018, nueve y nueve en 2021 y nueve y nueve en máxima actualidad. La mayor distancia al máximo más cercano de la última imagen es de 0,15 m en 2018 y 0,40 m en 2021. El [modelo](../core/park-plaza.json) conserva las dos series recientes por separado, entre 160,95 y 167,60 m.
* El contraste de las bandas disminuye en el paso central. Al tomar como umbral la mitad del contraste lateral, la anchura estimada es de unos 3,6 m. En el centro se distinguen 14 máximos en las dos últimas tomas. La separación de algunos se acerca a dos píxeles. La interpolación cada 5 cm permite comparar los perfiles, pero no resuelve los escalones individuales. Las dos gradas de nueve niveles, los 18 peldaños centrales y los pasamanos son una interpretación pendiente de contraste en la calle.
* En el [MDT de 5 m](../geo/palmas.json) se tomaron los centros de celda entre 21 y 41 m del eje. Cuatro puntos entre 155 y 160 m dan una mediana de 170,5 m y cuatro entre 168 y 175 m dan 174,5 m. Al ampliar los intervalos a 150–160 y 168–176 m, el desnivel pasa de 4 a 5 m. La escena usa la primera estimación. Se desconocen las cotas exactas y las condiciones de accesibilidad.
* Entre 2021 y la última imagen coinciden cuatro franjas oscuras de la plaza inferior, a 140,55, 143,80, 148,10 y 151,30 m. La anchura a media prominencia ronda los 70 cm. Dos bandas longitudinales de unos 1,4 m enmarcan el pasillo. En la plataforma superior se corresponden tres máximos de color rojizo. La posición del cuarto rombo procede solo de 2021, bajo la copa de un árbol en la otra toma.
* Los bordes claros a ambos lados del árbol delimitan una franja de unos 4,1 m entre la plataforma y el área de ejercicio. El talud de los lados, la vegetación baja, las juntas, el desgaste y los colores se han recreado. La [vista desde las pistas](media/hoya-pistas.jpg) muestra su relación con la plaza y la calle.

### Calzada y paso de peatones del parque

* La primera extracción a 22 cm por píxel resolvía siete máximos. El [segundo análisis](../geo/hoya_crossing.py) usa dos ventanas de Hoya sur del [PNOA](../geo/north.json) a 20 cm por píxel. Detecta franjas en el perfil transversal y estima sus extremos a media prominencia en cada perfil longitudinal. En máxima actualidad recupera [siete franjas completas y parte de la octava](../core/hoya-crossing.json). Para la octava se usa la longitud mediana y se prolonga la serie bajo las copas con dos franjas a intervalos de 1 m.
* Las medianas de los extremos del paso dan 205,12 y 209,17 m desde el origen en 2021, frente a 206,71 y 210,78 m en máxima actualidad. La escena usa la segunda toma. La diferencia de 1,60 m entre los centros requiere contraste de campo. Se desconoce la causa y la interpolación de píxeles no permite atribuir precisión centimétrica. En la segunda toma las bandas transversales se sitúan en 204,28–204,76 y 212,70–213,17 m. Los extremos laterales bajo sombra son aproximaciones.
* Los 24,50 m² de pintura se dibujan en el sistema del eje, independientemente de los cambios en el ancho del estacionamiento. La última banda llega unos 16 cm más allá de la unión entre los segmentos 20021 y 20022. El agarre conserva la misma pintura en ambos segmentos y en la unión con el [acceso oriental](https://www.openstreetmap.org/way/756936039). La malla de ese acceso termina en el borde de la calle para evitar que tape la línea. Los rebajes se simulan con un labio de 2 cm y flancos de 1 m. Cada rueda recibe una cota y una pendiente en los dos ejes del vehículo.
* El paso se muestra como ejercicio, sin semáforo asignado ni penalización. Se desconoce la regulación actual. La detección no cambia los nodos del grafo ni las cifras de controles importados. La acera occidental se prolonga frente a los dos accesos orientales y se rebaja junto al paso. La reacción del neumático al bordillo sigue la altura del flanco. En el lado oriental se interrumpe al llegar a la entrada de vehículos. Las baldosas de aviso y la anchura de la entrada son aproximaciones.
* La [calzada de Hoya con lluvia](media/hoya-calzada.jpg) usa una máscara común con las formas que consultan los neumáticos. Los 18 imbornales del tramo se mantienen en posiciones simuladas cada 24 m. Su ubicación, dimensiones, agarre y respuesta al agua son supuestos. La prueba de [contacto con las rejillas](pruebas.md#ruedas-sobre-las-rejillas) sirve para comprobar la simulación.

![Paso junto al parque, en el ejercicio de peatones de la web](media/paso-juan-pablo.jpg)

La escena omite árboles, palmeras, bancos y farolas cuando su punto cae dentro del ancho modelado de la vía más 15 cm de margen lateral. Se conservan las coordenadas originales para revisión. La anchura estimada puede ocultar mobiliario que sí existe, especialmente en calles de convivencia.

### Estanques y cafetería

El área norte usa los contornos de [la lámina mayor](https://www.openstreetmap.org/way/158811022) y [la superior](https://www.openstreetmap.org/way/583834049), con 118 y 22 vértices respectivamente. Se conservan las esquinas de las dos casitas, los dos edificios de aseos y la [cafetería](https://www.openstreetmap.org/way/583836320), junto a [su terraza](https://www.openstreetmap.org/way/583836321). El [índice de huellas](../apps/web/ponds.json) evita duplicar los edificios genéricos en las vistas de calle y de fondo. La pista de carrera se cierra siguiendo [su trazado](https://www.openstreetmap.org/way/583836328).

La ortofoto del SCNE se consultó en EPSG:4083 sobre 260 × 460 m, a 25 cm por píxel. El [extractor](../geo/ponds.py) busca la respuesta luminosa máxima en una ventana escogida junto al chorro. La sitúa cerca de (455836, 3108960). En otra ventana, se distinguen los píxeles menos cian del resto del agua y se estiman los ejes de una superficie casi rectangular de unos 5,3 × 8,8 m. Se representa como plataforma. El [Ayuntamiento documentó la renovación del lago y la cascada en marzo de 2023](https://www.laspalmasgc.es/es/ayuntamiento/prensa-y-comunicacion/notas-de-prensa/nota-de-prensa/El-Ayuntamiento-finaliza-la-obra-de-la-fuente-del-Parque-Juan-Pablo-II-con-la-renovacion-de-todos-sus-elementos/).

El agua se nivela por separado en cada vaso a partir del terreno. La cascada se interpreta en el borde occidental del estanque pequeño, dejando libre el camino entre ambos vasos. El juego anima una fuente en funcionamiento. No se conoce su horario actual. Los caudales, los escalones de la cascada, el material de la plataforma, el mobiliario y la altura de cada edificio son estimaciones visuales.

![Vista técnica de la fuente y el vaso superior en el motor del simulador](media/estanque.png)

## Patios de Hoya y Quince de Noviembre

Al este de Hoya del Enamorado, detrás de los tres bloques, se han adaptado los 72 vértices del [jardín 1209560437](https://www.openstreetmap.org/way/1209560437). Los pasos entre edificios siguen los cierres [1209560434](https://www.openstreetmap.org/way/1209560434) y [1209560435](https://www.openstreetmap.org/way/1209560435). Dos entrantes rectangulares de la huella dan envolventes de 24,40 × 12,26 m y 24,26 × 12,10 m en el sistema local de la calle. Sus medianas RGB en el [recorte de PNOA de 22 cm](../geo/palmas.json) son (123, 131, 120) y (128, 142, 125). Se interpretan como superficies verdes pavimentadas. Las marcas, jardines, luminarias y acabados son aproximaciones. No se acredita un uso deportivo ni acceso público.

![Cámara de inspección de la malla de los patios y las cubiertas de Hoya](media/patios-hoya.jpg)

En la [calle Quince de Noviembre](https://www.openstreetmap.org/way/312943847), el ancho por defecto de dos carriles invadía tres troncos cartografiados. Se conserva el eje de 49,72 m en el grafo y se interpreta una banda compartida de hormigón de 3,20 m, desplazada 1,15 m a la izquierda hacia el fondo de la calle. Ambos sentidos comparten la trayectoria. Se excluye el tráfico aleatorio en este tramo. El [recorte PNOA de 20 cm](../geo/north.json) tiene oclusiones de cubiertas y copas. El ancho y el desplazamiento se han elegido por espacio disponible y requieren medición de campo.

Los alcorques siguen los nodos [4384066825](https://www.openstreetmap.org/node/4384066825), [4384066830](https://www.openstreetmap.org/node/4384066830) y [4384066855](https://www.openstreetmap.org/node/4384066855) a 26,83, 33,65 y 47,71 m del inicio. En la primera inspección faltaba una fachada. A la base lp-1 se añaden cinco partes del Catastro INSPIRE del municipio 35017. Se recortaron 6,37 m² al excluir los volúmenes ya presentes con una holgura de 16 cm. Tras redondear a decímetros, quedan 873,05 m² de planta y se estiman alturas a razón de 3,1 m por planta. Entre el metro 7 y el final hay 0,97 m de separación mínima entre la banda y las huellas originales del Catastro. El [generador](../geo/patios.py) comprueba las entradas y escribe [las geometrías derivadas](../core/patios.json). Se mantienen las atribuciones y condiciones de [los datos originales](#datos-y-licencias).

![Vista técnica de la banda compartida y los tres alcorques en Quince de Noviembre](media/quince.jpg)

## Línea 35 y calle Albahaca

La [ficha de Guaguas Municipales](https://www.guaguas.com/lineas/35) sitúa la línea 35 entre Auditorio y La Ballena por Las Torres. Se contrastaron también las dos paradas de Juan Carlos I con la ficha del operador. En sentido Auditorio, la secuencia es 597, 404 y 454. Hacia La Ballena es 506, 403 y 606. El tramo simulado llega a las paradas 454 y 506 de [Mimosa](#de-domingo-rodríguez-ojeda-a-mimosa). La posición y las vías se extraen de las relaciones [18196120](https://www.openstreetmap.org/relation/18196120) y [18196121](https://www.openstreetmap.org/relation/18196121) del extracto de OpenStreetMap. Los destinos del panel son los de la línea. El [extractor](../geo/transit.py) comprueba el orden de los diez nodos, los códigos y la ausencia de otras paradas intermedias en esas relaciones. La [guía del vehículo](../core/transit.ts) comprueba la secuencia dirigida de los enlaces dentro de las glorietas. El recorrido conserva solo el tramo que pasa por Siete Palmas y Hoya del Enamorado.

| Sentido | Paradas incluidas en orden | Segmentos dirigidos | Longitud del trazado simulado |
|---|---|---:|---:|
| Auditorio | 595 Los Geranios → 663 Hoya del Enamorado (IES José Saramago) → 597 Archivero Joaquín Blanco Montesdeoca → 404 Juan Carlos (Centro Comercial Las Ramblas) → 454 Mimosa | 75 | 1.772,76 m |
| La Ballena | 506 Mimosa → 403 Juan Carlos I, 50 → 606 Archivero Joaquín Blanco Montesdeoca → 670 Hoya del Enamorado (IES José Saramago) → 608 Los Geranios | 83 | 1.789,23 m |

Los puntos 663 y 670 caen junto al extremo sur de la calle rotulada Albahaca en esta edición de OSM. Se conserva el nombre comercial de la parada y el nombre del segmento de conducción por separado. Los postes se representan con un diseño propio. En las dos paradas de Archivero se ha conservado la posición longitudinal de cada nodo y se ha desplazado el poste hasta la acera. En [Juan Carlos I](#pasos-y-paradas-de-juan-carlos-i) se usa el borde de la nueva acera. En Mimosa se comprobó también el espacio entre las viviendas y el borde de la calzada. En el resto se aparta el poste de la trayectoria si queda a menos de 2,07 m de la puerta. Los nodos de Los Geranios incluyen marquesina. La posición exacta del mobiliario, la forma de las dársenas, la flota, las frecuencias y las maniobras reales siguen pendientes de inspección.

### Los pasos del IES José Saramago

El [primer levantamiento](../geo/transit.py) definió el eje de 140,16 m entre los nodos [569077103](https://www.openstreetmap.org/node/569077103) y [4278326020](https://www.openstreetmap.org/node/4278326020). El [segundo análisis](../geo/school_walk.py) usa tres ortofotos del SCNE, PNOA de máxima actualidad, 2021 y 2018. Se conservan las [consultas y huellas SHA256](../geo/north.json) del recorte de 300 × 440 m en EPSG:4083. La resolución es de 20 cm por píxel. Las milésimas en el [fichero de resultados](../core/school-walk.json) permiten repetir el cálculo. La resolución y la incertidumbre entre vuelos limitan su precisión.

En cada paso se distinguen doce franjas. Sus centros se ajustaron en máxima actualidad, con correspondencia a menos de 32 cm para las 24 en 2021 y para 23 en 2018. De 48 extremos, 45 proceden del primer vuelo de referencia, uno de 2021 y dos de la mediana de las franjas contiguas. Los conjuntos ocupan de −3,10 a 2,20 m y de 136,95 a 142,20 m desde el nodo sur. Las cuatro líneas que los preceden se midieron con 46 a 58 perfiles por línea. También se aprecian en las dos imágenes históricas.

![Las cuatro bandas en el sentido de La Ballena y el acceso a Hoya](media/albahaca-bandas.jpg)

En máxima actualidad se distinguen otros dos grupos de cuatro bandas de entre 0,575 y 0,624 m de ancho aparente. El mismo criterio de contraste no las localiza en los vuelos históricos. Se tratan como pintura plana y se completan los extremos laterales bajo las sombras. El separador central y los bordes de estacionamiento se ajustan a −3,709, 0,306 y 4,289 m respecto al eje. En 2021 se distinguen 60 trazos al oeste y 64 al este. Los coches ocultan parte de esas marcas en la imagen de máxima actualidad. Se han usado 106 medidas de esta última y 18 de 2021 corregidas por el desplazamiento mediano de cada fila.

En la acera este se han situado 31 paños oscuros a partir del vuelo de 2021. Hay coincidencia a menos de 29 cm en 28 de ellos con máxima actualidad y en 26 con 2018. Un máximo de brillo a 8,78 m del eje sirve de referencia para la valla. Cinco sombras oblicuas permiten proponer posiciones para las farolas. La distancia al bordillo, la altura, el brazo y la luz se han estimado. El contraste en 34 celdas de 4 m de lado sirve para distribuir matas junto a las pistas. No identifica especies ni ejemplares.

![Luz de las farolas frente a la parada 663](media/albahaca-663.jpg)

Se simulan trece coches estacionados fuera de las zonas de aproximación. La anchura de las aceras, los empalmes con la vía lateral de Hoya y Germán Pirez, los bordillos, el pavimento táctil, las once rejillas y las diagonales de las dársenas son aproximaciones. Queda por contrastar la rasante y el estado de cada acceso sobre el terreno.

Al oeste se localizaron catorce regiones alargadas y brillantes en la ortofoto mediante cierre morfológico y ejes principales. Se muestran como vehículos de fondo, con longitudes aparentes entre 9,2 y 14 m. La detección no identifica vehículos, ni acredita la ocupación actual o el uso del recinto. Se conservaron los centros y orientaciones al corregir la acera para que no atravesaran la valla. Las tres canchas al este y el huerto al suroeste proceden de polígonos OSM. Los colores, cultivos, porterías, vallas y líneas interiores son interpretaciones.

En [los datos reproducibles](../core/transit.json), los campos de medidas de la ortofoto son `crossings`, `lines` y `yard` del SCNE. Los ejes de referencia, rutas, paradas, pistas y huerto proceden de OpenStreetMap. Las licencias y atribuciones se detallan [más abajo](#datos-y-licencias).

### Germán Pirez y el ceda de Albahaca

En la [calle Germán Pirez «Ajedrecista»](https://www.openstreetmap.org/way/158895468), el [paso 1716711833](https://www.openstreetmap.org/node/1716711833) queda a unos 21 m del eje de Albahaca. El [análisis](../geo/pirez.py) prolonga el sistema de referencia del instituto. La distancia longitudinal crece hacia el norte y la transversal hacia el este. Los [resultados](../core/pirez.json) conservan por separado las lecturas de máxima actualidad, 2021 y 2018 sobre los mismos tres [recortes PNOA del SCNE](../geo/north.json) de 20 cm por píxel.

| Elemento | Evidencia y decisión |
|---|---|
| Paso de peatones | En 2021 y 2018 se detectan las siete franjas tanto en sección transversal como a lo largo de cada trazo. Un vehículo oculta parte del paso en máxima actualidad y solo tres superan ambos filtros. Se usan las siete de 2021, de 53 a 58 cm de ancho aparente y unos 4 m de largo. |
| Bordes de calzada | Las medianas de 31 perfiles por lado dan una anchura de 7,35 m en máxima actualidad, 7,10 m en 2021 y 7,05 m en 2018. Se usa el mismo vuelo que para las franjas. |
| Barras del paso | Los centros están a 16,64 y 25,16 m al este del eje en máxima actualidad. Ambas se identifican en 29 perfiles por línea en cada vuelo. Se ha completado su longitud en los márgenes. |
| Ceda el paso | Aparecen seis trazos discontinuos en los tres vuelos. El triángulo se extiende aproximadamente desde 8,70 hasta 12,05 m del eje en máxima actualidad. Se estima el grosor de sus lados. En Albahaca se interrumpe la línea central con tres trazos a la altura de la bocacalle. |
| Aproximación desde el norte | Se distinguen cuatro bandas de 56 a 60 cm en máxima actualidad. Entre 52 y 53 perfiles por banda superan el filtro. El mismo criterio no las detecta en 2018 ni en 2021. Se añaden tres paños oscuros en la acera y un punto de luz estimado a partir de una sombra visible en 42 de 51 perfiles. |

![Cruce visto desde arriba con el triángulo, la línea discontinua y las bandas de Albahaca](media/pirez-ceda.jpg)

Al oeste se ajustó un límite oblicuo de la parcela mediante contraste con dos líneas paralelas a 90 cm. Entre 230 y 231 de los 231 perfiles por vuelo superan el umbral. La cubierta rojiza sigue un rectángulo de área mínima de 37,5 m² detectado solo en máxima actualidad. Su elevación, los cerramientos y los contenedores son interpretaciones. Se desconoce el uso actual de la parcela.

Al este se han distribuido matas en 64 celdas de 2 × 2 m con más del 24 % de píxeles de tono verde en máxima actualidad. Solo nueve cumplen el mismo criterio en al menos un vuelo histórico. Las fechas, las sombras y la estacionalidad limitan la comparación. El método no determina especies ni alturas.

Se estimaron los radios de las esquinas, la transición hacia el tramo de calle más estrecho, la señal vertical, las dos rampas táctiles y cinco rejillas. Falta medir sus cotas y contrastar sobre el terreno la prioridad señalizada, los accesos y la continuidad de las aceras hacia el este.

### La isleta pintada de Aulaga

En la unión de [Aulaga](https://www.openstreetmap.org/way/159554256) con [Albahaca](https://www.openstreetmap.org/way/44886592) se distinguen un ensanchamiento, marcas oblicuas y dos aceras de losetas claras y oscuras. El [análisis](../geo/aulaga.py) reutiliza los tres recortes del instituto del PNOA a 20 cm por píxel. Las distancias longitudinales aumentan hacia el norte y las transversales hacia el este.

![Pintura de la isleta y enlace con la bocacalle en el simulador](media/aulaga-cenital.jpg)

| Elemento | Evidencia y decisión |
|---|---|
| Isleta y líneas continuas | Se dibujaron 23 guías en la zona rayada y sus símbolos y otras once para el eje y los márgenes. En cada vuelo se busca el desplazamiento perpendicular que maximiza el contraste mediano respecto de los dos lados. Se exige una mediana de 13 niveles, al menos el 53 % de muestras por encima de 11 y un máximo de 20 cm de corrección aceptada. Hay respuesta en los tres vuelos para 30 guías, en dos para una y en uno para tres. Se usa la mediana de los desplazamientos válidos. |
| Intermitentes | En 2021 hay dos grupos de ocho y seis trazos junto al ensanchamiento y otros dos de 18 y 24 junto a las aceras. Se localizan 55 de los 56 máximos tanto en máxima actualidad como en 2018. Se conservan las posiciones de máxima actualidad y una de 2021 al oeste. |
| Bordes | Entre 206 y 250 m, el contraste supera 34 niveles en 440 de 440 perfiles al este y 271 al oeste en máxima actualidad. Las medianas de posición quedan a 6,60 y −5,25 m del eje de referencia. En 2021 y 2018 resultan 6,65 y −5,15 m. |
| Aceras | Se repiten 18 paños oscuros al este y once al oeste en 2021. Hay coincidencia para 27 en máxima actualidad y 26 en 2018. Dos salientes claros al oeste, a 211,24 y 249,20 m, coinciden con 2021 y el primero también con 2018. Se interpretan como luminarias. |
| Ladera | Una línea clara tras la acera este coincide en 353 de 355 perfiles en máxima actualidad. Su posición mediana es 9,40 m, frente a 10,00 y 10,20 m en los vuelos anteriores. Se interpreta como coronación de un muro. El relieve condiciona la altura que se representa. |

Para distribuir piedras y matas se buscaron cambios de luminosidad en celdas de 2 × 2 m. Con una desviación típica superior a 21 niveles aparecen 82 celdas al este y 24 al oeste. De las 106, 58 también superan el umbral en algún vuelo anterior. Esta medida recoge también sombras y suelo revuelto.

Los pasos de muestreo inferiores a 20 cm son interpolaciones. Los extremos de las guías, sus anchos, los radios del acceso, la continuidad de la zahorra, el aparejo del muro y las cinco rejillas son aproximaciones. Sigue pendiente contrastar las prioridades y las marcas actuales a pie de calle. La isleta se modela como pintura al nivel del firme.

### Aparcamiento en la lateral de Alférez

La pintura de [la calle de servicio](https://www.openstreetmap.org/way/429074817) cambia de lado dos veces. A ambos extremos hay una fila corta junto a las viviendas. En el centro las marcas siguen el muro sobre la calzada principal. Se corrigió la fila continua de vehículos que antes ocupaba el lado de las viviendas.

El [análisis de las tres ortofotos de Saramago](../geo/terrace_parking.py) recorre la recta de 176,04 m desde el extremo norte hacia el sur. Toma como origen E 456.086,6 y N 3.109.324,2 m en EPSG 4083. Los perfiles se muestrean cada 5 cm sobre píxeles de 20 cm. Se exige un máximo de intensidad a lo largo de la serie y otro a través de la marca, a menos de 27 cm de la guía dibujada a mano. En el vuelo de máxima actualidad buena parte del lado de las viviendas queda en sombra. Se redujo el umbral de prominencia de 11 a 4 niveles en esa imagen.

| Fila | Máximos en máxima actualidad | En 2021 | En 2018 | Marcas usadas de máxima actualidad | Interpoladas |
|---|---:|---:|---:|---:|---:|
| Norte junto a las viviendas | 9 | 6 | 8 | 9 | 0 |
| Centro junto al muro | 54 | 41 | 43 | 53 | 15 |
| Sur junto a las viviendas | 6 | 3 | 7 | 6 | 3 |

Se ajustó una pauta de separación por fila a la imagen reciente. De sus 69 máximos, 68 quedaron a menos de 39 cm de la posición prevista. Se descartó el máximo situado a 148,08 m del origen. En los huecos se usó la recta de ajuste de la fila y la mediana de las longitudes observadas. Se conservan las [observaciones y las interpolaciones por separado](../core/terrace-parking.json). La separación de las marcas centrales cambia entre vuelos, por lo que las posiciones antiguas solo sirven de contraste. Se estima un ancho de pintura de 13,9 cm.

Los dos huecos largos se reservaron para el [encuentro entre coches](uso.md#encuentro-en-la-lateral-de-alférez). Se distribuyeron nueve vehículos junto al muro y dos en cada extremo junto a las viviendas. La ocupación de las plazas es simulada.

![Persiana, ventilación, bajante y rebaje frente a las viviendas de la lateral](media/lateral-rebaje.jpg)

Las seis persianas se sitúan en paños de [una huella](https://www.openstreetmap.org/way/1308915841) y [la contigua](https://www.openstreetmap.org/way/1308915838). Cada una tiene guías laterales, lamas, tirador y una fila de ventanas. Se alineó un rebaje con cada puerta. Las huellas proceden del mapa. Falta comprobar en calle el uso y la posición de las puertas, los rebajes, las alturas, los materiales y los servicios de fachada.

### Extremo norte de la lateral de Alférez

La calzada de [Alférez Provisional](https://www.openstreetmap.org/way/158805039) comparte un nodo con [la lateral de las viviendas](https://www.openstreetmap.org/way/429074817) al sur del [paso 1710195357](https://www.openstreetmap.org/node/1710195357). La calle de servicio trae un [STOP en sentido de avance](https://www.openstreetmap.org/node/12047756781). El [análisis de las imágenes](../geo/alferez_norte.py) toma como origen del cruce E 456079,7 y N 3109348,3 en EPSG 4083. La distancia longitudinal crece hacia el sur y la transversal hacia el oeste. El tramo ajustado de la calzada principal mide unos 84,3 m.

![Calzada principal, lateral e isleta desde el lado de las pistas](media/lateral-norte-vista.jpg)

Se leyeron las [ortofotos del PNOA del IGN](../geo/north.json) a 20 cm por píxel. Las muestras a 5 cm interpolan esos píxeles. La [tabla de perfiles](../core/alferez-norte.json) mantiene las ausencias y distingue el brillo detectado de la interpretación del dibujo.

| Lecturas que superaron el filtro | Máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|
| Franjas del paso | 6/7 | 6/7 | 7/7 |
| Franjas con los dos extremos visibles según el filtro | 2/7 | 4/7 | 4/7 |
| Secciones de la raya del STOP | 35/38 | 32/38 | 24/38 |
| Secciones con los dos bordes de la isleta | 17/17 | 16/17 | 15/17 |
| Perfiles próximos a la punta | 8 | 8 | 3 |
| Candidatos a guiones junto a las plazas | 5/21 | 11/21 | 11/21 |

El paso se centra a unos 22 m al norte del cruce, unos 93 cm al sur del nodo. Se utilizaron seis centros y anchos transversales de la capa de máxima actualidad. La última franja se recuperó de 2018. Las dos longitudes actuales de 4,06 y 3,86 m permitieron estimar las cinco restantes. Se conservaron las dos mediciones individuales. Las dos líneas de espera del simulador son virtuales.

![Paso de peatones y aceras a ambos lados de la calzada](media/lateral-norte-paso.jpg)

El ajuste de la raya de detención utiliza los 32 cortes consecutivos desde −5 hasta 10,5 m. Su anchura media es de unos 56 cm. La punta de la isleta se sitúa a unos 11 m al sur del origen según las lecturas de máxima actualidad y de 2021. La posición del rótulo se estimó con el centro de los píxeles claros en la primera imagen. Las letras son de construcción propia. Los vehículos y las sombras alteran la detección. En los guiones se conservaron candidatos para 16 posiciones en el orden de la tabla y se estimaron las otras cinco por repetición.

El tramo de la [senda 429074825](https://www.openstreetmap.org/way/429074825) sigue ocho enlaces que suman 121,41 m. Se modelaron once tramos del [muro de las pistas](https://www.openstreetmap.org/way/1303693441), unos 77,47 m. En los [dos](https://www.openstreetmap.org/way/1309330389) [jardines](https://www.openstreetmap.org/way/1309330390) se examinaron 34 y 62 celdas de 2 m de lado. Se exigió que la celda completa quedara dentro de la imagen y que el centro estuviera dentro del polígono. Para colocar vegetación en 16 de ellas se exigió una cuarta parte de verde en dos vuelos como mínimo y espacio respecto a la senda y la calle.

![Senda con pasamanos entre los dos jardines](media/lateral-norte-senda.jpg)

Son estimaciones las cotas intermedias, los bordes bajo los coches, la señal vertical, el tipo de vallado y vegetación, las baldosas, las farolas, los desagües y la ocupación de las plazas. El cartel, la presencia en el mapa y las imágenes de archivo no acreditan las condiciones actuales de circulación.

### La escalera y la pista del CEIP José Pérez y Pérez

La [escalera 1308916962](https://www.openstreetmap.org/way/1308916962) arranca en la misma acera que la [senda 429074825](https://www.openstreetmap.org/way/429074825). Tras el giro junto al edificio, enlaza con el [camino 1308916963](https://www.openstreetmap.org/way/1308916963). Ambas ramas llegan al mismo punto de la plaza junto al [colegio](https://www.openstreetmap.org/way/1303693441). La escalera, los recorridos y el contorno de siete vértices de la [pista](https://www.openstreetmap.org/way/1303693447) se recuperan del extracto ya distribuido. La fachada de referencia procede de la tesela 46_10.

![Peatón subiendo desde la lateral de Alférez hacia la plaza de Hoya del Enamorado](media/alferez-escalera.jpg)

El antiguo corte del terreno para la calle dejaba el final de la escalera a 162,18 m y el siguiente vértice a 168,37 m, separados por unos 8,5 m en planta. El [nuevo perfil](../core/graderio.ts) enlaza la acera inferior a 162,31 m con la cota de la senda a 167,34 m. El vértice siguiente queda a 167,46 m. Son cotas del modelo previas a sumar los 14,8 cm de pavimento.

Se estimaron tres tramos de 10, 9 y 9 peldaños, con huellas de unos 31,8 cm, contrahuellas de 18 cm y un ancho de 1,96 m. En el vuelo de 2018 se detectaron dos bordes oscuros a 2,85 y 0,45 m de la línea de fachada. Las otras dos vistas no permiten confirmar que correspondan a los bordes de la escalera. El pasamanos figura en la cartografía. La forma de los descansillos, las barandillas, las dos luces de pared, los acabados y las plantas son interpretaciones. Se quitó una puerta genérica que abría sobre la barandilla.

La esquina cartografiada del muro del colegio dista solo 55 cm del eje de la senda. Para dejar libres los 1,72 m de pavimento, la [malla y su colisión](../apps/web/alferez-norte.ts) desplazan ese vértice 73 cm hacia el este. Se conserva la geometría fuente. Donde ambos cierres coincidían, la valla del colegio sustituye a la barandilla hasta el último tramo de la rampa.

![Pista de fútbol sala, plaza y cerramiento en el simulador](media/alferez-pista.jpg)

El [análisis](../geo/graderio.py) busca máximos de brillo cerca de las líneas de la pista. Se usaron [tres recortes](../geo/north.json) de 100 × 70 m en EPSG 4083, solicitados a 10 cm por píxel. La separación de las muestras no determina la precisión real de las medidas. Para aceptar una coincidencia se exigieron dos o más detecciones separadas menos de 39 cm entre sí. Las [medidas por vuelo](../core/graderio.json) conservan los valores ausentes.

* Seis de las siete posiciones buscadas en la pista se repiten entre vuelos. La línea occidental solo se detecta en la capa de máxima actualidad. Incluyéndola se obtiene un rectángulo de juego de 37,95 × 17,65 m. Los colores, porterías, redes, arcos y líneas secundarias son aproximaciones.
* Al sur de la pista se distinguen dos tramos de una marca oscura. En 15 de 19 secciones hay coincidencias. Se representaron por separado, sin atribuirles una función.

Quedan por contrastar las alturas, los accesos, la vegetación y los acabados sobre el terreno.

### Recta y talud de Profesor Reina

El modelo local sigue la [vía 40014592 de OpenStreetMap](https://www.openstreetmap.org/way/40014592) desde el entorno de la glorieta hasta la urbanización. El extracto identifica los pasos [4281947777](https://www.openstreetmap.org/node/4281947777) y [2532314765](https://www.openstreetmap.org/node/2532314765) como cruces sin semáforo. Se conserva cada nodo para la navegación y se ajusta la posición de la pintura por separado. En el mapa ampliado se distingue la isleta. La geometría tridimensional del anillo sigue en la capa general.

Se compararon la [ortofoto de máxima actualidad](https://pnoa.ign.es/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y las capas de 2021 y 2018 de los [servicios del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web). Las [peticiones y sus huellas](../geo/north.json) fijan dos ventanas en EPSG 4083. La recta usa 455990, 3109620 a 456150, 3109800. El talud usa 455880, 3109500 a 456050, 3109660. El píxel solicitado de 10 cm y el intervalo de cálculo de 2,5 cm no acreditan precisión topográfica. Máxima actualidad designa una capa y no fija la fecha del vuelo.

| Paso | Ejes de franja resueltos en máxima actualidad | 2021 | 2018 | Bandas transversales adicionales en máxima actualidad |
| --- | ---: | ---: | ---: | ---: |
| Bajo los árboles | 11 de 12 | 8 | 11 | 4 |
| Junto al talud | 12 de 12 | 12 | 11 | 8 |

En [la recta](../geo/reina_recta.py) se desplaza el centro del cruce −0,39 m a lo largo del eje y +0,46 m en sentido transversal respecto al nodo. Se conservan nueve franjas completas y cuatro fragmentos de otras dos. El tercer eje y un extremo de la línea de detención se apoyan en 2021. Los catorce trazos visibles representan doce ejes. Las cuatro bandas se localizaron por separado a 20,62, 24,09, 27,65 y 31,19 m del nodo. El cálculo usa el eje principal de cada componente claro y su área.

![Paso de la recta bajo lluvia, con el edificio y los coches junto a la acera](media/reina-recta.jpg)

En [el talud](../geo/reina_talud.py) el desplazamiento del cruce es de −0,84 y +0,53 m en los mismos ejes locales. Los intervalos longitudinales de las líneas son −5,34 a −4,74 m y +3,51 a +4,09 m respecto al nodo. La segunda queda parcialmente oculta. La mediana de la luminosidad en cada carril permite separar cuatro bandas de otras cuatro sin incorporar la silueta clara de un coche. Los vuelos anteriores no resolvieron esos grupos ni las cuatro bandas de la recta con los mismos criterios. El simulador les asigna pintura a ras del firme. Su altura real queda pendiente de medición.

La alineación del [muro 623585854](https://www.openstreetmap.org/way/623585854) procede de OSM. Para el [suelo de la ladera](../geo/reina_sur.py) se excluyeron los muros, la escalera y la plataforma de aparcamiento. En 4.514 celdas de un metro cuadrado, al menos el 24 % de las muestras quedó por debajo del umbral de luminosidad. Se usan el contraste, la oscuridad y el predominio del verde para variar el aspecto de piedras, matas y suelo seco. La sombra también oscurece la imagen. Son estimaciones visuales, al igual que la altura del muro, sus dos hiladas, las luminarias, las fachadas, las plazas y el peralte. Quedan por contrastar en la calle los rebajes, los extremos ocultos, el relieve y la posición de los elementos verticales.

### De Domingo Rodríguez Ojeda a Mimosa

El [anillo de Ojeda](../core/ojeda.ts) enlaza las dos calzadas de Juan Carlos I con Nardo y Doctor Julio Barry Rodríguez. Las posiciones de partida siguen las vías [246155244](https://www.openstreetmap.org/way/246155244), [393394232](https://www.openstreetmap.org/way/393394232) y [31538759](https://www.openstreetmap.org/way/31538759) de OpenStreetMap. Las [peticiones al PNOA del IGN](../geo/north.json) cubren 350 por 270 m con un paso de imagen de 10 cm en EPSG:4083. La resolución de consulta no determina la precisión de las medidas sobre el terreno.

El [ajuste circular](../geo/ojeda.py) busca máximos de luminosidad en 3.600 direcciones. En máxima actualidad, 3.518 muestras del borde interior dan un centro de coordenadas 455.935,593 E y 3.110.007,607 N. La mediana y el percentil 90 de las desviaciones radiales son 8,5 y 23,9 cm. Los radios de la tabla son estimaciones en metros. Las bocas de las calles dispersan especialmente la medida exterior.

| Capa | Isla | Primer separador | Segundo separador | Exterior |
|---|---:|---:|---:|---:|
| Máxima actualidad | 22,03 | 25,75 | 29,74 | 34,01 |
| 2021 | 21,82 | 25,85 | 29,93 | 34,11 |
| 2018 | 21,83 | 25,85 | 29,94 | 34,15 |

Se conservaron 19 y 20 trazos discontinuos del anillo y 19 rectángulos de cesión. Las seis cebras reúnen 52 franjas. En Doctor Julio Barry se usaron tres de 2021 ocultas por un vehículo en la capa más reciente. Solo se distinguió un rectángulo de cesión en ese acceso. Los tres árboles del centro y las indicaciones de suelo táctil proceden del extracto. La especie de las palmeras, las sendas, los parterres, las farolas y el perfil de los rebajes son aproximaciones. En los solares se distribuyeron matas y piedras a partir de 1.602 muestras de color. La textura del terreno no verifica qué uso o vegetación hay hoy.

En [Mimosa](../geo/mimosa.py) se separaron 27 franjas y cinco líneas de detención de máxima actualidad. Para la sexta, en sombra junto a Nardo, los perfiles de 2021 y 2018 dan centros a 4,425 y 4,388 m del origen del paso. Se empleó el de 2021. Los bordes entre pasos, las uniones con las calles laterales, el bombeo y el desgaste del firme son estimaciones.

Las paradas [454](https://www.openstreetmap.org/node/4278485232) y [506](https://www.openstreetmap.org/node/12278667900) tienen marquesina en el extracto. En el modelo, los postes se separan de los nodos 3,59 y 0,82 m en planta. El primero deja espacio para frenar antes de la cebra. En la 506 queda menos de un metro entre el bordillo y la huella del edificio, por lo que se representó una cubierta corta sin asiento y anclada en la pared. Falta contrastar los dos andenes y el vuelo real de los edificios.

![Parada estrecha de la línea 35 hacia La Ballena en el modelo de Mimosa](media/mimosa-506.jpg)

Al reconstruir el sentido hacia La Ballena, la [primera vía](https://www.openstreetmap.org/way/159437280) permite salir por dos extremos. Solo el recorrido que empieza por el segmento −56863 alcanza Nardo en el orden de la relación. La guía verifica la continuidad antes de aceptar la ruta. Los [dos giros](../core/mimosa-line.ts) se ajustaron al barrido de una carrocería de 10,40 por 2,48 m. La espera mutua en la curva es una regla de la simulación. Los horarios y la prioridad observada en esa calle siguen sin confirmar.

### Cruce de Nardo y paso de Hortensia

La [calle Violeta](https://www.openstreetmap.org/way/44886887) llega a Nardo entre Mimosa y la glorieta de Domingo Rodríguez Ojeda. El grafo importado permite seguir de frente por [Hortensia](https://www.openstreetmap.org/way/393394233) en sentido único. El [paso 4278485246](https://www.openstreetmap.org/node/4278485246) separa los segmentos internos 159651 y 159652. La salida de práctica está en el 30851, unos 28,6 m antes del centro del cruce.

![Vista superior del cruce simulado con Violeta abajo, Hortensia arriba y Nardo de izquierda a derecha](media/nardo-plano.jpg)

El [extractor](../geo/hortensia.py) usa las tres imágenes del PNOA de IGN y CNIG archivadas en el [manifiesto de Mimosa](../geo/north.json) con las peticiones WMS y las huellas SHA-256. El recorte abarca de 455670 a 456020 m este y de 3109890 a 3110160 m norte en EPSG 4083. Se interpola cada 2,5 cm sobre píxeles de 10 cm para comparar máximos de intensidad. Ese intervalo de interpolación no da la precisión de las posiciones en la calle.

| Medida en el marco local del paso | Máxima actualidad | 2021 | 2018 |
|---|---|---|---|
| Franjas detectadas | Cuatro fragmentos | Seis | Seis |
| Posición longitudinal del centro de la banda | 3,800 m | 3,938 m | 3,888 m |
| Ancho aparente de la banda | 0,525 m | 0,550 m | 0,500 m |
| Tramos de separador detectados en Nardo | Cinco | Ninguno con este umbral | Quince con otra separación |

En los [resultados](../core/hortensia.json) de 2021 y 2018 los centros de las seis franjas difieren hasta 5 cm en sentido transversal. En máxima actualidad la sombra y el contraste de la acera dificultan separar los extremos. Los cuatro centros que se recuperan distan hasta 20 cm de los de 2021. Se usaron los seis trazos de 2021, de 45 a 50 cm de ancho y de 4,35 a 4,575 m de largo. De máxima actualidad se tomó la banda de 5,475 m. Su borde de entrada queda en el modelo a 3,60 m del nodo peatonal.

Hacia Ojeda se conservaron los centros y las longitudes de los cinco trazos de máxima actualidad. Se adoptó un ancho de 13,5 cm para evitar interpretar el halo de contraste como pintura. La falta de detección en 2021 no demuestra que la marca estuviera ausente.

El [firme](../core/nardo.ts) comparte los extremos de las aceras con las otras tres reconstrucciones y se une en la salida de Hortensia con la [bajada hacia Acacia](#bajada-de-hortensia-y-stop-de-acacia). La calzada, los rebajes y la pintura se usan para la imagen y para el contacto de las ruedas. La rasante, los dos rebajes, el ancho de las aceras, los alzados de los edificios, los giros permitidos y las prioridades requieren comprobación sobre el terreno.

### Bajada de Hortensia y STOP de Acacia

[Hortensia](https://www.openstreetmap.org/way/393394233) baja desde Nardo en sentido único con aparcamiento a ambos lados. A unos 105 m está el [paso 4278485252](https://www.openstreetmap.org/node/4278485252). Doce metros después desemboca por la izquierda [Acacia](https://www.openstreetmap.org/way/159546269) y 54 m más abajo está el [paso 4278485255](https://www.openstreetmap.org/node/4278485255). Las salidas de práctica están en el segmento 159652, 42 m antes del primer paso, y en el 56949, a 30 m del cruce.

![Vista superior del tramo simulado, con Hortensia de arriba abajo y Acacia a la derecha](media/acacia-plano.jpg)

El [extractor](../geo/acacia.py) compara tres recortes del PNOA de IGN y CNIG de 220 × 250 m a 10 cm por píxel, archivados en el [manifiesto](../geo/north.json) con las peticiones WMS y las huellas SHA-256. Los [resultados](../core/acacia.json) guardan franjas, líneas, STOP, bordillos y recuadros por vuelo.

| Elemento detectado | Máxima actualidad | 2021 | 2018 |
|---|---|---|---|
| Franjas del primer paso | Cinco | Seis | Cuatro |
| Franjas del segundo paso | Seis | Seis | Seis |
| Línea del segundo paso | Completa | Sin detectar | Parcial |
| Línea de Acacia respecto al eje de Hortensia | 3,087 m | 3,037 m | 3,012 m |
| Ancho de la línea de Acacia | 0,50 m | 0,45 m | 0,50 m |

En 30 comparaciones de una misma franja entre dos vuelos, la mayor diferencia transversal fue de 13,7 cm. Se usaron las seis franjas de 2021 en el primer paso y las seis de máxima actualidad en el segundo. Donde un coche tapa una línea, se prolongó hasta el bordillo.

En los tres vuelos la línea de detención ocupa toda la boca de Acacia, con la palabra STOP y una flecha a la izquierda. OpenStreetMap describe esa calle con doble sentido. El [tráfico simulado](../core/acacia-lanes.ts) sigue las marcas y no entra desde Hortensia. El jugador puede hacerlo porque falta confirmar la prohibición en la calle. No se ha dibujado una señal vertical por falta de datos.

Los tres recuadros amarillos frente a los vados están desgastados y ningún vuelo muestra todos los extremos. Se tomó cada extremo de las imágenes en las que se distingue. La plaza reservada antes del primer paso aparece en 2021 y en máxima actualidad. En las imágenes, la bahía izquierda empieza unos 14 m más arriba. El modelo la acorta porque una huella importada de Catastro ocupa esa acera.

Son estimaciones la rasante, los rebajes, el fondo de las aceras, la forma exacta de la flecha, el desgaste, los 27 coches aparcados y las seis farolas. El tramo termina en la [isleta de Cocotero y José Gómez Bosch](#isleta-de-cocotero-y-josé-gómez-bosch).

### Isleta de Cocotero y José Gómez Bosch

Tras el segundo paso, [Hortensia](https://www.openstreetmap.org/way/393394233) se abre en dos salidas separadas por una isleta pintada. A la izquierda se une a [Cocotero](https://www.openstreetmap.org/way/46245991) y a la derecha a [Doctor José Gómez Bosch](https://www.openstreetmap.org/way/178662846). Cada salida tiene su propio STOP. Quien llega por Gómez Bosch puede seguir recto o girar a Cocotero sin detenerse.

![Vista de la isleta simulada, con Hortensia abajo, Cocotero a la izquierda y José Gómez Bosch a la derecha](media/isleta-vista.jpg)

El [extractor](../geo/cocotero.py) mide los mismos tres vuelos del PNOA de IGN y CNIG que se usaron en Acacia. Los [resultados](../core/cocotero.json) guardan por vuelo las franjas, las líneas, los bordillos y las palabras STOP.

| Elemento detectado | Máxima actualidad | 2021 | 2018 |
|---|---|---|---|
| Línea del STOP hacia Cocotero | Detectada | Detectada | Sin detectar |
| Línea del STOP hacia Gómez Bosch | Detectada | Detectada | Detectada |
| Cinco franjas del cebreado | Cinco | Cuatro | Cinco |
| Tres franjas del paso de Cocotero | Dos | Tres | Tres |
| Seis franjas del paso de Gómez Bosch | Cuatro | Seis | Seis |

En la línea hacia Gómez Bosch y cuatro franjas del cebreado, la mayor diferencia transversal entre vuelos fue de 9 cm. Donde un coche o una sombra tapa una marca se usó el vuelo que la muestra.

La prioridad cambió entre 2018 y 2021. En el vuelo de 2018 la línea cortaba el brazo que viene de Gómez Bosch. Desde 2021 está en la salida izquierda de Hortensia. El simulador sigue las marcas recientes. Falta confirmar en la calle que se mantienen y si hay señales verticales, que no se han dibujado.

Se trazaron a ojo sobre la imagen la franja doblada, las dos esquinas macizas de la isleta, las flechas y los muros de los jardines. Son estimaciones la rasante, los rebajes, dos de las cinco farolas y los tres coches aparcados. Las otras tres farolas se situaron por su sombra. No se han dibujado la línea central borrada de Gómez Bosch ni los círculos de velocidad del asfalto. Cocotero y Gómez Bosch siguen con el modelo general de calles más allá de sus pasos.

### Calle Violeta y la salida de Gardenia

La [calle Violeta](https://www.openstreetmap.org/way/44886887) pasa por el nodo interno 31654 antes del [paso 4278485237](https://www.openstreetmap.org/node/4278485237). La simulación conserva el sentido único de Violeta y de [la entrada de Gardenia](https://www.openstreetmap.org/way/159554235) que llega desde el otro lado del cruce. [El tramo entre Violeta y Mimosa](https://www.openstreetmap.org/way/159554238) es de doble sentido en el grafo. Salen cinco recorridos dirigidos de tres entradas. La fecha de un objeto de OpenStreetMap no acredita la vigencia de un sentido ni la prioridad en la calle.

El [extractor](../geo/violeta.py) usa los tres recortes de Mimosa de [IGN y CNIG](../geo/north.json) con las huellas digitales y las peticiones WMS archivadas en el manifiesto. El recorte abarca de 455670 a 456020 m este y de 3109890 a 3110160 m norte en EPSG 4083. La cuadrícula de consulta es de 0,10 m. El muestreo interpolado cada 2,5 cm facilita la comparación entre vuelos y no indica precisión topográfica.

| Objeto | Máxima actualidad | 2021 | 2018 |
|---|---|---|---|
| Paso de Violeta | Cinco ejes, anchuras de 0,425 a 0,500 m | Cinco ejes a menos de 0,19 m de los anteriores | El detector no recupera franjas |
| Banda de Gardenia | 0,475 m de ancho, 6,475 m visibles | 0,375 m de ancho | 0,500 m de ancho |

Se conservaron los centros, anchuras y extremos aguas arriba del vuelo de máxima actualidad. En las franjas primera, segunda, cuarta y quinta se prolongó el extremo opuesto hasta la posición visible en 2021. El [archivo de medidas](../core/violeta.json) separa los tres vuelos. La pintura de Gardenia se representa como una banda transversal. La falta de una línea inequívoca en la aproximación de Violeta se resuelve reservando 1,15 m de margen antes de la pintura. Esta hipótesis se usa para la circulación simulada.

![Paso de cinco franjas de Violeta visto cuesta abajo entre los portales del simulador](media/violeta-paso.jpg)

El [firme](../core/violeta.ts) enlaza cuatro secciones de la red. La rasante longitudinal usa el modelo del terreno de 5 m filtrado en los dos ejes y una transición de 20 m en las bocas. Los radios de las esquinas, la anchura de las aceras, los dos rebajes, el bombeo, el desgaste del asfalto y los extremos bajo los coches se estiman. Se redujo el ancho tras comprobar las separaciones con los edificios de ambas aceras. No hay observaciones de campo para certificar estas dimensiones.

### Huecos de Hoya y medianeras

En los tres bloques de Hoya del Enamorado se mantienen las plantas principales, los patios y las plantas retranqueadas al cambiar de calidad. Las luces, los interiores, las persianas y los portales son ilustrativos. La semilla de la fachada se calcula a partir de sus dos extremos y la de cada hueco incluye su planta y su columna. Dos paredes del mismo ancho ya pueden mostrar habitaciones distintas.

En las huellas adicionales de Catastro se comprueban los lados completos de los contornos en el sector y sus ocho vecinos. Cuando los extremos coinciden y los interiores quedan a lados opuestos, la [medianera](../apps/web/party-walls.ts) conserva el cierre opaco en ambos edificios. Así se evitan huecos iluminados y balcones dentro de la casa contigua al descargar un sector o cuando cambia la altura de una cubierta. Quedan fuera las coincidencias parciales, los muros de edificios personalizados y las separaciones que solo se aprecian en alzado.

### Cruce de Gardenia con Mimosa

El nodo interno 57835 comunica [Mimosa](https://www.openstreetmap.org/way/159437280), [Gardenia](https://www.openstreetmap.org/way/159554238) y la [calle opuesta](https://www.openstreetmap.org/way/543792361). Las [doce trayectorias](../core/gardenia.ts) proceden de las opciones de la red local entre los cuatro brazos, sin cambios de sentido. Los puntos de control, el orden de entrada y los huecos de espera se ajustaron en el simulador. Faltan observaciones de los giros permitidos y las prioridades actuales.

Los ejes de los carriles de paso quedan a +2,80 y −0,97 m en el sistema de referencia de [Mimosa](../core/mimosa.ts). Se usaron las franjas, las dos paradas y los bordes de la calzada para situarlos. Los coches vuelven al trazado general a distancias distintas en cada sentido, porque la calzada pierde anchura al final del tramo. La rasante transversal enlaza con la de cada acceso hasta 18 m del eje en la parte central de las bocas. Se conserva el perfil de las dos cebras. Esta transición se ha estimado a partir del modelo de terreno previo.

![Parada 454 y fachadas en calidad baja, en una vista diurna del simulador](media/mimosa-detalle-bajo.jpg)

En los edificios de representación genérica se estima el número de plantas a partir de la altura útil sobre el terreno. Las ventanas siguen líneas horizontales desde la cubierta y el portal queda centrado en el paño. El zócalo recoge los cambios de cota. Los huecos, las persianas y los interiores encendidos no se han inventariado sobre el terreno.

### Las Ramblas desde la parada 404

[Las Ramblas](https://lasramblascentro.com/) sitúa el centro en la avenida Juan Carlos I, 29 y distingue [oficinas](https://lasramblascentro.com/oficinas/) y [comercios](https://lasramblascentro.com/comercios/). En el simulador, la plaza está a la derecha al descender hacia la parada 404. La orientación de la rotulación y las fachadas se ha diseñado para esta escena. Los rótulos son propios.

![Vista superior del modelo de Las Ramblas con el paso de Juan Carlos I, las galerías y la plaza](media/ramblas-planta.jpg)

El [extractor](../geo/ramblas.py) cruza [la huella principal](https://www.openstreetmap.org/way/685983240) y las construcciones [anexa](https://www.openstreetmap.org/way/1301150279) y [contigua](https://www.openstreetmap.org/way/1301150280) con las partes del municipio 35017 de Catastro INSPIRE. Se seleccionan las partes cuyo solape supera el 75 % de su propia superficie. Las 37 piezas ocupan 6.005,84 m² en planta tras redondear a decímetros. Se comprobaron los encuentros entre ellas y con las huellas vecinas. Las tres cubiertas de OSM [1301157586](https://www.openstreetmap.org/way/1301157586), [1301157587](https://www.openstreetmap.org/way/1301157587) y [1301157588](https://www.openstreetmap.org/way/1301157588) suman 1.417,13 m² de proyección. Tienen pilares y dejan paso por debajo. Se conserva el quiosco aislado del patio con su huella original.

El [modelo de superficies del IGN](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) procede de la primera cobertura LiDAR. Se descargaron tres rejillas en ETRS89 huso 30 extendido y se transformaron los centros de celda a REGCAN95, EPSG 4083. Con el MDS de 5 m se obtuvieron 158 muestras a más de un metro del contorno de las construcciones y 59 dentro de las cubiertas. El MDS normalizado de edificación de 2,5 m aportó 679 muestras interiores, útiles para estimar la altura relativa a falta de una rasante. El mismo producto de vegetación se usó para consultar un radio de 3 m sobre cada una de las 24 posiciones de árbol del extracto. Las copas visibles en fechas posteriores pueden no figurar en la primera cobertura.

| Plantas según Catastro | Cota de cubierta en el modelo | Criterio |
|---|---:|---|
| 1 | 160 m | Mediana de la clase |
| 2 | 163 m | Mediana de la clase |
| 3 | 167 m | Mediana de la clase |
| 9 | 192 m | Mediana de la clase |
| 7, 8, 10 y 11 | 185,8 a 198,2 m | Extrapolación de 3,1 m por planta desde la cota de nueve plantas |

Estas cotas se refieren al nivel del mar. La altura sobre la calle varía con la rasante. La agrupación reduce los saltos en piezas estrechas e introduce incertidumbre en los encuentros con las torres. Los alzados, los acabados, la iluminación interior, el número de pilares y la especie y el porte actuales de cada árbol requieren contraste en la calle. Las formas claras de las cubiertas tampoco identifican equipos concretos.

Las [peticiones de imagen y superficie](../geo/north.json) llevan SHA-256. Los tres recortes del PNOA se solicitaron a 10 cm por píxel. En la galería paralela a la calle se detectó una repetición de 1,504 m en máxima actualidad, 1,490 m en 2021 y 1,498 m en 2018. En el pavimento se usa medio ciclo del patrón alterno. Los periodos de 9,658 y 9,908 m dan módulos de unos 4,89 m. En 2018 se obtuvo 7,126 m y se excluyó ese dato del ajuste. Se guardan [las medidas por fecha](../core/ramblas.json), incluidos once centros de manchas claras compactas con sombra próxima en las azoteas. La perspectiva y los cambios entre vuelos pueden desplazar estos rasgos.

El exterior del garaje respeta los extremos de [entrada](https://www.openstreetmap.org/way/437730739) y [salida](https://www.openstreetmap.org/way/437730740) y el [carril de sentido único](https://www.openstreetmap.org/way/437730741). Se estimaron los huecos y 4,8 m de fondo detrás de la pared para que quepan los voladizos. No se conoce el itinerario interior. La simulación mantiene separados los extremos de la red.

### Pasos y paradas de Juan Carlos I

La calzada de detalle hacia Gregorio Toledo sigue la [vía 31538779](https://www.openstreetmap.org/way/31538779) durante 163,35 m. La opuesta sigue la [246155244](https://www.openstreetmap.org/way/246155244) durante 212,68 m. El paso de [Camelia](https://www.openstreetmap.org/node/4278485224) y el de [Las Ramblas](https://www.openstreetmap.org/node/4278485223) figuran como cruces con semáforo y pulsador en el extracto. La simulación utiliza ciclos propios. Queda por comprobar cómo responden a la demanda real.

El [análisis de pintura](../geo/juan_carlos.py) usa tres recortes de 2.300 × 2.600 píxeles solicitados al PNOA del IGN a 10 cm por píxel en EPSG 4083. Se guardan [las consultas y huellas](../geo/north.json) y los [resultados por fecha](../core/juan-carlos.json). La longitud corresponde a la extensión de las franjas en el sentido del tráfico.

| Vuelo | Franjas hacia la 403 | Longitud | Franjas hacia la 404 | Longitud |
|---|---:|---:|---:|---:|
| Máxima actualidad | 10 | 4,20 m | 10 | 4,10 m |
| 2021 | 10 | 4,00 m | 10 | 4,10 m |
| 2018 | 10 | 4,20 m | 9 | 4,10 m |

En 2018 queda sin resolver una franja de la calzada este. En la imagen más reciente, los bordes de entrada de las dos líneas de detención quedan a unos 4,60 y 4,19 m antes de los nodos. Para los dos separadores de cada calzada se conservaron 17 y 18 trazos hacia la 403 y 16 y 20 hacia la 404. El ajuste lineal dio desviaciones medianas entre 2,8 y 3,2 cm dentro del recorte. La incertidumbre en la calle también depende del relieve, la ortorrectificación y las sombras. El ancho exterior se estima prolongando medio carril desde los centros de los carriles laterales y se reduce en los empalmes.

El extracto sitúa las paradas [403](https://www.openstreetmap.org/node/4278485220) y [404](https://www.openstreetmap.org/node/4278485226) sin marquesina. La simulación conserva la posición de la primera y desplaza la segunda 57 cm hacia la acera, a la misma altura de la avenida. Se tomaron también catorce posiciones de árbol, un [banco](https://www.openstreetmap.org/node/4546692966) y un [hidrante](https://www.openstreetmap.org/node/13116623418). Se estimaron las dimensiones del mobiliario, el porte y la poda de las copas, las doce luminarias, los rebajes y el pavimento táctil. Las rejillas, reparaciones, rodadas y manchas de frenada son detalles visuales generados. La pendiente transversal del 1,6 % y los perfiles suavizados sobre el modelo de terreno requieren mediciones en la calle.

### Viviendas junto a Camelia y Cerraja

El [extractor de las viviendas](../geo/juan_bloques.py) coteja cinco huellas de la tesela 45_10 con las partes del [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) del municipio 35017. Se conservaron 19 partes con más del 90 % de su superficie en las cinco huellas. Los dos bloques al sur de Camelia tienen tres y cuatro plantas sobre rasante. Al norte, el conjunto escalonado llega a siete. Entre los tres conjuntos quedan abiertos catorce patios interiores.

Dos encuentros de medianeras quedaban solapados por el redondeo de los vértices a decímetros. Se insertaron los vértices comunes antes de calcular las paredes compartidas. En la trasera se recortaron 2,78 m² junto a dos construcciones que mantienen su perímetro de OSM. Las [partes resultantes](../core/juan-bloques.json) suman 4.648,26 m² en planta descontando los patios. Se aplican solo cuando están presentes las cinco filas originales sin cambios. El conjunto de Archivero conserva su propia comprobación.

![Viviendas junto a la parada 403 vistas desde la mediana de la avenida](media/juan-carlos-fachada.jpg)

En diez partes se pudo muestrear el brillo de la cubierta en los tres vuelos, dejando 1,3 m libres junto a los bordes. Se usa el contraste relativo del recorte de máxima actualidad. En las nueve partes pequeñas restantes se usa un acabado neutro. Los 3,1 m por planta, la cota de cubierta a partir de la esquina más alta, los colores, los huecos de fachada, los zócalos escalonados, las barandillas, las persianas y los accesos son aproximaciones. Falta comparar los alzados desde la calle y resolver los edificios de la acera opuesta.

### Rotonda de Gregorio Toledo

En la rotonda de Doctor Gregorio Toledo Rodríguez se encuentran la avenida Juan Carlos I, los dos brazos de Archivero Joaquín Blanco Montesdeoca, Prolongación Manzanilla y la avenida Pintor Felo Monzón. El [anillo de OSM](https://www.openstreetmap.org/way/31538772) sigue formando parte del grafo. La [calzada de detalle](../core/gregorio.ts) une los cinco brazos y el paseo reconstruido hacia Hoya del Enamorado.

El [extractor](../geo/gregorio.py) compara tres recortes del PNOA del IGN de 2.200 por 2.200 píxeles solicitados a 10 cm por píxel en EPSG 4083. Las URL y huellas están en [north.json](../geo/north.json) y los [ajustes por vuelo](../core/gregorio.json) se guardan por separado. En cada recorte se busca el borde claro de la isleta sobre 1.440 direcciones y se ajusta un círculo minimizando la influencia de valores extremos.

| Vuelo | Direcciones retenidas | Radio ajustado | Desviación radial mediana | Percentil 95 | Trazos de los dos separadores |
|---|---:|---:|---:|---:|---:|
| Máxima actualidad | 1.398 | 24,170 m | 0,057 m | 0,482 m | 23 y 24 |
| 2021 | 1.397 | 24,221 m | 0,046 m | 0,666 m | 23 y 27 |
| 2018 | 1.242 | 24,155 m | 0,123 m | 1,094 m | 24 y 21 |

La desviación mide cuánto se aparta la muestra del círculo dentro de cada imagen. La incertidumbre de la posición en la calle también depende de la ortorrectificación y del relieve. Para conducir se usan el círculo y las discontinuas del vuelo más reciente. Los intervalos a unos 28,7 y 33,35 m del centro cambian de posición entre vuelos. Se dejan abiertos los huecos sin evidencia reciente.

En las cuatro entradas con línea visible se detectan 31 rectángulos de cesión. La sombra de la entrada de Pintor Felo Monzón impide ajustar una quinta línea. La simulación estima allí la espera a 39 m del centro. Las nueve figuras triangulares, los bordes de las bocas, el ancho de la pintura curva y el enlace entre calzadas se interpretaron a partir del recorte actual.

| Paso | Ejes de franja visibles en entrada y salida | Origen de la posición |
|---|---|---|
| Juan Carlos I | 10 y 10 | [Entrada](https://www.openstreetmap.org/node/1716712430) y [salida](https://www.openstreetmap.org/node/1716712633) |
| Archivero al noroeste | 9 y 7 | [Entrada](https://www.openstreetmap.org/node/361069830) y [salida](https://www.openstreetmap.org/node/1716711815) |
| Pintor Felo Monzón | 10 y 10 | [Entrada](https://www.openstreetmap.org/node/4278024263) y [salida](https://www.openstreetmap.org/node/4278024266) |
| Prolongación Manzanilla | 7 en un solo paso de doble sentido | Ortofoto de máxima actualidad |

Los siete pasos añaden 63 ejes de franja, con 67 fragmentos y otros cinco de línea de detención. El contraste con los dos huecos contiguos permite seguir las franjas bajo la sombra. Vehículos y árboles aún ocultan partes de los pasos. Los seis nodos del extracto llevan la etiqueta de pavimento táctil. Su forma y la altura de los catorce rebajes se han estimado. Los dos [pasos de Archivero al sureste](#extremo-de-gregorio-toledo) se obtienen del levantamiento del paseo.

En la isleta se distinguen cuatro sectores oscuros alrededor del césped. Se han representado como parterres de follaje granate. El [primero de los cuatro árboles](https://www.openstreetmap.org/node/11170773684) y los tres nodos siguientes fijan los troncos. El porte de las palmeras, las texturas, las doce luminarias, las zonas verdes de los refugios y las pendientes transversales son interpretaciones. Falta contrastar los taludes, el alumbrado y los obstáculos desde la calle.

### Extremo de Gregorio Toledo

Los pasos altos de [bajada](https://www.openstreetmap.org/node/1709963727) y [subida](https://www.openstreetmap.org/node/4278326029) están a unos 181 m de los pasos de la glorieta de Albahaca. Ambos nodos de OSM indican pavimento táctil. Las dimensiones de las cuatro superficies táctiles se han estimado. En el enlace lateral de Albahaca se interrumpe el bordillo para dejar libre el giro.

El [análisis del tramo alto](../geo/archivero_alto.py) usa tres recortes de 10 cm por píxel del PNOA del IGN. Se conservan los [resultados de los tres vuelos](../core/archivero-alto.json) y el [registro de origen](../geo/north.json). Las diferencias entre vuelos y las zonas en sombra limitan la precisión. La longitud visible de pintura puede ser menor que la real.

| Vuelo | Franjas detectadas en bajada y subida | Fragmentos de discontinuas en las tres alineaciones |
|---|---|---|
| Máxima actualidad | 10 y 10 | 17, 19 y 19 |
| 2021 | 9 y 10 | 21, 19 y 17 |
| 2018 | 10 y 10 | 20, 19 y 19 |

En el vuelo más reciente la línea transversal de bajada comienza 3,34 m antes del nodo y se ven 7,15 m de trazo. La de subida comienza 5,21 m antes del nodo. Se distinguen dos fragmentos de 4,05 y 0,33 m. En 2018 se apreciaban unos 10,33 m seguidos. El dibujo y el agarre de los neumáticos siguen los fragmentos recientes. El paseo cambia de trama hacia arriba. Hay pares de juntas separados aproximadamente 3 m, con unos 6,6 m hasta el siguiente par. El ajuste da periodos de 9,65 y 9,58 m según la dirección de las diagonales.

El tramo añade 30 posiciones de árboles del extracto de OSM a las seis inferiores. Las once jardineras laterales adicionales siguen bandas oscuras del vuelo más reciente. Su función, la vegetación y las plazas ocupadas son interpretaciones. Se han dejado huecos para las paradas [597](https://www.openstreetmap.org/node/12278667898) y [606](https://www.openstreetmap.org/node/12278667899).

### Viviendas junto a la parada 606

![Los ocho volúmenes del simulador con diez patios abiertos, los jardines interiores y el paseo de Archivero](media/archivero-cubiertas.jpg)

En el conjunto de cuatro huellas del extracto, varios vértices ocupaban parte del espacio entre las viviendas y el paseo. El [extractor](../geo/archivero_bloques.py) coteja esas cuatro filas de la tesela 45_10 con ocho partes de [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) del municipio 35017. Conserva los vértices compartidos y diez huecos. La suma de superficies en planta, descontando los patios, es de unos 3.934 m². Los [contornos y plantas](../core/archivero-bloques.json) se aplican juntos cuando coinciden las cuatro huellas originales. El mapa de conducción, las paredes próximas, el horizonte, el sombreado ambiental, el abrigo frente al viento y la colisión usan los mismos contornos.

Los edificios tienen entre una y siete plantas. Se estiman 3,1 m por planta sobre la esquina más alta. Para seis cubiertas se ajustó el desplazamiento entre la planta y la posición aparente del pretil en la imagen. Se encontraron 73 puntos claros aislados con sombra próxima en el vuelo de máxima actualidad. Se representan con pequeños remates de altura supuesta. Las imágenes no identifican los equipos. El contraste de las cubiertas, los balcones, las persianas, los portales, la fábrica de los zócalos y los caminos entre bloques son aproximaciones visuales. Los cuatro parterres de la plaza trasera conservan los polígonos de OSM. Las doce copas añadidas en los jardines interiores se situaron por interpretación visual.

### Pasos y paseo de Archivero

En la calle Archivero Joaquín Blanco Montesdeoca, el [paso 4278326026](https://www.openstreetmap.org/node/4278326026) está en la bajada a la glorieta, en la vía 32879957. El [370347817](https://www.openstreetmap.org/node/370347817) está en la salida, en la 32879977. La escena enlaza los dos pasos con el paseo central. El primer tramo de 32 m de cada recta se prolongó hasta los pasos altos. Junto al anillo se mantienen los tramos 20885 a 20888. Conserva los sentidos de circulación y el itinerario de la 35.

![Planta de los dos pasos, las calzadas y el refugio central de Archivero en el simulador](media/archivero-planta.jpg)

El [extractor](../geo/archivero.py) lee tres recortes del PNOA del IGN a 10 cm por píxel, registrados en [el inventario de la zona](../geo/north.json). En máxima actualidad, 2021 y 2018 se identificaron diez franjas por sentido. La tabla resume las [mediciones de máxima actualidad](../core/archivero.json). La distancia se mide desde el nodo de cada paso hacia atrás, sobre el eje local y hasta el primer borde que alcanza el conductor. Los decimales indican la resolución del ajuste sobre la imagen.

| Calzada | Fragmentos de las diez franjas | Distancia a la línea | Longitud transversal de la línea |
|---|---:|---:|---:|
| Bajada | 12 | 7,26 m | 10,13 m |
| Subida | 10 | 7,04 m | 9,88 m |

En la bajada se conservan una franja corta y dos interrumpidas. En la imagen de 2021 también se interrumpe la línea transversal. Algunas manchas claras de 2018 se unen con el pavimento de la acera. No se convirtieron en franjas adicionales. En la subida se interpretaron tres flechas, dos ángulos y un óvalo. Se aprovecharon 37 fragmentos de pintura de la imagen más reciente sin asignar un límite de velocidad al símbolo.

Junto a la glorieta de Albahaca, las dos familias de juntas diagonales del paseo se repiten cada 3,15 a 3,21 m entre los tres vuelos. El material emplea la orientación, el periodo y la posición de las juntas del recorte más reciente. Los seis árboles de este extremo conservan las posiciones del extracto de OpenStreetMap. Las dos bandas claras con zonas oscuras persistentes se interpretaron como bordes con jardineras. Las especies, las alturas, los rebajes y los dos coches aparcados son aproximaciones. Quedan por comprobar las marcas ocultas, las plazas y los rebajes en la calle.

### Isleta entre Profesor Reina y Albahaca

En el mapa ampliado se dibuja la isleta que enlaza Profesor Reina, Albahaca y las dos calzadas de Archivero Joaquín Blanco Montesdeoca. El anillo de circulación de OpenStreetMap está repartido entre las vías [32879952](https://www.openstreetmap.org/way/32879952), [1327239087](https://www.openstreetmap.org/way/1327239087) y [1327239088](https://www.openstreetmap.org/way/1327239088). En el grafo map-261220 hay veinte tramos. El tramo 20880 sale del nodo 21560 junto al acceso de Profesor Reina.

El [ajuste de la isleta](../geo/profesor_ring.py) parte de los tres recortes del talud. Se buscaron máximos de luminosidad en 720 radios y se ajustó un círculo con una función de pérdida que limita la influencia de valores extremos. El centro obtenido en máxima actualidad queda en 455937,28 y 3109546,24 m de EPSG 4083. Los radios ajustados fueron de 17,348 m en máxima actualidad, 17,349 en 2021 y 17,367 en 2018. El percentil 95 del residuo radial fue de 0,159, 0,170 y 0,145 m, respectivamente. Son residuos de ajuste dentro de las imágenes.

El perfil de contraste a lo largo de la calzada se compara entre vuelos para [recuperar las discontinuas](../core/profesor-ring.json). Se aceptaron 19 intervalos coincidentes en al menos dos imágenes. Quince se dibujan según máxima actualidad y cuatro según 2021. Se rechazó el contorno claro de un coche que cubre parte de la pintura. El ancho de los trazos es aproximado. El eje de la red, entre 19,24 y 23,77 m del centro, se mantiene para seleccionar vías, navegar y calcular cobertura. La [calzada de la escena](../core/profesor-road.ts) y el mapa detallado comparten el contorno, las cuñas, los cuatro triángulos, las nueve diagonales y las tres líneas de cesión.

Para estimar el borde exterior se buscó la primera cresta de contraste dentro de una banda de 25,30 a 26,20 m desde el centro. Se usaron sectores de dos grados en cuatro partes sin accesos. La tabla recoge los radios medianos en metros. El ángulo aumenta desde el este hacia el sur.

| Arco | Sectores con señal en máxima actualidad | Máxima actualidad | 2021 | 2018 |
| --- | ---: | ---: | ---: | ---: |
| −30° a 50° | 34 | 25,75 | 25,80 | 25,75 |
| 100° a 170° | 35 | 25,70 | 25,75 | 25,70 |
| 200° a 240° | 18 | 25,65 | 25,70 | 25,65 |
| 270° a 280° | 5 | 25,85 | 25,90 | 25,85 |

Se distinguieron seis trazos de cesión en Profesor Reina, nueve en Archivero y cuatro en Albahaca. Dos trazos cortos en máxima actualidad se completaron según la posición de 2021. Las conexiones entre arcos y bocas, los anchos de acera y la forma de los triángulos y las cuñas se interpretaron sobre las imágenes.

En la isleta se representan cuatro palmeras y el [poste central](https://www.openstreetmap.org/node/11170775649). Se conserva la torre del tendido al este. El árbol 11170773680 figura en los datos importados y las imágenes históricas. Se omitió de la escena porque en máxima actualidad no se distingue una copa en ese lugar. La especie, las alturas, las seis luminarias y el tratamiento del jardín son estimaciones visuales. Quedan por contrastar la vegetación y las instalaciones sobre el terreno.

### Paso de Albahaca hacia Aulaga

La [extracción de Albahaca](../geo/albahaca_norte.py) usa tres recortes de 1.500 × 1.700 píxeles a 10 cm de PNOA del IGN, con las consultas y las huellas SHA-256 en [el registro de fuentes](../geo/north.json). La referencia es el [nodo 4278326025](https://www.openstreetmap.org/node/4278326025) de la [vía 44886592](https://www.openstreetmap.org/way/44886592). El eje local se orienta hacia la glorieta. El paso se midió en perfiles de brillo longitudinales y transversales. Se detectaron doce franjas y dos barras en máxima actualidad y en 2021. En 2018 solo superaron el filtro las diez franjas centrales y las dos barras.

Se midieron por separado la dirección, los extremos y el área de cuatro bandas en la curva de aproximación. Solo se aislaron con ese procedimiento en máxima actualidad. El resultado se guarda en [las mediciones del paso](../core/albahaca-norte.json). Se representan como pintura. La ortofoto no permite deducir un resalto.

En ambos taludes se usaron [2.574 celdas de un metro](../core/albahaca-talud.json) para distribuir piedras y matas, evitando la calzada y el pie de la torre. Una sombra, la tierra y una roca pueden dar intensidades parecidas. Las celdas orientan la apariencia general y no permiten contar plantas. Las dos calzadas de Archivero tienen un tratamiento propio junto a los pasos. Las aceras llegan a las paradas de la línea 35 y los pasos altos.

### Urbanización Residencial Reina Mercedes

La conexión con Profesor Reina abarca el acceso de doble sentido de la [vía 1301563626](https://www.openstreetmap.org/way/1301563626), el arco de sentido único de la [429074835](https://www.openstreetmap.org/way/429074835) y la isleta ajardinada. El grafo conserva los STOP [12055575429](https://www.openstreetmap.org/node/12055575429) y [4281947784](https://www.openstreetmap.org/node/4281947784), y el [ceda 4281948292](https://www.openstreetmap.org/node/4281948292). El primero se aplica en el sentido inverso de la vía. La posición de los postes, los rótulos del suelo y los radios de giro son aproximaciones para el simulador.

![Isleta y tres pasos en una vista vertical del simulador con lluvia](media/mercedes-planta.jpg)

En los mismos [tres recortes del IGN](../geo/north.json) descritos en el [paso sur de Profesor Reina](#paso-sur-de-profesor-reina) se midieron 21 posibles franjas y dos líneas oblicuas. La [extracción](../geo/mercedes.py) parte de ventanas y direcciones elegidas a mano. Busca el tramo continuo de brillo superior a 155 sobre el perfil central y estima la longitud con un segundo umbral de 151. La [tabla de geometrías](../core/mercedes.json) conserva las lecturas fallidas como valores nulos. La cuadrícula solicitada es de 10 cm. El muestreo interpolado entre píxeles no mejora la resolución de origen. Ortofotos modificadas © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Ventana | Máxima actualidad | 2021 | 2018 |
| --- | ---: | ---: | ---: |
| [Paso del acceso norte](https://www.openstreetmap.org/node/4281948291) | 10 | 9 | 9 |
| [Paso del acceso sur](https://www.openstreetmap.org/node/12055575431) | 5 | 4 | 3 |
| [Paso occidental](https://www.openstreetmap.org/node/4281947785) | 6 | 6 | 5 |
| Líneas oblicuas | 2 | 2 | 1 |

La escena usa las 21 franjas de máxima actualidad. Las líneas miden aproximadamente 7,45 × 0,43 m y 6,50 × 0,44 m. Se mantienen independientes de los dos controles de STOP del grafo. En el tramo 25534 se representan ahora las cuatro bandas restantes de las ocho detectadas en la curva. El zigzag amarillo, la flecha, el cebreado, los rebajes, el borde de piedra y los coches estacionados son interpretaciones del entorno. Quedan por medir sus cotas y su posición actual. Las especies, la altura de las copas y la plantación baja son elecciones gráficas.

![Vista del jardín y de las fachadas desde Profesor Reina](media/mercedes-jardin.jpg)

La [huella 1301563622 de OSM](https://www.openstreetmap.org/way/1301563622) indica una planta. Al superponerla con las partes del municipio 35017 de [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html), transformadas de EPSG 32628 a 4083, aparecen doce partes de una planta, dos de doce y una de trece. El área de la huella es de 920,145 m² y la unión de las quince partes ocupa 920,360 m². El cociente entre la intersección y la unión es del 99,735 %. La coincidencia se refiere al plano. La simulación utiliza 3,10 m por planta y estima balcones, carpinterías, colores y desgaste. Las alturas y los alzados requieren contraste en la calle.

### Paso sur de Profesor Reina

El [paso 480987896](https://www.openstreetmap.org/node/480987896) de la [vía 40014592](https://www.openstreetmap.org/way/40014592) conserva el nodo de OpenStreetMap. Los tres recortes del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) cubren desde E 455990 y N 3109620 hasta E 456150 y N 3109800 en REGCAN95, huso 28. Se solicitaron 1.600 × 1.800 píxeles. La cuadrícula de 10 cm describe el servicio solicitado y no acredita una precisión de 10 cm. [Peticiones y huellas SHA-256](../geo/north.json) · [Medición](../geo/reina_sur.py) · [Resultados](../core/reina-sur.json). Ortofotos modificadas © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). La fecha del vuelo de máxima actualidad queda sin determinar.

La medición recorre 16 posiciones transversales. Sobre los 4,2 m centrales busca el intervalo más largo con mediana de brillo superior a 160 y anchura entre 25 y 82 cm. Para la longitud usa un umbral de 155. Los intervalos de las dos barras están en metros respecto al nodo, en el sentido de avance hacia la plaza.

| Capa | Ventanas con respuesta | Barra sur | Barra norte | Bandas transversales detectadas |
| --- | ---: | --- | --- | ---: |
| Máxima actualidad | 15 | −3,37 a −2,77 | 2,83 a 3,35 | 8 |
| 2021 | 14 | −3,33 a −2,79 | 2,83 a 3,33 | 0 |
| 2018 | 13 | −3,39 a −2,73 | 2,79 a 3,39 | 0 |

De las quince respuestas recientes, catorce miden entre 4,65 y 4,90 m de largo y entre 0,425 y 0,625 m de ancho. Cada una tiene una correspondencia transversal a menos de 20 cm en al menos un vuelo histórico. En el extremo oriental, el perfil a 4,14 m del eje solo resuelve dos trozos de alto contraste de 0,55 y 0,90 m. Se conservó el hueco entre ellos. Las imágenes no permiten atribuirlo a desgaste.

![Planta de la curva, el paso y las dos líneas en JustDrive](media/reina-sur-planta.jpg)

En el lado de la plaza se representan las cuatro bandas de 3,376 a 4,256 m de longitud. Las otras cuatro quedan documentadas en los datos para el siguiente cruce. Las bandas se tratan como pintura, sin inferir un resalto. Los [bordes y el eje](../core/reina-sur.ts) enlazan con los tramos 25535 a 25538. En el paso, los bordes estimados quedan a −10,30 y +4,60 m del eje de tráfico. La trayectoria a pie pasa por el centro de esa anchura y enlaza dos rebajes.

En los dos solares, 2.083 celdas de un metro tienen al menos un 24 % de muestras de brillo inferior a 87. Esa distribución guía el reparto de piedra y matorral en el simulador. La sombra puede producir la misma respuesta. La posición de cada planta, los vehículos aparcados, las farolas y el perfil transversal son aproximaciones pendientes de comprobación en calle.

### La zona de juegos y las aceras de Barranco La Ballena

El [parque infantil 1300774477](https://www.openstreetmap.org/way/1300774477) conserva su perímetro. Se revisó la posición de las cubiertas con los tres [recortes del IGN que incluyen la plaza](../geo/north.json). El [cálculo reproducible](../geo/plaza_play.py) utiliza píxeles de 10 cm en un disco de 6,4 m de radio. Selecciona regiones contiguas de 75 píxeles o más donde el azul supera 73 y aventaja al rojo en más de 18 unidades. Las cifras de la tabla son los centros de las regiones en metros respecto a E 456365,48 y N 3109871,40 de REGCAN95, huso 28. El primer valor crece hacia el este y el segundo hacia el sur.

| Ortofoto | Grupo occidental | Grupo oriental |
| --- | --- | --- |
| Máxima actualidad | −237,190 · 9,967 | −235,406 · 9,894 |
| 2021 | −237,016 · 10,045 | −235,472 · 9,967 |
| 2018 | −237,091 · 9,962 | Sin grupo separado |

El modelo sitúa cada cubierta en el promedio de los dos vuelos en los que se distinguen ambas. La distancia entre los centros pasa de 2,30 a 1,67 m. La precisión numérica del [registro](../core/plaza-play.json) permite repetir el ajuste. Los colores por sí solos no identifican un equipo ni prueban que hubiese un único juego en 2018. La altura, los escalones, la pasarela y el tobogán son interpretaciones.

![Cubiertas azul y turquesa y vista hacia el aparcamiento, con lluvia](media/plaza-juegos.jpg)

Los dos recorridos a pie se apoyan en los extremos exteriores de los pasos cortos. El primero termina a 94 cm del centro del [buzón 13591443828](https://www.openstreetmap.org/node/13591443828). El segundo sigue la acera por fuera del [jardín 1300774478](https://www.openstreetmap.org/way/1300774478). El buzón, los dieciséis grupos de plantas, los puntos de giro de las personas y las rasantes transversales son aproximaciones visuales. Los arbustos no añaden colisiones.

![Vista del buzón y de la acera hacia el paso de entrada](media/plaza-buzon.jpg)

### Dos fachadas en la pendiente de Virgen del Pilar

Los dos frentes que miran hacia el solar proceden de las huellas de **lp-1** que empiezan en las coordenadas locales (46.136,4 m, 10.089,1 m) y (46.172,7 m, 10.032,6 m). Cada polígono tiene 36 vértices. Se conserva la altura de 31 m registrada en la capa, el perímetro y el volumen de colisión.

El [generador](../apps/web/reina.ts) proyecta sobre los lados de 64,05 y 67,68 m los ocho salientes posteriores de cada huella. Los agrupa por parejas para distribuir cuatro ejes de fachada en cada edificio. Las ocho entradas resultantes se escalonan según la altura local del simulador. Entre los umbrales extremos hay 1,866 m de desnivel en un bloque y 0,532 m en el otro. Se comprueban las posiciones del cristal de entrada [en ambos niveles de detalle](../tests/reina.test.ts).

![Fachadas escalonadas y paso de los portales en el modelo de Hoya](media/pilar-portales.jpg)

La posición y el número de accesos son hipótesis visuales. Los huecos, persianas, toldos, soportes, telefonillos y colores son una interpretación. Tampoco se han medido en calle las cotas de los catorce rebajes de este entorno. Su perfil transversal se ajusta al borde de la acera dibujada en cada lado del paso. El acceso corto al aparcamiento tiene 7 cm de diferencia entre las dos semianchuras y la salida, 8 cm. Los [ensayos de contacto](pruebas.md#ruedas-sobre-los-rebajes-de-hoya) comparan con la malla del simulador.

### Cruce de Doctor Julio Barry Rodríguez

La [calle Doctor Julio Barry Rodríguez](https://www.openstreetmap.org/way/159554250) conecta [Virgen del Pilar](https://www.openstreetmap.org/way/231532686) y el [tramo que baja hacia la plaza](https://www.openstreetmap.org/way/1327124568). Los tres figuran con dos carriles y doble sentido en el extracto de © colaboradores de OpenStreetMap. Los pasos [junto a los portales](https://www.openstreetmap.org/node/1716712127) y [en la cuesta](https://www.openstreetmap.org/node/4281948329) figuran sin semáforo y con pavimento táctil. El [STOP 13591443813](https://www.openstreetmap.org/node/13591443813) lleva `direction=backward`. En el orden del camino 159554250 corresponde al descenso hacia el encuentro de las tres vías.

El [extractor](../geo/barry.py) contrasta el PBF con los [tres recortes WMS](../geo/north.json) del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) utilizados en la plaza. Los perfiles se muestrean cada 10 cm. La tabla cuenta las franjas para las que se pudieron medir ambos extremos y los perfiles con una banda clara a la altura de la línea del STOP. Las distancias se miden desde el nodo del STOP, en el sentido de descenso.

| Capa | Portales | Cuesta | Banda en el descenso | Perfiles de bajada | Perfiles opuestos |
|---|---:|---:|---|---:|---:|
| Máxima actualidad | 5 de 9 | 4 de 6 | 3,45 a 3,85 m | 23 de 23 | 0 de 23 |
| 2021 | 9 de 9 | 6 de 6 | 3,45 a 3,95 m | 23 de 23 | 0 de 23 |
| 2018 | 7 de 9 | 6 de 6 | 3,45 a 4,05 m | 23 de 23 | 1 de 23 |

En los dos pasos se usan centro y anchura de las quince franjas en máxima actualidad. Las seis longitudes incompletas se toman de 2021. Junto al paso de la cuesta se distinguen otras dos marcas cortas, a ambos lados de la cebra. En máxima actualidad solo se detectan en 11 y 7 de los 23 perfiles respectivos. Se representan esos fragmentos sin asignarles nuevas obligaciones. El poste, el mobiliario, el desgaste, el desnivel de las aceras y los coches aparcados son aproximaciones.

![La pista y la curva hacia la parada 558 vistas desde arriba en el simulador](media/barry-pista.jpg)

La pista de la plaza conserva once trazos claros. Las separaciones estimadas entre los bordes son 22,3 y 14,8 m. El centro se detecta a 11,1 m. Las posiciones de los once perfiles difieren como máximo en 20 cm entre la capa de máxima actualidad y 2021. Se prolongan las rectas en las zonas tapadas por sombras. La imagen de 2018 apenas ofrece contraste en esa superficie. El muestreo de los solares usa 407 celdas de un metro con manchas oscuras para distribuir roca y matorral. La ortofoto no permite identificar la naturaleza de cada mancha. Quedan por medir en calle la rasante, los portales, la señalización y el estado del pavimento.

### Plaza Barranco La Ballena

En el extremo occidental de Virgen del Pilar, el [pasillo de sentido único](https://www.openstreetmap.org/way/429074833) recorre el [aparcamiento](https://www.openstreetmap.org/way/623585855) frente al [bloque de once plantas](https://www.openstreetmap.org/way/1300774471). En la isleta entre los accesos, la [parada 558](https://www.openstreetmap.org/node/4281948325) tiene marquesina y pavimento táctil según la copia de OpenStreetMap usada en el proyecto. El [buzón](https://www.openstreetmap.org/node/13591443828) está junto al acceso occidental y la [torre de la línea eléctrica](https://www.openstreetmap.org/node/2532314737) queda en la curva de Profesor Reina.

![El bloque, los cuerpos de cubierta y las filas de vehículos en el simulador](media/plaza-bloque.jpg)

El [extractor](../geo/reina_oeste.py) compara tres recortes del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web). Las [peticiones WMS y huellas SHA-256](../geo/north.json) corresponden al rectángulo E 456000 a 456180 y N 3109720 a 3109960 en EPSG 4083. La cuadrícula solicitada tiene 1.800 × 2.400 píxeles. La separación de 10 cm entre muestras no mide la precisión de la cartografía. Máxima actualidad identifica una capa del servicio, sin asignarle una fecha de vuelo.

| Capa | Franjas de entrada y salida | Extremos de la barra de salida, en metros respecto al paso | Perfiles con contraste en Virgen del Pilar | En Profesor Reina |
|---|---|---|---|---|
| Máxima actualidad | 4 y 4 | −3,55 a −2,95 | 10 de 14 | 17 de 19 |
| 2021 | 4 y 4 | −3,55 a −2,95 | 10 de 14 | 13 de 19 |
| 2018 | 3 y 3 | −3,55 a −2,75 | 9 de 14 | 17 de 19 |

La [medición](../core/reina-oeste.json) separa los dos pasos del aparcamiento del paso más ancho situado junto a los juegos. En máxima actualidad, las franjas de entrada miden 4,10 m a lo largo de la marcha y las de salida entre 4,00 y 4,20 m. En 2018 el detector pierde franjas y extremos. No se puede deducir un repintado a partir de esas ausencias. El eje se ha suavizado entre muestras, también donde la pintura no se distingue.

Las cuatro zonas de cubierta usan medianas de color del vuelo de máxima actualidad. Los cinco cuerpos de acceso siguen las plantas de los elementos 1300774472 a 1300774476. Se han estimado 3,10 m por planta, la carpintería, la posición de las ventanas, los bancos, las farolas y el diseño de la parada. Los cuatro recintos de parque y jardines siguen las vías 552400949 y 1300774478 a 1300774480. Las especies, las alturas, los huecos de aparcamiento y la ocupación de los coches son aproximaciones. El giro interior del simulador se adelanta respecto al eje del mapa para dejar sitio a las carrocerías largas. Queda por comprobar en la calle el radio útil, el borde bajo los coches y el significado actual de la barra de salida.

### El parque entre Profesor Reina y Virgen del Pilar

La [vista del conjunto](media/reina-parque.jpg) mira desde Pablo Rada hacia el oeste. La calle que se separa a la izquierda es [Profesor Reina](https://www.openstreetmap.org/way/40014592). El [ramal de sentido único](https://www.openstreetmap.org/way/1300774483) rodea la punta del jardín y desemboca en ella.

El [extractor](../geo/profesor_reina.py) compara cinco vías y cinco controles con el PBF del proyecto. Corrige una referencia anterior a un paso en el segmento 224658. Su extremo es el [ceda 13591443814](https://www.openstreetmap.org/node/13591443814). El [paso junto al parque](https://www.openstreetmap.org/node/480987686) enlaza 224672 y 224673. El [paso oblicuo](https://www.openstreetmap.org/node/12048176780) enlaza 25542 y 25543.

Se han reutilizado los tres recortes de [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de Pablo Rada. Las [peticiones y sumas de comprobación](../geo/north.json) y los [perfiles obtenidos](../core/profesor-reina.json) permiten repetir la lectura. Cada píxel ocupa 10 cm en la cuadrícula EPSG 4083. Las distancias locales parten de E 456365,48 m y N 3109871,40 m, con x positiva al este y z positiva al sur. Las longitudes de los pasos se miden en el sentido de marcha.

| Ortofoto | Paso en Virgen del Pilar | Paso en Profesor Reina | Barra del STOP del ramal, z | Discontinua del ceda, x |
|---|---|---|---|---|
| Máxima actualidad | 12 franjas, 4,00 m | 12 franjas, 4,15 m | 9,00 a 9,40 m | −177,08 a −176,68 m |
| 2021 | 12 franjas, 4,20 m | Sin lectura | 8,40 a 9,00 m | −183,48 a −183,08 m |
| 2018 | 12 franjas, 4,20 m | Sin lectura | Sin lectura | −183,48 a −182,88 m |

Los centros de la discontinua de 2021 y de máxima actualidad difieren en 6,40 m. Se conserva el nodo del grafo y se sitúa la línea según la imagen más reciente. Faltan una comprobación en calle y una fecha para el cambio. En la calzada oblicua se interrumpe el eje al llegar a la cebra. En Virgen del Pilar, tres franjas del último vuelo usan la mediana de las otras nueve por falta de extremos fiables. Una lectura fallida en las imágenes antiguas deja abierta la existencia de la marca en esa fecha.

![Dos turismos esperan en el paso de Profesor Reina en el simulador](media/reina-paso.jpg)

El [STOP del ramal](https://www.openstreetmap.org/node/12048176783) tiene barra reconocible. Para el [STOP de la incorporación](https://www.openstreetmap.org/node/480987929) se emplea el control del grafo sin dibujar una barra sin respaldo. La señal vertical, las trayectorias y los bordillos se han ajustado visualmente.

El [parque infantil](https://www.openstreetmap.org/way/1300774477) y el [jardín](https://www.openstreetmap.org/way/552401411) conservan sus contornos. Se mantienen los volúmenes del mapa para cinco bloques altos. La distribución de ventanas, toldos, persianas y balcones es una interpretación para el simulador. También son aproximaciones los juegos, bancos, seis farolas, la selección de palmeras para 21 árboles, los once coches aparcados, los acabados del suelo y los desniveles de los rebajes. No se ha hecho una inspección presencial.

### Pablo Rada y el aparcamiento oeste

En el extremo occidental de la pista, [Pablo Rada](https://www.openstreetmap.org/way/394228320) desemboca en [Virgen del Pilar](https://www.openstreetmap.org/way/1300774484). El [extractor](../geo/pablo_rada.py) verifica en el PBF del proyecto el límite etiquetado de 40 km/h, el [STOP en sentido de avance](https://www.openstreetmap.org/node/13591443816) y el polígono del [aparcamiento](https://www.openstreetmap.org/way/552402436). Se mantuvo la conectividad del grafo. En el modelo detallado se cubren los últimos 91,8 m del enlace 160790, el 160791 y la calzada hasta el extremo oeste de 224660.

![Bordes, paso de peatones y las dos bocas de aparcamiento en el simulador](media/rada-planta.jpg)

Se usaron los [servicios del PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de máxima actualidad y de los vuelos de 2021 y 2018. Las [peticiones y sumas SHA-256](../geo/north.json) corresponden a tres imágenes de 2.000 × 2.600 píxeles en EPSG 4083. Los 10 cm por píxel corresponden a la cuadrícula solicitada. La resolución efectiva del vuelo y el error de posición pueden ser distintos. Las medidas siguientes son metros sobre el eje local positivo hacia el sur, con origen en E 456.365,48 y N 3.109.871,40.

| Capa | Franja clara en Pablo Rada | Franja en la salida del aparcamiento | Perfiles de acera oeste | Residuo horizontal máximo del ajuste |
|---|---:|---:|---:|---:|
| Máxima actualidad | −13,40 a −13,00 | −16,40 a −16,00 | 8 | 0,218 m |
| 2021 | −13,60 a −13,00 | −16,40 a −15,80 | 8 | 0,182 m |
| 2018 | −13,60 a −12,80 | −16,40 a −15,80 | 6 | 0,202 m |

Los dos intervalos se obtienen a partir de la mediana del brillo en sendas tiras longitudinales. Para la acera se toma la mediana en franjas de 90 cm y se evita la boca norte. El residuo describe la dispersión de los perfiles respecto de una recta en la misma imagen. La barra del juego usa el centro de la primera franja de máxima actualidad, a −13,20 m. El nodo del grafo queda a −14,232 m. La inscripción, las puntas del rayado, los vados y las curvas que enlazan aceras se dibujaron interpretando las imágenes. El acceso al aparcamiento no tiene ruta de tráfico propia.

La [línea eléctrica 246155242](https://www.openstreetmap.org/way/246155242) aporta seis posiciones consecutivas de apoyos. Se reconoce la [base más cercana](https://www.openstreetmap.org/node/2532314734) al sur de la calzada, a unos 162 m al oeste y 17 m al sur del origen. El reticulado, el número de cables, la altura y la flecha son estimaciones visuales. También son aproximados la senda en la ladera, las especies de los árboles, la ocupación de las plazas, la iluminación y los alzados. El cambio entre el terreno detallado y el fondo de isla sigue siendo visible desde arriba.

![Acceso y luz nocturna en una captura del simulador bajo lluvia](media/rada-noche.jpg)

### Paso oeste de Virgen del Pilar

La [calle Virgen del Pilar](https://www.openstreetmap.org/way/1300774484) llega desde el oeste al cruce con Diego Betancor Suárez. El tramo entre el ramal norte y la entrada de la miniglorieta suma unos 87,5 m de eje sobre los segmentos 224661 a 224665. En la copia local de OpenStreetMap figuran dos sentidos, dos carriles y 40 km/h. El [paso sin semáforo](https://www.openstreetmap.org/node/12047756771) y el [ceda en sentido de avance de la vía](https://www.openstreetmap.org/node/13591443817) conservan sus identificadores.

![Planta de la simulación con el paso, la pista y el aparcamiento de Virgen del Pilar](media/pilar-oeste.jpg)

Las [tres ortofotos del PNOA](../geo/north.json) comparten una cuadrícula de 0,10 m por píxel. El [extractor](../geo/pilar_west.py) busca franjas claras en la mediana de una tira de 2,90 m y mide después la extensión de cada banda. La tabla usa las medianas de los bordes en [las doce bandas de cada vuelo](../core/pilar-west.json). Las abscisas crecen hacia el este desde E 456.365,48 m y N 3.109.871,40 m, en EPSG 4083.

| Capa | Borde oeste | Borde este | Anchura aparente |
|---|---:|---:|---:|
| Máxima actualidad | −100,08 m | −96,08 m | 4,00 m |
| 2021 | −101,48 m | −96,43 m | 5,05 m |
| 2018 | −101,68 m | −96,28 m | 5,40 m |

El juego usa las bandas de máxima actualidad. Diez miden 4,00 m y las dos del extremo norte miden 4,20 m. El centro de las medianas queda 46 cm al este del nodo del grafo. El peatón sigue ese centro y los vehículos descuentan la posición de la línea desde el nodo de su sentido. La línea oeste ocupa de −102,48 a −102,08 m. Un coche tapa la otra y se estima un retranqueo de 1,60 m desde la pintura. La variación entre vuelos incluye las diferencias de toma, oclusión y detección. La resolución de muestreo limita la precisión.

![Vista del modelo desde la calzada hacia las palmeras y la pista](media/pilar-pista.jpg)

Se detectaron diez separadores al norte y seis al sur. Se interpolaron otros tres entre los del norte donde hay coches. La flecha, el triángulo, la bicicleta, los chevrones y el contorno ovalado siguen el dibujo visible. La cifra del óvalo queda sin reproducir por falta de lectura fiable. Los nodos de arbolado 11188997303 y 11188997304 completan la fila de palmeras. El cerramiento sigue la esquina del [muro 1302934271](https://www.openstreetmap.org/way/1302934271). La cubierta pequeña se trazó a vista desde arriba. Alturas, red, acabados, vados, iluminación, matorral y ocupación del aparcamiento son interpretaciones para la escena. En la esquina de [Pablo Rada](https://www.openstreetmap.org/way/394228320) se distingue la cabecera rayada de la acera que se curva hacia el norte. La línea de detención corresponde al [STOP](https://www.openstreetmap.org/node/13591443816) del ramal entrante. El encaje de los últimos metros de esta calle y del extremo oeste con la vía genérica es aproximado. Falta contrastar los giros y el acerado fuera del recorte.

### Cubiertas de Diego y edificio triangular de Virgen del Pilar

Al oeste de la miniglorieta, el [contorno de OpenStreetMap](https://www.openstreetmap.org/way/1482038866) tiene catorce vértices. En la copia local figura como `building=ruins`. La capa de alturas le atribuye una planta. En los tres vuelos del PNOA se distingue una superficie gris triangular con tres lados claros y salientes más bajos. En la simulación se han retirado los balcones, puertas y ventanas de viviendas que se repetían antes en esta pieza. Su uso y estado actual siguen sin comprobar.

![El edificio triangular y el murete en una vista elevada de la simulación](media/pilar-triangulo.jpg)

El [extractor](../geo/diego_roofs.py) busca la banda clara entre 1,20 m a cada lado de las tres rectas que unen los vértices 0, 1 y 9. En cada recta descarta un metro por extremo y toma perfiles cada 25 cm. El ancho aparente corresponde a la zona que supera la mitad del contraste entre el máximo de la mediana y la cubierta interior.

| Lado | Longitud del segmento | Ancho en máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|---:|
| Norte | 26,30 m | 40,0 cm | 42,5 cm | 52,5 cm |
| Este | 32,14 m | 42,5 cm | 45,0 cm | 40,0 cm |
| Oeste | 35,66 m | 37,5 cm | 112,5 cm | Sin cierre |

En el lado oeste la pared clara ensancha el perfil de 2021 y lo deja abierto en 2018. El [modelo](../apps/web/diego-roofs.ts) usa los tres perfiles de máxima actualidad. Son anchos en planta afectados por la perspectiva del vuelo y por el muestreo. La altura del remate, el acabado de los muros, los tres pequeños resaltes y la distribución de los matorrales son interpretaciones.

![Cubiertas escalonadas de los bloques de Diego en el simulador](media/diego-cubiertas.jpg)

En total se identificaron [30 cubiertas](../core/diego-roofs.json) por coincidencia del contorno completo, 21 de la red OSM y 9 de la capa catastral. Se usaron nueve recortes de [diego-palmas, diego-giro y diego-norte](../geo/north.json) de máxima actualidad, 2021 y 2018. Cada vuelo aporta 33.387 muestras sobre una rejilla de 40 cm, con un retranqueo interior de 1,35 m. Se exigieron al menos 60 posiciones útiles y cobertura del 80 % de la rejilla interior. Se descartaron medianas muy oscuras. El tono combina el 70 % de la mediana RGB reciente y el 15 % de cada vuelo histórico. La exposición, los cambios de material y las sombras siguen influyendo en el resultado. Se mantienen los volúmenes de la red y se conservan las cubiertas genéricas si cambia un vértice.

```sh
.venv/bin/python geo/diego_roofs.py --check
node --import tsx --test tests/diego-roofs.test.ts
node tools/park-front.mjs --saramago diegoPilarTriangle diegoPilarCopings diegoPilarRoofs
```

### Miniglorieta de Virgen del Pilar

En el extracto de © colaboradores de OpenStreetMap, el [nodo 480987700](https://www.openstreetmap.org/node/480987700) une [Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455), [Virgen del Pilar](https://www.openstreetmap.org/way/1300774484) y [Guillermo Santana Rivero](https://www.openstreetmap.org/way/190433498). Los tres ejes constan como bidireccionales, asfaltados y limitados a 40 km/h. Al sur confluyen dos accesos distintos. [Donante Altruista](https://www.openstreetmap.org/way/158895469) es de sentido único y tiene [STOP antes de Diego](https://www.openstreetmap.org/node/12047756777). Más al norte, el [pasillo del aparcamiento](https://www.openstreetmap.org/way/429074824) admite ambos sentidos en el extracto.

![Planta de la miniglorieta simulada con el parque al norte y la calle de Donante Altruista al sur](media/pilar-planta.jpg)

Se usaron los [tres recortes diego-palmas](../geo/north.json) del [PNOA del IGN y el CNIG](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad). En cada uno, el [extractor](../geo/pilar.py) busca la banda clara cada grado y ajusta una circunferencia. Conserva los puntos que se apartan menos de 9 cm del ajuste final. Los centros se expresan al este y al sur de E 456365,48 y N 3109871,40 m, EPSG 4083.

| Capa | Este y sur en m | Radio al centro de la banda | Ancho aparente | Puntos | Dispersión radial | Radios blancos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Máxima actualidad | 0,001 y 0,111 | 3,420 m | 30,3 cm | 264 | 3,5 cm | 8 |
| 2021 | 0,155 y 0,200 | 3,377 m | 28,2 cm | 222 | 4,7 cm | 16 |
| 2018 | 0,154 y 0,177 | 3,389 m | 29,3 cm | 257 | 4,3 cm | 16 |

La dispersión describe el ajuste dentro de cada imagen. La resolución de los recortes es de 10 cm por píxel y la exactitud absoluta de las marcas queda sin comprobar. El modelo conserva la conexión del grafo y coloca el disco a 78 cm del nodo, en el centro obtenido de máxima actualidad. Usa los ocho radios de esa capa. En los ejes se detectaron 19 máximos al sur, ocho al oeste y siete al este. El trazado detallado termina antes que algunos de esos puntos.

Los bordes de acera, las flechas, las bicicletas, los separadores, las letras y las líneas de cesión se interpretaron a mano. La fila discontinua sur usa también la referencia de 2021 por la sombra y un coche en la otra toma. Se dejaron vacíos los dos óvalos porque la cifra no se distingue con seguridad. El poste del STOP se apoya en el extremo de la isleta para que el tronco no tape la señal al salir. Esta posición, las otras señales, las luces, los coches aparcados y las alturas son aproximaciones. La posición de las copas del parque se revisó al ampliar el paseo. Queda por contrastar el perfil del parque y la situación de los portales sobre el terreno.

### Curvas detrás del edificio de Donante

El [extractor](../geo/donante.py) lee del PBF local de © colaboradores de OpenStreetMap cuatro nodos consecutivos por pasillo. El último punto de cada serie fija la dirección hacia la salida. Los dos pasillos están etiquetados como vías de servicio de aparcamiento con doble sentido. La [tabla de puntos](../core/donante.json) conserva los identificadores, las coordenadas locales en metros y el error máximo al redondear a la malla de un decímetro del mapa.

| Pasillo | Aristas de la simulación | Nodos en orden hacia la salida | Redondeo máximo |
| --- | --- | --- | ---: |
| [Oeste, hacia Diego](https://www.openstreetmap.org/way/429074824) | 188708 a 188710 | 12063434596, 4281948311, 4281948309 y 4281948323 | 6,5 cm |
| [Este, hacia Guillermo](https://www.openstreetmap.org/way/158895458) | 56628 a 56630 | 1710195332, 1710195089, 1710195389 y 1710195448 | 6,1 cm |

La transformación de WGS 84 a REGCAN95 / UTM 28N usa EPSG 4083. Tras redondear, se resta 456365,48 m a la coordenada este y se resta el norte a 3109871,40 m. Estas diferencias coinciden con el sistema de la miniglorieta. El redondeo solo mide el cambio de representación digital. No acota el error de la posición en la calle.

El [firme](../core/donante.ts) enlaza ambos extremos con las secciones ya dibujadas al lado del bloque. El ancho de 3,90 m, los radios de giro de 5,60 m y el reparto de la pendiente entre la calzada y el talud son ajustes del simulador. Falta determinar los remates de acera, los accesos a los portales, la forma de los bordes interiores y las cotas reales. Se mantienen los recuentos de divisiones de plaza de la revisión anterior.

### Aparcamientos de Donante Altruista

Hay dos salidas distintas hacia Diego Betancor Suárez y otra que desemboca en Guillermo Santana Rivero. En el extracto local de © colaboradores de OpenStreetMap, el [pasillo oriental](https://www.openstreetmap.org/way/158895458) está etiquetado como vía de aparcamiento de doble sentido. Llega al [nodo 1710195272](https://www.openstreetmap.org/node/1710195272) de [Guillermo Santana Rivero](https://www.openstreetmap.org/way/190433498). El vehículo del jugador puede recorrer el pasillo. El tráfico simulado que sale por él gira hacia la derecha.

![Planta de la simulación con la miniglorieta, el parque, el edificio entre las filas y los accesos a Diego](media/donante-plazas.jpg)

El [análisis de las tres ortofotos](../geo/donante.py) usa las mismas referencias y resolución que la miniglorieta. El [resultado guardado](../core/donante.json) separa las posiciones detectadas en máxima actualidad de las que se completan por repetición. La dispersión se calcula sobre los centros detectados respecto a la pauta de cada fila.

| Fila | Centros detectados | Separación ajustada | Dispersión | Interpolados | Situados a mano |
| --- | ---: | ---: | ---: | ---: | ---: |
| Larga, junto al pasillo | 29 | 2,497 m | 1,7 cm | 1 | 2 |
| Lado de Guillermo | 10 | 2,484 m | 1,9 cm | 3 | 0 |
| Lado de Donante | 4 | 2,507 m | 0,8 cm | 1 | 0 |

Las 50 marcas en T delimitan tramos de varias filas. La tabla cuenta marcas, sin deducir el número de plazas. El ajuste interno tampoco da la exactitud geográfica. Al buscar en las mismas franjas de 2021 aparecieron tres, cero y cuatro candidatos y en 2018, cero, cero y cuatro, antes del filtro de residuos. No se han usado para colocar las marcas actuales ni se ha deducido la fecha en que se pintaron.

![Vista del pasillo en el simulador, con el paseo de las pérgolas al otro lado de Guillermo](media/donante-pasillo.jpg)

La longitud de los trazos, los bordes, las farolas, los alcorques y los coches son aproximados. En la parte en sombra junto al edificio se representan coches sin prolongar las filas de pintura fuera de la zona identificada. La presencia de un coche aparcado cerca del STOP condiciona la [visibilidad hacia Diego](pruebas.md#apoyo-y-tráfico-en-donante-altruista). Faltan la comprobación en calle y las alturas independientes de las aceras.

![Incorporación desde el aparcamiento hacia Guillermo con lluvia de noche, en el simulador](media/donante-incorporacion.jpg)

### El parque de Guillermo Santana Rivero

![Paseo, pérgolas y arbolado reconstruidos en el borde del parque](media/pilar-pergolas.jpg)

Se usó la misma referencia local de la [miniglorieta](#miniglorieta-de-virgen-del-pilar). El [extractor](../geo/pilar.py) toma 57 perfiles transversales por imagen, a intervalos de un metro de este entre 25 y 81 m. Busca dos cambios opuestos de luminosidad separados entre 1,06 y 1,75 m, descarta cortes con poca separación tonal y vuelve a ajustar una recta sin los centros alejados más de 22 cm. Las medidas son del tramo claro que cruza el jardín.

| Capa del PNOA | Perfiles retenidos | Ancho mediano | Dispersión transversal | Bandas del rellano detectadas |
|---|---:|---:|---:|---:|
| Máxima actualidad | 40 | 1,275 m | 4,4 cm | 5 |
| 2021 | 41 | 1,250 m | 4,8 cm | 3 |
| 2018 | 14 | 1,325 m | 6,5 cm | 3 |

En el [modelo](../apps/web/pilar-park.ts) el centro sigue la recta sur = −7,439 − 0,366 × este en metros. La primera versión prolongaba el paseo medio metro después del último perfil del recorte. El recorte adyacente permite seguirlo hasta la senda de tierra. Los cinco mínimos de luminosidad de la superficie triangular se encuentran a 0,350, 1,625, 2,825, 4,100 y 5,325 m desde la referencia del extractor. Se interpretan como juntas de gradas descendentes. El patrón se buscó en cinco ventanas con una separación inicial de 1,24 m. La dispersión de la tabla mide el ajuste de cada ortofoto. Los recortes son de 10 cm por píxel y no se han medido alturas en campo.

En el primer recorte del paseo se ven tres rectángulos repetidos que se aprecian en las tres tomas. Se interpretan como pérgolas de cuatro vanos. Se trazaron a mano los centros, el contorno del pavimento y 26 copas adicionales. Dieciocho árboles se representan como palmeras en su posición del extracto de OpenStreetMap y otras cuatro palmeras se situaron a mano en el entorno de la miniglorieta. El número de lamas, los bancos, los materiales, las alturas, las especies y la distribución de arbustos son aproximaciones. El tratamiento detallado del parque termina dentro del barrio y no cubre toda la avenida.

El [visor local del parque](ingenieria.md#comparar-la-geometría-con-tres-vuelos) permite alternar las ortofotos de 2018, 2021 y máxima actualidad con las lamas y los apoyos que genera el motor. Los perfiles de la senda y del paseo se pueden consultar por vuelo.

### Continuación oriental del parque de Guillermo

![Paseo y cuarta pérgola desde el extremo oriental](media/guillermo-paseo-43.jpg)

Se añadió la franja al este de Virgen del Pilar. Los [tres recortes del IGN](../geo/north.json) cubren de 456425 a 456645 m E y de 3109790 a 3110010 m N en REGCAN95, UTM 28N. Cada recorte tiene 2.200 × 2.200 píxeles. La resolución de descarga de 10 cm/píxel difiere de la precisión de la posición en el terreno. Se usaron las capas de 2018, 2021 y [máxima actualidad del PNOA](https://pnoa.ign.es/pnoa-imagen/ortofotos-pnoa-maxima-actualidad).

El [extractor](../geo/guillermo.py) busca la forma de la tercera cubierta en un entorno de ±1,2 m alrededor del centro estimado para la cuarta. La correlación normalizada se calcula dentro de cada vuelo. Se tomó la mediana de los tres centros. Las coordenadas de la tabla son metros **al este y al sur** del origen de la miniglorieta. Las dos últimas columnas describen el pavimento claro perpendicular al eje de la cubierta, girado 0,624 radianes en planta.

| Capa | Centro E / S | Correlación | Perfiles de senda | Pares del paseo | Bordes medianos en m |
|---|---:|---:|---:|---:|---:|
| Máxima actualidad | 85,5 / 39,3 | 0,578 | 7 | 16 | 4,40 y 9,06 |
| 2021 | 85,5 / 39,4 | 0,552 | 6 | 22 | 4,36 y 9,13 |
| 2018 | 85,5 / 39,4 | 0,482 | 2 | 23 | 4,40 y 9,18 |

Se mantuvo la recta previa de las losas. Solo se aceptaron centros a menos de 22 cm de esa recta. El [último perfil](../core/guillermo.json) llega a 91,439 m al este y enlaza con la senda de tierra. En el paseo se aplicaron los bordes de la capa más reciente y se ajustó el encuentro con el bordillo de Donante. Se añadieron tres alcorques y dos palmeras al entorno de la palmera [11188997287](https://www.openstreetmap.org/node/11188997287). La posición de los árboles extra, el camino bajo las copas, los dos grupos de piedras y los acabados son interpretaciones.

![Trazado de los dos caminos y el paseo junto a Donante](media/guillermo-parque-43.jpg)

Las cuatro pérgolas tienen seis apoyos cada una, con colisión. Se regeneró el atlas de luz al ampliar el arbolado. Se comprobaron los apoyos, gradas, acera, losas y rebordes sobre la malla de juego. Los 1.856 puntos en alta de día, 1.856 en alta con lluvia nocturna y 1.850 en baja quedaron cubiertos. La mayor diferencia vertical respecto a la superficie prevista de losas fue de 2,88 mm y en el bordillo de 0,54 mm. Esto comprueba el ensamblaje del modelo. Las cotas físicas, la identificación de las cubiertas y el resto de la avenida siguen pendientes de verificación.

### Paso de Guillermo Santana Rivero y extremo oriental del paseo

![Aproximación al paso de Guillermo desde las pérgolas](media/guillermo-paso-47.jpg)

Se prolongó el paseo desde la cuarta cubierta hasta unos 11,5 m después del [nodo 480987712](https://www.openstreetmap.org/node/480987712). La nueva transición recoge el ancho del tramo que queda antes del acceso al aparcamiento. El asfalto, la traza de rodadura, la pintura, las aceras, los alcorques y las dos franjas táctiles comparten el relieve.

La medición utiliza las tres ortofotos de Guillermo del [manifiesto del IGN](../geo/north.json) y el mismo sistema local del parque. Se proyecta el punto de la red sobre un eje orientado 0,624 radianes desde el este hacia el sur. La estación cero corresponde a 456472,10 m E y 3109800,20 m N en REGCAN95, UTM 28N. Las cifras siguientes son lecturas de imagen, sujetas al tamaño del píxel original, el contraste y los desplazamientos entre vuelos.

| Ortofoto | Franjas con los dos bordes legibles | Centro de la línea hacia el este | Centro de la línea hacia el oeste |
|---|---:|---:|---:|
| Máxima actualidad | 7 | −4,096 m | +4,366 m |
| 2021 | 7 | −3,529 m | +3,993 m |
| 2018 | 6 | −3,510 m | +4,019 m |

El [extractor](../geo/guillermo.py) mide primero el perfil transversal y después estima los dos extremos de cada franja mediante cortes longitudinales. En 2018 la última franja se confunde con el borde del pavimento. El modelo conserva únicamente la pintura de máxima actualidad. Las siete franjas miden entre 4,01 y 4,12 m de largo y entre 46 y 56 cm de ancho. Las dos líneas de detención se obtienen de cinco perfiles por lado. No se han promediado las marcas antiguas con las recientes.

![Planta de la reconstrucción en el simulador](media/guillermo-planta-47.jpg)

El [trazado](../core/guillermo.ts) conserva el nodo de navegación. La persona cruza por el centro de la pintura, los coches esperan con el morro detrás de la línea y los neumáticos encuentran una superficie distinta sobre las marcas y los dos rebajes. Se suavizó el muestreo transversal del modelo de elevaciones de 5 m para separar la caída del talud del bombeo de la calzada. Los bordillos intermedios, la profundidad de los rebajes, el estrechamiento final, la luminaria y las alturas de palmeras siguen siendo aproximaciones. Falta levantamiento a pie de calle.

### Acceso al aparcamiento de Guillermo Santana Rivero

El tramo detallado al este del [paso peatonal](#paso-de-guillermo-santana-rivero-y-extremo-oriental-del-paseo) llega a 32,53 m del nodo 76579, siguiendo los dos segmentos del grafo. Antes terminaba a los 11,5 m. La reconstrucción incluye el borde del parque, la salida a la avenida y la isleta junto a la calle paralela. Se conservan las cinco posiciones del arbolado de OpenStreetMap. Las copas de las palmeras proyectan sombra y los troncos tienen colisión.

| Antes de prolongar la acera | Vista actual hacia el paso |
|---|---|
| ![Árboles y borde genérico](media/guillermo-antes-49.jpg) | ![Palmeras y nuevo eje de Guillermo](media/guillermo-palmeras-49.jpg) |

En los recortes de [máxima actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4083&BBOX=456450,3109720,456590,3109830&WIDTH=1400&HEIGHT=1100&FORMAT=image/jpeg), [2021](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2021&STYLES=&CRS=EPSG:4083&BBOX=456450,3109720,456590,3109830&WIDTH=1400&HEIGHT=1100&FORMAT=image/jpeg) y [2018](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=PNOA2018&STYLES=&CRS=EPSG:4083&BBOX=456450,3109720,456590,3109830&WIDTH=1400&HEIGHT=1100&FORMAT=image/jpeg) del PNOA, © Sistema Cartográfico Nacional, IGN, se compararon cortes transversales cada dos metros. El [extractor](../geo/guillermo_access.py) conservó 14, 16 y 16 perfiles del bordillo con suficiente contraste, respectivamente. Las medidas son estimaciones sobre la ortofoto a 10 cm por píxel. La precisión de los números guardados sirve para reproducir los cálculos.

![Vista superior del modelo en el juego](media/guillermo-acceso-49.jpg)

El eje era continuo en los dos vuelos históricos. En el más reciente, ocho huecos se distinguen al variar el umbral de luminosidad. El cuarto queda parcialmente oculto y se interpola entre sus vecinos. En el [visor local](ingenieria.md#comparar-la-geometría-con-tres-vuelos), los puntos naranjas identifican ese par de extremos. La barra del acceso mide aproximadamente 5,15 m por 40 cm. La misma geometría define las marcas del mapa, la escena y la adherencia por rueda.

![Salida en dirección a la curva de la avenida con lluvia y faros](media/guillermo-salida-49.jpg)

Quedan por contrastar la forma de la isleta bajo las copas, la posición del poste del STOP, el perfil transversal, la altura de los árboles y la acera exterior de la curva. La intervención posterior detalla dos pasos, los rebajes y las primeras filas de plazas.

### Pasillos del aparcamiento de Guillermo Santana Rivero

Los dos pasillos en curva tienen pasos independientes. Desde la calle se ve primero el paso de cinco bandas. El interior tiene cuatro. En la vista anterior ambos tenían la misma anchura y faltaban las dos líneas transversales.

| Antes | Con las plazas y el paso entre las dos filas |
|---|---|
| ![Terreno y pasos sin las líneas de detención](media/guillermo-pasillos-antes-50.jpg) | ![Dos filas curvas de vehículos a ambos lados de la conexión](media/guillermo-pasillos-50.jpg) |

El [análisis de la ortofoto](../geo/guillermo_parking.py) reutiliza los [tres recortes del acceso](#acceso-al-aparcamiento-de-guillermo-santana-rivero) de PNOA, © Sistema Cartográfico Nacional, IGN, CC BY 4.0. Se conservan los nodos 12047756773 y 12047756772 de OpenStreetMap. En el vuelo más reciente, con 10 cm por píxel, la lectura en ejes propios separa los dos pasos del giro de la calle. Las franjas siguen siendo distinguibles al mover el umbral de gris de 160 a 180. La primera del interior se funde con la línea del borde. Su anchura se estima con la mediana de las otras tres. Las zonas claras de 2021 y 2018 no permiten repetir el recuento.

| Pasillo | Longitud de las bandas | Anchura | Línea transversal | Distancia de la línea al nodo por el eje local |
|---|---|---|---|---|
| Exterior | 3,05 a 3,15 m | 0,53 a 0,58 m | 4,53 × 0,48 m | 3,34 m |
| Interior | 2,95 a 3,13 m | 0,48 a 0,53 m | 3,28 × 0,40 m | 4,20 m |

![Vista cenital de los pasos y el borde posterior de las plazas](media/guillermo-plazas-50.jpg)

La [geometría](../core/guillermo-parking.ts) une los cuatro cortes a los tramos de 3,90 m. El paso entre ambas filas sigue la pendiente del terreno. La sombra impide distinguir si hay peldaños. Las 20 plazas en dos arcos de 9 y 11 se interpolan entre los extremos visibles. La ocupación de 14 plazas es ilustrativa. El separador de 24 cm de anchura y 13,5 cm de altura es una estimación. Queda por contrastar el desnivel, los extremos ocultos, el resto del aparcamiento y la fachada curva. Los [ensayos de paso y apoyo](pruebas.md#pasos-y-bordillos-del-aparcamiento-de-guillermo) comprueban la correspondencia dentro del simulador.

[Vista con lluvia de noche](media/guillermo-pasillos-lluvia-50.jpg). Para repetir la lectura y las cuatro cámaras con el servidor local de Vite en marcha se usan los siguientes comandos. Los recortes deben estar presentes en la caché geográfica.

```sh
.venv/bin/python geo/guillermo_parking.py --check
node tools/park-front.mjs --saramago --jpeg diegoPilarPasillosPlan diegoPilarPasilloInterior diegoPilarPasilloExterior diegoPilarPasilloCruce
```

### Dos pasos con un recorrido continuo

En el [aparcamiento de Guillermo Santana Rivero](#pasillos-del-aparcamiento-de-guillermo-santana-rivero), una persona cruza por las cinco bandas, recorre la conexión entre los coches y comprueba el tráfico de nuevo antes de pisar el segundo paso. También hace el recorrido inverso. Los dos ejes son oblicuos entre sí. Para alcanzar el centro del segundo paso, la trayectoria gira al abandonar el primero y vuelve a girar al entrar en el segundo.

| Desde la isleta | Hacia la fachada |
|---|---|
| ![Paso exterior con el peatón a mitad de camino](media/guillermo-exterior-51.jpg) | ![Paso interior con el nuevo rebaje frente a la fachada curva](media/guillermo-interior-51.jpg) |

Se ha prolongado la acera interior junto a los tramos 188703 y 188704. Sus cuatro encuentros con la calzada se calculan sobre la red del juego. En el lado opuesto, la isleta une el rebaje con el acceso a la calle. Las franjas siguen las medidas del [vuelo más reciente](#acceso-al-aparcamiento-de-guillermo-santana-rivero). La anchura libre de 2,40 m, la cota del borde bajo de 18 mm, la meseta de 146 mm y el pavimento de advertencia de ambos rebajes son estimaciones. Hay que contrastar esos detalles, la prolongación de la acera, los extremos visibles junto al terreno y la fachada.

![El mismo peatón sobre la conexión libre de coches en la prueba de lluvia nocturna](media/guillermo-enlace-51.jpg)

Los [ensayos de paso y apoyo](pruebas.md#peatón-y-rebajes-en-los-pasillos-de-guillermo) comprueban la marcha en los dos sentidos y la altura del pavimento. El desnivel de 1,68 m entre las dos posiciones de espera proviene del terreno del simulador. La ortofoto no permite confirmar la pendiente ni la presencia de escalones.

### Arbolado de Hoya y Siete Palmas

En la plaza junto a Hoya, las palmeras proyectan sombras de hojas separadas. Cada hoja tiene un eje curvo, dos hileras de folíolos con inclinaciones distintas y una punta más clara. El tronco alterna los puntos de corte de las hojas antiguas. Los anillos comparten las esquinas. Las palmeras de esta familia usan hasta 2.072 triángulos en Alta, frente a los 2.128 anteriores, y conservan el máximo de 472 en su versión sencilla.

[![Palmeras junto al anfiteatro de Hoya](media/palmeras-hoya-63.jpg)](media/palmeras-hoya-63.jpg)

En la calle y en el frente comercial, las ramas se curvan antes de alcanzar la copa. Comparten la sección de cada codo para evitar huecos al mirar desde abajo. La corteza varía desde el alcorque hasta la bifurcación, con surcos y tonos más oscuros a ras del suelo. Cuando la horquilla es baja, los anillos se comprimen en altura para que el tronco no se pliegue. Los colores se calculan al construir el sector.

| Hoya del Enamorado | Pintor Felo Monzón |
|---|---|
| [![Fachadas y alineación de árboles junto al parque](media/arbolado-hoya-63.jpg)](media/arbolado-hoya-63.jpg) | [![Acera y escaparates del centro comercial](media/arbolado-felo-63.jpg)](media/arbolado-felo-63.jpg) |

Son capturas del simulador en Chrome, con cámara fija a 1360 × 808. No cambia la ubicación de los alcorques ni el radio de colisión. La forma de cada copa, la poda, los colores y la especie son aproximaciones visuales pendientes de contrastar a pie de calle.

### Esquinas y portales iluminados de Guillermo

Al girar junto al bloque de viviendas, el zócalo de piedra y la cornisa terminaban a distinta distancia del vértice en cada pared. Se midió en los 30 encuentros la separación entre los extremos generados a ambos lados de la esquina. Era de hasta 33,16 mm en el zócalo y 72,34 mm en la cornisa. En 23 y 26 uniones, respectivamente, excedía un milímetro. En las esquinas interiores las piezas podían solaparse.

La [fachada](../apps/web/guillermo-front.ts) une ahora cada pareja de molduras en la intersección de sus dos rectas desplazadas. En ambas distancias de dibujo, los dos extremos de cada una de las 60 uniones medidas coinciden al convertirlos a la precisión de los vértices. En la vista cercana hay 194 piezas de piedra en dos hiladas con juntas alternas, remate inclinado y cantos biselados. Las tres bajantes llevan manguitos, sujeciones y tapa de registro. El recuento en los 31 lados, antes de empaquetar los paneles, pasó de 6.708 a 8.694 triángulos en detalle y de 952 a 1.088 en la versión simplificada.

![Piedra junto a la acera, con el registro del desagüe y la vuelta de la moldura](media/guillermo-zocalo-62.jpg)

Los tres portales tienen [tiradores con anclaje, bisagras, cerradura y junquillos](../apps/web/guillermo-door.ts) dentro del hueco de 36 cm. Se conservan las 102 ventanas, los 18 antepechos con reja, la huella y las colisiones. Las piezas y los acabados son estimaciones, pendientes de contrastar con fotografías a pie de calle.

Al anochecer, la luz cálida del aplique alcanza el marco, el timbre, los herrajes y el umbral. La intensidad se calcula en los vértices del portal según la distancia y orientación respecto al foco, y se interpola usando el mismo canal que distingue las ópticas. No se añade una fuente de luz dinámica ni un mapa de sombras. Se verificaron [los extremos y los materiales](../tests/guillermo-front.test.ts) y trece vistas de la zona. Al comparar dos capturas JPEG antes y después de activar esta luz local, la toma diurna cambió en 24 de 1.098.880 píxeles y la diferencia máxima fue de un nivel sobre 255. En la toma nocturna cambiaron 599.822 píxeles.

![El portal sin luz reflejada en el marco](media/guillermo-antes-62.jpg)

![Mismo portal con luz local de noche y lluvia](media/guillermo-luz-62.jpg)

### Paseo por los escaparates de Pintor Felo Monzón

Se han delimitado once tramos para peatones a partir de las caras de los edificios, los huecos de las puertas y la posición de las columnas. Hay siete al norte y cuatro al sur. Al acercarse a una esquina del edificio norte se acortó un recorrido para salvar el pilar de la fachada contigua. Son recorridos de ambientación dentro de la acera. Las visitas, las horas de interés y las pausas ante las vitrinas se han elegido para el simulador.

| Galería norte | Galería sur |
|---|---|
| [![Dos visitantes pasan junto a la ropa de los expositores](media/galeria-norte-77.png)](media/galeria-norte-77.png) | [![Pausa ante la vitrina bajo la marquesina sur con lluvia](media/galeria-sur-77.png)](media/galeria-sur-77.png) |

### Altura de los escaparates en las dos galerías de Felo

La acera tiene pendiente. Las puertas y la distribución de los expositores usaban módulos de 8,5 m, pero el suelo interior cambiaba de altura al pasar cierto número de montantes. Una misma estantería podía quedar partida entre dos cristales. Se midió el defecto leyendo las cotas guardadas en los vértices antes y después de la corrección.

| Superficie de exposición | Paños antes y ahora | Paños que atravesaban una división | Discordancias respecto al primer paño del local | Desnivel máximo dentro de un local antes y ahora |
|---|---:|---:|---:|---:|
| Detallada | 198 y 247 | 49 | 50 | 69 y 0 cm |
| Simplificada | 97 y 149 | 52 | 10 | 64 y 0 cm |

Se cortó solo la capa que dibuja el interior, en el punto en que cruza la división entre dos locales. Se conservan las hojas de vidrio, los marcos exteriores, las columnas y las colisiones. Cada local con puerta toma la altura de su umbral. Para los demás se usa el terreno a mitad del tramo, 2,1 m hacia la acera. La [comprobación de las dos fachadas](../tests/shop-walk.test.ts) compara el suelo con las trece puertas y con todos los paños de cada local. El error máximo respecto al umbral bajó de 206,5 a 5,0 mm en detalle alto y de 170,1 a 5,0 mm en la geometría simplificada. La precisión de las alturas en el búfer es de un centímetro.

Los locales de planta baja ganaron un pasillo al fondo, con zócalo, luz, jambas y puerta doble. Al mover la cabeza cambia la parte visible de cada pared lateral. Los expositores y las lámparas delante del pasillo siguen ocultándolo desde ángulos oblicuos. Se trata de un interior simulado. No se conoce la distribución real de las tiendas ni se han añadido accesos transitables.

![Antes del ajuste, una misma tienda muestra varias alturas y un muro al fondo](media/felo-local-antes-61.jpg)

![Después del ajuste, el suelo de ambos lados se une al acceso](media/felo-local-61.jpg)

![Vista oblicua bajo la marquesina con lluvia nocturna](media/felo-galeria-61.jpg)

### Retorno sur del aparcamiento de Guillermo

En Hoya del Enamorado, la línea de la última plaza bajo las palmeras quedaba en diagonal respecto al giro del pasillo 56619 hacia el 56618. Vista desde la acera, la calzada terminaba en una pendiente de tierra. También se veía un corte al final de la fila central. La primera imagen ya tiene el chaflán nuevo, pero conserva los dos cortes.

![Antes de cerrar los extremos se ve el talud bajo las plazas](media/guillermo-sur-antes-60.jpg)

![Después del ajuste, el asfalto sigue la última marca hasta la punta de la acera](media/guillermo-sur-60.jpg)

![El mismo encuentro con el pavimento mojado por la noche](media/guillermo-sur-lluvia-60.jpg)

Se usó la ortofoto del IGN de 10 cm por píxel `guillermo-acceso.jpg` y el vuelo de 2021 del mismo [inventario](../geo/north.json). La última raya arranca a 41,2 m al este y 102,4 m al sur de la esquina noroeste de la imagen. Se conserva la inclinación estimada de 0,42 rad. Se redondeó la punta al sur de la raya y se prolongó el borde hacia la acera de Guillermo. La colisión sigue el mismo contorno. Dos paños de asfalto siguen las alturas del terreno y entran 12 mm por debajo de la rasante para salvar el remate de las plazas. Se conservan el sentido de los pasillos y las plazas.

El ajuste de la punta es manual. Las sombras, la oclusión de los coches y el límite sur del recorte dejan incertidumbre sobre el cierre de la fila central y el empalme con la acera. La altura, el bisel y el despiece de las piedras requieren medidas en la calle. Aún se distingue una junta entre el pavimento del aparcamiento y la acera de la vía principal.

![Detalle del borde, el bisel y las juntas de la acera de Guillermo](media/guillermo-chaflan-60.jpg)

Cada piedra de 184 mm de ancho comparte sus dos esquinas con la siguiente. El perfil empieza 16 mm por debajo de la baldosa y asciende 26 mm en los primeros 22 mm de ancho. El relleno de losas entra bajo la piedra a partir de 66 mm. En los 450 tramos de la acera interior y los 224 del paseo, el cálculo independiente por tramo habría separado los extremos de 318 juntas en más de 1 mm, hasta 271 mm en una esquina. Las pruebas comprueban las dos distancias perpendiculares de cada encuentro y que ninguna piedra se invierte al girar.

En dos franjas de 60 × 20 muestras, antes del relleno, 1.263 de 2.400 puntos se apartaban de la rasante en más de 25 mm. El mayor desnivel era de 468,4 mm en la fila central y 175,3 mm en la oriental. Tras la corrección, el error máximo fue de 12,0 y 13,2 mm respectivamente. La [comprobación de la malla](../tools/check-guillermo.mjs) pasó en las tres configuraciones con 23.049 muestras por vista cenital. Las tolerancias varían según la superficie. Solo se han medido las franjas indicadas en esos dos remates.

### Portales y ventanas bajas de Guillermo

En la fachada curva junto al aparcamiento de Guillermo Santana Rivero, los tres portales tienen jambas con seis hiladas, dintel, rejilla sobre la puerta, tiras antideslizantes y una luminaria dentro del hueco. La luz sigue el encendido del alumbrado. Las dieciocho ventanas bajas llevan una protección con dos travesaños, barrotes y cuatro anclajes. [Detalle del portal](media/guillermo-portal-59.jpg) y [vista desde las plazas con lluvia nocturna](media/guillermo-luces-59.jpg).

Se conserva el retranqueo de 36 cm y la distribución de los huecos en las dos distancias de dibujo. La huella y las tres cubiertas sirven de referencia para colocar los accesos. La rejería, las piezas de piedra y los apliques son aproximaciones sin alzado de campo. Se mantienen los límites de contacto anteriores.

### Soportes de las marquesinas comerciales de Pintor Felo

Los 47 pilares de las galerías se ven desde la acera y la calzada. En la vista cercana, el perfil tiene esquinas plegadas y una junta vertical. Una tapa de registro con cuatro tornillos y ranuras mira al paseo. Cuatro pernos hexagonales apoyan cada pie sobre su placa. [Detalle de día](media/felo-pilares-59.jpg) y [el mismo tramo de noche con lluvia](media/felo-pilares-noche-59.jpg).

La posición de cada pilar y la sección de contacto de 36 × 36 cm coinciden en ambas calidades. Se comprobaron los apoyos y las colisiones de las doce carrocerías en las 47 posiciones del modelo. Los remates son ilustrativos. No hay un inventario independiente de la tornillería ni de las secciones reales.

### Acera interior de la curva de Guillermo

En Hoya del Enamorado, la acera entre la curva de Guillermo Santana Rivero y las plazas de aparcamiento tenía una cuadrícula recta que cortaba el bordillo en diagonal. Las juntas de la primera hilada siguen ahora los 62,69 m del borde interior y giran con él. Las transversales parten perpendiculares al borde. La última dirección continúa alrededor de los dos extremos, sin comprimir las losas contra la última sección.

[Vista hacia las plazas de día](media/guillermo-interior-58.jpg) y [sentido opuesto con lluvia de noche](media/guillermo-retorno-58.jpg). Se comprobaron también el paseo, el talud, la acera y la planta general en las dos condiciones. Se conserva el polígono original con sus rebajes, huellas y colisiones. Las piezas de 40 cm y el despiece en abanico son una interpretación visual pendiente de cotejar a pie de calle.

### Copas de los árboles de Felo y pavimento de Hoya

En Felo Monzón se veían dos salientes rectos sobre el revestimiento de madera junto a la galería. Al ocultar solo el follaje desaparecieron. Los rayos desde la cámara atravesaban grupos de hojas vistos casi de canto. El material ahora reduce su opacidad según el ángulo local de las hojas antes de calcular la iluminación de la copa. También llega más luz al interior de las ramas. Las sombras del sol se mantienen independientes de la orientación de la cámara. En Media y Alta se aplica esta corrección a los grupos de hojas, incluidas las filas de Hoya.

![Galería de Felo desde la calzada, con la esquina curva al fondo](media/felo-acera-57.jpg)

Al mirar por los cristales se aprecian líneas de impresión en los lomos de los libros. Las etiquetas de las baldas pierden contraste al alejarse hasta que dejan de ocupar un píxel. El zócalo de cada expositor se calcula solo en el lado del pasillo que puede alcanzar el rayo. En sus 18 cm de profundidad, el límite de inclinación de los rayos permite desplazarse como máximo 90 cm a cada lado del plano medio. El hueco libre hasta la primera balda es de 96 cm por lado. El mobiliario y la distribución de los productos son recreaciones.

En las aceras de los accesos y del paseo de Guillermo se calcula la porción de cada píxel cubierta por una junta en las dos direcciones de las losas de 40 cm. Así las hileras en perspectiva convergen hacia el color medio del suelo y conservan la junta en la dirección que aún se distingue. En los tramos con coordenadas propias junto al bordillo se evita superponer otra cuadrícula. La diferencia de tono entre losas se atenúa a distancia. Las juntas de 9,6 mm son una estimación gráfica.

![Cruce de Hoya del Enamorado y alineaciones de copas](media/hoya-copas-57.jpg)

![Paseo, talud y aparcamiento en la curva de Guillermo](media/guillermo-juntas-57.jpg)

### Paseo exterior de Guillermo y escaparates de Felo Monzón

![Pavimento y juntas de los bordillos en la curva de Guillermo, visto desde el lado del talud](media/guillermo-acera-56.jpg)

En la [curva del aparcamiento](#curva-de-guillermo-santana-rivero-desde-el-aparcamiento), las juntas de la acera del solar siguen el bordillo a lo largo de 71,36 m. El recorrido en el exterior es más largo que los 67,03 m del eje. En el modelo se usan losas de 40 cm y se recorta la última hilada cuando la acera se estrecha. Las 224 secciones guardan la distancia acumulada aunque cambie el sector que las dibuja. La cara vertical y las dos franjas superiores de cada bordillo comparten las juntas, el desgaste del canto y las manchas de humedad en ambas aceras. Las dimensiones de las piezas y los acabados son estimaciones visuales.

| Entrada en Felo Monzón | Galería sur con lluvia |
|---|---|
| [![Puertas y expositor con el reflejo del arbolado](media/felo-entrada-56.jpg)](media/felo-entrada-56.jpg) | [![Librería de la galería sur por la noche](media/felo-sur-56.jpg)](media/felo-sur-56.jpg) |

En Siete Palmas, los expositores delanteros de [la galería](../apps/web/mall.ts) tienen zócalos con frentes, tapas y laterales que se ven de forma distinta al pasar. El suelo recibe sombra bajo ambas filas, pierde luz junto a las divisiones y refleja los focos del techo según el ángulo de visión. El ancho de las juntas se filtra en el plano del suelo para reducir el punteado. Las baldas de libros y cerámica llevan etiquetas. Son interiores simulados a través del cristal. La distribución, las marcas y los materiales siguen pendientes de contraste local.

### Curva de Guillermo Santana Rivero desde el aparcamiento

![Curva en sentido al paso del parque, con la línea central entre las dos hileras de palmeras](media/guillermo-paseo-55.jpg)

En Hoya del Enamorado se puede seguir la línea central desde el paso de peatones del parque hasta el final de la fila de estacionamiento. La calzada gira a lo largo de **67,03 m**. La acera del lado del solar sigue la curva sin interrumpirse entre los tramos cortos del grafo. En el lado opuesto, la isleta y el retorno de las plazas se unen a esa misma curva.

El [trazado](../core/guillermo-parking.ts) parte de los nodos de la vía OSM `190433498`. Se han interpolado los cambios de dirección entre el metro 17 del tramo `76366` y el 24 del `76372`. Las dos aceras y las rodadas siguen la perpendicular al eje cada 30 cm aproximadamente. El ancho de 6,24 m entre bordillos procede del modelo vial. La línea de separación de 15 cm corresponde al trazo continuo visible en la ortofoto PNOA de máxima actualidad. Su ancho y la continuidad bajo las sombras son estimaciones.

![Vista elevada con las plazas interiores, el paso del parque y la curva reconstruida](media/guillermo-calzada-55.jpg)

Los siete alcorques exteriores siguen los árboles OSM `7395805638` a `7395805644`. El tamaño de las copas, la especie, los materiales y el borde trasero de la acera junto al solar quedan por contrastar a pie de calle. La acera se estrecha hasta los 2,10 m del tramo siguiente. Se mantiene la topología de circulación y se comparte la trayectoria del bordillo con el cálculo de contacto de las ruedas.

### Plazas bajo las palmeras de Guillermo Santana Rivero

La fila exterior del aparcamiento de Hoya del Enamorado sigue una curva de **19 plazas** entre la calle y el pasillo. La fila central se prolonga cinco plazas hacia el sur. En estas 24 plazas nuevas hay 13 coches estacionados. La separación de las marcas y el ángulo de los coches cambian a lo largo de la curva.

![Vista elevada con las plazas bajo las palmeras, el separador central y el paso entre las dos filas](media/guillermo-curva-54.jpg)

En la [medición de la fila exterior](../geo/guillermo_bays.py) se parte de veinte puntos aproximados sobre la ortofoto PNOA de máxima actualidad, solicitada a 10 cm por píxel. Para ajustar el ángulo y el desplazamiento de cada línea se compara la intensidad del eje con la de dos franjas a 24 cm de cada lado. Trece líneas tienen al menos diez muestras con contraste suficiente. Las otras siete conservan la estimación inicial por falta de señal. Los vuelos de 2018 y 2021 muestran vehículos, pero no permiten verificar toda la pintura actual. Las cinco plazas centrales adicionales prolongan el arco del separador existente. Su reparto es aproximado.

Tras suavizar la curva, la acera tiene 62,69 m de borde junto a la calle, 49,16 m al fondo de las plazas y 132,34 m de perímetro al incluir los retornos. En el extremo sur se une al pavimento de la calle en el metro 24 del tramo `76372`. Las posiciones de los árboles proceden de los nodos OSM `7395805632` a `7395805634`. Las copas, los alcorques y la especie son estimaciones visuales. La profundidad de 5,18 m, el resalto de 13,5 cm, el material y la ocupación de las plazas son decisiones del modelo pendientes de medición local.

![Acera, alcorques y coches en la fila exterior, mirando hacia los portales](media/guillermo-palmas-54.jpg)

La [vista nocturna con lluvia](media/guillermo-lluvia-54.jpg) utiliza la misma cámara. Las [pruebas de contacto y frenada](pruebas.md#frenada-en-curva-en-los-dos-pasillos-de-guillermo) comprueban el espacio entre las carrocerías, el apoyo de las ruedas y la aproximación al paso peatonal desde ambos pasillos. Siguen abiertos el encuentro con el talud al sur y el trazado de la acera de la esquina de la fachada.

### Fachada curva de Guillermo Santana Rivero

Desde el paso interior del aparcamiento se ven **tres portales y cinco plantas**. El edificio se apoya en una huella de 152 vértices. En la curva, los tramos son tan cortos que la regla general de 2,80 m por vano dejaba la fachada casi ciega. Ahora los 31 paños comprendidos entre los vértices 87 y 118 comparten las cotas de los pisos. La entrada de cada cuerpo se retranquea 36 cm para mantener el umbral y los tiradores fuera de la acera.

![La fachada curva desde el paso exterior, con los dos portales situados a ambos lados de la conexión](media/guillermo-fachada-52.jpg)

La [medición de las cubiertas](../geo/guillermo_roof.py) usa tres vuelos del IGN, a 10 cm por píxel en la imagen solicitada. Para cada saliente se busca una franja transversal de 80 cm con una respuesta azul continua. Se salva una interrupción de hasta tres píxeles en la chapa. El vuelo desplaza la cubierta respecto al pie del edificio. Se toma la mediana de la longitud aparente en las tres imágenes y se sitúa el extremo exterior sobre el paño correspondiente de la huella.

| Paño de la huella | Máxima actualidad | 2021 | 2018 | Longitud utilizada |
|---|---:|---:|---:|---:|
| 88 | 9,7 m | 9,9 m | 9,2 m | 9,7 m |
| 98 | 10,2 m | 10,1 m | 10,5 m | 10,2 m |
| 110 | 9,9 m | 9,7 m | 9,8 m | 9,8 m |

Los [resultados y el contorno](../core/guillermo-roof.json) permiten detectar un cambio en el parcelario. Para repetir la medición se necesitan los tres recortes `guillermo-acceso` del [manifiesto](../geo/north.json) y la tesela `46_10`. Desde la raíz se ejecuta `python3 geo/guillermo_roof.py --check`.

| Acceso desde el pasillo interior | Lluvia nocturna |
|---|---|
| ![Umbral retranqueado, portero y bordillo frente a la fila de plazas](media/guillermo-portal-52.jpg) | ![Persianas, interiores y reflejos en el paso de Guillermo](media/guillermo-noche-52.jpg) |

En el [modelo](../apps/web/guillermo-front.ts) los tres salientes se interpretan como cajas de escalera. Los vuelos permiten reconocer las cubiertas. La presencia y posición exactas de puertas, ventanas, bajantes, porteros y persianas, sus materiales y las alturas siguen pendientes de alzados de calle. Hay 90 ventanas de vivienda y doce de escalera en ambos niveles de detalle. En la vista cercana se añaden los huecos de 14,8 cm, las carpinterías, los vierteaguas y las lamas.

La acera interior alcanza 66,89 m tras añadir 50,60 m junto a los tramos 188699 a 188707. Se han prolongado el pavimento y el borde de colisión hasta las tangentes de la red, con una separación estimada de 1,95 m al eje. El [control de la malla](pruebas.md#umbrales-y-frenadas-en-la-curva-de-guillermo) cubre el apoyo de los tres umbrales. Quedan por medir la anchura libre junto a cada saliente, la altura de los peldaños, la conexión con las aceras siguientes y la continuación de las filas de aparcamiento.

### Balcones y cristaleras

![Jardineras suspendidas en las viviendas de Hoya del Enamorado](media/hoya-balcones-47.jpg)

En Hoya se distinguen macetas de suelo, pantallas y jardineras exteriores. Las últimas se fijan con ganchos al pasamanos y conservan la misma posición en las dos mallas de edificio. Las lámparas, pantallas y muebles interiores se calculan a distintas profundidades y se recortan en las paredes de cada habitación. La cortina queda delante de esos planos y la persiana controla la apertura visible.

![Escaparates de la galería sur en Siete Palmas con lluvia de noche](media/felo-galeria-47.jpg)

En las galerías de Siete Palmas las pantallas de iluminación de los expositores se proyectan detrás de los cristales. Las piezas de los dos lados de una entrada comparten el forjado y se recortan en los divisores de tienda. Se conserva libre el paso central. Son interpretaciones visuales de los interiores y acabados, pendientes de contrastar con fotografías y alzados autorizados.

### Cerramientos de Hoya y entradas de Felo

![Barandillas, jardineras y cierres parciales en Hoya](media/hoya-balcones-43.jpg)

En los balcones del [bloque de Hoya](../apps/web/hoya.ts) se alternan vanos abiertos, cañizo y lona con bordes, fijaciones y retornos. Se dejaron libres los balcones con jardineras. Las ramas de los árboles de acera varían en forma y orientación. Las hojas que descansan sobre las rejillas conservan el paso libre.

![Encuentro entre la puerta, el felpudo y la acera de la galería](media/felo-puertas-43.jpg)

Las trece entradas de las dos [galerías de Felo](../apps/web/mall.ts) tienen distintivos opuestos en las hojas correderas y felpudos de 16 bandas de 2,032 m de ancho. Cada marco sigue el desnivel local entre umbral y acera. Las [pruebas](../tests/shop-walk.test.ts) comprueban la superficie y el espacio útil. Los materiales, la elección de balcones cerrados y el diseño de los locales son recreaciones.

### El jardín de Valeriano y la fila de Diego

El [inventario de espacios libres de Las Palmas de Gran Canaria](https://www.laspalmasgc.es/export/sites/laspalmasgc/es/transparencia/.galleries/Patrimonio/ESPACIOS-LIBRES.pdf#page=58) identifica en la ficha 2 312 la rotonda ajardinada donde se cruzan Pintor Felo Monzón y Lomo de San Lázaro. En el extracto de OpenStreetMap aparecen ocho árboles en la isla, del [11023361332](https://www.openstreetmap.org/node/11023361332) al 11023361339. En la acera occidental de Diego Betancor Suárez hay otros ocho, del [11188997295](https://www.openstreetmap.org/node/11188997295) al 11188997302. El modelo interpreta las siluetas radiales como palmeras. Quedan por contrastar la especie, la altura, la inclinación y el estado de cada ejemplar a pie de calle.

Se comparan las imágenes del PNOA de 2018, 2021 y [máxima actualidad del IGN](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad). Las [seis peticiones y sus huellas](../geo/north.json) corresponden a las series `pintor` y `diego-palmas`. La segunda cubre 200 × 220 m, entre E 456250 y 456450 y N 3109720 y 3109940 en EPSG 4083. El muestreo solicitado es de 10 cm en Diego y 20 cm en Valeriano. La precisión de los elementos reconstruidos depende también del desplazamiento entre vuelos, las sombras y la oclusión.

| Zona | Señal que usa el [extractor](../geo/palms.py) | Lecturas aceptadas | Radio adoptado |
| --- | --- | ---: | ---: |
| Valeriano | Alcance del verde en las direcciones libres de copas vecinas | 22 de 24 | 1,90 a 5,10 m |
| Diego | Caída del contraste entre foliolos al alejarse del tronco | 17 de 24 | 3,25 a 4,90 m |

Cada [ficha de copa](../core/palms.json) conserva las lecturas rechazadas como `null`. Se usa la mediana de las restantes. Para los nodos 11188997296 y 11188997297 solo se pudo aprovechar 2021.

La vegetación visible en planta dentro de los primeros 16,5 m de radio de la isla ocupa unos 338, 442 y 350 m² en cada imagen. La mediana por posición da unos 378 m². Esa máscara incluye las copas. Se usa para matizar la transición entre tierra y vegetación bajo los árboles y carece de precisión para medir césped o localizar cada arbusto. El despiece y el color del pavimento son aproximados.

![Vista superior de la rotonda con la isla y sus cuatro ramales en el simulador](media/paseoFrontIsland.jpg)

### Pacuco Penichet y el paso de las palmeras

La reconstrucción continúa **91,49 m sobre el eje local** más allá del tramo de la parada 76. En sentido norte, [Pacuco Penichet](https://www.openstreetmap.org/way/158895460) desemboca en [Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455) antes del desvío de [Alférez Provisional](https://www.openstreetmap.org/way/429074814). Los dos enlaces están separados por 9,71 m sobre el grafo. En el extracto ambos ramales son de sentido único. A continuación están el [acceso lateral](https://www.openstreetmap.org/way/158895494) y el [paso sin semáforo](https://www.openstreetmap.org/node/4281948312), etiquetado sin pavimento táctil.

![Entrada desde Pacuco por la derecha y salida hacia Alférez por la izquierda en JustDrive](media/diegoPenTurn.jpg)

El [extractor](../geo/penichet.py) usa el [PBF](../geo/sources.json) y los [tres recortes de la parada 76](../geo/north.json) del PNOA, entre 456220 y 456380 E y entre 3109560 y 3109800 N en EPSG 4083. Estima la orientación de las franjas a partir de la mediana de sus pendientes. El origen para las barras es el nodo del paso, el sentido positivo apunta hacia el norte de la calle. Las coordenadas longitudinales están en metros.

| [Perfiles extraídos](../core/penichet.json) | 2018 | 2021 | Máxima actualidad |
|---|---:|---:|---:|
| Franjas detectadas de diez posibles | 8 | 9 | 10 |
| Ángulo respecto al eje del doble paso, radianes | 0,295 | 0,294 | 0,291 |
| Centro del paso | −0,210 | −0,198 | +0,623 |
| Longitud visible | 4,048 | 3,950 | 4,035 |
| Centro de la barra sur | −3,661 | −3,643 | −3,580 |
| Centro de la barra norte | +3,151 | +3,153 | +4,838 |

Se usan las diez franjas y las dos barras de máxima actualidad. Los huecos en la detección histórica pueden deberse a oclusiones o contraste insuficiente. La diferencia de posición entre vuelos puede incluir desplazamiento de la imagen. El muestreo solicitado de 10 cm por píxel tampoco garantiza esa precisión sobre el terreno.

El [STOP](https://www.openstreetmap.org/node/12047756778) corresponde a la aproximación de Pacuco. El poste se ha desplazado al borde de la acera en la escena. El óvalo de la calzada queda vacío porque su cifra es ilegible. El trazado de bordillos, accesos, aparcamientos y flechas es una interpretación de las imágenes. Cuatro puntos de arbolado se representan como palmeras por la forma de sus copas. En las cuatro huellas residenciales se mantienen la planta y la altura del modelo. El acabado, los huecos, las persianas y los balcones son aproximaciones. Quedan por contrastar sobre el terreno las especies, las cotas, los portales, la señalización actual y la superficie del solar.

### Acceso norte y parada 76

Desde el tramo del doble paso se han detallado otros **119,16 m** de [Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455). La [vía del aparcamiento](https://www.openstreetmap.org/way/158895487) arranca en la calle y baja hacia el sur. La punta de la [isleta](https://www.openstreetmap.org/way/1304250005) se trazó a partir del contorno peatonal. Los siete puntos de recogida próximos figuran en el extracto de OSM. La forma de los contenedores es propia.

![Enlace entre la calle y el aparcamiento en el simulador](media/diego-giro.jpg)

El [análisis](../geo/diego_giro.py) compara tres recortes de 160 × 240 m en REGCAN95, UTM 28N. Se pidieron a 10 cm por píxel. Ese paso de muestreo no determina la precisión de las posiciones. Las distancias siguen el eje local del [paso doble](#dos-pasos-al-norte-de-sargento-provisional).

| Medida en los [perfiles](../core/diego-giro.json) | 2018 | 2021 | Máxima actualidad |
|---|---:|---:|---:|
| Franjas detectadas | 12 | 12 | 14 |
| Centro longitudinal del paso | 359,11 m | 359,13 m | 358,51 m |
| Longitud sobre las seis franjas centrales | 6,06 m | 6,09 m | 4,03 m |
| Línea de detención norte | 363,64 m | 363,63 m | 362,77 m |
| Línea de detención sur | 354,92 m | 354,94 m | 354,28 m |
| Longitud aparente de la marquesina | Sin resolver | 4,43 m | 3,43 m |
| Anchura aparente de la marquesina | 1,29 m | 1,62 m | 1,54 m |

La escena toma del último recorte el paso corto y las anchuras individuales. El centro medido queda unos 76 cm al sur del [nodo del cruce](https://www.openstreetmap.org/node/4281947782). En las cuatro bandas orientales hay sombra y oclusión parcial, de modo que se prolongó la medida central. Los doce primeros centros transversales coinciden dentro de 24 cm en los tres vuelos. Catorce perfiles del eje pintado siguen un desplazamiento lateral de 1,14 m a lo largo de 101 m. Las vistas históricas no muestran el mismo desplazamiento.

La [ficha de la línea 24](https://www.guaguas.com/lineas/24/1000) y la [relación 7908208](https://www.openstreetmap.org/relation/7908208) sitúan la [parada 76](https://www.openstreetmap.org/node/4281948289), frente al número 39, antes de la [74](https://www.openstreetmap.org/node/12066970159), en el 19, hacia el Puerto. El juego reproduce parte del itinerario. El techo sigue el contorno de color observado en la imagen de máxima actualidad. La diferencia entre vuelos puede deberse al encuadre del perfil o a la sombra.

![Apartadero y marquesina frente al número 39 en JustDrive](media/diego-76.jpg)

Los seis bloques del 34 al 39 conservan las huellas y las diez o doce plantas indicadas en el extracto. Fachadas, portales, farolas, jardines, peralte, alturas de bordillo y ocupación de las plazas son aproximaciones. Se interpretaron a mano el zigzag, las letras, los chevrones, la bicicleta y el óvalo. No se asignó una cifra al óvalo por falta de lectura fiable.

Datos de [© colaboradores de OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright) y del [PNOA de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y [vuelos históricos](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) © Instituto Geográfico Nacional de España. Las [peticiones y huellas](../geo/north.json) identifican los recortes. Las capturas son del simulador.

### Dos pasos al norte de Sargento Provisional

Se prolongó el tramo detallado de Diego Betancor Suárez unos 134 m hacia el norte. En [la calle de doble sentido](https://www.openstreetmap.org/way/158895455) se conserva el nodo [739408535](https://www.openstreetmap.org/node/739408535). Al oeste, el [vial del aparcamiento](https://www.openstreetmap.org/way/158895487) discurre en sentido sur y pasa por [4281947772](https://www.openstreetmap.org/node/4281947772). Los dos nodos llevan paso sin semáforo. El principal indica ausencia de pavimento táctil. En el lateral no consta ese dato. Se mantienen los huecos de los accesos [este](https://www.openstreetmap.org/way/1303574540) y [oeste](https://www.openstreetmap.org/way/1303736855) y el [STOP de la salida oblicua](https://www.openstreetmap.org/node/12078341703).

![Vista en planta de ambas calzadas y sus estacionamientos en el simulador](media/diego-doble-planta.jpg)

Se compararon [dos vuelos históricos del PNOA](https://pnoa.ign.es/web/portal/pnoa-imagen/visualizadores-y-servicios-web) con la [ortofoto de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad). El [registro de peticiones](../geo/north.json) identifica la ventana E 456190–456350, N 3109440–3109620 en EPSG 4083. Los 1.600 × 1.800 píxeles dan un muestreo de 10 cm en la respuesta del servicio. La precisión de la posición y la resolución original pueden ser menores. Ortofotos © Instituto Geográfico Nacional de España y cartografía © colaboradores de OpenStreetMap. [Datos y licencias](#datos-y-licencias).

| Capa | Bandas detectadas en el lateral y la calle | Longitud lateral | Longitud en la calle |
|---|---|---|---|
| 2018 | 12 y 14 | 6,55 m | 6,46 m |
| 2021 | 15 y 15 | 6,68 m | 6,48 m |
| Máxima actualidad | 15 y 15 | 6,91 m | 3,93 m |

El [análisis de perfiles](../geo/diego_norte.py) separa las franjas transversales de la longitud visible en el sentido de marcha. Las sombras y los coches afectan a la medida. Se eligió la longitud de la última capa para cada paso, sin promediar el cambio que se observa en el principal. En este último se detectaron dos líneas transversales de unos 41 y 50 cm de ancho. Los centros de los dos pasos están desfasados unos 44 cm en el sentido longitudinal. Las cifras de esta tabla describen contrastes de imagen. Se desconoce la fecha exacta de repintado.

Las [huellas y plantas de los edificios](../core/diego-norte.json) se identifican por el primer vértice y la altura del volumen importado. Se modelaron las fincas impares 23 a 31 y pares 24 a 32, ocho de doce plantas y dos de diez. Diez nodos de recogida de residuos sitúan los contenedores. El dibujo de las galerías, los acabados, el color y las dimensiones de los contenedores, los nueve puntos de luz, las flechas, la línea del STOP, los límites del aparcamiento y la ocupación de 33 plazas son aproximaciones. El refugio de unos 1,09 m y los cuatro rebajes requieren medición de campo.

### Diego Betancor Suárez y Sargento Provisional

El tramo detallado de [Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455) se prolonga 48,53 m hacia el norte, desde la posición 113,97 hasta la 162,50 del eje del colegio. El [nodo 1710195287](https://www.openstreetmap.org/node/1710195287) une cuatro brazos. Los dos laterales llevan el nombre Sargento Provisional. En el extracto empleado, [el oeste](https://www.openstreetmap.org/way/158895478) tiene sentido único hacia la miniglorieta y [el este](https://www.openstreetmap.org/way/429074819) admite ambos sentidos.

![Vista vertical de la miniglorieta y del paso al norte en el simulador](media/miniglorieta-planta.jpg)

En la ortofoto de 2021 aparece un óvalo. El vuelo de máxima actualidad muestra un círculo con ocho radios. El [extractor](../geo/mini.py) mide perfiles de brillo sobre los [tres recortes](../geo/north.json) del PNOA usados en Parque Atlántico. Tras excluir la parte oculta por un coche y descartar perfiles sin bordes claros, el ajuste usa 258 puntos. Sitúa el centro a 127,90 m del paso del colegio y a 1,75 m al este del eje local. El radio estimado al centro de la franja blanca es de 3,21 m y su anchura mediana de 32 cm. La dispersión radial de 4,2 cm describe el ajuste en imagen. La resolución de los recortes es de 10 cm por píxel y no se ha verificado la posición en campo.

El [paso 4281947762](https://www.openstreetmap.org/node/4281947762) queda en sombra. Un muestreo oblicuo sigue las dos mitades de las franjas. El centro medido en el último vuelo queda 1,64 m al norte del nodo. El peatón y los rebajes siguen la marca medida, conservando el nodo para la navegación.

| Perfil sobre el eje del colegio | 2018 | 2021 | Máxima actualidad |
|---|---:|---:|---:|
| Franjas detectadas | 9 | 8 | 10 |
| Longitud en la mitad oeste | 6,27 m | 6,11 m | 3,89 m |
| Longitud en la mitad este | 6,31 m | 6,30 m | 3,93 m |
| Centro de la línea transversal al sur | 144,34 m | 144,37 m | 145,96 m |

Se midieron catorce trazos de cesión, cuatro en cada entrada sur y oeste y tres en cada entrada norte y este. Se delinearon a mano los triángulos, las diagonales y los bordillos sobre la vista remuestreada. En el lado norte del paso una oclusión impide resolver la línea de detención. La simulación reserva espacio para frenar y omite esa raya.

Los cuatro bloques de doce plantas conservan las huellas y el número de plantas del extracto. Corresponden a los números [20](https://www.openstreetmap.org/way/1303573526), [21](https://www.openstreetmap.org/way/672906866) y [22](https://www.openstreetmap.org/way/1303573525) de Diego Betancor Suárez y al [6 de Sargento Provisional](https://www.openstreetmap.org/way/1303573527). Los acabados, galerías, ventanas, accesos, luminarias y postes de señal son interpretaciones. Los tres coches aproximan la ocupación que se ve junto al cebreado en el vuelo. No se asignan plazas de práctica en esa zona.

Los [perfiles y referencias](../core/mini.json) proceden de [© colaboradores de OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright) y de las ortofotos del [PNOA de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y vuelos históricos © Instituto Geográfico Nacional de España. La imagen es una captura del juego.

### La parada 74 y Parque Atlántico

Desde la calle lateral del colegio se reconstruyeron otros 71,47 m de [Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455) hacia la calle Sargento Provisional. Se usó el mismo eje de medida que en el tramo del colegio. El [paso 4281947759](https://www.openstreetmap.org/node/4281947759) está etiquetado con pavimento táctil. El centro medido queda a 98,96 m del paso anterior.

El [extractor](../geo/parada.py) consulta el PBF de Canarias y tres recortes de 160 × 180 m del PNOA, solicitados en EPSG 4083 a 10 cm por píxel. Las [direcciones y huellas](../geo/north.json) permiten identificar cada recorte. La [tabla de perfiles](../core/parada.json) incluye las detecciones en los tres vuelos. El muestreo interpolado cada 2 cm facilita la comparación entre perfiles. La precisión sobre el terreno depende de la resolución de origen, la proyección y las oclusiones.

| Medida desde el paso del colegio | 2018 | 2021 | Máxima actualidad |
|---|---:|---:|---:|
| Franjas detectadas | 10 | 10 | 10 |
| Longitud de franja en la mitad oeste | 7,42 m | 7,66 m | 3,86 m |
| Centro de la línea para quien viene del sur | 94,03 m | 94,04 m | 94,75 m |
| Centro de la línea para quien viene del norte | 104,19 m | 104,28 m | 103,13 m |
| Centro de la cubierta de la marquesina | 66,19 m | 65,91 m | 66,19 m |

Se reconstruyó la versión corta. Se aplicó la longitud oeste a las diez franjas porque en la mitad este hay sombras y coches. Las anchuras de las franjas se midieron individualmente. Se estimaron los extremos de las líneas de detención, las puntas de las flechas y los trazos del apartadero. En las dos marcas ovaladas se conservó el contorno sin atribuirles una cifra ilegible.

![Marquesina, guagua y aparcamiento al otro lado de la calle en el simulador](media/parada-calle.jpg)

La [parada 74](https://www.openstreetmap.org/node/12066970159) y la vía figuran en la [relación 7908208](https://www.openstreetmap.org/relation/7908208). El [plano de Guaguas Municipales](https://www.guaguas.com/pdf/lineas/linea24.pdf?950860760=#page=1) identifica Diego Betancor Suárez, 19 entre las paradas 72 y 76. La [línea 24](https://www.guaguas.com/lineas/24/1000) termina en el Puerto. El tramo simulado en ese sentido incluye la [parada 76](#acceso-norte-y-parada-76) y la 74. Las horas, el tiempo de espera, el modelo de guagua y los paneles son propios del simulador. El contorno de color de la cubierta mide unos 3,98 × 1,58 m en la ortofoto más reciente. El banco, el poste y el tamaño y ubicación de las pantallas son interpretaciones.

En el [Centro Comercial Parque Atlántico](https://www.openstreetmap.org/way/1302949176) se mantuvieron las dos huellas de una planta y se recuperó la [parte de dos niveles](https://www.openstreetmap.org/way/1302949179) en el edificio grande. En la cubierta oscura se interpretaron tres zonas claras como lucernarios. Sus centros se desplazaron menos de 30 cm entre las mediciones de 2021 y de máxima actualidad. En 2018 solo se resolvieron los dos perfiles completos de los extremos. Se estimaron la altura entre plantas, el cierre bajo de la parcela, las [fachadas](media/parada-locales.jpg), los escaparates, el rótulo, los acabados, cinco farolas y la ocupación de 14 plazas. Faltan la inspección de campo y el ajuste de las entradas y la miniglorieta del extremo norte.

Datos de [© colaboradores de OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright) y del [PNOA de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y vuelos históricos © Instituto Geográfico Nacional de España. Las imágenes de esta sección son capturas de JustDrive.

### El paso y la cubierta del colegio en Diego Betancor Suárez

La reconstrucción sigue unos 95 m de la [calle Diego Betancor Suárez](https://www.openstreetmap.org/way/158895455) en Hoya del Enamorado. El [nodo 4281947739](https://www.openstreetmap.org/node/4281947739) sitúa el paso sin semáforo. El siguiente vértice al norte fija la dirección de la medida. Se conservan las dos entradas de aparcamiento y el STOP de salida del [ramal oriental](https://www.openstreetmap.org/way/1304250006).

El [extractor](../geo/diego.py) compara tres recortes de 200 × 190 m del PNOA, de 2018, 2021 y de máxima actualidad. Se solicitaron a 10 cm por píxel en EPSG 4083. El [manifiesto](../geo/north.json) conserva las direcciones y huellas SHA-256. Los [perfiles de brillo y sus posiciones](../core/diego.json) son estimaciones derivadas de las imágenes. El tamaño del píxel solicitado y los decimales retenidos para los cálculos no establecen la precisión en la calle.

| En el paso | 2018 | 2021 | Máxima actualidad |
|---|---:|---:|---:|
| Franjas detectadas entre 15 posiciones | 13 | 15 | 14 |
| Longitud en la mitad oeste | 6,07 m | 6,08 m | 4,06 m |
| Longitud en la mitad este | 6,08 m | 6,08 m | 4,02 m |
| Centro de la línea al llegar desde el sur, respecto al nodo | −4,49 m | −4,51 m | −4,24 m |
| Centro de la línea al llegar desde el norte, respecto al nodo | 4,33 m | 4,32 m | 4,29 m |

Se usaron las longitudes cortas de la imagen más reciente. Solo la franja del extremo oeste toma su anchura y posición transversal de 2021. Se desplazó 7,3 cm al oeste según la diferencia media de las otras catorce. La mayor separación observada en ellas antes del ajuste fue de 12,3 cm. Se tomaron perfiles transversales de las dos flechas y del eje. Las puntas, las interrupciones del eje y los extremos laterales de las líneas de detención son aproximaciones.

![Cubierta y acceso desde la calle en el simulador](media/diego-colegio.jpg)

En la cubierta más próxima al paso se identificaron seis cambios interiores de color. Cinco aparecen en las tres imágenes. El recorte de la zona clara junto a la roja se distingue en dos. Se mantuvo la huella importada, incluida la esquina entrante, y se usó la lectura más reciente de cada borde. Las diferencias entre vuelos llegan a 45,3 cm. La inclinación de las chapas y los nervios son estimados.

Se siguieron cuatro segmentos del [muro 1302953189](https://www.openstreetmap.org/way/1302953189) y se mantuvieron los siete árboles cartografiados frente a él. El portón, el pavimento táctil, las cinco farolas, la disposición de los huecos en las [tres fachadas opuestas](media/diego-fachadas.jpg), los bordillos y las 36 posiciones ocupadas son interpretaciones visuales. Faltan vistas a pie de calle para contrastar estos detalles y los accesos del centro.

Datos de [© colaboradores de OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright) y del [PNOA de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y vuelos históricos © Instituto Geográfico Nacional de España. Las capturas son de JustDrive.

### Las dos pistas de baloncesto y el pabellón

El [extracto de OpenStreetMap](https://www.openstreetmap.org/copyright) identifica dos pistas de baloncesto, [1303693448](https://www.openstreetmap.org/way/1303693448) y [1303693449](https://www.openstreetmap.org/way/1303693449), y el [pabellón deportivo de una planta](https://www.openstreetmap.org/way/1303693450). En el simulador se conservan las cinco aristas compartidas entre esos tres recintos y la pista al sur. Se sustituyeron las superficies verdes genéricas y las ventanas residenciales del pabellón. Las tres pistas se apoyan a la misma altura de proyecto, unos 167,23 m, para evitar que el terreno atraviese el campo.

![Canastas, líneas y pabellón deportivo del colegio en el simulador](media/hoya-canastas.jpg)

El [análisis de las imágenes](../geo/patio_alto.py) usa tres recortes de 120 × 100 m para el colegio y otros tres de 140 × 80 m para la vía de servicio. Se solicitaron a 10 cm por píxel en EPSG 4083. Las [direcciones de descarga y huellas SHA-256](../geo/north.json) corresponden a los vuelos de 2018, 2021 y a la capa de máxima actualidad. Esta resolución de consulta no equivale a la exactitud del levantamiento.

* De las 22 posiciones de pintura buscadas, 17 se localizaron en las tres imágenes y cinco en dos. Se usó la mediana de las lecturas presentes. La mayor separación entre lecturas de una misma línea fue de 25,1 cm. Los rectángulos blancos miden en el modelo 11,95 × 17,25 m y 11,99 × 17,33 m. Se estimaron las líneas de fondo amarillas, el espesor de las marcas y la geometría de tableros, aros, redes, focos y vallado.
* La banda clara del techo comienza a 28,72 m en el eje largo de la pista sur. El extremo opuesto aparece a 40,32 m en 2018, 40,20 m en 2021 y 38,08 m en máxima actualidad. Se mantuvo la huella completa del pabellón y se sombreó la franja exterior. Esa diferencia por sí sola no demuestra un cambio de cubierta. La inclinación, los nervios y los huecos de la fachada son aproximaciones.

### El aparcamiento junto al colegio

La [vía de servicio 158895456](https://www.openstreetmap.org/way/158895456) parte de la calle Diego Betancor Suárez y termina junto a la plaza. En el extracto empleado carece de nombre, límite de velocidad, número de carriles y etiqueta de acceso. **Vía de servicio del colegio** es la descripción del punto de partida. Quedan por verificar el régimen de acceso, la señalización y las maniobras permitidas.

![Filas de coches y transición entre el asfalto y la plaza en JustDrive](media/hoya-plaza.jpg)

* En once intervalos de cinco metros se localizaron 27 transiciones de contraste al norte y 28 al sur entre los tres vuelos. El [ajuste](../core/patio-alto.json) da 6,205 m entre bordes en el tramo recto. El arco del fondo, la conexión con Diego Betancor Suárez, las tres farolas y la colocación de 26 vehículos son decisiones de modelado.
* En las imágenes de 2018 y 2021 hay dos centros claros con un anillo oscuro. Los radios aparentes de las zonas centrales son de 24,7 y 23,9 cm. En máxima actualidad un vehículo tapa la primera posición y la segunda carece de contraste concluyente. Se representaron como tapas de registro. Su función, material, desnivel y permanencia están por confirmar.
* Los jardines 1302946823 y 1302946822 delimitan el paso hacia la zona de juegos. Se buscaron 18 bandas de sombra en el hueco. Se localizaron ocho, 16 y 13 respectivamente. Catorce posiciones se repiten en dos o más imágenes. La separación ajustada es de 42,5 cm. Se modelaron [18 peldaños](media/hoya-gradas.jpg) con pasamanos. El número, la altura y el remate superior requieren inspección. Se mantienen los volúmenes generales de los edificios docentes al norte.

Fuentes de la reconstrucción · [© colaboradores de OpenStreetMap, ODbL](https://www.openstreetmap.org/copyright) y [PNOA de máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad) y vuelos históricos de 2018 y 2021 © Instituto Geográfico Nacional de España. Las capturas muestran el simulador.

### Salida sur de la lateral de Alférez

En Hoya del Enamorado se unen [la lateral de las viviendas](https://www.openstreetmap.org/way/429074817) y [la calzada de Alférez Provisional](https://www.openstreetmap.org/way/158805039) poco antes del cruce con La Feria. El grafo conserva las dos vías. La escena enlaza el tramo 188666, el 188665 y los tramos 56418 y 56419 entre las dos intersecciones. La unión con la geometría de La Feria se encuentra a 6,38 m del comienzo del 56419.

![Calzada e isleta desde la esquina del jardín](media/lateral-sur-vista.jpg)

El [análisis de la isleta](../geo/alferez_mouth.py) conserva el sistema de referencia del cruce de Germán Pirez. El origen se sitúa en E 456055,1 y N 3109168,4 de EPSG 4083. La distancia longitudinal crece hacia el sur y la transversal hacia el oeste. Se compararon las tres [ortofotos del PNOA del IGN](../geo/north.json) con 20 cm por píxel. El remuestreo cada 5 cm sirve para localizar cambios de brillo. La resolución efectiva sigue limitada por el vuelo.

| Lecturas que superaron el filtro | 2021 | 2018 | Máxima actualidad |
|---|---:|---:|---:|
| Secciones con ambos bordes de la isleta | 18/18 | 18/18 | 0/18 |
| Perfiles longitudinales de la punta | 10/10 | 10/10 | 0/10 |
| Perfiles de la línea central | 104/120 | 103/120 | 77/120 |
| Trazos junto a las viviendas | 11/19 | 12/19 | 5/19 |
| Trazos del lado opuesto | 14/14 | 13/14 | 10/14 |

Se promediaron los dos vuelos históricos para los bordes. El extremo se situó a unos 27,0 m del origen y 5,0 m al este del eje. La sombra en la capa de máxima actualidad impide repetir allí la lectura. Los [resultados](../core/alferez-mouth.json) conservan los huecos. Para las marcas de aparcamiento se tomó la primera detección disponible en el orden de la tabla. Quince de las diecinueve posiciones orientales tienen algún candidato. Las otras cuatro se interpolaron según la cadencia de la fila. El borde exterior, oculto por vehículos en varios puntos, sigue siendo aproximado.

![Pavimento y vegetación delante de las viviendas](media/lateral-sur-jardin.jpg)

En el [jardín 1309330388](https://www.openstreetmap.org/way/1309330388) se recuperaron los quince vértices del mapa y se midió la fracción de verde en 42 celdas de 2 m de lado con centro dentro del contorno. Se usaron veinte celdas interiores con al menos un 25 % de cobertura en dos vuelos. Cada grupo de hojas representa vegetación estimada. Se desconoce la especie y la altura real.

La malla de la isleta, la barandilla, la coronación del jardín, los huecos de los bajos, las farolas, las rejillas y la ocupación de las plazas son interpretaciones gráficas. Queda por comprobar en la calle la geometría vertical, la prioridad, la señalización y el régimen actual de circulación de la lateral.

### La confluencia de Germán Pirez y Alférez

Al sur de los pasos de peatones, [Germán Pirez](https://www.openstreetmap.org/way/158895468) sube por el lado de las pistas hasta [Alférez Provisional](https://www.openstreetmap.org/way/158805039). La reconstrucción prolonga la primera calle 21,83 m desde el borde del tramo previo y la segunda 56,02 m. Los dos recorridos comparten el asfalto al pasar la punta de la isleta.

![Vista de la confluencia hacia las pistas, con la vía de servicio junto a los bloques](media/confluencia-vista.jpg)

El [extractor](../geo/pirez_fork.py) utiliza las [tres ortofotos de Saramago](../geo/north.json) del PNOA del IGN. Toma como origen de Alférez el nodo común en E 456055,1 y N 3109168,4, en EPSG 4083. La distancia aumenta hacia el sur. En Germán Pirez se mide desde el [paso inferior](https://www.openstreetmap.org/node/1710195266) hacia el cruce. Las imágenes tienen 20 cm por píxel. Los perfiles se interpolan cada 5 cm para facilitar la comparación. La precisión sigue limitada por el vuelo, las sombras y el ajuste de los ejes.

| Señal medida | Máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|
| Diagonales con al menos tres perfiles y pendiente compatible | 18/19 | 19/19 | 19/19 |
| Trazos de la banda de aparcamiento | 8/14 | 12/14 | 14/14 |
| Secciones con borde oriental visible | 0/49 | 49/49 | 49/49 |
| Perfiles claros en la flecha de Germán Pirez | 8/9 | 9/9 | 9/9 |
| Perfiles claros en la flecha de Alférez | 0/9 | 9/9 | 9/9 |
| Lecturas de la barra en la posición histórica | 0/7 | 6/7 | 6/7 |
| Máximo de luminosidad en la banda del rótulo | 27,10 m | 24,15 m | 24,20 m |

Los [resultados](../core/pirez-fork.json) conservan los huecos. Para el cebreado y el aparcamiento se utiliza la primera lectura disponible en el orden de la tabla. Para el borde oriental y las flechas se toma 2021. El ancho de cada flecha se estima a partir de cortes de brillo. El dibujo lateral se aproxima a mano.

**La posición del STOP difiere entre vuelos.** El rótulo de la capa de máxima actualidad aparece unos tres metros más adelante. La barra histórica coincide en 2018 y 2021. Se eligió el conjunto de 2021 para mantener juntas las letras y la barra. El centro de la barra queda a 25,39 m del paso inferior y el ancho medio es de 44 cm. La [marca y la señal vertical](media/confluencia-stop.jpg) representan una práctica del simulador. Faltan una comprobación reciente de la pintura, la señalización vertical y los movimientos permitidos.

![Cebreado, dos pasos y separación de las calles alrededor de la isleta](media/confluencia-planta.jpg)

Se sigue el trazado del [cerramiento occidental](https://www.openstreetmap.org/way/1298176820). La altura y la reja son aproximadas, al igual que los perfiles del terreno, la plantación de la [isleta](media/confluencia-jardin.jpg), las tres farolas, las ocho rejillas y las posiciones de los dos coches aparcados. Quedan por ajustar el acceso por el oeste y el encuentro con el extremo sur de la lateral.

### El paso de las palmeras y la vía lateral de Alférez

Frente a la escalera hay un [paso en Alférez Provisional](https://www.openstreetmap.org/node/1710195274) y, más arriba, una [vía de servicio](https://www.openstreetmap.org/way/429074817) junto a las viviendas. La [calzada principal](https://www.openstreetmap.org/way/158805039) tiene dos carriles y un límite de 40 en el extracto local. La lateral se representa con un único carril de circulación compartido y espacio para aparcar. No se ha confirmado su régimen actual de circulación.

![Los dos pasos a distinta altura y el recorrido peatonal entre ellos](media/palmeras-enlace.jpg)

El [análisis de Saramago](../geo/palm_crossing.py) usa las tres [ortofotos PNOA](../geo/north.json) a 20 cm por píxel. El origen es E 456059, N 3109202,2 en EPSG 4083. La distancia longitudinal crece hacia el sur siguiendo el eje anterior al paso. Se interpolan muestras cada 5 cm para leer perfiles en el mismo sitio. La sombra de las viviendas y las copas ocultan parte de la pintura. Los [resultados de cada vuelo](../core/palm-crossing.json) conservan los perfiles sin respuesta.

| Evidencia | Máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|
| Centros transversales emparejados | 9/9 | 9/9 | 9/9 |
| Franjas con los dos extremos detectados | 8/9 | 3/9 | 9/9 |
| Diagonales del cebreado al norte | 4/4 | 0/4 | 0/4 |
| Perfiles sobre los cuerpos de las dos flechas | 10 y 10 | 0 y 0 | 0 y 0 |
| Línea central de 65 a 37 m antes del paso | 0/29 | 28/29 | 27/29 |
| Línea central de 30 a 18 m antes del paso | 13/13 | 1/13 | 0/13 |
| Dos bordes separados en ese mismo intervalo | 0/13 | 10/13 | 11/13 |

En la [octava franja desde el lado de las viviendas](media/palmeras-cenital.jpg) se usan el centro y el ancho de 2021. Su longitud estimada de 3,71 m es la media de las dos contiguas del vuelo de máxima actualidad. En las otras ocho se conserva el contorno medido en ese vuelo. Las longitudes oscilan entre 3,40 y 4,04 m. Se usa el eje histórico al norte y se cambia al reciente antes de la bifurcación del cebreado. Dos diagonales del lado sur se prolongan por semejanza. Los óvalos se distinguen parcialmente. Los dígitos se deducen del atributo vial. Al faltar evidencia de una barra independiente de detención se usa una distancia virtual de 1,62 m respecto al límite del paso.

La [fachada escalonada](media/palmeras-garajes.jpg) sigue los retranqueos de dos huellas. Los portales, persianas, rejillas de ventilación y revestimientos son interpretaciones. También se estiman la anchura del carril lateral, el muro, las barandillas, las diez luminarias, las veinte rejillas y la distribución de los 18 coches estacionados en la principal y [13 en la lateral](#aparcamiento-en-la-lateral-de-alférez). Sigue pendiente la comprobación en calle de pendientes, sentidos y prioridades.

### Las tres pistas y el paso de Germán Pirez hacia Alférez

Al subir desde la curva del aparcamiento se ven tres pistas bajo la calzada y un [paso en Germán Pirez](https://www.openstreetmap.org/node/1710195266) a la altura de otro [paso en Alférez](https://www.openstreetmap.org/node/1710195274). El tramo ajustado termina 16 m después del primer nodo. El paso de la segunda calzada se describe en el apartado anterior. Desde ahí los carriles continúan por [la confluencia](#la-confluencia-de-germán-pirez-y-alférez).

El [análisis](../geo/pirez_rise.py) usa las tres [ortofotos PNOA de Saramago](../geo/north.json) a 20 cm por píxel. Los resultados incluyen [las ausencias y los perfiles por vuelo](../core/pirez-rise.json). El muestreo interpolado cada 5 cm permite comparar perfiles en el mismo eje. La resolución de origen limita la interpretación de las medidas.

| Evidencia | Máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|
| Franjas emparejadas en el paso de Germán Pirez | 6/6 | 6/6 | 5/6 |
| Barras transversales | 2/2 | 0/2 | 0/2 |
| Perfiles sobre el eje de la flecha | 16/17 | 0/17 | 0/17 |
| Perfiles válidos del bordillo oeste | 77/77 | 77/77 | 58/77 |
| Líneas largas de las tres pistas | 5/6 | 6/6 | 5/6 |
| Líneas de fondo y centrales | 5/9 | 8/9 | 7/9 |

![Franjas, dos barras, aceras y rebajes vistos desde arriba](media/subida-cenital.jpg)

En el eje del nodo, girado 1,29 rad desde el este hacia el sur, se buscaron seis picos separados aproximadamente un metro. Para cada uno se comparó la parte central con dos flancos a medio metro. En máxima actualidad los anchos aparentes van de 0,512 a 0,561 m y las longitudes de 4,10 a 4,35 m. El centro de las dos franjas extremas está desplazado 0,778 m hacia el este del eje de referencia. Los centros de las barras se sitúan a −3,10 y +5,11 m del nodo. En los vuelos históricos no se supera el umbral de 48 niveles de prominencia para esas dos marcas. El trazo de la flecha se distingue en máxima actualidad y se ha estimado la punta.

Se examinó un perfil transversal por metro durante 77 m, buscando una caída de más de 44 niveles en 40 cm cerca del supuesto borde del asfalto. Al comparar con el bordillo modelado, las medianas de la discrepancia lateral son de 9,0 cm en máxima actualidad, 8,8 cm en 2021 y 21,3 cm en 2018. La diferencia máxima llega a 68 cm. El borde se suaviza antes del paso para mantener el giro continuo. Las sombras y el uso de la misma imagen para ajustar y evaluar el trazado impiden tomar estas diferencias por un error topográfico independiente.

![Pistas de Saramago y desgaste del pavimento en el simulador](media/subida-pistas.jpg)

Las tres huellas de OSM corresponden a [la pista oeste](https://www.openstreetmap.org/way/1482039264), [la central](https://www.openstreetmap.org/way/1482039265) y [la este](https://www.openstreetmap.org/way/1482039266). El eje de las pistas parte de E 455963,55 y N 3109279,44 en EPSG 4083 y gira 0,139 rad respecto al este. El vuelo de 2021 permite ajustar 14 de las 15 líneas principales. El fondo sur de la pista central se completa con máxima actualidad. Las áreas curvas, las líneas interiores, el desgaste y las porterías se interpretan visualmente. El uso actual de las pistas queda por verificar.

Se usan 32 de 124 celdas oscuras de 2 × 2 m en las pistas para simular matorrales. Solo se conservan las que repiten la respuesta en al menos un vuelo histórico. En la franja entre calzadas se toman 111 celdas con más del 22 % de píxeles de tono verde en 2021. Otras fechas corroboran 96. La vegetación, las sombras y los vehículos pueden producir respuestas parecidas.

Las cotas del terreno sugieren un desnivel entre los dos pasos. Se ha representado el [enlace entre las palmeras](media/subida-palmeras.jpg) como una escalera de 15 peldaños con dos pasamanos. El tipo de enlace, las dos palmeras y sus bases, los ocho sumideros, las cuatro farolas, la caída transversal y los alzados de los muros son interpretaciones del entorno. Quedan por contrastar a pie de calle.

### El aparcamiento en batería de Germán Pirez

Al este del paso de peatones se abre un [aparcamiento](https://www.openstreetmap.org/way/1482038869) entre el arbolado y las viviendas. El [análisis](../geo/pirez_court.py) reutiliza los tres recortes de Saramago del [inventario de ortofotos](../geo/north.json) del PNOA, con 20 cm por píxel. El origen es E 456000, N 3109350 en EPSG 4083. El eje local de las abscisas apunta al este con un giro de 0,165 rad hacia el sur. La malla de lectura de 5 cm interpola los píxeles de la fuente y conserva la incertidumbre original.

![Acceso al aparcamiento y límites de las plazas en la simulación](media/german-cenital.jpg)

En cada fila se buscaron separaciones próximas a 2,50 m, con una tolerancia de 24 cm. Se comparó la luminosidad de cada raya con la de sus dos flancos a 35 cm. Se exigió contraste en al menos el 54 % de los perfiles y una mediana de 17 niveles al oeste o cinco al este, donde la fachada proyecta sombra. Estos son los [resultados por vuelo](../core/pirez-court.json). Los denominadores son los candidatos evaluados.

| Rasgo | Máxima actualidad | 2021 | 2018 |
|---|---:|---:|---:|
| Divisiones de la fila oeste | 10/12 | 5/12 | 5/12 |
| Divisiones de la fila este | 10/18 | 12/18 | 12/18 |
| Transición entre asfalto y plaza peatonal | 10/225 | 224/225 | 225/225 |
| Juntas transversales del pavimento | 0/10 | 10/10 | 9/10 |
| Perfiles sobre la junta longitudinal | 0/7 | 7/7 | 7/7 |
| Coronación del muro del instituto | 186/190 | 183/190 | 172/190 |
| Trazo oblicuo en el carril de subida | 22/22 | 0/22 | 0/22 |

Con las detecciones de máxima actualidad se ajustó una recta por fila. Los intervalos estimados son 2,498 y 2,501 m. Se usaron directamente 19 rayas a menos de 14 cm del ajuste y se completaron las otras once por regularidad. La distribución de 11 plazas al oeste y 17 al este es una hipótesis. También se estimaron el ancho de pintura de 10,9 cm, la profundidad de 4,92 m y la ocupación. Los 17 turismos son modelos del juego.

En el vuelo de 2021 el límite de la plaza elevada se sitúa en 16,05 m y la junta longitudinal en 20,70 m. En 2018 se sitúan en 16,10 y 20,85 m. Se tomó el trazado de 2021 por la visibilidad de las diez juntas. Las dos fachadas siguen las huellas de la capa de Las Palmas. Los colores, las rejas, los portales, los balcones y el reparto en cinco y nueve plantas son aproximaciones visuales.

![Despiece de la plaza y accesos a las viviendas](media/german-plaza.jpg)

En el lado del instituto se ajustó el borde superior claro del muro entre los metros 4 y 42. Se usó el ajuste de 2021, con ordenada 20,623 m y pendiente en planta de 0,620. La mediana del residuo absoluto es de 3,8 cm en ese vuelo, 4,6 cm en 2018 y 34,1 cm en máxima actualidad. Es una medida de dispersión interna. La posición absoluta, el retranqueo al pie del muro y la altura de la valla requieren mediciones de campo.

En 78 celdas de 2 × 2 m más del 24 % de los píxeles tienen tonos verdes en máxima actualidad. Once repiten el criterio en algún vuelo anterior. Una mancha roja de 217 muestras solo aparece en máxima actualidad. Se representa como una pequeña cubierta. El tipo de vegetación y el uso de esa construcción quedan abiertos.

![Flecha interpretada en el carril de subida y cerramiento del instituto](media/german-flecha.jpg)

La flecha se basa en un tramo claro que solo aparece en máxima actualidad. Los perfiles comparan su eje con los flancos a 46 cm y exigen más de 22 niveles de contraste. La punta y la longitud total se han estimado. Se conserva el doble sentido de la [vía importada](https://www.openstreetmap.org/way/158895468) hasta verificar las señales, el ancho de los carriles y el acceso al aparcamiento.

## Lateral de Hoya y galerías de Pintor Felo Monzón

Desde el nodo 11456618118 de la vía OSM 158895500 se siguen 46,11 m del lateral de Hoya. El [perfil](../core/hoya-service.json) conserva las lecturas por separado de PNOA 2021 y de máxima actualidad. Con los recortes indicados en [north.json](../geo/north.json) se puede repetir la extracción desde la raíz con `.venv/bin/python geo/hoya_service.py`. Cada cuatro metros se busca la subida de intensidad al salir de la franja oscura. Se evita el lado oculto por el edificio y se descarta la lectura discordante a los 30 m. Los diez pares aceptados sitúan el borde medio entre 3,15 y 3,65 m del eje. El píxel es de 20 cm. El muestreo a 5 cm no confiere precisión centimétrica a los datos.

La acera y el bordillo siguen la rasante del juego. En la unión de los tramos 20020 y 20021 se cierra una abertura de entre 35 y 56 cm. Dos bandas transversales visibles en ambos vuelos se representan a 16,95 y 24,75 m del origen sin asignarles una función vial. Se conservan el eje, las restricciones de la red y el modelo de contacto. Queda por medir el desnivel lateral, el rebaje en la esquina y el retranqueo real de la fachada.

![Acera, borde de la calzada y edificio escalonado del lateral de Hoya](media/hoya-lateral-41.jpg)

Las viviendas incorporan zócalo, barandilla y armario ventilado en la fachada lateral. Los huecos con persianas llevan guías, cajón y lama inferior. En Siete Palmas los postes se estrechan hacia el brazo curvo y se distingue el cuerpo óptico. La iluminación sigue en las posiciones anteriores. En las galerías se reparten trece rótulos y trece láminas entre ocho accesos del frente norte y cinco del sur. Los cuatro motivos son diseños originales. Los acabados, la actividad comercial y el uso de cada puerta quedan por contrastar a pie de calle.

![Vitrinas y acceso acristalado de la galería norte](media/felo-vitrinas-41.jpg)

![Galería sur con lluvia de noche](media/felo-galeria-noche-41.jpg)

## Paradas de Felo y accesos de Hoya

El [extractor](../geo/commercial.py) lee el PBF de OpenStreetMap fijado por [huella](../geo/sources.json) y conserva [siete fichas de parada](../core/commercial.json) y [dos hidrantes](../apps/web/hydrants.json). Las imágenes de esta sección son capturas del simulador del 30 de diciembre de 2026.

| Referencia | Nombre abreviado | Atributos presentes |
| --- | --- | --- |
| 725 | C. C. Siete Palmas | Sin marquesina |
| 636 | Felo Monzón, 37 | Marquesina, banco y papelera |
| 101011 y 101032 | Siete Palmas | Marquesina, banco y papelera en ambas |
| 704 | Hoya de la Gallina | Marquesina, banco y papelera. Sin iluminación propia ni pavimento táctil |
| 736 | Hipercor | Marquesina y banco |
| 624 | Frente Hipercor | Marquesina, banco, papelera y pavimento táctil |

Los [postes](../apps/web/albahaca.ts) se desplazan hacia el interior cuando el eje del poste cae a menos de 69 cm del bordillo reconstruido. El ajuste afecta a la 725. La menor separación longitudinal entre postes contiguos es de 3,56 m. Se reservan 3,44 m para cada cubierta. Los dos bancos contiguos conservan su propio respaldo y apoyos. Las bandas del vidrio, el tamaño de las piezas, las papeleras adosadas y los acabados son interpretaciones. En la 624 se modelan tres metros de baldosa táctil a la altura de la acera. En las cinco marquesinas sin dato explícito de iluminación, las luces bajo el techo son una hipótesis visual. No se simulan horarios a partir de los paneles.

![Paradas 101011 y 704 en el paseo de Felo](media/felo-marquesinas-704.jpg)

![Franja táctil junto al embarque de la 624](media/felo-tactil-624.jpg)

El [mobiliario](../apps/web/felo-stops.ts) incorpora los nodos 12402983713 y 12650413111. El primero indica color rojo, el segundo indica pilar en acera. Se ha empleado un modelo de pilar rojo de 92 cm para ambos. La cota parte del relieve local y una elevación estimada de la acera. Los 19 postes y soportes y los dos hidrantes tienen contacto físico con aviso. El juego no descuenta puntos por estos contactos. Falta medir los objetos y confirmar su estado sobre el terreno.

![Hidrante del sector norte visto desde el bordillo](media/felo-hidrante.jpg)

En la galería sur se añadieron lamas inclinadas, juntas, cerco y zócalo a las partes ciegas de planta baja. Las puertas y los huecos de los escaparates mantienen su posición. En los tres bloques de Hoya, las bajantes tienen codos, enchufes y abrazaderas. Los tres accesos que dan a la calle incorporan armarios de servicio ventilados y apliques en las jambas. Las luminarias siguen el ciclo de luz de la calle. La forma y el lugar de estos elementos de acabado se han estimado dentro de la envolvente existente.

![Galería sur y paños ventilados desde el paseo](media/felo-lamas-sur.jpg)

![Entrada de Hoya con lluvia nocturna](media/hoya-apliques.jpg)

## Toldos, marquesina y bordillos en Siete Palmas y Hoya

En la calle Hoya del Enamorado se conservan los **294 balcones** de los tres bloques. En 64 huecos de las plantas altas se ha añadido un toldo de lona con brazos, rodillo, caída y dobladillo. Su posición depende del edificio, el piso y el hueco. Al reducir el detalle se mantienen los extremos del faldón. Las entradas a pie de calle quedan libres.

| Hoya junto al parque | La misma fachada de noche |
| --- | --- |
| ![Toldos, jardineras y lamas sobre los balcones](media/hoya-toldos.jpg) | ![Fachada en lluvia con ventanas encendidas](media/hoya-toldos-lluvia.jpg) |

En la avenida Pintor Felo Monzón, dos filas de luminarias siguen la cubierta inclinada del paseo sur. Se calculó cada anclaje sobre los triángulos del techo para que la luz siga su pendiente. Los escaparates de ambos edificios incorporan banderolas, rejillas en el mecanismo de las puertas y guías en el umbral. La luz de las banderolas y de la marquesina se activa con el alumbrado del simulador.

| Paseo comercial sur | Iluminación nocturna |
| --- | --- |
| ![Cubierta del paseo sur, tienda y marco de las correderas](media/felo-luminarias.jpg) | ![Luminarias bajo la cubierta y acceso durante la lluvia](media/felo-luminarias-noche.jpg) |

Las juntas del bordillo siguen el eje de cada calle, pasan del canto a la cara vertical y continúan por los [rebajes](media/felo-rebaje.jpg). La parte baja se oscurece junto a la cuneta. La separación de un metro, los acabados del hormigón y la humedad son parámetros visuales. Se conservan las cotas de contacto que utilizan los neumáticos.

| Hoya del Enamorado | Pintor Felo Monzón |
| --- | --- |
| ![Bisel y encuentro con la acera junto a la rejilla de Hoya](media/hoya-juntas.jpg) | ![Juntas sobre el borde de la calzada junto al centro comercial](media/felo-juntas.jpg) |

Las imágenes son capturas del simulador. Se reutilizan las huellas, la cubierta y los ejes de la reconstrucción geográfica anterior. Las banderolas, las lámparas y los toldos son una interpretación. Su cantidad, posición y aspecto en la calle requieren una visita o fotografías de referencia.

## De los portales de Hoya a los escaparates de Siete Palmas

En los tres bloques junto a **Hoya del Enamorado**, la acera sigue los entrantes y salientes de la planta del edificio. Se ha cerrado el hueco de 11 mm entre la pieza interior del bordillo y las losas. En las rampas del paso de peatones las dos alturas convergen. La sombra al pie de la fachada se calcula a partir de la distancia de cada vértice a los muros.

![Bloques, alcorques y balcones del modelo de Hoya](media/hoya-barandillas.jpg)

Los seis portales tienen tiradores, bisagras, portero y un vestíbulo visible a través del cristal. En los tres de la calle, el centro del dintel también determina dónde recibe luz el pavimento al anochecer. Los balcones proyectan sombra sobre la pared y las persianas muestran el pliegue de las lamas.

| Entrada de día | La misma entrada de noche, con lluvia |
| --- | --- |
| ![Portero y acceso con la acera a nivel](media/hoya-portal-acera.jpg) | ![Luz del portal y buzones de Hoya](media/hoya-portal-noche.jpg) |

En **Pintor Felo Monzón**, los escaparates muestran estantes, libros, ropa y cerámica. Al pasar cambia el ángulo desde el que se ve el interior. Las juntas de la acera se mantienen fijas al mover la cámara. Al caer la tarde, la luz de los locales se atenúa con la distancia al cristal y se interrumpe al pie de los pilares.

| Galería comercial de día | Galería de noche, con lluvia |
| --- | --- |
| ![Losas, puertas y expositores bajo la marquesina](media/felo-galeria-comercios.jpg) | ![Iluminación del paseo junto a los locales](media/felo-escaparates-lluvia.jpg) |

Las capturas proceden de Chrome a 1360 × 808. Para repetirlas con el servidor local de Vite en marcha, ejecuta `node tools/park-front.mjs --jpeg entradaHoya houses balconies` y `node tools/park-front.mjs --jpeg --mall doors sliding southDoors mall`. Añade `--night --rain` para la segunda iluminación.

![El frente residencial bajo la lluvia, visto desde la calzada](media/hoya-bloques-lluvia.jpg)

Las huellas importadas orientan las fachadas. El color, los interiores, la mercancía, los soportes, la luz, los retranqueos y los remates son interpretaciones del modelo. Las vistas no documentan ocupantes ni negocios reales. Siguen pendientes los alzados, el mobiliario y las cotas medidos en la calle.

## Acera comercial y portales de Hoya

En **Pintor Felo Monzón**, el paseo terminaba a 16,13 m del eje. Algunas fachadas quedan más atrás. Al colocar los umbrales sobre el terreno, una vista desde el edificio sur dejó a la vista un hueco bajo la puerta. El [nuevo borde posterior](../apps/web/shop-walk.ts) sigue las aristas 9 a 18 del contorno norte y 0 a 1 del sur, proyectadas sobre los ejes de la avenida. La interpolación conserva los bordillos, los pasos de peatones y las trazas de los carriles. El pavimento entra hasta 46 cm bajo la fachada para cerrar la junta. En los extremos enlaza con la geometría anterior.

![Acera, escaparates y columnas al norte de la avenida](media/felo-paseo-norte.jpg)

Las 13 puertas de cristal se sitúan donde el pasillo interior coincide con un paño completo y no se interpone un pilar. Ocho pertenecen al edificio norte y cinco al sur. Los pilares se apoyan a la cota de su propia base. El bastidor incluye los perfiles de las dos hojas, franjas de contraste, guía y detector. [Vista del sur](media/felo-paseo-sur.jpg) y [vista nocturna bajo el rótulo](media/felo-acceso-noche.jpg).

En **Hoya del Enamorado**, los tres bloques junto al parque conservan los huecos y las losas de los balcones. De cerca se ven los travesaños, el remate de las barandillas, algunas jardineras, la piedra de las jambas y el marco bajo las marquesinas. [Detalle del portal](media/hoya-portal-calle.jpg).

![Barandillas y vegetación en Hoya](media/hoya-balcones-cerca.jpg)

Las huellas se toman de los contornos existentes en el proyecto. El acabado, la situación de las puertas comerciales, las plantas y sus macetas son interpretaciones gráficas. No acreditan el acceso a un establecimiento ni la altura real de un peldaño. Los nuevos elementos no aportan reglas de examen.

## Balcones de Hoya y planta baja de Felo Monzón

Los tres bloques junto al parque conservan su distribución de huecos y las seis entradas. El modelo recorta la pared en las 294 ventanas de balcón y añade jambas, dintel, alféizar y sombra bajo la losa. El vidrio se sitúa 17,5 cm por detrás del plano de fachada. Ese retranqueo es una decisión de modelado. Falta medirlo en obra.

En Felo Monzón, la altura de referencia de cada grupo de escaparates procede de la rasante del modelo, muestreada a 2,1 m del frente. Se añade un resalto estimado de 16 cm. La planta alta se referencia al forjado para que el edificio mantenga la horizontal. Los fondos de tienda, los expositores, los pasillos y la luz interior son interpretaciones visuales. Faltan las cotas topográficas de cada acceso y los alzados de los locales.

El [análisis de medianeras](../tools/audit-fronts.mjs) compara los contornos de la red base y las incorporaciones locales, incluidos los sectores vecinos. En Hoya localiza 27 intervalos de contacto parcial sobre 24 lados de 15 contornos. En el entorno de Felo localiza 67 intervalos sobre 60 lados de 44 contornos. El recuento corresponde a cada lado orientado y puede incluir ambas caras de la misma pared. Se han evitado huecos en la parte coincidente sin cerrar la porción expuesta. Las coincidencias geométricas requieren contraste sobre el terreno, especialmente en las juntas estrechas y los cambios de altura.

## Extremos de las discontinuas en Hoya y Siete Palmas

La segunda lectura del eje de Hoya del Enamorado y de las cuatro calzadas comerciales de Pintor Felo Monzón compara las tomas de 2021 y de máxima actualidad de [PNOA, IGN](../geo/north.json). El [extractor](../geo/dash_ends.py) comprueba las huellas de los cuatro ficheros locales. Sobre los ejes ya ajustados busca el máximo de intensidad en 40 cm y le resta el más claro de los dos fondos laterales. Delimita el trazo a medio contraste entre el interior y los dos huecos contiguos. Rechaza manchas ambiguas, intensidades débiles y longitudes incompatibles con la serie.

Solo se actualiza un trazo si aparecen los dos extremos en ambos vuelos y la separación de cada par no supera 30 cm. La [tabla de observaciones](../core/dash-ends.json) guarda el índice en la serie original, el inicio y fin en 2021 y los dos límites en máxima actualidad, en metros. Se aplica el punto medio de cada pareja. El índice comercial incluye los intervalos recortados al aproximarse a los pasos.

| Vía OSM | Trazos ajustados | Mediana de discrepancia entre vuelos | Máximo cambio de un extremo en el simulador |
|---|---:|---:|---:|
| 32196776, Hoya | 10 | 15 cm | 18 cm |
| 31545092, Siete Palmas | 7 | 15 cm | 47,5 cm |
| 31545102, Siete Palmas | 4 | 5 cm | 59,5 cm |
| 1332411819, Hipercor | 5 | 15 cm | 55 cm |
| 197021776, Hipercor | 10 | 5,5 cm | 64 cm |

Se mantienen el ancho, el desplazamiento transversal, los demás trazos y el hueco sin evidencia cerca de −90 m en Hoya. Los límites alimentan tanto la textura de calzada como el área pintada bajo cada rueda. La interpolación cada 5 cm sigue partiendo de píxeles de 20 cm. El acuerdo entre imágenes no mide la precisión absoluta sobre el terreno ni identifica repintados posteriores.

## Manuel de Falla y reductores

Se cruzan las vías y nodos de [OSM](https://www.openstreetmap.org/copyright) con el [extracto derivado de 158 registros](../core/calming.json) de tipo plataforma, lomo, resalto corto o banda transversal. La [selección](../core/calming.ts) exige dos brazos vinculados por ID de vía y extremo común, con un giro máximo de 0,45 radianes y margen de 2,25 m más allá del perfil. Omite estructuras y glorietas. Se activan 145 posiciones insulares y quedan 13 excluidas. El inventario depende de las etiquetas y de la cobertura del mapa.

| Perfil | Puntos activos | Geometría adoptada |
|---|---:|---|
| Plataforma | 72 | 10 cm de altura, una meseta de 4 m por defecto y rampas de 1 a 2,5 m |
| Lomo | 26 | 6 cm en el centro y parábola de 4 m |
| Resalto corto | 37 | 3 o 5 cm, con longitudes de 0,6 o 1,2 m |
| Bandas | 10 | Cinco franjas de 12 mm de alto, con 0,75 m entre centros |

El perfil entero debe caber entre los dos segmentos del nodo. Cuando solo falta margen para el cambio de tramo, se admite un segmento adicional de la misma vía OSM, con el mismo sentido de digitalización, sin ramales y con un cambio de dirección máximo de 0,1 radianes. Esta revisión recuperó los nodos 3709344666 en Avenida Alejandro del Castillo, 14188737183 en Pedro González García y los dos resaltos 12099639982 y 12099639983 de la vía 45757677. Se comparte el contacto en la transición y se genera una sola malla por dispositivo.

El índice `net.devices.omitted` permite revisar los descartes. Hay cinco en glorietas, siete con geometría o márgenes insuficientes y uno, el 11494503119, sin la vía 249351845 en la red actual. No se trasladó a la calle más cercana.

Las dimensiones de los tres primeros modelos se inspiran en la [Orden FOM/3053/2008, apartado 3.3.2](https://www.boe.es/buscar/doc.php?id=BOE-A-2008-17255), referida a la red estatal. Se estima la rampa a partir de la velocidad cartografiada, con 1 m por defecto. Las alturas, las rampas y el pintado de advertencia no se han medido en las vías municipales. Las bandas son una hipótesis de simulación.

En [el primer paso de Manuel de Falla](https://www.openstreetmap.org/node/370353877) y [el segundo](https://www.openstreetmap.org/node/370353879), se leen dos perfiles en una consulta de PNOA de 300 × 360 m a 25 cm por píxel. Se escogen los ejes manualmente, se busca la serie continua de filas brillantes y se miden máximos de intensidad a lo ancho. Resultan 11 y 9 franjas visibles. Las longitudes aproximadas de la pintura, 5,5 y 5,2 m, sirven para ajustar las dos mesetas. La imagen no permite deducir la pendiente de las rampas ni resolver las partes tapadas. Se modelan bandas laterales de 2,15 m y ocupación ficticia con 39 coches. Junto al parque se añadieron 18 coches al lado oriental de Hoya.

El [extractor de reductores](../geo/calming.py) usa las mismas vías que el resto del simulador. Los dos [recortes de referencia y sus huellas](../geo/north.json) se descargan para la comprobación local. El juego emplea las medidas derivadas y conserva los identificadores del mapa.

![Aproximación al primer resalto en la demostración del compacto](media/manuel-de-falla.jpg)

## Ciudad Deportiva de Siete Palmas

La revisión web posterior a 0.3.0 conserva los vértices de 44 huellas del sector 45_11 para reconocer las piezas deportivas. El [índice generado](../apps/web/venues.json) solo da una coincidencia si todos los vértices coinciden con la geometría revisada. No modifica los identificadores de los recorridos. La ortofoto muestra la configuración de tribuna con cubierta occidental y el resto del graderío al aire libre. Se representa esa configuración. [El proyecto de reforma](https://bis211.com/proyecto/estadio-de-gran-canaria/) requiere su propia reconstrucción y revisión de las obras y de las afecciones al tráfico.

* El [graderío](https://www.openstreetmap.org/way/838329801) se reconstruye cortando el contorno con rayos desde el centro del [terreno de juego](https://www.openstreetmap.org/way/838329851). La [cubierta](https://www.openstreetmap.org/way/838660717) tiene estructura y apoyos independientes. El MDT sitúa el césped cerca de los 192 m y parte de la explanada unos 19 m por encima. Se usaron como referencias la [ficha del estadio](https://xxegc.ciudaddeportivagc.com/genesis/datos-generales.php) para la altura de los mástiles y la [descripción de la iluminación](https://www.atlanticohoy.com/gran-canaria/estadio-gran-canaria-estrena-iluminacion-ultima-generacion-temporada-2024-25_1535397_102_amp.html) para su distribución general. Las posiciones exactas, el número de filas, los módulos de las puertas y la estructura de la tribuna son estimados.
* El [Arena](https://www.openstreetmap.org/way/289163235) toma centro y orientación de su huella. La [memoria de los arquitectos](https://mmft2018.arquitectosgrancanaria.es/proyectos/grancanaria_arena/) establece un cuerpo de 123,5 × 93 m, 21 m sobre la calle occidental, un hueco sur de 90 × 12 m y 12,36 m de desnivel entre plazas. Se ha modelado el volumen exterior, rampas, lucernario y paneles. No se conoce cada apoyo o panel ni la cota exacta de cada puerta.

Las capturas de Chrome muestran los dos puntos de vista después de frenar y girar la cámara en la versión web. Las aproximaciones a los edificios parten de una calle de la red, sin certificar las condiciones de la vía real.

![Tribuna desde Matías Vega Guerra](media/estadio.jpg)

![Gran Canaria Arena desde la calzada](media/arena.jpg)

### Matías Vega Guerra y el paso del Arena

[Matías Vega Guerra](https://www.openstreetmap.org/way/822224350) tiene dos carriles en este tramo. El [extractor](../geo/matias.py) sitúa el origen en el paso sur. La referencia longitudinal crece hacia el norte a lo largo de la recta de 335,986 m hasta el paso del Arena. Los desplazamientos positivos apuntan al recinto. La calzada modelada cubre 581,85 m sobre esa referencia, desde −9,08 hasta 572,77 m. El eje sigue ocho puntos del grafo y gira unos 9,3° hacia la izquierda en la aproximación al tercer paso.

El [análisis de la pintura](../geo/arena_marks.py) emplea dos recortes de 400 × 730 m del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), uno de 2021 y otro de máxima actualidad. [El manifiesto](../geo/north.json) conserva las peticiones y huellas SHA-256. Los recortes tienen 20 cm por píxel. Las separaciones menores en las tablas proceden de interpolar intensidades. El nombre del servicio de máxima actualidad no permite fechar el vuelo ni acreditar el estado actual de las obras.

| Paso y nodo de OpenStreetMap | Longitud estimada | Franjas en 2021 y en máxima actualidad | Diferencia máxima entre centros emparejados |
|---|---:|---:|---:|
| [Sur, junto al estadio](https://www.openstreetmap.org/node/2927179394) | 3,10 m | 6 y 7 | 0,13 m |
| [Central, acceso al Arena](https://www.openstreetmap.org/node/4275735105) | 4,00 m | 7 y 7 | 0,13 m |
| [Norte, en curva](https://www.openstreetmap.org/node/2927179400) | 4,05 m | 7 y 7 | 0,20 m |

* Se promedian trece perfiles por paso y se mide la anchura de cada máximo a media prominencia. Los límites longitudinales son los de la banda clara continua que incluye el nodo. En el norte se utiliza la tangente de entrada. La simulación adopta las 21 franjas del segundo recorte, con anchuras aparentes entre 0,38 y 0,58 m. Queda sin resolver la franja del extremo oeste del paso sur en 2021. Aquí y en la vía ciclista, las diferencias entre vuelos sirven para comparar interpretaciones de las imágenes.
* Aparecen dos bandas transversales en el paso sur y nueve barras más estrechas sobre el itinerario ciclista en cada uno de los otros dos. Para la línea central se usa una continua estimada de 3,50 a 305,45 m. Se conserva el desplazamiento medio de las medianas de los dos vuelos en las ventanas con señal suficiente. Más al norte coinciden 24 trazos discontinuos en los dos recortes. Se identificaron otros 18 en el borde de la entrada lateral. El brillo permite situar tres pares de óvalos y cuatro pares de flechas. La cifra 40 procede de la etiqueta de velocidad de la vía. El dibujo de los símbolos, la anchura de las líneas y el perfil de los bordillos son estimaciones. Estas marcas no activan sanciones.
* La etiqueta de la calzada sitúa la vía ciclista a la izquierda. Se sigue el [trazado segregado](https://www.openstreetmap.org/way/756948385) al este, visible en ambas imágenes. Se conservan 30 perfiles de color rojo y se añaden nueve hacia los extremos. Se adopta una anchura mediana de 2,10 m. Entre los perfiles de 263 y 307 m se estima el centro en nueve secciones a partir de los dos bordes de la franja verde contigua. Cada vuelo se calibra en cinco secciones rojas que rodean el acceso gris. La discrepancia máxima entre ambas estimaciones antes del suavizado es de 0,49 m. La curva final interpola 48 puntos entre 38 y 573 m. Al comparar por interpolación lineal con nueve nodos OSM, la diferencia transversal máxima es de 0,86 m. Queda por medir el eje de la parte gris sobre el terreno.
* Se conserva el contorno del [edificio occidental](https://www.openstreetmap.org/way/834348985) junto al [cementerio de San Lázaro](https://www.openstreetmap.org/way/31508278). El remate sigue la rasante. Otras once huellas reciben una altura baja estimada y se omiten las ventanas residenciales generadas. Las piezas de fábrica y los detalles del muro son interpretaciones.
* La explanada sur, los dos accesos laterales y la plaza norte usan la diferencia de altura de la memoria del Arena. Se rebaja la malla de terreno visible debajo de las plataformas sin cambiar la física de la calzada. Se modelan los dos tramos de [escalera norte del acceso](https://www.openstreetmap.org/way/1046957684) y [escalera sur](https://www.openstreetmap.org/way/1046957687), los jardines [lateral](https://www.openstreetmap.org/way/1299806909) y [norte](https://www.openstreetmap.org/way/1299806910), las posiciones de arbolado y la superficie oscura entre 72 y 129,5 m de desplazamiento transversal en la parte central de la plaza norte. La especie de las palmeras, los límites en sombra, los peldaños, el letrero, las cerchas y los acabados son estimados. Se conservan las limitaciones de fecha y obra de la revisión del estadio.

El [parterre](https://www.openstreetmap.org/way/1214576057) situado junto a la tribuna sigue el contorno de OSM. La vegetación baja, los accesos acristalados, las luces, el muro que sostiene la explanada alta y la unión de la plaza norte con el terreno son interpretaciones. Se conserva el desnivel publicado de 12,36 m entre plazas. Los nuevos encuentros con el terreno son visuales y quedan pendientes de medición independiente.

![Paso norte, aceras y continuación por la vía ciclista](media/matias-norte.jpg)

![Tramo gris y acceso lateral frente a la explanada alta](media/matias-acceso.jpg)

![Cristaleras y cubierta sobre la entrada al Gran Canaria Arena](media/matias-vestibulo.jpg)

## Acceso este del estadio

En la calle Fondos del Segura de Siete Palmas, el [análisis del paso](../geo/tribuna.py) utiliza las tres ortofotos de [la misma serie](#fondos-del-segura) del IGN. Se comparan las imágenes en el marco de las plazas en espiga. La distancia longitudinal se mide desde el inicio del segmento 56546 del mapa de referencia hacia el norte. El paso cae dentro de un segmento largo del grafo. Se conserva su identificador.

| Vuelo | Bandas completas | Ancho mediano a mitad del pico | Extremos longitudinales | Pico de la línea previa |
|---|---:|---:|---:|---:|
| PNOA 2018 | 10 | 0,629 m | 113,1 a 117,1 m | 110,8 m |
| PNOA 2021 | 10 | 0,600 m | 113,0 a 117,0 m | 110,7 m |
| Máxima actualidad | 10 | 0,495 m | 113,1 a 116,9 m | 110,8 m |

La detección compara la señal de cada banda con dos muestras separadas medio periodo a cada lado. El contraste permite recuperar los diez picos incluso en sombra. Se descartó otro pico intermitente junto al bordillo occidental. La [mediana por posición](../core/tribuna.json) da un ancho común de 0,60 m y un paso de 3,90 m de longitud en el sentido de circulación. Las diferencias entre vuelos y la resolución del servicio limitan la precisión. La silueta de la flecha se estima del vuelo de 2018, sin el coche que la oculta en 2021. El ancho de la línea previa, los rebajes, el relieve táctil y las luminarias son aproximaciones. Esta reconstrucción no añade una penalización automática por la línea.

![Paso y escalinata del acceso este en una vista lateral del simulador](media/tribuna.jpg)

La fachada se proyecta entre los extremos exteriores de las huellas [838329843](https://www.openstreetmap.org/way/838329843) y [838329834](https://www.openstreetmap.org/way/838329834), a unos 51,45 m entre sí. Las franjas paralelas a la fachada se estiman a 3,5 y 7,2 m de ella. Los tres trazos transversales con contraste común quedan a 19,5, 32,3 y 45,2 m del extremo sur. Se interpola uno hacia el sur. La [escalinata](../apps/web/tribuna.ts) interpreta las franjas como descansillos. El número de peldaños, los pasamanos, los tornos, las posiciones de las puertas, el nivel de entrada y los acabados son hipótesis visuales. Pendiente comprobarlos y contrastarlos con la reforma del estadio.

![Vista del paso bajo la lluvia con luz de cruce](media/paso-estadio.jpg)

La presencia del peatón y el comportamiento de las colas se simulan en el modo libre con tráfico. Los temas 15 y 22 emplean una variante ficticia sin paso de peatones. La [iluminación ambiental de la zona](ingenieria.md#luz-ambiental-en-siete-palmas-y-hoya) también abarca Hoya del Enamorado.

## Fondos del Segura

La [vía 158857613](https://www.openstreetmap.org/way/158857613) figura en el extracto como calle asfaltada de sentido único con dos carriles, aceras a ambos lados y límite de 40 km/h. El tramo recto de 274,94 m discurre al este del Estadio de Gran Canaria. El acceso desde el mapa mira hacia el norte. Se conserva el eje del grafo para las rutas. **El simulador reserva un carril de paso y representa plazas en espiga en el lado del estadio.** Esta interpretación de las imágenes históricas difiere de la etiqueta de carriles de OSM. Falta comprobar la señalización vigente sobre el terreno.

![Calzada y frente de viviendas desde el sur de Fondos del Segura](media/fondos.jpg)

El [extractor](../geo/fondos.py) analiza tres recortes de 380 × 620 m en EPSG:4083, solicitados a 0,20 m por píxel. Las [peticiones y huellas](../geo/north.json) corresponden a PNOA de máxima actualidad y a las capas PNOA2018 y PNOA2021 del [servicio histórico del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Solo se distribuyen las medidas derivadas de esta consulta.

* Se proyectan las imágenes sobre el eje del tramo. En cada edición histórica, 21 ventanas de 12 m entre las estaciones 20 y 260 m localizan por contraste los extremos blancos de las plazas y otros máximos de brillo laterales. El algoritmo busca en bandas próximas al trazado esperado. La diferencia máxima entre ediciones para esa referencia fue 0,10 m. Depende de la interpolación y de la restricción de búsqueda. No representa precisión topográfica.
* La recta común se desplaza hacia la derecha del eje 0,7105 m al inicio y unos 1,21 m hacia la izquierda al final. Las medianas de las distancias a los máximos laterales son 3,075 m al oeste y 3,425 m al este. Solo la segunda se interpreta como ancho de paso, redondeado a 3,42 m. Hay una transición aproximada en los tramos contiguos.
* Con filtros de longitud y separación quedan 81 trazos en 2018 y 79 en 2021, con una mediana de 3 m entre comienzos sucesivos. Se conservan los de 2021 y tres posiciones adicionales de 2018. La edición de máxima actualidad presenta sombra intensa. En solo nueve de las 82 posiciones la media RGB del punto central supera 60 sobre 255. Ese umbral no identifica pintura por sí solo. Quedan por comprobar el estado actual y los huecos sin marca visible.
* Desde los [82 trazos longitudinales](../core/fondos.json), la [segunda extracción](../geo/segura.py) busca prolongaciones oblicuas hacia el estadio. Compara 29 muestras por línea con dos bandas separadas 38 cm a lo largo de la calle. Prueba 23 pendientes y 33 desplazamientos por vuelo y limita la influencia del brillo de los coches. Por cada metro transversal se miden 0,66 m longitudinales en 2018 y 0,68 m en 2021. Hay contraste medio de al menos 12 niveles en 69 y 67 posiciones respectivamente, 64 comunes. Se dibujan las 72 diagonales con apoyo en al menos un vuelo. Se deja el hueco en las otras diez. La profundidad común de 4,20 m se deduce de la caída del contraste medio.
* En el lado de las viviendas hay 95 pares de picos a menos de 43,5 cm entre ambos vuelos en la distancia ponderada. Se retienen [92 posiciones](../core/segura.json) después de filtrar anchura aparente, brillo y distancia al eje. Solo cinco vuelven a dar un pico próximo en la imagen de máxima actualidad. Los trazos no se repiten con un periodo fijo. La anchura de la pintura, el borde exterior, los vados y las luminarias siguen siendo aproximaciones.
* La ocupación es sintética. Se colocan 38 coches en espiga entre diagonales próximas y 19 en línea al este. Se evita el entorno de tres accesos y de los troncos cartografiados. La calzada visible, los obstáculos, las huellas de pintura de cada neumático y la circulación ordinaria comparten esta distribución. La [variante de Academia](uso.md#cambio-de-carril-en-fondos-del-segura) sustituye las plazas oblicuas y el paso por dos carriles de entrenamiento.

Las fachadas se ajustan a las huellas de Catastro mediante los contornos [830855571](https://www.openstreetmap.org/way/830855571), [830855563](https://www.openstreetmap.org/way/830855563), [830855555](https://www.openstreetmap.org/way/830855555) y [830855551](https://www.openstreetmap.org/way/830855551) de OSM. Se han modelado galerías, persianas, toldos, portales y garajes. El trazado de los cierres, los árboles y la conexión peatonal [1046957678](https://www.openstreetmap.org/way/1046957678) proceden de cartografía. Los acabados, la distribución de los huecos, las alturas de los cerramientos, las pendientes de acceso y la iluminación son interpretaciones visuales.

El nuevo recorte de [Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/index.html) recupera 45 cuerpos de menos de 25 m², con 330,64 m² de huella sumada, además de los 32 del paquete base. Las cuatro parcelas cuentan con 14, 14, 14 y 35 partes. En el bloque norte se recortan cuatro patios en el volumen de seis plantas y cada hueco coincide con un cuerpo de una planta. Tras redondear a decímetros, la cubierta pasa de 2.047,105 a 1.726,245 m². Los tiradores y los umbrales de los portales siguen el relieve local. Las puertas, buzones, paños de ventilación, persianas e interiores son detalles generados.

![Cuatro patios y cubierta del bloque norte junto al estadio](media/fondos-patios.jpg)

![Portal a cota de acera con reflejos en los cristales](media/fondos-portales.jpg)

![Reflejos sobre la calzada mojada frente a los edificios de Fondos del Segura](media/fondos-mojado.jpg)

## Pasos semaforizados

El [extractor](../geo/signals.py) combina cinco nodos de cruce con las vías que desembocan en ellos. Las seis [peticiones de ortofoto](../geo/north.json) cubren Hoya del Enamorado, Pintor Felo Monzón y Escaleritas, con dos ediciones del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) por zona. Se han usado máxima actualidad y 2021, © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Solo se distribuyen las [mediciones y geometrías derivadas](../core/signals.json).

En cada caso se proyecta la ortofoto en EPSG 4083 a 0,20 m por píxel. Se interpola la intensidad sobre una malla local de 0,10 m y se busca el máximo medio en ventanas elegidas sobre la pintura. La interpolación no confiere precisión centimétrica. La distancia es longitudinal desde el centro de la línea hasta el nodo de cruce, siguiendo el eje del acceso.

| Calle y nodo de OpenStreetMap | Sentido aproximado | Distancia | Edición elegida |
|---|---|---:|---|
| [Hoya del Enamorado](https://www.openstreetmap.org/node/4278325383) | Sur | 3,1 m | Máxima actualidad |
| [Hoya del Enamorado](https://www.openstreetmap.org/node/4278325383) | Norte | 5,4 m | Máxima actualidad |
| [Pintor Felo Monzón](https://www.openstreetmap.org/node/4278024226) | Sur | 3,9 m | 2021 |
| [Pintor Felo Monzón](https://www.openstreetmap.org/node/4278024225) | Norte | 4,0 m | 2021 |
| [Escaleritas](https://www.openstreetmap.org/node/1868115745) | Sur | 3,2 m | 2021 |
| [Escaleritas](https://www.openstreetmap.org/node/1868115706) | Norte | 3,2 m | 2021 |

La tabla conserva las lecturas iniciales. En Escaleritas las posiciones de las filas, su separación y los anchos son aproximados. La [segunda medición en Pintor Felo Monzón](#las-paradas-637-y-700) ajustó la distancia de los dos semáforos a 3,95 y 4,13 m desde sus nodos y sustituyó los puntos de pintura por franjas continuas. Las dimensiones de los rebajes son estimaciones en todas las calles.

### Plaza y semáforo de Hoya del Enamorado

Se contrastaron las ortofotos de 2018, 2021 y máxima actualidad del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) con la [plaza 849844178](https://www.openstreetmap.org/way/849844178) y el [eje de Hoya](https://www.openstreetmap.org/way/32196776). Las distancias se expresan desde el nodo de cruce. Las posiciones positivas avanzan hacia el sur y los desplazamientos positivos hacia el parque. Los [resultados](../core/central-walk.json) contienen geometría derivada de OpenStreetMap y del Sistema Cartográfico Nacional. Se mantienen los [créditos y licencias](#datos-y-licencias). El nombre «máxima actualidad» corresponde al servicio de imágenes. No acredita la fecha de la pintura.

![Bancos, diagonales y entrada desde el extremo sur de la plaza](media/hoya-central-walk.jpg)

El [análisis](../geo/central_walk.py) descarta 55 cm junto al perímetro y usa los 11.300 centros de píxel interiores en cada edición. Para cada familia de bandas claras, busca por separado la dirección y el periodo con mayor amplitud de Fourier. Agrupa el brillo en 96 intervalos de fase y estima el ancho a media prominencia. Los ángulos de la tabla son los de las normales a las bandas respecto al eje local de la calle. No se impone que las familias sean perpendiculares.

| Edición | Ángulos | Separación entre centros | Ancho de las franjas claras |
|---|---|---|---|
| 2018 | −47,3° y +47,6° | 5,84 y 5,75 m | 1,53 y 1,54 m |
| 2021 | −48,2° y +47,8° | 5,72 y 5,69 m | 1,51 y 1,49 m |
| Máxima actualidad | −46,3° y +47,2° | 5,89 y 5,83 m | 1,51 y 1,52 m |

![Vista vertical de la unión del enlosado con el camino](media/hoya-central-diagonal.jpg)

Se usó el último ajuste. Las diferencias entre vuelos y la resolución de 20 cm limitan la precisión. La separación de las juntas pequeñas, el material, los bancos y la cancela abierta se han interpretado. La entrada sigue el [camino del parque](https://www.openstreetmap.org/way/158811043). Dentro de las dos zonas de césped [583836759](https://www.openstreetmap.org/way/583836759) y [1185166896](https://www.openstreetmap.org/way/1185166896) se contrastaron 68 ventanas de 9 × 9 muestras. En 43 de ellas más del 45 % tenía el canal verde más de tres niveles por encima del rojo y el azul en ambos mosaicos recientes. Se añadió vegetación baja en esas ventanas. Se desconocen las especies, la altura y el número de plantas.

![Acceso al parque y vegetación a ambos lados de la entrada](media/hoya-central-entry.jpg)

En el paso hay dos filas alrededor de −0,6 y +2,9 m. Se buscaron máximos de brillo en dos direcciones. En máxima actualidad se distinguen diez marcas en la primera fila y cinco en la segunda. Para las otras cinco se conservan los laterales de la primera y se emplea la mediana de longitud de las cinco visibles de la segunda. Los anchos aparentes de las líneas de detención son 0,49 y 0,46 m. Se mantienen los centros de la tabla a −3,1 y +5,4 m. En 2021 aún se ven franjas y máximos a −2,6 y +5,1 m. La interpolación a 5 cm sirve para localizar los máximos dentro de los píxeles originales.

Entre −81 y −4 m, en el borde de estacionamiento del lado del parque, el intervalo de repetición de la pintura es de unos 2,05 m en ambas ediciones recientes. En máxima actualidad aparecen 23 máximos a menos de 38 cm de los 37 centros esperados, con longitud mediana de 94 cm. Los otros 14 se interpolan. En 2021 se obtienen 16 coincidencias con su propia serie. La posición de los pictogramas, las plazas azules, las separaciones transversales y la ocupación con ocho coches son aproximaciones sin confirmación de normativa ni de horario.

En el [acceso privado 158806402](https://www.openstreetmap.org/way/158806402) se buscaron los cambios de intensidad de ambos bordes entre los 18 y 34 m hacia el este. De 17 perfiles, 15 en máxima actualidad y 16 en 2021 dieron dos bordes compatibles. Las medianas de los bordes distan 6,10 y 6,15 m respectivamente. En la escena se usa 6,10 m y se estrecha al llegar a la acera. La anchura en los retornos, los muros y los desniveles de la entrada son aproximados. El vial privado queda fuera del grafo de rutas. La superficie del [acceso de servicio 1234386218](https://www.openstreetmap.org/way/1234386218) termina al llegar a la calzada principal para evitar que tape la pintura.

Frente al parque faltaba casi toda la [relación residencial 16898312](https://www.openstreetmap.org/relation/16898312). Se recortaron los volúmenes del Catastro a la envolvente OSM, conservando el ala que ya se veía. Las cuatro partes añadidas y el ala previa cubren 1.337,7 m² en planta. Las seis zonas bajas del edificio corresponden a cuatro patios interiores en cubierta y dos piezas en los extremos. Se representan el escalón del terreno y las dos plantas superiores con una cota por planta estimada en 3,1 m. Los huecos, persianas, materiales y la marquesina son interpretaciones.

![Cubiertas escalonadas y paso peatonal vistos desde el parque](media/hoya-central.jpg)

El [ciclo de simulación](../core/lights.ts) dura 46 s en Hoya y 58 s en las dos avenidas. En cada avenida un peatón atraviesa las dos calzadas y la mediana en un solo recorrido. La posición de los postes, los tiempos y la velocidad peatonal son supuestos de entrenamiento. El pulsador es decorativo. Falta contrastar los programas municipales, la accesibilidad de los itinerarios y la posición actual de las marcas.

## Pintor Felo Monzón y Escaleritas

El [extractor de la avenida](../geo/avenue.py) proyecta la [ortofoto PNOA de 2021](../geo/north.json) en las dos referencias de los semáforos. En máxima actualidad, las sombras de las fachadas y las copas tapan parte de la pintura. Los [resultados](../core/avenue.json) proceden de una franja de 260 m por calzada para la separación longitudinal y de seis ventanas adicionales para las cebras. La resolución de origen es de 20 cm por píxel. Las coordenadas se interpolan para seguir el giro de cada referencia.

| Medición o hipótesis | Calzada hacia el sur | Calzada hacia el norte |
|---|---:|---:|
| Longitud longitudinal del modelo, incluidas las transiciones | 414,35 m | 414,72 m |
| Perfiles de 10 m retenidos tras excluir pasos y sombras | 20 | 20 |
| Distancia ajustada entre el separador continuo y la línea discontinua | 2,78 m | 2,66 m |
| Centros en los seis pasos sin semáforo, primera lectura | 28 | 30 |
| Centros en los ocho pasos, segunda lectura | 40 | 40 |
| Ancho exterior supuesto desde el separador | 3,44 m | 3,44 m |
| Ancho supuesto de la banda de estacionamiento | 2,04 m | 2,04 m |

Los ejes de las vías [31545156](https://www.openstreetmap.org/way/31545156), [820950676](https://www.openstreetmap.org/way/820950676) y [158857616](https://www.openstreetmap.org/way/158857616) siguen en el grafo. En el tramo central, la línea continua se ajusta mediante regresión. Las posiciones de los dos carriles generales, la vía lateral y el estacionamiento se derivan de esa línea. El ajuste se prolonga fuera de la franja observada y se enlaza con la geometría genérica en los últimos 35 m de cada extremo. El modelo representa 34 coches estacionados, 17 por lado, con ocupación simulada. Los cortes de las líneas longitudinales y el ancho exterior de la calzada son aproximaciones visuales.

La mediana sigue el [paseo 820950665](https://www.openstreetmap.org/way/820950665). Se comprueba que los pasos pertenecen a los caminos transversales. Los peatones se desplazan en dos etapas con espera independiente cuando hay vehículos próximos. En el cruce central se ha ampliado el rojo de los vehículos a 33 s para que la persona pueda recorrer todo el ancho. Las fachadas de siete edificios mantienen los quiebros de sus huellas. Los colores, balcones, entradas, toldos, alcorques y farolas son una interpretación. Las cotas del terreno y los rebajes siguen siendo estimaciones.

### El paseo entre las dos calzadas

Al norte del tramo comercial, el [eje peatonal 820950665 de OpenStreetMap](https://www.openstreetmap.org/way/820950665) discurre entre las dos calzadas de Pintor Felo Monzón. La recta ajustada a seis vértices del eje local pasa por E 455.513,28 y N 3.108.729,90 en EPSG 4083. La mayor separación transversal de esos vértices respecto a la recta es de 4,1 cm. Esa cifra describe el ajuste interno de los datos importados. La precisión sobre el terreno depende también de la posición del eje en el mapa.

![Pavimento central y arbolado vistos en la dirección del paseo](media/paseo-bandas.jpg)

El [análisis del pavimento](../geo/paseo.py) utiliza las tres ortofotos de 20 cm por píxel del IGN archivadas como `felo18.jpg`, `felo21.jpg` y `felo.jpg`. Las consultas, las capas y las sumas de comprobación están en el [manifiesto de las ortofotos](../geo/north.json). El muestreo cada 5 cm interpola la imagen original. Se examinaron 287 m en sentido longitudinal y 13 m en sentido transversal.

| Lectura | PNOA 2018 | PNOA 2021 | PNOA de máxima actualidad de la descarga |
|---|---:|---:|---:|
| Bandas oscuras candidatas | 75 | 62 | 59 |
| Coincidencias de la serie conservada | 40 | 40 | 14 |

Para detectar una banda se compara su brillo con el de dos perfiles a 55 cm. Se exige que la diferencia supere cinco niveles en al menos el 60 % de la franja central de tres metros. Un máximo local debe tener ocho niveles de contraste mediano y seis de prominencia. Se conservaron las coincidencias a 21 cm o menos de la lectura de 2018 en el vuelo de 2021. La tercera imagen aporta una lectura adicional donde se cumple la misma tolerancia.

Las [40 posiciones conservadas](../core/paseo.json) van desde −147,20 hasta +131,13 m. El paso típico de 3,05 m es la mediana de los intervalos entre 2,65 y 3,45 m. En los huecos y las prolongaciones se interpolaron 107 divisiones hasta completar el tramo de 454 m. A lo largo de tres zonas despejadas se buscaron también los dos bordes oscuros paralelos al eje. Las medianas de nueve lecturas por borde los sitúan a −2,55 y +2,00 m. Entre ambos hay 4,55 m.

![Banco de madera y borde ajardinado junto a una calzada](media/paseo-banco.jpg)

Las sombras de los árboles y la vegetación dificultan medir los bordes exteriores. El ancho completo de 6,24 m, los 22 cm de las franjas, las losetas, la pendiente transversal y los colores son aproximaciones. Se situaron trece bancos y cinco papeleras en espacios libres entre los setos como ambientación. No se dispone de un inventario de ese mobiliario. El [recorrido peatonal](ingenieria.md#peatones-y-rasantes-en-el-paseo-de-siete-palmas) contempla los tres cruces por etapas y el paso semaforizado.

### Pasos del paseo y rotonda Valeriano García Vilela

Los dos recorridos peatonales enlazan las aceras a través del paseo. Según el extracto de OpenStreetMap, el [itinerario norte](https://www.openstreetmap.org/way/820950675) conecta los nodos 4278024232 y 4278024231. El [itinerario sur](https://www.openstreetmap.org/way/820950681) conecta 4278024221 y 4278024220. Los cuatro nodos indican pasos de cebra sin semáforo. Solo la pareja sur lleva la etiqueta de pavimento táctil. Las guías y los rebajes se han modelado en ambos extremos.

El [extractor de los extremos](../geo/avenue_ends.py) proyecta los tres [recortes del PNOA](#farolas-del-paseo-de-pintor-felo-monzón) sobre los ejes de las calzadas. Entre las 38 franjas del [registro](../core/avenue-ends.json), 37 aparecen en los dos vuelos históricos y 32 en la capa de máxima actualidad. En el paso noroeste solo se conservaron las ocho identificables bajo las copas. Los otros tres tienen diez cada uno. Las cuatro bandas transversales coinciden en los tres vuelos con discrepancias de hasta 11 cm respecto a 2021. Se estimó su prolongación lateral en las zonas tapadas.

![Pareja sur de pasos, mediana, cebreado y acceso a la rotonda](media/valeriano-pasos.jpg)

El extremo ajardinado se aproxima con una semielipse. Para las doce diagonales se conservaron los tramos visibles más largos en 2021 y se compararon sus posiciones con 2018 y la última capa. El contorno de la zona rayada, las líneas de carril, los tres triángulos y el ceda se ajustaron a los perfiles de brillo. Las formas y los grosores son aproximados.

En la [rotonda](https://www.openstreetmap.org/way/1325863151), el [ajuste circular](../geo/valeriano.py) busca la línea interior en 360 direcciones por vuelo. El centro de referencia de 2021 en EPSG 4083 se sitúa aproximadamente en E 455468,38 y N 3108516,31. El radio de la línea interior queda entre 20,43 y 20,45 m, el de la divisoria entre 25,25 y 25,26 m y la señal exterior alrededor de 30 m. Se guardaron [las tres mediciones](../core/valeriano.json). Las 21 discontinuas combinan las posiciones de los dos vuelos históricos. Cuando ninguna de las dos longitudes resultó útil se representaron 2 m.

El centro, los radios y los residuos describen el ajuste sobre imágenes de 20 cm por píxel. La precisión absoluta puede ser menor. La acera, el ajardinamiento, la altura del bordillo, la trayectoria de los vehículos y el alumbrado son estimaciones. [Datos y licencias](#datos-y-licencias).

### Edificios y patios de Valeriano García Vilela

La esquina noroeste de la glorieta recupera un ala de seis plantas y unos 1.510 m² de huella. El filtro general omitía su contorno por el número de vértices. También se recuperaron ocho partes menores que quedaban bajo el mínimo de 24 m² del filtro. Las nueve se incorporan a las colisiones, a la escena y al horizonte según su tamaño. Se conserva el viario de map-261220.

![Vista superior de las cuatro manzanas y sus patios en JustDrive](media/vilela-patios.jpg)

El [extractor](../geo/vilela.py) parte de la geometría y del número de plantas sobre rasante del [modelo de partes de edificio del Catastro INSPIRE](https://www.catastro.hacienda.gob.es/webinspire/documentos/Conjuntos%20de%20datos.pdf#page=19). Se reproyectó el [archivo de Las Palmas](../geo/palmas.json) de EPSG 32628 a 4083 y se redondeó al decímetro. Se tomaron los contornos de más de 11 m² a 76 m o menos del centro del anillo que cumplen los controles de geometría. Se compararon 37 partes de lp-1 y las nueve añadidas con las superficies originales redondeadas. El área de la diferencia simétrica dividida por la huella simulada quedó por debajo del 1,87 % en los 46 casos. Esta comparación mide la simplificación del contorno, no la precisión de la fuente.

Se comprobaron los cuatro patios de Fondos del Segura y se abrieron otros tres, uno al noroeste y dos al sureste. En total descuentan unos 503 m² de cubierta alta. Cada hueco coincide con una parte de una planta que cubre más del 98 % del patio en proyección. Los [siete contornos interiores](../core/vilela.json) se aplican también a la malla del horizonte. Para las incorporaciones se comprobó la distancia a las huellas OSM y a la calzada estimada con los anchos de la red. Quedaron más de 4 m libres respecto a la envolvente vial calculada.

Se usaron [tres recortes](../geo/north.json) del PNOA de 2018, 2021 y [máxima actualidad](https://pnoa.ign.es/web/portal/pnoa-imagen/ortofotos-pnoa-maxima-actualidad). Cubren 240 × 240 m desde E 455348 y N 3108396 hasta E 455588 y N 3108636. Las respuestas de 1.920 × 1.920 píxeles dan un paso de muestreo de 12,5 cm. La fecha de la capa más reciente y su resolución nativa no se deducen de la petición.

* En 37 partes se obtuvieron al menos 32 muestras interiores a más de 1,35 m del límite. La mediana de la última capa orienta el tono de la azotea. Las sombras de los patios se descartan al asignar materiales.
* En las cubiertas de cuatro o más plantas se buscaron manchas oscuras pequeñas respecto a su entorno. Se conservaron 45 posiciones en 16 partes tras exigir otra detección a menos de 1,8 m en al menos una imagen histórica, separar las posiciones y excluir el borde. Se muestran como remates de ventilación. No se conoce su tipo real ni su altura.
* Se mantienen 3,10 m por planta como estimación. Los colores, huecos, barandillas, portales y persianas de las [fachadas](../apps/web/vilela.ts) son una interpretación. Las ortofotos no bastan para verificar alzados. Consulta las [fuentes y licencias](#datos-y-licencias) del IGN, la Dirección General del Catastro y OpenStreetMap.

### Márgenes y copas en Valeriano García Vilela

La línea blanca exterior se distingue mejor junto a los árboles del nordeste y del suroeste. El [extractor](../geo/valeriano_border.py) examina los cuatro espacios entre las bocas de la glorieta. Usa los [tres recortes de Pintor Felo Monzón](#farolas-del-paseo-de-pintor-felo-monzón) del PNOA de 2018, 2021 y máxima actualidad, © Instituto Geográfico Nacional de España, con los centros ajustados por separado en [cada vuelo](../core/valeriano.json). Los árboles proceden de © colaboradores de OpenStreetMap. Véanse [fuentes y licencias](#datos-y-licencias).

Se trazaron perfiles cada cuarto de grado desde 29 hasta 31 m de radio con interpolación cada 5 cm sobre píxeles de 20 cm. Se buscaron máximos de brillo a menos de 27 cm del radio de 30 m. Se exigieron dos vuelos o más con una dispersión total inferior a 14 cm. Se admitió un hueco de una muestra entre máximos y se descartaron los grupos de menos de cinco direcciones.

| Espacio entre brazos | Direcciones conservadas | Tramos | Radios estimados |
|---|---:|---:|---:|
| Noroeste | 0 | 0 | Sin coincidencia suficiente |
| Nordeste | 76 | 4 | 29,96 a 30,19 m |
| Sureste | 0 | 0 | Sin coincidencia suficiente |
| Suroeste | 67 | 3 | 29,93 a 29,99 m |

Los [siete arcos](../core/valeriano-border.json) suman 18,31 m. Los ángulos crecen desde el este hacia el sur. La anchura se estima en 19 cm. Un tramo sin pintar en la simulación puede representar una zona oculta por sombras o ramas. El contorno de las cuatro aceras se interpola entre las calzadas y suma 40,95 m. La piedra, el pavimento de la isleta y los alcorques son interpretaciones.

![Rodadas, alcorques y franjas visibles frente a los árboles de la glorieta en JustDrive](media/valeriano-margen.jpg)

Se compararon [siete perfiles paralelos por árbol](../geo/canopy.py) orientados desde el tronco hacia la calzada. Los diámetros completos y las alturas quedan sin medir. De 19 candidatos hubo [acuerdo en 18](../core/canopy.json). En la isleta se estimó un alcance de vegetación de 1,3 a 6,5 m para ocho troncos. En las aceras, diez de once dieron valores de 1,5 a 2,9 m. El solape entre ramas y arbustos influye en la medida. Se conservan las 19 posiciones del mapa en los [ensayos de contacto y cobertura](pruebas.md#dos-carriles-en-valeriano-garcía-vilela).

### Pasos de Lomo San Lázaro y del acceso sur a Valeriano

La [medición de los tres accesos](../geo/radiales.py) parte del centro ajustado del anillo y de los [tres recortes de Pintor Felo Monzón](#farolas-del-paseo-de-pintor-felo-monzón) del PNOA, © Instituto Geográfico Nacional de España. Los nodos de cruce proceden de © colaboradores de OpenStreetMap. Véanse [fuentes y licencias](#datos-y-licencias). El [registro](../core/radiales.json) conserva las lecturas por vuelo. Las distancias de la tabla son proyecciones sobre el eje local desde el centro de la rotonda hasta el centro del paso, redondeadas al decímetro.

| Acceso | Paso de entrada | Distancia | Paso de salida | Distancia | Diagonales |
|---|---|---:|---|---:|---:|
| Lomo San Lázaro, oeste | [4275735090](https://www.openstreetmap.org/node/4275735090) | 42,3 m | [4275735092](https://www.openstreetmap.org/node/4275735092) | 42,5 m | 7 |
| Pintor Felo Monzón, sur | [4278024209](https://www.openstreetmap.org/node/4278024209) | 45,3 m | [4278024211](https://www.openstreetmap.org/node/4278024211) | 45,0 m | 13 |
| Lomo San Lázaro, este | [4278024214](https://www.openstreetmap.org/node/4278024214) | 46,3 m | [4278024212](https://www.openstreetmap.org/node/4278024212) | 46,1 m | 6 |

Se buscaron diez máximos de contraste por calzada cerca de las posiciones estimadas. Coincidieron 58 franjas en 2018, 60 en 2021 y 57 en máxima actualidad. En los dos vuelos históricos se pudieron emparejar cinco bandas transversales. En la salida sur se ven trazos oblicuos y no se resolvió una banda continua. Se dejó ese espacio sin banda. En cada diagonal se dibuja el tramo continuo detectado en 2021. Las interrupciones pueden deberse a oclusiones.

![Las filas de estacionamiento, las flechas y los pasos en el brazo este de Lomo San Lázaro en el simulador](media/valeriano-este.jpg)

Las cuatro flechas de entrada de Lomo San Lázaro usan la alineación de 2021. El extremo posterior de las dos del oeste alcanza el límite de la ventana estudiada. En máxima actualidad los dos extremos delanteros del este aparecen unos dos metros más cerca del anillo. La punta y el desvío lateral se han aproximado. También se estimaron los triángulos, las discontinuas, las anchuras de carril y los bordillos. Los estacionamientos se inspiran en las filas visibles. La ocupación de quince plazas y las veinte farolas son decisiones de ambientación. Queda por comprobar qué plazas están autorizadas y qué marcas siguen en uso.

Dentro del jardín [1192734821](https://www.openstreetmap.org/way/1192734821) se mantienen los ocho árboles del extracto. Para el estrato bajo se seleccionaron 70 celdas de dos metros con señal verde en 2021 y en máxima actualidad. En la banda de 18 a 19,52 m de radio se identificaron cuatro arcos con 17 sectores de cinco grados en la capa más reciente. Estas proporciones orientan la distribución de follaje. Las sombras y las copas impiden deducir las especies, la altura o el número de plantas.

### Farolas del paseo de Pintor Felo Monzón

Se estudiaron ambos lados de la mediana en las vías [820950676 hacia el sur](https://www.openstreetmap.org/way/820950676) y [158857616 hacia el norte](https://www.openstreetmap.org/way/158857616). Las [tres peticiones con sus huellas](../geo/north.json) a los [servicios del IGN](https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign) cubren 210 × 560 m, entre E 455410–455620 y N 3108450–3109010 en EPSG 4083. Se pidieron 1.050 × 2.800 píxeles por imagen. Se usaron los vuelos PNOA de 2018, 2021 y la capa de máxima actualidad. [Datos y licencias](#datos-y-licencias).

Se escogieron a mano veinticinco ventanas de búsqueda siguiendo las filas de puntos claros sobre la calzada. El [programa de medida](../geo/avenue_lamps.py) recorre cada ventana en pasos de 5 cm sobre la imagen interpolada. Busca una forma clara corta que pierda más de 75 niveles de brillo en ambos extremos y más de 30 a ambos lados. Guarda la posición local y los contrastes por vuelo. El muestreo de la imagen original es de 20 cm por píxel.

| Calzada | Coincidencias en 2018 y 2021 | De ellas, visibles también en la última capa | Solo en la última capa | Estimadas sin detección |
|---|---:|---:|---:|---:|
| Oeste, parada 637 | 13 | 11 | 0 | 0 |
| Este, parada 700 | 9 | 5 | 2 | 1 |

La separación máxima de los 22 pares en las dos imágenes históricas fue de 22,4 cm. Para ellos se tomó la abscisa de 2021. Las medianas de los desplazamientos longitudinal y transversal hasta la última capa fueron +1,65 y +0,60 m al oeste, y −1,65 y −0,70 m al este, en el sentido de cada calzada. Se aplicó la corrección longitudinal a los dos candidatos visibles solo en la última capa. La posición que falta cerca del paso oriental se estimó por continuidad frente a la fila opuesta. El [registro](../core/avenue-lamps.json) distingue las tres procedencias.

Los objetos sobre el nivel del suelo pueden desplazarse entre ortofotos por la perspectiva. También hay sombras, pintura y copas que dificultan la identificación. Las coincidencias sugieren luminarias y permiten estimar su separación. Quedan por confirmar su identidad y la posición de cada base en la acera. En la [escena](../apps/web/avenue.ts) se estiman 85 cm de retranqueo, 2,55 m de brazo y 7,73 m de altura. Las bases se separan al menos 1,10 m de los centros de los árboles cartografiados, 1,37 m de los extremos de los pasos y 70 cm de las entradas modeladas. El [ajuste longitudinal](../core/avenue.ts) llega a 1,90 m en las posiciones con detección y 3,20 m en la estimada.

![Luz sobre el paso de peatones y las aceras de Pintor Felo Monzón](media/felo-alumbrado.jpg)

### Las paradas 637 y 700

![Pintor Felo Monzón hacia la parada 700 con lluvia](media/avenida-700.jpg)

En esta zona, al norte del tramo comercial, hay cuatro parejas de pasos a lo largo del paseo. El [segundo análisis](../geo/avenue_walk.py) parte de los nodos y de ventanas elegidas sobre las ortofotos del PNOA de 2021 y de máxima actualidad. Usa los dos ejes anteriores y conserva el origen de cada medida en [avenue-walk.json](../core/avenue-walk.json). Se ha corregido de ocho a diez el recuento en el [paso 4278024223](https://www.openstreetmap.org/node/4278024223). A las 60 franjas de los seis pasos sin semáforo se suman 20 en los dos centrales.

* Se busca un máximo claro a menos de 22 cm de cada posición prevista en una serie de diez, separadas alrededor de un metro. Los dos vuelos aportan candidatos para 63 centros. Por contraste se eligen 74 de 2021 y seis de máxima actualidad. En cada extremo se compara el brillo de la franja con el de sus dos huecos. En 22 de 160 extremos se usa la mediana de la fila por falta de contraste o por discrepancia con las demás franjas.
* En las 17 bandas transversales se compara la posición obtenida por perfiles separados 10 cm en los dos vuelos. La discrepancia máxima entre medianas es de 13,3 cm. Se usa la sección de 2021, completando los extremos ocultos hasta una anchura estimada de circulación. Ocho bandas preceden a los pasos. Las otras nueve se representan como pintura sin asignarles una obligación de detenerse.
* De seis grupos candidatos de óvalos se conservan cinco. En 2021 se compara el brillo de una elipse con dos anillos de control. Se exige contraste superior a 40 en dos carriles de cada grupo. De los 15 óvalos, 13 cumplen el umbral individual. Los otros dos se infieren de la alineación. Las cifras de 40 son una interpretación gráfica. Se retiraron los zigzags amarillos genéricos que no se distinguían en las paradas. Queda por contrastar la señalización vigente.

![Rebaje junto al paseo con banda táctil y encaminamiento](media/avenida-vado.jpg)

Los 24 rebajes miden 21 mm en el borde y vuelven a 145 mm en la acera. Las alturas y las 25 rejillas son estimaciones. Se revisó la posición de las [25 farolas del paseo](#farolas-del-paseo-de-pintor-felo-monzón). Los 40 setos de la mediana siguen 76 segmentos de OpenStreetMap. Ocho posiciones de árboles coinciden con la zona de paso modelada y se omiten de la escena, la colisión y la sombra hasta revisar la posición relativa de troncos y bordillos.

La [medición de copas](../geo/canopy.py) usa también el vuelo de 2018. En los 133 árboles candidatos se evalúan siete perfiles hacia la calzada y se conserva la mediana cuando hay acuerdo entre al menos dos vuelos. Hay 57 resultados en la calzada hacia el sur y 55 hacia el norte. Los [112 alcances](../core/canopy.json) van de 0,9 a 5,5 m. La especie, el diámetro total, la altura y el volumen de las ramas siguen siendo aproximaciones. Las [peticiones de imagen y sus huellas](../geo/north.json) permiten identificar las tres ediciones. Se aplican las [condiciones de los datos de partida](#datos-y-licencias).

![La línea 26 junto a la parada 700](media/felo.jpg)

Las relaciones [18180527](https://www.openstreetmap.org/relation/18180527) y [18180526](https://www.openstreetmap.org/relation/18180526) enlazan las paradas [637](https://www.openstreetmap.org/node/4278024229) y [700](https://www.openstreetmap.org/node/4278024224) con el sentido que les corresponde. La primera tiene poste y la segunda, marquesina sin banco. Los destinos se basan en el recorrido ordinario de la [línea 26](https://www.guaguas.com/lineas/26). El juego simula un tramo con una parada por sentido, sin reproducir horarios ni [desvíos por obras](https://www.guaguas.com/empresa/noticias/guaguas-municipales-pone-en-marcha-la-linea-27-para-conectar-siete-palmas-y-el-campus-universitario-de-tafira-durante-las-obras-del-viaducto-del-guiniguada-4454). El uso de la vía lateral se apoya en una [referencia histórica al carril guagua](https://www.eldiario.es/canariasahora/sociedad/ayuntamiento-vehiculos-electricos-circular-palmas_1_2028139.html). No se evalúa si un tipo de vehículo puede circular allí actualmente.

En Escaleritas se sustituyeron dos aceras cruzadas en el [ramal 32004980](https://www.openstreetmap.org/way/32004980) por una superficie continua y los contornos de las isletas [764590834](https://www.openstreetmap.org/way/764590834) y [764590833](https://www.openstreetmap.org/way/764590833). Se usan los mismos perímetros para el relieve visible y el contacto de las ruedas. El ensanchamiento exterior se ha estimado entre el eje y el [espacio peatonal vecino](https://www.openstreetmap.org/way/772964160). El [semáforo del ramal](https://www.openstreetmap.org/node/4301852127) se sincroniza con la avenida a efectos de simulación. El árbol oculta la pintura en las dos ortofotos, por lo que este séptimo acceso queda fuera de las seis mediciones de línea de detención.

![Bifurcación y refugio de Escaleritas](media/desvio-escaleritas.jpg)

## Glorieta de La Feria y Hoya del Enamorado

![Vista cenital en el motor con las cuatro entradas y el tráfico simulado](media/feria.jpg)

El [proceso de extracción](../geo/feria.py) cruza el grafo OSM con dos imágenes de los [servicios PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), edición 2021 y máxima actualidad. Las [peticiones y huellas SHA-256](../geo/north.json) corresponden a un recorte de 280 × 240 m a 20 cm por píxel en REGCAN95 / UTM 28N. La fecha de descarga de la capa de máxima actualidad no identifica la fecha del vuelo.

Se ajustó el borde del árido claro buscando la caída de luminosidad media en direcciones radiales. Los centros difieren unos 8 cm entre imágenes. Alrededor de ambos, el máximo de brillo del segundo anillo cae a 6,31 m. El [modelo](../core/feria.json) toma como centro E 455.903,23 m, N 3.109.068,61 m y como radios 4,81 y 6,31 m. Las cifras decimales sirven para reproducir el cálculo. La resolución de imagen, las sombras y la posición del borde impiden atribuirles precisión topográfica.

| Ramal, visto desde el centro | Nodo peatonal OSM | Abscisa del paso en el modelo | Franjas | Evidencia |
|---|---|---:|---:|---|
| Avenida de La Feria | [361069187](https://www.openstreetmap.org/node/361069187) | 29,05 m | 11 | Se reconocen once máximos en ambas tomas |
| Hoya hacia el parque | [4278325998](https://www.openstreetmap.org/node/4278325998) | 31,55 m | 10 | Siete máximos en 2021 y cuatro en la otra toma. Extremos aproximados |
| Calle de las Borreras | [1716712174](https://www.openstreetmap.org/node/1716712174) | 32,62 m | 9 | Posición longitudinal tomada del nodo. Cinco y tres máximos. La copa oculta parte del paso |
| Hoya hacia Albahaca | [4278326006](https://www.openstreetmap.org/node/4278326006) | 25,75 m | 10 | Diez máximos en ambas tomas |

Cada abscisa se mide desde el centro de la isla en dirección al exterior del ramal. Los máximos de la tabla proceden del primer ajuste transversal. La continuidad de los cuatro arcos procede del [anillo de OSM](https://www.openstreetmap.org/way/32005955).

### Pintura y piedra en La Feria

La [segunda medición](../geo/feria_walk.py) usa las mismas tomas y, hacia el parque, el recorte de 2018. Además del máximo transversal, exige una franja clara de entre 3,1 y 4,85 m a lo largo de la calzada. Se calcula el ancho a media prominencia y se conservan el origen y los extremos de [cada marca](../core/feria-walk.json). Se da preferencia a máxima actualidad, después a 2021 y por último a 2018. Las diez posiciones que quedan en sombra mantienen el paso de un metro de la primera reconstrucción. En cinco de las treinta detectadas, un extremo difiere más de 30 cm de la mediana del grupo. En esos casos se conserva el centro transversal y se sustituyen los extremos longitudinales por las medianas de su ramal.

| Ramal | Máxima actualidad | 2021 | 2018 | Posición interpolada | Intervalos corregidos entre las detectadas |
|---|---:|---:|---:|---:|---:|
| La Feria | 9 | 2 | 0 | 0 | 1 |
| Hoya hacia el parque | 2 | 3 | 1 | 4 | 2 |
| Las Borreras | 1 | 2 | 0 | 6 | 2 |
| Hoya hacia Albahaca | 10 | 0 | 0 | 0 | 0 |

Hay cuatro líneas de detención con contraste suficiente y dos aproximadas, una en Hoya y otra en Las Borreras. En el brazo de Albahaca se retiraron las dos barras genéricas junto al paso. Se ajustaron por regresión dos bandas oblicuas de la salida y cuatro trazos del cebreado. Otros cuatro corresponden a la avenida de La Feria. Se trazaron a mano los contornos de ambos cebreados, los triángulos y la posición de las líneas de cesión. Los otros dos separadores siguen siendo aproximaciones. En los cuatro ramales quedan por medir las aperturas, los bordillos, los rebajes, los postes y la señalización vertical.

![Bandas oblicuas y paso de la salida hacia Albahaca en el simulador](media/feria-exit.jpg)

La incrustación oscura se ajustó en la corona de 3,90 a 4,35 m de radio con las dos imágenes de la glorieta. Los mínimos de luminosidad se sitúan en promedio a 13°, 103°, 188° y 271°, en sentido horario desde el este. La intersección de las dos diagonales, tomando un radio representativo de 4,15 m, cae 45 cm al oeste y 10 cm al sur del centro del bordillo. Se usó como pie de la [palmera](../apps/web/island-palm.ts). La perspectiva de la copa y las sombras limitan esta estimación. La altura, la forma de las hojas y la talla de la piedra son interpretaciones gráficas.

### Desde La Feria hasta el eje central de Hoya

Se emplea el mismo origen que en el semáforo de Hoya. El empalme con el ramal sur de la glorieta corresponde a −304,2 m. En la imagen de los estanques del [inventario PNOA](../geo/north.json), a 25 cm por píxel, se restó la mediana local al máximo de cada sección. Con umbral de 35 niveles tras el filtrado se conservaron 27 trazos entre −205 y −155,55 m, hasta el inicio del tramo medido anteriormente. Se deja el hueco que aparece cerca de −170 m. Hacia el norte, la posición de la línea continua se interpola entre el empalme y tres secciones con contraste. La continuidad bajo los árboles y la anchura se han estimado.

En la ortofoto de 2018 se detectaron cuatro bandas transversales hacia La Feria a −296,91, −281,31, −265,85 y −250,43 m. Las longitudes visibles van de 1,23 a 3,01 m. La segunda está cerca de un vehículo que puede alterar la medida. Se conservan como pintura histórica sin relieve adicional. Su vigencia requiere una visita. Ninguna de estas medidas se usa para inferir restricciones ni sancionar al alumno.

Al oeste del tramo norte están las 30 parcelas OSM 831408133 a 831408162 del [Huerto Urbano Siete Palmas](https://www.openstreetmap.org/way/204598962). Cada cuadrilátero conserva sus vértices. Se simulan las hileras de plantas y el riego. Al sureste, el [recinto privado](https://www.openstreetmap.org/way/1211372200) conserva su perímetro. En la fila sur se detectaron 14 trazos separados entre 2,45 y 2,65 m en PNOA 2021. La fila norte, los acabados de los muros y los 21 coches aparcados son ambientación. El recinto no se añade a la red pública de conducción.

## La Feria y Alférez Provisional

![Vista del cruce reconstruido con la guagua de la línea 35 y el paso oblicuo](media/alferez.jpg)

El [extractor](../geo/alferez.py) identifica el nodo común de las vías [32196767](https://www.openstreetmap.org/way/32196767), [158895473](https://www.openstreetmap.org/way/158895473) y [158805039](https://www.openstreetmap.org/way/158805039) en E 456.046,6 m, N 3.109.093,9 m. Las tres llevan 40 km/h en el extracto. La calzada reconstruida continúa desde la glorieta de Hoya hasta las paradas 595 y 608, y se prolonga por Alférez hacia el sur.

Se compararon [PNOA 2021 y máxima actualidad del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) en una ventana de 280 × 240 m con 20 cm por píxel. Las [peticiones y sumas de comprobación](../geo/north.json) fijan las imágenes usadas. En cada ventana se busca la orientación con mayor contraste periódico a un ciclo por metro. El largo procede de la extensión de la señal y las franjas del recuento de picos. Las medidas son estimaciones, sensibles a sombras, coches y desgaste.

| Paso | Franjas en el modelo | Largo aproximado de franja | Detección en 2021 |
|---|---:|---:|---|
| [Norte oblicuo](https://www.openstreetmap.org/node/4281947727) | 21 | 4,0 m | 22 picos |
| [Sur](https://www.openstreetmap.org/node/3449217385) | 10 | 4,1 m | 10 picos |
| [Este](https://www.openstreetmap.org/node/4280347988) | 7 | 4,0 m | 7 picos |
| Entre las paradas y el paso este | 7 | 4,1 m | Sin señal periódica suficiente |

En los tres pasos con nodo, las posiciones estimadas difieren menos de 0,52 m entre imágenes. En el norte se acortan los extremos junto a la acera curva. El paso intermedio tiene pintura y rebajes sin añadir un nodo a la red. El STOP pintado sirve para la práctica y el tráfico. No se ha añadido una infracción al examen. El trazado de los bordillos, los desvíos de carril, el pavimento, las luces, los horarios y la ocupación de plazas son aproximaciones. El solar vallado cambia entre las dos imágenes. Las filas de coches tras la valla son decorado y no implican acceso público.

### Paso oblicuo y aceras de Alférez

![Silueta de las franjas, el STOP y las dos aceras desde arriba](media/alferez-oblicuo.jpg)

El [segundo análisis](../geo/alferez_walk.py) usa las orientaciones anteriores. Obtiene un perfil transversal promediando los canales de color y los 2,96 m centrales de cada paso del PNOA de máxima actualidad. En la primera franja del paso oblicuo solo usa la parte corta visible. Busca los máximos cercanos a las posiciones esperadas y mide cada anchura a media prominencia. Después sigue cada franja en sentido longitudinal para estimar dónde empieza y termina. Se recorta la pintura junto al borde de la calzada. Los intervalos de la tabla son [los del análisis de la imagen](../core/alferez-walk.json), antes de ese recorte.

| Paso | Franjas | Ancho en m | Largo en m | Con máximo próximo en 2021 |
|---|---:|---:|---:|---:|
| Norte oblicuo | 21 | 0,48–0,55 | 0,80–4,01 | 20 |
| Sur | 10 | 0,53–0,63 | 4,00–4,13 | 10 |
| Este | 7 | 0,48–0,60 | 2,53–4,04 | 7 |
| Intermedio | 7 | 0,50–0,56 | 3,99–4,12 | 1 |

La coincidencia exige un máximo a menos de 38 cm de la posición transversal estimada. El recuento de 22 picos del primer análisis del norte se hizo sobre el perfil de 2021 por separado. De los 21 centros adoptados en la revisión, 20 tienen correspondencia. Un máximo aislado en el paso intermedio es insuficiente para confirmar el paso en 2021. El muestreo interpolado cada 5 cm parte de imágenes de 20 cm por píxel. Los decimales sirven para reproducir los cálculos.

En las seis líneas de detención se ajusta la inclinación a los perfiles de brillo. Los extremos laterales son aproximados. La línea norte mide unos 49 cm de ancho. En la práctica, el margen llega desde la esquina más adelantada del coche hasta el borde más próximo de la línea. Los cuatro tramos de eje, los ocho óvalos y once bandas transversales proceden de perfiles de la imagen. Se tomó el 40 de los atributos de velocidad de las vías. Las letras, las flechas y los triángulos son una interpretación gráfica. Se desconoce si los grupos de triángulos del ramal sur tienen resalto y se representan a ras de suelo.

![Acera oriental, vallado y bandas de aparcamiento en el ramal sur de Alférez](media/alferez-acera.jpg)

En ambos lados del ramal sur se buscó la repetición longitudinal de las marcas de aparcamiento. La separación ajustada fue de 1,988 m al este y 1,992 m al oeste. En la banda este, 28 de 60 posiciones superaron el contraste mínimo de 26 niveles de brillo sobre 255. Las otras 32 se completaron por repetición. En la banda oeste lo superaron las 60. Estos valores describen trazos de pintura. Se desconoce la capacidad para estacionar y la disponibilidad real.

La acera oriental presenta dos bandas claras longitudinales a unos 5,90 y 8,35 m del eje de referencia. La separación de las transversales es de 3,006 m en la ortofoto de máxima actualidad y de 2,996 m en 2021. El desajuste de fase entre imágenes ronda 37 cm. Se usa el primer ajuste. El despiece interior, el color, las baldosas de botones, las pendientes de los rebajes y las posiciones y dimensiones de las 31 rejillas del cruce son estimaciones visuales. La revisión de la lateral sur desplazó el límite entre las mallas y el reparto de las rejillas. Se conservan los nodos y controles originales.

## Edificios de La Ballena junto a Alférez

Se recuperaron [26 partes de edificios](../core/alferez-buildings.json) sobre cuatro volúmenes bajos del mapa en La Ballena, incluidos [el bloque occidental](https://www.openstreetmap.org/way/1309028607), [la planta curva](https://www.openstreetmap.org/way/1309028628) y dos cuerpos del [centro cívico](https://www.openstreetmap.org/way/1302946827). Ocupan en planta unos 2.953,5 m² sin solapamiento entre partes. Tras redondear a decímetros, unos 0,34 m² sobresalen de las huellas de referencia. Los niveles proceden de OSM. Se estiman 3,1 m por planta. Los balcones, acabados y ventanas son interpretaciones propias.

## Eje de Hoya e iluminación

El [extractor de marcas](../geo/hoya_axis.py) utiliza el [nodo 4278325383](https://www.openstreetmap.org/node/4278325383) y la dirección local de la [vía 32196776](https://www.openstreetmap.org/way/32196776). El origen está en el paso de peatones. La distancia longitudinal crece hacia el sur. En las [dos tomas del semáforo](../geo/north.json) del [PNOA del IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) se interpola cada 10 cm la intensidad en una franja de 1,2 m sobre el eje. Las imágenes de partida tienen 20 cm por píxel.

* Entre −155 y −31 m se calcula el contraste entre el máximo y la mediana de cada sección. Tras un filtrado gaussiano se retienen secuencias de 5 a 15 muestras por encima de 38 niveles. Se detectaron 62 trazos en la toma de máxima actualidad y 61 en 2021. Las medianas de separación fueron 2,00 y 1,98 m. Se usan las posiciones de la primera con una mediana de cinco trazos para suavizar el desplazamiento transversal. No se rellena el intervalo sin detección en torno a −90 m.
* En la [imagen del parque](../geo/palmas.json) de 22 cm por píxel se estima un segundo tramo de línea continua entre +186 y +236 m, desplazado 40 cm al este del eje. Superan el umbral 403 de 501 muestras. La continuidad dentro de esa banda y la anchura de 14,6 cm son estimaciones. Hay sombra y oclusiones. Se mantienen marcas genéricas en zonas sin cobertura suficiente. Los remates junto a las dos líneas de detención se han aproximado en −29,9 y +25,5 m.
* El [resultado](../core/hoya-axis.json) alimenta la [malla en sectores](../apps/web/hoya-axis.ts) y el [contacto de cada neumático](../core/hoya-axis.ts). Se sustituyó la disposición alterna de las farolas por una alineación de 21 puntos de luz del lado del parque.

El [análisis de luminarias](../geo/hoya_lamps.py) recorre las ortofotos de Hoya central, Hoya sur, La Feria y los estanques del [inventario de fuentes](../geo/north.json). Se buscan regiones claras compactas con el lado largo transversal a la calle, seguidas de una secuencia regular. En 2021 hay 16 candidatas y en máxima actualidad 14. Coinciden 11 pares, con un desplazamiento mediano de 1,249 m longitudinal y 0,317 m transversal entre imágenes. Después de corregir esa traslación, la discrepancia máxima es de 0,155 m entre los pares. Puede influir la perspectiva de objetos elevados. Es una estimación de las cabezas de las farolas, sin identificación oficial de cada elemento.

La comparación de 2021 y máxima actualidad dejaba 19 posiciones y dos huecos en la serie de paso 30,088 m. En los recortes de 2018 `hoya-feria18` y `hoya-parque18`, dos umbrales de brillo como mínimo encuentran [14 candidatas](../core/hoya-axis.json) cerca de la alineación. En las doce correspondencias con la serie previa, la mediana de la distancia es 6,4 cm y el máximo 13,8 cm. Es concordancia interna tras el filtrado, inferior al píxel de 20 cm. Las dos posiciones antes interpoladas a −318,39 y +42,66 m ahora se sitúan a −318,75 y +42,79 m por el vuelo de 2018, a 3,39 y 3,59 m al oeste. Las 21 candidatas tienen soporte en al menos un vuelo. Las bases se sitúan a 6,46 m del eje del parque y se desplazan hasta 2 m longitudinalmente para evitar árboles. La menor separación calculada respecto de un tronco es de 2,82 m. Los brazos se orientan individualmente hacia las posiciones de las ópticas. Quedan por comprobar el tipo de aparato, el emplazamiento de los postes, la altura, la potencia y su conservación en la actualidad.

La [iluminación solar](../core/daylight.ts) usa las [ecuaciones aproximadas de NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), la fecha y hora de Atlantic/Canary, la posición de la salida y el giro del este geográfico en la cuadrícula. Se elige la primera ocurrencia de la hora repetida de otoño y se adelanta una hora la inexistente en primavera. El [ajuste de la proyección](../geo/daylight.py) usa 225 puntos de EPSG 4083 y se contrasta con pyproj en otros 4.225. Las diferencias angulares máximas de latitud y longitud son inferiores a 0,000001°. Esto solo mide la aproximación numérica a la transformación de coordenadas. El sol visible no incorpora refracción. Las sombras solares conservan una inclinación mínima para estabilizar la proyección.

### Arbolado de Hoya y Fondos del Segura

El [extractor](../geo/canopy.py) compara el PNOA de 2018, 2021 y máxima actualidad en torno a árboles de OSM. Las peticiones y huellas están en [north.json](../geo/north.json). En cada árbol se toman siete secciones perpendiculares a la calle, separadas 40 cm. Se busca vegetación por predominio de verde en los canales de color. Se cierran huecos pequeños y se excluyen manchas desconectadas, extremos fuera del perfil y grupos con dispersión igual o superior a 1,15 m. Se necesitan cuatro secciones de siete por imagen. Se guardan árboles con al menos dos estimaciones a menos de 1,05 m de la mediana y una diferencia entre extremos de hasta 1,65 m.

| Vía y lado de la calle | Árboles con estimación | Extensión mediana hacia la calzada |
|---|---:|---:|
| Hoya, viviendas | 31 | 1,80 m |
| Hoya, parque | 28 | 6,50 m |
| Fondos, lado de las plazas en espiga | 39 | 2,90 m |
| Fondos, lado de las viviendas | 29 | 2,20 m |

La [muestra](../core/canopy.json) conserva 59 de los 71 árboles candidatos de Hoya y 68 de 90 en Fondos. Se mide el alcance aparente desde el tronco hacia la vía. La perspectiva de cada vuelo, la sombra, las podas y el solape con el jardín pueden desplazar el borde observado. La [escena](../apps/web/streets.ts) adapta ramas, follaje, tono y [sombra ambiental](ingenieria.md#luz-ambiental-en-siete-palmas-y-hoya) manteniendo las posiciones de los troncos y el radio de colisión. La altura, la forma tridimensional, la especie y la cara opuesta de la copa siguen siendo estimaciones. Los demás árboles conservan la generación anterior.

### Horizonte solar y arbolado

El [perfil en dirección al sol](../core/horizon.ts) parte de una altura de referencia de 1,24 m sobre la vía. Busca la máxima pendiente aparente desde 20 m de distancia e incluye la curvatura de una esfera de 6.371 km de radio. El muestreo varía de 4 a 20 m. En los primeros 1.600 m utiliza el terreno local con los sectores disponibles. Más allá usa la malla residente de superficie de 25 m con el MDT local de 5 m donde hay cobertura. Así el perfil lejano se mantiene cuando cambian los sectores cargados. Sobre mar abierto se aproxima la tangente geométrica al nivel cero.

Se emplea el [radio angular medio del Sol de 16 minutos de arco, USNO](https://aa.usno.navy.mil/faq/RST_defs). La fracción del disco sobre el perfil modula la luz direccional, el halo y el deslumbramiento. El cielo conserva la luz difusa. En calidad media y alta sin niebla, [tres siluetas](../apps/web/horizon.ts) a partir de 4.550, 9.000 y 17.000 m prolongan el paisaje más allá de la malla próxima. Cada panorama usa 1.024 direcciones y se renueva por bloques tras avanzar 38 m o cambiar 4 m de altura.

El cálculo geométrico se aplica al entorno del coche. Los edificios y árboles próximos también pueden tapar el sol mediante los mapas de sombras. No se resuelven la refracción atmosférica, las nubes como obstáculos volumétricos, las crestas irregulares dentro del disco ni un perfil solar independiente para cada objeto. El contraste con un muestreo más fino se describe en [las pruebas](pruebas.md#embrague-horizonte-y-refugios).

En las calles detalladas se conservan las posiciones cartografiadas de los árboles. Se estiman diámetros, quiebros de los troncos, raíces al pie y ramificaciones. En calidad media y alta una textura de un metro por muestra atenúa la luz ambiental bajo las copas. Los sectores comparten un margen de 48 m. El contraluz atraviesa parte de las hojas. El volumen, el color y la transmisión de las copas son elecciones gráficas.

## Zona comercial de Siete Palmas

![Vista elevada del centro comercial y el estadio en JustDrive](media/centro-aerea.jpg)

Las tres salidas de la avenida Pintor Felo Monzón se sitúan en la calzada. Los establecimientos sirven de referencia para reconocer el lugar. El [directorio del centro](https://sietepalmascc.com/conocenos) y la [información turística municipal](https://lpavisit.com/atractivo/zona-comercial-siete-palmas/) permiten identificar la zona. La geometría se obtiene de las fuentes cartográficas indicadas a continuación.

El [extractor](../geo/mall.py) contrasta los vértices de las parcelas del [Centro Comercial Siete Palmas](https://www.openstreetmap.org/way/31508308) y [El Corte Inglés](https://www.openstreetmap.org/way/31508327) con las teselas de producción. Solo se reemplaza una huella si coinciden todas las coordenadas y la altura del registro. Se mantiene una colisión por parcela al cruzar el límite de sector. La cubierta de la [galería oriental](https://www.openstreetmap.org/way/836830519) de 5 m y la del [lado occidental](https://www.openstreetmap.org/way/1456731784) dejan de formar dos muros macizos. Se simulan apoyos con contacto individual.

En el primer centro se combinan las plantas sobre rasante de las partes del Catastro con la huella OSM. Las tres secciones por encima de la planta baja cubren unos 15.787, 15.028 y 9.310 m² en planta tras unir, recortar y simplificar los polígonos. Son medidas de la envolvente. Hay incertidumbre en los patios y accesos, y se estiman 4,86 m por planta. Los colores de las pistas, el trazado de los paneles y la distribución de los equipos en cubierta son interpretaciones de la ortofoto. Los materiales, escaparates, marquesinas y rótulos son de diseño propio.

![Cúpulas del edificio sur y galería sobre la acera en el simulador](media/hipercor-aerea.jpg)

El segundo edificio conserva la altura base de 18 m y añade los cuerpos de 20 m de las vías [1213924039](https://www.openstreetmap.org/way/1213924039) y [1213924040](https://www.openstreetmap.org/way/1213924040). El contraste radial en PNOA de máxima actualidad sitúa dos círculos de cubierta en las coordenadas locales (45.161,6, 12.105,6) y (45.137,2, 12.165,0), con radios estimados de 7,6 y 7,2 m. La elevación de las cúpulas y los lucernarios del ala occidental se simulan.

### Ocho pasos en Pintor Felo Monzón

Se estudian las calzadas a ambos lados de la mediana en dos tramos de unos 195 y 136 m. La suma de los cuatro ejes es de 662,3 m. La [glorieta intermedia](#rotonda-doctor-manuel-paradas-fariñós) tiene un modelo propio. Las [peticiones de ortofoto y sus huellas](../geo/north.json) fijan una ventana de 480 × 580 m a 20 cm por píxel en EPSG:4083. Se comparan PNOA de máxima actualidad y PNOA 2021 del [IGN](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web), © Sistema Cartográfico Nacional, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Se corrigió el recuento inicial de 77 a 80 franjas. El [segundo análisis](../geo/mall_walk.py) amplía la búsqueda hasta 7 m a ambos lados, toma la mediana en los 2,5 m centrales y mide el ancho a media prominencia de cada máximo. El muestreo interpolado cada 5 cm sirve para ajustar perfiles dentro de la imagen de 20 cm. Las medidas siguientes describen el modelo.

| Nodo OSM | Tramo y sentido | Longitud por franja | Franjas de máxima actualidad / 2021 | Detectadas en ambos vuelos |
|---|---|---:|---:|---:|
| 4278024201 | Centro, sur | 4,20–4,76 m | 10 / 0 | 9 |
| 2536323717 | Centro, sur | 4,93–5,06 m | 0 / 10 | 4 |
| 2536323723 | Centro, parque | 4,87–5,44 m | 10 / 0 | 10 |
| 4278024200 | Centro, parque | 4,72–5,17 m | 0 / 10 | 6 |
| 352988331 | Hipercor, sur | 3,59–4,21 m | 10 / 0 | 10 |
| 4275734738 | Hipercor, sur | 3,68–4,04 m | 8 / 2 | 8 |
| 4275734737 | Hipercor, parque | 4,03–4,11 m | 0 / 10 | 8 |
| 1942791751 | Hipercor, parque | 4,05–4,16 m | 0 / 10 | 4 |

Los [resultados por franja](../core/mall-walk.json) identifican el vuelo utilizado y las 59 coincidencias. Se da preferencia a máxima actualidad cuando al menos ocho franjas completas superan el umbral de contraste. Una sombra interrumpe dos perfiles de 2536323717. Sus centros y anchos proceden de 2021 y se estiman sus extremos con las otras ocho franjas del mismo paso. En las ocho líneas de detención se delimitaron a mano los intervalos visibles, se descartaron desviaciones superiores a 16 cm y se ajustó una recta por vuelo. En el origen de cada paso las rectas difieren entre 5 y 148 mm. Las oclusiones y la resolución limitan la precisión.

![Paso de peatones con lluvia frente a El Corte Inglés en el simulador](media/felo-paso-lluvia.jpg)

Las dos bandas longitudinales del paseo y 57 juntas oscuras transversales se distinguen en ambas imágenes. Hay 29 coincidencias junto al Centro Comercial Siete Palmas y 28 frente a Hipercor, a menos de 26 cm entre vuelos. Se modelan los 34 setos de OpenStreetMap, con 49 tramos que suman aproximadamente 405 m. La especie, la poda, los acabados y el despiece fino de las losas son aproximaciones visuales.

![Paseo de la mediana, alineaciones de árboles y setos](media/felo-paseo.jpg)

### Carriles y cubierta frente al centro comercial

![Calzada hacia el sur, banda lateral y coches estacionados](media/felo-comercio.jpg)

El [análisis reproducible](../geo/commercial.py) utiliza las dos ortofotos indicadas arriba. Cada imagen se proyecta en el sentido de circulación y se interpola cada 10 cm para localizar máximos de brillo entre dos muestras laterales separadas 80 cm. La resolución de origen sigue siendo 20 cm. A partir de bandas de búsqueda elegidas a mano, se ajustan once rectas por mínimos cuadrados robustos. De 223 máximos por ventanas de 12 m, 220 quedan a menos de 24 cm de su propia recta. Esta cifra describe el ajuste interno, no la precisión geográfica.

La longitud de los trazos y el intervalo entre sus centros se estiman con la toma de 2021, menos afectada por sombras en la calzada este. Se cuentan 70 máximos compatibles con las cuatro secuencias. La [tabla de resultados](../core/commercial.json) guarda el desfase inicial y la mediana de la desviación absoluta de cada serie. Estos datos se usan para reconstruir 84 trazos entre los pasos, incluidos los intervalos ocultos. Las siete líneas laterales se representan continuas. Hay incertidumbre en las interrupciones de acceso, la anchura de la pintura y los cambios posteriores a 2021.

| Calzada | Picos de 2021 | Tramo pintado | Intervalo | Ancho del carril derecho a mitad de tramo | Centro respecto al eje OSM, positivo a la derecha |
|---|---:|---:|---:|---:|---:|
| [Centro, hacia el sur](https://www.openstreetmap.org/way/31545092) | 21 | 2,23 m | 7,51 m | 3,29 m | −0,25 m |
| [Centro, hacia el parque](https://www.openstreetmap.org/way/31545102) | 21 | 2,01 m | 7,47 m | 2,67 m | +1,32 m |
| [Hipercor, hacia el sur](https://www.openstreetmap.org/way/1332411819) | 14 | 2,41 m | 7,40 m | 3,16 m | +1,12 m |
| [Hipercor, hacia el parque](https://www.openstreetmap.org/way/197021776) | 14 | 2,30 m | 7,46 m | 3,16 m | +2,11 m |

El [análisis lateral](../geo/mall_edge.py) compara en ambos vuelos el máximo gradiente de brillo desde la calzada hacia la acera derecha en ventanas de 12 m. Exige coincidencias a 18 cm o menos en cinco ventanas o más, repartidas en al menos 60 m. Se toma la mediana de las posiciones medias y se descarta un ajuste si algún par se aparta de ella más de 18 cm. Los [resultados](../core/mall-edge.json) representan la transición visible. Podría tratarse del borde de la rigola y no de la cara vertical del bordillo.

| Tramo en el sentido de circulación | Pares aceptados | Distancia lateral del borde derecho al eje OSM en el modelo |
|---|---:|---:|
| Centro hacia el sur | 8 | 5,50 m |
| Centro hacia el parque | 7 en ventanas de 3 m | De 5,70 a 5,91 m |
| Hipercor hacia el sur | 10 en ventanas de 3 m | De 5,04 a 4,47 m |
| Hipercor hacia el parque | 5 | 5,825 m |

En las dos calzadas centrales de la tabla solo hubo una y tres coincidencias con ventanas de 12 m. Para aprovechar los huecos entre coches, el segundo análisis usa ventanas disjuntas de 3 m, el mismo umbral de gradiente y el mismo requisito de concordancia entre vuelos. Se ajusta una recta a los centros con residuos inferiores a 13 cm y se extrapola hasta ambos extremos. La anchura se adapta a la pintura de cada paso durante los primeros 4 m y enlaza con la sección estimada en los 10 m siguientes. La malla de la acera, los alcorques, el desgaste del firme, la ocupación simulada, el contacto de las ruedas y la detección de salidas de la calzada comparten esa sección. La posición de las 26 rejillas, el desnivel de los 16 rebajes y las luminarias son estimaciones.

![Acera, rigola y aparcamiento en el frente comercial de Siete Palmas](media/calzada-siete-palmas.jpg)

El centro de salida y el tráfico siguen la mitad del espacio entre la discontinua y la marca derecha. En los primeros y últimos 18 m se suaviza el enlace con la red contigua. El desgaste del asfalto sigue las dos trayectorias y la adherencia de cada neumático se consulta sobre las mismas franjas que se dibujan.

Se importan del extracto de [OpenStreetMap](https://www.openstreetmap.org/copyright) los indicadores de marquesina y banco y las referencias de siete paradas. La [725](https://www.openstreetmap.org/node/596386959) figura sin marquesina. Su poste se desplaza unos 2,12 m hacia la acera para librar la calzada modelada. Las referencias 636, 736, 704, 624, 101011 y 101032 se muestran con cubierta y banco. La forma del mobiliario y la separación de las paradas próximas son aproximadas. No se asignan servicios de guaguas a partir de estos números. Los 42 coches estacionados son una ocupación simulada con colisión. Queda por verificar el uso autorizado de las bandas y la posición de cada vado.

![Vista de la cubierta comercial generada por el simulador](media/cubierta-siete-palmas.jpg)

El [directorio del centro](https://sietepalmascc.com/el-centro/mf-padel-7-palmas) indica seis pistas de pádel en la planta 3. Una es transversal y cinco son longitudinales según lo visible en PNOA de máxima actualidad. Se situaron las [seis pistas](../apps/web/deck.json) con una plantilla de 20 × 10 m, buscando contraste en las líneas de servicio y la divisoria dentro de ±1,2 m de las posiciones iniciales. Se aplicó una corrección común estimada de −1,95 y −1,60 m en los dos ejes locales, comprobando que cada rectángulo cabe en la envolvente de la tercera planta. La altura de juego, la corrección por el desplazamiento aparente de objetos elevados, las redes, los focos, los lucernarios y los paneles carecen de verificación de campo.

![Reflejos de la avenida y estanterías a dos profundidades](media/escaparates-felo.jpg)

Los escaparates simulan dos planos interiores. En calidad media y alta reutilizan las seis vistas del entorno que se generan para la pintura y las ventanillas de los coches. Se corrige el paralaje suponiendo la fachada opuesta a 26 m, con transición a cielo aproximado a distancia. Los reflejos se actualizan por caras y pueden mostrar retraso en movimiento. Los locales y su contenido son interpretaciones originales.

## Rotonda Doctor Manuel Paradas Fariñós

![Planta de la rotonda y los cuatro accesos en el simulador](media/farinos-planta.jpg)

La [extracción de la glorieta](../geo/farinos.py) contrasta las ocho vías del anillo de dos carriles, entre ellas [31538821](https://www.openstreetmap.org/way/31538821) y [1325863146](https://www.openstreetmap.org/way/1325863146), con el extracto de OpenStreetMap fijado para el proyecto. El anillo enlaza las cuatro calzadas modeladas de Pintor Felo Monzón y ambos sentidos en cada lado de Hoya de la Gallina. Se mantienen los tres nodos semafóricos sobre el anillo y los pasos de peatones de las avenidas. Las fases son simuladas.

En las [ortofotos del IGN](../geo/north.json) de máxima actualidad y de 2021 se usa la misma ventana de 188 × 148 m con píxeles de 20 cm. Se buscan máximos claros en torno al bordillo de la isleta sobre 720 radios. Un ajuste robusto limita el peso de los vehículos y de la vegetación. En la primera imagen 517 máximos quedaron a menos de 40 cm del círculo ajustado y en la segunda, 705. Los centros difieren unos 10 cm en estas dos imágenes. Esta diferencia mide repetibilidad interna y no determina la precisión en el terreno.

| Elemento | Resultado aplicado | Alcance |
|---|---|---|
| Isleta | Centro aproximado E 455.249,1 y N 3.107.955,4 m en EPSG 4083. Radio 20,46 m | Media de los dos ajustes |
| Línea discontinua | Radio 24,63 m, con centro propio unos 0,66 m al sureste del de la isleta | 179 muestras a menos de 40 cm en la toma de 2021. El reparto de los trazos es aproximado |
| Paso occidental | 17 franjas de unos 4 m | Máxima actualidad. El paso continuo combina los nodos 1709963721 y 352930539 |
| Paso oriental | 10 franjas de unos 3,9 m | Imagen de 2021. Nodo 447597840, con oclusión parcial en la otra toma |

Los bordillos exteriores y cuatro cebreados se trazaron sobre la imagen. Se interpolaron las partes bajo el arbolado y se ajustaron las uniones con la red vial. La separación de las líneas y las dimensiones de aceras, refugios, zonas verdes, báculo central, luminarias y plaza oriental son interpretaciones. Las [marcas](../core/farinos.ts) alimentan el mapa, el dibujo 3D y el contacto de los neumáticos. Los bordillos de la isleta y los cuatro encuentros exteriores reaccionan al paso de las ruedas. Los [dos refugios de la mediana](../core/farinos.ts) comparten el contorno entre malla y contacto. La altura asumida pasa de 2,3 a 16,3 cm en 1,44 m de transición. Se dejan libres los rebajes y solo se comprueba contacto lateral con tramos de altura media superior a 7,2 cm. Los vehículos de tráfico siguen el carril exterior y los [ocho enlaces](../core/farinos-lanes.ts). Quedan por contrastar el carril interior, los movimientos permitidos, los giros y la posición actual de las líneas de detención.

La revisión de ambos vuelos corrigió el contorno noreste junto a la última franja oriental. Se ajustaron los extremos de dos líneas de detención de Hoya de la Gallina y el comienzo de las discontinuas al sur, parcialmente oculto por árboles. El resto del trazado y los radios se conservan. Se comprueba que la pintura quede dentro de la calzada triangulada.

Los cuatro pasos de Pintor Felo Monzón contiguos al anillo se agrupan de dos en dos. Se emplean los centros y direcciones medidos de los nodos 2536323717 y 2536323723 en el norte, 352988331 y 1942791751 en el sur. La [simulación peatonal](../core/avenue-crossings.ts) enlaza una acera, la mediana y la segunda acera. Comprueba los vehículos antes de cada cruce, incluidos el jugador y quienes salen del anillo. En los dos semaforizados del sur se reserva tiempo de verde peatonal. En el norte se modela la cesión sin semáforo. La velocidad a pie de 1,28 m/s, las esperas, la afluencia y la coordinación semafórica son supuestos.

## Estación y aparcamiento de Hoya de la Gallina

Entre la avenida y la fachada norte de El Corte Inglés se puede circular por los viales interiores y pasar bajo las dos marquesinas. La [ficha de la estación](https://www.repsol.es/buscador-eess-y-puntos-de-recarga/las-palmas/palmas-de-gran-canarias/av-hoya-de-la-gallina-sn/) confirma la dirección y la tienda. Los rótulos del simulador son originales.

![Vista cenital en el motor 3D del recinto, los dos centros comerciales y la avenida](media/estacion-planta.jpg)

* El [generador](../geo/forecourt.py) contrasta el [recinto](https://www.openstreetmap.org/way/1415458136), ocho vías de servicio y cinco contornos con la edición de OpenStreetMap usada en el proyecto. Compara los vértices cuantizados a decímetros con la tesela 45_12. Solo se excluyen del bloqueo las cubiertas [924135969](https://www.openstreetmap.org/way/924135969) y [1415458143](https://www.openstreetmap.org/way/1415458143). Los tres edificios cerrados conservan su huella.
* Para medir las dos filas centrales se usan las [ortofotos del PNOA](https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web) de máxima actualidad y de 2021, solicitadas a 20 cm por píxel. Las [peticiones y sumas de comprobación](../geo/north.json) corresponden a `mall.jpg` y `mall21.jpg`. En cada imagen se muestrean siete divisorias en 43 secciones a intervalos de 22 cm. Se busca la máxima diferencia de luminancia respecto a dos muestras a 33 cm de cada lado y se ajustan separación y orientación en conjunto con una pérdida robusta. La transversal se estima por la mediana de las detecciones a lo largo de la fila.
* En máxima actualidad resultan **2,617 m entre ejes** y 22,819° desde el este hacia el sur. En 2021 se obtienen 2,627 m y 22,557°. Con un fondo común de referencia de 5 m, los 21 puntos de ambas retículas se separan hasta 12,1 cm. Es concordancia entre dos ajustes con el mismo método. No establece la precisión absoluta ni confirma el estado actual. La [retícula del juego](../core/forecourt.json) usa el primer ajuste.
* Para los siete extremos del lado norte se busca la caída a la mitad del contraste de la raya respecto a dos perfiles paralelos a 36 cm. Se excluyen perfiles ambiguos, oscuros o con diferencias entre vuelos superiores a 16 cm. Coinciden los separadores 1, 2, 3 y 6 contando desde cero. El fondo mediano de los cuatro pares es 5,04 m. En esos trazos se utiliza la longitud de máxima actualidad redondeada a 5 cm. En los huecos y en la fila contraria se mantienen 5 m. Son longitudes de pintura estimadas. Las dimensiones útiles, las pendientes y la ocupación actual siguen sin comprobarse.
* En las tres filas al oeste, al este y al sur de la retícula se ajustan cinco trazos por fila. A intervalos de 14 cm se busca el máximo contraste con dos muestras paralelas a 37 cm de la pintura. Se ajustan origen, paso y pendiente con una pérdida robusta y se cuentan los apoyos a menos de 15 cm del ajuste. El vuelo más reciente da pasos de 2,616, 2,510 y 2,620 m respectivamente. El de 2021 da 2,608, 2,551 y 2,624 m. En la fila oriental solo se aprovechan 1,68 m de perfil. En la meridional las marcas en sombra son débiles y la primera línea difiere 0,975 m entre vuelos. Se usa el ajuste de máxima actualidad y se conserva la discrepancia como límite de la reconstrucción. El fondo útil y los extremos siguen estimados. Se han centrado siete coches entre estas quince divisorias.
* La hilera junto a la tienda, las flechas, las bandas junto a la fachada, la tienda, los paneles solares, las luces, los soportes, la distribución de los surtidores y los acabados son interpretaciones. Se simulan 17 coches estacionados. La pendiente procede del terreno interpolado de 5 m, sensible a los desniveles exteriores. Quedan por medir niveles, rebajes, accesos, gálibos, cerramientos y señales. Las bandas no añaden obligaciones al examen.

![Fila meridional de plazas en el simulador, vista desde el vial de servicio](media/plazas-sur.jpg)

![Vista de las isletas, mangueras e iluminación de la tienda de noche en el simulador](media/estacion-noche.jpg)

La [planta](../core/forecourt.ts) se comparte entre el mapa, el renderizado y el contacto de los neumáticos con la pintura y el hormigón. Las tres isletas y los cuatro postes de la cubierta secundaria tienen volúmenes de colisión y participan en la detección de marcha atrás. Los detalles de mangueras, las farolas y el resto de accesorios no tienen colisión individual. [Pruebas del recinto y la maniobra](pruebas.md#estación-y-marcha-atrás-en-siete-palmas).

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
.venv/bin/python geo/hoya_crossing.py
.venv/bin/python geo/ponds.py --fetch
.venv/bin/python geo/patios.py
.venv/bin/python geo/matias.py
.venv/bin/python geo/fondos.py
.venv/bin/python geo/segura.py
.venv/bin/python geo/tribuna.py
.venv/bin/python geo/canopy.py
.venv/bin/python geo/signals.py
.venv/bin/python geo/hoya_axis.py
.venv/bin/python geo/homes.py
.venv/bin/python geo/daylight.py
.venv/bin/python geo/avenue.py
.venv/bin/python geo/feria.py
.venv/bin/python geo/alferez.py
.venv/bin/python geo/mall.py
.venv/bin/python geo/commercial.py
.venv/bin/python geo/dash_ends.py
.venv/bin/python geo/farinos.py
.venv/bin/python geo/forecourt.py
.venv/bin/python geo/transit.py
.venv/bin/python geo/calming.py
node --import tsx tools/skylight.mjs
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
