# Prueba de conducción a 21 destinos municipales

Desde Hoya del Enamorado, el compacto automático sigue rutas calculadas en la red map-261220 con relieve gc-mdt-1 y lp-1. Se muestrean los cuatro puntos de contacto del coche en cada paso físico. La adherencia y la rodadura dependen del tipo de firme importado cuando se conoce. En los tramos sin ese dato se mantiene el modelo de asfalto. Prueba independiente de gráficos y tráfico a 120 Hz, con mandos actualizados a 20 Hz. Una llegada exige alcanzar el último segmento y proyectar el vehículo a menos de 2 m de su extremo longitudinal. El ensayo falla si el coche necesita recolocación, se atasca, se desvía demasiado o agota el tiempo.

Las 42 sesiones terminaron sin recolocaciones. Suma de distancias redondeadas en seco de 621,86 km y en mojado de 621,85 km. Muchos itinerarios comparten tramos. Estas cifras no representan kilómetros únicos ni acreditan la circulación legal. No se simulan en este ensayo otros agentes, prioridad, señales, obstáculos urbanos ni cruces a distinto nivel en la imagen.

El indicador de seguimiento combina distancia al centro de carril estimado en metros y 0,6 veces la diferencia angular absoluta en radianes. La tabla muestra el valor máximo de ambas sesiones. El umbral de recolocación es el mayor entre 5 y media anchura más 1,6. Puede haber invasión de otro carril por debajo del umbral.

## Alcance por sectores

![Mapa de sectores de un kilómetro con la longitud incluida en las rutas](media/sectores.svg)

En 1174 sectores con vías se identifican 12423 segmentos distintos incluidos en las rutas de prueba. Suman 318,6 km de los 5486,0 km de ejes de la red de conducción. 24 sectores tienen todos sus ejes incluidos, 297 tienen cobertura parcial y 853 quedan fuera de estos recorridos.

El color indica qué parte de los ejes de conducción de cada celda pertenece a itinerarios que terminaron en ambas condiciones. Incluye los segmentos iniciales y finales completos aunque el coche empiece o termine dentro de ellos. Una celda al 100 % sigue pendiente de verificación presencial, de sentidos y de señalización. El espacio sin color carece de ejes en el grafo de conducción. La red de prueba incorpora los ajustes locales y las subdivisiones que usa el vehículo.

El mismo comando crea `.cache/sectores.html`. Elige una celda, Hoya, Siete Palmas o la GC-23 y pulsa «Ver las calles de este sector». La cuadrícula local mide 100 m. Con el foco en el mapa, las flechas cambian de sector, Intro muestra las calles y Esc vuelve a la isla. Selecciona un eje en el plano o en la lista de tramos para consultar su presencia en las 21 rutas y las etiquetas numéricas simples de carriles, anchura y límite. Las líneas están recortadas en los bordes de cada celda. La cuadrícula se alinea con los ejes este y norte de REGCAN95, UTM 28 N.

En la vista de rutas se muestran también en violeta los once ejes de las [dos travesías de la GC-23](pruebas.md#prueba-de-la-gc-23-con-4-gib-declarados). Los extremos iniciales y finales solo se recorrieron en parte. Estos ensayos no incrementan los porcentajes de las rutas municipales. Si los identificadores o las coordenadas de los ejes registrados dejan de coincidir con la red al regenerar el informe, la capa de las travesías se omite.

## Recorridos

| Destino | Tramos | km en seco | km en mojado | Máximo de seguimiento |
|---|---:|---:|---:|---:|
| Agaete | 1061 | 34,38 | 34,38 | 2,86 |
| Agüimes | 1216 | 31,64 | 31,64 | 1,99 |
| Artenara | 1809 | 35,79 | 35,79 | 3,23 |
| Arucas | 301 | 10,91 | 10,91 | 1,91 |
| Firgas | 563 | 17,08 | 17,08 | 2,75 |
| Gáldar | 868 | 26,32 | 26,32 | 2,32 |
| Ingenio | 1102 | 29,41 | 29,41 | 2,75 |
| La Aldea de San Nicolás | 3589 | 61,92 | 61,92 | 3,14 |
| Las Palmas de Gran Canaria | 172 | 4,62 | 4,62 | 3,00 |
| Mogán | 1149 | 80,81 | 80,81 | 3,34 |
| Moya | 823 | 23,55 | 23,55 | 2,75 |
| San Bartolomé de Tirajana | 2340 | 46,40 | 46,40 | 3,14 |
| Santa Brígida | 420 | 11,07 | 11,07 | 2,79 |
| Santa Lucía de Tirajana | 1974 | 50,29 | 50,29 | 2,97 |
| Santa María de Guía de Gran Canaria | 843 | 24,97 | 24,97 | 2,66 |
| Tejeda | 1657 | 31,53 | 31,53 | 3,23 |
| Telde | 552 | 16,77 | 16,76 | 2,65 |
| Teror | 640 | 15,81 | 15,81 | 2,18 |
| Valleseco | 1007 | 22,78 | 22,78 | 2,45 |
| Valsequillo de Gran Canaria | 1005 | 27,89 | 27,89 | 4,36 |
| Vega de San Mateo | 755 | 17,92 | 17,92 | 2,79 |

Para reproducir ambos recorridos por destino y regenerar esta tabla, ejecuta `node tools/municipalities.mjs` después de preparar las capas. Los detalles quedan en la carpeta local .cache. [Cobertura por atributo](cobertura.md) · [Procedencia](fuentes.md).
