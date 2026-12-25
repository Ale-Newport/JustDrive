# Evaluación educativa del permiso B

La aplicación tiene práctica guiada, un profesor por zonas y un examen con examinador. Registra un subconjunto de conductas. Ninguna ruta está habilitada para un examen con fidelidad acreditada. El resultado depende del modelo y no tiene validez oficial. No permite estimar la probabilidad de aprobar.

## Referencias

El [Reglamento General de Conductores, anexo VI](https://www.boe.es/buscar/act.php?id=BOE-A-2009-9481) establece para circulación en vías abiertas los umbrales configurados en [criteria.json](../core/criteria.json). Basta una eliminatoria, dos deficientes, una deficiente más cinco leves o diez leves. Los criterios de circuito cerrado son distintos y no se aplican. El [portal de la DGT](https://www.dgt.es/nuestros-servicios/permisos-de-conducir/obtener-un-nuevo-permiso-de-conducir/examen-practico/) enlazaba al revisar el proyecto los [criterios de diciembre de 2026](https://www.dgt.es/export/sites/web-DGT/.galleries/downloads/nuestros_servicios/permisos-de-conducir/obtener-un-nuevo-permiso/examen-practico/CRITERIOS_DE_CALIFICACION_DICIEMBRE_2026.pdf). Se conserva la huella del documento, sin redistribuirlo. El [Reglamento General de Circulación](https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514) y su catálogo son la referencia para futuras verificaciones de señalización. Antes de cambiar la versión hay que contrastar de nuevo las tablas, excepciones y pruebas.

Para el permiso B la referencia es un mínimo de 25 minutos de conducción en vía abierta salvo las excepciones previstas. El reloj actual mide tiempo de simulación sin las pausas de usuario. El examen reproduce las cuatro partes de la prueba, pero no diferencia todo el tiempo efectivo reglamentario. Las sesiones de 5, 10, 15, 20, 25, 30 o los minutos elegidos siguen siendo prácticas.

[Autoescuelas ECO](https://www.autoescuelaseco.com/puntos-salida-las-practicas-examenes-autoescuela-las-palmas/) menciona la calle Hoya del Enamorado y el entorno de Edificio Granca y Fuente Luminosa según citación. La página no permite acreditar una fecha de actualización de cada salida. El año de copyright de la web tampoco la garantiza. El tramo inicial es una ubicación de práctica sobre esa calle. Los itinerarios se generan por grafo y semilla, sin atribución a la Jefatura.

## Nota sobre diez puntos

La hoja del examen parte de 10 puntos. Una leve resta 1, una deficiente 5 y una eliminatoria 10. Se suspende al llegar a cero. Una [prueba](../tests/experience.test.ts) comprueba con todas las combinaciones que el veredicto coincide con los umbrales del reglamento. La DGT no publica la nota como una cuenta de puntos: es otra forma de escribir la misma regla.

## Qué se puntúa en el examen y en Aprender

[watch.ts](../core/watch.ts) compara diez veces por segundo la conducción con el mapa y la califica con los epígrafes del documento de diciembre de 2026. Las sesiones libres y los 25 ejercicios conservan el criterio de la tabla siguiente.

| Conducta | Epígrafe | Límite de la comprobación |
|---|---|---|
| Velocidad por encima del límite | 4.5 y 11.4 | El límite sale del mapa. Donde falta, se aplica el genérico de la vía |
| Circular demasiado despacio o detenerse sin motivo | 4.4 | Se descarta si hay alguien delante o una señal cerca |
| Distancia de seguridad | 4.2 | Mide el tiempo hasta el vehículo de delante |
| Intermitentes ausentes, equivocados, tardíos o sin quitar | 7.2 | Solo donde hay una calle que cambia de nombre o de dirección, y al salir de una glorieta |
| Sentido prohibido, glorieta al revés, línea continua | 7.3, 11.4 y 11.5.1 | La línea se lee de la ortofoto. No está medida en todas las calles |
| STOP, ceda, semáforo | 11.3 y 11.4 | Las señales son las del mapa. La fase de los semáforos es simulada |
| Peatones en el paso | 11.5.2 | Peatones simulados |
| Alumbrado | 12 | Usa la altura del sol, los túneles y la niebla |
| Mandos, brusquedad, freno de mano, calado, retroceso | 13 y 14 | Los umbrales de brusquedad son una estimación |
| Bordillo y contacto | 15 | No cuenta si te golpean con el coche detenido |
| Parada final | 9 | Mide distancia al bordillo, lugar, señal y freno |

No se comprueban la mirada, la posición de las manos ni el uso de los espejos.

## Evidencia por evento en las sesiones libres

| Evento y código | Datos y condición | Tratamiento, excepciones y prueba |
|---|---|---|
| Cinturón 2.3 | Interruptor virtual abierto tras recorrer 0,5 m | L una vez. No detecta ajuste físico. Ver prueba de sesión en Chrome y tests de evidencia |
| Calado 13.2.1 o 13.2.2 | Transición del motor a parado con energía y caja manual. Freno activo distingue la variante | L por calado con filtro de 1 s. Se excluyen automático y asistencia. Pruebas de calado y contexto |
| Retroceso 13.2.2 | Movimiento hacia atrás acumulado superior a 0,5 m en primera manual | D una vez por retroceso continuo, sin ayudas. El origen puede ser una pendiente aproximada. Prueba de reglas, sin calibración real |
| Semáforo 11.3 | Nodo OSM próximo, fase roja calculada y ausencia de parada detectada | Aviso. La fase y el punto de detención son estimados. Solo se ensaya E con evidencia verificada en la prueba unitaria |
| Contacto 15.1.1 | Solapamiento aproximado de envolventes | Aviso. No se asigna responsabilidad al alumno. El motor de reglas admite E con confirmación, sin activación en la sesión |
| Intervención 15.1.6 | J, segundo mando o anotación manual | Registro sin sanción. La regla de E requiere comprobar contexto, necesidad y corrección de la intervención |
| Velocidad, salida de calzada y STOP | Límite OSM superado de forma sostenida, desviación del eje o paso cerca de nodo sin parada | Solo avisos. Margen, geometría, sentido de aplicación y señalización no están acreditados |

El motor agrupa eventos cercanos por tipo. La sesión guarda posición, hora, estado del coche y poses de los agentes a 10 Hz alrededor de las incidencias. La reproducción muestra muestras, no una réplica determinista de todos los actores, estados o fases. Volver a practicar recupera el coche al inicio de ese intervalo y vuelve a generar el tráfico. El historial conserva la fecha del paquete cartográfico. No se evalúan mirada, observación efectiva, prioridad compleja, clasificación exhaustiva de riesgos ni calidad reglamentaria del estacionamiento.

Los umbrales y excepciones se ensayan en [simulation.test.ts](../tests/simulation.test.ts). El escenario [journey.mjs](../tools/journey.mjs) provoca intencionadamente una falta de cinturón para comprobar la secuencia completa de informe y reproducción. Ni los ensayos ni la ausencia de faltas bastan para declarar aptitud.
