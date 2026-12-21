# Estado de JustDrive

**Versión preliminar 0.1.0. Entrega integral pendiente.** El repositorio público contiene el código y los flujos. El paquete cartográfico se publica fuera de Git. La aplicación se puede abrir en [Pages](https://ale-newport.github.io/JustDrive/). Los [ZIP con datos locales](https://github.com/Ale-Newport/JustDrive/releases/tag/v0.1.0) se generaron a partir de a00171c. La web incorpora desde 359b002 reintentos ante errores temporales de descarga. El código de simulación usa el mismo esquema, datos, reglas y parámetros.

## Estado de los criterios de entrega

| Criterios | Implementado y comprobable | Alcance pendiente |
|---|---|---|
| 1–3. Distribución | ZIP portable x64 para Windows, aplicaciones Mac arm64 y x64, web desplegada por Actions | Instalador Windows, firma de distribución, notarización, ejecución en Windows y en Mac Intel |
| 4–5. Mapa y terreno | 31.620 vías, 240.946 segmentos, 75.839 edificios, relieve DSM. Grafo conectado a destinos de los 21 municipios desde Siete Palmas | Censo completo de vías públicas, validación de transitabilidad, MDT/LiDAR, geometrías y perfiles separados en pasos elevados |
| 6–7. Señales | Se importan 2.162 STOP, 1.251 ceda, 139 semáforos y 10.523 nodos de cruce peatonal. Modelos y marcas parciales, fases calculadas | Trabajo de campo, catálogo reglamentario completo, orientación, programas municipales y líneas de detención con evidencia. No hay verificación oficial |
| 8. Agentes | Coches y peatones simulados en el entorno cercano, paradas, seguimiento y respuesta al jugador | Transporte público, ciclistas, cambios complejos, bloqueos y validación de prioridades, demanda con aforos |
| 9–13. Vehículos | 12 configuraciones físicas, cambio manual y automático, cabina paramétrica, datos de mandos, 8 cámaras y tres vistas traseras renderizadas | Modelos individuales de alta fidelidad, validación dinámica por rueda, ajustes y animaciones completas, calibración de espejos |
| 14–15. Hardware | Teclado, ratón, táctil básico, API de mandos y ventana auxiliar con telemetría | Calibración física, palanca en H, pedales por eje, retorno de fuerza, proyección multipantalla y dispositivos secundarios por red |
| 16–19. Práctica | Mapa, buscador, sentido, favoritos, hora, 5 climas, 25 temas, rutas dirigidas, semillas, instrucciones y duraciones ajustables | Validación de cada salida, maniobras reglamentarias, demostraciones por tema y exámenes completos. El examen fiel queda deshabilitado |
| 20–22. Evaluación | Umbrales versionados, incidencias y avisos, historial IndexedDB, recomendaciones, exportación JSON e impresión, reproducción por muestras | Cobertura completa del baremo, evaluación humana, reproducción determinista total y resultados validados |
| 23–24. Instructor y editor | Perfiles, freno, notas, telemetría, propuestas de corrección fechadas, revisión local y exportación | Control avanzado del instructor, edición geométrica y de carriles, integración de propuestas verificadas |
| 25. Mantenimiento | Importación, manifiestos, huellas, versiones, [comparación probada en Actions](https://github.com/Ale-Newport/JustDrive/actions/runs/50929282198) con calendario mensual y triangulación de observaciones | Verificar primera ejecución programada, detección y OCR, actualización por sector sin reconstrucción global, migraciones y publicación controlada |
| 26–27. Calidad | Pruebas de núcleo, sesiones automatizadas, medidas, documentación y commits publicados | Validación independiente, sesiones largas, otras GPU, dispositivos y pruebas de campo. No se ha asignado una licencia al código propio |

## Cobertura de atributos

Por longitud de ejes viales, el 21,13 % contiene una etiqueta numérica simple de número de carriles, el 0,93 % de anchura y el 28,50 % de límite de velocidad. Las cifras se refieren al extracto y al filtro actual. No indican precisión sobre el terreno ni proporción de calles reales completas.

## Incidencias detectadas por el agente de conducción

El conductor de prueba recorrió en el núcleo físico 55,58 km hasta Maspalomas sin recolocaciones. En las rutas a Agaete y Arucas perdió la trayectoria una vez en cada caso. Revisar los segmentos 80242 de la GC-172 y 137171 de la GC-20 con la versión de mapa fijada. El [informe de pruebas](docs/pruebas.md) incluye ambos ensayos, limitaciones y reproducción.

## Próxima intervención

1. Reproducir la prueba de [ingeniería](docs/ingenieria.md) y consultar los [avisos de cobertura](docs/cobertura.md). No sustituir el paquete de producción hasta estabilizar IDs de segmentos entre importaciones y migrar el progreso.
2. Verificar con autoescuelas y administración las citaciones actuales, calzadas, líneas y maniobras en Hoya del Enamorado, Siete Palmas y Fuente Luminosa. Registrar permisos y fechas. La referencia de una autoescuela por sí sola no certifica el estado actual.
3. Refinar cotas y resolver cruces a distinto nivel antes de activar evaluación de señales. Priorizar Almatriche, Tamaraceite, La Feria, Escaleritas y Ciudad Alta y después completar Las Palmas y Telde. Las fases restantes tienen importación insular base. La reconstrucción detallada del resto de municipios y de los hitos reconocibles sigue pendiente.
4. Ampliar el corpus de pruebas de coche, tráfico, navegador y hardware. Medir pendientes reales, aplicar los cambios solo después de comprobarlos y repetir los recorridos con cada versión. Mantener sin penalización las señales y contactos cuya evidencia sea insuficiente.
