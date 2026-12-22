# Prueba de conducción a 21 destinos municipales

Desde Hoya del Enamorado, el compacto automático sigue rutas calculadas en la red map-261220 con relieve gc-mdt-1 y lp-1. Se muestrean los cuatro puntos de contacto del coche en cada paso físico. La adherencia y la rodadura dependen del tipo de firme importado cuando se conoce. En los tramos sin ese dato se mantiene el modelo de asfalto. Prueba independiente de gráficos y tráfico a 120 Hz, con mandos actualizados a 20 Hz. Una llegada exige alcanzar el último segmento y proyectar el vehículo a menos de 2 m de su extremo longitudinal. El ensayo falla si el coche necesita recolocación, se atasca, se desvía demasiado o agota el tiempo.

Las 42 sesiones terminaron sin recolocaciones. Suma de distancias redondeadas en seco de 621,86 km y en mojado de 621,85 km. Muchos itinerarios comparten tramos. Estas cifras no representan kilómetros únicos ni acreditan la circulación legal. No se simulan en este ensayo otros agentes, prioridad, señales, obstáculos urbanos ni cruces a distinto nivel en la imagen.

El indicador de seguimiento combina distancia al centro de carril estimado en metros y 0,6 veces la diferencia angular absoluta en radianes. La tabla muestra el valor máximo de ambas sesiones. El umbral de recolocación es el mayor entre 5 y media anchura más 1,6. Puede haber invasión de otro carril por debajo del umbral.

| Destino | Tramos | km en seco | km en mojado | Máximo de seguimiento |
|---|---:|---:|---:|---:|
| Agaete | 1057 | 34,38 | 34,38 | 2,87 |
| Agüimes | 1210 | 31,64 | 31,64 | 2,02 |
| Artenara | 1803 | 35,79 | 35,79 | 3,40 |
| Arucas | 301 | 10,91 | 10,91 | 1,84 |
| Firgas | 554 | 17,08 | 17,08 | 2,84 |
| Gáldar | 863 | 26,32 | 26,32 | 2,36 |
| Ingenio | 1093 | 29,41 | 29,41 | 2,86 |
| La Aldea de San Nicolás | 3579 | 61,93 | 61,93 | 3,43 |
| Las Palmas de Gran Canaria | 171 | 4,62 | 4,62 | 2,99 |
| Mogán | 1146 | 80,81 | 80,81 | 3,21 |
| Moya | 819 | 23,55 | 23,55 | 2,89 |
| San Bartolomé de Tirajana | 2333 | 46,40 | 46,40 | 3,43 |
| Santa Brígida | 416 | 11,07 | 11,07 | 2,80 |
| Santa Lucía de Tirajana | 1965 | 50,29 | 50,29 | 3,15 |
| Santa María de Guía de Gran Canaria | 837 | 24,97 | 24,97 | 2,68 |
| Tejeda | 1650 | 31,53 | 31,53 | 3,40 |
| Telde | 550 | 16,76 | 16,76 | 2,67 |
| Teror | 635 | 15,81 | 15,80 | 2,14 |
| Valleseco | 1001 | 22,78 | 22,78 | 2,45 |
| Valsequillo de Gran Canaria | 995 | 27,89 | 27,89 | 4,53 |
| Vega de San Mateo | 748 | 17,92 | 17,92 | 2,80 |

Para reproducir ambos recorridos por destino y regenerar esta tabla, ejecuta `node tools/municipalities.mjs` después de preparar las capas. Los detalles quedan en la carpeta local .cache. [Cobertura por atributo](cobertura.md) · [Procedencia](fuentes.md).
