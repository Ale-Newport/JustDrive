# Estado de JustDrive

**Versión preliminar 0.2.0. Entrega integral pendiente.** [Web](https://ale-newport.github.io/JustDrive/) · [Distribución](https://github.com/Ale-Newport/JustDrive/releases/tag/v0.2.0) · [Datos de Las Palmas y pruebas](docs/palmas.md). La red sigue en map-261220. La capa lp-1 se distribuye con el código. Los recursos y modelos son originales o proceden de las fuentes indicadas. Sigue pendiente alcanzar el nivel de calidad visual, dinámica y de contenidos solicitado.

## Estado de los criterios de entrega

| Criterios | Implementado y comprobable | Alcance pendiente |
|---|---|---|
| 1–3. Distribución | Instalador NSIS probado en Windows Server 2025 y ZIP portable x64 para Windows, aplicaciones Mac arm64 y x64, web desplegada por Actions | Firma de distribución, notarización, validación en Windows 11 físico y renderizado Intel |
| 4–5. Mapa y terreno | 31.620 vías, 240.946 segmentos, 75.839 huellas OSM, 35.545 volúmenes adicionales, relieve DSM y MDT de 5 m en Las Palmas, perfiles separados para 1.553 tramos. Grafo conectado a destinos de los 21 municipios desde Siete Palmas | Censo completo de vías públicas, validación de transitabilidad, MDT insular, geometrías e inspección de alturas, rampas y portales |
| 6–7. Señales | Se importan 2.162 STOP, 1.251 ceda, 139 nodos de semáforo y 10.523 cruces peatonales, 371 etiquetados con semáforo y representados en la web. Modelos y marcas parciales, fases calculadas | Trabajo de campo, catálogo reglamentario completo, orientación, programas municipales y líneas de detención con evidencia. No hay verificación oficial |
| 8. Agentes | Coches y peatones simulados en el entorno cercano, paradas, seguimiento y respuesta al jugador | Transporte público, ciclistas, cambios complejos, bloqueos y validación de prioridades, demanda con aforos |
| 9–13. Vehículos | 12 configuraciones con cuatro contactos, suspensión, ABS, TC y asistencia de estabilidad simplificados, cambio manual y automático, cabina paramétrica con pedales, palanca y espejos ajustables, datos de mandos, 8 cámaras y tres vistas traseras renderizadas | Modelos individuales de alta fidelidad, validación dinámica por rueda, ajustes y animaciones completas, calibración de espejos |
| 14–15. Hardware | Teclado, ratón, táctil básico, API de mandos, calibración por dispositivo, ejes independientes, palanca en H y ventana auxiliar con telemetría | Pruebas físicas de periféricos, retorno de fuerza, proyección multipantalla y dispositivos secundarios por red |
| 16–19. Práctica | Mapa, buscador, sentido, favoritos, hora, 5 climas, 25 temas, rutas dirigidas, semillas, instrucciones y duraciones ajustables | Validación de cada salida, maniobras reglamentarias, demostraciones por tema y exámenes completos. El examen fiel queda deshabilitado |
| 20–22. Evaluación | Umbrales versionados, incidencias y avisos, historial IndexedDB, recomendaciones, exportación JSON e impresión, reproducción por muestras | Cobertura completa del baremo, evaluación humana, reproducción determinista total y resultados validados |
| 23–24. Instructor y editor | Perfiles, freno, notas, telemetría, propuestas de corrección fechadas, revisión local y exportación | Control avanzado del instructor, edición geométrica y de carriles, integración de propuestas verificadas |
| 25. Mantenimiento | Importación, manifiestos, huellas, versiones, [comparación probada en Actions](https://github.com/Ale-Newport/JustDrive/actions/runs/50929282198) con calendario mensual y triangulación de observaciones | Verificar primera ejecución programada, detección y OCR, actualización por sector sin reconstrucción global, migraciones y publicación controlada |
| 26–27. Calidad | Pruebas de núcleo, sesiones automatizadas, medidas, documentación y commits publicados | Validación independiente, sesiones largas, otras GPU, dispositivos y pruebas de campo. No se ha asignado una licencia al código propio |

## Cobertura de atributos

Por longitud de ejes viales, el 21,13 % contiene una etiqueta numérica simple de número de carriles, el 0,93 % de anchura y el 28,50 % de límite de velocidad. Las cifras se refieren al extracto y al filtro actual. No indican precisión sobre el terreno ni proporción de calles reales completas.

## Validación de la revisión

Las 18 pruebas de la revisión web pasan. La conducción automática completó 226,90 km en siete rutas con cero recolocaciones. Se modificaron la anticipación en curva y el coste de cambios bruscos de rumbo. El agente tomó alternativas a los giros anteriores en GC-172 y GC-20, que siguen pendientes de revisión local. El ensayo no incluye tráfico ni geometría 3D. Chrome, Edge, Firefox y WebKit generaron informes en local. El paquete arm64 en M2 Max dio 120,05 FPS exteriores y 102,66 FPS en cabina en intervalos de seis segundos a 1080p.

En la web posterior al paquete 0.2.0 se ha corregido el coste del giro de Calle Los Frailes al llegar a Valsequillo. [42 sesiones](docs/recorridos.md) alcanzaron los destinos de los 21 municipios en seco y lluvia, sin recolocaciones. Los binarios de la 0.2.0 conservan la ruta anterior. El instalador se probó en Windows Server virtualizado con cadencia insuficiente a 1080p, ver [pruebas](docs/pruebas.md). La comprobación de WebGL en Intel sigue abierta. La web incorpora los ciclos peatonales de pasos semaforizados y evita cambiar de calle por proximidad a accesos perpendiculares. Estas correcciones también deben incorporarse al próximo paquete de escritorio.

## Próxima intervención

1. Reproducir la prueba de [ingeniería](docs/ingenieria.md) y consultar los [avisos de cobertura](docs/cobertura.md). No sustituir el paquete de producción hasta estabilizar IDs de segmentos entre importaciones y migrar el progreso.
2. Verificar con autoescuelas y administración las citaciones actuales, calzadas, líneas y maniobras en Hoya del Enamorado, Siete Palmas y Fuente Luminosa. Registrar permisos y fechas. La referencia de una autoescuela por sí sola no certifica el estado actual.
3. Verificar los gálibos, resolver oclusiones de terreno en túneles y ensayar cruces complejos desde ambas direcciones. Refinar cotas y resolver cruces a distinto nivel antes de activar evaluación de señales. Priorizar Almatriche, Tamaraceite, La Feria, Escaleritas y Ciudad Alta y después completar Las Palmas y Telde. Las fases restantes tienen importación insular base. La reconstrucción detallada del resto de municipios y de los hitos reconocibles sigue pendiente.
4. Ampliar el corpus de pruebas de coche, tráfico, navegador y hardware. Medir pendientes reales, aplicar los cambios solo después de comprobarlos y repetir los recorridos con cada versión. Mantener sin penalización las señales y contactos cuya evidencia sea insuficiente.
