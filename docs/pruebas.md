# Validación de JustDrive

La [versión 0.2.0](palmas.md) incorpora 17 pruebas, doce perfiles, siete rutas sin recolocaciones y validación a 1080p. El compacto se detuvo desde 80 km/h en 26,72 m en seco y 41,38 m en mojado. Edge, Firefox 162.0.1 y WebKit 27.2 generaron informes con la compilación local.

## Verificación posterior al despliegue

El [despliegue de la 0.2.0](https://github.com/Ale-Newport/JustDrive/actions/runs/50936683433) coincidió con el manifiesto local. En Chrome 159 se practicaron 40 m en la web pública, se activó la incidencia leve del cinturón y se recuperó la sesión tras la repetición y recarga. Las huellas de los cinco archivos de la versión coincidieron con GitHub Releases.

En [Windows Server 2025 virtualizado](https://github.com/Ale-Newport/JustDrive/actions/runs/50936973258/job/157243226125) se instaló por usuario, se llegó a 8 km/h, se alternaron vista exterior y cabina y se desinstaló sin borrar un archivo ajeno. Cadencia a 1080p de 1,12 y 1,14 FPS en el entorno de CI. Esa prueba no acredita rendimiento de una tarjeta gráfica física. La primera máquina virtual Intel abrió la aplicación pero no creó el contexto WebGL 2.

La [extensión de la prueba de conducción](recorridos.md) añade 21 destinos en seco y mojado. La 0.2.0 publicada necesitaba una recolocación en Calle Los Frailes para llegar a Valsequillo. La revisión web posterior aumenta el coste de los cambios de sentido bruscos. El nuevo recorrido mide 27,89 km frente a 27,09 km del intento inicial. Se mantienen los mismos criterios de fallo. La web cambia el coste de los giros. También tiene en cuenta el rumbo en la selección de la calle para evitar confundir un acceso lateral con la vía recorrida.

En la revisión de semáforos, 18 pruebas. Se verifican 371 nodos de cruce con semáforo y un ciclo completo en ambos sentidos en el [nodo 4278325383](https://www.openstreetmap.org/node/4278325383) de Hoya del Enamorado. El peatón solo aparece con los vehículos en fase roja. En Chrome, `node tools/district.mjs` abre el calibrador, cambia de sentido y frena en cabina conservando el nombre de la calle. Los programas y la posición de cada cabezal son estimaciones, sin consecuencias en la calificación.

![Aproximación al cruce desde el compacto](media/paso.jpg)

## Archivo histórico de 0.1.0

## Entorno y resultados

Ejecución el 21 de diciembre de 2026 en Mac Apple Silicon M2 Max, 64 GiB, Darwin 27.2 arm64, Node 26.13.1. Se realizaron sesiones automatizadas de navegador y aplicación local. No hubo conducción de un alumno real ni periféricos de simulación conectados para validar el comportamiento.

| Comprobación | Resultado observado |
|---|---|
| npm test | 12 pruebas superadas en la revisión web, 11 en el commit que produjo los paquetes |
| Construcción Vite y TypeScript | Correcta. Aviso de tamaño en Three.js, aproximadamente 570 kB en el fragmento y 143 kB con gzip |
| Geografía | 240.946 arcos geométricos, 76.429 unidireccionales, 945 con etiqueta de puente, 608 de túnel y 13.114 de rotonda. Son tramos, no recuentos de obras distintas |
| Rutas a puntos de los 21 municipios | 21 rutas encontradas y recorridas por el validador de conectividad. Ver [informe](cobertura.md) |
| Comparación de mapas iguales | Cero diferencias de contenido en vías, controles, restricciones y archivos. La [revisión manual en Actions](https://github.com/Ale-Newport/JustDrive/actions/runs/50929282198) distinguió correctamente 1.029 cambios exclusivos de compresión entre Linux y Mac. El primer disparo por calendario queda pendiente |
| Triangulación | Una prueba con intersección, falta de permiso, paralelismo y orientación opuesta. Sin fotos reales. Segundo test Python de contenido idéntico con distinta compresión e integridad incorrecta |
| Física | Desde 80 km/h y con freno máximo, 24,51 m en seco y 38,39 m en mojado. Sin tiempo de reacción. Es un resultado del modelo, pendiente de validación experimental |
| Frecuencia | El mismo escenario simulado a 30, 60 y 144 presentaciones por segundo terminó con el mismo estado físico |
| Evaluación | Umbrales E, DD, D + 5L y 10L, casos justo por debajo, reglas asistidas y evidencia insuficiente |
| Red | Se detectó un 503 temporal en Pages. El cliente web reintenta errores transitorios y el test distingue entre 503 y 404 |
| Paquetes | ZIP verificados con unzip, archivos de la aplicación y manifiesto presentes, arquitectura de ejecutables comprobada y SHA-256 locales iguales a las huellas de GitHub Releases |

## Conducción automática sobre los datos reales

El agente calcula una trayectoria dirigida desde Hoya del Enamorado, elige objetivos sobre el carril estimado y envía acelerador, freno y dirección a la misma física a 120 Hz. Control a 20 Hz, compacto automático, seco, velocidad objetivo limitada a 14 m/s. La prueba aísla el seguimiento de carretera. No incluye gráficos, tráfico, interacción con edificios, semáforos ni maniobras reglamentarias. La distancia del coche no coincide necesariamente con la suma de ejes por la salida parcial y la trayectoria en curva.

| Destino | Segmentos | Recorrido simulado | Recolocaciones automáticas |
|---|---:|---:|---:|
| Maspalomas | 906 | 55,58 km | 0 |
| Telde | 550 | 16,76 km | 0 |
| Tejeda | 1.650 | 31,55 km | 0 |
| Agaete | 1.042 | 34,30 km | 1 |
| Teror | 635 | 15,80 km | 0 |
| Arucas | 303 | 10,88 km | 1 |
| La Aldea de San Nicolás | 3.579 | 61,93 km | 0 |

El agente perdió la trayectoria cerca de [GC-172, vía 197239832](https://www.openstreetmap.org/way/197239832) y [GC-20, vía 350221050](https://www.openstreetmap.org/way/350221050). Se registra una incidencia y se recoloca en el siguiente segmento si la distancia con penalización angular supera el umbral, se atasca o retrocede demasiado. Ambas pérdidas fueron por desviación. Al acortar la anticipación en curva con la variante adaptativa se produjeron seis recolocaciones en las siete pruebas. Se mantiene la configuración inicial como predeterminada. Queda por aislar el efecto del controlador frente a la conectividad y la geometría. No se acredita que sea posible circular sin incidencias por todas las calles.

## Rendimiento medido

La aplicación Mac arm64 de la versión publicada se abrió con Playwright desde el paquete generado. Configuración de calidad media, salida en Hoya del Enamorado, tráfico medio, mediodía despejado y compacto automático. Se aceleró durante 3 s y se soltó el acelerador. Se midieron dos intervalos consecutivos de 6 s de requestAnimationFrame con lienzo de 1920 × 1080. La cabina incluye vistas traseras de frecuencia reducida. Son medidas breves de cadencia del navegador en este equipo, sin instrumentación por GPU.

| Vista | Fotogramas | Tiempo | Media | Percentil 95 de intervalo |
|---|---:|---:|---:|---:|
| Exterior | 721 | 6.005 ms | 120,1 FPS | 10,2 ms |
| Conductor | 603 | 6.003 ms | 100,5 FPS | 10,3 ms |

[Pages con reintentos](https://github.com/Ale-Newport/JustDrive/actions/runs/50927707939) en Chrome 159 sin interfaz a 1280 × 720 tardó 2,82 s desde la navegación hasta que se habilitó el botón, antes de cargar el relieve de conducción. La lectura puntual al pausar fue de 60 FPS. Otra ejecución de la compilación anterior al cambio de red tardó 4,12 s y quedó grabada en vídeo. No se han medido sesiones prolongadas, memoria gráfica, gama media ni peores casos en ciudad densa. No se extrapolan las cifras al resto de dispositivos.

## Compatibilidad

| Entorno | Comprobación | Pendiente |
|---|---|---|
| Chrome 159.0.8154.113 en Mac | Mapa, sentido inverso, destino Maspalomas, generación de práctica, cambio de coche, vista interior y exterior, aceleración, frenada, detección de cinturón, informe, repetición y progreso tras recargar desde la URL pública | Prueba extensa de todos los modos |
| Edge 159.0.4402.72 en Mac | Web pública, aceleración a 31 km/h e informe | Resto de flujos y Windows |
| Firefox 162.0.1 de Playwright | Web pública, aceleración a 30 km/h e informe | Instalación convencional y pruebas largas |
| WebKit 27.2 de Playwright | Web pública, aceleración a 31 km/h e informe | Safari de Apple no se ha probado directamente |
| Escritorio macOS arm64 | Apertura y conducción con el paquete, telemetría y pausa | Distribución notarizada y equipos adicionales |
| Escritorio Intel y Windows | Integridad y tipo de ejecutable | Apertura, conducción, instaladores y firmas de editor |
| Pantallas | Vista principal y pruebas de tamaños de navegador 390 × 844, 1280 × 720 y 1440 × 900 | Dos o tres monitores físicos, ultrapanorámica, uso táctil real |

En la siguiente matriz, P indica prueba física pendiente y — indica que no se implementa el canal. La API de mandos está conectada a la simulación, sin verificar esos modelos mediante equipos físicos.

| Familia | Detección | Dirección | Gas | Freno | Embrague | Palanca H | Botones | Fuerza | Win | Mac | Web |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Logitech G29, G920, G923 y Driving Force Shifter | P | P | P | P | P | — | P | — | P | P | P |
| Thrustmaster T150, T248, T300 y TH8A | P | P | P | P | P | — | P | — | P | P | P |
| Fanatec, MOZA, Simagic y USB genéricos | P | P | P | P | P | — | P | — | P | P | P |
| Mandos Xbox y PlayStation | P | P | P | P | P | — | P | — | P | P | P |

## Reproducción

Los scripts de navegador se ejecutaron con Playwright Core y los motores indicados. El de escritorio recibe la ruta al binario Electron dentro de la aplicación empaquetada. Para usar otros motores de Playwright instala sus binarios en la caché del proyecto.

```sh
npm test
npm run build
mkdir -p .cache
node --import tsx tools/coverage.mjs
node --import tsx tools/autodrive.mjs
node --import tsx tools/autodrive.mjs --adaptive
node tools/journey.mjs https://ale-newport.github.io/JustDrive/ --record
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node node_modules/playwright-core/cli.js install firefox webkit
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs
node tools/desktop-test.mjs /ruta/JustDrive.app/Contents/MacOS/Electron
ffmpeg -f concat -safe 0 -i .cache/frames/times.txt -vf fps=25 -pix_fmt yuv420p -vcodec libx264 -crf 24 -movflags +faststart JustDrive.mp4
```

El diagnóstico del conductor se escribe en .cache/drive-audit.json. El vídeo se obtiene de fotogramas reales de Chrome con tiempos de captura. No contiene audio.
