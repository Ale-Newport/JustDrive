# Estado de JustDrive

**Versión preliminar 0.3.0. Entrega integral pendiente.** [Web](https://ale-newport.github.io/JustDrive/) · [Distribución](https://github.com/Ale-Newport/JustDrive/releases/tag/v0.3.0) · [Datos de Las Palmas y pruebas](docs/palmas.md). La red sigue en map-261220. La capa lp-1 se distribuye con el código y [gc-mdt-1](docs/relieve.md) se descarga por separado durante la preparación. Los recursos y modelos son originales o proceden de las fuentes indicadas. Sigue pendiente alcanzar el nivel de calidad visual, dinámica y de contenidos solicitado.

## Estado de los criterios de entrega

| Criterios | Implementado y comprobable | Alcance pendiente |
|---|---|---|
| 1–3. Distribución | Instalador NSIS probado en Windows Server 2025 y ZIP portable x64 para Windows, aplicaciones Mac arm64 y x64, web desplegada por Actions | Firma de distribución, notarización, validación en Windows 11 físico y renderizado Intel |
| 4–5. Mapa y terreno | 31.620 vías, 240.946 segmentos, 75.839 huellas OSM, 35.545 volúmenes adicionales, MDT de 5 m sobre los 228.904 nodos insulares, perfiles separados para 1.553 tramos. Grafo conectado a destinos de los 21 municipios desde Siete Palmas | Censo completo de vías públicas, validación de transitabilidad, validación de peraltes, geometrías e inspección de alturas, rampas y portales |
| 6–7. Señales | Se importan 2.162 STOP, 1.251 ceda, 139 nodos de semáforo y 10.523 cruces peatonales, 371 etiquetados con semáforo y representados en la web. Modelos y marcas parciales, fases calculadas | Trabajo de campo, catálogo reglamentario completo, orientación, programas municipales y líneas de detención con evidencia. No hay verificación oficial |
| 8. Agentes | Coches y peatones simulados en el entorno cercano, paradas, luces de freno, aviso de giro, seguimiento y respuesta al jugador, contactos según orientación y nivel | Transporte público, ciclistas, cambios complejos, bloqueos y validación de prioridades, demanda con aforos |
| 9–13. Vehículos | 12 configuraciones con cuatro cotas de contacto, carga por peralte y torsión, suspensión, ABS, TC y asistencia de estabilidad simplificados, cambio manual y automático, cabina paramétrica con pedales, palanca y espejos ajustables, datos de mandos, 8 cámaras y tres vistas traseras renderizadas | Modelos individuales de alta fidelidad, validación dinámica por rueda, ajustes y animaciones completas, calibración de espejos |
| 14–15. Hardware | Teclado, ratón, táctil básico, API de mandos, calibración por dispositivo, ejes independientes, palanca en H y ventana auxiliar con telemetría | Pruebas físicas de periféricos, retorno de fuerza, proyección multipantalla y dispositivos secundarios por red |
| 16–19. Práctica | Mapa, buscador, sentido, favoritos, hora, 5 climas, 25 temas, selección de tramo en diez ejercicios, medición de retroceso en pendiente, rutas dirigidas, semillas, instrucciones y duraciones ajustables | Validación de cada salida, maniobras reglamentarias, demostraciones por tema y exámenes completos. El examen fiel queda deshabilitado |
| 20–22. Evaluación | Umbrales versionados, incidencias y avisos, historial IndexedDB, recomendaciones, exportación JSON e impresión, reproducción por muestras con mandos y luces | Cobertura completa del baremo, evaluación humana, reproducción determinista total y resultados validados |
| 23–24. Instructor y editor | Perfiles, freno, notas, telemetría, propuestas de corrección fechadas, revisión local y exportación | Control avanzado del instructor, edición geométrica y de carriles, integración de propuestas verificadas |
| 25. Mantenimiento | Importación, manifiestos, huellas, versiones, [comparación probada en Actions](https://github.com/Ale-Newport/JustDrive/actions/runs/50929282198) con calendario mensual y triangulación de observaciones. Parche reversible por archivo, detección de índices ambiguos y conversión local de informes exportados | Verificar primera ejecución programada, detección y OCR, regeneración sin reconstrucción global, migración integrada del historial y publicación controlada |
| 26–27. Calidad | Pruebas de núcleo, sesiones automatizadas, medidas, documentación y commits publicados | Validación independiente, sesiones largas, otras GPU, dispositivos y pruebas de campo. No se ha asignado una licencia al código propio |

## Cobertura de atributos

Por longitud de ejes viales, el 21,13 % contiene una etiqueta numérica simple de número de carriles, el 0,93 % de anchura y el 28,50 % de límite de velocidad. Las cifras se refieren al extracto y al filtro actual. No indican precisión sobre el terreno ni proporción de calles reales completas.

## Validación de la revisión

En la revisión web posterior a los paquetes se completaron 31 pruebas de Node y cuatro de Python. El vehículo de prueba alcanzó los destinos de los [21 municipios en seco y lluvia](docs/recorridos.md), sin recolocaciones. Los 1.243,66 km acumulados comparten tramos. El ensayo aísla el control y la física, sin tráfico, colisiones urbanas ni renderizado. La corrección del relieve en la GC-60 resolvió dos detenciones en mojado. Persisten 726 avisos de pendiente o giro en las rutas. La orientación de las señales y el examen fiel siguen sin validación externa.

Se probó la salida con ortofoto en Hoya del Enamorado, la orientación, el cruce semaforizado y la escobilla. La lluvia incorpora gotas, barrido y reflejos en calidad media y alta. El sonido diferencia motor eléctrico y de combustión, rodadura, lluvia y tráfico cercano. Se recorta el terreno en túneles y se separan las superficies que cruzan el interior. Se revisaron capturas de GC-23 y Julio Luengo. El horizonte y los materiales del relieve siguen siendo aproximaciones.

Chrome, Edge, Firefox y WebKit generaron informes locales. En la aplicación arm64 del M2 Max, a 1080p en intervalos de seis segundos, se midieron 120,12 FPS de cabina en seco y 112,60 con lluvia. El instalador 0.3.0 pasó en Windows Server 2025 virtualizado con cadencia insuficiente. La sesión pública de Chrome pasó al segundo intento y se comprobó también con lluvia. El Mac Intel virtual no pudo crear WebGL 2. [Método, resultados y límites](docs/pruebas.md).

La revisión posterior a los paquetes añade [migración y reversión](docs/ingenieria.md#parche-y-recuperación-de-posiciones) a las herramientas. Cuatro pruebas de Python correctas. En la comparación del mapa consigo mismo se detectaron seis sentidos ambiguos en la vía OSM 1590120296. La restauración local conservó todos los archivos de la versión de referencia sin diferencias. No se sustituyó el mapa ni se tocó el historial del usuario.

La web posterior a la 0.3.0 selecciona la salida de Academia después de cargar el relieve y mide el retroceso en pendiente. Se verificó en Hoya del Enamorado en una subida estimada del 5,4 %. Los contactos distinguen coches a distinta altura en estructuras del grafo. En el paquete 0.3.0 arm64 se probaron las doce configuraciones de coche con informes en un perfil temporal.

En la [comparación del 20 al 21 de diciembre](https://github.com/Ale-Newport/JustDrive/actions/runs/50945093204) cambiaron siete archivos de contenido. Se probó aplicar el parche y revertirlo en una copia. Quedan 312 sentidos de circulación pendientes de correspondencia. El candidato sigue en revisión.

La web permite salir junto al [Estadio de Gran Canaria y Gran Canaria Arena](docs/palmas.md#ciudad-deportiva-de-siete-palmas) por Matías Vega Guerra. Hay 44 huellas deportivas con geometría propia, dos niveles de detalle, diez inspecciones de carga en Chrome y dos maniobras de aceleración y frenada. La configuración se basa en la ortofoto y documentación del conjunto anterior a las obras. La reforma, los accesos, los acabados y las cotas reales siguen pendientes de contraste.

## Próxima intervención

1. Reproducir la prueba de [ingeniería](docs/ingenieria.md) y consultar los [avisos de cobertura](docs/cobertura.md). No sustituir el paquete de producción hasta estabilizar IDs de segmentos entre importaciones y migrar el progreso.
2. Verificar con autoescuelas y administración las citaciones actuales, calzadas, líneas y maniobras en Hoya del Enamorado, Siete Palmas y Fuente Luminosa. Registrar permisos y fechas. La referencia de una autoescuela por sí sola no certifica el estado actual.
3. Verificar los gálibos, resolver oclusiones de terreno en túneles y ensayar cruces complejos desde ambas direcciones. Refinar cotas y resolver cruces a distinto nivel antes de activar evaluación de señales. Priorizar Almatriche, Tamaraceite, La Feria, Escaleritas y Ciudad Alta y después completar Las Palmas y Telde. Las fases restantes tienen importación insular base. La reconstrucción detallada del resto de municipios y de los hitos reconocibles sigue pendiente.
4. Ampliar el corpus de pruebas de coche, tráfico, navegador y hardware. Medir pendientes reales, aplicar los cambios solo después de comprobarlos y repetir los recorridos con cada versión. Mantener sin penalización las señales y contactos cuya evidencia sea insuficiente.
