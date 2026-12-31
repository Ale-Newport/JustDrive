# Validación de JustDrive

## Alta tras anticipar las cesiones en Escaleritas

El 31 de diciembre de 2026 se ejecutaron [ocho salidas](alta-v67.json) y [su repetición](alta-v67b.json) de `index-Booy4_wE` en el M2 Max. Se mantuvo el [protocolo anterior](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080 de salida, tráfico alto y lluvia inicial de 3 mm. Las cifras por pareja corresponden a las dos series en ese orden. Un exceso es un intervalo mayor de 16,77 ms. La última columna usa el mismo itinerario en la [primera serie previa](alta-v66.json) y la [repetición anterior](alta-v66b.json).

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,32 / 119,96 | 113,46 / 118,77 | 10,4 / 10,4 | 19,2 / 14,8 | 5 / 0 | 7 / 0 |
| Escaleritas · repetición | 119,95 / 120 | 118,76 / 119,75 | 10,4 / 10,3 | 15,2 / 10,4 | 0 / 0 | 10 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 / 120,01 | 119,75 / 119,75 | 10,4 / 10,4 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,82 / 120,01 | 118,01 / 119,75 | 10,3 / 10,3 | 15,8 / 10,4 | 0 / 0 | 0 / 0 |
| Hoya del Enamorado · noche | 111,16 / 120,07 | 95,74 / 119,26 | 17,5 / 10,4 | 25 / 11,1 | 236 / 0 | 145 / 0 |
| Pintor Felo Monzón · noche | 115,78 / 119,95 | 93,92 / 117,66 | 16,9 / 10,4 | 26 / 16,3 | 95 / 0 | 63 / 0 |
| Hoya del Enamorado · atardecer | 114,31 / 119,72 | 97,86 / 108,92 | 17 / 10,4 | 35,3 / 18,5 | 136 / 8 | 336 / 0 |
| Pintor Felo Monzón · atardecer | 119,99 / 119,19 | 116,79 / 109,42 | 10,3 / 11 | 22,6 / 19,8 | 2 / 16 | 5 / 4 |

Las 16 salidas se mantuvieron a 1920 × 1080 y no enlazaron programas gráficos en movimiento. El peor segundo fue de **93,92 FPS** en Felo de noche. Hacia la GC-23 el mínimo fue de 113,46 FPS. De 81.518 intervalos en total, 498 excedieron los 16,77 ms (0,61 %). En la GC-23 se contaron cinco, todos en el primer arranque en Escaleritas, frente a los 17 previos.

El intervalo máximo subió de 26,3 a **35,3 ms** en Hoya al atardecer, a los 25,3 s del inicio. Al repetir ese recorrido el máximo fue de 18,5 ms. Por la noche, los excesos en Hoya y Felo aumentaron de 208 a 331, todos en la primera serie. Durante cinco pruebas de la primera serie y una de la segunda había actividad externa de vídeo o Chrome al arrancar. La carga no fue uniforme y no se ha aislado cuánto aportó cada cambio. La segunda serie redujo los excesos a 24, todos al atardecer. Sigue pendiente alcanzar los 60 FPS sin tirones.

### Tráfico en la rotonda y peatones de la avenida de Escaleritas

El [ensayo a 30 Hz](ingenieria.md#cesiones-en-superficie-sobre-el-paso-inferior-de-escaleritas) reprodujo con la semilla 42 los contactos de la travesía de la GC-23. Los pasos de inicio y final, y la penetración máxima de las dos parejas, coinciden con los que se habían observado en Electron. En [24 semillas](escaleritas-v67.json), con 25.200 pasos por versión, se pasó de dos parejas con solape a cero. La repetición de las [48 salidas de Felo y Hoya](colas-v66.json) con las nuevas cesiones devolvió los mismos valores en los 48 registros.

| Caso con la semilla 42 | Antes | Tras anticipar la maniobra |
|---|---|---|
| Incorporación de Escaleritas | El turismo 3002 entró en el anillo en el paso 419 y el 2446 llegó al mismo tramo en el 460. Sus carrocerías se solaparon hasta 1,529 m. | El 2446 pasó en el paso 429 y el 3002 se incorporó detrás en el 542. La separación mínima fue de 5,348 m. |
| Paso de la avenida | La caja de la persona penetró 5 cm en la del turismo 6662. | El turismo mantuvo al menos 2,382 m de margen y esperó con el freno pisado durante 168 pasos de cruce. La persona terminó de atravesar la calzada antes de que el coche rebasara el paso. |

Una primera variante reducía la velocidad de todos los que llegaban aunque tuviesen hueco para entrar. Otro turismo, el 2273, quedó detenido dentro de la trayectoria de la rotonda y el 2446 lo alcanzó. Se descartó esa variante. Ahora se comprueba la distancia para frenar antes de llegar al ceda y se deja terminar la maniobra a quien ya está entrando.

Con los mandos de la aplicación y la sonda de circulación se repitieron las dos travesías completas a 1080p en Alta, de noche, con lluvia y tráfico alto. Hacia el sur se recorrieron 628 m y hacia el norte 649 m. Se observaron **13.083 fotogramas, 3.275 pasos y 100 cambios de distancia de simulación**. No se detectaron contactos entre vehículos, con las personas observadas o con el jugador. Tampoco se registraron duplicados, participantes desfasados ni enlaces de programas gráficos en movimiento. El menor margen entre cualquier vehículo y una persona fue de 1,420 m hacia el sur y 1,759 m hacia el norte.

En el recorrido sur el peor segundo fue de 116,86 FPS y el intervalo máximo de 18,4 ms. En el recorrido norte fueron 103,92 FPS y 18,6 ms. Hubo tres y nueve intervalos mayores de 16,77 ms respectivamente. Estas mediciones incluyen la instrumentación de contactos y se mantienen separadas de las dos series habituales. No se ha comprobado el resto de combinaciones de hora, clima y trayectorias libres.

### Arranques en cola de los cuatro perfiles

El [ensayo ampliado](ingenieria.md#tiempo-hasta-que-el-seguidor-arranca) midió la salida del coche de detrás tras una detención completa. En [72 pruebas](reaccion-v67.json), 24 en Felo y 24 por sentido en Hoya, hubo **130 arranques medidos** y ninguno quedó sin seguimiento. La tabla muestra los segundos desde el primer movimiento del jugador hasta que el seguidor superó los 0,05 m/s.

| Perfil | Conductores distintos | Arranques | Mínimo en s | Mediana en s | Máximo en s |
|---|---:|---:|---:|---:|---:|
| Decidido | 2 | 36 | 0,97 | 1,10 | 1,10 |
| Regular | 2 | 13 | 1,10 | 1,10 | 1,17 |
| Prudente | 4 | 53 | 1,33 | 1,37 | 1,73 |
| Previsor | 1 | 28 | 1,43 | 1,43 | 1,43 |

En la vuelta por Hoya hubo un seguidor cercano en 21 de 24 salidas. En 20 de ellas llegó un conductor decidido. En las semillas 251, 41 y 13 faltó seguidor a menos de 6 m. La separación mínima de los dos conductores decididos respecto al coche de delante fue de 2,187 m. En las 8.597 muestras de coche casi parado a menos de 3,5 m de un líder detenido en este sentido, las luces de freno permanecieron encendidas. En los 162.000 pasos del conjunto no se registraron solapes con el jugador, entre vehículos ni con las personas comprobadas. La muestra incluye un único conductor previsor y los dos decididos se observaron en el mismo sentido. Hace falta ampliar los itinerarios para separar el efecto de la calle del de cada perfil.

## Alta con las incorporaciones y el frenado en cola

Se midió la [primera serie](alta-v66.json) y la [repetición](alta-v66b.json) de la compilación `index-Bb0zXjM3` en un Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-v65.json) y su [repetición](alta-v65b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,25 / 120,01 | 112,82 / 119,75 | 10,4 / 10,4 | 18,1 / 10,5 | 7 / 0 | 0 / 1 |
| Escaleritas · repetición | 119 / 119,99 | 107,4 / 119,76 | 10,7 / 10,3 | 18,2 / 10,4 | 10 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 119,97 / 120,01 | 118,81 / 119,75 | 10,3 / 10,3 | 13,2 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,34 / 119,99 | 118,29 / 119,76 | 10,3 / 10,3 | 13,8 / 10,4 | 0 / 0 | 0 / 1 |
| Hoya del Enamorado · noche | 114,8 / 119,87 | 101,45 / 116,93 | 17,1 / 10,4 | 20,3 / 16,5 | 145 / 0 | 17 / 165 |
| Pintor Felo Monzón · noche | 117,26 / 120,07 | 102,83 / 118,76 | 16,7 / 10,4 | 25,3 / 14,6 | 63 / 0 | 17 / 193 |
| Hoya del Enamorado · atardecer | 108,06 / 119,97 | 78,65 / 118,77 | 18 / 10,4 | 26,3 / 14,7 | 336 / 0 | 167 / 362 |
| Pintor Felo Monzón · atardecer | 119,92 / 119,84 | 114,41 / 114,46 | 10,4 / 10,4 | 18,6 / 25,6 | 5 / 4 | 365 / 183 |

En la **primera serie**, durante 346,804 s se registraron 115,67 FPS de media y 78,65 en el peor segundo. De 40.115 intervalos, 566 superaron 16,77 ms, 0 superaron 33,43 ms y 0 pasaron de 50 ms. El máximo fue de 26,3 ms.

En la **repetición**, durante 345,174 s se registraron 119,95 FPS de media y 114,46 en el peor segundo. De 41.403 intervalos, 4 superaron 16,77 ms, 0 superaron 33,43 ms y 0 pasaron de 50 ms. El máximo fue de 25,6 ms.

No se enlazaron programas WebGL nuevos durante la marcha.

La tasa mínima en una ventana de un segundo fue de 78,65 FPS en la primera serie y 114,46 en la segunda. Todas las salidas mantuvieron los 1920 × 1080. **570 de 81.518 intervalos (0,70 %) superaron 16,77 ms**, frente a 1.471 de 80.252 (1,83 %) en la revisión anterior. El máximo bajó de 241,9 a 26,3 ms. No hubo intervalos de más de 33,43 ms en estas pruebas.

El resultado varió mucho entre las dos series. Hoya al atardecer pasó de 336 excesos a cero. Felo al atardecer registró cinco y cuatro. En los ocho arranques de la GC-23 hubo 17 excesos frente a dos en la revisión anterior. Los 17 se registraron en Escaleritas en la primera serie, con un máximo de 18,2 ms. La peor ventana de un segundo en la GC-23 fue de 107,4 FPS. Seguían activos otros procesos de vídeo o Chrome al comenzar las seis pruebas de la primera serie y parte de la segunda. No se puede atribuir toda la diferencia a los cambios del juego. Queda pendiente mantener la cadencia en recorridos largos y con distinta carga del sistema.

### Colas en Felo y dos incorporaciones cerca de Hoya

Se reprodujeron las mismas [48 salidas por versión](colas-v66.json) con tráfico alto y firme mojado. Se usaron 24 semillas en cada calle, a las 17:40. Durante 75 s, el turismo de referencia arrancó y se detuvo tres veces en su carril. El [ensayo](ingenieria.md#prueba-de-colas-e-incorporaciones) hizo 108.000 comprobaciones por versión a 30 Hz. Las cifras de separación son distancias entre carrocerías.

| Salida | Seguidores por versión | Menor separación antes y ahora | Muestras de detención sin luces de freno antes y ahora | Pares de vehículos en contacto antes y ahora |
|---|---:|---:|---:|---:|
| Centro Comercial Siete Palmas | 24 | 1,993 / 2,214 m | 215 / 0 | 0 / 0 |
| Hoya del Enamorado | 24 | 2,010 / 2,286 m | 413 / 0 | 2 / 0 |

El simulador anterior dejaba de encender las luces de freno en 628 de 20.904 muestras con el seguidor casi parado a menos de 3,5 m del jugador detenido. La revisión mantuvo los frenos en las 18.951 muestras equivalentes. En Felo, con la semilla 1777, desapareció un doble encendido en menos de un tercio de segundo. Los seguidores observados fueron de los perfiles prudente, previsor y regular en Felo, y prudente y regular en Hoya. Queda por probar el perfil decidido en esas mismas colas.

Las dos parejas que chocaron en la versión anterior estaban dentro del radio de simulación de la salida de Hoya. En Escaleritas, semilla 113, los turismos 3002 y 3299 llegaron a solaparse 0,618 m. El conductor que se incorpora desde el enlace corto se detuvo con las luces de freno durante 118 pasos, dejó pasar al otro y entró después. La menor separación durante el ensayo fue de **4,915 m**.

En la incorporación desde Lomo La Plana a Lomo San Lázaro, semilla 3141, los turismos 4832 y 9019 se solapaban hasta 1,328 m. Anticipar un único enlace dejaba apenas 19 cm en una prueba intermedia. Al consultar también los tramos cortos anteriores, la separación mínima fue de **2,791 m**. El coche se detuvo ocho pasos y terminó la incorporación. Ambas situaciones quedan cubiertas por [pruebas de regresión](../tests/district-demand.test.ts).

No se detectaron contactos de los vehículos simulados con el jugador o los peatones observados en ninguna de las dos versiones. No se incluyen todos los itinerarios a pie, las bicicletas ni las maniobras libres de un jugador.

### Encuentros en superficie y travesía completa de la GC-23

Se hicieron [cuatro recorridos con observadores](encuentros-v66.json) en las compilaciones de diagnóstico de la revisión `369baef`. La distancia y los mínimos se refieren a cada recorrido. Los tiempos incluyen la instrumentación y la maniobra de detención. No se añaden a la tabla de 16 salidas.

| Ruta en Alta | Distancia | Peor segundo FPS | Máximo en ms | Peatones a 42 m como máximo | Menor distancia del seguidor al jugador |
|---|---:|---:|---:|---:|---:|
| Hoya al atardecer | 79 m | 92,61 | 49,8 | 5 | 2,290 m |
| Felo al atardecer | 87 m | 89,79 | 43,4 | 2 | 2,240 m |
| GC-23 hacia el norte de noche | 649 m | 96,97 | 18,7 | 1 | 20,711 m |
| GC-23 hacia el sur de noche | 628 m | 100,12 | 18,3 | 0 | 19,811 m |

Se revisaron 29.406 fotogramas, 7.438 pasos de circulación y 126 cambios entre las dos distancias de simulación. No se encontraron coches repetidos o desfasados, contactos con el jugador ni programas de sombreado enlazados en marcha. Los 288 apoyos comprobados en Hoya cayeron en la acera, de 17,94 a 18,06 mm por encima de la superficie y sin solapes con paredes.

La travesía sur reveló **dos contactos en superficie sobre la GC-23**. Se [repitió la misma salida](ingenieria.md#localizar-contactos-en-la-travesía) con la sonda ampliada en `f5f0acb` y `369baef`. Ambas reprodujeron los mismos pasos, posiciones y penetraciones. En la rotonda Fernando Giménez Navarro el turismo 3002 se incorporó desde Escaleritas con el 2446 circulando por el anillo. Sus carrocerías se solaparon durante 30 pasos, hasta 1,529 m. En el paso sin semáforo de la avenida, el 6662 frenó tarde y la persona que cruzaba rozó el frontal ya detenido durante 113 muestras, hasta 0,050 m. Estos dos casos quedan fuera del ensayo anterior de colas.

### Memoria al anochecer y validación de la iluminación

En el M2 Max se ejecutó `node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs --trace-memory --memory-early` con salida en Hoya a las 22:38. Las [trazas](memoria-v66.json) separan los 36 s iniciales de perfilado de los costes de retirar las sondas. Se usó un proceso por salida. Los bytes asignados se estiman por muestreo de JavaScript y pueden incluir objetos que ya se han liberado.

| Compilación | Intervalos completos | KiB asignados por intervalo | Recogidas menores | Máxima recogida en ms | Excesos de 16,77 ms | Máximo en ms | Máximo durante el cierre en ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Anterior | 4.319 | 741,0 | 110 | 0,991 | 2 | 17,5 | 50,1 |
| Actual | 4.208 | 641,8 | 91 | 1,650 | 40 | 19,6 | 58,4 |
| Anterior, segunda salida | 3.960 | 794,0 | 95 | 1,156 | 134 | 24,4 | 74,6 |
| Actual, segunda salida | 3.698 | 690,8 | 78 | 1,444 | 226 | 33,5 | 74,0 |

La estimación conjunta bajó de 766,3 a 664,8 KiB por intervalo (13,3 %). En la revisión hubo 169 recogidas menores frente a 205, con mayor duración máxima. No hubo recogidas mayores. Los excesos aumentaron y solo 16 de los 266 de la revisión coincidieron con una recogida menor. En la última salida la resolución adaptativa llegó a 1382 × 778. Las pausas más largas de cada ejecución coincidieron con el cierre del perfil. La pausa anterior de 241,9 ms en Hoya no se reprodujo en estas cuatro pruebas. **No se ha determinado su causa**.

Antes de cerrar la revisión se descartó una variante que sustituía las cachés numéricas de Three.js por matrices de doble precisión. Alcanzó 993,6 KiB estimados por intervalo y 152 recogidas menores. Un prototipo que comprobaba los componentes repetidos antes de llamar a Three.js dio 620,5 KiB y 95 recogidas menores. En la versión final también se reutilizan las posiciones fijas de los pasos al consultar a qué distancia están los peatones.

Para [comprobar la imagen](luces-v66.json) se renderizaron cuatro vistas a 1920 × 1080 con lluvia en Chrome. En Hoya se usaron la entrada y las viviendas de noche. En Felo, la fachada y la zona comercial al atardecer. Se repitió cada vista con la cámara desplazada y los focos atenuados. El [comparador](ingenieria.md#parámetros-de-luz-por-cámara) verificó el valor de cada una de las 41.645 llamadas omitidas de 56.352 comprobadas. En seis vistas coincidieron todos los píxeles HDR. En las dos vistas desplazadas de Felo cambiaron dos píxeles por imagen. Las repeticiones de control mostraron variaciones en dos y tres píxeles, respectivamente.

## Alta con los paseos de Hoya

Se midió la [primera serie](alta-v65.json) y la [repetición](alta-v65b.json) de la compilación `index-DX4yJtz5` en un Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-v64.json) y su [repetición](alta-v64b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120,08 / 119,91 | 119,76 / 116,87 | 10,3 / 10,4 | 10,4 / 16,8 | 0 / 1 | 47 / 0 |
| Escaleritas · repetición | 120,01 / 120 | 119,75 / 119,75 | 10,3 / 10,4 | 10,4 / 10,4 | 0 / 0 | 14 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,05 / 119,85 | 119,75 / 116,8 | 10,3 / 10,4 | 10,4 / 16,7 | 0 / 0 | 19 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,02 / 119,4 | 119,76 / 113,77 | 10,4 / 10,4 | 10,4 / 16,8 | 0 / 1 | 18 / 0 |
| Hoya del Enamorado · noche | 118,89 / 113,8 | 68,59 / 100,55 | 10,4 / 17,2 | 241,9 / 26,7 | 17 / 165 | 476 / 43 |
| Pintor Felo Monzón · noche | 119,23 / 112,48 | 111,87 / 94,23 | 10,7 / 17,6 | 18,6 / 34,7 | 17 / 193 | 315 / 2 |
| Hoya del Enamorado · atardecer | 114,47 / 108,61 | 99,47 / 85,47 | 17,3 / 18,1 | 33,4 / 37 | 167 / 362 | 124 / 7 |
| Pintor Felo Monzón · atardecer | 106,27 / 112,93 | 64,9 / 90,36 | 18,1 / 17,5 | 28,3 / 25,4 | 365 / 183 | 6 / 46 |

En la **primera serie**, durante 349,845 s se registraron 115,85 FPS de media y 64,9 en el peor segundo. De 40.528 intervalos, 566 superaron 16,77 ms, 4 superaron 33,43 ms y 4 pasaron de 50 ms. El máximo fue de 241,9 ms.

En la **repetición**, durante 350,161 s se registraron 113,44 FPS de media y 85,47 en el peor segundo. De 39.724 intervalos, 905 superaron 16,77 ms, 3 superaron 33,43 ms y 0 pasaron de 50 ms. El máximo fue de 37 ms.

No se enlazaron programas WebGL nuevos durante la marcha.

Las dieciséis salidas mantuvieron 1920 × 1080 y todas las ventanas de un segundo superaron 60 FPS. **La cadencia empeoró** respecto a las dos series previas. En conjunto, 1.471 de 80.252 intervalos superaron 16,77 ms (1,83 %, antes 1,40 %). En la GC-23 hubo dos excesos de 16,8 ms en ocho arranques. El mayor aumento se registró al atardecer en Felo, de 52 a 548, y en Hoya, de 131 a 529. El resto de las salidas sumó menos excesos. En cuatro arranques de la segunda serie había otro proceso de Chrome activo. El orden, los recorridos y la carga externa pueden afectar a la comparación.

El mayor tirón fue de **241,9 ms** a los 10,95 s en Hoya de noche. Otros tres intervalos pasaron de 50 ms en el mismo medio segundo. El registro de cuadros largos carece de scripts identificados en esos cuatro casos. La memoria residente de la pestaña se mantuvo por encima de 1.780 MiB hasta la muestra 6 y cayó a 613 MiB en la 7, después del pico de la muestra 5. Se guardan esas ventanas en el primer informe. El máximo al repetir esta salida fue de 26,7 ms. Queda por distinguir el coste de la escena, el trabajo del navegador y la presión de memoria del sistema.

**Comparación inmediata al atardecer en Hoya.** Para investigar el aumento se alternaron [cuatro arranques independientes](hoya-v65.json) en el orden anterior, actual, actual, anterior. Se usó `--moving --sunset --trace-programs` con dos recorridos de 72 y 73 m por versión y un proceso de Chrome externo presente al inicio de las tres últimas salidas. Todas mantuvieron 1080p y un percentil 99 de 10,4 ms.

| Versión | Excesos en cada pasada | Excesos totales | Peor segundo FPS | Máximo en ms |
|---|---:|---:|---:|---:|
| Anterior | 22 / 12 | 34 de 17.575 | 110,8 | 18,8 |
| Paseos y sombras | 2 / 23 | 25 de 17.597 | 109,43 | 19,6 |

En esta comparación no se reprodujo el aumento de intervalos lentos. Las dos versiones siguieron superando 16,77 ms en algunos fotogramas. Con dos repeticiones por versión y carga externa variable queda abierta la atribución de los tirones.

### Paseos de Hoya y sombras de los coches

Se hicieron tres [pruebas de circulación](paseos-v65.json) en una compilación temporal con el [observador de peatones y del pavimento](ingenieria.md#apoyo-de-los-paseantes-de-hoya-del-enamorado). Se utilizó el mismo ordenador, lluvia y tráfico alto. Para la puesta de sol se fijó el 21 de diciembre a las 17:40. Por la noche se salió a las 22:38. Se comparó con la [medida al atardecer](trafico-v64.json) antes de incorporar los dos recorridos residenciales. Se cuentan todas las personas presentes en esos radios, incluso fuera del encuadre.

| Salida | Recorrido | Media a 170 m | Máximo a 170 m | Máximo a 42 m | Menor distancia de peatón a vehículo simulado |
|---|---:|---:|---:|---:|---:|
| Atardecer previo | 73 m | 1,63 | 2 | 0 | 3,37 m |
| Atardecer | 77 m | 9,68 | 10 | 5 | 3,37 m |
| Noche | 79 m | 3,60 | 4 | 2 | 3,59 m |
| Atardecer repetido | 70 m | 9,62 | 10 | 5 | 3,37 m |

En los tres recorridos nuevos se comprobaron 23.658 fotogramas, 6.805 pasos de tráfico y 50 cambios de distancia de los coches. No se detectaron identificadores duplicados, fotogramas con la posición anterior ni contactos entre coches en circulación, con el jugador o con peatones. Al atardecer el seguidor quedó a 2,01 m del jugador en las dos colas. En la salida nocturna no se registró un seguidor que cumpliera los criterios de esa medida. Las cifras de personas proceden del escenario, sin aforos de referencia.

La versión intermedia que usaba alturas del terreno situaba el punto de apoyo entre 4,8 mm bajo el pavimento y 63,6 mm por encima. Con los triángulos de las baldosas las 288 posiciones de cada pasada quedaron entre 17,94 y 18,06 mm por encima, dentro de la tolerancia de 2 mm respecto al ajuste de 18 mm. Cero huellas bloqueadas o sin baldosa en las tres salidas.

**Tirones observados durante el desarrollo.** La primera prueba intermedia registró **582,5 ms** a los 19,83 s. El navegador informó de un cuadro largo de 585 ms sin atribuirlo a ningún script. Entre las muestras 8 y 9 la memoria residente de la pestaña bajó de 1.956 a 574 MiB y la de la GPU de 874 a 459 MiB. El enlace de un programa de profundidad con textura se produjo más tarde, a los 25,16 s. Queda por aislar la causa del parón. En la segunda prueba se repitió el enlace. Tras retirar la sombra redundante de los caracteres de las placas se enlazó una variante de dos caras a los 24,28 s. En esa prueba también hubo un máximo de 80,8 ms al principio.

Al preparar la variante de dos caras durante la carga se midieron cero enlaces en marcha en las tres salidas finales con la sonda. Sus peores segundos fueron de 48,39, 72,58 y 66,23 FPS en el orden de la tabla. La primera llegó a 1536 × 864 con el ajuste adaptativo y las otras dos mantuvieron 1920 × 1080. Los máximos de 35,3, 31,6 y 38,2 ms todavía superan el presupuesto. Se observó carga externa variable, incluido otro proceso de Chrome durante la prueba nocturna. Estas comprobaciones de geometría y contactos se mantienen aparte de las series de rendimiento.

## Alta tras preparar los encuentros del tráfico

Se midió la [primera serie](alta-v64.json) y la [repetición](alta-v64b.json) de la compilación `index-Bnfj8__x` en un Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-v63.json) y su [repetición](alta-v63b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 115,43 / 120 | 97,84 / 119,75 | 17,4 / 10,4 | 18,7 / 10,4 | 47 / 0 | 2 / 38 |
| Escaleritas · repetición | 117,88 / 120,01 | 101,99 / 119,75 | 16,6 / 10,3 | 18,4 / 10,4 | 14 / 0 | 3 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 115,85 / 120,01 | 103,84 / 119,76 | 16,8 / 10,4 | 18,7 / 10,5 | 19 / 0 | 14 / 44 |
| Doctor Juan Díaz Rodríguez · repetición | 116,14 / 120,01 | 106,34 / 119,76 | 16,8 / 10,3 | 18,6 / 10,4 | 18 / 0 | 93 / 55 |
| Hoya del Enamorado · noche | 101,62 / 118,49 | 79,81 / 107,82 | 18,2 / 15,8 | 32,5 / 18,6 | 476 / 43 | 241 / 608 |
| Pintor Felo Monzón · noche | 107,1 / 119,78 | 68,94 / 117,27 | 18,1 / 10,4 | 29,2 / 18,2 | 315 / 2 | 406 / 477 |
| Hoya del Enamorado · atardecer | 114,52 / 119,8 | 100,41 / 114,59 | 17 / 10,4 | 25,5 / 18,2 | 124 / 7 | 925 / 783 |
| Pintor Felo Monzón · atardecer | 119,87 / 117,57 | 116,8 / 103,44 | 10,3 / 16,6 | 18,5 / 18,3 | 6 / 46 | 855 / 698 |

En la **primera serie**, durante 346,112 s se registraron 111,68 FPS de media y 68,94 en el peor segundo. De 38.653 intervalos, 1.019 superaron 16,77 ms. Ninguno superó 33,43 ms. El máximo fue de 32,5 ms.

En la **repetición**, durante 346,77 s se registraron 119,14 FPS de media y 103,44 en el peor segundo. De 41.314 intervalos, 98 superaron 16,77 ms. Ninguno superó 33,43 ms. El máximo fue de 18,6 ms.

No se enlazaron programas WebGL nuevos durante la marcha.

En las dos series se mantuvo la resolución inicial y todas las ventanas de un segundo superaron 60 FPS. **1.117 de 79.967 intervalos** excedieron el margen de 16,77 ms. El resultado depende del momento de la prueba. Se observó otra carga de renderizado en el equipo durante el diagnóstico previo. Se ejecutó una sola prueba de JustDrive a la vez. La diferencia entre ambas series con idéntico código impide atribuir todo el cambio a esta revisión.

En la primera serie hubo retrocesos frente a la misma salida anterior en Escaleritas, el primer arranque de Doctor Juan Díaz Rodríguez y Hoya de noche. Solo Hoya y Felo de noche reunieron 791 de los 1.019 excesos. En la repetición hubo cero excesos en los cuatro arranques de la GC-23. La caída a 44,83 FPS registrada en la versión previa con el perfil reutilizado no se repitió.

### Relevos entre coches y siluetas

Las [trazas de circulación](trafico-v64.json) proceden de otras salidas en Alta. La [sonda](ingenieria.md#encuentros-al-salir-y-cambios-de-distancia) observa los coches que recibe la vista y los contrasta con la simulación. Se incluyen los coches que están fuera del campo de la cámara. «Relevos» suma entradas al tráfico próximo y retornos a silueta lejana.

| Salida nocturna | Metros | Fotogramas comprobados | Pasos de tráfico | Turismos próximos distintos | Relevos | Envíos de matrículas |
|---|---:|---:|---:|---:|---:|---:|
| GC-23 norte, primer inicio | 69 | 1.818 | 455 | 28 | 10 | 0 |
| GC-23 norte, perfil reutilizado | 69 | 1.808 | 452 | 28 | 10 | 0 |
| Hoya del Enamorado | 76 | 8.496 | 2.265 | 13 | 15 | 5 |
| Pintor Felo Monzón | 88 | 7.644 | 1.998 | 12 | 7 | 13 |

En estos 19.766 fotogramas, la flota dibujada coincidió con los participantes de la simulación y ningún coche figuró dos veces. En 5.170 pasos de tráfico no se registraron contactos entre vehículos simulados. Tampoco se registraron contactos del jugador con ellos ni con peatones. Queda por probar la continuidad durante recorridos más largos, otras horas y otras semillas.

En el acceso norte se repitió la observación de matrículas con los paquetes normales, sin la sonda de tráfico. En cuatro arranques de la versión anterior se registraron 7, 6, 8 y 7 llamadas WebGL con el tamaño de matrícula, con duraciones de envío en CPU de hasta 0,3 ms. En cuatro arranques de esta versión se registraron cero. Se recorrieron entre 66 y 70 m. La primera versión intermedia, que prolongaba en línea recta el movimiento aparente, seguía construyendo un coche que llegaba por una curva. La previsión actual usa su circuito. Ninguna de estas medidas permite señalar las matrículas como origen de la caída anterior de cadencia.

En una prueba local de la selección de farolas y proyectores se compararon las versiones `bb6d2ae` y `76a17d5` con 800 farolas distribuidas en 25 sectores y hasta 34 coches. En 2.000 situaciones sintéticas por nivel de calidad coincidieron la posición, el objetivo, el color, la intensidad y el vector vertical de la cámara de sombra. En cuatro tandas alternas de 10.000 actualizaciones en Alta se midieron entre 5,51 y 5,55 µs por llamada antes y entre 3,78 y 3,89 µs después. Es una medición de JavaScript en Node sin dibujo, con una contribución pequeña al tiempo total. La [prueba de empates](../tests/coachwork.test.ts) cubre el reparto de luz cuando se aproxima un vehículo marcha atrás.

### Separación en las colas y peatones al atardecer

Con el mismo código del juego y la [sonda ampliada](../tools/flow-trace.mjs) se hicieron dos salidas más a las 17:40 del 21 de diciembre simulado, con el reloj acelerado a 60×. La separación al coche de detrás se mide entre carrocerías. Los máximos de peatones cuentan personas simultáneas en el entorno, incluidas las situadas a espaldas del jugador. La última columna mide la menor separación observada en los encuentros entre el tráfico simulado y los peatones.

| Calle | Recorrido | Pasos con un vehículo detrás | Separación mínima detrás | Peatones medios a 170 m | Máximo a 170 m | Máximo a 42 m | Distancia mínima al peatón |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pintor Felo Monzón | 90 m | 1.785 de 1.974 | 2,01 m | 5,57 | 7 | 2 | 2,00 m |
| Hoya del Enamorado | 73 m | 1.902 de 2.229 | 2,01 m | 1,63 | 2 | 0 | 3,37 m |

En los dos mínimos de seguimiento ambos vehículos estaban parados. Se contabilizaron 26 cambios de grupo en 15.960 fotogramas más, sin duplicados, desfases de la flota ni contactos detectados. Las 1.973 muestras de gente en Felo y 2.229 en Hoya cubren pasos de tráfico que se llegaron a dibujar. La falta de personas a menos de 42 m durante el trayecto de Hoya deja pendiente aumentar la actividad en sus aceras. Las cifras sirven para contrastar cambios entre versiones del simulador y carecen de un aforo real equivalente.

## Alta con los refuerzos y los vértices compartidos

Se midió la [primera serie](alta-v63.json) y la [repetición](alta-v63b.json) de la compilación `index-D3SoYIOt` en el mismo Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-62r.json) y su [repetición](alta-62rb.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,78 / 115,87 | 116,8 / 101,86 | 10,3 / 17,1 | 17,4 / 24,6 | 2 / 38 | 0 / 0 |
| Escaleritas · repetición | 119,64 / 120 | 116,77 / 118,38 | 10,4 / 10,3 | 18 / 16,7 | 3 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 117,63 / 110,12 | 107,81 / 90,83 | 16,7 / 18,1 | 24,2 / 25,1 | 14 / 44 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 104,48 / 110,57 | 44,83 / 88,98 | 26,2 / 18,3 | 47 / 57,9 | 93 / 55 | 0 / 0 |
| Hoya del Enamorado · noche | 111,23 / 99,13 | 82,5 / 75,57 | 18,2 / 24,2 | 31,5 / 49,1 | 241 / 608 | 0 / 5 |
| Pintor Felo Monzón · noche | 104,98 / 102,9 | 85,44 / 85,73 | 20 / 20,1 | 33,6 / 32,8 | 406 / 477 | 171 / 48 |
| Hoya del Enamorado · atardecer | 89,92 / 94,14 | 72,4 / 66,06 | 25,1 / 24,8 | 38,9 / 40,8 | 925 / 783 | 298 / 61 |
| Pintor Felo Monzón · atardecer | 85,99 / 94,41 | 68,86 / 75,25 | 24,2 / 24,8 | 34,5 / 42,2 | 855 / 698 | 1 / 87 |

En la **primera serie**, durante 350,972 s se registraron 101,53 FPS de media y 44,83 en el peor segundo. De 35.633 intervalos, 2.539 superaron 16,77 ms, 19 superaron 33,43 ms y 0 pasaron de 50 ms. El máximo fue de 47 ms.

En la **repetición**, durante 351,04 s se registraron 100,85 FPS de media y 66,06 en el peor segundo. De 35.401 intervalos, 2.703 superaron 16,77 ms, 20 superaron 33,43 ms y 1 pasaron de 50 ms. El máximo fue de 57,9 ms.

No se enlazaron programas WebGL nuevos durante la marcha.

**Sigue pendiente la estabilidad.** De 71.034 intervalos, 5.242 superaron 16,77 ms frente a 671 de 79.810 en las dos series de la web anterior. Los tiempos dependen de la carga del equipo. Las [comparaciones alternas](#prueba-alterna-en-felo-y-hoya) también registran pausas largas en la web anterior. En las dos series se mantuvo el detalle completo de los turismos en los espejos.

En Hoya y Felo las ocho salidas mantuvieron 1920 × 1080 y al menos 66,06 FPS en el peor segundo. En la primera serie, al repetir el arranque en el acceso norte de la GC-23 con el mismo perfil, hubo un intervalo de 47 ms a los 12,09 s. El peor segundo de esa salida dio 44,83 FPS y la resolución adaptativa bajó a 1536 × 864. Las otras quince salidas conservaron la resolución de partida. En la segunda serie, en ese mismo acceso y con perfil reutilizado, el mayor intervalo fue de 57,9 ms a los 217 ms de iniciar la marcha.

En [cuatro arranques adicionales](norte-63.json) del acceso norte con la misma versión se conservaron los 1920 × 1080. Con perfiles nuevos se midieron 113,37 y 108,85 FPS en los peores segundos. Al reutilizarlos fueron 93,60 y 83,82 FPS. Los cuatro máximos se concentraron entre los segundos 10 y 13 y duraron entre 18 y 23,9 ms. No se repitió la caída a 44,83 FPS. Falta determinar qué coincide en esa ventana.

### Presentación con los coches y peatones adicionales

En el [registro del compositor](presentacion-v63.json) se comparan los tiempos entre llamadas a `requestAnimationFrame` y entre marcas distintas de presentación de Chromium dentro de la misma salida. En la tabla se dan en ese orden. La columna de marcas repetidas cuenta las notificaciones que comparten hora con otra presentación. Se contabilizan una sola vez. En la repetición nocturna se invirtió el orden de las dos calles.

| Salida | Intervalos | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Marcas repetidas |
|---|---:|---:|---:|---:|---:|
| GC-23 norte | 6.524 / 6.479 | 117,86 / 112 | 16,7 / 19,86 | 0 / 2 | 43 |
| GC-23 sur | 6.444 / 6.366 | 118,76 / 112 | 18,6 / 25 | 1 / 2 | 78 |
| Hoya al atardecer | 8.444 / 8.192 | 106,34 / 100,58 | 26,5 / 25 | 123 / 34 | 251 |
| Felo de noche | 7.541 / 7.265 | 90,85 / 88,27 | 33,6 / 25 | 116 / 15 | 272 |
| Hoya de noche | 8.162 / 7.990 | 80,74 / 81,06 | 33,2 / 29,17 | 221 / 100 | 171 |
| Felo al atardecer | 7.283 / 7.027 | 67,41 / 67,79 | 82,6 / 51,92 | 186 / 66 | 262 |
| Hoya de noche, repetición | 8.359 / 8.110 | 106,83 / 100,57 | 26,4 / 41,58 | 102 / 28 | 249 |
| Felo de noche, repetición | 7.365 / 7.107 | 105,86 / 96,93 | 36,4 / 25 | 113 / 35 | 258 |

En estas ocho salidas independientes se mantuvo la resolución inicial. Hubo 282 intervalos largos entre 58.536 marcas distintas, incluidos cuatro en la GC-23. El máximo de presentación fue de 51,92 ms en Felo al atardecer. La medida del compositor no incluye el tiempo del panel físico.

### Dibujo y memoria con los refuerzos por barrio

En las [travesías en ambos sentidos](travesia-v63.json), con los temporizadores de dibujo, se recorrieron 649 m hacia el norte y 628 m hacia el sur. La frecuencia mínima en un segundo fue de 106,43 y 117,03 FPS. En salidas independientes con traza de memoria se midieron intervalos de hasta 68,2 y 66,4 ms. La instrumentación cambia los tiempos y no se suma a las series ordinarias.

Se guardaron los perfiles del [acceso norte](gc23-v63.json) y de [Hoya y Felo](pausas-v63.json).

En los perfiles cortos se repitieron los temporizadores en otro proceso. Cada pareja da el primer resultado y su repetición. La CPU recoge todo el renderizado. Las consultas de GPU miden una muestra de las pasadas principales, pueden incorporar esperas y terminar en otra imagen. Los tiempos se solapan con el intervalo entre callbacks.

| Zona | p95 CPU en ms | p95 GPU en ms | Máximo GPU en ms | Segundo del máximo de GPU | Máximo entre callbacks en ms | Excesos de 16,77 ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 6,6 / 5,5 | 16,615 / 18,242 | 33,425 / 39,551 | 12 / 11 | 17,8 / 17,7 | 1 / 3 |
| Doctor Juan Díaz, perfil reutilizado | 7,1 / 5,3 | 17,015 / 18,732 | 36,444 / 47,731 | 9 / 12 | 19,1 / 18,6 | 2 / 4 |
| Felo al atardecer | 12,3 / 11 | 25,337 / 23,192 | 51,37 / 80,161 | 55 / 36 | 34,2 / 25,8 | 220 / 123 |
| Hoya al atardecer | 12,7 / 14,8 | 26,713 / 30,314 | 60,986 / 102,518 | 27 / 49 | 41,6 / 52,4 | 284 / 671 |
| Felo de noche | 11,4 / 13,7 | 24,95 / 29,696 | 70,899 / 109,187 | 4 / 7 | 33,4 / 49 | 152 / 342 |

## Circulación por horario en cuatro zonas

En [los registros de las pruebas](distritos-63.json) cada recuento corresponde a coches distintos que se acercaron a menos de 180 m de un punto fijo durante 75 s. Se observaron cinco puntos, con lluvia, tráfico alto y salida a las 18:00. Cada columna mantiene el orden de las semillas 42, 17 y 251. El control desactiva los refuerzos y los perfiles locales. Los coches de fondo se actualizan cuatro veces por paso de tráfico, con 30 pasos por segundo.

| Observador | Control | Con refuerzos |
|---|---|---|
| Hoya del Enamorado | 2, 2, 5 | 8, 8, 11 |
| Frente comercial de Felo | 9, 8, 13 | 15, 14, 19 |
| Paseo de Felo | 12, 15, 13 | 19, 21, 19 |
| Guillermo Santana Rivero | 28, 25, 30 | 34, 30, 36 |
| GC-23 | 32, 38, 26 | 32, 38, 26 |

El [ensayo](../tools/district-flow.mjs) añade 90 s por punto en seco a las 08:30 con el 60 % y otros 90 s con lluvia a las 23:00 con el 100 %. En las 40 observaciones finales no se encontró intersección de las carrocerías de dos turismos a la misma altura. El recuento cubre los coches simulados de cerca. No mide conflictos con guaguas, bicicletas, personas o el jugador, ni garantiza cruces seguros en otras configuraciones. Las franjas de demanda son estimaciones, pendientes de aforos.

En una versión anterior, en Guillermo, los coches 5057 y 9641 llegaron a solaparse 0,616 m con la semilla 17. El que seguía perdía la cola en una curva. La [prueba de regresión](../tests/district-demand.test.ts) sigue ahora la sucesión de tramos de la misma vía, comprueba el margen entre carrocerías y las luces de freno. La frenada del tráfico considera la transferencia de peso del paso anterior y el agarre de cada rueda sobre pavimento, pintura o rejilla. La aceleración lateral resta adherencia disponible para frenar.

### Cruces a pie en el paseo de Felo

El [recorrido completo](../tools/paseo-people.mjs) comienza en diez fases del semáforo. La prueba larga detectó dos personas a 0,158 m en el segundo 328. Se anticipa ahora la intersección del paso oblicuo con la trayectoria de cada caminante, incluso al avanzar en fila. Las distancias son entre centros y la última columna representa las vueltas de la persona que avanzó menos.

| Personas | Segundos por fase | Muestras individuales | Mínimo con quien cruza | Mínimo entre paseantes | Vueltas mínimas |
|---|---:|---:|---:|---:|---:|
| 11 | 620 | 2.046.000 | 1,225 m | 1,840 m | 1,241 |
| 23 | 680 | 4.692.000 | 1,225 m | 1,415 m | 1,170 |

### Coste de la flota antes de añadir los refuerzos

Se midieron por separado tres operaciones de CPU en Node con la semilla 42, lluvia, tráfico alto y 35 s por lugar. Los valores son el percentil 95 en milisegundos antes y después de descartar los tramos lejanos y reutilizar el muestreo de carriles en `9d3cdaf`. Se conservaron los recuentos. La columna de incorporación mide la llamada por segundo que decide qué coches pasan al modelo de proximidad. La muestra es corta y depende del calentamiento del motor de JavaScript.

| Observador | Flota distante | Incorporación | Paso de tráfico |
|---|---:|---:|---:|
| Hoya | 1,914 → 0,259 | 15,000 → 1,662 | 2,606 → 0,662 |
| Felo | 0,813 → 0,186 | 9,267 → 0,815 | 1,427 → 0,702 |
| Paseo | 0,797 → 0,236 | 5,406 → 0,917 | 2,160 → 1,538 |
| Guillermo | 0,456 → 0,195 | 7,325 → 0,929 | 1,122 → 1,042 |
| GC-23 | 0,387 → 0,223 | 5,204 → 0,471 | 1,064 → 1,570 |

En la GC-23 subió el coste del paso de tráfico en esta comparación. Después se añadió la reutilización de la altura de cada coche mientras conserva su posición. La [prueba de niveles](../tests/gc23.test.ts) comprueba el cambio de tramo entre dos comparaciones de coches. Los resultados de la tabla son anteriores a ese ajuste y a la ampliación del tráfico. El coste de la flota por sí solo no permite deducir la cadencia de la imagen.

```sh
node --import tsx tools/district-flow.mjs 75 17 18 3 --control
node --import tsx tools/district-flow.mjs 75 17 18 3
node --import tsx tools/district-flow.mjs 90 948 8.5 2 --dry
node --import tsx tools/district-flow.mjs 90 834 23 3
node --import tsx tools/paseo-people.mjs
node --import tsx tools/paseo-people.mjs --busy
```

## Comparación de la flota y los reflejos en Alta

### Primera versión con más actividad en los barrios

Antes de compartir vértices se midió `index-DHo2LzWb` en la [primera serie](alta-j63.json) y la [repetición](alta-j63b.json). En 68.178 intervalos hubo 5.870 de más de 16,77 ms. En la primera serie, el peor segundo de Felo al atardecer cayó hasta 50,55 FPS y la resolución adaptativa bajó a 1536 × 864. Al repetir, el mínimo fue de 55,35 FPS en Hoya de noche. Las dos series sumaron 27 intervalos de más de 33,43 ms, tres de ellos mayores de 50 ms.

La [presentación de Chromium](presentacion-j63.json) registró 2.314 excesos entre 51.175 intervalos en ocho salidas independientes. En la prueba de Hoya de noche la resolución bajó a 1382 × 778. Se conservan también los perfiles de [GC-23](gc23-j63.json), [travesías completas](travesia-j63.json) y [pasadas de dibujo en ambas calles](pausas-j63.json). La carga del equipo varió entre sesiones. Para acotar las diferencias se volvió a probar también la web anterior en el mismo equipo.

### Prueba alterna en Felo y Hoya

Se compararon [doce salidas alternas](alternas-63.json) con las mismas dos rutas urbanas en Alta y lluvia. Cada celda conserva las dos pasadas de la misma versión. En Felo se pasó de la web anterior a la de refuerzos y después a la que comparte vértices. En Hoya se invirtió el orden. Se repitió cada ruta en orden contrario. Las versiones usan los mismos ajustes de partida. La cantidad de tráfico cambia con los refuerzos.

| Ruta | Versión | Media FPS | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Menor resolución |
|---|---|---:|---:|---:|---:|---|
| Felo al atardecer | Web anterior | 105,5 / 101,67 | 51,52 / 70,77 | 83,3 / 34,1 | 364 / 473 | 1920x1080 / 1920x1080 |
| Felo al atardecer | Refuerzos | 113,61 / 98,54 | 92,72 / 74,69 | 34,9 / 36,2 | 173 / 562 | 1920x1080 / 1920x1080 |
| Felo al atardecer | Refuerzos y vértices compartidos | 106,45 / 94,2 | 71,48 / 79,58 | 59,2 / 33,3 | 360 / 594 | 1920x1080 / 1920x1080 |
| Hoya de noche | Web anterior | 104,33 / 94,28 | 81,73 / 27,75 | 29,6 / 100,7 | 450 / 723 | 1920x1080 / 1382x778 |
| Hoya de noche | Refuerzos | 107,45 / 95,54 | 81,71 / 73,01 | 28,5 / 36,7 | 308 / 688 | 1920x1080 / 1920x1080 |
| Hoya de noche | Refuerzos y vértices compartidos | 116,35 / 96,36 | 102,4 / 70,36 | 25,5 / 36,9 | 100 / 700 | 1920x1080 / 1920x1080 |

La web anterior acumuló 2.010 excesos entre 28.445 intervalos. Con los refuerzos hubo 1.731 de 28.958 y al compartir vértices, 1.754 de 29.180. La diferencia entre estas dos variantes es pequeña y la peor pausa subió de 36,7 a 59,2 ms. Estas pasadas no demuestran una mejora de cadencia por compartir vértices. En la web anterior también hubo pausas de 83,3 y 100,7 ms.

El [ensayo de geometría](../tests/rigid-traffic.test.ts) compara los atributos de los ocho modelos después de volver a expandir los índices. En las piezas rígidas probadas pasaron de 508.644 vértices a 127.666 y en la figura lejana de 1.992 a 507. Se mantienen los triángulos, las normales, los tonos, las juntas y las coordenadas de las texturas. Se conservaron los asientos y cinturones individuales de los coches.

### Turismos en las vistas auxiliares

En [otras ocho salidas alternas](auxiliares-63.json) solo cambió el modo de representar coches lejanos en los reflejos y retrovisores. La cámara principal conservó los coches completos. Se mantuvieron los horarios y perfiles de tráfico.

| Ruta | Versión | Media FPS | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Menor resolución |
|---|---|---:|---:|---:|---:|---|
| Felo al atardecer | Sin ajuste | 112,97 / 91,31 | 91,22 / 57,61 | 32,3 / 36,7 | 197 / 770 | 1920x1080 / 1920x1080 |
| Felo al atardecer | Con ajuste | 118,01 / 91,58 | 105,99 / 64,22 | 22,9 / 34,9 | 53 / 755 | 1920x1080 / 1920x1080 |
| Hoya de noche | Sin ajuste | 96,05 / 95,44 | 73,99 / 74 | 34 / 34,8 | 675 / 698 | 1920x1080 / 1920x1080 |
| Hoya de noche | Con ajuste | 97,84 / 99,18 | 76,91 / 45,62 | 32,9 / 157,8 | 635 / 611 | 1920x1080 / 1382x778 |

Se descartó la variante `index-mKmCyi4Z`. Reducía los detalles de los coches lejanos en las vistas auxiliares cuando no señalizaban ni frenaban. En las ocho pasadas hubo 2.054 excesos en 28.648 intervalos con ella, frente a 2.340 en 27.944 con la geometría completa. Sin embargo, en Hoya el peor segundo bajó a 45,62 FPS y la pausa más larga fue de 157,8 ms. La resolución cayó hasta 1382 × 778.

En otras cuatro repeticiones de Hoya se invirtió el orden. Con las carrocerías completas los máximos fueron de 26,6 y 30,3 ms. Al simplificar se midieron 26,6 y 63,2 ms, con 59,91 FPS en el peor segundo. Ante ese resultado se conservó el detalle completo en ambas cámaras. Los cuatro registros están en `repeat` del mismo archivo.

## Alta con los portales de Guillermo y la ayuda de arranque disponible

Se midió la [primera serie](alta-62r.json) y la [repetición](alta-62rb.json) de la compilación `index-BEARosHH` en el mismo Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-61.json) y su [repetición](alta-61b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 / 120,1 | 119,75 / 119,88 | 10,3 / 9,3 | 10,4 / 9,4 | 0 / 0 | 0 / 0 |
| Escaleritas · repetición | 120 / 120 | 118,92 / 119,88 | 10,3 / 9,3 | 16,6 / 9,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 / 120,38 | 119,75 / 119,38 | 10,4 / 9,3 | 10,4 / 10,6 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,02 / 120,94 | 119,75 / 119,88 | 10,3 / 9,3 | 10,4 / 9,4 | 0 / 0 | 0 / 0 |
| Hoya del Enamorado · noche | 120 / 120,15 | 119,75 / 107,45 | 10,3 / 9,3 | 10,4 / 25,7 | 0 / 5 | 0 / 0 |
| Pintor Felo Monzón · noche | 111,25 / 117,8 | 87,55 / 100,95 | 17,5 / 16,3 | 26,1 / 23 | 171 / 48 | 1 / 0 |
| Hoya del Enamorado · atardecer | 104,11 / 116,87 | 83,51 / 92,6 | 17,9 / 16,7 | 25,1 / 20,4 | 298 / 61 | 0 / 0 |
| Pintor Felo Monzón · atardecer | 120,02 / 115,85 | 117,91 / 92,61 | 10,3 / 16,8 | 16,8 / 25,7 | 1 / 87 | 2 / 0 |

En la **primera serie**, durante 340,969 s se registraron 115,01 FPS de media y 83,51 en el peor segundo. De 39.216 intervalos, 470 superaron 16,77 ms, ninguno superó 33,43 ms y ninguno pasó de 50 ms. El máximo fue de 26,1 ms.

En la **repetición**, durante 343,33 s se registraron 118,24 FPS de media y 92,6 en el peor segundo. De 40.594 intervalos, 201 superaron 16,77 ms, ninguno superó 33,43 ms y ninguno pasó de 50 ms. El máximo fue de 25,7 ms.

Las dieciséis salidas conservaron la resolución y no hubo enlaces de programas WebGL después de iniciar la marcha.

Las dos series sumaron **671 excesos en 79.810 intervalos** frente a los 3 en 81.819 de la web anterior. Los 359 de Hoya al atardecer y los 219 de Felo de noche representan el 86 % de los nuevos excesos. En las ocho salidas cortas de la GC-23 se mantuvo el presupuesto, con un máximo de 16,6 ms. Las medias y el peor segundo superaron 60 FPS en las dieciséis pruebas. **Sigue pendiente la continuidad de las imágenes**, con una regresión clara en el recuento de intervalos largos.

Se descartó antes de publicar una [variante que aceleraba los focos en vistas fijas](#regresión-de-la-variante-experimental-de-los-focos). Al quitarla, los máximos de las dos series bajaron de 58,8 y 33,6 ms a 26,1 y 25,7 ms, pero el número de intervalos fuera de presupuesto subió de 103 a 671. En los dos perfiles iniciales de memoria de la compilación final en [Hoya](hoya-62.json) hubo 0 excesos en 4.320 intervalos de noche y 0 en 4.320 al atardecer. Los máximos de los segundos 4 a 5,5 y 31 a 33 fueron 10,3 y 10,4 ms de noche y 10,4 ms en ambas ventanas al atardecer. Se conservaron los portales, la retención opcional y las [ventanas de diagnóstico](ingenieria.md#memoria-en-los-primeros-segundos-de-hoya).

### Comparación final en Felo de noche y Hoya al atardecer

Se enfrentó `9902701` a la versión final `e4dbcfa`. Los archivos del juego utilizados en las cuatro salidas actuales coincidieron byte por byte con los de la compilación final. Para [comparar los dos paquetes](comparacion-62r.json) se mantuvo el mismo Electron, el mismo conductor automático, la calidad Alta a 1080p y la lluvia. Cada salida estrenó perfil. Se alternó el orden de las versiones entre las dos parejas de cada iluminación. Se muestran las ocho salidas en orden, sin combinarlas con la serie anterior. El tráfico y la duración exacta del recorrido pueden variar.

| Salida | Versión | Distancia en m | Intervalos | p99 en ms | Máximo en ms | Excesos de 16,77 ms | Inicio del más largo en s |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 · Felo | Anterior | 87 | 7650 | 10,3 | 16,7 | 0 | 47,792 |
| 2 · Felo | Actual | 87 | 7646 | 10,3 | 16,9 | 1 | 62,815 |
| 3 · Felo | Actual | 87 | 7655 | 10,3 | 10,4 | 0 | 11,723 |
| 4 · Felo | Anterior | 87 | 7652 | 10,3 | 10,4 | 0 | 59,758 |
| 5 · Hoya | Actual | 70 | 8711 | 10,4 | 156,7 | 27 | 73,088 |
| 6 · Hoya | Anterior | 69 | 7445 | 24,7 | 83,5 | 580 | 11,976 |
| 7 · Hoya | Anterior | 70 | 8649 | 10,3 | 10,4 | 0 | 59,956 |
| 8 · Hoya | Actual | 67 | 8705 | 10,3 | 10,4 | 0 | 59,517 |

Las dos versiones tuvieron tirones en Hoya. En el primer intento de la actual se registraron 27 excesos y el peor intervalo alcanzó 156,7 ms a los 73,09 s, cerca del final del recorrido. La anterior dio 580 excesos a continuación, con un máximo de 83,5 ms y 57,46 FPS en su peor segundo. En la segunda pareja las dos quedaron en 10,4 ms de máximo. En Felo solo hubo un exceso de 16,9 ms en la versión actual. La variabilidad entre repeticiones impide atribuir los 671 excesos de las dos series principales a los cambios del juego. Tampoco se puede dar por resuelto el problema por las pasadas limpias.

### Presentación en Hoya y Felo tras retirar el cambio de los focos

En el [registro del compositor](presentacion-62r.json) se comparan los tiempos entre llamadas a `requestAnimationFrame` y entre marcas distintas de presentación de Chromium dentro de la misma salida. En la tabla se dan en ese orden. La columna de marcas repetidas cuenta las notificaciones que comparten hora con otra presentación. Se contabilizan una sola vez. Las travesías son las de 649 y 62r8 m. En la repetición nocturna se invirtió el orden de las dos calles.

| Salida | Intervalos | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Marcas repetidas |
|---|---:|---:|---:|---:|---:|
| GC-23 norte | 6.432 / 6.430 | 119,87 / 120 | 9,4 / 8,34 | 0 / 0 | 0 |
| GC-23 sur | 6.456 / 6.415 | 117,43 / 108,11 | 16,2 / 23,06 | 0 / 4 | 40 |
| Hoya al atardecer | 8.700 / 8.696 | 119,28 / 115,58 | 10,6 / 41,66 | 0 / 1 | 1 |
| Felo de noche | 7.713 / 7.465 | 118,77 / 101,31 | 14,5 / 18,78 | 0 / 2 | 246 |
| Hoya de noche | 8.835 / 8.500 | 114,87 / 102,15 | 18,1 / 18,78 | 4 / 11 | 334 |
| Felo al atardecer | 7.639 / 7.213 | 76,69 / 76,68 | 45,3 / 41,67 | 48 / 12 | 425 |
| Hoya de noche, repetición | 8.690 / 8.686 | 117,28 / 115,04 | 24,9 / 25 | 1 / 2 | 3 |
| Felo de noche, repetición | 7.672 / 7.464 | 119,75 / 106 | 10,5 / 16,67 | 0 / 0 | 207 |

Hubo 53 excesos en 62.137 intervalos entre llamadas y 32 en 60.869 entre presentaciones. Son más que los [5 de 61.917 y 3 de 61.315 de la publicación anterior](presentacion-61.json). Las notificaciones del compositor no permiten comprobar la respuesta física del panel.

- Al norte de la GC-23 no hubo excesos. Al sur, el compositor mostró cuatro, dos en torno a 1,98 s y dos hacia 11,41 s. El mayor duró 23,06 ms. Ninguno coincidió con un exceso entre llamadas.
- En Hoya al atardecer la presentación tardó 41,66 ms a los 0,91 s. De noche alcanzó los 18,78 ms a los 25,38 s y los 25 ms a los 17,47 s al repetir. En el segundo 24 los tres máximos fueron inferiores a 16,77 ms.
- Al atardecer en Felo, los cinco intervalos más largos de presentación empezaron entre los 43,11 y los 43,28 s. El mayor duró 41,67 ms. De noche los segundos 27, 39 y 40 quedaron dentro del presupuesto las dos veces. El peor segundo de todas estas salidas fue de 76,68 FPS al atardecer.

### Perfil de dibujo y memoria con los portales de Guillermo

Las trazas de [Doctor Juan Díaz Rodríguez](gc23-62r.json) y [de las dos calles](pausas-62r.json) se recogieron por separado. Se estiman los MB asignados por segundo durante el muestreo. Los intervalos que coinciden con la retirada del perfilador tienen su propia columna.

| Trayecto | Ventana en s | MB/s | Recogidas menores | Mayor en ms | Mayor intervalo dentro en ms | Mayor durante el cierre en ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 7,306 | 96,376 | 24 | 1,003 | 10,4 | 32,6 |
| Doctor Juan Díaz, perfil reutilizado | 7,305 | 93,695 | 24 | 1,267 | 10,4 | 41,4 |
| Hoya de noche | 11,507 | 74,019 | 30 | 0,684 | 16,6 | 33,3 |
| GC-23 norte completa | 51,388 | 85,748 | 154 | 1,461 | 10,6 | 58,5 |
| GC-23 sur completa | 50,143 | 86,132 | 145 | 7,019 | 17,8 | 74,3 |

No hubo recogidas mayores en estas ventanas. Al norte, la mayor pausa de recogida menor bajó de 2,423 a 1,461 ms. Al sur subió de 1,005 a 7,019 ms. Esta última empezó a los 35,307 s en `289_72` y se repartió entre dos intervalos de 8,3 ms. El único exceso de la ventana sur, de 17,8 ms a los 49,56 s en `289_73`, no coincidió con una recogida.

En los perfiles cortos se repitieron los temporizadores en otro proceso. Cada pareja da el primer resultado y su repetición. La CPU recoge todo el renderizado. Las consultas de GPU miden una muestra de las pasadas principales, pueden incorporar esperas y terminar en otra imagen. Los tiempos se solapan con el intervalo entre callbacks.

| Zona | p95 CPU en ms | p95 GPU en ms | Máximo GPU en ms | Segundo del máximo de GPU | Máximo entre callbacks en ms | Excesos de 16,77 ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 4,9 / 5 | 9,426 / 11,37 | 16,685 / 18,298 | 13 / 0 | 10,4 / 10,4 | 0 / 0 |
| Doctor Juan Díaz, perfil reutilizado | 4,9 / 4,9 | 11,299 / 10,661 | 19,564 / 16,524 | 11 / 13 | 10,4 / 10,4 | 0 / 0 |
| Felo al atardecer | 6,1 / 6,1 | 14,208 / 15,046 | 46,963 / 50,474 | 26 / 26 | 9,4 / 16,7 | 0 / 0 |
| Hoya al atardecer | 5,4 / 5,1 | 12,817 / 13,702 | 21,249 / 27,052 | 58 / 42 | 9,4 / 10,4 | 0 / 0 |
| Felo de noche | 5,8 / 8,8 | 12,121 / 18,479 | 37,011 / 65,821 | 50 / 39 | 9,5 / 166,4 | 0 / 162 |

Frente a [la referencia de la GC-23](gc23-61.json) aumentó el p95 de GPU en tres de las cuatro salidas cortas. En las [dos calles](pausas-61.json), el p95 de GPU mejoró en el primer intento de Hoya al atardecer y de Felo de noche. Empeoró en las dos repeticiones y en ambos ensayos de Felo al atardecer. En estos últimos el máximo de GPU se localizó las dos veces en el segundo 26. En Hoya al atardecer el máximo del segundo 24 fue de 19,208 y 16,425 ms.

**La repetición instrumentada de Felo de noche bajó a 50,68 FPS en su peor segundo.** A los 34,82 s hubo un intervalo de 149 ms. El hilo principal pasó 138,6 ms en el dibujo de la vista principal. A los 37,36 y 37,53 s hubo dos intervalos de 107,7 y 166,4 ms. El hilo dedicó 93,5 y 155,5 ms a la pasada de reflejos de la calzada. Los tres se localizaron en `283_74` entre 52,75 y 55,10 m. Estos tiempos incluyen posibles esperas. La consulta de GPU más larga de la vista principal se registró en el segundo 39. En el primer intento de la misma prueba no se superaron 9,5 ms entre llamadas. Los perfiles instrumentados se mantienen separados de las mediciones de la versión distribuida.

En las [travesías completas](travesia-62r.json) se recorrieron 649 m al norte y 628 m al sur. Las desviaciones máximas respecto al recorrido de prueba fueron de 10,63 y 9,17 cm. El p95 de CPU fue de 5,3 y 5,2 ms. El de GPU principal pasó de [8,518 y 6,914 ms](travesia-61.json) a 7,870 y 7,875 ms. Se midieron máximos de GPU de 16,768 ms en el segundo 10 al norte y 29,487 ms en el segundo 27 al sur. Entre llamadas hubo un exceso de 17,4 ms a los 11,17 s al norte y al sur el máximo se quedó en 9,4 ms.

## Arranque asistido en subida y salida en marcha atrás

En una pendiente simulada del 16 % con el pasajero trasero derecho, se ensayó la salida de los doce coches en primera y marcha atrás. Se levantó el pie del freno durante 0,65 s antes de pedir el 68 % de acelerador con cambio asistido. En los 24 controles sin retención, hubo un desplazamiento involuntario de hasta 22,01 cm. Con [la ayuda de arranque](uso.md#usar-la-ayuda-de-arranque-en-pendiente), los 24 mantuvieron la posición y la válvula se abrió entre el primer paso con acelerador y 0,25 s después. Al restaurar el estado a mitad de la retención, los valores finales de las cuatro ruedas, el motor y la carrocería coincidieron con el ensayo continuo.

También se comprobaron por separado la liberación al cumplir 1,5 s sin acelerar, una bajada, una pendiente suave, el punto muerto, la segunda marcha, el motor apagado y el freno de mano. Con barro mojado, firme irregular y pendiente del 21 %, hubo deslizamiento aun con la presión retenida. En el manual sin asistencia de embrague, al meter primera y acelerar con el pedal de embrague pisado se mantuvo el freno. Al levantarlo gradualmente se pudo iniciar la marcha. Al soltarlo del todo demasiado pronto se caló el motor.

Se ampliaron las [maniobras en Guillermo Santana Rivero](#salida-en-marcha-atrás-de-los-dos-rebajes-de-guillermo) a 960 intentos en cinco grupos de 192. En la última fila se anuló únicamente la pendiente longitudinal de la vía para aislar su efecto. Se conservaron las pendientes locales bajo cada neumático, el peralte y la simulación de cargas.

| Acelerador máximo y configuración | Alcanzaron 1,16 m y pararon | Usaron la retención | Con avance involuntario | Mayor avance en mm |
|---|---:|---:|---:|---:|
| 24 %, sin ayuda de pendiente | 136 | 0 | 40 | 40,95 |
| 24 %, con ayuda de pendiente | 136 | 40 | 8 | 31,80 |
| 52 %, sin ayuda de pendiente | 192 | 0 | 16 | 0,78 |
| 52 %, con ayuda de pendiente | 192 | 40 | 0 | 0 |
| 24 %, sin ayuda y con la pendiente de la vía anulada | 192 | 0 | 0 | 0 |

Al 52 %, el último coche terminó de frenar en el paso 447 con ayuda frente al 441 sin ella. El mayor tiempo de retención fue de 26 pasos, unos 217 ms. Al 24 % se agotó el tiempo de 180 pasos en algunos intentos. **Los mismos 56 casos en el tramo 56623 no llegaron a la referencia en 4,5 s**. Al anular la pendiente de la vía sí llegaron todos. Esto muestra el efecto de la pendiente en el modelo, sin dar por buena su cota ni la respuesta del acelerador real.

Se verificó en Chrome el control de Configuración a 390 px, su persistencia al recargar, la indicación en pantalla, las luces de freno y la exportación del informe en conducción libre. Se usó el compacto manual en el tramo 20021 de Hoya del Enamorado. El informe registró una retención de 180 pasos. [Prueba del navegador](../tools/hill-assist.mjs), [física](../tests/hill-assist.test.ts) y [dos rebajes](../tests/oblique-ramps.test.ts).

## Regresión de la variante experimental de los focos

Esta compilación se descartó antes de publicar. Se midió la [primera serie](alta-62.json) y la [repetición](alta-62b.json) de la compilación `index-nzhWvUtD` en el mismo Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-61.json) y su [repetición](alta-61b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 / 120 | 119,87 / 119,75 | 9,3 / 10,3 | 9,4 / 10,4 | 0 / 0 | 0 / 0 |
| Escaleritas · repetición | 119,95 / 120 | 118,88 / 119,75 | 9,4 / 10,4 | 17,5 / 10,4 | 1 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 119,92 / 120,01 | 118,89 / 119,76 | 9,4 / 10,3 | 16,5 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120 / 120,01 | 119,87 / 119,75 | 9,3 / 10,3 | 9,4 / 10,4 | 0 / 0 | 0 / 0 |
| Hoya del Enamorado · noche | 115,63 / 119,92 | 97,93 / 113,73 | 16,8 / 10,3 | 58,8 / 33,6 | 85 / 2 | 0 / 0 |
| Pintor Felo Monzón · noche | 119,71 / 120,06 | 112,9 / 119,08 | 9,4 / 10,4 | 17,7 / 11,7 | 7 / 0 | 1 / 0 |
| Hoya del Enamorado · atardecer | 119,91 / 119,91 | 115,88 / 116,8 | 9,9 / 10,3 | 24,9 / 25,6 | 3 / 3 | 0 / 0 |
| Pintor Felo Monzón · atardecer | 120 / 119,89 | 119,25 / 115,7 | 10,3 / 10,4 | 11,2 / 17,7 | 0 / 2 | 2 / 0 |

En la **primera serie**, durante 342,07 s se registraron 118,98 FPS de media y 97,93 en el peor segundo. De 40.701 intervalos, 96 superaron 16,77 ms, uno superó 33,43 ms y ese mismo pasó de 50 ms. El máximo fue de 58,8 ms.

En la **repetición**, durante 340,482 s se registraron 119,95 FPS de media y 113,73 en el peor segundo. De 40.842 intervalos, 7 superaron 16,77 ms, uno superó 33,43 ms y ninguno pasó de 50 ms. El máximo fue de 33,6 ms.

Las dieciséis salidas conservaron la resolución y no hubo enlaces de programas WebGL después de iniciar la marcha.

**Empeoró la continuidad** frente a los 3 excesos en 81.819 intervalos de las dos series previas. En las nuevas hubo 103 de 81.543. Hoya concentró 93, con pausas de 58,8 ms a los 31,72 s y de 33,2 ms a los 4,50 s en el primer intento nocturno. En el segundo, las dos pausas se desplazaron a los 43,88 y 43,93 s. Al atardecer se repitieron alrededor de los segundos 4 a 5 y 31 a 32 en ambos intentos. En Felo hubo siete excesos de noche en la primera serie y dos al atardecer en la segunda. En la GC-23 hubo uno de 17,5 ms a los 10,47 s en la segunda salida de Escaleritas. **Sigue pendiente mantener todos los intervalos dentro de 16,77 ms**.

### Comparación de las dos versiones en Hoya

Se reconstruyó `9902701` con los mismos datos, dependencias y Vite que `76e91fd`. Los identificadores de los archivos de arranque y conducción de la anterior coinciden con los publicados en su día. Para [comparar los dos paquetes](hoya-62.json) se mantuvo el mismo Electron, el mismo conductor automático, la calidad Alta a 1080p y la lluvia. Cada salida estrenó perfil. Se alternó el orden de las versiones entre las dos parejas de cada iluminación. Se muestran las ocho salidas en orden, sin combinarlas con la serie anterior. El tráfico y la duración exacta del recorrido pueden variar.

| Salida | Versión | Distancia en m | Intervalos | p99 en ms | Máximo en ms | Excesos de 16,77 ms | Inicio del más largo en s |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 · noche | Anterior | 69 | 8653 | 10,4 | 31,3 | 6 | 55,205 |
| 2 · noche | Candidata | 69 | 8647 | 10,4 | 26,6 | 17 | 31,717 |
| 3 · noche | Candidata | 69 | 8690 | 10,3 | 10,4 | 0 | 16,74 |
| 4 · noche | Anterior | 71 | 8663 | 10,3 | 25,2 | 3 | 9,533 |
| 5 · atardecer | Candidata | 69 | 8618 | 10,4 | 25,7 | 26 | 4,457 |
| 6 · atardecer | Anterior | 69 | 8685 | 10,4 | 10,4 | 0 | 5,165 |
| 7 · atardecer | Anterior | 69 | 8652 | 10,4 | 18,5 | 12 | 37,832 |
| 8 · atardecer | Candidata | 72 | 8710 | 10,3 | 33,8 | 2 | 31,825 |

La versión anterior acumuló 21 excesos en 34.653 intervalos y la candidata 45 en 34.665. De noche pasaron de 9 a 17 y al atardecer de 12 a 28. En tres de las cuatro salidas de la candidata, las dos pausas más largas se produjeron entre 4,45 y 4,52 s y entre 31,64 y 31,83 s.

Se repitieron cuatro salidas con una [ventana inicial de memoria](ingenieria.md#memoria-en-los-primeros-segundos-de-hoya). En la candidata de noche se registraron 11 excesos de 4.294 intervalos completos. El de 26,7 ms a los 4,615 s incluía 3,613 ms de llamadas a funciones y el de 26,5 ms a los 31,765 s incluía 22,147 ms de llamadas. Ninguno coincidió con una recogida de memoria del hilo principal. En la candidata al atardecer y en las dos salidas anteriores se midieron máximos de 10,4 ms dentro de la ventana.

Para aislar el cambio se hicieron cuatro salidas más al atardecer. Con solo la modificación de los focos sobre la versión anterior (`29e2865`, `index-2R9P7wzj`), la primera y la última dieron tres excesos cada una, a los 4,50 y 31,66–31,72 s y a los 4,51 y 31,72–31,74 s. Entre ellas se probaron los nuevos portales y la retención de freno con el programa de iluminación anterior (`index-BEARosHH`). **No hubo excesos entre los 17.415 intervalos de esas dos salidas**. Los máximos fueron 14,9 y 15 ms. Esto justifica retirar la condición adicional sobre los focos de la versión publicada aunque mejorase varias vistas fijas. Falta determinar qué operación concreta de la GPU o del controlador produjo la diferencia. Los archivos de la variante sin esa condición se compararon con los de la compilación final.

### Presentación con la variante descartada

En el [registro del compositor](presentacion-62.json) se comparan los tiempos entre llamadas a `requestAnimationFrame` y entre marcas distintas de presentación de Chromium dentro de la misma salida. En la tabla se dan en ese orden. La columna de marcas repetidas cuenta las notificaciones que comparten hora con otra presentación. Se contabilizan una sola vez. Las travesías son las de 649 y 628 m. En la repetición nocturna se invirtió el orden de las dos calles.

| Salida | Intervalos | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Marcas repetidas |
|---|---:|---:|---:|---:|---:|
| GC-23 norte | 6.441 / 6.422 | 118,76 / 115 | 15 / 25 | 0 / 1 | 17 |
| GC-23 sur | 6.435 / 6.406 | 119,75 / 114 | 10,4 / 33,33 | 0 / 1 | 28 |
| Hoya al atardecer | 8.653 / 8.609 | 108,83 / 104,13 | 26,8 / 50 | 19 / 7 | 42 |
| Felo de noche | 7.627 / 7.597 | 109,8 / 105 | 18,5 / 16,67 | 8 / 0 | 28 |
| Hoya de noche | 8.661 / 8.620 | 112,82 / 105 | 24,8 / 41,67 | 10 / 3 | 39 |
| Felo al atardecer | 7.663 / 7.651 | 119,74 / 116 | 10,4 / 16,67 | 0 / 0 | 11 |
| Hoya de noche, repetición | 8.678 / 8.339 | 116,77 / 100,17 | 33,4 / 33,33 | 2 / 4 | 338 |
| Felo de noche, repetición | 7.671 / 7.212 | 119,53 / 104 | 10,7 / 16,67 | 0 / 0 | 458 |

En total, hubo 39 excesos de 61.829 intervalos entre llamadas y 16 de 60.856 en la presentación. [En la versión previa](presentacion-61.json) fueron 5 de 61.917 y 3 de 61.315. Las marcas de Chromium son una medida del compositor. No se midió el panel con una cámara externa.

- En la GC-23, los dos intervalos largos de presentación empezaron a los 0,51 s al norte y 9,39 s al sur. En ninguna dirección hubo excesos entre llamadas.
- En Hoya al atardecer se repitió la pausa de los 4,48 s y hubo dos intervalos de 50 ms a los 28,85 y 31,71 s. De noche hubo intervalos de 33,33 ms en torno al segundo 31 en ambos ensayos y uno de 41,67 ms a los 70,97 s en el primero. En el segundo 24 la presentación se mantuvo por debajo de 8,34 ms en las tres salidas.
- En Felo de noche los ocho excesos entre llamadas de la primera salida se concentraron al final de la calle. La presentación llegó a 16,67 ms, también al repetir. En los segundos 27, 39 y 40 no se reprodujo el salto anterior. La segunda pareja nocturna tuvo muchas más notificaciones repetidas en ambas calles. Se conservan las mediciones de los dos órdenes por separado.

### Memoria y dibujo de la variante descartada

Las trazas de [Doctor Juan Díaz Rodríguez](gc23-62.json) y las de [Hoya y Felo](pausas-62.json) corresponden a procesos independientes de las series anteriores. Los perfiles de memoria estiman asignaciones por segundo durante la ventana del muestreador. La columna de cierre mide por separado los intervalos durante su retirada.

| Trayecto | Ventana en s | MB/s | Recogidas menores | Mayor en ms | Mayor intervalo dentro en ms | Mayor durante el cierre en ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 7,306 | 92,927 | 47 | 1,160 | 9,4 | 41,7 |
| Doctor Juan Díaz, perfil reutilizado | 7,302 | 94,096 | 24 | 0,941 | 9,4 | 40,6 |
| Hoya de noche | 11,508 | 72,597 | 29 | 0,813 | 10,4 | 41,9 |
| GC-23 norte completa | 51,338 | 86,985 | 154 | 0,957 | 16,8 | 66,4 |
| GC-23 sur completa | 50,126 | 86,373 | 148 | 1,490 | 10,4 | 58,4 |

No se detectaron recogidas mayores en estas ventanas. [En Doctor Juan Díaz](gc23-61.json), el primer inicio pasó de 24 a 47 recogidas menores. Con el perfil reutilizado hubo 24 en ambas versiones. En Hoya apenas cambió la tasa de asignaciones frente a los 72,621 MB/s anteriores. La ventana de memoria de Hoya comienza después de las pausas de los segundos 4 y 31.

En los perfiles cortos se repitieron los temporizadores en otro proceso. Cada pareja da el primer resultado y su repetición. La CPU recoge todo el renderizado. Las consultas de GPU miden una muestra de las pasadas principales, pueden incorporar esperas y terminar en otra imagen. Los tiempos se solapan con el intervalo entre callbacks.

| Zona | p95 CPU en ms | p95 GPU en ms | Máximo GPU en ms | Segundo del máximo de GPU | Máximo entre callbacks en ms | Excesos de 16,77 ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 6,1 / 5 | 15,679 / 10,773 | 28,048 / 21,052 | 10 / 10 | 16,8 / 10,4 | 1 / 0 |
| Doctor Juan Díaz, perfil reutilizado | 5,2 / 5,3 | 12,37 / 13,485 | 24,525 / 21,118 | 13 / 8 | 9,4 / 10,4 | 0 / 0 |
| Felo al atardecer | 6 / 5,9 | 13,78 / 16,089 | 41,75 / 39,476 | 27 / 49 | 24,6 / 12 | 2 / 0 |
| Hoya al atardecer | 5,2 / 5,4 | 16,944 / 16,677 | 39,427 / 36,083 | 42 / 35 | 17,5 / 10,8 | 4 / 0 |
| Felo de noche | 6 / 5,7 | 16,986 / 16,979 | 31,802 / 31,218 | 60 / 59 | 16,7 / 25,5 | 0 / 1 |

El p95 de GPU empeoró en las diez comparaciones con los [tiempos anteriores de la GC-23](gc23-61.json) y los [de ambas calles](pausas-61.json). En el primer inicio de Doctor Juan Díaz subió desde 8,256 y 8,181 ms. El efecto de reutilizar el perfil cambió de signo entre intentos. En Hoya al atardecer, el máximo del segundo 24 fue de 25,942 y 25,333 ms. En Felo de noche, el del segundo 27 fue de 23,375 y 9,489 ms y el del 56 fue de 14,688 y 24,066 ms. Ninguna de estas muestras individuales permite adjudicar las pausas de otras salidas a una pasada concreta.

En las [travesías completas con instrumentación](travesia-62.json) se recorrieron 649 m hacia el norte y 628 m hacia el sur. La desviación máxima respecto al recorrido de prueba fue de 10,63 y 9,17 cm. En el perfil de memoria hacia el norte, el intervalo de 16,8 ms a los 9,65 s en `290_72` incluyó 4,485 ms de ejecución de funciones y ninguna recogida. Al sur el mayor intervalo fue de 10,4 ms en `290_69`. La recogida menor más larga al norte bajó de 2,423 a 0,957 ms y al sur subió de 1,005 a 1,490 ms.

En las salidas con temporizadores de dibujo, el p95 de CPU fue de 5,2 y 5,4 ms. El p95 de GPU principal pasó de [8,518 y 6,914 ms](travesia-61.json) a 11,475 y 8,545 ms. Los máximos de GPU fueron 29,858 ms en el segundo 12 al norte y 15,865 ms en el 29 al sur. Entre llamadas se midieron máximos de 9,4 y 10,4 ms. Los recorridos no garantizan la misma disposición del tráfico entre procesos.

## Focos apagados en Hoya y Felo

Se descartó la condición adicional de los focos en el juego por las [pausas en Hoya](#comparación-de-las-dos-versiones-en-hoya). Antes de cambiar los portales, se comparó una [pareja de programas de iluminación](focos-62.json) en la misma vista con lluvia, Alta y 1920 × 1080. Los dos usan la misma malla, los mismos mapas, el mismo orden y las mismas llamadas de dibujo. En cada pareja se intercambia qué programa se dibuja antes. Las mediciones se hicieron en Chrome en el M2 Max. La diferencia es la mediana de 96 diferencias de tiempo de GPU de la vista principal en cada posición. Los valores negativos indican que tardó menos la variante experimental. El p95 se calcula por separado en cada grupo de 96.

| Vista | Focos activos de los presentes | Diferencia en ms | p95 anterior en ms | p95 experimental en ms | Píxeles HDR distintos |
|---|---:|---:|---:|---:|---:|
| Entrada sur, noche | 8 de 11 | −0,0031 | 10,531 | 10,774 | 0 |
| Felo, fachada de noche | 8 de 11 | −0,3635 | 11,866 | 10,426 | 5 |
| Felo, centro de noche | 8 de 11 | −0,2459 | 11,886 | 10,180 | 0 |
| Entrada de Hoya, noche | 8 de 11 | −0,5834 | 10,745 | 9,671 | 0 |
| Viviendas de Hoya, noche | 8 de 11 | −0,4140 | 11,299 | 10,463 | 0 |
| Felo, fachada al anochecer | 8 de 11 | −0,2542 | 12,260 | 12,808 | 5 |
| Felo, centro al anochecer | 8 de 11 | −0,2988 | 12,703 | 11,687 | 0 |
| Entrada de Hoya, día | 3 de 3 | −0,7458 | 8,837 | 7,390 | 0 |
| Viviendas de Hoya, día | 3 de 3 | −0,5082 | 7,964 | 6,853 | 0 |

Al comparar dos copias del mismo programa de noche, las cuatro medianas de control quedaron entre −0,0374 y +0,0347 ms. La diferencia de la entrada sur queda dentro de ese margen y su p95 empeoró. **También subió el p95 de la fachada al anochecer**. En esa vista y su equivalente nocturna hubo cinco píxeles distintos en cada una de 2.073.600 posiciones. La mayor diferencia absoluta de un canal HDR fue de 0,000672. La comparación de día también mejoró con todos los focos encendidos. El ensayo mide el programa resultante completo. El número de focos que se salta la GPU por sí solo no explica la variación.

En las pruebas exploratorias se descartó condicionar el muestreo del mapa al cono iluminado con nivel de textura explícito. La diferencia mediana fue de +0,5415 y +0,4324 ms en la fachada y en el centro de Felo. También se descartó excluir por orientación de la normal las caras opuestas al haz. Costó +0,0556 y +0,0517 ms. Estas pruebas usaban un solo material de sustitución frente al original. El [ensayo definitivo](ingenieria.md#luces-sin-potencia-en-la-vista-principal) usa dos sustituciones simétricas.

## Alta con los bloques de luces por cámara

Se midió la [primera serie](alta-61.json) y la [repetición](alta-61b.json) de la compilación `index-CIrFDA9G` en el mismo Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-60.json) y su [repetición](alta-60b.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 / 120 | 119,76 / 119,75 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Escaleritas · repetición | 120 / 120 | 119,75 / 119,75 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,01 / 119,99 | 119,78 / 119,76 | 10,3 / 10,3 | 10,4 / 10,5 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120 / 120,01 | 119,75 / 119,76 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Hoya del Enamorado · noche | 120 / 120 | 119,75 / 119,75 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 2 / 0 |
| Pintor Felo Monzón · noche | 119,98 / 120 | 118,27 / 119,75 | 10,3 / 10,3 | 17,6 / 10,5 | 1 / 0 | 1 / 0 |
| Hoya del Enamorado · atardecer | 120 / 120 | 119,75 / 119,75 | 10,4 / 10,3 | 10,5 / 10,4 | 0 / 0 | 1 / 0 |
| Pintor Felo Monzón · atardecer | 119,95 / 120 | 116,77 / 119,75 | 10,3 / 10,3 | 18,3 / 10,4 | 2 / 0 | 0 / 0 |

En la **primera serie**, durante 341,762 s se registraron 119,99 FPS de media y 116,77 en el peor segundo. De 41.007 intervalos, tres superaron 16,77 ms. El máximo fue de 18,3 ms.

En la **repetición**, durante 340,104 s se registraron 120 FPS de media y 119,75 en el peor segundo. Ninguno de los 40.812 intervalos superó 16,77 ms. El máximo fue de 10,5 ms.

Las dieciséis salidas conservaron la resolución y no hubo enlaces de programas WebGL después de iniciar la marcha.

Las dos series sumaron **tres excesos en 81.819 intervalos** frente a cuatro en 82.052 en las dos anteriores. Hoya pasó de tres a cero, mientras que **Felo al atardecer pasó de cero a dos**. Estos duraron 18,0 y 18,3 ms a los 44,467 y 44,508 s. El de Felo de noche pasó de 17,1 ms al segundo 40 a 17,6 ms a los 56,025 s. Las ocho salidas cortas de la GC-23 volvieron a quedar dentro del límite. La variación entre repeticiones impide atribuir los tres excesos a un único cambio de código. Estas series miden cuándo puede dibujar el navegador. A continuación se comprueba cuándo el compositor da por presentada la imagen.

### Presentación de las imágenes con lluvia

En el [registro del compositor](presentacion-61.json) se comparan los tiempos entre llamadas a `requestAnimationFrame` y entre marcas distintas de presentación de Chromium dentro de la misma salida. En la tabla se dan en ese orden. La columna de marcas repetidas cuenta las notificaciones que comparten hora con otra presentación. Se contabilizan una sola vez. Las travesías son las de 649 y 628 m. En la repetición nocturna se invirtió el orden de las dos calles.

| Salida | Intervalos | Peor segundo FPS | Máximo en ms | Excesos de 16,77 ms | Marcas repetidas |
|---|---:|---:|---:|---:|---:|
| GC-23 norte | 6.434 / 6.433 | 119,76 / 120 | 10,4 / 8,34 | 0 / 0 | 0 |
| GC-23 sur | 6.428 / 6.415 | 119,75 / 117 | 10,4 / 16,67 | 0 / 0 | 12 |
| Hoya al atardecer | 8.690 / 8.686 | 109 / 106 | 17 / 16,67 | 4 / 0 | 3 |
| Felo de noche | 7.655 / 7.559 | 117,79 / 108 | 23,4 / 33,33 | 1 / 1 | 94 |
| Hoya de noche | 8.688 / 8.530 | 119,75 / 109,09 | 10,5 / 25 | 0 / 1 | 156 |
| Felo al atardecer | 7.680 / 7.549 | 119,75 / 108 | 10,4 / 16,67 | 0 / 0 | 130 |
| Hoya de noche, repetición | 8.679 / 8.677 | 119,75 / 120 | 10,4 / 8,34 | 0 / 0 | 0 |
| Felo de noche, repetición | 7.663 / 7.466 | 119,75 / 106 | 10,4 / 25 | 0 / 1 | 195 |

Hubo **tres intervalos de presentación mayores de 16,77 ms entre 61.315**. Dos escaparon al recuento por callbacks. En Hoya de noche, a los 0,786 s, el compositor registró 25 ms de separación aunque en ese primer segundo el mayor intervalo entre callbacks fue de 10,1 ms. En la repetición de Felo a los 0,145 s se registraron 25 ms con un máximo entre callbacks de 9,5 ms en ese segundo.

En la primera noche en Felo sí aparecieron los dos indicios. El intervalo de presentación de 33,33 ms empezó a los 39,188 s y el de callbacks de 23,4 ms a los 39,219 s. En la segunda noche, entre 39 y 41 s solo se llegó a 16,67 ms de presentación. En Hoya, entre los segundos 24 y 25, el máximo de presentación de las tres salidas fue de 16,67 ms. Los cuatro excesos entre callbacks al atardecer en Hoya, en los segundos 27 a 29, tampoco se tradujeron en separaciones superiores a 16,77 ms en las marcas del compositor.

Las ocho salidas mantuvieron 1920 × 1080 y no enlazaron programas al circular. Las dos travesías requieren una compilación con el controlador de la ruta. Las seis pruebas urbanas usaron la compilación ordinaria con [traza del compositor](ingenieria.md#instantes-de-presentación-del-compositor). La diferencia entre los dos relojes varió como máximo 0,095 ms entre el inicio y el fin de una traza. La presentación registrada en este equipo de 120 Hz no garantiza una imagen nueva en cada actualización del panel ni 60 FPS estables en otros equipos.

### Asignaciones de memoria y tiempo de dibujo en ambas direcciones

Se tomaron perfiles de asignaciones, tiempos de GPU y datos de presentación en procesos independientes. Para el [tramo corto de Doctor Juan Díaz Rodríguez](gc23-61.json) y las [salidas urbanas](pausas-61.json) se comparan los perfiles de [la GC-23](gc23-60.json) y de [las calles](pausas-60.json) con `index-B1g9x4Hh`. Para las [dos travesías completas](travesia-61.json) se usan los perfiles [`mem`, `memsouth`, `north` y `south`](travesia-59.json) de `index-QnTlIF-s`. Entre ambas travesías cambiaron también los cristales y la preparación de los neumáticos.

El muestreo de V8 estima bytes asignados por unidad de tiempo durante la ventana activa. El consumo residente puede variar de otra forma. Las dos columnas con pares dan primero el dato anterior y luego el actual.

| Zona | MB/s | Ventana actual en s | Recogidas menores | Pausa menor máxima en ms | Mayor intervalo al cerrar la sonda en ms |
|---|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer arranque | 122,756 / 91,928 | 7,306 | 31 / 24 | 1,076 | 42,3 |
| Doctor Juan Díaz, perfil reutilizado | 121,902 / 91,617 | 7,302 | 31 / 24 | 0,888 | 32,9 |
| Hoya de noche | 118,303 / 72,621 | 11,507 | 46 / 29 | 0,700 | 33,0 |
| GC-23, 649 m hacia el norte | 135,580 / 85,252 | 51,319 | 241 / 153 | 2,423 | 58,7 |
| GC-23, 628 m hacia el sur | 130,965 / 84,021 | 50,101 | 225 / 145 | 1,005 | 50,1 |

En las cinco ventanas, el mayor intervalo entre callbacks fue 10,4 ms y no hubo recogidas mayores. Los picos del cierre de la sonda quedaron fuera de esas ventanas. La **mayor pausa de recogida menor subió de 1,397 a 2,423 ms al norte** y de 0,625 a 0,700 ms en Hoya. En el primer inicio de Doctor Juan Díaz bajó de 1,958 a 1,076 ms. En Hoya las asignaciones estimadas bajaron un 38,6 %. Dentro de la muestra de 11,5 s, las funciones que escriben los uniformes de tres componentes y de un componente pasaron conjuntamente de 650 a 239 MB. Se comprobó su identidad leyendo las llamadas a `uniform3f` y `uniform1f` en las dos compilaciones de producción. El [estudio de las luces](#coste-de-las-luces-y-del-pasillo-al-fondo-del-escaparate) aísla el cambio en nueve vistas.

En los recorridos completos con temporizadores, la vista principal pasó de 8,566 a 8,518 ms de p95 de GPU hacia el norte y de 6,925 a 6,914 ms al sur. Los máximos bajaron de 17,686 a 15,857 ms en el norte y de 14,025 a 11,716 ms en el sur. Se registraron en los segundos 11 y 32, respectivamente. El p95 de CPU del renderizado pasó de 6,0 ms en ambos sentidos a 5,0 y 5,3 ms. En los sectores `290_72` y `290_69` la CPU llegó a 8,3 y 8,5 ms hacia el norte y a 5,2 y 11,8 ms hacia el sur. Ambas travesías tuvieron un máximo de 10,4 ms entre callbacks. El error lateral máximo respecto a la trayectoria del ensayo fue de 10,63 y 9,17 cm.

En los perfiles cortos se repitieron los temporizadores en otro proceso. Cada pareja da el primer resultado y su repetición. La CPU recoge todo el renderizado. Las consultas de GPU miden una muestra de las pasadas principales, pueden incorporar esperas y terminar en otra imagen. Los tiempos se solapan con el intervalo entre callbacks.

| Zona | p95 CPU en ms | p95 GPU en ms | Máximo GPU en ms | Segundo del máximo de GPU | Máximo entre callbacks en ms | Excesos de 16,77 ms |
|---|---:|---:|---:|---:|---:|---:|
| Doctor Juan Díaz, primer inicio | 5,3 / 5 | 8,256 / 8,181 | 12,848 / 12,036 | 8 / 13 | 10,4 / 10,5 | 0 / 0 |
| Doctor Juan Díaz, perfil reutilizado | 5 / 5 | 11,965 / 10,21 | 19,078 / 13,559 | 10 / 8 | 10,4 / 10,4 | 0 / 0 |
| Felo al atardecer | 6,1 / 6,1 | 11,955 / 9,547 | 24,921 / 17,922 | 61 / 50 | 25,2 / 25,1 | 1 / 2 |
| Hoya al atardecer | 5,3 / 5,4 | 13,984 / 13,36 | 25,578 / 31,951 | 26 / 29 | 16,6 / 10,5 | 0 / 0 |
| Felo de noche | 6,5 / 5,4 | 15,883 / 9,564 | 40,121 / 22,33 | 23 / 0 | 16,7 / 10,5 | 0 / 0 |

En el primer par de Doctor Juan Díaz, el p95 al reutilizar el perfil **subió de 8,112 a 11,965 ms** respecto a la versión anterior y se mantuvo por encima de 10 ms en el segundo par. En Felo de noche el p95 de la primera traza empeoró de 15,763 a 15,883 ms y volvió a bajar de 10 ms en la repetición. En el segundo 27 el máximo pasó de 50,351 y 8,518 ms en las dos trazas anteriores a 13,166 y 9,710 ms. A los 56 s se midieron 19,934 y 12,622 ms. La diferencia entre ejecuciones persiste.

En Felo al atardecer, a los 44 s, se midieron máximos de GPU de 14,822 y 12,768 ms. Los intervalos largos entre callbacks se desplazaron a los 55,84 s en la primera traza y a los 33,68 y 33,70 s en la segunda. En Hoya al atardecer, a los 24 s, los máximos de GPU fueron 20,330 y 15,596 ms. El pico de GPU de toda la segunda traza empeoró de 26,599 a 31,951 ms. Los datos no permiten asociar directamente los picos de GPU con los intervalos largos de la serie ordinaria. Esta comparación usa [compilaciones instrumentadas](ingenieria.md#medir-las-cargas-del-cuadro-y-el-mapa) para medir las pasadas.

## Coste de las luces y del pasillo al fondo del escaparate

[Datos de las nueve vistas a 1080p](luces-61.json) y [protocolo por cámara](ingenieria.md#parámetros-de-luz-por-cámara). En las 18 posiciones, las visitas a las estructuras de luz pasaron de 13.400 a 2.050 con las mismas llamadas de dibujo. En un dibujo adicional por vista se contrastaron 5.665 actualizaciones omitidas. En todos los casos los campos que usaba el programa coincidían con los de su primera visita a esa luz.

En catorce posiciones coincidieron todos los píxeles HDR. En la entrada sur cambiaron tres, en la fachada uno y en el pasillo de Guillermo 680 y 569. Al repetir sin cambiar de modo, las sumas de píxeles inestables fueron 3, 1, 1.395 y 1.149 respectivamente. Esta variación impide afirmar identidad de imagen en esas cuatro posiciones.

| Vista original con lluvia | Diferencia mediana de CPU en ms | Diferencia mediana de GPU en ms |
|---|---:|---:|
| Entrada sur, noche | −0,40 | +0,0056 |
| Felo, fachada de noche | −1,00 | +0,0114 |
| Felo, centro de noche | −0,80 | −0,0299 |
| Entrada de Hoya, noche | −0,15 | −0,0048 |
| Viviendas de Hoya, noche | −0,80 | −0,0059 |
| Pasillo de Guillermo, noche | −0,40 | +0,0323 |
| Felo, fachada al anochecer | −0,90 | +0,0251 |
| Felo, centro al anochecer | −0,80 | −0,0087 |
| Viviendas de Hoya, día | −0,70 | −0,0180 |

La comparación de [los fondos comerciales](palmas.md#altura-de-los-escaparates-en-las-dos-galerías-de-felo) se hizo aparte usando la [prueba del material](ingenieria.md#comparar-el-coste-de-los-escaparates-de-felo-monzón) con `d02dbff` de referencia sobre la geometría nueva. En 96 pares nocturnos con lluvia por cámara, la mediana de las diferencias de GPU fue de +0,0197 ms en `sliding`, +0,0324 ms en `doors` y −0,0048 ms en `mall`. Cambiaron 28.302, 8.147 y 581 píxeles HDR. La vista rasante `facade` quedó excluida al no mostrar diferencias. En `galeriaSur` se descartaron dos intentos por un píxel inestable en cada uno. Estos datos solo aíslan el material. La reducción medida al procesar luces se concentra en la CPU.

## Salida en marcha atrás de los dos rebajes de Guillermo

Se añadieron [384 maniobras](../tests/oblique-ramps.test.ts). El eje delantero empieza 66 cm dentro del rebaje y el trasero en la calzada. Se ensayan los doce turismos en ambos pasos, con inclinaciones de ±0,19 rad respecto a la perpendicular, un pasajero de 75 kg a izquierda o derecha y firme seco o con 3 mm de agua. La caja trabaja con asistencia, también en los manuales. La pendiente total depende de la calle y de la inclinación bajo cada rueda. Salir del rebaje puede exigir subir por el plano de la calle.

Se selecciona la marcha atrás y se mantiene el 60 % de freno el primer medio segundo. Luego el controlador intenta alcanzar 1,24 m/s. Se limita la petición de acelerador al 24 % o al 52 %. Al completar 1,16 m netos hacia atrás, descontando el avance involuntario, se aplica de nuevo el 60 % de freno. El ensayo dura 4,5 s a 120 Hz.

| Límite del acelerador | Llegaron y pararon | Con algún avance involuntario | Mayor avance acumulado | Velocidad máxima hacia atrás |
|---|---:|---:|---:|---:|
| 24 % | 136 de 192 | 40 | 40,95 mm | 1,791 m/s |
| 52 % | 192 de 192 | 16 | 0,78 mm | 1,882 m/s |

Con el primer límite, **56 maniobras no alcanzaron la distancia de frenado en el tiempo previsto**. La prueba conserva esos casos. En las 192 con el segundo límite, las dos huellas delanteras dejaron de tener más de la mitad de su superficie en la acera con una separación de 22 a 63 pasos. Ninguna trasera subió al rebaje. Las reacciones de las cuatro ruedas se mantuvieron entre 969 y 8.963 N. Los coches se detuvieron entre los pasos 228 y 441 y se quedaron quietos hasta el final. No hubo contacto con el borde alto en ninguna de las 384 maniobras. Los límites son entradas del ensayo. La calibración de par, pedal y pendientes reales sigue pendiente.

## Alta con los cambios de cristales y neumáticos

Se midió la [primera serie](alta-60.json) y la [repetición](alta-60b.json) de la compilación `index-B1g9x4Hh` en el mismo Apple M2 Max el 31 de diciembre de 2026. Se usó el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, 1920 × 1080, tráfico alto y lluvia inicial de 3 mm. El turismo de referencia circuló sin pasajeros adicionales. En la primera se recorrió la tabla de arriba abajo. En la segunda se empezó por Hoya al atardecer, Felo de noche, Felo al atardecer y Hoya de noche. Se terminó con Doctor Juan Díaz Rodríguez y Escaleritas, ambas con dos arranques. La última columna compara la [primera serie previa](alta-59c.json) y su [repetición](alta-59d.json) en los mismos órdenes.

Cada celda indica la primera serie y la repetición. Se cuentan los intervalos mayores de 16,77 ms. El peor segundo es la menor tasa observada en una ventana de un segundo.

| Salida | Media FPS | Peor segundo FPS | p99 en ms | Máximo en ms | Excesos | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120,01 / 120 | 119,75 / 119,76 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 2 / 0 |
| Escaleritas · repetición | 120 / 120 | 119,76 / 119,75 | 10,3 / 10,4 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 / 120,02 | 119,75 / 119,76 | 10,3 / 10,3 | 10,4 / 10,4 | 0 / 0 | 0 / 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,02 / 120 | 119,75 / 119,75 | 10,3 / 10,3 | 10,4 / 10,5 | 0 / 0 | 0 / 0 |
| Hoya del Enamorado · noche | 119,94 / 120 | 115,23 / 119,75 | 10,3 / 10,3 | 26,4 / 10,4 | 2 / 0 | 0 / 0 |
| Pintor Felo Monzón · noche | 119,98 / 120 | 118,72 / 119,75 | 10,3 / 10,3 | 17,1 / 10,4 | 1 / 0 | 127 / 0 |
| Hoya del Enamorado · atardecer | 119,96 / 120 | 117,8 / 119,75 | 10,3 / 10,4 | 18,2 / 10,4 | 1 / 0 | 422 / 0 |
| Pintor Felo Monzón · atardecer | 120 / 120 | 119,75 / 119,75 | 10,4 / 10,4 | 10,5 / 10,5 | 0 / 0 | 1 / 0 |

En la **primera serie**, durante 342,824 s se registraron 119,98 FPS de media y 115,23 en el peor segundo. De 41.131 intervalos, cuatro superaron 16,77 ms y ninguno pasó de 33,43 ms. El máximo fue de 26,4 ms.

En la **repetición**, durante 341,008 s se registraron 120 FPS de media y 119,75 en el peor segundo. Ninguno de los 40.921 intervalos pasó de 16,77 ms. El máximo fue de 10,5 ms.

Las dieciséis salidas conservaron la resolución y no hubo enlaces de programas WebGL después de iniciar la marcha.

En la primera serie, Hoya de noche registró dos intervalos seguidos de 23,6 y 26,4 ms a los 24,25 s. Hoya al atardecer tuvo otro de 18,2 ms a los 24,85 s y Felo de noche uno de 17,1 ms a los 40,43 s. La segunda serie pasó completa. La caída de 552 a cuatro excesos en el primer orden es una comparación entre ejecuciones. La versión anterior también pasó limpia en el otro orden. Aún no se ha aislado una causa única ni se han verificado 60 FPS sin tirones en todas las condiciones.

### Memoria y GPU en las salidas cortas

Las mediciones con trazas se hicieron en procesos distintos de las series anteriores. El muestreo de asignaciones de V8 estima bytes por unidad de tiempo durante la ventana activa. No equivale al crecimiento de memoria residente. Para comparar, se han tomado los [perfiles de Hoya y Felo](pausas-59.json) y los [de la GC-23](gc23-59.json) de `index-QnTlIF-s`, anteriores a la última corrección de suspensión.

| Zona | MB/s anteriores | MB/s ahora | Ventana en s | Recogidas menores | Recogidas mayores | Máximo dentro de la ventana en ms | Máximo durante el cierre en ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| [GC-23 primer arranque](gc23-60.json) | 141,2 | 122,8 | 7,309 | 31 | 0 | 10,4 | 42,5 |
| GC-23 repetición | 141,2 | 121,9 | 7,305 | 31 | 0 | 10,4 | 41,3 |
| [Hoya de noche](pausas-60.json) | 177,7 | 118,3 | 11,505 | 46 | 0 | 10,4 | 41,2 |

Los intervalos de cierre del perfil sí aparecen en los registros de diagnóstico. Se produjeron después de la ventana de muestreo. En Hoya habían sido 69 recogidas menores. La consulta `getParameters` ha salido de la lista de mayores asignadores. [Comparación de los cristales y las carcasas](ingenieria.md#cristales-y-ruedas-en-lluvia).

Los temporizadores de GPU miden la pasada principal en una parte de los fotogramas. Una consulta puede incluir esperas y terminar en otra imagen. Las cifras de GPU no se suman a la separación entre imágenes.

| Zona | p95 GPU en ms | Máximo GPU en ms | Segundo del pico | Intervalo máximo en ms | Intervalos > 16,77 ms |
|---|---:|---:|---:|---:|---:|
| GC-23 primer arranque | 9,355 | 14,296 | 11 | 10,4 | 0 |
| GC-23 repetición | 8,112 | 12,624 | 9 | 10,4 | 0 |
| Felo al atardecer | 12,805 | 25,790 | 57 | 10,4 | 0 |
| Hoya al atardecer | 14,511 | 26,909 | 54 | 10,4 | 0 |
| Felo de noche | 15,763 | 50,351 | 27 | 18,0 | 2 |
| Felo de noche, segunda traza | 9,501 | 20,397 | 39 | 15,3 | 0 |
| Hoya al atardecer, segunda traza | 13,302 | 26,599 | 41 | 10,4 | 0 |
| Felo al atardecer, segunda traza | 9,956 | 23,964 | 36 | 10,4 | 0 |

**Regresión en las dos trazas de Felo al atardecer** frente al p95 anterior de 9,193 ms. En la GC-23, los dos p95 anteriores eran de 10,715 y 8,492 ms. Son medidas de la salida de Doctor Juan Díaz Rodríguez. Queda por repetir la travesía completa.

En Felo de noche, la consulta máxima del segundo 27 bajó a 8,518 ms al repetir la prueba. Los dos intervalos largos de la primera traza, 18 y 17 ms, empezaron a los 1,29 y 34,73 s. En Hoya al atardecer la GPU llegó a 18,644 y 16,778 ms durante el segundo 24. Las dos trazas mantuvieron la separación entre imágenes por debajo de 10,5 ms. Queda por medir el tiempo de presentación y comparar el trabajo del tráfico y los reflejos en el mismo instante. Ninguna traza de GPU marcó consultas inválidas. Se omitió una muestra en la primera traza de Felo de noche y otra en la segunda de Hoya al atardecer.

## Frenada oblicua y retención en un rebaje

El cálculo que decidía si se quedaba parado el coche al soltar el freno suponía que cada rueda sostenía la mitad de la carga de su eje. La fuerza en marcha y la del freno ya usaban la carga de cada rueda por separado. Ahora las tres decisiones, incluida la de frenar al cambiar el signo de la velocidad, usan la reacción de la suspensión del mismo paso. La pendiente local bajo cada huella se añade una sola vez a la inclinación general.

El [ensayo de punto muerto](../tests/oblique-ramps.test.ts) coloca una rampa bajo una única rueda y un pasajero trasero de 75 kg a izquierda o derecha. Se eligió una pendiente próxima al umbral de retención del simulador, 0,13 m/s². Con el reparto simétrico resultaban 0,1299 m/s² y se inmovilizaban los 96 casos. Ahora, en el primer paso, los 48 con el pasajero del lado de la rampa se mueven cuesta abajo, con al menos 0,13179 m/s² de componente gravitatoria. Los otros 48 quedan quietos, con un máximo de 0,12801 m/s². Este ensayo comprueba la respuesta en el umbral del modelo. Falta calibrar el umbral con neumáticos y presiones reales.

En los dos rebajes de Guillermo se ensayaron los doce coches, ambos asientos traseros, dos ángulos de aproximación de ±0,19 rad y firme seco o con 3 mm de agua. La velocidad inicial era de 1,9 m/s. Se aplicó un 56 % de pedal en el paso 53 a 120 Hz. En las **192 frenadas** las ruedas delanteras superaron la mitad de su huella sobre el rebaje con 15 a 33 pasos de diferencia. Ninguna trasera subió al pavimento. El coche se detuvo entre los pasos 75 y 138 y permaneció inmóvil hasta el final de los 1,5 s. Se midieron de 397 a 9.313 N por rueda, sin intersección con el bordillo alto.

## Alta tras corregir la suspensión con carga

Se repitieron las dos series de ocho salidas en Alta del 31 de diciembre de 2026 con `index-ftYm2x1l` en el mismo M2 Max. Las pruebas de cadencia usan la berlina sin carga adicional. Se mantuvieron la resolución de 1920 × 1080, el tráfico alto y los 3 mm de agua. Ninguna de las dos series enlazó programas WebGL en marcha. Los tiempos de cada salida se conservan en la [primera serie](alta-59c.json) y la [repetición en el orden alternativo](alta-59d.json).

| Salida | Peor segundo FPS | Máximo | Intervalos > 16,77 ms | Peor segundo al repetir | Máximo al repetir | Excesos al repetir |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 116,80 | 24,4 ms | 2 | 119,75 | 10,5 ms | 0 |
| Escaleritas · repetición | 119,75 | 10,4 ms | 0 | 119,75 | 10,4 ms | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 119,75 | 10,4 ms | 0 | 119,76 | 10,4 ms | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,76 | 10,4 ms | 0 | 119,75 | 10,4 ms | 0 |
| Hoya del Enamorado · noche | 119,75 | 10,4 ms | 0 | 119,75 | 10,5 ms | 0 |
| Pintor Felo Monzón · noche | 95,68 | 25,1 ms | 127 | 119,26 | 11,3 ms | 0 |
| Hoya del Enamorado · atardecer | 69,81 | 29,1 ms | 422 | 119,75 | 10,4 ms | 0 |
| Pintor Felo Monzón · atardecer | 118,76 | 17,8 ms | 1 | 119,75 | 10,4 ms | 0 |

La primera serie **empeoró de 4 a 552 intervalos por encima de 16,77 ms** respecto a la [compilación anterior](alta-59.json). De sus 38.947 intervalos, ninguno pasó de 33,43 ms. Dio 114,41 FPS de media. Hoya al atardecer bajó a 98,39 FPS de media y 69,81 en su peor segundo, entre 11,225 y 12,242 s. El p95 fue de 16,8 ms y el p99 de 18,5 ms. En la salida inmediatamente anterior, Felo de noche, el peor segundo empezó a los 46,260 s. Las dos pausas de Escaleritas comenzaron a los 9,510 y 9,568 s.

En el [orden alternativo](alta-59b.json) se mantuvo el recuento en cero, con 41.082 intervalos, 120 FPS de media y 119,26 en el peor segundo. En conjunto se superó el umbral en **552 de 80.029 intervalos (0,69 %)**. La caída sigue pendiente de aislar. Las dos series usan la misma compilación y cambian tanto el orden de los recorridos como el momento de la prueba. Para separar causas hay que repetir las dos versiones en la misma secuencia y comparar el ritmo de presentación con el tiempo de GPU y las pausas de CPU.

### Apoyo con carga en un desnivel y frenada en diagonal

El control adicional encontró una sobreestimación de la fuerza vertical al pasar a la integración de la suspensión. La deformación inicial del neumático ya incorporaba la carga. Al convertir la respuesta radial en fuerza se volvía a aplicar la masa cargada en lugar de la masa de referencia que fija la rigidez. Se corrigió en `fb92361`. El par estimado en el volante también toma ahora la velocidad de cada rueda delantera con el centro de masa desplazado.

Se [compararon las 84 combinaciones de doce modelos y siete repartos](apoyo-59.json) con `c121db6`. Se midieron dos casos, aparecer ya sobre una plataforma de 23 mm y subir la superficie bajo el coche parado y esperar seis segundos. Las columnas en kg dan la suma de las reacciones dividida por 9,81 m/s². Las columnas en N miden el mayor error absoluto por rueda respecto al apoyo inicial sobre suelo plano.

| Berlina | Masa | Al aparecer antes | Al aparecer ahora | A los 6 s antes | A los 6 s ahora |
|---|---:|---:|---:|---:|---:|
| Un pasajero atrás, izquierda o derecha | 1.615 kg | 1.695,35 kg | 1.615 kg | 1.695,35 kg | 1.615,00 kg |
| Plazas traseras y maletero | 1.765 kg | 2.040,11 kg | 1.765 kg | 2.040,11 kg | 1.765,00 kg |

En el conjunto de la flota, el peor error por rueda a los seis segundos bajó de 1.440,52 N a 0,0089 N. En [96 frenadas de prueba](../tests/load-practice.test.ts) se cruzó en diagonal una franja elevada de adoquines con 3 mm de agua a partir de 8,5 m/s. Se verificó el balance de impulso vertical de cada rueda y la masa suspendida a 120 Hz, en dos orientaciones y con cuatro repartos por modelo. La superficie es sintética y queda pendiente la comparación con datos físicos de la calle. Las 84 frenadas de referencia y las 24 del pasajero lateral en Guillermo mantuvieron todos los resultados registrados.

## Alta con las fachadas de Guillermo y Felo y la carga lateral

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-59.json) `index-QnTlIF-s` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. Se midió con el coche de referencia sin carga adicional. La última columna compara los [resultados previos](alta-58.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Escaleritas · repetición | 120 | 119,75 | 10,4 ms | 10,5 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,01 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,01 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Hoya del Enamorado · noche | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Pintor Felo Monzón · noche | 120,01 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Hoya del Enamorado · atardecer | 119,92 | 117,76 | 10,3 ms | 17,6 ms | 4 | 0 |
| Pintor Felo Monzón · atardecer | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |

En 340,289 s se registraron **119,99 FPS de media y 117,76 en el peor segundo**. De 40.830 intervalos, cuatro (0,01 %) superaron 16,77 ms y ninguno pasó de 33,43 ms. El intervalo máximo fue de 17,6 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

La primera serie empeoró respecto a la [anterior](alta-58.json), de cero intervalos por encima de 16,77 ms a cuatro. Todos aparecieron en Hoya al atardecer, a los 23,000, 24,990, 31,065 y 31,467 s, con duraciones de 16,9, 17,6, 17,3 y 17,0 ms respectivamente. La cámara y el perfil fueron los de la prueba habitual.

En la [segunda serie](alta-59b.json) se empezó por Hoya al atardecer. Siguieron Felo de noche, Felo al atardecer, Hoya de noche, Doctor Juan Díaz hacia el norte y Escaleritas hacia el sur. Con ese orden hubo 120 FPS de media, 119,74 en el peor segundo y un máximo de 10,5 ms. Ninguno de sus 41.003 intervalos superó el umbral. La [referencia con ese orden](alta-58b.json) había dado tres excesos.

Sumando las dos series, **4 de 81.833 intervalos superaron 16,77 ms**, frente a 3 de 82.167 en la versión anterior. El máximo bajó de 26,5 a 17,6 ms. Las ocho salidas de la GC-23 y las cuatro de Felo quedaron dentro del presupuesto en esta máquina. Este resultado aún deja sin verificar la continuidad a 60 FPS en otros equipos y en sesiones largas.

### Pausas en Hoya y Pintor Felo con lluvia

Se volvieron a medir [Hoya de noche y Felo al atardecer](pausas-59.json) alrededor de los excesos de la [revisión anterior](pausas-58.json). Entre los segundos 44,5 y 56 de Hoya se registraron 1.380 intervalos dentro del presupuesto. En torno al segundo 54, el máximo fue 10,4 ms, con hasta 7,74 ms de JavaScript y una pausa menor máxima de 0,622 ms. En la traza de memoria completa, las recolecciones menores bajaron de 82 a 69 y la más larga pasó de 0,745 a 0,752 ms. El intervalo de 41,4 ms a los 56,959 s coincidió con la recogida del perfil de asignaciones. En Felo, el máximo entre fotogramas fue 10,5 ms. El p95 de GPU de la vista principal pasó de 9,209 a 9,193 ms y el máximo de 18,815 a 18,456 ms.

En [dos repeticiones adicionales de Hoya al atardecer](hoya-59.json), la salida ordinaria dio un máximo de 10,4 ms. Con temporizadores de GPU, el máximo entre fotogramas fue 23,5 ms a los 10,277 s. El intervalo de dibujo más largo de ese segundo pasó 2,9 ms dentro y 19,7 ms fuera de las funciones de renderizado. En los segundos 22 a 25 y 30 a 32 el p95 de GPU de la vista principal osciló entre 11,093 y 14,527 ms. El pico de GPU de la ruta fue de 25,549 ms en el segundo 43. El trabajo de GPU es asíncrono. Ninguna de las dos salidas reprodujo los cuatro excesos a los 23, 25 y 31 s, por lo que su origen sigue abierto.

### Asignaciones en el primer tramo de la GC-23

En el sentido norte se midieron [dos salidas con la sonda de memoria y dos con temporizadores de GPU](gc23-59.json). La [referencia](gc23-58.json) es el apartado `final` de la versión anterior. Los tiempos de la primera salida y la del mismo perfil al volver a abrir se indican por separado.

| Medida | Primer inicio anterior | Primer inicio actual | Repetición anterior | Repetición actual |
|---|---:|---:|---:|---:|
| Asignaciones estimadas en MB/s | 168,5 | 141,2 | 172,9 | 141,2 |
| Recolecciones menores | 43 | 35 | 43 | 35 |
| Pausa menor máxima | 0,892 ms | 2,053 ms | 0,899 ms | 0,935 ms |
| p95 de GPU de la vista principal | 8,233 ms | 10,715 ms | 11,007 ms | 8,492 ms |

La estimación de asignaciones por segundo bajó un 16,2 % y un 18,3 %. Es una estimación a partir del muestreo de V8 y la duración de la ventana de unos 7,3 s. Incluye la actividad mientras se recupera la traza y es distinta de la memoria residente. Las pausas menores máximas empeoraron en ambos perfiles. El tiempo de GPU empeoró al empezar y mejoró al repetir. En ambas pruebas de GPU el intervalo máximo de pantalla fue 10,4 ms. En las de memoria, los máximos de 41,9 y 42,9 ms quedaron por completo en la operación de parada y recuperación del perfil de asignaciones.

### Recogida del perfil de memoria en la GC-23

Se hicieron [seis travesías completas](travesia-59.json) con los dos pasos inferiores, de noche y con lluvia. En las cuatro de memoria se [alternó el orden de cierre de las sondas](ingenieria.md#recorrer-ambos-pasos-inferiores-sin-reiniciar). La ventana de muestreo termina antes de pedir la devolución de los datos. El registro continuo sigue durante toda la recogida. Las dos últimas columnas describen el mayor intervalo de ese registro y cuánto coincide con la petición `HeapProfiler.stopSampling`.

| Sentido y primera sonda que se cierra | Intervalos de la ventana | Máximo de la ventana | Recolecciones menores / mayores | Inicio del pico | Duración | Coincidencia |
|---|---:|---:|---:|---:|---:|---:|
| Norte · traza | 6.161 | 10,4 ms | 241 / 0 | 55,717 s | 66,4 ms | 66,4 ms |
| Norte · asignaciones | 6.164 | 10,4 ms | 242 / 1 | 51,732 s | 68,0 ms | 68,0 ms |
| Sur · traza | 6.010 | 10,5 ms | 225 / 0 | 54,309 s | 66,3 ms | 66,3 ms |
| Sur · asignaciones | 6.011 | 10,5 ms | 225 / 1 | 50,425 s | 59,9 ms | 58,7 ms |

Al adelantar la recuperación del perfil, el pico se adelantó 3,99 s hacia el norte y 3,88 s hacia el sur. En esas dos salidas apareció también un segundo intervalo de 16,9 y 16,8 ms respectivamente dentro de la misma petición. Los 24.346 intervalos de las ventanas previas quedaron por debajo del umbral. Esta coincidencia en ambos sentidos orienta la investigación de la [pausa anterior de 68,7 ms](#travesía-de-la-gc-23-con-ambos-pasos-inferiores). Aquella prueba carecía de las marcas de cierre necesarias para atribuirla. Se mantienen los registros completos y las pruebas con sondas se cuentan aparte de las dos series ordinarias.

En las dos travesías con temporizadores de GPU se recorrieron 649 m hacia el norte y 628 m hacia el sur sin contactos. En ambas hubo 120 FPS de media, 119,75 en el peor segundo y 10,4 ms de intervalo máximo. Hacia el norte, el p95 de GPU de la vista principal bajó de 8,627 a 8,566 ms y el máximo **empeoró de 15,721 a 17,686 ms**. Hacia el sur el p95 bajó de 8,418 a 6,925 ms y el máximo de 17,390 a 14,025 ms.

### Pasajero trasero en la curva del aparcamiento de Guillermo

Se añadieron [24 frenadas con un pasajero de 75 kg](pasajeros-59.json) a las [84 de referencia](carga-57.json), cuyos resultados no variaron. En el acceso al segundo paso de Guillermo Santana Rivero se compararon las dos plazas traseras a 1,65, 1,90 y 2,20 m/s, con desplazamientos iniciales de 30 cm a cada lado, en seco y con 3 mm de lluvia. El disparo de la reacción se midió en el mismo punto de la carrocería. Se buscó a pasos de 1/120 s el primer retraso con el que el frontal rebasa la marca, aplicando un 57 % de pedal.

Al cambiar de lado al pasajero, el umbral varió entre −1 y +2 pasos. En tres parejas quedó en el mismo paso. En la detección, el cambio de la plaza derecha a la izquierda aumentó de media 168 N la carga delantera izquierda y 174,5 N la trasera izquierda. Las variaciones pequeñas de posición y giro de una trayectoria a otra afectan también a la carga instantánea.

En reposo la berlina de 1.615 kg desplaza el centro de masa 17,18 mm hacia el ocupante. La carrocería baja 6,19 mm en el centro y se inclina 0,162°. Los ensayos de las doce carrocerías verifican los momentos estáticos y la simetría al invertir el lado ocupado, el giro y la rueda que pasa por un resalto. En Chrome se probaron las dos plazas en el [garaje](uso.md#conducir-con-pasajeros-o-equipaje) y la derecha al exportar, reproducir y reanudar una incidencia con lluvia en Hoya. Son valores del simulador pendientes de ensayo en pista.

### Perfil de las calles, horizonte solar y rodadas de lluvia

La consulta de altura evita construir una función nueva en cada posición de la calle. La proyección de las rodadas recorre directamente el mapa de celdas y usa la clave de la pareja de alturas al pasar bajo un puente. En el contraste con `f58a744` coincidieron byte por byte 233.784 alturas y los mapas de agua de 16 lecturas con 51.771 celdas escritas, en uno y dos niveles.

De noche la vista omite el barrido del terreno cuando el borde superior del sol queda por debajo de la tangente geométrica del mar. Si se consulta la altura o la distancia de la cresta, se calcula desde la posición guardada. La prueba contrasta 40 combinaciones de altura del observador y del sol con el barrido completo.

### Orden de dibujo de la ciudad

Se descartó una [prueba de agrupación de materiales](orden-59.json) por clave de programa en las mallas Lambert. Se compararon 96 parejas de la vista HDR en cada una de seis cámaras a 1080p con lluvia nocturna. Aunque hubo menos cambios de programa, la mediana de la diferencia subió 0,268 ms en las puertas sur y 0,408 ms en la perspectiva de Felo. En la curva de Guillermo bajó 0,090 ms pero cambiaron 685 píxeles. La versión publicada mantiene el orden de dibujo. Estas cifras corresponden al prototipo descartado.

## Alta con los vehículos estacionados y la suspensión revisada

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-58.json) `index-Cae8tytu` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. El coche se probó sin carga adicional. La última columna compara los [resultados previos](alta-57.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120,01 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Escaleritas · repetición | 119,99 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,04 | 119,75 | 10,3 ms | 10,4 ms | 0 | 13 |
| Doctor Juan Díaz Rodríguez · repetición | 119,99 | 119,76 | 10,3 ms | 10,4 ms | 0 | 1 |
| Hoya del Enamorado · noche | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 2 |
| Pintor Felo Monzón · noche | 120,03 | 119,63 | 10,4 ms | 15 ms | 0 | 0 |
| Hoya del Enamorado · atardecer | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Pintor Felo Monzón · atardecer | 120 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |

En 342,264 s se registraron **120,01 FPS de media y 119,63 en el peor segundo**. Ninguno de los 41.074 intervalos superó 16,77 ms. El máximo fue de 15 ms en Felo de noche. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

La primera serie pasó de 16 intervalos por encima de 16,77 ms a cero. [Al cambiar el orden de las salidas](alta-58b.json) la media fue 119,98 FPS y el peor segundo 115,77 FPS en 41.093 intervalos. Se mantuvo la resolución y tampoco hubo nuevos enlaces de programas WebGL. Se empezó en Hoya al atardecer y se continuó por Felo de noche, Felo al atardecer, Hoya de noche, Doctor Juan Díaz hacia el norte y Escaleritas hacia el sur.

Esta segunda serie empeoró respecto a la [anterior en el mismo orden](alta-57b.json), de cero intervalos por encima de 16,77 ms a tres. En Hoya de noche se encadenaron dos de 23,5 y 26,5 ms desde el segundo 53,852. En Felo al atardecer hubo uno de 22,9 ms en el segundo 34,209. En el conjunto de las dos series fueron **3 de 82.167**, frente a 16 de 81.813 en la versión anterior. El intervalo más largo aumentó de 18,6 a 26,5 ms. Los ocho arranques de la GC-23 quedaron dentro del presupuesto. Siguen pendientes la regularidad de las dos calles y las sesiones largas en otros equipos.

En las [repeticiones instrumentadas de los tramos con picos](pausas-58.json), las dos pausas de Hoya y la de Felo no volvieron a aparecer en los mismos instantes. En Hoya se registraron 120 intervalos entre los segundos 53,5 y 54,5. El máximo de imagen fue 10,4 ms y la ocupación máxima por recolección fue 0,694 ms. Hubo un intervalo posterior de 41,6 ms en el segundo 56,992, tras terminar el muestreo. En Felo, las 30 muestras de GPU de la vista principal en el segundo 34 tuvieron un p95 de 8,173 ms y un máximo de 8,274 ms. El máximo de esa pasada en todo el recorrido fue 18,815 ms. Estas trazas separadas no permiten asignar una causa a los tres intervalos de la segunda serie.

### Asignaciones de memoria al arrancar en Doctor Juan Díaz

Se hicieron [dos mediciones por versión y por sonda](gc23-58.json) en Alta, con lluvia y tráfico alto. Son los primeros 66–67 m hacia el norte. En el recorrido corto el vehículo permaneció en `290_73`. Las columnas de memoria proceden de una sesión y el p95 de GPU de otra. Cada pareja muestra el primer inicio y la repetición con el mismo perfil.

| Versión | Asignación estimada en MB/s | Recolecciones menores | Pausa menor máxima en ms | p95 GPU de la vista principal en ms |
|---|---:|---:|---:|---:|
| Anterior, `3aff136` | 210,2 / 216,1 | 52 / 53 | 0,787 / 0,908 | 12,362 / 7,983 |
| Consulta local, contactos y perfil, `d76e840` | 168,8 / 167,5 | 41 / 42 | 1,189 / 0,912 | 9,350 / 11,302 |
| Con suspensión y acera, `2f09514` | 168,5 / 172,9 | 43 / 43 | 0,892 / 0,899 | 8,233 / 11,007 |

La sonda de V8 muestreó cada 128 KiB durante unos 7,3 s a partir del segundo 7,5. El volumen estimado de asignaciones por segundo bajó en torno al 20 % en ambos inicios. La medición incluye objetos que se liberan enseguida y no indica una reducción equivalente de RAM. No hubo recolecciones mayores. La pausa menor máxima del primer inicio fue más larga que antes. La pasada principal de GPU mejoró en el primer inicio y empeoró 3,024 ms en el p95 de la repetición. Con dos inicios por versión aún hay incertidumbre sobre estas diferencias.

En las seis trazas de memoria hubo intervalos de 41,2 a 50,2 ms alrededor del segundo 15,4, después de terminar la ventana de muestreo. El máximo de la repetición subió de 41,5 a 50,1 ms. Las seis pruebas separadas con temporizadores de GPU tuvieron un intervalo máximo de 10,4 ms. Las pruebas instrumentadas quedan fuera de las series de conducción ordinaria.

### Travesía de la GC-23 con ambos pasos inferiores

En una [compilación temporal con el controlador de carril](travesia-58.json) se mantuvieron lluvia, tráfico alto y Alta a 1920 × 1080. En las dos travesías con temporizadores de GPU, el coche cruzó ambos pasos, terminó detenido y no tuvo contactos. En dirección norte recorrió 649 m y en dirección sur 628 m. Los máximos de error lateral respecto a la trayectoria del controlador fueron 10,6 y 9,2 cm respectivamente. Se trata de la geometría del simulador.

| Sentido | Intervalos | Media FPS | Peor segundo FPS | Intervalo máximo | p95 GPU principal | Máximo GPU principal |
|---|---:|---:|---:|---:|---:|---:|
| Norte | 6.455 | 120 | 119,75 | 10,5 ms | 8,627 ms | 15,721 ms |
| Sur | 6.462 | 120 | 119,75 | 10,4 ms | 8,418 ms | 17,390 ms |

La pasada de GPU se ejecuta de forma asíncrona. Al sur una muestra de esa pasada rebasó los 16,77 ms aunque ningún intervalo del navegador lo hizo. Ambas cifras importan para estudiar el margen de rendimiento.

En otra travesía al norte, la [sonda de memoria por imagen](ingenieria.md#recorrer-ambos-pasos-inferiores-sin-reiniciar) cubrió 6.159 intervalos completos. Hubo 287 recolecciones menores y ninguna mayor. Entre los segundos 8,3 y 12,7 se midieron 527 intervalos, con un máximo de 10,4 ms. El coche entró en `290_72` sobre el segundo 8,53 y en `290_69` sobre el 43,79. Los máximos de tiempo dentro de llamadas de JavaScript fueron 8,578 y 9,651 ms por intervalo en esos dos sectores. La recolección ocupó como máximo 0,865 y 0,823 ms por intervalo respectivamente.

Dentro de la ventana no hubo intervalos por encima de 16,77 ms. **Al contar toda la ejecución instrumentada sí hubo uno de 68,7 ms** al segundo 55,533, después del final del muestreo en el segundo 51,666. El registro no permite atribuir ese salto a una recolección. Queda por separar el coste de cerrar y recuperar el perfil del de otros trabajos al detenerse. Ninguna de estas tres travesías se cuenta entre las dieciséis salidas ordinarias.

### Carga y conducción desde el garaje

Se recorrieron los doce modelos en vacío y en [48 configuraciones con carga](garaje-58.json). En la berlina de 1.540 kg, con 150 kg en la segunda fila corresponden 898,82 kg al eje trasero. Al trasladar esos 150 kg al maletero se pasa a 950,93 kg sobre el mismo eje. La masa total se mantiene en 1.690 kg. Con dos pasajeros y otros 75 kg en el maletero, el centro de la carrocería baja 18,24 mm y el morro sube 0,00907 rad respecto al plano de apoyo.

En Chrome se probó el [selector de carga](uso.md#conducir-con-pasajeros-o-equipaje) en 1360 × 808 y 390 × 780. Se cambió de coche y se recargó la página. Después de salir con lluvia en Hoya, el informe de cinturón, el JSON descargado, la reproducción exterior, el reintento y la repetición conservaron el perfil de 1.765 kg. También se ensayó la restauración de muestras antiguas y de una suspensión en movimiento. Los datos de las [84 frenadas con giro](carga-57.json) coincidieron con los anteriores. El ensayo comprueba la continuidad de la simulación. Aún faltan mediciones de vehículos reales.

### Corrección del coste de los escaparates de Felo

La [comparación de las baldas y los zócalos](#coste-de-las-baldas-y-los-zócalos-de-felo) incluía el coste de cambiar el orden de dibujo. Al clonar el material, Three le asignaba un identificador nuevo y dibujaba la referencia después de otros objetos opacos. Con **el mismo código de sombreado y cero píxeles distintos**, la prueba anterior producía diferencias de −0,3310 ms en el acceso sur, +0,0553 ms en la fachada y +0,1693 ms en la panorámica. Se repitió el control con la referencia en la misma posición de la lista de dibujo.

| Vista | Código idéntico con orden corregido | Serie 1 | Serie 2 | Serie 3 |
|---|---:|---:|---:|---:|
| Acceso sur | +0,0004 ms | +0,0046 ms | −0,0025 ms | +0,0120 ms |
| Fachada en perspectiva | +0,0277 ms | +0,0066 ms | −0,0189 ms | +0,0150 ms |
| Vista general | −0,0142 ms | −0,0243 ms | −0,0197 ms | +0,0540 ms |

Las [nueve series corregidas](galerias-58.json) comparan el material publicado en `3aff136` con `9c20a89` en la misma escena. Se usaron 96 parejas por serie en Chrome, vista HDR a 1080p con lluvia nocturna y sombras ya calculadas. Las medianas de las diferencias cambian de signo en los tres encuadres. Se retira la atribución del ahorro del acceso sur y la regresión de la panorámica al material. El p95 de la vista general todavía varió entre −2,64 y +0,50 ms respecto a la referencia.

Se descartaron dos lecturas del control idéntico y ocho de la comparación histórica por variación de uno o dos píxeles entre imágenes del mismo material. Siete de estas últimas eran del acceso sur. El fichero conserva coordenadas y valores HDR de las lecturas rechazadas en la comparación histórica. Las tres propuestas de optimización ensayadas con el orden anterior se descartaron. El sombreado publicado se mantiene.

## Alta con el nuevo reparto de reflejos en marcha lenta

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-57.json) `index-CkpylxZ2` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-56.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Escaleritas · repetición | 120 | 119,75 | 10,3 ms | 10,5 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 116,69 | 106,22 | 16,7 ms | 18,6 ms | 13 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,7 | 116,77 | 10,3 ms | 16,9 ms | 1 | 0 |
| Hoya del Enamorado · noche | 119,9 | 113,82 | 10,3 ms | 17,2 ms | 2 | 1 |
| Pintor Felo Monzón · noche | 119,99 | 119,28 | 10,4 ms | 10,9 ms | 0 | 0 |
| Hoya del Enamorado · atardecer | 120 | 119,74 | 10,3 ms | 10,4 ms | 0 | 0 |
| Pintor Felo Monzón · atardecer | 120,01 | 119,27 | 10,4 ms | 11 ms | 0 | 0 |

En 341,365 s se registraron **119,83 FPS de media y 106,22 en el peor segundo**. De 40.907 intervalos, 16 (0,039 %) superaron 16,77 ms y ninguno superó 33,43 ms. El intervalo máximo fue de 18,6 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

### Cambio de orden y memoria de la GC-23

La primera serie empeoró respecto a la anterior, de un exceso a 16. Hubo 13 en la primera salida de Doctor Juan Díaz Rodríguez, uno al repetirla y dos en Hoya de noche. El peor segundo de Doctor Juan Díaz comenzó a los 8,316 s y el mayor intervalo apareció a los 11,548 s. En Hoya se registraron 17,0 y 17,2 ms a los 5,469 y 6,085 s.

Al [cambiar el orden](alta-57b.json) se inició primero Hoya al atardecer, seguida de Felo de noche, Felo al atardecer, Hoya de noche, Doctor Juan Díaz y Escaleritas. Se mantuvieron el mismo ejecutable, la resolución y las condiciones de tráfico y lluvia. En los 40.906 intervalos de esta segunda serie hubo **120 FPS de media, 118,76 en el peor segundo y ningún intervalo superior a 16,77 ms**. El mayor fue de 14,7 ms en Hoya de noche a los 62,025 s. La [serie anterior en ese orden](alta-56b.json) había dado 407 excesos de 39.945.

En las dieciséis salidas se observaron **16 excesos de 81.813 intervalos** (0,020 %). En la revisión anterior se registraron 408 de 81.159 (0,503 %). Se superaron los 60 FPS en todos los segundos medidos. Sigue sin cumplirse el objetivo de mantener cada intervalo dentro del presupuesto en ambas series. Las diferencias de orden y el carácter variable de las pausas impiden atribuir al cambio de reflejos toda la variación.

Se analizaron [64 ventanas de Doctor Juan Díaz Rodríguez](gc23-memoria-57.json) a partir de las dos últimas revisiones y los dos órdenes. En el primer inicio de la serie con 13 excesos, las ventanas 4 a 7 registraron máximos de 17,5, 18,2, 18,6 y 17,5 ms. En la repetición al final de las salidas urbanas las mismas ventanas del perfil nuevo tuvieron un máximo de 10,4 ms. En la ventana 6 la memoria residente de la pestaña fue de 2.450 y 2.447 MiB respectivamente, y la del proceso de GPU fue de 1.029 y 1.033 MiB. La diferencia de cadencia aparece con niveles de memoria similares. Estas lecturas de fin de ventana no identifican una causa ni miden la memoria de vídeo.

### Intervalos de pantalla y pasos de física

Se observó una regresión durante el primer ensayo de la sonda lenta en Felo al atardecer. Con el margen de 0,5 ms de la versión publicada, de 7.738 intervalos hubo 810 sin avance de física y otros 810 con dos pasos. La cadencia media ocultaba el salto. En 77 de las 91 imágenes en las que coincidieron el reflejo del firme y la sonda se ejecutaron dos pasos.

Al [reproducir diez trazas](reflejos-57.json) con las mismas marcas del navegador y el [nuevo margen](ingenieria.md#reflejos-al-maniobrar-y-cadencia-a-120-hz), se conservaron los 57.573 pasos de integración en 57.539 intervalos.

| Medida | Margen de 0,5 ms | Margen de 2,25 ms para el segundo paso |
|---|---:|---:|
| Sin paso | 811 | 0 |
| Con un paso | 55.883 | 57.505 |
| Con dos pasos | 845 | 34 |
| Pasos distintos de uno entre 40.040 intervalos a 120 Hz ±0,5 ms | 14 | 0 |

Las diez trazas incluyen seis salidas de la revisión anterior, dos recorridos con consultas de GPU y dos del primer ensayo. En la repetición calculada, los 7.738 intervalos de Felo avanzaron un paso cada uno. El saldo máximo de esa traza fue de 9,817 ms y el del conjunto de 10,583 ms. Se conserva el tiempo acumulado y el integrador sigue a 120 Hz. El coste posible es hasta 1,75 ms adicionales de retraso para presentar el siguiente paso. No se midió la latencia física de la pantalla.

En los dos recorridos finales de Electron con registro del reloj, en Felo se midieron 7.804 avances simples y uno doble. En Hoya los 8.772 avances fueron simples. Ninguno repitió postura por falta de un paso de integración.

### Reflejos al maniobrar con tráfico y lluvia

Se midieron por separado las vistas auxiliares y la GPU, con una consulta por cada cuatro dibujos de cada tipo. Se compara la revisión `9c20a89` con `f46f4c6` en los [perfiles de ejecución](reflejos-57.json). Los dos recorridos incluyen también los cambios en el material de los edificios, las aceras y las copas. Los p95 están en ms. El de CPU recoge el tiempo transcurrido en el renderizado y el de GPU incluye posibles esperas en la cola de trabajo.

| Recorrido | Imágenes | Con dos o más vistas auxiliares | Sonda y firme juntos | Caras de la sonda | p95 CPU total | p95 GPU principal | p95 GPU firme |
|---|---:|---:|---:|---:|---:|---:|---:|
| Felo al atardecer, anterior | 7.765 | 1.770 | 15 | 3.613 | 7,8 | 10,289 | 5,128 |
| Felo al atardecer, actual | 7.806 | 54 | 16 | 1.895 | 7,4 | 13,068 | 5,308 |
| Hoya de noche, anterior | 8.798 | 1.286 | 22 | 4.045 | 7,2 | 13,600 | 7,079 |
| Hoya de noche, actual | 8.773 | 668 | 20 | 2.113 | 6,7 | 15,019 | 6,550 |

Hubo menos coincidencias con los espejos. Las coincidencias entre sonda y firme pasaron de 37 a 36. La mejora del p95 de CPU vino acompañada de una **subida del p95 de GPU de la vista principal en ambos recorridos**. En Felo, entre 35 y 56 s, el mayor p95 por segundo pasó de 13,335 a 21,946 ms. En Hoya, entre 13 y 26 s, de 16,666 a 19,729 ms. Un ensayo intermedio con `02ab0bd` registró un máximo de GPU de 78,108 ms en la vista principal de Felo. En el ensayo final bajó a 22,897 ms. Estas consultas no miden el intervalo entre imágenes que usa la tabla de las dieciséis salidas.

La [prueba de cámaras](../tests/fitting.test.ts) comprueba el cambio de sentido, la entrada y salida de túnel y la recuperación del desfase entre reflejos al cambiar la pendiente. A 120 Hz constantes, en cuatro segundos con velocidad de 1,3 o −1,6 m/s no coincidieron dos vistas auxiliares. A 4 m/s coincidieron en 60 imágenes. Con pausas o una frecuencia de 60 Hz se siguen solapando tareas.

### Coste de las baldas y los zócalos de Felo

**Corrección posterior.** La copia del material cambiaba de lugar en la lista de opacos. Para evaluar el coste, usar la [comparación con el orden corregido](#corrección-del-coste-de-los-escaparates-de-felo). Se conservan aquí las mediciones originales para que sea posible reproducir el sesgo.

La [comparación de materiales](galerias-57.json) muestra una reducción de unos 0,33 ms en el acceso sur y dos regresiones en vistas más abiertas. En cada fila se hicieron tres series de 96 parejas en Chrome, en Alta a 1920 × 1080, de noche y con lluvia. Los números son las medianas de la resta del tiempo de GPU con el material de `9c20a89` al tiempo con el de `f46f4c6`. La composición de [la calle y las copas](palmas.md#copas-de-los-árboles-de-felo-y-pavimento-de-hoya) fue la misma para cada pareja.

| Cámara fija | Píxeles HDR distintos | Serie 1 | Serie 2 | Serie 3 |
|---|---:|---:|---:|---:|
| Acceso sur | 4.962 | −0,3317 ms | −0,3222 ms | −0,3300 ms |
| Fachada en perspectiva | 268 | +0,0896 ms | +0,0879 ms | +0,1020 ms |
| Conjunto del centro comercial | 325–328 | +0,1943 ms | +0,1809 ms | +0,1984 ms |

El p95 del acceso sur bajó en las tres series, entre 0,24 y 1,10 ms. En la vista general subió hasta 1,38 ms en la primera serie. Los tiempos incluyen la vista HDR principal con sombras fijas. Falta aislar la divergencia entre píxeles de baldas contiguas y el coste de los rótulos en planos lejanos.

El [control de repetibilidad](ingenieria.md#comparar-el-coste-de-los-escaparates-de-felo-monzón) rechazó antes de cronometrar una lectura por cámara, con dos, uno y un píxel inestables, respectivamente. Se conservó el registro de los tres descartes. En las nueve series admitidas, las dos lecturas del material actual coincidieron píxel a píxel. En la exploración previa se descartó la vista de puertas correderas por quedar sin cambios visibles y se detectaron pequeñas variaciones al repetir los dibujos del suelo incluso con la versión anterior del pavimento. La causa de esas diferencias sigue pendiente.

### Pasajeros y maletero en la frenada de Guillermo

En Hoya del Enamorado se ensayaron [84 entradas al paso interior](carga-57.json) con la berlina de 1.540 kg. Se mantuvieron el desplazamiento inicial de ±30 cm, el giro, el pedal al 57 %, el firme seco o con 3 mm de agua y la detección en la marca de −8,60 m del [ensayo anterior](#velocidad-y-carga-al-frenar-en-guillermo). Al cambiar la carga se desplazó el centro de masa del vehículo. Se corrigieron tanto la posición inicial como la referencia de detección para mantener el mismo punto de la carrocería sobre ambas marcas.

| Carga adicional | Peso en el eje delantero | Desplazamiento del centro de masa hacia delante | 1,60 m/s | 1,85 m/s | 2,15 m/s |
|---|---:|---:|---:|---:|---:|
| Ninguna | 49,00 % | 0 mm | 0,933–0,950 | 0,750–0,758 | 0,583–0,600 |
| 75 kg centrados | 49,00 % | 0 mm | 0,933–0,950 | 0,742–0,750 | 0,575–0,583 |
| 225 kg centrados | 49,00 % | 0 mm | 0,917–0,942 | 0,733–0,742 | 0,558–0,567 |
| 150 kg delante | 50,77 % | +50 mm | 0,925–0,942 | 0,733–0,750 | 0,567–0,575 |
| 150 kg detrás | 46,82 % | −62 mm | 0,917–0,942 | 0,733–0,750 | 0,567–0,575 |
| 150 kg en maletero | 43,73 % | −150 mm | 0,917–0,942 | 0,733–0,750 | 0,567–0,575 |
| 150 kg detrás y 75 kg en maletero | 44,39 % | −131 mm | 0,917–0,933 | 0,733–0,742 | 0,558–0,567 |

Las tres últimas columnas expresan en segundos cuánto tiempo transcurrió sin frenar hasta la primera invasión de la línea a cada velocidad inicial. Se acotó el cambio de signo del margen delantero a un paso de 1/120 s. A 1,85 m/s, mover los 150 kg de las plazas delanteras al maletero redujo el porcentaje de carga delantera en 7,04 puntos, con el mismo intervalo de tiempos de invasión en la resolución del ensayo. El primer exceso cambió en uno de los 36 casos centrados respecto a la revisión anterior. Con 75 kg, a 2,15 m/s, en mojado y a −30 cm se pasó del paso 70 al 71.

El [modelo de carga](../core/payload.ts) suma las masas y sus momentos, corrige el reparto entre ejes y aplica el teorema de ejes paralelos a la inercia de guiñada. Conserva las ruedas, la masa no suspendida, la referencia de carga de los neumáticos y la capacidad térmica de los frenos. Se comprobó el apoyo estático de las 12 carrocerías. Las posiciones de los ocupantes y el equipaje son aproximaciones simétricas. Se usa en el banco de pruebas. Quedan pendientes el selector en la práctica, el descentrado lateral y la validación con mediciones reales.

## Alta con el nuevo reloj de física y las galerías de Felo

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-56.json) `index-DDo9QqqI` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-55.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,76 | 10,4 ms | 10,4 ms | 0 | 0 |
| Escaleritas · repetición | 120,01 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,02 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,99 | 119,75 | 10,3 ms | 10,5 ms | 0 | 0 |
| Hoya del Enamorado · noche | 119,98 | 117,81 | 10,3 ms | 26,9 ms | 1 | 0 |
| Pintor Felo Monzón · noche | 120 | 119,69 | 10,3 ms | 10,4 ms | 0 | 41 |
| Hoya del Enamorado · atardecer | 120 | 118,95 | 10,4 ms | 16,5 ms | 0 | 272 |
| Pintor Felo Monzón · atardecer | 120,01 | 119,28 | 10,4 ms | 10,8 ms | 0 | 0 |

En 343,452 s se registraron **120 FPS de media y 117,81 en el peor segundo**. Solo uno de los 41.214 intervalos (0,002 %) superó 16,77 ms. Ninguno superó 33,43 ms. El intervalo máximo fue de 26,9 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

La GC-23 en los dos sentidos, Felo en ambas condiciones y Hoya al atardecer cumplieron el presupuesto en esta tanda. En Hoya de noche hubo una regresión. El intervalo de 26,9 ms empezó a los 18,965 s y superó también el máximo de 26,3 ms de toda la serie anterior. En Hoya al atardecer se alcanzaron 16,5 ms a los 19,93 s, cerca del límite. **Sigue pendiente mantener todos los intervalos dentro del presupuesto de 60 FPS.**

La [segunda serie con el mismo código](alta-56b.json) dio **116,19 FPS de media y 84,35 en el peor segundo**. Hubo 407 excesos en 39.945 intervalos (1,019 %), ninguno superior a 33,43 ms. Se mantuvieron los 1920 × 1080 y no hubo enlaces de programas en marcha. Los recorridos se ejecutaron en el siguiente orden, a diferencia de la primera serie.

| Salida | Peor segundo FPS | Intervalos > 16,77 ms | Máximo |
|---|---:|---:|---:|
| Hoya al atardecer | 116,77 | 2 | 25,3 ms |
| Felo de noche | 118,77 | 0 | 12,1 ms |
| Felo al atardecer | 96,40 | 130 | 18,7 ms |
| Hoya de noche | 84,35 | 275 | 26,6 ms |
| Doctor Juan Díaz Rodríguez, primer inicio y repetición | 119,68 | 0 | 10,4 ms |
| Escaleritas, primer inicio y repetición | 119,71 | 0 | 10,4 ms |

La caída en Hoya de noche volvió a concentrarse en la primera mitad, con el peor segundo a partir de los 14,831 s y el pico a los 25,024 s. En Felo al atardecer el peor segundo empezó a los 35,193 s y el intervalo máximo a los 54,812 s. Frente a la confirmación de la web anterior, con el mismo orden, los excesos subieron de 3 a 407. En las dos series de esta versión hubo **408 excesos en 81.159 intervalos**, frente a 316 en 81.170 en la anterior. La corrección del reloj redujo los saltos de la simulación con intervalos regulares. El coste gráfico y la variación de los intervalos largos siguen pendientes.

Como referencia de variabilidad, la serie de confirmación de `index-DLxBSIJp` empezó por Hoya al atardecer y terminó por la GC-23. Hubo tres excesos en 40.951 intervalos, frente a los 313 de la [serie original](alta-55.json) con el mismo código. Los tres se concentraron en Felo de noche entre los 60,02 y los 60,38 s, con un máximo de 22,9 ms. La media fue de 119,99 FPS y el peor segundo de 113,76 FPS. El orden, la temperatura y la carga del equipo pueden influir en estas cifras.

Se completaron la compilación, 1.108 pruebas de Node, cuatro de Python y la verificación de las divisiones del aparcamiento con `geo/guillermo_bays.py --check`. Vite mantiene el aviso por el tamaño de los módulos. En Chrome se comprobaron 14 vistas de los [escaparates de Felo y 18 de la curva de Guillermo](palmas.md#paseo-exterior-de-guillermo-y-escaparates-de-felo-monzón) con cinco sesiones sin errores de página ni de consola.

### Cadencia real y pasos de conducción

El navegador podía entregar imágenes a intervalos casi iguales mientras la simulación daba cero pasos en una y dos en la siguiente. La posición del coche se repetía y luego saltaba. El [reloj de conducción](ingenieria.md#cadencia-de-la-física-frente-a-la-del-navegador) permite retener un paso que acaba de vencer y conserva ese tiempo para el siguiente ciclo. Los neumáticos, el motor, la dirección y el tráfico siguen avanzando con sus intervalos originales.

Con las [seis trazas de referencia](reloj-56.json) de `55dde78` se reprodujeron los 24.415 pasos originales y su distribución imagen a imagen. Al ejecutar el reloj nuevo sobre las mismas marcas del navegador se conservaron los 24.415 pasos. El saldo máximo pendiente fue de 8,817 ms. En los 15.068 intervalos próximos a 120 Hz, los que tenían una cantidad de pasos distinta de uno bajaron de **2.534 a 22**. Los pares contiguos 0→2 o 2→0 pasaron de 978 a cero. La reproducción mantiene fijos los tiempos del navegador y permite aislar este efecto de las variaciones de carga.

| Escenario | Irregulares antes / intervalos próximos a 120 Hz | Al reproducir las mismas marcas | Nueva medición en Electron |
|---|---:|---:|---:|
| Hoya al atardecer | 1.159 / 5.022 | 9 / 5.022 | 0 / 6.222 |
| Felo de noche | 520 / 4.447 | 4 / 4.447 | 0 / 5.445 |
| Escaleritas, primer inicio | 0 / 1.648 | 0 / 1.648 | 0 / 1.769 |
| Escaleritas, repetición | 472 / 1.625 | 0 / 1.625 | 0 / 1.546 |
| Doctor Juan Díaz Rodríguez, primer inicio | 58 / 1.169 | 9 / 1.169 | 0 / 1.251 |
| Doctor Juan Díaz Rodríguez, repetición | 325 / 1.157 | 0 / 1.157 | 0 / 1.244 |

Se consideran próximos a 120 Hz los intervalos de 8,333 ± 0,5 ms. En las seis salidas independientes con `a5fd8f3`, anteriores al cambio visual, los 17.477 intervalos dentro de esa banda tuvieron un paso cada uno. Fuera de la banda hubo una imagen sin avance y 34 con dos pasos. Las coincidencias de sonda y reflejo del firme pasaron de 1.515 en 23.473 imágenes a 60 en 24.480. En la primera tanda 1.442 coincidencias se produjeron con dos pasos. Tres o más vistas auxiliares coincidieron 298 veces en la primera tanda y cinco en la segunda. Cambiaron también los intervalos del navegador. La correlación por sí sola no cuantifica un ahorro de GPU.

### Coste de GPU en movimiento en Hoya y Felo

Se repitieron los recorridos con `--trace-gpu`, antes y después de cambiar el reloj y los acabados exteriores. En [los perfiles](reloj-56.json) se mide una de cada cuatro llamadas de cada vista. Todas las cifras de tiempo de la tabla son milisegundos. La captura con consultas de GPU se hizo por separado de las de reloj y de las ocho salidas de producción.

| Recorrido | Mediana principal | p95 principal | p99 principal | Pico principal | p95 del reflejo del firme | p95 de CPU de todo el dibujo |
|---|---:|---:|---:|---:|---:|---:|
| Hoya al atardecer, anterior | 7,100 | 14,418 | 18,947 | 29,218 | 7,761 | 7,2 |
| Hoya al atardecer, actual | 7,379 | 14,728 | 20,790 | 24,710 | 6,073 | 7,0 |
| Felo de noche, anterior | 6,087 | 9,961 | 13,747 | 20,508 | 5,669 | 7,5 |
| Felo de noche, actual | 6,348 | 12,920 | 20,045 | 25,012 | 7,407 | 7,8 |

Empeoró el p95 de la vista principal en ambas calles. En Felo también subió el del reflejo del suelo, aunque bajaron los de la sonda de 6,140 a 5,282 ms y del espejo interior de 6,331 a 5,599 ms. En Hoya el p95 de la sonda subió de 6,082 a 6,748 ms. Las vistas se muestrean en imágenes diferentes y sus percentiles no se suman.

Se revisaron los segundos 18, 19, 40 y 41 de Hoya y 49, 54, 55 y 60 de Felo. En ninguna de esas ventanas la separación máxima entre comienzos de dibujo llegó a 11 ms en estas dos tandas. En Hoya el p95 de la vista principal en el segundo 18 subió de 14,875 a 21,111 ms. En Felo en el segundo 54, el dibujo más espaciado pasó de 6,2 a 10,1 ms dentro de la función de renderizado y de 4,3 a 0,8 ms fuera. En la nueva medición coincidieron la sonda y el espejo lateral en esa imagen. Falta reproducir los picos de la sesión sin instrumentación con la misma carga y las mismas cámaras.

### Coste de los escaparates a cámara fija

En Chrome, a 1920 × 1080 y con lluvia nocturna, se [alternó el material nuevo y el anterior](ingenieria.md#comparar-el-coste-de-los-escaparates-de-felo-monzón) en tres vistas de Felo. Cada celda da la mediana de 96 diferencias en milisegundos, calculadas como tiempo de la vista principal con el material nuevo menos el de la misma vista con el anterior. Se abrieron tres sesiones independientes. Los [resultados](galerias-56.json) incluyen la mediana y el p95 de cada tratamiento.

| Vista | Serie 1 | Serie 2 | Serie 3 | Píxeles HDR distintos |
|---|---:|---:|---:|---:|
| Galería desde la calle | +0,185 | +0,270 | +0,187 | 21.634 |
| Frente a las puertas correderas | −0,184 | −0,111 | −0,101 | 99.466 |
| Entrada sur | −0,452 | −0,304 | −0,309 | 82.770–82.778 |

El coste aumentó de forma consistente en la vista desde la calle. El p95 de esa vista pasó de 8,501 a 10,379 ms en la tercera serie. En los dos primeros planos bajó la mediana por pareja, aunque el p95 frente a las puertas correderas subió en dos de las tres series. Las posiciones y la proyección del cristal difieren de las del recorrido en movimiento. Queda por aislar el coste en la posición exacta del coche y en la vista reflejada del asfalto.

La primera prueba se descartó al detectar un píxel distinto entre dos lecturas del mismo material. Tras preparar los dos programas antes de leer, las nueve comparaciones dieron cero píxeles inestables. La prueba independiente del parabrisas frente al vidrio sin agua, ahora con el mismo temporizador, dio diferencias de +0,302, +0,139 y +0,079 ms en las tres sesiones. La carga de la máquina varió entre series.

### Velocidad y carga al frenar en Guillermo

Se ensayaron 36 aproximaciones a la línea del paso interior de [Guillermo Santana Rivero](palmas.md#pasillos-del-aparcamiento-de-guillermo-santana-rivero). La berlina de 1.540 kg arranca a 11,2 m del origen de la sección final, en primera, en el tramo anterior a la curva. El controlador corrige el volante respecto al eje trasero. Se ensayan los desplazamientos iniciales de ±30 cm en seco y con 3 mm de agua. La velocidad al entrar en la zona de reacción varía con la pendiente y el giro.

| Velocidad inicial | Velocidad al detectar la persona | Sin carga adicional | +75 kg | +225 kg |
|---|---:|---:|---:|---:|
| 1,60 m/s | 1,44–1,48 m/s | 0,933–0,950 s | 0,933–0,950 s | 0,917–0,942 s |
| 1,85 m/s | 1,69–1,73 m/s | 0,750–0,758 s | 0,742–0,750 s | 0,733–0,742 s |
| 2,15 m/s | 2,00–2,03 m/s | 0,583–0,600 s | 0,575–0,583 s | 0,558–0,567 s |

Cada celda de carga indica el tiempo sin frenar hasta la primera invasión de la línea con un 57 % de pedal. Se guarda el estado completo en la primera muestra a partir de −8,6 m, se acota por bisección el cambio de signo del margen del morro y se comprueba la tendencia en los pasos contiguos. Si el primer paso con freno es el 91 han pasado 90 intervalos de 1/120 s. El caso central reproduce el [barrido anterior](#frenada-y-salida-después-de-ceder-el-paso-en-guillermo). Al pasar de la masa base a 225 kg adicionales el umbral se adelanta entre uno y cuatro pasos según la trayectoria.

El [ensayo](../tests/guillermo-parking.test.ts) añade temporalmente variantes con el peso centrado y la misma fuerza nominal de frenado. El modelo recalcula los términos dependientes de la masa, incluida la inercia de giro de las ruedas. La distribución real del equipaje y las curvas medidas del vehículo siguen pendientes. Los resultados sirven para comparar el simulador y no establecen tiempos de reacción seguros en la calle.

## Alta con lluvia en el parabrisas y la nueva curva de Guillermo

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-55.json) `index-DLxBSIJp` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. Las dos últimas columnas comparan la [primera implementación de las nuevas gotas](alta-55a.json) y la [versión anterior de la web](alta-54.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Primera implementación | Web anterior |
|---|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 | 0 |
| Escaleritas · repetición | 120,01 | 119,76 | 10,3 ms | 10,4 ms | 0 | 13 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 | 0 |
| Hoya del Enamorado · noche | 120 | 119,7 | 10,3 ms | 10,9 ms | 0 | 332 | 0 |
| Pintor Felo Monzón · noche | 118,76 | 111,3 | 15,3 ms | 18,5 ms | 41 | 0 | 107 |
| Hoya del Enamorado · atardecer | 106,41 | 83 | 17,7 ms | 26,3 ms | 272 | 39 | 499 |
| Pintor Felo Monzón · atardecer | 120,09 | 119,7 | 10,4 ms | 16,7 ms | 0 | 0 | 15 |

En 344,092 s se registraron **116,88 FPS de media y 83 en el peor segundo**. De 40.219 intervalos, 313 (0,778 %) superaron 16,77 ms, ninguno superó 33,43 ms. El intervalo máximo fue de 26,3 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

**Queda pendiente conseguir 60 FPS sin tirones en todas las salidas.** La GC-23 en los dos sentidos, Hoya de noche y Felo al atardecer cumplieron el presupuesto en esta tanda. En Felo de noche hubo 41 excesos y el intervalo máximo llegó a los 55,00 s. En Hoya al atardecer hubo 272 excesos, con el peor segundo a partir de los 18,49 s y los dos máximos a los 19,36 y 19,46 s.

En la [primera implementación](alta-55a.json), antes de optimizar el material, `index-CRrc70rF` dio 115,82 FPS de media, 82,69 en el peor segundo y 384 excesos en 39.489 intervalos. Hubo 13 en la repetición de Escaleritas, 332 en Hoya de noche y 39 en Hoya al atardecer. El pico de 41,7 ms llegó en este último trayecto a los 72,35 s. La revisión final mejoró en las dos primeras pruebas y empeoró en Hoya al atardecer y en Felo de noche. Quedó por debajo de los 621 excesos de la tanda principal de la web anterior.

La variación entre sesiones es grande. En una segunda serie del mismo `index-B99_IorU` anterior, con Hoya al atardecer en primer lugar y la GC-23 al final, solo hubo tres excesos en 40.977 intervalos. Los tres se concentraron en Hoya entre los 44,04 y 44,30 s. La media fue de 120,01 FPS y el peor segundo de 118,81 FPS. La [medición aislada del vidrio](#coste-aislado-del-vidrio-en-hoya) permite comparar el cambio gráfico sin atribuirle toda la diferencia entre rutas.

La compilación local, 1.103 pruebas de Node, cuatro de Python y la reproducción de las divisiones del aparcamiento con `geo/guillermo_bays.py --check` terminaron correctamente. Vite avisó del tamaño del módulo principal de 3.155,45 kB antes de comprimir.

### Agua en el parabrisas y esquinas superiores

El agua deja gotas pequeñas en su punto de partida al deslizarse. Las gotas grandes cambian de forma con el recorrido y dejan hilos irregulares. Las luces de la escena tiñen el brillo. Se comprueba la profundidad de la imagen refractada para evitar que una gota junto al retrovisor muestre el interior de la cabina.

| De día en Hoya | De noche en Hoya |
|---|---|
| [![Gotas en la parte alta del parabrisas de día](media/parabrisas-dia-55.jpg)](media/parabrisas-dia-55.jpg) | [![Gotas y reflejos al circular de noche](media/parabrisas-noche-55.jpg)](media/parabrisas-noche-55.jpg) |

En cada par de capturas el [ensayo](../tools/windscreen.mjs) compara la misma imagen con y sin película de agua. Cuenta el porcentaje de píxeles cuyo canal verde cambia en más de cinco niveles de 255. Las diez franjas centrales y las dos esquinas superiores superaron el 1 % en las tres vistas. El techo, el retrovisor interior y el salpicadero dieron cero en las tres.

| Vista | Esquina superior izquierda | Superior derecha | Primera franja | Centro antes del barrido | A los 0,45 s | Por encima del barrido |
|---|---:|---:|---:|---:|---:|---:|
| Alta de día, 1440 × 900 | 4,67 % | 3,89 % | 5,35 % | 4,70 % | 0,035 % | 3,38 % |
| Baja de día, 1080 × 675 | 6,43 % | 9,14 % | 6,65 % | 5,29 % | 0,018 % | 4,59 % |
| Alta de noche, 1440 × 900 | 3,51 % | 3,01 % | 3,78 % | 3,71 % | 0,005 % | 2,20 % |

Las gotas pequeñas y la menor intensidad del brillo reducen la superficie que supera el umbral. Respecto a la primera prueba del borde superior, en Alta de día la primera franja pasa de 6,05 a 5,35 % y la zona barrida conserva un 0,035 % frente al 0,025 % anterior. La medición es de contraste y depende del fondo.

### Coste aislado del vidrio en Hoya

En Chrome se fijó la vista de cabina a las 17:40 con lluvia y calidad Alta a 1920 × 1080. El [ensayo](ingenieria.md#reconstrucción-de-la-curva-y-contacto-con-el-firme-en-guillermo) alternó solo el cálculo de las gotas en la composición final de la misma escena. Las dos imágenes compartieron profundidad, faros, reflejos, luminosidad y sombras. Cada ensayo incluye 96 parejas temporizadas en la GPU. El [registro](lluvia-55.json) distingue las mediciones de composición de las trazas de conducción.

| Control frente a la versión final | Mediana del control | Mediana final | Mediana de la diferencia por pareja |
|---|---:|---:|---:|
| Vidrio de `f7aace6` | 0,379 ms | 0,407 ms | +0,023 ms |
| Primera implementación de las nuevas gotas, `5fdedc4` | 0,945 ms | 0,437 ms | −0,528 ms |
| Sin película sobre el cristal | 0,342 ms | 0,443 ms | +0,108 ms |
| Vidrio de `f7aace6`, repetición | 0,420 ms | 0,410 ms | +0,016 ms |

La primera implementación tenía salidas anticipadas según la posición del píxel dentro de la gota. La versión final calcula el residuo solo en la capa de gotas grandes y atenúa el solapamiento sin esas bifurcaciones. La zona central de la comparación con la primera implementación dio cero píxeles por encima del umbral de cinco niveles de verde. Frente al vidrio anterior al cambio queda un coste mediano de 0,016 a 0,023 ms por pareja. La mediana de las diferencias se calcula antes de agrupar por material, por lo que su signo puede diferir del de la resta entre medianas. El ensayo mantiene la escena inmóvil y excluye la generación del resto del fotograma.

### Coste de las pasadas en Hoya al atardecer

Se registraron [dos salidas con telemetría de GPU](lluvia-55.json) antes del cambio de lluvia y después de su primera implementación, con la curva de Guillermo ya reconstruida en la segunda. Ambas preceden a la optimización del cristal. Ambas usaron la nueva tabla de calzadas. Los datos del parabrisas proceden de Chrome y las dos trazas de Electron. En las trazas hubo 120 FPS de media, 119,75 en el peor segundo y cero intervalos por encima de 16,77 ms. El máximo pasó de 10,4 a 10,5 ms.

| Pasada | Mediana de GPU antes | Después | p95 antes | Después |
|---|---:|---:|---:|---:|
| Vista principal | 7,29 ms | 8,47 ms | 14,27 ms | 15,84 ms |
| Reflejo del firme | 4,03 ms | 4,86 ms | 6,90 ms | 7,87 ms |
| Espejo lateral | 3,48 ms | 5,20 ms | 6,50 ms | 8,60 ms |
| Retrovisor interior | 3,64 ms | 5,31 ms | 6,62 ms | 8,60 ms |
| Sonda de entorno | 3,85 ms | 4,92 ms | 6,39 ms | 7,59 ms |

**Subieron los tiempos de las cinco pasadas.** En la vista principal el p99 subió de 18,20 a 21,38 ms. El reflejo y la sonda coincidieron en 247 de 8.805 fotogramas antes y 826 de 8.821 después. Hubo tres o más pasadas auxiliares en 94 y 103 fotogramas respectivamente. Estos tiempos asíncronos se muestrean por separado y pueden incluir espera. No se pueden sumar para calcular los FPS. La [comparación del vidrio en parado](#coste-aislado-del-vidrio-en-hoya) mantiene los reflejos fijos. Queda por repetir las trazas en movimiento con la versión optimizada y con la misma frecuencia de actualización de los espejos.

### Separación de calzadas durante la carga

La [comparación de las dos implementaciones](calzada-55.json) recorre los 246.763 tramos, los 5.266 que tienen tabla de separación y 42.710 posiciones. Coinciden la tabla ordenada, las distancias y las poses de carril. El código reutiliza las entradas del grafo y calcula cada vector una vez por unión. Se corrigió también el límite final del recorrido. El último tramo en estos datos es bidireccional. La [prueba de sentido único](../tests/mends.test.ts) reproduce el fallo anterior en una red pequeña.

En Node, la primera construcción bajó de 43,762 a 19,862 ms. La mediana de las once siguientes pasó de 45,763 a 19,021 ms y el aumento mediano de memoria del montón antes de una recogida explícita bajó de 32,91 a 24,70 MiB. Las cien mil consultas a la tabla ya creada **subieron de 2,820 a 3,041 ms**. Véanse la [referencia](calzada-54.json) y el [procedimiento](ingenieria.md#tiempo-de-preparación-de-las-calzadas).

En Electron hubo una construcción en cada uno de los ocho inicios por versión, con perfil nuevo y reutilizado en Hoya, Felo y ambos sentidos de la GC-23. La mediana pasó de **35,35 a 13,75 ms**. La más lenta pasó de 36,5 a 15,3 ms. El cálculo empezó entre 2,21 y 3,05 s después de pulsar el botón de inicio, durante la preparación del entorno. Quedan por explicar las pausas posteriores en marcha.

### Frenada y salida después de ceder el paso en Guillermo

Se prolongaron las [192 aproximaciones con peatón](#frenada-en-curva-en-los-dos-pasillos-de-guillermo) con la salida desde parado conservando la transmisión, la dirección y el estado de cada rueda. Se repitieron las cuatro invasiones de la línea interior del tramo `188702` al frenar con 0,78 s de retardo. Las cuatro corresponden a la berlina de 4,82 m. La máxima fue de 4,69 cm. Al reanudar la marcha, la parte trasera de los 192 coches rebasó el nodo en al menos 3,30 m en un máximo de 9,31 s. No hubo golpes de bordillo y quedaron al menos 99,45 cm respecto a los estacionados muestreados durante la salida.

Se probaron además 480 frenadas desde el mismo estado inicial de la berlina en esas cuatro situaciones. Se varió el primer paso con freno del 72 al 111 a 120 Hz. La tabla indica el primer paso con invasión. El paso anterior a cada valor todavía dejaba margen. Los [resultados](guillermo-55.json) incluyen ambos márgenes y las distancias al salir.

| Freno | Seco a −30 cm | Mojado a −30 cm | Seco a +30 cm | Mojado a +30 cm |
|---|---:|---:|---:|---:|
| 40 % | 83 | 83 | 82 | 82 |
| 57 % | 92 | 92 | 91 | 91 |
| 72 % | 97 | 96 | 96 | 95 |

Con el 57 % de freno, la primera invasión llegó tras 0,758 s sin frenar a −30 cm y 0,750 s a +30 cm. La prueba describe el simulador a esa velocidad y pendiente. Queda por contrastar el modelo con mediciones independientes.

### Malla de la calzada y las dos aceras

En la [curva exterior de Guillermo](palmas.md#curva-de-guillermo-santana-rivero-desde-el-aparcamiento) se comprobaron 2.016 puntos sobre la separación de sentidos. El error máximo de altura fue de 1,23 mm. En 896 apoyos de rueda sobre ambos carriles la discrepancia máxima respecto a la altura de rodadura fue de 7,74 mm. Se verificaron 224 secciones del bordillo exterior, 409 del contorno interior y 448 puntos de la acera exterior. En la primera versión, una losa invadía el inicio de la acera y elevaba una muestra 17,08 mm. Al ajustar la unión el máximo de la acera sin rejillas quedó en 10,37 mm.

Las [pruebas locales](guillermo-55.json) recorrieron 20.608 posiciones por calidad en Baja y Alta. En Chrome, antes de añadir las 896 comprobaciones de rodadura, se recorrieron 19.712 por vista en Alta de día, Alta con lluvia de noche y Baja de día. Las tres vistas quedaron dentro de las tolerancias, incluyendo el margen adicional de las rejillas. Se conservaron libres los 7.944 centros de trayectoria del control contiguo en Donante.

## Alta con el nuevo cálculo del horizonte y el tráfico lejano

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-54.json) `index-B99_IorU` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia inicial de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-53.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120,01 | 119,75 | 10,4 ms | 10,4 ms | 0 | 2 |
| Escaleritas · repetición | 120 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,02 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Hoya del Enamorado · noche | 120 | 118,79 | 10,3 ms | 12,8 ms | 0 | 0 |
| Pintor Felo Monzón · noche | 115,2 | 100 | 16,9 ms | 26,6 ms | 107 | 0 |
| Hoya del Enamorado · atardecer | 97,16 | 66,85 | 18,5 ms | 29,2 ms | 499 | 2 |
| Pintor Felo Monzón · atardecer | 119,74 | 110,26 | 10,4 ms | 24,8 ms | 15 | 0 |

En 342,112 s se registraron **114,16 FPS de media y 66,85 en el peor segundo**. De 39.056 intervalos, 621 (1,59 %) superaron 16,77 ms. Ninguno superó 33,43 ms. El intervalo máximo fue de 29,2 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

**Queda pendiente mantener la cadencia en las tres zonas.** En esta serie, las cuatro salidas cortas de la GC-23 quedaron dentro del presupuesto y desaparecieron los dos excesos de Escaleritas. Hoya de noche también cumplió. La media del conjunto bajó de 119,98 a 114,16 FPS y el peor segundo de 115,3 a 66,85 FPS. El máximo subió de 25,9 a 29,2 ms. Se conservan las regresiones de las tres últimas salidas.

- En Felo de noche, a partir de los 41,31 s se observan intervalos de más de 20 ms. El peor segundo empezó a los 55,83 s y el máximo llegó a los 64,67 s. Hubo 107 excesos en 88 m.
- En Hoya al atardecer, 499 intervalos sobrepasaron el presupuesto. El peor segundo empezó a los 11,41 s. El máximo llegó a los 11,79 s y el segundo pico, de 26,9 ms, a los 23,47 s. Una lectura puntual durante la prueba mostró actividad de otros procesos y ninguna advertencia térmica registrada. Sin una comparación controlada no se puede atribuir la caída a la carga externa o a un cambio concreto del juego.
- En Felo al atardecer, el peor segundo empezó a los 36,97 s. Los dos picos de 24,8 y 24,4 ms se concentraron entre los 40,01 y los 40,52 s.

Como referencia adicional, una segunda tanda anterior con `index-DlBbtb7Q` había dado tres excesos en 41.143 intervalos, con un máximo de 29,8 ms. Uno se produjo al repetir el sentido norte de la GC-23 y dos en Hoya al atardecer. Los resultados de la tabla proceden de una sola tanda por revisión, sin seleccionar el mejor arranque de cada sentido.

### Relieve y tráfico lejano en la GC-23

Se compararon [las revisiones `378f825` y `5a39ca3`](relieve-54.json) antes de incorporar las nuevas plazas de Guillermo. La primera mejora afecta al dibujo de los vehículos lejanos. En dos arranques de Escaleritas con la misma configuración se observó el hilo principal de Chromium entre los segundos 7,57 y 14,87 aproximadamente. El muestreo de asignaciones incluye objetos ya recogidos y atribuye a `distant` las pilas que contienen esa función entre el punto de asignación y sus seis llamantes inmediatos. La unidad es MiB asignados a lo largo de la captura. La memoria residente y la memoria de vídeo se miden por separado.

| Perfil | Asignaciones atribuidas a `distant` | Total estimado | Recogidas menores | Máximo de `FunctionCall` |
|---|---:|---:|---:|---:|
| Nuevo | 313,6 → 56,8 MiB | 1.907,8 → 1.547,5 MiB | 66 → 53 | 12,680 → 11,922 ms |
| Reutilizado | 314,4 → 53,9 MiB | 1.966,3 → 1.528,8 MiB | 65 → 52 | 11,231 → 11,829 ms |

Las asignaciones atribuidas a los coches lejanos bajaron un 81,9 % y un 82,9 %. En la repetición aumentó el máximo de la llamada de JavaScript. Poco después de terminar la traza, hacia los 15,45 s, los máximos de imagen pasaron de 49,8 a 41,7 ms y de 48,6 a 49,9 ms respectivamente. El perfilador altera la cadencia y estos cuatro ensayos se excluyen de la serie en Alta. Tampoco permiten atribuir al recolector un tirón concreto de la versión normal.

La segunda mejora reparte los rayos largos y cortos del horizonte y evita repetir la búsqueda de la última tesela de alturas. En Node 26.13.1 se comprobaron 400.000 consultas de altura y 56 panoramas completos. Los valores coincidieron exactamente. El número total de consultas por panorama se conservó. Los tiempos se refieren al cálculo en CPU de la textura de las montañas.

| Lugar | Máximo de consultas por lote | p95 por lote | Mediana por panorama |
|---|---:|---:|---:|
| Escaleritas | 13.844 → 8.174 | 1,156 → 0,359 ms | 23,28 → 10,85 ms |
| Doctor Juan Díaz Rodríguez | 13.837 → 8.252 | 1,168 → 0,446 ms | 24,26 → 13,36 ms |
| Pintor Felo Monzón | 13.739 → 8.364 | 1,139 → 0,440 ms | 23,53 → 12,79 ms |
| Hoya del Enamorado | 13.780 → 8.299 | 1,247 → 0,490 ms | 25,06 → 14,13 ms |

El [método de comprobación](ingenieria.md#medir-el-horizonte-y-el-tráfico-lejano) separa estos tiempos del coste total de una imagen en Electron.

Al repetir la comparación contra un árbol completo de `378f825` y la compilación final `4971466`, todas las alturas, texturas y cuentas por lote volvieron a coincidir con las esperadas. El p95 de Escaleritas fue de 1,257 frente a 0,440 ms. La [sonda de memoria integrada](ingenieria.md#medir-el-horizonte-y-el-tráfico-lejano) estimó 49,3 y 49,1 MiB para `distant` en los dos arranques de Escaleritas. En Felo de noche, entre 44,58 y 56,09 s, estimó 77,4 MiB y registró 92 recogidas menores. La mayor llamada de JavaScript duró 11,91 ms a los 52,79 s. El pico de 50,1 ms ocurrió después de la ventana, a los 57,02 s. Esta prueba tampoco explica por sí sola el descenso sostenido de la tanda ordinaria.

### Primera consulta de separación de calzadas

Se midió `Network.halves` en el acceso de Mogán del tramo `84198` con el mapa cargado. La [sonda de la separación](../tools/study-halves.mjs) utiliza una vista nueva de la red por ensayo y elimina la tabla de separaciones de esa vista. En [doce ejecuciones en Node 26.13.1](calzada-54.json) la tabla resultante contenía 5.266 tramos. La separación se redujo de 3,931 m a cero a lo largo del acceso en todas las ejecuciones.

La primera construcción tardó 43,762 ms. La mediana de las once siguientes fue de 45,763 ms, frente a 2,82 ms para cien mil consultas con la tabla preparada. La mediana del aumento de memoria del montón antes de una recogida explícita fue de 32,91 MiB. Es una diferencia de dos lecturas del proceso. No representa el tamaño de la tabla. Esta prueba localiza un coste que supera el presupuesto de una imagen si se incurre en él durante la marcha. Falta medir en qué fase de cada salida se paga.

### Frenada en curva en los dos pasillos de Guillermo

Se ensayaron **192 aproximaciones con un peatón en movimiento** en el [aparcamiento de Hoya del Enamorado](palmas.md#plazas-bajo-las-palmeras-de-guillermo-santana-rivero). La [prueba de conducción](../tests/guillermo-parking.test.ts) combina las doce carrocerías, seco y mojado, dos desplazamientos de 30 cm a ambos lados del eje, dos curvas y dos retardos de frenada. El coche se sitúa a 11,20 m del nodo del segundo paso, a 1,85 m/s en primera y con las ruedas ya girando. Se inicia la marcha cuando la persona avanza por el enlace entre los pasos.

El conductor simulado orienta el eje trasero hacia un punto 3,10 m por delante en el trazado. Con el centro de masa a 8,60 m del nodo empieza la cuenta del retardo. Después se aplica el 57 % de freno. El vehículo y el contacto con el bordillo se actualizan a 120 Hz. El peatón y las distancias entre las carrocerías se comprueban a 30 Hz. Para calcular el margen se proyecta la esquina delantera más adelantada sobre el eje del paso y se resta el semiancho de la línea.

| Tramos | Retardo | Ensayos | Margen mínimo ante la línea | Invasiones | Mínimo al peatón | Mínimo al coche estacionado |
|---|---:|---:|---:|---:|---:|---:|
| 56622 a 56623 | 0,25 s | 48 | 1,642 m | 0 | 4,774 m | 2,284 m |
| 188702 a 188703 | 0,25 s | 48 | 0,832 m | 0 | 4,444 m | 0,842 m |
| 56622 a 56623 | 0,78 s | 48 | 0,775 m | 0 | 3,907 m | 2,284 m |
| 188702 a 188703 | 0,78 s | 48 | −0,047 m | 4 | 3,566 m | 0,842 m |

El peatón terminó de cruzar en los 192 ensayos y ninguna rueda alcanzó un bordillo. Con el retardo largo, cuatro coches del pasillo interior pisaron la línea hasta **4,69 cm**. El resultado depende del guion, la pendiente y los parámetros del vehículo. No determina una distancia de frenado segura en la calle. La prueba anterior de 144 encuentros en recta se conserva por separado, con ocho invasiones en el arranque tardío.

### Apoyo de las ruedas en la curva de Guillermo

Se revisaron 16.953 posiciones por escena en Chrome en Alta de día, Alta con lluvia de noche y Baja de día. La comprobación de Donante incluyó 215.699 posiciones en cada ajuste, entre ellas 236 apoyos de los 59 coches de la zona. Se usaron los triángulos del juego y las cotas del simulador. Los errores siguientes son diferencias internas y no miden la precisión de la reconstrucción frente al terreno real.

| Elemento | Muestras por escena | Mayor diferencia vertical |
|---|---:|---:|
| Pintura de las filas centrales | 3.390 | 3,44 mm |
| Pintura de la fila exterior | 2.520 | 3,28 mm |
| Borde de la acera exterior | 338 | 4,88 mm |
| Neumáticos de los diez coches de la fila exterior | 40 | 7,82 mm |
| Neumáticos de los tres coches nuevos del arco central | 12 | 5,98 mm |

En la ampliación inicial, la calzada automática atravesaba algunas divisiones y la diferencia de cota en la fila central alcanzó 47,8 mm. El primer extremo de la acera también tapaba una marca y provocaba un contacto en la aproximación anterior. Se ajustaron la transición al terreno, el retorno junto al paso y la inclinación transversal del bordillo. Tras la corrección, las doce carrocerías pasaron por 7.884 posiciones en el eje de 17 tramos sin contacto con los bordillos. Entre los nuevos coches y cualquier otro estacionado quedaron al menos 65,8 cm y el margen mínimo al carril fue de 41,4 cm. El neumático de prueba de 196 mm, centrado sobre una línea de 110 mm, pisa un 56,12 % de pintura y tiene menos adherencia con lluvia que en el asfalto contiguo.

## Alta con las entradas de los cruces preparadas

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-53.json) `index-DlBbtb7Q` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-52.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,84 | 117,76 | 10,4 ms | 18,3 ms | 2 | 1 |
| Escaleritas · repetición | 120,02 | 119,75 | 10,3 ms | 10,5 ms | 0 | 1 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Hoya del Enamorado · noche | 120,01 | 119,66 | 10,4 ms | 11,3 ms | 0 | 0 |
| Pintor Felo Monzón · noche | 120 | 118,31 | 10,4 ms | 16,6 ms | 0 | 30 |
| Hoya del Enamorado · atardecer | 119,95 | 115,3 | 10,4 ms | 25,9 ms | 2 | 212 |
| Pintor Felo Monzón · atardecer | 120 | 119,27 | 10,4 ms | 10,9 ms | 0 | 0 |

En 342,578 s se registraron **119,98 FPS de media y 115,3 en el peor segundo**. De 41.103 intervalos, cuatro (0,01 %) superaron 16,77 ms. Ninguno superó 33,43 ms. El intervalo máximo fue de 25,9 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

**Quedan cuatro intervalos fuera del objetivo.** En el primer inicio de la GC-23 hacia Escaleritas aumentaron de uno a dos y el tiempo de carga subió de 8,55 a 10,49 s. Los intervalos fueron de 17 ms a los 11,035 s y de 18,3 ms a los 13,817 s. El primero está a menos de una décima del observado en las dos revisiones anteriores. En Hoya al atardecer se registraron dos intervalos consecutivos, de 25,8 y 25,9 ms a los 28,340 y 28,366 s. El máximo de la serie permanece en 25,9 ms.

En Felo de noche el máximo bajó de 25 a 16,6 ms en los mismos 88 m. En la muestra 28 se registró un máximo de 10,4 ms. La memoria residente del proceso de renderizado pasó de 1.454 a 1.456 MiB entre las muestras 27 y 28. La suma de los tiempos de carga de las ocho salidas aumentó de 59,76 a 60,51 s y el pico de memoria de ese proceso fue mayor en seis de las ocho. La duración de la carga y los resultados de circulación varían entre inicios. Una serie no permite atribuir los 240 excesos menos a un único cambio.

### Primera consulta del tráfico en Felo

En la versión `49ce328`, los dos recorridos largos por los pasos inferiores de la GC-23 cubrieron 628 m hacia Escaleritas y 649 m en sentido opuesto. Con las sondas activas, el máximo fue de 10,4 ms y el peor segundo de 119,75 FPS en ambas pruebas. Las desviaciones máximas del recorrido guiado fueron de 9,2 y 10,6 cm.

En otra sesión de esa versión en Felo se observó el hilo principal con el protocolo de depuración de Chromium y se muestrearon las asignaciones de memoria cada 128 KiB en promedio, entre los segundos 44,6 y 56,1. A los 49,242 s una llamada de animación ocupó 38,65 ms, con una recogida menor de memoria de 5,03 ms. La muestra de asignaciones atribuyó unos 24,6 MiB a la función que construía las listas de tramos entrantes y otros 6,8 MiB a las inserciones en su mapa durante la ventana. Son estimaciones del período completo. El muestreo afecta a la cadencia y no permite repartir con exactitud los 38,65 ms.

Al calcular por primera vez dónde debía frenar un coche ante otro en un cruce, se podían recorrer los 246.763 tramos durante la marcha. Los avisos de prioridad podían construir otra copia. La [red compartida](ingenieria.md#circuitos-del-tráfico) ahora prepara 414.932 entradas legales y el número de brazos de 234.539 nodos en la carga. Los tres vectores ocupan 3.536.044 bytes (3,37 MiB). La consulta del tráfico omitía el último tramo de la red. Se corrigió el límite y se contrastaron todos los nodos y ambos sentidos con una lectura directa del mapa.

En las [mediciones aisladas de Node](cruces-53.json) se alternaron once consultas por versión al tramo `-22375` con vistas nuevas de la misma red. Se ejecutó la recogida de memoria antes de cada medición. La distancia de parada resultó de 5,75 m y el número de brazos de cinco en todos los casos. Con la separación de calzadas ya preparada mediante `net.halves`, la mediana de la primera consulta de `setback` pasó de 71,96 a 0,095 ms y la de `armCount` de 15,37 a 0,0024 ms. Sin preparar esa separación, la mediana de la primera consulta de `setback` pasó de 110,84 a 37,28 ms. Esa última cifra incluye la geometría de los encuentros de calzadas. Los tiempos de Node excluyen la carga de la red y se miden por separado de los intervalos de imagen de Electron.

Al repetir la prueba de Felo con el mismo muestreo de memoria y 88 m de recorrido en la nueva versión, el máximo de `FunctionCall` entre los segundos 47 y 51 pasó de 38,65 a 11,85 ms y el de `MinorGC` de 5,03 a 0,60 ms. En ambas pruebas instrumentadas los mayores intervalos de imagen llegaron después de la ventana de muestreo, cerca del segundo 57, con 48,3 y 43,3 ms. No se incluyen en la serie ordinaria. Un ensayo independiente de CPU también mostró que activar el perfilador durante la marcha puede introducir una pausa de cientos de milisegundos.

## Alta con las fachadas compactadas

Ocho salidas en serie en un Apple M2 Max, el 31 de diciembre de 2026. La [compilación de producción](alta-52.json) `index-CyYcKhKb` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-51.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,96 | 118,76 | 10,4 ms | 18,2 ms | 1 | 1 |
| Escaleritas · repetición | 119,91 | 117,76 | 10,4 ms | 18,7 ms | 1 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 | 119,75 | 10,4 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,99 | 119,75 | 10,3 ms | 10,5 ms | 0 | 0 |
| Hoya del Enamorado · noche | 120 | 119,75 | 10,3 ms | 10,5 ms | 0 | 5 |
| Pintor Felo Monzón · noche | 118,96 | 111,85 | 15 ms | 25 ms | 30 | 30 |
| Hoya del Enamorado · atardecer | 110,17 | 83,26 | 17,4 ms | 25,9 ms | 212 | 197 |
| Pintor Felo Monzón · atardecer | 119,99 | 118,8 | 10,4 ms | 16,2 ms | 0 | 2 |

En 345,53 s se registraron **117,72 FPS de media y 83,26 en el peor segundo**. De 40.677 intervalos, 244 (0,6 %) superaron 16,77 ms. Ninguno superó 33,43 ms. El intervalo máximo fue de 25,9 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

**Los 60 FPS sin tirones siguen pendientes.** La media subió de 117,53 a 117,72 FPS, pero los excesos aumentaron de 235 a 244 y el peor segundo bajó de 83,83 a 83,26 FPS. El intervalo más largo bajó de 39,8 a 25,9 ms. En Hoya al atardecer hubo 15 excesos más, con un máximo a los 21,196 s y el peor segundo a partir de los 20,213 s. En Felo de noche volvieron a aparecer 30 excesos, con el máximo a los 55,342 s. Hoya de noche y Felo al atardecer entraron en presupuesto.

En Escaleritas el pico del primer inicio se repitió a los 10,940 s frente a los 11,008 s previos. En la repetición apareció otro de 18,7 ms a los 20,123 s. Se completaron 169 m en cada inicio. Al norte se recorrieron 67 m sin excesos en ninguno de los dos. La velocidad y el punto de detención varían entre salidas.

Con la revisión anterior `62db6df`, en dos pruebas largas adicionales de la GC-23 se recorrieron 628 m hacia Escaleritas y 649 m en sentido contrario, con máximos de 11,3 y 10,5 ms. En las repeticiones nocturnas de Felo y Hoya con consultas de GPU, el máximo fue de 10,4 ms en ambas. No se repitieron los picos del segundo 49. Estas cuatro salidas usan un observador y se excluyen de la tabla.

### Picos de imagen y pasadas de CPU en tres recorridos

Se hicieron [cuatro arranques independientes de la serie](picos-52.json) con las [sondas de CPU](ingenieria.md#comparar-los-picos-de-imagen-con-la-actividad-de-dibujo) y sin consultas de tiempo de GPU. Los intervalos de imagen se miden entre marcas de `requestAnimationFrame`. Las llamadas a `view.render` usan el mismo origen temporal, pero pueden empezar antes o después de esas marcas. Las duraciones que se solapan con el pico no deben sumarse para explicarlo.

- Hacia Escaleritas se recorrieron 155 y 153 m, con un máximo de 10,4 ms en ambos inicios. Los dos picos de la serie ordinaria no se repitieron.
- En Hoya al atardecer hubo un único exceso en 77 m. A los 33,706 s se registraron 17,9 ms en el sector `286_71`. En esa ventana se midieron 4,8 ms dentro del dibujo y 10,1 ms hasta el siguiente. La coincidencia del reflejo del firme y la sonda llegó en la imagen posterior. Esta salida aislada no reproduce los 212 excesos de la serie.
- En Felo de noche solo hubo un exceso en 88 m, pero volvió a superar los 33,43 ms. A los 48,955 s se registraron **39,9 ms** en el sector `283_74`, a unos 70 m del inicio. Una llamada de 5,8 ms fue seguida de 24,3 ms fuera del dibujo. La siguiente duró 18,2 ms, de los que 15,1 ms correspondieron a la vista principal. No se detectaron nuevos programas, consultas a `getProgramInfoLog` ni cambios de sector en ese intervalo.

En Felo, entre las muestras 27 y 28, el montón de JavaScript pasó de 763 a 792 MiB y la memoria residente del proceso de la pestaña de 1.463 a 1.491 MiB. En la serie anterior se observó un aumento similar con el pico de 39,8 ms a los 49,238 s. En la serie actual sin sondas, el máximo de la muestra 28 fue de 18,6 ms y el montón bajó de 879 a 877 MiB. Las muestras abarcan más tiempo que la pausa. Para comprobar qué ocurre en ese instante queda por registrar la asignación de memoria y el hilo principal entre los segundos 47 y 51.

## Memoria de los paneles de calle

Se [verificaron los valores de cada esquina](ingenieria.md#medir-las-esquinas-compartidas-de-las-fachadas) en tres cargas nocturnas independientes de Alta en Electron. Los [datos](paneles-52.json) corresponden a la revisión `7900802`, antes de añadir la nueva fachada en Guillermo. Se cuentan los lotes compactados durante la preparación, incluidos los de las cámaras auxiliares. Los totales incluyen las nuevas listas de índices antes de separar las celdas espaciales.

| Arranque | Triángulos conservados | Vértices antes | Vértices después | Datos antes | Datos después | Ahorro |
|---|---:|---:|---:|---:|---:|---:|
| Hoya | 1.115.074 | 3.345.222 | 2.319.432 | 155,21 MiB | 115,93 MiB | 25,30 % |
| Felo | 564.867 | 1.694.601 | 1.173.661 | 80,15 MiB | 59,61 MiB | 25,62 % |
| Escaleritas | 1.658.721 | 4.976.163 | 3.381.873 | 231,53 MiB | 167,93 MiB | 27,47 % |

Estas cifras describen los búferes de geometría afectados. No miden la memoria total de la aplicación ni la memoria de vídeo. El trabajo adicional de CPU durante la carga sumó 157,5 ms, 84,2 ms y 225,1 ms respectivamente. Un lote tardó 28,7 ms. Por eso se excluyó esta operación al preparar sectores en marcha.

En dos salidas aisladas de Hoya al atardecer sin consultas de GPU, la media fue de 120 FPS en ambas. La versión anterior recorrió 70 m, con un máximo de 10,4 ms. La versión con los paneles compactados recorrió 77 m, con un máximo de 18,8 ms a los 33,982 s y un exceso. El peor segundo pasó de 119,75 a 118,76 FPS. La reducción de memoria queda medida. Las dos salidas aisladas no acreditan una mejora en fluidez.

### Memoria observada en producción

Se compararon los [registros anteriores](paneles-52.json) y los [de la nueva tanda](alta-52.json). Los máximos de memoria residente muestreada del proceso de renderizado de la pestaña bajaron en siete salidas. En la primera de Escaleritas subieron de 2.284,8 a 2.293,1 MiB. En Hoya al atardecer bajaron de 1.937,0 a 1.831,6 MiB y en Felo de noche de 1.652,9 a 1.591,1 MiB. Los máximos del proceso de GPU bajaron en las ocho. La duración de carga aumentó en cuatro salidas, con el mayor aumento en la repetición de Doctor Juan Díaz Rodríguez, de 8,772 a 9,438 s. Las muestras dependen del momento de la recogida de memoria y del avance del vehículo.

## Umbrales y frenadas en la curva de Guillermo

Se ensayaron los doce coches en ambos pasillos con la calzada seca y con 3 mm de agua. El [ensayo](../tests/guillermo-parking.test.ts) integra el vehículo a 120 Hz, actualiza al peatón a 30 Hz y calcula la distancia entre los contornos en planta. El coche se aproxima al segundo paso cuando la persona ya está en la conexión. Se usa una velocidad inicial de 1,85 m/s. Las frenadas aplican un 57 % de pedal a partir de los 0,31 s. Las posiciones se miden desde el nodo de cada paso sobre el eje local, con el centro de masas como referencia del vehículo.

| Maniobra | Casos | Resultado observado |
|---|---:|---|
| Pasar antes de que el peatón termine el enlace | 48 | Espera de 2,37 a 3,13 s. Separación mínima de 1,886 m |
| Ceder desde 8,25 m antes del nodo | 48 | La esquina delantera más próxima se detuvo al menos 45,2 cm antes de la pintura |
| Ceder desde 7,60 m antes del nodo | 48 | En ocho casos la carrocería invadió la línea, hasta 19,8 cm |

La distancia mínima a los vehículos estacionados en los 144 casos fue de 34,9 cm. Al frenar quedaron al menos 3,414 m hasta el peatón. Los resultados incluyen la anchura del coche al proyectar la esquina más adelantada. En un ensayo previo, prolongar en recta el eje de la pintura con 20 cm de desplazamiento hacia los aparcados llegó a solapar un coche. Las frenadas de la tabla siguen la orientación del tramo de entrada. Queda por resolver la trayectoria desde la curva anterior con varias posiciones laterales. Son maniobras simuladas con consignas de prueba, sin validación en carretera.

Se comprobaron **4.356 posiciones** de las doce carrocerías sobre los ejes de once tramos. En Chrome se revisaron 13.393 posiciones por escena en Alta de día, Alta con lluvia de noche y Baja de día. Se guardaron siete vistas de cada ajuste. En la acera, 850 muestras sobre la prolongación dieron un error máximo de 3,23 mm respecto al terreno más la altura modelada. En 45 muestras de los tres portales el error del pavimento fue de hasta 1,90 mm. El peldaño quedó entre 3,81 y 7,18 cm sobre el suelo dibujado. Se excluyeron los propios escalones al medir el apoyo. Los 15 umbrales de Hoya y Hortensia volvieron a pasar el control tras adaptar el lector de geometría a las esquinas compartidas.

Para repetir las comprobaciones en Chrome, con `npm run dev` activo, se pueden ejecutar estas vistas desde otra terminal.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarPasillosPlan diegoPilarPasilloFachada diegoPilarPasilloPortal diegoPilarPasilloCubiertas diegoPilarAcaciaPaso
node tools/park-front.mjs --jpeg houses
```

## Alta con las piezas de cabina agrupadas y el filtro de halos

Ocho salidas en serie en un Apple M2 Max, el 30 de diciembre de 2026. La [compilación de producción](alta-51.json) `index-C9kRiGpu` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-50.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 119,94 | 118,75 | 10,4 ms | 18,3 ms | 1 | 0 |
| Escaleritas · repetición | 119,99 | 119,76 | 10,3 ms | 10,5 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 119,98 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 120,02 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Hoya del Enamorado · noche | 119,89 | 114,79 | 10,4 ms | 24,7 ms | 5 | 0 |
| Pintor Felo Monzón · noche | 119,08 | 111,78 | 10,4 ms | 39,8 ms | 30 | 69 |
| Hoya del Enamorado · atardecer | 109,28 | 83,83 | 17,1 ms | 26,5 ms | 197 | 397 |
| Pintor Felo Monzón · atardecer | 119,96 | 117,78 | 10,4 ms | 18,3 ms | 2 | 1 |

En 344,21 s se registraron **117,53 FPS de media y 83,83 en el peor segundo**. De 40.454 intervalos, 235 (0,581 %) superaron 16,77 ms. Uno superó los 33,43 ms y ninguno pasó de 50 ms. El intervalo máximo fue de 39,8 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

**El objetivo sin tirones sigue abierto.** Los excesos bajaron de 467 a 235 en el conjunto. Hoya al atardecer concentra 197. El peor segundo de esa calle empezó a los 20,349 s y su máximo de 26,5 ms llegó a los 22,047 s. En Hoya de noche aparecieron cinco excesos entre los 49,757 y los 52,866 s. En Felo de noche el recuento bajó, pero el máximo pasó de 18,6 a 39,8 ms a los 49,238 s. En Felo al atardecer hubo dos excesos frente a uno en la tanda anterior.

En los cuatro trayectos cortos de la GC-23 hubo un intervalo de 18,3 ms a los 11,008 s del primer inicio hacia Escaleritas. No se repitió al reutilizar el perfil. En la tanda previa los cuatro recorridos entraron en presupuesto. Las diferencias entre salidas y la variabilidad observada con los [instrumentos de diagnóstico](#diagnóstico-del-atardecer-en-hoya) impiden atribuir el resultado completo a un solo cambio.

## Coste y aspecto de la cabina y de los halos

En las [capturas de diagnóstico](cabina-51.json) se compararon `793b81a` y `db7e01a` en el mismo Apple M2 Max. Las piezas opacas con el mismo acabado se agrupan por separado en el salpicadero, la salida de aire derecha, el volante y las dos manetas. El dibujo del cuero conserva las coordenadas de cada pieza antes de colocarla. Se mantienen independientes las etiquetas, los indicadores, las pantallas, las manos y las escobillas.

En 75 vistas delanteras por versión en Hoya, las llamadas de dibujo de la cabina bajaron de **162 a 89 por imagen** con los mismos 69.920 triángulos. La cifra incluye los trazos y las etiquetas. Las líneas no se cuentan como triángulos. En otras vistas aumentan los triángulos enviados cuando una pieza oculta por el encuadre comparte grupo con otra visible. En una de las vistas laterales del salpicadero y volante aislados pasaron de 42.246 a 52.566.

- La [prueba de visibilidad](../tools/dashboard-visibility.mjs) produjo el mismo resultado en las 405 posiciones de asiento, mirada, campo de visión y giro. La prueba aislada en Chrome abarcó 16 combinaciones a 1920 × 1080 con los coches 0, 7, 10 y 11 y cuatro posiciones de cámara y volante. Hubo hasta 109 píxeles diferentes por imagen y hasta 11 con algún canal distinto en más de tres niveles sobre 255. La diferencia máxima en un canal alcanzó 57. La raíz del error cuadrático medio no superó los 0,067 niveles.
- En el filtro de halos, la interpolación lineal combina cada pareja de píxeles adyacentes a un mismo lado del centro. Se conservan los pesos de las trece posiciones. Con halos a 480 × 270 y dos pasadas se pasa de 3.369.600 a 1.814.400 lecturas de textura solicitadas por imagen. Es un recuento en el programa de sombreado. Las transacciones de memoria dependen de la GPU.
- En tres orientaciones nocturnas de Pintor Felo Monzón se compararon los dos filtros sobre el mismo búfer de iluminación, antes del ajuste tonal y la refracción. En RGB lineal, el error máximo absoluto fue 0,000977 y la raíz del error cuadrático medio quedó por debajo de 0,000010. Repetir el filtro de referencia dio diferencias nulas en este búfer. La comparación de la imagen final con lluvia sí mostró diferencias al repetir la propia referencia.

Se repitió el [diagnóstico reproducible](ingenieria.md#medir-la-cabina-y-los-halos) en `5582a43`. En 75 vistas en Hoya de día y otras 75 en Felo de noche se contaron 89 llamadas y 69.920 triángulos por imagen. La diferencia máxima de los tres ensayos de halo nocturno fue 0,000611.

### Diagnóstico del atardecer en Hoya

Las dos salidas se hicieron con [consultas de GPU e instrumentación de pantallas](ingenieria.md#medir-la-cabina-y-los-halos). Cada consulta de GPU cubre una pasada y se toma una muestra de cada cuatro. Los tiempos pueden solaparse y no deben sumarse.

| Medida | Antes | Después |
|---|---:|---:|
| Trayecto y duración | 71 m en 73,742 s | 70 m en 73,312 s |
| p95 de CPU de la cámara principal | 3,4 ms | 3,1 ms |
| p95 de CPU de toda la escena | 8,0 ms | 7,5 ms |
| Máximo de CPU de la escena | 10,0 ms | 11,2 ms |
| p95 de GPU de la cámara principal | 15,138 ms | 13,573 ms |
| Peor segundo | 119,75 FPS | 118,77 FPS |
| Mayor intervalo | 10,5 ms | 17,7 ms |
| Intervalos por encima de 16,77 ms | 0 de 8.849 | 1 de 8.799 |

En la segunda salida el exceso apareció a los 20,534 s en un intervalo con actualización del mapa. En la primera hubo 19 coincidencias del reflejo de la calzada y la sonda de entorno. En la segunda hubo 356. La ráfaga a los 15,5 s de la serie anterior no se reprodujo en estos dos diagnósticos. La diferencia de cadencia entre cámaras y el cambio en la longitud recorrida limitan la atribución de los tiempos a las dos optimizaciones.

## Peatón y rebajes en los pasillos de Guillermo

El [recorrido de Hoya del Enamorado](palmas.md#dos-pasos-con-un-recorrido-continuo) mide 6,68 m sobre el paso exterior y sus márgenes, 4,295 m entre los puntos de espera interiores y 5,96 m en el paso de la fachada. En las [seis pruebas a 30 Hz](../tests/guillermo-parking.test.ts), con salida desde cada extremo, un coche, la posición del jugador o una guagua bloqueaban el segundo paso entre los segundos 7 y 21. El peatón mantuvo su identidad, dejó libres los dos pasos durante la conexión y se detuvo antes de entrar en la vía ocupada. Terminó a los 25,57 s o a los 26,10 s según el sentido. El mayor desplazamiento entre muestras fue de 4,37 cm. La guagua es un obstáculo de ensayo. No implica una línea regular por el aparcamiento.

La primera prueba de la malla encontró hasta **48,8 cm de vacío bajo las pisadas** en los extremos. Al añadir los rebajes, el borde de la acera de Guillermo se superponía a la rampa exterior y elevaba parte del suelo hasta 7,7 cm. Se corrigieron la anchura del borde, la cara del labio y la subdivisión del plano inclinado. Las cuatro cámaras del [visor](../tools/park-front.mjs) se repitieron de día en Baja y Alta y con lluvia nocturna en Alta. En cada escena se midieron 12.498 posiciones en los triángulos del suelo. Se conservan las 10.756 comprobaciones anteriores.

| Nuevos puntos en cada escena | Muestras | Mayor error absoluto |
|---|---:|---:|
| Dos líneas a 10 cm del centro de la marcha, sobre los pasos y sus extremos | 702 | 3,34 mm |
| Dos líneas entre los pasos | 200 | 0,07 mm |
| Rejilla de 21 × 20 en cada rebaje | 840 | 4,70 mm |

Las máximas se redondean hacia arriba a centésimas de milímetro. Expresan el ajuste interno al [perfil modelado](../core/guillermo-parking.ts). La malla de terreno y las alturas de rebaje aún necesitan contraste externo.

En 1.584 posiciones centradas, 33 por tramo y carrocería, ningún neumático chocó con el bordillo. Los [ensayos de los 30 rebajes](../tests/pilar-ramps.test.ts) incluyen los dos nuevos. Los doce coches tienen apoyo de las dos ruedas delanteras en el centro y colisión en la parte alta del lateral. Se comprobaron marcha inversa, adherencia en mojado y fracción de la huella en cada firme. Las pruebas estáticas en el eje no cubren la trayectoria de entrada en curva.

## Alta con el nuevo cuadro y los pasillos de Guillermo

Ocho salidas en serie en un Apple M2 Max, el 30 de diciembre de 2026. La [compilación de producción](alta-50.json) `index-BUgOo4RO` usa el [protocolo habitual](ingenieria.md#repetir-las-ocho-mediciones-en-alta) de Electron 45.8.2, Alta, tráfico alto y lluvia de 3 mm. En la GC-23 se repite el perfil de cada sentido. Los cuatro recorridos urbanos empiezan con perfil nuevo. La última columna compara los [resultados previos](alta-49.json).

| Salida | Media FPS | Peor segundo FPS | p99 | Máximo | Intervalos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,76 | 10,3 ms | 10,4 ms | 0 | 0 |
| Escaleritas · repetición | 119,99 | 119,72 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120,01 | 119,75 | 10,3 ms | 10,4 ms | 0 | 0 |
| Doctor Juan Díaz Rodríguez · repetición | 119,97 | 119,3 | 10,3 ms | 11,8 ms | 0 | 0 |
| Hoya del Enamorado · noche | 119,99 | 118,3 | 10,4 ms | 12,3 ms | 0 | 0 |
| Pintor Felo Monzón · noche | 117,42 | 101,9 | 16,7 ms | 18,6 ms | 69 | 127 |
| Hoya del Enamorado · atardecer | 102,55 | 82,6 | 18,1 ms | 25,6 ms | 397 | 458 |
| Pintor Felo Monzón · atardecer | 119,97 | 118,76 | 10,4 ms | 18 ms | 1 | 11 |

En 343,669 s se registraron **115,75 FPS de media y 82,6 en el peor segundo**. De 39.781 intervalos, 467 (1,174 %) superaron 16,77 ms. Ninguno superó 33,43 ms. El intervalo máximo fue de 25,6 ms. Se mantuvieron los 1920 × 1080 y no se registraron enlaces de programas WebGL después de iniciar la marcha.

Los cuatro recorridos cortos de la GC-23 y Hoya de noche cumplieron el presupuesto en esta tanda. El máximo de la repetición al norte subió de 10,4 a 11,8 ms. En Felo de noche el máximo bajó de 49,1 a 18,6 ms y se produjo a los 60,895 s. En Hoya al atardecer se concentraron 397 de los 467 excesos, con el peor segundo a partir de 15,487 s y el mayor intervalo a los 47,779 s. El objetivo estricto sigue abierto. Estas salidas varían entre intentos y la comparación no aísla el efecto de la nueva cadencia del cuadro.

## Cuadro de instrumentos y navegador en Felo

El [cuadro](../apps/web/cockpit.ts) conserva en memoria las escalas a la resolución de cada pantalla y dibuja encima las agujas, indicadores y lecturas. El [reloj de actualización](../apps/web/instrument-clock.ts) separa 40 ms las dos primeras renovaciones. El periodo nominal de cada pantalla sigue siendo 80 ms. Si un fotograma llega tarde y ambas están pendientes, se envían juntas y se recupera el desfase. Al volver a cabina se muestra la lectura actual y al salir de la marcha atrás se recupera el mapa sin espera.

![Cuadro en Alta, a 54 km/h y 2300 rpm](media/cuadro-50.png)

Se ensayaron los doce coches con dos resoluciones del cuadro, 405 posiciones de visibilidad y el paso de D1 a R y vuelta a D1 de día y de noche. Se corrigió la comprobación de la letra de marcha atrás, que leía coordenadas de la resolución inferior en el lienzo grande. La [prueba de cadencia](../tests/instrument-clock.test.ts) incluye saltos de tiempo y frecuencias de 30, 60, 90, 120 y 144 Hz.

Dos [salidas de diagnóstico](consola-50.json) de 88 m en Pintor Felo Monzón, con lluvia de 3 mm, tráfico alto, 1920 × 1080 y 22:38 en el simulador, en el Apple M2 Max. Cada fila corresponde a una ejecución con el observador de WebGL activo en Electron 45.8.2. La segunda incluye el cambio de la consola y es anterior al nuevo aparcamiento.

| Versión | Intervalos | Cuadro | Mapa | Ambos en el mismo intervalo | p95 de envío | p99 | Mayor intervalo |
|---|---:|---:|---:|---:|---:|---:|---:|
| `index-BG7vv7ZN` | 7.792 | 778 | 778 | 778 | 0,5 ms | 0,6 ms | 13,7 ms |
| `index-CWU8oLZy` | 7.754 | 758 | 762 | 5 | 0,2 ms | 0,6 ms | 17,5 ms |

El tiempo de envío suma el coste en CPU de las llamadas de transferencia de estos dos lienzos dentro de cada intervalo afectado. El máximo quedó en 1,5 ms. En la segunda salida hubo un exceso de presupuesto frente a cero en la primera, en un intervalo sin transferencia de las dos pantallas. El peor segundo pasó de 119,64 a 117,81 FPS. La menor coincidencia de las cargas está medida. Estas dos salidas no demuestran una mejora de FPS ni explican los picos anteriores de Felo.

Una tercera salida de 90 m en `index-BUgOo4RO` verificó el [observador reproducible](ingenieria.md#medir-las-cargas-del-cuadro-y-el-mapa). En 7.784 intervalos hubo 775 envíos de cada pantalla y una sola coincidencia. El p95 fue de 0,2 ms, el p99 de 0,6 ms y el máximo de envío de 1,4 ms. El mayor intervalo entre fotogramas fue de 15 ms. Esta salida también se excluye de las ocho ordinarias.

## Pasos y bordillos del aparcamiento de Guillermo

En los [dos pasillos](palmas.md#pasillos-del-aparcamiento-de-guillermo-santana-rivero), el trazado de cada paso determina las huellas, la solicitud de paso y el margen usado al ceder. La franja posterior de cada fila de plazas tiene dos caras. Al probar una rueda a 3 cm de la cara próxima, la opuesta también podía actuar y empujar en dirección equivocada. Ahora cada cara solo actúa hasta el centro del separador. Se comprueban los dos lados de ambos tramos con las doce carrocerías.

- La [prueba de circulación](../tests/guillermo-parking.test.ts) recorrió las dos barras con doce modelos en seco y con 3 mm de agua. En las 48 pasadas a 120 Hz, con entrada a 1,9 m/s, las 192 huellas alcanzaron cobertura total sobre pintura y recuperaron asfalto antes de las franjas. Los ejes llegaron con 1,342 a 1,717 s de diferencia. Son resultados del modelo.
- En ambas esperas se mantuvo el paso bloqueado 12 s y se comprobó que la persona cruzaba después, con la reserva de paso activa. El ensayo trata cada pasillo por separado. Queda enlazar el recorrido completo a través del desnivel y contrastar las prioridades en la calle.
- La distancia mínima en planta entre las carrocerías aparcadas fue de 0,722 m, con 0,169 m hasta el rectángulo de calzada de 3,90 m más próximo. Las plazas bajo los coches se han interpolado.
- La [sonda sobre los triángulos](../tools/check-guillermo.mjs) revisó 10.756 posiciones por escena en Chrome en Baja y Alta de día y en Alta de noche con lluvia. Hubo 834 muestras en los pasos y barras, 798 en sus huecos de asfalto, 2.760 en las divisiones de las plazas, 495 en la conexión y 80 en los separadores. Errores absolutos máximos de 4,49, 1,60, 3,44, 1,48 y 6,73 mm, respectivamente. Son diferencias entre superficies virtuales. En la primera comprobación de la escena completa, tres alcorques de OpenStreetMap se confundieron con el pavimento en Alta. Se identificaron sus rejillas conservando las tolerancias.

### Revisión de los giros hacia Guillermo

La [aproximación anterior](#giros-desde-el-aparcamiento-de-guillermo) a la derecha empezaba con las ruedas sobre el nuevo separador en los doce coches. El primer fallo acumuló 44 pasos de simulación con contacto. Se conserva esa posición en una [prueba de regresión](../tools/guillermo-turn.test.mjs). Ahora el ensayo sitúa la trasera de cada modelo delante del bordillo y comienza el giro derecho a 1 m/s por el menor espacio disponible. El izquierdo sigue empezando a 1,9 m/s. La modificación afecta al conductor de prueba.

| Giro | Ejecuciones en seco y lluvia | Distancia al STOP al parar | Margen adicional |
|---|---:|---:|---|
| Izquierda | 24 | 1,013 a 1,205 m | Parada entre 0,958 y 1,051 m antes de la línea del paso |
| Derecha | 24 | 0,871 a 1,214 m | Al menos 0,282 m hasta el eje de la calle |

En las 48 salidas no hubo contacto de rueda con bordillos. Durante la aproximación, el muestreo de las carrocerías cada 50 ms dio un margen mínimo de 8,45 cm frente al separador y los estacionados. Es un margen estrecho que requiere pruebas con posiciones desplazadas. El [visor local](../tools/guillermo-turn-view.mjs) incorpora las nuevas divisiones y la pintura de ambos pasos. Se comprobaron los 48 recorridos y los encuadres de aparcamiento, cruce y seguimiento en Chrome, Firefox y WebKit con anchos de 1360 y 390 píxeles.

```sh
node --import tsx --test tests/guillermo-parking.test.ts tools/guillermo-mesh.test.mjs tools/guillermo-turn.test.mjs
node --import tsx tools/guillermo-turn-view.mjs .cache/giros.html
```

## Alta en la revisión del acceso de Guillermo

Ocho salidas con la [compilación de producción](alta-49.json) `index-BG7vv7ZN` del 30 de diciembre de 2026. Se empleó el [mismo protocolo](ingenieria.md#repetir-las-ocho-mediciones-en-alta) en un Apple M2 Max, Electron 45.8.2, tráfico alto y lluvia con 3 mm de agua al inicio. En la GC-23 se repite el arranque en el mismo perfil. En Hoya y Felo se conduce de noche y al atardecer. El reloj del compositor incluye las esperas fuera del dibujo.

| Salida | Media FPS | Peor segundo FPS | Mayor intervalo | Excesos > 16,77 ms | Excesos previos |
|---|---:|---:|---:|---:|---:|
| Escaleritas · primer inicio | 120 | 119,77 | 10,4 ms | 0 | 63 |
| Escaleritas · repetición | 120 | 119,75 | 10,5 ms | 0 | 34 |
| Doctor Juan Díaz Rodríguez · primer inicio | 120 | 119,75 | 10,4 ms | 0 | 27 |
| Doctor Juan Díaz Rodríguez · repetición | 120 | 119,76 | 10,4 ms | 0 | 5 |
| Hoya del Enamorado · noche | 120 | 118,28 | 15 ms | 0 | 300 |
| Pintor Felo Monzón · noche | 114,48 | 99,82 | 49,1 ms | 127 | 126 |
| Hoya del Enamorado · atardecer | 100,28 | 70,5 | 32,3 ms | 458 | 304 |
| Pintor Felo Monzón · atardecer | 119,42 | 108,8 | 18,3 ms | 11 | 625 |

En 344,063 s hubo **114,6 FPS de media y 70,5 en el peor segundo**. De 39.430 intervalos, 596 (1,512 %) superaron el presupuesto y uno pasó de 33,43 ms. El valor máximo fue 49,1 ms. No hubo cambios de resolución ni programas enlazados en marcha.

Los [resultados anteriores](alta-47.json) se conservan para comparar una salida por condición. La variación entre pasadas impide atribuir todo el cambio a una sola modificación. Los cuatro trayectos cortos de la GC-23 y Hoya de noche cumplieron el presupuesto en esta ocasión. En Hoya al atardecer aumentaron los excesos, de 304 a 458. En Felo de noche hubo un pico de 49,1 ms a los 48,83 s, con el coche en marcha a unos 5 km/h. El objetivo estricto de fluidez sigue abierto.

### Repeticiones en Felo y Hoya con consultas de GPU

En el mismo equipo y con la misma compilación se registraron tres salidas adicionales en Alta con `--trace-gpu --trace-programs`. Las consultas y las mediciones de dibujo cambian la carga. Estas salidas se mantienen separadas de las ocho anteriores.

| Tramo | Intervalos | Media FPS | Peor segundo FPS | Excesos > 16,77 ms | Máximo de presentación | Mayor intervalo entre dibujos |
|---|---:|---:|---:|---:|---:|---:|
| Felo de noche · 1 | 7.805 | 119,98 | 118,75 | 1 | 18,3 ms | 13,9 ms |
| Felo de noche · 2 | 7.554 | 115,39 | 97,59 | 107 | 20,1 ms | 18,1 ms |
| Hoya al atardecer | 8.864 | 119,98 | 118,77 | 1 | 17,6 ms | 14,4 ms |

En las dos repeticiones de Felo de noche, entre los segundos 44 y 65, los mayores intervalos entre comienzos del dibujo fueron 13,4 y 18,1 ms. En la segunda, a los 56,11 s, se midieron 17 ms dentro del renderizado y 1,1 ms fuera, con la vista principal, el reflejo del firme, la captura del entorno y el retrovisor interior. El máximo de presentación de esa repetición, 20,1 ms a los 62,46 s, ocurrió en otro instante. El pico de 49,1 ms de la serie ordinaria sigue sin explicación. En Hoya se omitió una consulta de GPU. El salto de 458 retrasos a uno en Hoya demuestra la variabilidad entre repeticiones. Sigue pendiente medir varias salidas ordinarias consecutivas por condición.

## Cámaras y relieve en los pasos inferiores de la GC-23

Las [mediciones instrumentadas](camaras-49.json) distinguen tres revisiones del 30 de diciembre de 2026. Se usó un Apple M2 Max, Electron 45.8.2, 1920 × 1080, calidad alta, tráfico alto y lluvia con 3 mm iniciales. El ensayo recorre 628 m hacia el sur y 649 m hacia el norte. La prueba con reserva reducida comunica 4 GiB a la aplicación. La RAM instalada y la disponible para el sistema operativo no cambiaron.

Antes del ajuste, en `aa4dcf8`, las dos repeticiones al norte alcanzaron 117,06 FPS con reserva de 280 m y 117,01 con reserva completa. Los mayores intervalos fueron 25,5 y 17,7 ms. El pico previo de 316 ms [ya era intermitente](#gc-23-con-actualización-diferida-de-los-sectores-y-cristal-inclinado). Las pruebas siguientes no identifican una causa única.

En `62e8c9d` se distribuyó el cálculo de las normales en tandas de cinco filas. La [prueba de referencia](../tests/corridor.test.ts) compara posiciones, normales y esfera envolvente tras cambiar los datos del relieve y la dirección de marcha. En un ensayo aislado de 100 cruces entre dos cuadrículas con relieve sintético, la mediana del mayor coste por cruce pasó de 2,98 a 0,17 ms. Estos tiempos describen solo el trabajo del horizonte en Node.

En `5625ddc` se aprovechó la repetición de un instante de física para adelantar el refresco de un retrovisor próximo a su plazo. En la [secuencia sintética](../tests/fitting.test.ts) de 1.200 imágenes a 120 Hz con repeticiones, las coincidencias de al menos tres vistas auxiliares pasaron de cinco a cero. Las actualizaciones de espejos subieron de 480 a 511. A cadencia regular se mantuvieron las 228 actualizaciones en cinco segundos. No se modificaron los plazos, la escala de la imagen ni el método de cálculo de FPS.

| Sentido y reserva | Intervalos | Peor segundo | Mayor intervalo | Intervalos > 16,77 ms |
|---|---:|---:|---:|---:|
| Sur completa | 6.262 | 119,65 FPS | 10,8 ms | 0 |
| Norte completa | 6.480 | 119,71 FPS | 10,8 ms | 0 |
| Sur 280 m | 6.459 | 119,75 FPS | 10,4 ms | 0 |
| Norte 280 m | 6.461 | 119,75 FPS | 10,4 ms | 0 |

El sector `290_71` dio los siguientes percentiles 95 de CPU, en milisegundos. La columna de cada cámara considera solo sus actualizaciones. El tiempo total se calcula directamente sobre cada fotograma e incluye el trabajo ajeno a las cámaras. Cada fila representa una pasada.

| Sentido y reserva | Principal | Asfalto | Entorno | Interior | Laterales | Total | Imágenes con ≥ 3 vistas auxiliares |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sur completa | 1,9 | 1,5 | 2,2 | 1,9 | 2,2 | 6,6 | 14 de 1.389 |
| Norte completa | 2,7 | 2,5 | 2,2 | 1,7 | 2,5 | 7,3 | 0 de 1.408 |
| Sur 280 m | 1,8 | 1,4 | 2,1 | 1,9 | 2,0 | 6,2 | 13 de 1.389 |
| Norte 280 m | 2,7 | 2,3 | 2,1 | 2,0 | 2,3 | 7,5 | 21 de 1.408 |

Al norte con reserva reducida, el mayor tiempo de CPU dentro de la función de dibujo fue de 9,7 ms en `290_72` y de 9,8 ms en `290_69`. No se registraron programas gráficos nuevos. Queda repetir en sesiones largas y con presión de memoria real.

### GPU de Felo Monzón al atardecer

La salida con `--mall --sunset --trace-gpu --trace-programs` se hizo con el cambio del horizonte y antes del de espejos. Duró 65,421 s. El peor segundo fue de 96,49 FPS y 19 intervalos superaron 16,77 ms, con un máximo de 25,3 ms. El percentil 95 de las consultas de la cámara principal por segundo desde el 61 hasta el final fue de 9,871, 11,098, 8,832, 9,201 y 10,725 ms. El último segundo es parcial. El [registro](camaras-49.json) contiene las muestras y tiempos de cada cámara. Las consultas asíncronas se atribuyen al instante de envío y pueden incluir esperas. La carga del equipo varía y estos datos no permiten atribuir el cambio de FPS solo a los ajustes del juego.

## Ruedas y geometría en el acceso de Guillermo

La [sonda de la escena](../tools/check-guillermo.mjs) verificó 5.789 posiciones en cada una de las calidades baja y alta, incluidas 200 en la conexión del aparcamiento. No encontró huecos. Las discrepancias máximas al contrastar la cota de la malla con la superficie de referencia fueron 4,4 mm en las siete bandas, 1,7 mm en las demás líneas y 3,3 mm en los rebajes. Se encontraron 18,9 mm en la calzada, que incluye pintura elevada 16 mm para evitar solapamientos, y 16,1 mm en el acceso.

En la barra del aparcamiento se corrigió una discontinuidad de unos 14 mm cuando la malla pasaba de la avenida al arcén. Ahora se interpola la unión sobre un mismo perfil para los tres tramos. La [prueba de contacto](../tests/guillermo.test.ts) avanza en incrementos de 25 mm por el centro y ambos bordes de la barra. Comprueba que cada cambio de cota sea inferior a 2 mm. En las doce carrocerías se comprobó que la pintura bajo el eje delantero disminuye la adherencia en mojado mientras las ruedas traseras siguen en asfalto. [Vistas, fuentes y estimaciones](palmas.md#acceso-al-aparcamiento-de-guillermo-santana-rivero).

En otras 24 maniobras con los doce coches, en seco y con 3 mm de agua, se entró a 1,9 m/s, se frenó hasta mantener un segundo por debajo de 0,01 m/s y se volvió a arrancar. La esquina delantera más próxima se detuvo entre 1,03 y 1,19 m antes del borde de la línea. Al avanzar, la rueda derecha entró en contacto con la pintura entre 0,517 y 0,575 s antes que la izquierda. Ningún neumático tocó el bordillo. El ensayo termina después de que las dos ruedas delanteras crucen la barra. El [ensayo de giro](#giros-desde-el-aparcamiento-de-guillermo) prolonga la maniobra en dos direcciones.

### Giros desde el aparcamiento de Guillermo

Se ensayaron [48 incorporaciones](../tools/guillermo-turn.test.mjs) sin tráfico, con doce coches, dos sentidos y dos estados del firme. Cada una parte a 1,9 m/s, frena y mantiene un segundo a menos de 0,01 m/s antes de volver a acelerar. Las cuatro ruedas llegaron a apoyar más del 90 % de su huella sobre pintura en algún momento. No se detectó contacto de los neumáticos con los bordillos modelados.

| Destino | Maniobras | Distancia al STOP al parar | Resultado |
|---|---:|---:|---|
| Izquierda, hacia el paso de peatones | 24 | 1,03–1,19 m | Parada de un segundo entre 0,96 y 1,05 m antes del borde de la línea del paso |
| Derecha, hacia la curva | 24 | 1,01–1,17 m | Margen lateral mínimo de 0,287 m entre las esquinas de la carrocería y el eje modelado |

El [conductor de pruebas](../tools/guillermo-turn.mjs) controla freno, acelerador y dirección mediante el mismo integrador a 120 Hz. En una primera prueba, apuntar desde la aproximación oblicua hacia el centro del carril de la derecha llevó la carrocería sobre el eje aunque las ruedas libraran el bordillo. Para el giro a la derecha se ensayó otra aproximación, casi perpendicular a la barra, y se abrió la trayectoria al principio del giro. Los márgenes corresponden a estas dos trayectorias y al contorno virtual, sin incluir espejos. Faltan las colas de tráfico, la cesión a peatones y la verificación en el lugar. [Cómo reproducir las trayectorias](ingenieria.md#reproducir-las-salidas-de-guillermo).

## Alta con lluvia en el cristal inclinado

El 30 de diciembre de 2026 se ejecutó la [serie ordinaria de ocho pasadas](ingenieria.md#repetir-las-ocho-mediciones-en-alta) con la compilación `index-CSDmtNsI` en Electron 45.8.2 sobre el Apple M2 Max. Se seleccionaron 1920 × 1080, tráfico alto y 3 mm iniciales de agua. Se condujo con el juego de producción y sin grabación de pantalla. El agua varía durante la marcha. Las lecturas de `requestAnimationFrame` incluyen el coste de presentar la escena y la planificación del navegador. La medida del peor segundo desplaza una ventana desde cada fotograma hasta el primero que alcanza al menos 1.000 ms.

En 353,361 s se registraron **104,93 FPS de media y 65,92 FPS en el peor segundo**. Hubo 1484 intervalos de más de 16,77 ms entre 37.078 (4,002 %), 0 por encima de 33,43 ms y 0 por encima de 50 ms. La escena se mantuvo a 1920 × 1080 en los ocho recorridos. Se enlazaron 0 programas gráficos durante la marcha. El [informe de medición](alta-47.json) conserva las distancias, las velocidades de muestra y los cinco intervalos más largos de cada pasada, incluidos los que caen entre dos muestras.

| Salida | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Instante del pico en s | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas, perfil nuevo | 9,744 | 165 | 111,43 | 87,97 | 17,4 | 18,9 | 0,143 | 63 |
| Escaleritas, perfil reutilizado | 9,016 | 162 | 113,68 | 97,99 | 17,0 | 17,6 | 10,745 | 34 |
| Doctor Juan Díaz Rodríguez, perfil nuevo | 9,670 | 69 | 114,98 | 86,28 | 17,1 | 17,7 | 13,666 | 27 |
| Doctor Juan Díaz Rodríguez, perfil reutilizado | 10,452 | 70 | 119,02 | 113,91 | 9,4 | 17,5 | 2,799 | 5 |
| Hoya del Enamorado de noche | 6,015 | 78 | 106,80 | 70,41 | 17,4 | 25,9 | 65,682 | 300 |
| Pintor Felo Monzón de noche | 5,478 | 91 | 114,22 | 96,12 | 17,0 | 24,5 | 1,554 | 126 |
| Hoya del Enamorado al atardecer | 6,458 | 77 | 104,85 | 86,28 | 17,5 | 25,5 | 41,924 | 304 |
| Pintor Felo Monzón al atardecer | 5,292 | 96 | 84,45 | 65,92 | 17,7 | 33,3 | 65,383 | 625 |

La media divide el total de intervalos por el tiempo total de marcha. Las salidas urbanas y las dos primeras bocas son recorridos cortos. Los ensayos continuos de más de 600 m por la GC-23 se presentan por separado. Quedan excesos respecto al objetivo estricto de 60 FPS sin tirones. Las medidas de una sola máquina con otros procesos activos no permiten atribuir a la aplicación cada intervalo aislado ni asegurar el resultado en otro equipo.

### Comparación de las salidas urbanas

| Versión en Alta | Hoya noche | Felo noche | Hoya atardecer | Felo atardecer | Intervalos de más de 16,77 ms en las ocho salidas |
|---|---:|---:|---:|---:|---:|
| [Anterior, 16f7fcd090](alta-46.json) | 115,79 | 118,27 | 115,40 | 110,39 | 366 de 39.868 |
| [Calles y cristal vertical, 5ca4771782](alta-47-cristal-vertical.json) | 88,45 | 98,13 | 106,84 | 107,69 | 1.668 de 35.866 |
| [Calles y cristal inclinado, 6db063b7b3](alta-47.json) | 106,80 | 114,22 | 104,85 | 84,45 | 1.484 de 37.078 |

Las cuatro columnas centrales indican FPS medios. Se repitieron los mismos mandos en el mismo M2 Max en distintos momentos. La pasada intermedia de Felo de noche llegó a 54,51 FPS en una ventana de un segundo. En la del atardecer hubo una reducción a 1728 × 972. La versión con lluvia sobre todo el parabrisas mantuvo los 1080p y superó 60 FPS en todas las ventanas de un segundo, con más intervalos largos que la revisión anterior al trabajo de calles. En particular, el peor segundo de Felo al atardecer comenzó a los 61,74 s y el mayor intervalo de 33,3 ms llegó a los 65,38 s. La carga de los otros procesos, la duración de la pasada y el estado de la caché variaron. Estas observaciones no aíslan el coste del efecto de lluvia.

## GC-23 con actualización diferida de los sectores y cristal inclinado

El 30 de diciembre de 2026 se volvió a probar el corredor en ambos sentidos con la compilación `index-CSDmtNsI`. El coche siguió los once ejes mediante dirección y pedales. Se atravesaron los dos pasos inferiores sin reinicios ni colisiones. Los [registros del diagnóstico](gc23-corredor-47.json) conservan la geometría, los cambios de sector, los tiempos y las lecturas de memoria. El equipo fue el M2 Max en Electron 45.8.2, en alta, con tráfico alto y lluvia a las 22:38.

| Reserva | Sentido | Carga en s | Intervalos | Media en FPS | Peor segundo | P99 en ms | Pico en ms | >16,77 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Completa | Sur, 628 m | 9,448 | 5.983 | 111,37 | 66,89 | 17,1 | 25,1 | 112 |
| Completa | Norte, 649 m | 10,027 | 5.881 | 108,25 | 69,88 | 17,3 | 25,0 | 187 |
| 280 m | Sur, 628 m | 6,921 | 5.969 | 110,97 | 79,99 | 17,2 | 18,9 | 103 |
| 280 m | Norte, 649 m | 7,831 | 5.791 | 107,07 | 36,97 | 18,7 | 316,3 | 193 |

Con la reserva completa hubo 299 intervalos por encima de 16,77 ms entre 11.864. Los picos del primer ensayo anterior a estas mejoras de la GC-23 eran 135,5 ms al sur y 150,6 ms al norte. Los cambios incluyen la preparación del corredor al inicio, el reparto del cálculo del terreno, la preparación de los coches y el adelanto de las consultas al controlador. Las diferencias entre pasadas incluyen variaciones de carga y no se pueden atribuir por completo a un cambio concreto.

La reserva de 280 m se obtuvo cambiando la memoria declarada de 32 a 4 GiB en el mismo Mac. Hubo 296 intervalos por encima del umbral entre 11.760. La prueba simula la selección de sectores, con menor detalle posible a distancia. Sigue pendiente medir en un equipo con 4 GiB físicos. Los cuatro recorridos conservaron 1920 × 1080 y no enlazaron programas nuevos en marcha.

La pasada al norte con reserva de 280 m presentó **siete intervalos superiores a 50 ms y un máximo de 316,3 ms**. El peor segundo dio 36,97 FPS. El registro de dibujo incluye dos pausas a 95,52 y 578,08 m de la salida, poco después de los cambios a los sectores `290_72` y `290_69`. La primera incluye 107,7 ms en el espejo lateral. En la segunda se registraron 137,3 ms en el reflejo del pavimento y 202,5 ms fuera de la función de dibujo. En este intervalo entre dibujos coinciden varios fotogramas tardíos. No hubo enlaces de programas nuevos durante la marcha. Es necesario repetir el recorrido y medir la gestión de memoria y los recursos de esos dos sectores para aislar la causa.

### Dibujo entre los dos pasos inferiores

En las dos travesías con reserva completa, el peor segundo comenzó a los 26,93 y 25,86 s, en el sector `290_71`. El coche ya había entrado en ese sector a los 19,70 y 20,17 s, respectivamente. El desfase indica que conviene separar el estudio del cambio de sector del trabajo por fotograma dentro de la misma zona.

| Dentro del sector | Sur | Norte |
|---|---:|---:|
| Distancia desde la salida en el mayor intervalo entre dibujos | 340,11 m | 332,89 m |
| Duración entre comienzos de dibujo | 24,7 ms | 22,4 ms |
| Tiempo en la función de dibujo | 19,7 ms | 17,8 ms |
| Vista principal | 3,9 ms | 4,8 ms |
| Reflejo de la calzada | Sin actualización | 3,8 ms |
| Captura del entorno | 3,3 ms | 2,5 ms |
| Retrovisor interior | 3,2 ms | Sin actualización |
| Retrovisor lateral | 2,9 ms | 2,1 ms |

En toda la travesía coincidieron tres o más pases auxiliares en 196 de 5.986 dibujos hacia el sur y en 256 de 5.885 hacia el norte. Los contadores pertenecen al [diagnóstico de dibujo](../tools/scene-study.mjs) y cubren también el margen de inicio y final. Los tiempos se toman en el hilo del navegador y pueden incluir esperas. No miden por separado el coste de GPU de cada cámara. El registro `render` del [informe](gc23-corredor-47.json) conserva los ocho intervalos entre dibujos más largos por pasada, las cámaras actualizadas y la distancia recorrida.

## Lluvia desde el asiento del conductor

En Hoya se compararon parejas de imágenes a la misma hora y en la misma posición. En cada pareja sólo se retiró la película del parabrisas. Se cuenta un píxel si el canal verde cambia en más de cinco niveles sobre 255, antes de comprimir la captura. El [ensayo](../tools/windscreen.mjs) usa diez franjas sucesivas del 4 % de la altura de imagen entre el 30 y el 59 % del ancho. En la primera comprobación las tres primeras franjas, desde el 2,5 % de la altura, daban cero en las tres vistas. Para excluir el guarnecido se desplazó el inicio de la medición final al 3,5 %. Entre el 3,5 y el 14,5 % ambas mediciones se solapan.

| Vista | Primera franja | Segunda | Tercera | Centro antes del barrido | Centro tras 0,45 s | Por encima del barrido a los 0,45 s |
|---|---:|---:|---:|---:|---:|---:|
| Alta de día, 1440 × 900 | 6,05 % | 5,25 % | 4,87 % | 5,62 % | 0,025 % | 4,34 % |
| Baja de día, 1080 × 675 | 7,14 % | 6,26 % | 6,07 % | 6,55 % | 0 % | 5,41 % |
| Alta de noche, 1440 × 900 | 4,25 % | 4,10 % | 3,35 % | 4,65 % | 0 % | 2,91 % |

El primer ajuste dibujaba gotas sobre el techo porque el plano cortaba el guarnecido. Tras corregir la [prueba de profundidad](ingenieria.md#gotas-hasta-el-borde-superior-del-parabrisas), las tres vistas dieron cero píxeles por encima del umbral en las zonas del techo, el retrovisor interior y el salpicadero. Los porcentajes miden cambios visibles de imagen. Dependen de la luz y del fondo, y no equivalen a volumen de agua.

| Antes | Cristal inclinado |
|---|---|
| [![Zona seca entre los montantes](media/parabrisas-antes-47.jpg)](media/parabrisas-antes-47.jpg) | [![Gotas hasta el borde superior](media/parabrisas-47.jpg)](media/parabrisas-47.jpg) |
| Durante el barrido | En Hoya de noche |
| [![Los limpias dejan agua por encima de su arco](media/parabrisas-barrido-47.jpg)](media/parabrisas-barrido-47.jpg) | [![Gotas en la cabina de noche](media/parabrisas-noche-47.jpg)](media/parabrisas-noche-47.jpg) |

## Pedal y volante en Escaleritas

El [ensayo de frenada](ingenieria.md#comparar-el-pedal-y-el-giro-en-las-ocho-bocas) parte de dos estados de agua de 0,8 y 1,5 mm. Se reproduce la misma entrada de volante con ambos signos. Dentro de cada pareja la velocidad inicial al pisar el pedal es idéntica. Las diferencias se calcularon sobre la distancia recorrida hasta detenerse.

Con el Urbano a 50,98 km/h, giro a la izquierda y 82 % de pedal, antes se recorrían 15,628 y 16,821 m. La diferencia era de 119,35 cm, de los que el análisis de efectos atribuía 116,90 cm al alivio de presión por giro. La variación de adherencia entre ruedas se pondera ahora respecto al caudal de descarga de un paso del ABS. La misma pareja dio 14,947 y 15,046 m, con una diferencia de 9,87 cm y una contribución de 4,84 cm del alivio por giro. Hacia la derecha se midieron 14,923 y 15,059 m. El indicador de estabilidad exige intervención efectiva. En marcha atrás se invierte la selección de la rueda para obtener el par corrector.

- En el tramo 56649 se ensayaron 33 posiciones de pedal desde el 78 al 86 %, cada 0,25 puntos porcentuales, en ambos sentidos de giro y con los doce coches. El mayor salto entre puntos contiguos para una misma película fue de 4,006 cm. Sólo en el Urbano a la izquierda, antes del ajuste se habían medido 100,634 cm. Los 66 grupos del Urbano coincidieron con la ejecución independiente.
- En las ocho bocas se probaron el 82 y el 100 % del pedal en los doce coches y en ambos sentidos de giro. En los 384 grupos, la mayor película alargó la frenada entre 6,939 y 21,539 cm. El menor margen respecto al coche delantero fue de 2,520 m.
- El [registro](gc23-pedal-47.json) contiene 792 grupos en Escaleritas y 384 en las ocho bocas. Cada grupo incluye 34 integraciones de referencia y de separación de efectos, 39.984 en total. Los 24 grupos que se repiten al 82 % entre las dos series se usaron para verificar la igualdad de los resultados. El barrido y la serie de ocho bocas con el Urbano se repitieron de forma independiente. La estabilidad numérica no demuestra que las distancias correspondan a un coche real.

## Retirada en las curvas de Donante

En la [prueba de las dos curvas](../tests/donante-bend.test.ts), una Furgoneta ligera y un Urbano avanzan uno hacia otro a 1,65 m/s de consigna. La furgoneta entra en la curva de encuentro por los dos sentidos posibles, en los pasillos oriental y occidental y en seco y con 3 mm de agua. Los dos vehículos frenan cuando la separación entre las cajas baja de 5 m. Tras 1,5 s detenidos, la furgoneta selecciona R y retrocede por la curva hasta pararse. En los ocho encuentros se usaron los mandos y la física a 120 Hz sin reposiciones.

| Magnitud | Resultado de los ocho encuentros |
|---|---:|
| Separación mínima entre ambos vehículos | 4,187 m |
| Separación mínima de los aparcados | 1,475 m |
| Retroceso medido sobre la guía | 5,841 a 5,912 m |
| Giro de la carrocería durante la retirada | 24,58° a 42,92° |
| Desviación transversal máxima del eje trasero | 7,87 cm |
| Menor carga de rueda | 950 N |

Se comprobó tras cada integración el apoyo en el firme y el contacto con los bordillos. En otra serie de ocho encuentros, se sustituyó el volumen estático de un aparcado por su vehículo en la misma posición y orientación. Al iniciarse la retirada de la furgoneta, el tercero salió hacia delante en el pasillo oriental o en marcha atrás en el occidental. La maniobra termina con el coche detenido transversalmente en el pasillo.

| Tercer coche | Mínimo | Máximo |
|---|---:|---:|
| Salida medida desde el centro inicial | 4,350 m | 4,508 m |
| Margen de la carrocería una vez rebasada la marca de la plaza | 0,342 m | 0,610 m |
| Menor separación de los otros dos en la maniobra | 3,106 m | 9,131 m |
| Menor separación de los aparcados | 2,222 m | 5,755 m |
| Tiempo con ambos coches en movimiento simultáneo por encima de 0,2 m/s | 4,125 s | 5,683 s |

La prueba utiliza plazas que dan al pasillo correspondiente. Una salida de ensayo hacia el pasillo opuesto encontró el bordillo longitudinal a los 0,885 m y se descartó ese recorrido. Los conductores están programados para la prueba. Siguen pendientes decidir la prioridad de retirada en tráfico autónomo, terminar el giro desde la plaza, simular peatones próximos y contrastar la anchura con retrovisores.

## Del parque a la calzada de Guillermo

La [comprobación de malla](../tools/guillermo-mesh.test.mjs) muestreó los dos niveles de calidad por separado. En cada uno se contrastaron 666 posiciones en las franjas, 813 en las demás líneas, 1.122 en los dos rebajes, 996 en calzada, 475 en acera y 23 en alcorques. Un primer barrido encontró el final del pavimento antes de llegar al último alcorque. Se prolongó el relleno bajo la rejilla y se repitieron los 4.095 puntos por nivel.

La máxima diferencia vertical entre el nivel esperado y el triángulo de la escena fue de 4,4 mm en las franjas, 1,7 mm en las demás líneas y 3,3 mm en los rebajes. Se detectaron 18,9 mm en calzada, que incluye pintura elevada 16 mm para el dibujo, 24,2 mm en las baldosas y 29,2 mm en los alcorques. Son diferencias internas del modelo. La [prueba de circulación](../tests/guillermo.test.ts) verificó el cruce en ambos sentidos, en seco y mojado, la espera de los dos coches detrás de sus líneas y la reanudación. Los [ensayos de los rebajes](../tests/pilar-ramps.test.ts) cubren ahora 28 lados de paso en el sector.

## Alta tras preparar los parámetros de las carrocerías

El 30 de diciembre de 2026 se ejecutó la [serie ordinaria de ocho pasadas](ingenieria.md#repetir-las-ocho-mediciones-en-alta) con la compilación `index-C6AxmQ6C` en Electron 45.8.2 sobre el Apple M2 Max. Se seleccionaron 1920 × 1080, tráfico alto y 3 mm iniciales de agua. Se condujo con el juego de producción y sin grabación de pantalla. El agua varía durante la marcha. Las lecturas de `requestAnimationFrame` incluyen el coste de presentar la escena y la planificación del navegador. La medida del peor segundo desplaza una ventana desde cada fotograma hasta el primero que alcanza al menos 1.000 ms.

En 344,974 s se registraron **115,57 FPS de media y 97,91 FPS en el peor segundo**. Hubo 366 intervalos de más de 16,77 ms entre 39.868 (0,918 %), 0 por encima de 33,43 ms y 0 por encima de 50 ms. La escena se mantuvo a 1920 × 1080 en los ocho recorridos. Se enlazaron 0 programas gráficos durante la marcha. El [informe de medición](alta-46.json) conserva las distancias, las velocidades de muestra y los cinco intervalos más largos de cada pasada, incluidos los que caen entre dos muestras.

| Salida | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Instante del pico en s | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas, perfil nuevo | 8,363 | 156 | 115,93 | 97,91 | 16,7 | 17,7 | 17,766 | 17 |
| Escaleritas, perfil reutilizado | 8,394 | 155 | 119,94 | 118,87 | 9,4 | 16,6 | 14,401 | 0 |
| Doctor Juan Díaz Rodríguez, perfil nuevo | 9,319 | 68 | 116,56 | 106,95 | 16,7 | 17,7 | 8,650 | 14 |
| Doctor Juan Díaz Rodríguez, perfil reutilizado | 9,198 | 68 | 119,42 | 113,91 | 9,4 | 16,8 | 11,300 | 1 |
| Hoya del Enamorado de noche | 5,315 | 72 | 115,79 | 98,76 | 16,7 | 19,9 | 32,363 | 67 |
| Pintor Felo Monzón de noche | 5,178 | 91 | 118,27 | 105,88 | 16,6 | 17,7 | 15,817 | 34 |
| Hoya del Enamorado al atardecer | 5,533 | 72 | 115,40 | 98,58 | 16,8 | 24,9 | 17,338 | 88 |
| Pintor Felo Monzón al atardecer | 5,155 | 88 | 110,39 | 98,98 | 17,2 | 25,0 | 17,375 | 145 |

La media divide el total de intervalos por el tiempo total de marcha. Las salidas urbanas y las dos primeras bocas son recorridos cortos. Los ensayos continuos de más de 600 m por la GC-23 se presentan por separado. Quedan excesos respecto al objetivo estricto de 60 FPS sin tirones. Las medidas de una sola máquina con otros procesos activos no permiten atribuir a la aplicación cada intervalo aislado ni asegurar el resultado en otro equipo.

La salida de Hoya de noche tuvo un pico de 19,9 ms, a los 32,363 s. En la serie anterior se habían medido 33,3 ms a los 4,888 s. El [estudio del primer reflejo](#primer-reflejo-de-tráfico-en-hoya) separa las pausas de consulta al controlador del resto del dibujo.

El intervalo más largo de esta serie se registró en Pintor Felo Monzón al atardecer a los 17,375 s. El peor segundo comenzó a los 13,591 s en Escaleritas de noche. Las pruebas del visor del parque en Chrome con GPU desactivada coincidieron con el cambio de perfil de Doctor Juan Díaz Rodríguez. El ordenador mantuvo otras aplicaciones abiertas.

## GC-23 tras adelantar la consulta de materiales

El 30 de diciembre de 2026 se volvió a probar el corredor en ambos sentidos con la compilación `index-C6AxmQ6C`. El coche siguió los once ejes mediante dirección y pedales. Se atravesaron los dos pasos inferiores sin reinicios ni colisiones. Los [registros del diagnóstico](gc23-corredor-46.json) conservan la geometría, los cambios de sector, los tiempos y las lecturas de memoria. El equipo fue el M2 Max en Electron 45.8.2, en alta, con tráfico alto y lluvia a las 22:38.

| Reserva | Sentido | Carga en s | Intervalos | Media en FPS | Peor segundo | P99 en ms | Pico en ms | >16,77 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Completa | Sur, 628 m | 8,555 | 6.291 | 119,79 | 116,88 | 9,4 | 17,6 | 4 |
| Completa | Norte, 649 m | 9,171 | 6.385 | 117,88 | 93,99 | 16,6 | 25,0 | 19 |
| 280 m | Sur, 628 m | 5,754 | 6.280 | 119,98 | 118,88 | 9,4 | 16,6 | 0 |
| 280 m | Norte, 649 m | 6,647 | 6.472 | 119,15 | 103,99 | 9,4 | 17,7 | 10 |

Con la reserva completa hubo 23 intervalos por encima de 16,77 ms entre 12.676. Los picos del primer ensayo anterior a estas mejoras de la GC-23 eran 135,5 ms al sur y 150,6 ms al norte. Los cambios incluyen la preparación del corredor al inicio, el reparto del cálculo del terreno, la preparación de los coches y el adelanto de las consultas al controlador. Las diferencias entre pasadas incluyen variaciones de carga y no se pueden atribuir por completo a un cambio concreto.

La reserva de 280 m se obtuvo cambiando la memoria declarada de 32 a 4 GiB en el mismo Mac. Hubo 10 intervalos por encima del umbral entre 12.752. La prueba simula la selección de sectores, con menor detalle posible a distancia. Sigue pendiente medir en un equipo con 4 GiB físicos. Los cuatro recorridos conservaron 1920 × 1080 y no enlazaron programas nuevos en marcha.

## Primer reflejo de tráfico en Hoya

En Hoya del Enamorado, el mayor intervalo de la [serie anterior](alta-45.json) alcanzó 33,3 ms de noche, a los 4,888 s. En una repetición instrumentada, hacia los 7,22 m, dibujar una cara del mapa de reflejos consumió 28,8 ms de los 33,5 ms de CPU del dibujo. El alta del coche 9496, cuatro fotogramas antes, había tardado 0,5 ms. Se identificó la primera pieza que llegaba al reflejo por su pertenencia al coche y por sus 5.970 vértices.

Se hicieron [siete salidas breves](hoya-reflejo-46.json) con instrumentación temporal. Las dos de referencia reprodujeron la pausa. El programa ya existía al iniciar la marcha. Cuando Three empezó a usarlo llamó a `getProgramInfoLog`, una consulta al controlador que puede esperar a que avance la GPU. El tiempo de esa llamada está incluido en el tiempo de dibujo de la pieza. Las duraciones corresponden al hilo de JavaScript y pueden incluir esperas.

| Variante | Duración de la consulta más larga en la primera pieza | Dibujo de la pieza | Mayor intervalo de pantalla por salida |
|---|---:|---:|---:|
| Referencia sin adelantar la lectura | 24,6 y 19,4 ms | 25,5 y 20,4 ms | 32,9 y 34,1 ms |
| Lectura al empezar a medir | Sin llamada | 0,2 y 0,3 ms | 32,7 y 41,4 ms |
| Lectura en la carga y repetición al medir | Sin llamada | 0,2 ms | 9,4 ms |
| Lectura solo en la carga | Sin llamada | 0,3 y 0,3 ms | 17,6 y 17,4 ms |

El primer intento adelantó la consulta al inicio de la medición. La preparación de los ocho programas ya enlazados ocupó 30,1 y 29,2 ms en dos repeticiones. La aplicación ahora solicita los parámetros de los programas de carrocería al terminar el enlace, antes de mostrar la primera cámara. Si se agota el tiempo de espera del enlace se mantiene el comportamiento anterior. Se conserva la comprobación de errores gráficos y se mantienen la resolución, la geometría y la cadencia de actualización de los reflejos.

El banco de pruebas usó versiones temporales en un M2 Max, a las 22:38 del simulador, en alta, con tráfico alto y 3 mm iniciales de agua. Durante parte del ensayo también se trabajó en la compilación. Se guardan estas muestras aparte de la serie ordinaria. La mejora en el primer dibujo de esta pieza requiere nuevas comprobaciones en otras GPU.

## Alta con reserva de sectores según la memoria

El 30 de diciembre de 2026 se ejecutó la [serie ordinaria de ocho pasadas](ingenieria.md#repetir-las-ocho-mediciones-en-alta) con la compilación `index-CkuZaWlW` en Electron 45.8.2 sobre el Apple M2 Max. Se seleccionaron 1920 × 1080, tráfico alto y 3 mm iniciales de agua. Se condujo con el juego de producción y sin grabación de pantalla. El agua varía durante la marcha. Las lecturas de `requestAnimationFrame` incluyen el coste de presentar la escena y la planificación del navegador. La medida del peor segundo desplaza una ventana desde cada fotograma hasta el primero que alcanza al menos 1.000 ms.

En 344,424 s se registraron **112,39 FPS de media y 90,24 FPS en el peor segundo**. Hubo 660 intervalos de más de 16,77 ms entre 38.711 (1,705 %), 0 por encima de 33,43 ms y 0 por encima de 50 ms. La escena se mantuvo a 1920 × 1080 en los ocho recorridos. Se enlazaron 0 programas gráficos durante la marcha. El [informe de medición](alta-45.json) conserva las distancias, las velocidades de muestra y los cinco intervalos más largos de cada pasada, incluidos los que caen entre dos muestras.

| Salida | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Instante del pico en s | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas, perfil nuevo | 8,529 | 157 | 119,69 | 117,87 | 9,4 | 17,6 | 14,374 | 2 |
| Escaleritas, perfil reutilizado | 8,423 | 157 | 118,35 | 106,00 | 16,6 | 17,6 | 16,317 | 8 |
| Doctor Juan Díaz Rodríguez, perfil nuevo | 9,172 | 68 | 117,89 | 112,91 | 16,7 | 17,4 | 11,921 | 11 |
| Doctor Juan Díaz Rodríguez, perfil reutilizado | 9,453 | 68 | 114,85 | 104,90 | 16,7 | 17,7 | 12,999 | 14 |
| Hoya del Enamorado de noche | 5,338 | 74 | 113,34 | 96,59 | 17,0 | 33,3 | 4,888 | 122 |
| Pintor Felo Monzón de noche | 5,371 | 88 | 118,14 | 109,98 | 16,6 | 17,7 | 52,941 | 36 |
| Hoya del Enamorado al atardecer | 5,581 | 70 | 102,52 | 90,24 | 17,5 | 25,1 | 35,129 | 322 |
| Pintor Felo Monzón al atardecer | 5,272 | 88 | 111,11 | 101,96 | 17,1 | 25,0 | 50,680 | 145 |

La media divide el total de intervalos por el tiempo total de marcha. Las salidas urbanas y las dos primeras bocas son recorridos cortos. Los ensayos continuos de más de 600 m por la GC-23 se presentan por separado. Quedan excesos respecto al objetivo estricto de 60 FPS sin tirones. Las medidas de una sola máquina con otros procesos activos no permiten atribuir a la aplicación cada intervalo aislado ni asegurar el resultado en otro equipo.

El mayor intervalo, de 33,3 ms a los 4,888 s, correspondió a Hoya de noche. En esa misma salida el peor segundo llegó a los 40,118 s. La menor cadencia de la serie se dio en Hoya al atardecer, entre los 44,241 y los 45,250 s. Durante la segunda salida de Doctor Juan Díaz Rodríguez se probó también el plano de sectores en un navegador sin aceleración de GPU. Los demás procesos del equipo variaron entre pasadas. La preparación de 280 m se activa únicamente en la prueba de memoria declarada de 4 GiB dentro de esta comparativa. Las ocho salidas ordinarias usaron el valor habitual del equipo.

## Diagnóstico de la GC-23 según la memoria

### Pasos inferiores con la memoria del Mac

En este diagnóstico de la GC-23 se mantuvo el valor de memoria declarado por Electron en el Apple M2 Max. La [reserva completa](ingenieria.md#recorrer-ambos-pasos-inferiores-sin-reiniciar) incluyó 52 sectores al iniciar la marcha hacia el sur y 55 hacia el norte. Se condujo en alta con tráfico alto y lluvia a las 22:38. Se cruzaron los dos pasos inferiores sin reinicios ni colisiones y se mantuvo la resolución de 1920 × 1080. El [registro](gc23-corredor-45.json) guarda los once ejes, sus extremos y las cuatro secuencias de dos recorridos, incluidas las series de comparación.

| Sentido | Carga en s | Intervalos | Media en FPS | Peor segundo | P99 en ms | Pico en ms | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sur, 628 m | 8,573 | 6.162 | 116,95 | 76,93 | 16,6 | 25,0 | 32 |
| Norte, 649 m | 9,413 | 6.420 | 118,41 | 98,24 | 16,1 | 17,6 | 23 |

De los 12.582 intervalos, 55 superaron 16,77 ms. No hubo enlaces de programas gráficos en marcha. El máximo de la [pasada anterior](#cruce-de-la-gc-23-con-el-tráfico-preparado) había sido de 16,7 ms en ambos sentidos con el mismo algoritmo de reserva. La mayor pausa de esta repetición comenzó a los 8,683 s hacia el sur. La duración del peor segundo y las pausas aisladas varían entre ensayos en un mismo equipo.

### Prueba de la GC-23 con 4 GiB declarados

Se cambió el valor que la aplicación lee en `navigator.deviceMemory` de 32 a 4 en el M2 Max. La memoria física, el sistema operativo y la GPU se mantuvieron. Esta comparación mide cómo influye la estrategia de carga y queda pendiente su validación en equipos de 4 GiB.

Con la [preparación de una sola fila adicional](gc23-memoria-44.json) en `index-Cn8rksal`, la primera pasada hacia el sur coincidió con el empaquetado. Su máximo fue de 134,3 ms. Hacia el norte llegó a 207,6 ms. En la repetición sin empaquetado, los intervalos mayores comenzaron a los 32,738 y 32,301 s, cerca de cambios de sector. Durante la marcha se incorporaron cuatro y ocho programas gráficos. La resolución se redujo en ambas direcciones.

La [reserva de 280 m](ingenieria.md#recorrer-ambos-pasos-inferiores-sin-reiniciar) en `index-CkuZaWlW` cubre los dos arcenes con 34 sectores hacia el sur y 38 hacia el norte. La prueba de cobertura recorre a intervalos de un metro ambos lados y el centro de las dos calzadas. Más allá de los 280 m de los márgenes puede haber menos detalle de calle. En los dos trayectos se conservaron los 1920 × 1080 y se enlazaron cero programas gráficos en marcha. El [registro](gc23-corredor-45.json) guarda los tiempos de paso por sector y las lecturas de memoria de Electron.

| Reserva y sentido | Carga en s | FPS medios | Peor segundo | Pico en ms | >16,77 ms | >50 ms |
|---|---:|---:|---:|---:|---:|---:|
| Fila adicional, sur | 10,889 | 92,57 | 29,00 | 249,9 | 428 | 10 |
| Reserva de 280 m, sur | 6,881 | 119,38 | 102,98 | 18,9 | 10 | 0 |
| Fila adicional, norte | 7,849 | 114,84 | 43,28 | 158,3 | 72 | 3 |
| Reserva de 280 m, norte | 6,588 | 117,22 | 95,92 | 20,4 | 37 | 0 |

De 12.645 intervalos, 47 superaron 16,77 ms frente a 500 de 11.168 en la repetición anterior. En las muestras de Electron, el mayor tamaño residente del proceso de renderizado pasó de 2.049 a 1.700 MiB hacia el sur y de 2.152 a 1.873 MiB hacia el norte. En el proceso de GPU pasó de 930 a 875 MiB y de 922 a 956 MiB, respectivamente. Son máximos de las muestras y pueden incluir memoria compartida. La memoria residente del proceso de GPU no mide directamente la memoria de vídeo.

## Alta con los modelos de tráfico preparados

El 30 de diciembre de 2026 se ejecutó la [serie ordinaria de ocho pasadas](ingenieria.md#repetir-las-ocho-mediciones-en-alta) con la compilación `index-Cn8rksal` en Electron 45.8.2 sobre el Apple M2 Max. Se seleccionaron 1920 × 1080, tráfico alto y 3 mm iniciales de agua. Se condujo con el juego de producción y sin grabación de pantalla. El agua varía durante la marcha. Las lecturas de `requestAnimationFrame` incluyen el coste de presentar la escena y la planificación del navegador. La medida del peor segundo desplaza una ventana desde cada fotograma hasta el primero que alcanza al menos 1.000 ms.

En 348,647 s se registraron **111,81 FPS de media y 81,26 FPS en el peor segundo**. Hubo 821 intervalos de más de 16,77 ms entre 38.981 (2,106 %), 0 por encima de 33,43 ms y 0 por encima de 50 ms. La escena se mantuvo a 1920 × 1080 en los ocho recorridos. Se enlazaron 0 programas gráficos durante la marcha. El [informe de medición](alta-44.json) conserva las distancias, las velocidades de muestra y los cinco intervalos más largos de cada pasada, incluidos los que caen entre dos muestras.

| Salida | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Instante del pico en s | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas, perfil nuevo | 8,240 | 156 | 119,49 | 114,89 | 9,4 | 17,6 | 14,499 | 3 |
| Escaleritas, perfil reutilizado | 8,562 | 155 | 120,00 | 119,87 | 9,4 | 9,5 | 9,708 | 0 |
| Doctor Juan Díaz Rodríguez, perfil nuevo | 9,253 | 68 | 118,94 | 110,89 | 9,4 | 17,6 | 10,916 | 2 |
| Doctor Juan Díaz Rodríguez, perfil reutilizado | 9,447 | 68 | 115,93 | 102,90 | 16,7 | 17,7 | 8,524 | 12 |
| Hoya del Enamorado de noche | 5,600 | 72 | 111,63 | 91,62 | 17,2 | 22,7 | 41,480 | 185 |
| Pintor Felo Monzón de noche | 5,349 | 92 | 118,55 | 104,99 | 16,5 | 17,7 | 53,303 | 31 |
| Hoya del Enamorado al atardecer | 5,321 | 74 | 109,88 | 86,56 | 17,2 | 32,9 | 4,793 | 207 |
| Pintor Felo Monzón al atardecer | 5,324 | 92 | 100,54 | 81,26 | 17,6 | 25,1 | 62,955 | 381 |

La media divide el total de intervalos por el tiempo total de marcha. Las salidas urbanas y las dos primeras bocas son recorridos cortos. Los ensayos continuos de más de 600 m por la GC-23 se presentan por separado. Quedan excesos respecto al objetivo estricto de 60 FPS sin tirones. Las medidas de una sola máquina con otros procesos activos no permiten atribuir a la aplicación cada intervalo aislado ni asegurar el resultado en otro equipo.

En Hoya al atardecer el intervalo de 32,9 ms comenzó a los 4,793 s. El peor segundo de esa salida se produjo más tarde, entre los 60,821 y los 61,826 s, con 87 intervalos y 86,56 FPS. En Felo de noche el máximo en la ventana de la muestra 31 pasó de 34,3 a 17,3 ms. Durante esta serie había menos carga de otros programas gráficos que en la anterior. Para comprobar cuánto costó crear el coche cercano en ese instante se usó una [traza independiente](#activación-del-tráfico-en-pintor-felo-monzón).

## Activación del tráfico en Pintor Felo Monzón

En la [serie anterior](#fluidez-de-la-cabina-en-alta) y las dos repeticiones nocturnas desde los ZIP se observó una pausa entre los 55,92 y los 56,32 s cerca del centro comercial. A los 82,1 m de marcha la construcción de un coche de tráfico tardó **18,1 ms** dentro de una llamada de dibujo de 28,7 ms. La cámara seguía en el sector 283_74 y se mantuvo el mismo conjunto de programas gráficos.

En alta, al preparar la salida con tráfico se crean los ocho modelos que pueden pasar de silueta lejana a coche detallado y los 24 interiores distintos. Se devuelve el control al navegador entre carrocerías. En el recorrido con la corrección, la incorporación a los 83,1 m tardó **0,6 ms**. De las seis altas observadas durante esa pasada, la más larga fue de 0,7 ms. En la traza anterior solo se registraban las de más de 3 ms. El [registro](felo-trafico-44.json) conserva las dos ventanas y las duraciones de las llamadas. Los números de fotograma de las sondas comienzan en uno.

El primer diagnóstico coincidió con pruebas públicas de otros navegadores y con otra carga gráfica. Se redujo la resolución interna durante esa pasada. En la segunda, el sistema estaba menos ocupado y mantuvo 1920 × 1080. La comparación directa se limita a la operación de construir el coche. No es posible aislar cuánto de la variación de la media global se debe a esta corrección.

### Cruce de la GC-23 con el tráfico preparado

Se repitieron los [dos trayectos largos](#los-dos-pasos-inferiores-de-la-gc-23-en-marcha) con los nuevos modelos en la compilación `index-Cn8rksal`. El [registro de las seis pasadas](gc23-corredor-44.json) compara la base `ac414bc`, la primera corrección del corredor `8b6d660` y la actualización de tráfico.

| Recorrido | Carga en s | Intervalos | Media en FPS | Peor segundo | P99 en ms | Pico en ms | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sur desde Escaleritas, 628 m | 8,295 | 6.254 | 119,96 | 117,88 | 9,4 | 16,7 | 0 |
| Norte desde Doctor Juan Díaz Rodríguez, 649 m | 8,822 | 6.496 | 119,95 | 117,88 | 9,4 | 16,7 | 0 |

En estos dos ensayos instrumentados se mantuvo la resolución completa en los 12.750 intervalos sin enlaces de programas durante la marcha. El usuario sigue asumiendo una espera al cargar. La suma inicial de memoria residente de pestaña y GPU fue de 2,88 y 3,26 GiB, respectivamente. La carga de los demás programas había bajado durante las pruebas. Dos pasadas en un solo equipo no permiten garantizar el mismo resultado en toda la red.

## Fluidez de la cabina en alta

El 30 de diciembre de 2026 se ejecutó la [serie ordinaria de ocho pasadas](ingenieria.md#repetir-las-ocho-mediciones-en-alta) con la compilación `index-R1tHhfFk` en Electron 45.8.2 sobre el Apple M2 Max. Se seleccionaron 1920 × 1080, tráfico alto y 3 mm iniciales de agua. Se condujo con el juego de producción y sin grabación de pantalla. El agua varía durante la marcha. Las lecturas de `requestAnimationFrame` incluyen el coste de presentar la escena y la planificación del navegador. La medida del peor segundo desplaza una ventana desde cada fotograma hasta el primero que alcanza al menos 1.000 ms.

En 352,250 s se registraron **106,66 FPS de media y 63,54 FPS en el peor segundo**. Hubo 1344 intervalos de más de 16,77 ms entre 37.570 (3,577 %), 2 por encima de 33,43 ms y 1 por encima de 50 ms. La escena se mantuvo a 1920 × 1080 en los ocho recorridos. Se enlazaron 0 programas gráficos durante la marcha. El [informe de medición](alta-43.json) conserva las distancias, las velocidades de muestra y los cinco intervalos más largos de cada pasada, incluidos los que caen entre dos muestras.

| Salida | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Instante del pico en s | >16,77 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Escaleritas, perfil nuevo | 8,505 | 163 | 116,11 | 96,91 | 16,7 | 17,7 | 13,482 | 17 |
| Escaleritas, perfil reutilizado | 8,430 | 160 | 115,89 | 96,97 | 16,7 | 25,0 | 6,558 | 11 |
| Doctor Juan Díaz Rodríguez, perfil nuevo | 9,162 | 70 | 119,16 | 109,91 | 9,4 | 24,4 | 7,542 | 2 |
| Doctor Juan Díaz Rodríguez, perfil reutilizado | 9,247 | 69 | 119,52 | 116,89 | 9,4 | 17,6 | 7,624 | 4 |
| Hoya del Enamorado de noche | 5,278 | 77 | 113,31 | 87,92 | 17,0 | 25,4 | 31,821 | 144 |
| Pintor Felo Monzón de noche | 5,089 | 92 | 107,08 | 72,09 | 17,4 | 57,6 | 0,459 | 213 |
| Hoya del Enamorado al atardecer | 6,017 | 79 | 95,68 | 66,95 | 17,6 | 25,1 | 63,355 | 528 |
| Pintor Felo Monzón al atardecer | 5,355 | 91 | 100,33 | 63,54 | 17,6 | 33,3 | 56,171 | 425 |

La media divide el total de intervalos por el tiempo total de marcha. Las salidas urbanas y las dos primeras bocas son recorridos cortos. Los ensayos continuos de más de 600 m por la GC-23 se presentan por separado. Quedan excesos respecto al objetivo estricto de 60 FPS sin tirones. Las medidas de una sola máquina con otros procesos activos no permiten atribuir a la aplicación cada intervalo aislado ni asegurar el resultado en otro equipo.

En el ejecutable extraído del ZIP de Apple Silicon se completaron dos ciclos de las nueve cámaras con el vehículo en marcha por Pintor Felo Monzón. No se enlazaron programas nuevos y el intervalo máximo de esos cambios fue de 20 ms. En otra comprobación, al mirar la consola y volver al frente, el máximo de la maniobra completa fue de 9,4 ms en Hoya y 17,3 ms en Felo. Los vídeos de la carpeta de pruebas se grabaron en ejecuciones distintas.

En la salida nocturna de Felo, el intervalo de 57,6 ms a los 0,459 s coincidió con un fotograma largo de 61 ms sin scripts registrados. El peor segundo fue de 47,083 a 48,095 s. El pico de 34,3 ms llegó a los 55,920 s. El registro permite ubicar los episodios, pero falta aislar el tiempo de GPU en ese equipo con y sin carga externa.

## Encuentros en los pasillos de Donante

La [prueba de conducción](../tests/donante.test.ts) enfrenta dos coches en la recta entre las plazas de los segmentos 56630 y 188710. Se integran dos vehículos con su propia suspensión, transmisión, pedales y volante a 120 Hz, en los dos sentidos y con dos estados del firme, seco y con 3 mm de agua. El asistente de cambio está activo. Se verifican el apoyo de las ruedas, la separación entre las cajas de colisión, los coches aparcados y el contacto con el bordillo después de cada paso de la simulación.

En ocho cruces los dos Urbanos se aproximaron a 2,1 m/s siguiendo trayectorias desplazadas 1 m a cada lado del eje de ensayo. La distancia mínima entre coches fue de 32,48 cm y respecto a los aparcados de 35,81 cm. En otras ocho aproximaciones se encontraron de frente por el centro una Furgoneta ligera y un Urbano. Ambos frenaron a menos de 6 m de separación y conservaron al menos 5 m. Tras 1,5 s detenidos, la furgoneta seleccionó la marcha atrás, retrocedió entre 5,896 y 5,910 m y volvió a detenerse. La holgura mínima con los coches aparcados fue de 1,23 m.

El controlador del ensayo actúa sobre los mandos. El escenario cubre la recta y carece de peatones. Quedan por probar la negociación entre agentes autónomos en las dos curvas, la salida de una plaza durante la retirada y la anchura real disponible con espejos.

## Los dos pasos inferiores de la GC-23 en marcha

El 30 de diciembre de 2026 se ejecutó el [recorrido completo](ingenieria.md#recorrer-ambos-pasos-inferiores-sin-reiniciar) desde las salidas de Escaleritas hacia el sur y Doctor Juan Díaz Rodríguez hacia el norte. Se condujo en cabina hasta frenar después del segundo paso, con objetivo de 50 km/h. El conductor de prueba actúa sobre los mandos. El error máximo respecto al eje del carril fue de 9,2 y 10,7 cm, respectivamente. Son medidas de seguimiento dentro del simulador.

En el mismo M2 Max, con Electron 45.8.2, a las 22:38 simuladas, en alta a 1920 × 1080, tráfico alto y 3 mm iniciales de agua, se comparó la base `ac414bc` con los cambios de la compilación `index-R1tHhfFk`. Se insertaron sondas temporales para seguir los cambios de sector y los programas gráficos. En las dos últimas pasadas se mantuvo la resolución completa. La primera pasada sur de la base bajó a 1728 × 972 y luego a 1536 × 864.

| Recorrido | Carga en s | FPS medios | Peor segundo | Máximo en ms | >16,77 ms | >33,43 ms | >50 ms | Programas nuevos |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Sur, 628 m, antes | 7,124 | 108,93 | 33,98 | 135,5 | 185 | 18 | 9 | 4 |
| Sur, 628 m, ahora | 8,678 | 118,64 | 100,93 | 25,0 | 23 | 0 | 0 | 0 |
| Norte, 649 m, antes | 6,145 | 115,92 | 45,24 | 150,6 | 58 | 6 | 3 | 8 |
| Norte, 649 m, ahora | 9,126 | 119,82 | 116,88 | 17,7 | 5 | 0 | 0 | 0 |

Hacia el sur se atravesaron seis sectores y hacia el norte cinco. Se redujo el trabajo de apoyo de los peatones, se repartió la preparación del relieve y se adelantó la carga de la calzada. En el recorrido norte aún aparecía una pausa de 49,2 ms junto al cambio de sector en Z = 11520. Al mantener la ortofoto fija se repitió allí un pico de 52 ms. Se descartó esa modificación. Al pedir por adelantado las teselas de edificios, incluida la 47_10, el máximo fue de 17,7 ms en ambos sentidos en una primera repetición. En la repetición final el pico sur de 25 ms llegó a los 6,266 s y el norte de 17,7 ms a los 5,141 s.

La suma de la memoria residente inicial de los procesos de pestaña y GPU pasó de 2,70 a 2,96 GiB hacia el sur y de 2,57 a 3,41 GiB hacia el norte. La suma puede contar páginas compartidas dos veces. El máximo de memoria GPU dedicada y el comportamiento en otros equipos siguen sin verificarse. En los [registros de diagnóstico](gc23-corredor-43.json) se distinguen la referencia, las repeticiones intermedias y el ensayo final. Se conserva la lista de segmentos de las primeras pruebas, anteriores a la comprobación automática de las dos bocas cubiertas.

El equipo también procesaba trabajos gráficos ajenos al juego. Las diferencias entre pasadas dependen de la carga del equipo y de la caché. Los 28 excesos en 12.827 intervalos finales impiden certificar una cadencia constante. El ejercicio recorre los pasos de la zona modelada. Quedan por medir las incorporaciones desde fuera del corredor, los cambios de sentido y las sesiones con otros controladores gráficos.

## Frenada sobre las rodadas en la GC-23

¿Por qué el Urbano se detenía **8,63 cm antes** con más agua en [el ensayo anterior](#frenada-con-incorporación-y-control-del-abs)? Con el pedal a fondo, el cambio de la presión de frenado en cada rueda acorta la distancia más de lo que la pérdida de carga la alarga. Con el pedal al 82 % el efecto cambia de signo. El resultado depende del regulador del simulador y del escenario.

Se repitió la aproximación detrás de un coche sin incorporación en el segmento 208424 a 53,45218 km/h, con el mismo estado inicial en cada pareja. Para cada posición del pedal se hicieron dos frenadas de referencia, ocho combinaciones y ocho cruces adicionales de los dos componentes del mando. Se cambió una condición a la vez en los seis órdenes posibles y se promedió su efecto marginal sobre la distancia de parada. Un valor positivo representa una frenada más larga al pasar de 0,8 a 1,5 mm.

| Pedal | 0,8 mm en m | 1,5 mm en m | Arrastre en cm | Sustentación en cm | Mando de freno en cm | Total en cm |
|---:|---:|---:|---:|---:|---:|---:|
| 50 % | 26,27235 | 26,25953 | −1,8830 | +0,6015 | −0,0005 | −1,282 |
| 74 % | 17,76508 | 17,89481 | −1,0473 | +0,7102 | +13,3102 | +12,973 |
| 82 % | 17,25441 | 17,71034 | −0,9940 | +0,8065 | +45,7805 | +45,593 |
| 100 % | 15,82260 | 15,73632 | −0,8155 | +2,3600 | −10,1725 | −8,628 |

Se guardó el mando de cada rueda después de regular la presión a 120 Hz. Al reproducirlo, el integrador recalculó la velocidad, las fuerzas del agua, la carga, el giro y la trayectoria. Si la parada duraba más se mantenía la última orden en movimiento. En las ocho combinaciones principales solo hizo falta un paso adicional al 82 %. Las dos combinaciones extremas reprodujeron íntegramente sus referencias. Los cruces de los componentes del mando usaron hasta cuatro pasos adicionales (33 ms). Dos ejecuciones generaron el mismo [registro de las 72 frenadas](gc23-efectos-43.json).

### Intervención del ABS

En cada cambio de mando se reprodujo primero la petición previa al ABS de una referencia con la fracción de presión que dejaba pasar la válvula en la otra, y después se invirtieron los donantes. La petición incluye el alivio para corregir el giro del coche. Los dos órdenes se promediaron dentro de cada una de las seis secuencias anteriores. La suma de estas columnas explica la columna de mando de la tabla anterior.

| Pedal | Petición previa en cm | Regulación del ABS en cm | Mando completo en cm |
|---:|---:|---:|---:|
| 50 % | −0,0005 | 0 | −0,0005 |
| 74 % | +11,3327 | +1,9775 | +13,3102 |
| 82 % | +44,5110 | +1,2695 | +45,7805 |
| 100 % | −29,9438 | +19,7713 | −10,1725 |

A fondo, el efecto del ABS varía entre +2,357 y +34,547 cm. El de la petición previa varía entre −44,263 y −13,989 cm. El efecto combinado queda entre −11,632 y −8,721 cm. Los intervalos reflejan el orden de los cambios y las interacciones del modelo. La válvula por sí sola **alargó** la frenada en todos los cruces a fondo. En cambio, la petición previa la acortó. Se observaron 236 y 152 muestras de rueda con alivio por giro, respectivamente, y ninguna con freno de asistencia adicional. La petición incorpora también la demanda del pedal, el reparto y el estado de los frenos. Queda por contrastar la dinámica con un vehículo instrumentado. Las cifras sirven para analizar el modelo y carecen de validez como predicción de frenada en carretera.

### Corrección del giro en la GC-23

Se amplió el [ensayo de frenada](#intervención-del-abs) hasta [136 paradas](gc23-giro-44.json) en el tramo 208424, con el Urbano a 53,45 km/h y un coche delante. Se mantuvieron los otros factores y se intercambiaron también la demanda de freno de cada rueda y la proporción que conserva la corrección del giro antes del ABS. Un signo negativo significa que al pasar de 0,8 a 1,5 mm de agua se acorta la distancia simulada.

| Pedal | Demanda inicial en cm | Alivio por giro en cm | Petición antes del ABS en cm | Válvula del ABS en cm |
|---:|---:|---:|---:|---:|
| 50 % | −0,0005 | 0 | −0,0005 | 0 |
| 74 % | +0,1085 | +11,2242 | +11,3327 | +1,9775 |
| 82 % | +1,1887 | +43,3223 | +44,5110 | +1,2695 |
| 100 % | −0,1709 | −29,7728 | −29,9438 | +19,7713 |

La tercera cifra de cada fila es la suma de las dos anteriores, con redondeo independiente. Al 82 % de pedal, cambiar el historial de alivio por giro alargó la frenada entre 40,519 y 46,017 cm. A fondo la acortó entre 13,836 y 44,079 cm. En ambas posiciones la fracción conservada por la válvula del ABS alargó la parada en promedio. Al 50 % no hubo intervención de ninguno de estos dos reguladores. Los 64 cruces adicionales necesitaron prolongar el último mando hasta cinco pasos (41,7 ms) como máximo.

Los efectos se han separado reproduciendo las órdenes registradas con cada espesor de agua. Cambiar una fracción conservada puede alterar la trayectoria y la carga posterior. Las cifras dependen de la combinación, el orden del cambio y el regulador. No miden lo que ocurriría al desconectar el sistema, ni predicen la frenada de un vehículo real.

### Corrección del volante en las ocho bocas

Se repitieron las dos posiciones del pedal (82 y 100 %) con el Urbano en ocho bocas y con ambas orientaciones iniciales del giro. En la boca del tramo 208424 se añadieron el Eléctrico urbano y la Furgoneta ligera. En cada pareja se mantuvo el mismo estado al comenzar a frenar y se cambiaron los espesores de agua y los componentes de la fuerza como en el ensayo anterior. Se hicieron **1.360 frenadas simuladas**, incluidas 80 de referencia. El [registro](gc23-giro-bocas-45.json) guarda los 40 grupos con las referencias y los efectos medios. Las velocidades iniciales de las referencias variaron entre 44,70 y 53,75 km/h. Ninguna referencia se acercó a menos de 2,97 m de la carrocería del vehículo precedente.

| Vehículo | Pares por boca y giro | Cambio de signo del efecto del alivio | Cambio de signo de la distancia total entre espesores |
|---|---:|---:|---:|
| Urbano | 16 | 14 | 5 |
| Eléctrico urbano | 2 | 2 | 0 |
| Furgoneta ligera | 2 | 2 | 1 |

La inversión del efecto al pasar del 82 al 100 % del pedal se observa en 18 de 20 pares y se refleja en la diferencia total de distancia en seis. En el tramo 56649 con el primer giro negativo y pedal al 82 %, la distancia pasó de 15,628 a 16,821 m. De los 119,35 cm de diferencia, la contribución media del alivio por giro fue de 116,90 cm. Al invertir el volante en esa boca, la distancia se redujo 6,89 cm en vez de aumentar. Las muestras de alivio en el primer caso pasaron de 140 a 276. Se trata de una sensibilidad del modelo que requiere una prueba con datos de volante y presión por rueda antes de calibrar su magnitud.

## Cabina en la GC-23 y los dos barrios

El 30 de diciembre de 2026 se ejecutó la compilación `index-B2bccZzL` en Electron 45.8.2, Apple M2 Max, a 1920 × 1080. Se seleccionaron calidad alta, tráfico alto y 3 mm de agua inicial. El agua varía durante la marcha. Las lecturas son intervalos consecutivos entre llamadas de animación del navegador, incluidos los cambios de marcha y las pausas entre sondeos. El peor segundo se calcula empezando en cada fotograma e incluyendo el primero que alcanza o supera un segundo. No se mide la latencia física de la pantalla.

En los ocho recorridos de la [serie normal](ingenieria.md#repetir-las-ocho-mediciones-en-alta) se registraron **119,80 FPS de media y 114,77 en el peor segundo**. Hubo 19 intervalos de más de 16,77 ms entre 41.030 (0,046 %). Los ocho trayectos mantuvieron la resolución interna y no enlazaron programas en marcha. El máximo fue de 42 ms en la muestra 29 del atardecer en Felo, que terminó a los 51 s y 6 km/h. El registro no permite identificar la causa de ese intervalo. La comprobación estricta devolvió un resultado negativo. El objetivo de 60 FPS sin tirones continúa abierto.

### Tramos urbanos

| Salida | Carga en s | Metros | Segundos | Intervalos | FPS medios | Peor segundo | P95 en ms | P99 en ms | Pico en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya del Enamorado de noche | 5,24 | 70 | 73,139 | 8767 | 119,87 | 117,88 | 9,3 | 9,4 | 24,9 |
| Pintor Felo Monzón de noche | 5,03 | 87 | 64,895 | 7778 | 119,85 | 116,8 | 10,3 | 10,4 | 25 |
| Hoya del Enamorado al atardecer | 5,258 | 71 | 73,576 | 8822 | 119,9 | 117,75 | 10,2 | 10,4 | 24,9 |
| Pintor Felo Monzón al atardecer | 4,93 | 88 | 64,741 | 7752 | 119,74 | 114,77 | 10,2 | 10,4 | 42 |

En los [cuatro trayectos](alta-hoya-felo-42.json) se recorrieron 316 m en 276,351 s. Hubo 33.119 intervalos, con 119,84 FPS de media ponderada. Superaron los 16,77 ms 13 intervalos (0,04 %). Uno superó los 33,43 ms y ninguno los 50 ms. Entre 32 y 34 de las 37 muestras por trayecto registraron movimiento. La velocidad máxima de cada salida quedó entre 16 y 16,4 km/h. Las cuatro terminaron con el coche detenido y sin contactos. Al atardecer el reloj avanzó a 60× y se conectaron las luces de cruce durante el trayecto.

La [compilación intermedia](alta-hoya-felo-41.json) registró 109,96 FPS de media ponderada, 83,26 en el peor segundo y 713 intervalos superiores a 16,77 ms de 30.571. Las pasadas siguen el mismo guion, con pequeñas diferencias de tiempo, velocidad y distancia. Los cambios de sectores de la GC-23 no explican por sí solos la variación de cadencia en las calles.

```sh
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs
```

### Pruebas nocturnas de la GC-23

Se eligieron el paso inferior de Doctor Juan Díaz Rodríguez hacia el norte y el de Escaleritas hacia el sur. En cada pareja se estrenó un perfil temporal de Electron y se volvió a abrir. El [registro](gc23-42.json) distingue la compilación normal de los dos diagnósticos. Los tiempos de carga se miden antes de mover el coche y excluyen la apertura del menú.

| Paso y perfil | Carga en s | Metros | FPS medios | Peor segundo | P99 en ms | Pico en ms | Más de 16,77 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Doctor Juan Díaz Rodríguez, nuevo | 6,052 | 67 | 119,57 | 117,88 | 9,4 | 25 | 2 |
| Doctor Juan Díaz Rodríguez, reutilizado | 6,063 | 67 | 119,49 | 117,88 | 9,4 | 25 | 2 |
| Doctor Juan Díaz Rodríguez con fuentes nuevas, nuevo | 32,285 | 66 | 119,57 | 117,75 | 10,4 | 25,1 | 3 |
| Doctor Juan Díaz Rodríguez con fuentes nuevas, reutilizado | 32,016 | 67 | 119,58 | 117,76 | 10,4 | 25,1 | 2 |
| Escaleritas, nuevo | 6,506 | 155 | 119,68 | 117,88 | 9,4 | 16,9 | 1 |
| Escaleritas, reutilizado | 6,382 | 154 | 119,69 | 117,87 | 9,4 | 24,9 | 1 |
| Escaleritas con traza interna, nuevo | 6,355 | 155 | 119,69 | 117,87 | 9,4 | 24,8 | 2 |
| Escaleritas con traza interna, reutilizado | 6,375 | 155 | 119,61 | 117,88 | 9,4 | 25,1 | 2 |

En las cuatro pasadas normales el peor segundo fue de 117,87 FPS. Hubo seis intervalos por encima de 16,77 ms de un total de 7.911. La [pausa de más de un segundo](#entrada-a-la-gc-23-con-lluvia) no se reprodujo al entrar hacia el norte tras [preparar los espejos y los peatones](ingenieria.md#primer-dibujo-de-la-gc-23-en-los-espejos). Son recorridos de 67 a 155 m. No cubren la vía completa.

`--vary-programs` desactiva la caché en disco de programas de Chromium y cambia en cada proceso las fuentes de los sombreadores de vértices y de fragmentos mediante una variación aritmética diminuta. Se usa solo para diagnóstico. No borra cachés del sistema ni garantiza un equipo frío. `--trace-passes` instrumenta la escena para comprobar la transición bajo cubierta. En las dos aperturas con fuentes nuevas se modificaron 69 programas de vértices y 69 de fragmentos por proceso. La carga duró más de 32 s y el pico en marcha fue de 25,1 ms. Las dos opciones se excluyen del balance normal.

```sh
node tools/benchmark-desktop.mjs --gc23 --night --trace-frames --trace-programs
node tools/benchmark-desktop.mjs --gc23-south --night --trace-frames --trace-programs
node tools/benchmark-desktop.mjs --gc23 --night --vary-programs --trace-programs
node tools/benchmark-desktop.mjs --gc23-south --night --trace-frames --trace-programs --trace-passes
```

### Entrada de Escaleritas hacia el sur

La salida de Escaleritas queda a unos 129 m de la cubierta. La primera prueba corta de unos 64 m daba buenos tiempos, pero la traza mostraba **cero fotogramas bajo cubierta**. Se descartó. La opción `--gc23-south` usa ahora el cuentakilómetros, frena desde los 0,15 km indicados y exige recorrer entre 140 y 205 m sin contacto. La opción adicional `--trace-passes` genera una compilación temporal y exige imágenes tanto a cielo abierto como bajo la cubierta.

| Compilación de partida | Intervención | Enlaces en marcha por pasada | Peor segundo entre pasadas | Máximo | Resolución mínima |
| --- | --- | ---: | ---: | ---: | --- |
| `index-D5kDzooh` | Identificar el cambio de sector | 2 | 38,68 FPS | 199,9 ms | 1536 × 864 |
| `index-Cx2F24t7` | Preparar las luces del tablero | 0 | 43,67 FPS | 91,6 ms | 1536 × 864 |
| `index-B2bccZzL` | Preparar también la fila siguiente | 0 | 117,87 FPS | 25,1 ms | 1920 × 1080 |

El [registro de las ocho pasadas instrumentadas](entrada-escaleritas-42.json) separa cuatro pasadas iniciales y dos por cada intervención. En las dos últimas se recorrieron 155 m en cada una, con 428 y 424 fotogramas bajo la cubierta. El coste se traslada en parte a la carga. El tiempo de preparación pasó de 5,78–5,83 s a 6,36–6,38 s. En el momento de terminar la carga, el proceso de la pestaña ocupó 1.714–1.727 MiB frente a 1.535–1.560 MiB al principio. Son conjuntos de trabajo de procesos y no una medición de memoria exclusiva de las mallas. En las primeras pruebas se estaban creando paquetes o verificando código en paralelo. Se repitió la medición final sin esas tareas. La comparación orienta el diagnóstico y no aísla el coste de cada operación.

## Frenada con incorporación y control del ABS

Se completaron **1.698 frenadas virtuales**. El [resumen de los cinco ensayos](gc23-frenadas-41.json) conserva las inversiones entre espesores, los nueve pares a distinto pedal y los máximos de error de repetición. Se usaron `node --import tsx tools/emergency-wake.mjs` y una opción de la tabla por ejecución. Los dos últimos modos aíslan la respuesta del vehículo y no representan un cambio meteorológico gradual.

| Opción | Caso | Frenadas | Distancia media en seco | Media a 3 mm | Separación mínima del jugador |
| --- | --- | ---: | ---: | ---: | ---: |
| `--tunnels` | Hoya, Felo y ocho bocas de la GC-23 | 240 | 10,205 m | 14,352 m | Sin tráfico |
| `--following` | Un coche a velocidad constante | 480 | 10,642 m | 14,299 m | 2,533 m |
| `--merge` | Dos coches a velocidad variable y un cambio de carril | 480 | 10,642 m | 14,308 m | 1,777 m |
| `--matched` | Un coche, agua aplicada al empezar la frenada | 480 | 10,642 m | 14,347 m | 2,493 m |
| `--pressure` | Urbano en 208424, con 0,8 y 1,5 mm | 18 | — | — | Véase el registro |

En cada serie con tráfico se compararon doce vehículos, ocho bocas y cinco espesores. Con incorporación la distancia de frenado a 3 mm fue mayor que en seco en los 96 pares. Entre los dos coches que circulaban delante quedaron al menos 2,404 m. La diferencia máxima en el agua reconstruida a 10 Hz fue de 0,664 puntos porcentuales respecto a las rodadas en vivo a 30 Hz y de 0,763 frente a la referencia de 120 Hz. Las trayectorias se prescriben para repetir el ensayo. La prueba no valida la toma de decisiones de los demás conductores.

El Urbano frenó en el tramo 208424 **9,96 cm antes** con 1,5 mm que con 0,8 mm detrás del coche a velocidad constante. Con la incorporación la diferencia fue de 10,54 cm. Al igualar el estado inicial a 53,45218 km/h quedó una diferencia de 8,63 cm (15,82260 frente a 15,73632 m). Por tanto, la velocidad de partida no explica por completo el resultado.

Con el pedal del 42 al 66 % no hubo descargas de ABS. La distancia con más agua se acortó entre 0,86 y 1,63 cm. Al 74 % solo actuó el ABS con 1,5 mm y la distancia aumentó 12,97 cm. Al 82 % aumentó 45,59 cm. A fondo se contaron 205 pasos con ABS en ambos casos, pero las descargas por rueda pasaron de 11, 13, 10 y 10 a 12, 13, 12 y 10. El impulso de arrastre aumentó 5,617 N·s y el de sustentación 147,663 N·s. El ensayo distingue el efecto a baja presión de los cambios en los ciclos del ABS. Falta validar ambos efectos en pista y medir por separado su contribución. No se fuerza el orden de las distancias intermedias.

## Alta en Hoya y Felo con las nuevas paradas

El 30 de diciembre de 2026 se midió `index-CbR2qfiE` con Electron 45.8.2 en Apple M2 Max. Las cuatro pasadas se hicieron desde el asiento del conductor, con gráfica alta, tráfico alto y ajuste inicial de agua de 3 mm. El agua varía durante la conducción. Se conservaron los 1920 × 1080 internos en los cuatro casos. En las dos últimas pasadas el reloj avanzó a 60×. El contador mide intervalos entre cuadros de animación, incluidos los cambios de luz y freno. El tiempo de carga se cuenta aparte.

| Salida | Carga en s | Metros | Segundos | Intervalos | FPS medios | Peor segundo | P95 en ms | P99 en ms | Pico en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya del Enamorado de noche | 5,348 | 72 | 73,949 | 8743 | 118,23 | 106,89 | 9,3 | 16,5 | 25 |
| Pintor Felo Monzón de noche | 5,512 | 89 | 66,18 | 7094 | 107,19 | 93 | 16,7 | 17,5 | 41,4 |
| Hoya del Enamorado al atardecer | 5,819 | 78 | 77,267 | 8138 | 105,32 | 86,99 | 16,7 | 17,5 | 33,3 |
| Pintor Felo Monzón al atardecer | 5,441 | 95 | 66,983 | 6200 | 92,56 | 75,68 | 17 | 17,6 | 41,6 |

En **30.175 intervalos durante 284,379 s y 334 m** se obtuvieron **106,11 FPS** de media conjunta. El peor segundo móvil fue de **75,68 FPS**. Hubo **1.115 intervalos por encima de 16,77 ms** (3,70 %), tres por encima de 33,43 ms y ninguno por encima de 50 ms. Los tres superiores a 33,43 ms se produjeron en Felo. Los umbrales admiten 0,1 ms de tolerancia por el reloj de animación. No se enlazaron programas nuevos durante la marcha. Los cuatro recorridos acabaron con el coche detenido, sin contacto y con al menos 32 de 37 muestras en movimiento.

En la [serie anterior](#cadencia-en-alta-con-los-toldos-y-la-galería-de-siete-palmas) la media fue 113,26 FPS y el 1,59 % de los intervalos superó 16,77 ms. El resultado actual empeora en esos dos indicadores. Las rutas difieren en velocidad y distancia. Se amplió el pulso del acelerador de la prueba de 380 a 470 ms por debajo de 2 km/h tras obtener solo 23 muestras móviles en un intento previo de Hoya. Los mínimos de 27 muestras y más de 50 m siguen vigentes. La serie no permite atribuir los picos a una sola causa ni asegurar fluidez en rutas largas, a velocidad de circulación normal o en otras GPU.

Al repetir por separado la salida nocturna de Felo se cubrieron 91 m durante 66,317 s. En los 6.602 intervalos se midieron 99,55 FPS de media, 80,33 en el peor segundo, P95 de 16,8 ms y máximo de 33,7 ms. Se superaron los 16,77 ms en 420 ocasiones y los 33,43 ms en una. No se repitió el pico de 41,4 ms y persistieron los intervalos largos.

Con el [mismo guion en los dos paquetes](ingenieria.md#comparación-de-dos-paquetes-en-el-mismo-circuito), se recorrió de nuevo Felo de noche en dos pasadas consecutivas. Primero, la compilación anterior `index-3EN2bQeA` dio 107,46 FPS en 91 m, un peor segundo de 97,27 y un máximo de 29,7 ms. La nueva `index-CbR2qfiE` dio 111,38 FPS en 88 m, un peor segundo de 95,46 y un máximo de 25,2 ms. Los intervalos superiores a 16,77 ms pasaron de 276 de 7.037 a 165 de 7.255 en este par. La mejora en esa pareja no se reproduce en toda la serie. Queda por aislar la variabilidad entre repeticiones.

La [serie principal](alta-hoya-felo-40.json) se puede reproducir con los siguientes comandos.

```sh
npm run build
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs
```

Por separado, un diagnóstico de pasadas de dibujo en Hoya con una compilación intermedia dio un P95 de 9,3 ms y tres pausas de más de 50 ms, con un máximo de 150,8 ms. La grabación de vídeo del ZIP final alcanzó un pico de 225,8 ms en Hoya. Al repetir las maniobras con el navegador sin captura, en recorridos de unos 12 s, los máximos fueron 16,7 ms en Hoya y 17 ms en Felo. Ninguna de estas medidas se ha sumado a la serie de cuatro recorridos.

## Frenada con tráfico y corrección de dirección en la GC-23

Se completaron las 240 frenadas de referencia en Hoya, Felo y la GC-23 y otras **480 en las ocho bocas de la GC-23**, con los doce coches. En la segunda serie, el coche delantero sale a 16 m sobre el eje del carril y avanza a 12 m/s. La transición entre tramos se redondea durante 14 m a cada lado. El coche bajo prueba sale a 50 km/h, avanza sin gas con el embrague pisado y frena a fondo a los 3,2 s. Entre los segundos 3 y 3,6 se aplica una corrección sinusoidal del 4 % del mando que cambia de sentido a mitad del ciclo. El signo inicial alterna según el vehículo. Es tráfico simulado con una trayectoria programada. El ensayo no mide la reacción de un conductor ni la de la IA ante un obstáculo.

| Agua de partida | Ensayos | Media de frenada en m | Mínimo en m | Máximo en m |
| --- | ---: | ---: | ---: | ---: |
| 0 mm | 96 | 10,64 | 8,43 | 14,87 |
| 0,8 mm | 96 | 14,02 | 11,64 | 17,63 |
| 1,5 mm | 96 | 14,14 | 11,71 | 17,83 |
| 2,4 mm | 96 | 14,24 | 11,78 | 18,02 |
| 3 mm | 96 | 14,30 | 11,80 | 18,13 |

Al iniciar la frenada, la velocidad variaba entre 44,60 y 54,07 km/h con la pendiente y las resistencias. Estos recorridos miden la distancia desde la aplicación del pedal. Los 96 pares de seco y 3 mm dieron mayor distancia en mojado. Una pareja de profundidades intermedias invirtió el orden. No se presupone que cada incremento de agua produzca una distancia individual mayor. La separación mínima entre centros fue de 7,19 m, y la desviación máxima respecto al centro del carril derecho, de 0,89 m. El máximo ángulo del mando físico simulado fue 0,01062 rad.

En 1.483.805 posiciones no vacías se contrastaron las rodadas de la reproducción a 10 Hz con la estela a 30 Hz y con la referencia numérica a 120 Hz. Los mayores percentiles 95 entre las ocho bocas fueron de 0,09821 y 0,11643 puntos porcentuales de agua retirada, respectivamente. Los máximos absolutos fueron 0,641 y 0,75721 puntos. Se conserva el límite de un punto de la prueba de referencia. Los [ensayos de película](../tests/water.test.ts) también comparan 864 muestras con integración por punto y comprueban que una estela de otro tablero no afecte a la rueda.

Para reproducir ambos lotes, véanse los [mandos y las condiciones de la prueba](ingenieria.md#agua-por-punto-de-la-huella-y-tráfico-en-curva). Quedan por medir en carretera la variación de adherencia, la reposición de agua y las huellas de los neumáticos.

## Paradas, bajantes y sombras de la calle

Se revisaron 26 capturas de Chrome de Hoya y Siete Palmas, con vistas en alta y baja y comprobaciones de lluvia nocturna. En las 26, el comprobador de posición de la cámara devolvió `blocked: false`. Las sondas de los seis accesos de Hoya dieron entre 2,45 y 17,01 cm de desnivel. En los trece umbrales de la galería se obtuvieron entre 2,02 y 16,44 cm. Son lecturas de la malla, sin medición presencial.

En el [contraste de orientación de la ortofoto](../tools/district-photo.mjs), 42 puntos de la textura sRGB en WebGL coincidieron exactamente con el lienzo 2D del navegador tanto en la ruta de bitmap como con la imagen HTML. En 38 puntos se distinguía el color de la fila opuesta a más de diez unidades de canal. La [regresión de la escena](../tests/district-render.test.ts) incluye pérdida de imagen, tiempo de espera, cierre del bitmap y la proyección relativa del sol.

```sh
# Con npm run dev -- --strictPort activo
node tools/district-photo.mjs
node tools/park-front.mjs --jpeg entradaHoya entradaNorte houses balconies
node tools/park-front.mjs --jpeg --mall doors stop636 stop704 stop624 hidrante bocaSur service southDoors
node tools/park-front.mjs --jpeg --mall --rain --night stop704 stop636 southDoors
```

## Cadencia en alta con los toldos y la galería de Siete Palmas

Medición local del 30 de diciembre de 2026 con la compilación `index-3EN2bQeA`, Apple M2 Max, Electron 45.8.2, 1920 × 1080 internos, tráfico alto y lluvia con acumulación de 3 mm. En las cuatro pasadas se eligió el conductor, se arrancó, se aplicaron pulsos de acelerador y se frenó hasta detenerse sin colisión. Al atardecer el reloj corre a 60×. [Datos de las cuatro sesiones](alta-hoya-felo-39.json).

| Salida | Carga en s | Metros | Segundos | Intervalos | FPS medios | Peor segundo | P95 en ms | P99 en ms | Pico en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya del Enamorado de noche | 17,754 | 69 | 73,216 | 8779 | 119,91 | 117,88 | 9,1 | 9,3 | 25 |
| Pintor Felo Monzón de noche | 5,848 | 88 | 64,8 | 7754 | 119,66 | 116,05 | 9,1 | 9,4 | 25 |
| Hoya del Enamorado al atardecer | 5,275 | 71 | 73,471 | 7618 | 103,69 | 88,6 | 16,7 | 17,5 | 33,4 |
| Pintor Felo Monzón al atardecer | 4,923 | 88 | 65,268 | 7193 | 110,21 | 92,37 | 16,6 | 17,6 | 33,2 |

Los **31.344 intervalos en 276,755 s** dan una media conjunta de **113,26 FPS**. Ninguna ventana móvil completa de un segundo cayó por debajo de 88,6 FPS. Hubo 499 intervalos mayores de 16,77 ms, de los que 491 ocurrieron al atardecer. El mayor duró 33,4 ms. El contador de enlaces de programas WebGL después de arrancar fue cero en las cuatro sesiones. La carga inicial se mide por separado, desde que se pulsa el botón de inicio hasta que desaparece el panel de preparación.

En las cuatro corridas previas de `index-BiqUQL12` se registraron 1.493 intervalos por encima del mismo umbral de 16,77 ms entre 28.750 intervalos. La proporción pasó del 5,19 % al 1,59 %. La muestra es corta y la actividad de la máquina y las cachés puede cambiar entre pasadas. Se miden intervalos de animación del navegador. La prueba no acredita 60 FPS sin tirones durante sesiones largas, en otras GPU o con otro monitor.

```sh
npm run build
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs
```

## Entrada a la GC-23 con lluvia

En el paso inferior de Doctor Juan Díaz Rodríguez hacia el norte, se condujo en alta a 1920 × 1080 con el mismo M2 Max. La primera pasada experimental con consultas de GPU en todas las llamadas de dibujo registró un intervalo de **1.042,7 ms** a unos 2,5 s de la salida, antes del túnel. El observador registró el fotograma largo sin atribución a un script. Al reutilizar el perfil hubo un máximo de 18,3 ms. No se ha aislado la causa.

Con la compilación normal y registro de programas se obtuvieron 119,36 y 119,99 FPS de media, con máximos de 25 y 24,1 ms entre imágenes. No se enlazaron programas en marcha. Se redujo el muestreo de diagnóstico a una de cada cuatro llamadas por cámara y se excluyó el procesado final. En dos nuevas pasadas los máximos fueron 24,9 y 24,8 ms. Los cuatro recorridos pasaron al interior sin contacto.

En las pasadas con muestreo reducido, el P95 de CPU al enviar el reflejo del asfalto fue de 1,9 y 2,1 ms tanto antes como después de entrar. La GPU devolvió 104 y 106 medidas del reflejo, con medianas de 5,01 y 4,69 ms. Son tiempos del controlador en una compilación instrumentada. La prueba [se repite en Electron](ingenieria.md#actualización-de-reflejos-y-espejos). Queda comprobar la salida del túnel y separar un posible bloqueo del controlador de una pausa del sistema.

```sh
node tools/benchmark-desktop.mjs --gc23 --night --trace-frames --trace-programs
node tools/benchmark-desktop.mjs --gc23 --night --trace-gpu
```

## Transferencia de la ortofoto del distrito

En la prueba de arranque de Albahaca hacia Hoya se compararon dos lanzamientos con la foto anterior y dos de una compilación intermedia con la nueva [carga de distrito](../apps/web/ground-photo.ts). En las llamadas de WebGL para la ortofoto de 4096 × 4096 se midieron 172,4 y 177,0 ms antes y 119,4 y 117,2 ms después. La carga conserva resolución y anisotropía. Son tiempos de CPU alrededor de una llamada que puede esperar a la GPU.

El arranque con perfil nuevo de esa compilación intermedia tardó 27,596 s. Hubo 1,09 s en una transferencia de 2940 × 3260 y 18,88 s acumulados en la consulta del diagnóstico de programas. Al reutilizar el perfil tardó 6,672 s y la transferencia de 2940 × 3260 ocupó 5,5 ms. Dos muestras por versión no permiten aislar el estado de las cachés del controlador ni atribuir todo el tiempo de arranque a una textura.

```sh
node tools/benchmark-desktop.mjs --pirez --night --trace-startup --trace-frames
```

## Texturas al salir de Albahaca hacia Hoya

En Electron a 1080p con calidad alta, lluvia y noche se usó `node tools/benchmark-desktop.mjs --pirez --night --trace-startup --trace-frames`. Después se sustituyó `--trace-startup` por `--sync-uploads` para añadir una llamada a `finish()` antes de cada carga grande con datos. Se abrió un perfil nuevo para cada pareja y se reutilizó en la segunda ejecución.

| Apertura | Preparación en s | Espera explícita en ms | 82 cargas en ms | Mayor carga en ms |
| --- | ---: | ---: | ---: | ---: |
| Normal, primera | 9,902 | — | 227,3 | 172,4 |
| Normal, segunda | 6,251 | — | 227,8 | 177,0 |
| Con espera, primera | 6,341 | 0,1 | 222,1 | 172,5 |
| Con espera, segunda | 6,685 | 0,3 | 235,8 | 184,9 |

El mayor tiempo correspondió a una llamada a `texSubImage2D` con 4096 × 4096 píxeles durante la preparación del entorno. Las consultas a `getProgramInfoLog` que superaron 2 ms sumaron 3.306 ms en la primera apertura y de 47 a 68 ms en las siguientes. La caché del controlador puede persistir entre perfiles. El tiempo de `finish()` es el observado desde JavaScript y no permite concluir que la cola de la GPU estuviera vacía.

## Frenada y agua en Hoya, Felo Monzón y la GC-23

Con `node --import tsx tools/emergency-wake.mjs --tunnels` se ejecutan **240 frenadas**. Son 12 coches, dos estados del firme y diez lugares. Cada coche parte a 50 km/h en punto muerto, rueda 3,2 s y aplica el pedal a fondo. El vehículo ya ha ganado o perdido velocidad a causa de la pendiente al empezar la medición. La distancia va desde la orden de frenar hasta la parada. En la GC-23 se comprueba que cada trayectoria pase de un tramo abierto a otro cubierto o a la inversa, sin salir de la calzada elegida.

| Lugar o transición entre segmentos | En seco, m | Con lluvia de 3 mm, m | Error P95 en puntos porcentuales |
| --- | ---: | ---: | ---: |
| Hoya del Enamorado | 9,10–9,73 | 14,29–14,74 | 0,095 |
| Pintor Felo Monzón | 9,21–9,69 | 14,71–15,51 | 0,216 |
| Entrada 56649 → 7892 | 11,26–11,90 | 14,51–14,85 | 0,101 |
| Entrada 208421 → 208422 | 8,58–9,13 | 11,74–11,97 | 0,098 |
| Entrada 208467 → 208466 | 9,56–10,15 | 12,84–13,13 | 0,106 |
| Entrada 208424 → 208423 | 12,53–13,25 | 15,69–16,07 | 0,120 |
| Salida 7892 → 208467 | 11,08–11,72 | 17,61–18,21 | 0,099 |
| Salida 208422 → 22162 | 8,30–8,83 | 12,80–13,07 | 0,097 |
| Salida 208466 → 208462 | 8,06–8,58 | 12,25–12,50 | 0,101 |
| Salida 208423 → 84871 | 9,80–10,40 | 15,22–15,67 | 0,080 |

El error corresponde a la fracción de agua desplazada bajo las ruedas, comparando la repetición a 10 Hz con el cálculo a 120 Hz sobre las mismas trayectorias. Se midieron 473.707 muestras detrás del eje trasero, 371.618 de ellas en los pasos inferiores. El máximo absoluto fue de 0,5719 puntos en Felo y 0,49343 en la GC-23. El programa también compara la repetición con el trazado de rodadas a 30 Hz. Estas cifras miden la consistencia de las tres frecuencias. Para validar las distancias, la adherencia y el secado hace falta instrumentación externa.

El [ensayo del freno de mano](../tests/parking-hold.test.ts) se ejecuta por separado. Comprueba el giro residual, la liberación, la frenada conjunta con el pedal y la energía cinética perdida en una rueda sin contacto. En seco marcha atrás, la berlina y el deportivo conservaron giro al cabo de 90 pasos con el cable tensado. Al sumar el pedal, ambas ruedas traseras llegaron al bloqueo antes del paso 135.

## Visibilidad del navegador en Hoya

En Chrome, a 1920 × 1080, [la prueba de visibilidad](../tools/dashboard-visibility.mjs) sitúa el compacto en Hoya del Enamorado y mide 405 vistas de la cabina. Cruza tres alturas del asiento (−20, 0 y 20 cm), tres desplazamientos hacia atrás (−12, 0 y 18 cm), tres campos de visión (42°, 66° y 100°) y cinco posiciones del volante (−135°, −45°, 0°, 45° y 135°). Cada combinación se mide mirando al frente, a la palanca y al navegador. Se proyectan puntos de la pantalla en la cámara y se intersecan rayos con los objetos opacos visibles de la cabina.

| Dirección de la mirada | Calle y giro completos | Reloj completo | Altura proyectada de 21 unidades de la textura |
| --- | ---: | ---: | ---: |
| Al frente | 80/135 | 100/135 | 6,1–44,1 px |
| Palanca, tecla 2 | 90/135 | 120/135 | 5,7–44,9 px |
| Navegador, tecla 7 | 135/135 | 135/135 | 25,7–33,6 px |

En la última vista, las 36 muestras del mapa entraron en pantalla. El volante y sus mandos ocultaron entre cero y seis de ellas según la postura. Las áreas de indicaciones se midieron con 27 puntos cada una y el reloj con doce. Estas medidas comprueban encuadre y geometría. No sustituyen una prueba de lectura por personas en movimiento. Con el servidor de Vite en marcha, ejecuta `node tools/dashboard-visibility.mjs`. [Las pruebas de proyección](../tests/fitting.test.ts) también cubren cuatro proporciones de pantalla y tres desplazamientos de la cabeza.

En el paquete local de Apple Silicon `0.5.0-dev.3ec534bc0e` se comprobó la tecla 7 con el coche parado en Pintor Felo Monzón y se recorrieron dos ciclos de las nueve cámaras entre 23 y 31 km/h en calidad alta y con lluvia. No se detectaron nuevos enlaces de programas WebGL al cambiar de cámara. La opción `--navigation` del [ensayo de escritorio](../tools/desktop-test.mjs) guarda la vista antes, durante y después. Al combinarla con `--cameras --moving --high --water --mall`, el ciclo empieza desde el conductor. [Capturas de la aplicación](uso.md#consultar-el-navegador-desde-el-asiento).

## Cuatro recorridos con lluvia y tráfico alto

Prueba local del 30 de diciembre de 2026 con Apple M2 Max, Electron 45.8.2, cabina del conductor y calidad alta. Los cuatro recorridos mantuvieron la escena a 1920 × 1080. Se aplicaron los mandos de teclado, se comprobó que el coche se movía en al menos 27 de las 37 muestras por trayecto y se frenó hasta detenerse sin contactos. Se usaron 3 mm de lluvia y tráfico alto. La salida nocturna fue a las 22 h 38 y el atardecer empezó el 21 de diciembre simulado a las 17 h 40, con el reloj a 60× y encendido manual de las luces de cruce.

| Salida | Carga en s | Metros | Segundos | Intervalos | FPS medios | Peor segundo | P95 en ms | P99 en ms | Pico en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya del Enamorado de noche | 17,029 | 68 | 72,525 | 7968 | 109,87 | 100,19 | 16,6 | 17,4 | 25,2 |
| Pintor Felo Monzón de noche | 5,836 | 88 | 64,786 | 7292 | 112,56 | 97 | 16 | 17,4 | 41,6 |
| Hoya del Enamorado al atardecer | 5,336 | 63 | 73,912 | 7900 | 106,88 | 96,58 | 16,7 | 18 | 33,9 |
| Pintor Felo Monzón al atardecer | 4,959 | 92 | 66,221 | 6630 | 100,12 | 76,77 | 16,9 | 18,3 | 41,7 |

Se registraron **29.790 intervalos en 277,444 s**, con una media conjunta de **107,37 FPS**. En 1.040 intervalos se superaron los 16,77 ms, en cinco se superaron los 33,43 ms y ninguno pasó de 50 ms. Los dos primeros límites incluyen 0,1 ms de tolerancia. El peor segundo fue de 76,77 FPS y el intervalo máximo de 41,7 ms. La ventana se abre en cada fotograma y termina en el primero que alcanza un segundo. Las cargas se miden por separado y pueden reutilizar cachés del sistema. No se detectaron nuevos enlaces de programas WebGL después de empezar a conducir.

El recorrido acumulado fue de 311 m a baja velocidad. La muestra sirve para detectar pausas al dibujar carrocerías, lluvia, cristales y reflejos al cambiar la luz. No demuestra una cadencia constante de 60 FPS en todo momento, a velocidades de carretera ni en otro equipo.

Los [registros de las ocho salidas](alta-hoya-felo.json) incluyen una versión intermedia y la compilación `index-BfmU3s4j` previa a añadir la tecla 7. En Chrome, al cronometrar cuatro actualizaciones seguidas de las matrices de la misma escena de día, la mediana de 100 repeticiones pasó de unos 0,5 a 0,2 ms en ambos barrios. Esa medición aísla trabajo de CPU. La segunda serie a 1080p tuvo más intervalos por encima de 16,77 ms que la intermedia, con condiciones de ejecución y velocidades ligeramente distintas. Hubo pruebas de CPU en paralelo con parte de la segunda serie. La comparación no permite atribuir una mejora global de FPS al cambio.

Para repetir la medición tras compilar, ejecuta cada línea por separado.

```sh
node tools/benchmark-desktop.mjs --moving --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --mall --night --crawl --trace-programs
node tools/benchmark-desktop.mjs --moving --sunset --trace-programs
node tools/benchmark-desktop.mjs --mall --sunset --trace-programs
```

## Frenada, agua y retención en pendiente

El ensayo de [48 frenadas](frenada-emergencia.json) usa las doce carrocerías en seco y con 3 mm de lluvia en las dos calles. Se parte a 50 km/h en punto muerto, se rueda 3,2 s y después se pisa el freno a fondo. La velocidad efectiva al pisar se registra por coche. Las distancias parten de ese instante. Para repetirlo, ejecuta `node --import tsx tools/emergency-wake.mjs`.

| Calle | Distancia en seco | Con lluvia | Lecturas sobre agua | Error máximo anterior | Error máximo actual |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hoya del Enamorado | 9,10–9,73 m | 14,29–14,74 m | 50.660 | 13,068 pp | 0,347 pp |
| Pintor Felo Monzón | 9,21–9,69 m | 14,71–15,51 m | 51.429 | 12,571 pp | 0,492 pp |

Los errores comparan la fracción de agua desplazada en la repetición a 10 Hz y en conducción a 30 Hz, en puntos porcentuales. La integración física es de 120 Hz en ambos casos. Frente a la referencia de huellas a 120 Hz, los máximos actuales son 0,454 y 0,572 puntos. En las 24 pruebas con agua se activó el ABS y cada frenada fue más larga que su equivalente en seco. Son resultados de simulación. No se ha medido un coche real.

[El ensayo de las rejillas](../tests/grate-wake.test.ts) compara los 57 rectángulos en ambos sentidos, con 3.762 lecturas a 14 m/s. La diferencia máxima de fracción entre las tres frecuencias fue inferior a 10⁻⁷. Una trayectoria circular sintética de 60 s a 12 m/s y radio de 18 m pasa varias veces por una rejilla. En 14.750 lecturas el error máximo fue de 0,037 puntos porcentuales. Esta última trayectoria sólo estresa el cálculo del agua.

[La prueba de retención](../tests/parking-hold.test.ts) incluye ambos sentidos de una pendiente del 15,5 %. En los doce coches, a igualdad de presión, el calentamiento simulado a 620 °C permite que el coche empiece a deslizar. Al aumentar el pedal recupera la parada. También se ensayan ruedas giradas, agarre desigual, viento y peralte.

## Alta a 1080p en los dos barrios

Revisión de 29 de diciembre de 2026 en Apple M2 Max con Electron 45.8.2. Salidas desde Hoya del Enamorado y Pintor Felo Monzón en cabina, de noche a las 22 h 38, lluvia de 3 mm y tráfico alto. Se comprobó una resolución interna de 1920 × 1080 durante las cuatro pruebas. Cada pareja incluye un perfil nuevo y su segundo arranque.

| Salida | Segundos | Intervalos | FPS medios | Mínimo en ventanas de 1 s | P95 en ms | P99 en ms | Máximo en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya, primera | 13,943 | 1568 | 112,46 | 105,51 | 16,2 | 16,8 | 33,3 |
| Hoya, segunda | 13,942 | 1564 | 112,18 | 105,46 | 16,4 | 16,8 | 26,0 |
| Felo, primera | 10,993 | 1311 | 119,26 | 112,94 | 9,2 | 9,4 | 24,9 |
| Felo, segunda | 10,983 | 1311 | 119,37 | 113,32 | 9,3 | 10,1 | 17,5 |

Los [resultados por muestra y por salida](mediciones-hoya-felo.json) permiten comparar las ocho ventanas originales, los registros continuos y las pruebas de un minuto. El campo `minRate` indica el mínimo en las ventanas móviles. `overBudget` cuenta intervalos que superan 1000/60 ms más 0,1 ms de tolerancia.

[La herramienta](../tools/benchmark-desktop.mjs) registra una secuencia continua de intervalos de animación, incluidos los huecos entre las ocho muestras y las consultas de memoria. Cada ventana de un segundo llega hasta el primer fotograma que completa el segundo. En total, 45 de 5754 intervalos excedieron 16,77 ms. Ninguno superó 50 ms. El resultado mide la cadencia de la aplicación en este equipo. No mide la presentación física del monitor ni acredita toda la isla o el rendimiento en otra GPU.

Para comparar con la revisión ba6af80 se utilizaron las ocho ventanas originales en ambas versiones. Las medias de Hoya pasaron de 67,87 y 67,81 a 112,49 y 112,07 FPS. En Felo pasaron de 91,76 y 92,01 a 119,22 y 119,35. El máximo anterior en Hoya fue de 78,9 ms. En una traza independiente, dos consultas síncronas de programas gráficos ocuparon más de 61 ms de una pausa de 77 ms. Después del cambio, las cuatro salidas cortas registraron cero enlaces durante la conducción. Los tiempos de carga fueron de 4,97 a 6,97 s. Durante los ensayos con nuevos programas y caché de controlador fría llegó a medirse un arranque de 36 s.

En Chrome se compararon las imágenes nocturnas con lluvia, con y sin el filtro de focos, antes de añadir la nueva geometría. De 1.098.880 píxeles por imagen cambiaron 24 en Hoya y 54 en Felo. Las raíces normalizadas del error cuadrático medio fueron 0,0000112 y 0,0000240. Se conservaron las sombras dinámicas.

```sh
npm run build
node tools/benchmark-desktop.mjs --moving --night --trace-frames --trace-programs
node tools/benchmark-desktop.mjs --mall --night --trace-frames --trace-programs
```

Con `--minute` la traza continúa después de la frenada, manteniendo el freno pisado hasta completar un minuto con tráfico. La parte de circulación conserva su duración original.

### Prueba de un minuto por salida

Al repetir los dos comandos anteriores con `--minute`, la escena siguió a 1920 × 1080 internos. La conducción inicial ocupó unos 14 s en Hoya y 11 s en Felo. Durante el resto de cada minuto el coche permaneció frenado con los espejos, la lluvia y los demás vehículos activos.

| Salida | Intervalos | FPS medios | Mínimo en 1 s | P95 en ms | P99 en ms | Máximo en ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya, primera | 7075 | 117,89 | 102,96 | 9,3 | 16,6 | 34,1 |
| Hoya, segunda | 6743 | 112,34 | 96,93 | 15,8 | 17,2 | 33,9 |
| Felo, primera | 6556 | 109,21 | 93,57 | 16,6 | 17,6 | 34,5 |
| Felo, segunda | 7039 | 117,28 | 102,45 | 9,3 | 16,7 | 25,0 |

De 27.413 intervalos, 372 superaron 16,77 ms y tres superaron 33,43 ms. Ninguno superó 50 ms y no se enlazaron programas en marcha. El mínimo por segundo supera 60 FPS en estas condiciones. Quedan tirones aislados y falta una conducción prolongada con más cambios de sector.

### Geometría y física de los dos frentes

- [La comprobación de accesos](../tests/shop-walk.test.ts) lanzó 208 rayos desde el paseo a las hojas de las 13 puertas comerciales. En Chrome, [las sondas de suelo](../tools/check-thresholds.mjs) encontraron baldosa en los 156 puntos del recorrido desde el umbral hasta los pilares. La altura sobre el terreno varió de 13,54 a 14,12 cm. Los 39 desniveles en el borde de los umbrales quedaron entre 2,02 y 16,44 cm. Son cotas virtuales, pendientes de contraste en calle. En Hoya se comprobaron los seis portales y los 294 balcones.
- Para reproducir las vistas, con Vite en el puerto 5173, ejecutar `node tools/park-front.mjs --mall doors sliding southDoors` y `node tools/park-front.mjs planters balconies entradaHoya houses`. Añadir `--rain --night` para repetir con lluvia. [Galería](palmas.md#acera-comercial-y-portales-de-hoya).
- [Rodadura](../tests/rolling.test.ts) y [rebajes](../tests/tribuna.test.ts) en las doce configuraciones, con cobertura parcial de grava o pavimento, inversión de marcha, dirección girada, rueda descargada y reposo. Se contrastaron el momento de guiñada y la aceleración con sus valores analíticos.
- En los [recorridos automáticos desde Hoya](recorridos.md) se llegó a los 21 destinos en seco y en mojado. Se sumaron 621,86 km y 621,85 km respectivamente, sin recolocaciones.

### Agua de la sesión y de la repetición

[Prueba a tres frecuencias](../tests/replay-film.test.ts) con los doce coches. Se parte a 36 km/h en punto muerto con la suspensión cargada. Durante 1,5 s se aplica un giro variable y se frena en el último medio segundo. Cada muestra de la repetición se compara sobre la misma trayectoria y la misma altura con la sesión original y con una referencia que deposita marcas en todos los pasos físicos. Se incluyen los bordes de ambas huellas donde al menos una conserva una marca. Las cifras representan diferencias absolutas de fracción de agua desplazada en puntos porcentuales.

| Lugar | Puntos | Media anterior frente a sesión | Media actual | P95 actual | Máximo actual | Media frente a 120 Hz | P95 frente a 120 Hz |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoya | 25.248 | 0,685 | 0,177 | 0,639 | 14,81 | 0,203 | 0,707 |
| Felo | 25.483 | 0,691 | 0,189 | 0,635 | 17,99 | 0,216 | 0,706 |

En Felo la muestra anterior incluía un punto menos. Quedan diferencias puntuales en la periferia de las huellas. En el cruce del ramal sobre la GC-3 se comprobaron 85 puntos con ambas rodadas y 6,40 m entre niveles. En la avenida Cronista Martín Moreno sobre la GC-23 fueron 79 puntos y 6,29 m. Se invirtió el orden de los vehículos y se contrastó la salida de las dos capas de textura. Son recorridos sobre segmentos cartografiados. La lluvia y las separaciones verticales proceden del modelo.

## Fluidez y detalle en Hoya y Siete Palmas

Revisión de 29 de diciembre de 2026. Para la prueba se utilizó un Apple M2 Max con Electron 45.8.2, salida de 1920 × 1080, calidad alta y cámara del conductor. Se inició de noche a las 22 h 38, con lluvia, hasta 3 mm de agua y tráfico alto. El primer arranque de cada pareja abre un perfil temporal vacío y el segundo lo reutiliza. No se vaciaron las cachés del sistema. La referencia es `ca12f8c` y la revisión es `d2eaf32`. La revisión utiliza la opción de resolución adaptativa activada de forma predeterminada.

| Lugar y compilación | FPS iniciales | FPS al reabrir | Peor P95 de cada arranque en ms | Intervalos de más de 50 ms |
|---|---:|---:|---:|---:|
| Hoya del Enamorado, referencia | 41,7 | 45,2 | 46,6 / 38,1 | 4 / 2 |
| Hoya del Enamorado, revisión | 62,7 | 60,4 | 26,4 / 26,1 | 1 / 0 |
| Pintor Felo Monzón, referencia | 51,8 | 57,5 | 33,3 / 27,8 | 1 / 0 |
| Pintor Felo Monzón, revisión | 70,7 | 67,7 | 25,0 / 26,2 | 0 / 0 |

Se suman los intervalos entre llamadas a `requestAnimationFrame` y se dividen por la duración observada en ocho ventanas por arranque. Se incluye el tiempo detenido. En Felo se frena antes del ceda, de modo que sus cifras solo son comparables con las de la misma salida. El P95 es el peor percentil 95 de las ocho ventanas. Estas cifras miden la presentación de la escena, con la espera del compositor incluida. No aíslan el tiempo de GPU.

En Hoya se registraron resoluciones internas de 1728 × 972 y 1382 × 778 al cierre de las ventanas. En Felo se observaron 1920 × 1080 y 1728 × 972. Los intervalos máximos de cada arranque fueron de 90,3 y 31,4 ms en Hoya y de 33,7 y 33,2 ms en Felo. La ventana más lenta de Hoya promedió 56,5 FPS y la de Felo 55,3. La espera desde el inicio de práctica fue de 5,85 y 6,20 s y de 5,16 y 6,94 s, respectivamente. En otra pareja inmediatamente anterior a la instrumentación de pausa, Hoya promedió 57,1 y 62,5 FPS. Persiste la variabilidad entre ejecuciones y no se sostienen 60 FPS en todo momento. Falta repetir con sesiones largas y en un equipo de gama media.

### Reproducción de las mediciones

```sh
npm run build
node tools/benchmark-desktop.mjs --moving --night --trace-frames
node tools/benchmark-desktop.mjs --mall --night --trace-frames
node --import tsx tools/audit-fronts.mjs
node --import tsx tools/autodrive.mjs --island
node --import tsx tools/autodrive.mjs --island --wet
```

Los [ensayos de visibilidad](../tests/street-detail.test.ts) cambian entre cámara frontal, cámara vacía y retrovisor. Verifican los colores, la posición, la restauración de las copas después de dibujar sombras y la exclusión de la pausa al calcular los intervalos. La [prueba del mobiliario](../tests/street-bounds.test.ts) cuenta una vez cada uno de 30.000 triángulos y comprueba la visibilidad de una diagonal que atraviesa varias celdas. En un muestreo independiente de 60 fotogramas de Hoya, sumando sombras, vistas secundarias y vista principal, se observaron 5,23 millones de triángulos por imagen antes del filtro de tráfico y la división de los grupos, y 3,31 millones después. La resolución interna durante ambos muestreos varió.

### Fachadas y calzada

![Huecos de los balcones de Hoya con luz de día](media/hoya-vanos.jpg)

[Los ensayos de fachadas](../tests/street-wall.test.ts) comprueban los 294 vidrios y la partición de las medianeras. En los seis portales se observaron 18 separaciones entre el peldaño y la superficie de apoyo de 2,44 a 17,87 cm. Son distancias dentro del modelo. Véanse [el origen de las cotas y sus límites](palmas.md#balcones-de-hoya-y-planta-baja-de-felo-monzón).

![Escaparates y reflejos de noche en el frente comercial de Felo Monzón](media/felo-escaparates.jpg)

Con Vite en ejecución, `node tools/wheel-wake.mjs --medium` de día a 720p y `node tools/wheel-wake.mjs --night` de noche a 1080p comparan dos alturas en cada zona. Se añadió una segunda pasada sintética 4 m por encima de la primera solo para la prueba. Antes de esa pasada el nivel superior permaneció intacto. A 1080p cambiaron 5.014 y 3.283 píxeles en los niveles inferior y superior de Hoya, y 4.783 y 3.322 en Felo. Tras nueve segundos el recuento fue cero en las cuatro pruebas. La [repetición](../tests/wheel-wake.test.ts) comprueba saltos, retroceso y conservación de las muestras originales.

La conducción automática desde Hoya llegó a los 21 destinos en seco y con agua, sin recolocaciones. Se registraron 621,85 km por configuración. Las pruebas cubren ejes seleccionados y no acreditan el estado de cada calle.

## Rodadas en Hoya y Siete Palmas

Revisión del 29 de diciembre de 2026. Dos compactos iguales parten del mismo punto a 36 km/h en segunda, con el embrague pisado y agua de hasta 3 mm. Uno calcula la película restante tras el paso de cada rueda. El otro encuentra la película inicial en cada punto. Se ensayan por separado el segmento 20018 de Hoya del Enamorado y el 19417 de Pintor Felo Monzón.

- En el primer segundo, tras cruzar la distancia entre ejes, las ruedas delanteras mantuvieron la lectura del control dentro del 1 %. A los 0,5 s las traseras registraron entre el 62 y el 65 % de la profundidad del control. Disminuyeron la fuerza de arrastre y el apoyo hidráulico. La diferencia de velocidad al segundo fue inferior a 0,01 m/s.
- [Los ensayos del núcleo](../tests/wheel-wake.test.ts) cubren la marcha atrás, descargas, paradas, saltos, dos alturas, una guagua y un turismo precedente. Se comprueba la continuidad de la textura al trasladar el origen, el retorno del agua y el borrado en un reinicio.
- [La comparación de imagen](../tools/wheel-wake.mjs) sitúa un turismo doce metros por delante al final de su recorrido. Cámara en cabina, asiento elevado 6 cm, lluvia de 3 mm y tráfico de prueba. Se mantiene la imagen reflejada y se apartan de la medición los cristales mojados, las gotas en el aire y el agua pulverizada. Se cuentan los píxeles que varían al menos tres niveles de verde al activar las huellas en la misma escena. Las capturas conservan la lluvia visible.

![Rodadas detrás del turismo en Pintor Felo Monzón](media/rodadas-felo.jpg)

| Chrome, WebGL2 | Recién formadas | A los 2 s | A los 6 s | A los 9 s | Huella trasladada 4 m en vertical |
|---|---:|---:|---:|---:|---:|
| Hoya, 1280 × 720, día | 2.960 | 1.778 | 0 | 0 | 0 |
| Felo, 1280 × 720, día | 2.195 | 1.226 | 9 | 0 | 0 |
| Hoya, 1920 × 1080, noche | 5.015 | 2.367 | 0 | 0 | 0 |
| Felo, 1920 × 1080, noche | 4.735 | 2.046 | 13 | 0 | 0 |

La [prueba de reflejos en movimiento](../tools/wet-drive.mjs) pasó en las dos calles a 720p de día. El error medio absoluto del muestreo fue de 0,49 y 0,50 niveles. El recuento en imagen mide el efecto del material. La profundidad y los tiempos de reposición son hipótesis del [modelo local](ingenieria.md#agua-desplazada-por-las-ruedas).

### Retrovisor derecho con las líneas 24 y 26

Se situó una guagua tres metros antes de la estación longitudinal de la primera parada de su recorrido. El compacto se coloca sobre el carril contiguo, tomando la proyección del punto situado 13 m más adelante en el recorrido. Se observa el retrovisor derecho ampliado con la misma humedad que el espejo de la puerta. Se comparan fotogramas con la posición y el tiempo fijos, desactivando por separado las luces laterales y el intermitente izquierdo. Se cuentan los píxeles cuyo canal rojo aumenta más de ocho niveles.

![La 26 en el espejo derecho en Pintor Felo Monzón con lluvia de noche](media/retrovisor-guagua-26.jpg)

| Escena del 12 de julio simulado | Píxeles de posición a 720p | Intermitente a 720p | Posición a 1080p | Intermitente a 1080p |
|---|---:|---:|---:|---:|
| 24, Diego Betancor Suárez, 22:35, lluvia | 6 | 26 | 17 | 70 |
| 26, Pintor Felo Monzón, 22:35, lluvia | 6 | 30 | 11 | 63 |
| 24, Diego Betancor Suárez, 07:24, seco | 6 | 21 | 18 | 61 |
| 26, Pintor Felo Monzón, 07:24, seco | 6 | 28 | 15 | 61 |

En la 26 a 720p las luces de posición ocupaban un píxel en lluvia y dos en seco. Al dar relieve a la lente sobresaliendo de la junta se distinguen seis en ambos casos. Con lluvia, desactivar solo las gotas del espejo cambia más de cuatro niveles de verde en 1.660 a 3.830 píxeles. En seco cambian cero. La altura solar calculada al amanecer es de 1,44 a 1,45 grados en el sector trasero. No se comprobó que el disco solar estuviera libre de oclusiones. Quedan por medir la legibilidad en marcha y las condiciones de deslumbramiento directo.

Para repetir las pruebas de imagen con Vite en el puerto 5173 y Chrome instalado, ejecutar desde la raíz del proyecto.

```sh
node --import tsx tools/wet-drive.mjs --medium hoya felo
node tools/wheel-wake.mjs --medium
node tools/wheel-wake.mjs --night
node tools/mirror-coach.mjs --medium --night
node tools/mirror-coach.mjs --medium
node tools/mirror-coach.mjs --night
node tools/mirror-coach.mjs
```

### Discontinuas y reductores

Se reprodujeron los [36 trazos ajustados con dos ortofotos](palmas.md#extremos-de-las-discontinuas-en-hoya-y-siete-palmas) con resultado idéntico byte a byte. En los 72 extremos se comprobó la transición de material y que media huella queda pintada al centrarla en el borde. Se mantuvieron los tramos sin nueva evidencia.

La [integral del contacto](../tests/calming-contact.test.ts) se contrastó con una cuadrícula de 160 × 160 puntos sobre el neumático. En cuatro tipos de perfil, seis orientaciones, dos longitudes relativas y cuatro posiciones por combinación, el error de altura quedó por debajo de 0,003 mm. Es una comparación numérica con la superficie del simulador. Los datos no determinan la altura de los reductores reales.

Los [42 recorridos de prueba](../tools/autodrive.mjs) en seco y mojado desde Hoya a los 21 destinos municipales completaron 621,85 km por configuración sin recolocaciones. Esta prueba del grafo y la conducción no activa la película opcional de agua ni incluye tráfico interactivo.

## Frenada de la 35 en Hoya del Enamorado

Pruebas del 29 de diciembre de 2026 con Chrome y WebGL2 en el Mac de desarrollo. Se siguió la guagua desde la salida de su recorrido en el sentido 0, con pasos de 1/30 s. Las tres poses pertenecen a la arista 222416 de la calle Hoya del Enamorado. Al pasar por 346, 349 y 352 m de recorrido iba a 8,65, 8,17 y 7,69 m/s. El coche se coloca 13 m atrás sobre la misma guía. La distancia mínima entre envolventes fue de 5,81 m.

![La tercera luz de freno de la 35 sobre el indicador de línea en Hoya](media/guagua-freno-hoya.jpg)

Con Vite en el puerto 5173, ejecutar las seis combinaciones de [la prueba en curva](../tools/coach-turn.mjs). Sin opciones se usa la calidad alta, las 22:12, lluvia de 3 mm y luces de cruce. La opción de día selecciona las 14:12 en seco.

```sh
node --import tsx tools/coach-turn.mjs --low
node --import tsx tools/coach-turn.mjs --low --day
node --import tsx tools/coach-turn.mjs --medium
node --import tsx tools/coach-turn.mjs --medium --day
node --import tsx tools/coach-turn.mjs
node --import tsx tools/coach-turn.mjs --day
```

Se probaron cinco cámaras por pose, detrás, delante, ambos lados y el asiento del conductor. La [máscara de profundidad](../tools/check-coach.mjs) clasifica los triángulos de las cuatro cubiertas y 33 zonas de iluminación. Cada grupo de cinco cámaras debe reunir las 37 etiquetas. En las dos vistas traseras se compara cada uno de los once pilotos rojos con la misma imagen sin frenar. El tiempo, los faros, la posición de las ruedas y la suspensión se mantienen. Se mide el color de la imagen final en una escala de 0 a 255.

En la versión anterior faltaba el piloto central alto en las doce imágenes traseras de calidad media. Su lente quedaba detrás de la cubierta. Con lluvia, el menor aumento medio del canal rojo en los otros diez pilotos era de 9,11 niveles. Se adelantó la lente hacia el exterior, se separaron marco, material rojo y emisores, y se ajustó el brillo frontal para el dibujo sin HDR.

| Calidad | Resolución | Mínimo de píxeles del piloto central | Menor aumento rojo en seco | Menor aumento rojo con lluvia | Mayor luminancia media de las cuatro zonas delanteras con lluvia |
|---|---|---:|---:|---:|---:|
| Baja | 1020 × 606 | 117 | 122,97 | 36,79 | 211,66 |
| Media | 1360 × 808 | 234 | 121,59 | 32,46 | 232,96 |
| Alta | 1360 × 808 | 234 | 131,00 | 34,28 | 233,00 |

Pasaron las 90 vistas. Se detectaron las once zonas rojas en las 36 imágenes desde atrás o desde cabina. Cada cubierta del lado observado sumó al menos 1.251 píxeles. En Mimosa se repitieron 36 vistas de la parada 454, en tres distancias y las tres calidades, con y sin luces y con cámara interior y exterior. Para repetir, utilizar `node tools/lighting-coach.mjs 2 faros` cambiando 2 por 1 y 0. Es una comparación de imágenes de la simulación. Sigue pendiente medir otras GPU y contrastar la distribución de luz con referencias fotométricas.

### Apoyo de las líneas 24, 26 y 35

La [prueba de carga](../tests/coach-contact.test.ts) verifica 405 combinaciones de pendiente, peralte, torsión y aceleración. Se verifica además que dos huellas sobre pintura mojada limitan más la frenada bajo el eje cargado. En la guía de Pintor Felo Monzón se varía la carga delantera manteniendo fijas las marcas. Cambia la fracción de pintura en más de veinte muestras delanteras y se mantiene la trasera.

En cinco recorridos en seco y mojado se examinaron 1.500 poses, 540 con freno y velocidad superior a 1 m/s, 351 de ellas con dirección superior a 0,08 rad en valor absoluto. En 162 poses la guagua estaba inclinada para el acceso a la parada. En los 6.000 apoyos, la diferencia máxima entre el punto inferior de la cubierta y su plano local fue de 1,5 × 10⁻⁸ m. El acortamiento del radio vertical estuvo entre 6,08 y 15,04 mm. Esa tolerancia mide la coherencia entre dos cálculos internos. El [modelo de carga](ingenieria.md#carga-de-las-guaguas-y-movimiento-de-cabina) necesita contraste con datos externos.

## Visibilidad al salir de Donante Altruista

[Prueba en cabina](../tools/donante-sight.mjs) con el compacto escuela mirando 0,92 rad a la izquierda, como al mantener **1**. Se colocó el coche en seis posiciones de la guía 56669. La distancia se mide desde el plano delantero del paragolpes hasta la proyección longitudinal del nodo de STOP 12047756777. La marca real y los márgenes de detención sobre el terreno siguen pendientes de comprobación.

La tabla muestra el porcentaje de la silueta opaca del turismo de Diego que se ve en pantalla con la cabina completa. En cada pareja se lee primero la postura normal y después el avance con **T**. El turismo se fija al 35 % del tramo 56607. Se conserva el compacto estacionado de la escena y luego se sustituye, solo para la prueba, por un SUV de 4,95 m y una furgoneta de 4,76 m.

| Distancia al nodo | Compacto | SUV grande | Furgoneta |
|---|---:|---:|---:|
| 3,00 m | 7,5 → 8,0 | 0,6 → 0,5 | 0,0 → 0,0 |
| 2,00 m | 17,0 → 19,3 | 2,0 → 3,5 | 3,2 → 4,7 |
| 1,30 m | 24,8 → 26,8 | 8,1 → 10,5 | 9,6 → 11,9 |
| 0,80 m | 30,8 → 33,1 | 14,6 → 16,6 | 15,2 → 17,2 |
| 0,40 m | 35,9 → 38,6 | 19,3 → 21,4 | 19,5 → 21,9 |
| 0,15 m | 39,4 → 42,3 | 22,2 → 24,7 | 22,3 → 25,4 |

El montante delantero oculta distintas partes del coche según su posición en Diego. Sin cabina, al 72 % del tramo, se ve el 100 % del turismo. Con cabina y a 0,80 m del nodo se ve el 79,8 % en posición normal y el 65,5 % al asomarse. Al 84 % del tramo, a 3 m del nodo, se pasa del [83,5 %](media/donante-montante.jpg) al [96,9 %](media/donante-mirada.jpg). Cambiar de postura permite inspeccionar la zona que antes quedaba tapada. No siempre aumenta la porción visible.

En la misma prueba se colocó una guagua de 10,4 m como segundo tipo de vehículo transversal. Al 35 % del tramo, con furgoneta aparcada y a 3 m del nodo, se ve el 63,1 % de la silueta en cuadro frente al 0 % del turismo. La guagua de ensayo no acredita un servicio de línea por ese acceso. Los tres objetos de prueba están inmóviles en cada toma. La comparación descarta las superficies transparentes del vehículo y solo cuenta la silueta proyectada dentro del encuadre. Mide geometría, sin evaluar tiempos de reacción ni reconocer objetos en movimiento.

Se midieron 160 vistas en seco y 160 con lluvia nocturna. La mayor variación de silueta visible entre ambas ejecuciones fue de 0,235 puntos porcentuales. La distancia mínima entre las envolventes comprobadas fue de 20,1 cm. Se incluyen los dos extremos del ajuste longitudinal del asiento a 15 cm del nodo. Con el ajuste central, el ojo avanzó 20 cm y se desplazó 5,17 cm hacia la izquierda. La matriz de la cabina se mantuvo fija con una diferencia máxima de 2,3 × 10⁻¹⁶ por componente en seco. Se comprobó el retorno de la mirada al soltar el mando y el límite de recorrido entre 24 y 144 FPS en [pruebas de integración temporal](../tests/head-motion.test.ts).

```sh
# Con npm run dev en el puerto 5173
node tools/donante-sight.mjs
node tools/donante-sight.mjs --night
# Contra la compilación servida en el puerto 5189
node tools/driver-reach.mjs http://127.0.0.1:5189/
```

### Gotas sobre las dos ventanillas

La [comparación de la imagen con el cristal seco y mojado](../tools/check-door-rain.mjs) utiliza el mismo fotograma dos veces. Se cambia solo el agua sobre las puertas. La escena conserva la lluvia exterior, el parabrisas y los faros. Una segunda pasada dibuja la geometría de los cristales sobre el búfer de profundidad. Se cuenta como cambio una diferencia de tres o más niveles en el canal verde de 8 bits.

Se probaron cuatro ángulos de mirada, ±0,92 y ±1,45 rad, desde el asiento y al asomarse. Pasaron las 48 vistas. En la columna exterior se indica el máximo de píxeles cambiados fuera de la máscara de las lunas por vista. El recuento fuera de la máscara quedó por debajo del 0,50 % del recuento dentro del cristal.

| Calidad | Hora | Porcentaje de la ventanilla visible que cambió | Máximo exterior |
|---|---|---:|---:|
| Baja | 14:12 | 6,40–9,96 % | 4 |
| Media | 14:12 | 5,75–7,47 % | 53 |
| Alta | 14:12 | 5,84–7,81 % | 48 |
| Baja | 22:12 | 3,56–4,02 % | 8 |
| Media | 22:12 | 4,79–6,81 % | 44 |
| Alta | 22:12 | 4,78–6,77 % | 29 |

Para repetir, ejecutar `node tools/donante-sight.mjs --panes` con Vite activo. Añadir `--night` para la noche, y `--low` o `--medium` para las otras calidades. Las [pruebas del abrigo](../tests/rainfall.test.ts) cubren viento cruzado, cambio de sentido, tableros solapados, secado y reinicio del reloj. Queda por contrastar la distribución de gotas con observaciones reales.

## Asfalto mojado desde cabina

Ensayo local del 29 de diciembre de 2026 con Chrome en el Mac de desarrollo. Se usaron el compacto de escuela, lluvia con ajuste de 3 mm, limpiaparabrisas y la cámara del conductor. La fecha simulada fue el 12 de julio de 2026, a las 14:12 y a las 22:12. La [sonda de conducción](../tools/wet-drive.mjs) reproduce en el navegador estados del vehículo calculados a 120 Hz con el modelo de suspensión, las superficies y las cargas de las ruedas. No se generó tráfico en movimiento.

![Frenada en Hoya del Enamorado bajo la lluvia](media/lluvia-cabina-hoya.jpg)

Con `npm run dev` activo en el puerto 5173, ejecutar en otra terminal las cuatro variantes. Cada una recorre cuatro escenas y guarda los JPEG de la vista normal en `.cache/wet-*.jpg`.

```sh
node --import tsx tools/wet-drive.mjs --medium
node --import tsx tools/wet-drive.mjs --medium --night
node --import tsx tools/wet-drive.mjs
node --import tsx tools/wet-drive.mjs --night
```

Por escena se dibujan 14 imágenes espaciadas 1/60 s en tiempo simulado. Tras seis de calentamiento se miden ocho. La [máscara](../tools/check-wet.mjs) identifica los píxeles de asfalto visible a menos de 24 m, descarta bordes según los cuatro vecinos y distingue el material de los tramos con coordenadas de carril. Se mantiene la oclusión de cabina. Las lecturas directas del suelo excluyen el posprocesado, las gotas del cristal, la lluvia en el aire y las estelas.

El residuo es la diferencia entre el canal verde central de 8 bits y la media de cuatro muestras desplazadas un cuarto de píxel en ambos ejes. La tabla recoge la media del cambio absoluto de ese residuo entre imágenes sucesivas en la misma posición de pantalla. Un valor menor indica menos variación por submuestreo. Se comparó el sombreado anterior con el nuevo, conservando el movimiento de la cámara y la física de ruedas. Se ensayaron también 1080p de día y 720p de noche con la versión nueva.

| Escena y arista | Maniobra durante las ocho imágenes | Día, medio 720p, antes → después | Noche, alto 1080p, antes → después |
| --- | --- | ---: | ---: |
| Hoya del Enamorado, 20018 | 32,36 → 30,02 km/h | 5,0511 → 0,6260 | 1,7580 → 0,4648 |
| Pintor Felo Monzón, 19417 | 32,25 → 29,88 km/h | 5,4523 → 0,6928 | 3,1088 → 0,5006 |
| Salida hacia Guillermo, 56631 | Giro de 2,97° a unos 8 km/h | 2,1449 → 0,4905 | 0,4166 → 0,2704 |
| Escaleritas, 60105 | 33,67 → 31,66 km/h | 0,2558 → 0,4018 | 0,2674 → 0,2951 |

![Lluvia de noche frente al centro comercial de Siete Palmas](media/lluvia-cabina-felo.jpg)

En Escaleritas aumentó el residuo. Antes, en la franja con coordenadas de carril, **ningún píxel cambiaba** al desactivar el reflejo. Con la corrección cambiaron en dos niveles o más el 90,94 % de 109.054 muestras diurnas y el 99,06 % de 256.224 nocturnas. La prueba exige señal de reflejo, contraste y estabilidad a la vez. La variación media entre imágenes debe ser inferior a 1,4 niveles y al menos el 55 % de las muestras debe responder al reflejo. Las 16 combinaciones pasaron los límites. Esta prueba corta mide el muestreo en el suelo visible. No estima la calidad percibida de la lluvia, la tasa de imágenes por segundo ni el rendimiento de otras GPU.

![Reflejo de la escena en las bandas de rodadura de Escaleritas](media/lluvia-cabina-escaleritas.jpg)

La [prueba de agua bajo el neumático](../tests/water.test.ts) compara el promedio de la función de acumulación con una cuadrícula de 32 × 32 puntos. Se ensayaron 37 poses en cada uno de dos lugares de Hoya y Siete Palmas, los anchos de los doce coches y de la guagua y tres escalas de carga. En 2.886 comparaciones, el error medio absoluto del factor adimensional bajó de 0,001271 con la muestra central a 0,00000966 con cuatro puntos. El máximo bajó de 0,013144 a 0,000569. También se ensayó la frenada con dirección de los doce modelos. Es una comparación numérica interna. Faltan mediciones de neumáticos, drenaje y pérdida de adherencia en la calle.

## Continuidad en los dos pasillos de Donante

Se ampliaron las [pruebas de los enlaces](../tests/donante.test.ts) a las tres aristas de cada [serie de nodos](palmas.md#curvas-detrás-del-edificio-de-donante), hasta 11 m dentro de los dos pasillos largos. Se muestrearon en ambos sentidos con pasos de hasta 5 cm. Al entrar en 188710 y 56630 el cambio instantáneo de orientación llegaba a 70,71° y 40,23°. En la nueva trayectoria el máximo entre muestras fue 0,742°. En 30.504 evaluaciones con los doce coches, la pendiente longitudinal máxima fue del 4,10 %, la transversal del 6,55 % y la torsión diagonal de 7,00 mm. Son medidas del modelo.

Antes de reconstruir la malla, al seguir el trazado angular las diferencias de altura bajo las ruedas llegaban a 47,02 cm en 188709 y 47,36 cm en 188710. Cambiar solo el guiado aún dejaba 2,52 cm de diferencia máxima en la zona. La [prueba de apoyo](../tools/check-donante.mjs) con la nueva superficie comprueba también las antiguas esquinas, para evitar que una trayectoria mejor oculte una discontinuidad. En cada uno de los cuatro ajustes se comprobaron 215.404 muestras del conjunto, incluidas marcas y explanada. En los dos enlaces intermedios y los cuatro tramos de 3 m a ambos lados de los nodos 4281948309 y 1710195389, las 7.944 posiciones de carrocería quedaron libres de obstáculos y el error de altura de rueda no pasó de 0,73 mm. En los empalmes exteriores de 188708 y 56628 fue de 7,98 y 8,33 mm. En el conjunto de la explanada se alcanzaron 17,60 mm.

Se hicieron 44 vistas en calidad baja y alta, de día en seco y de noche con lluvia. La vista del fondo del pasillo aún muestra bordes angulosos y una explanada poco detallada. Para reproducir las vistas, con Vite activo, repetir la orden con `--low`, con `--rain --night` y con ambos ajustes.

```sh
node tools/park-front.mjs --saramago --jpeg diegoPilarDonantePlan diegoPilarDonanteElbows diegoPilarDonanteUpper diegoPilarDonanteLower diegoPilarDonanteAisle diegoPilarDonanteView diegoPilarDonanteEast diegoPilarDonanteLeft diegoPilarDonanteMerge diegoPilarDonanteExit diegoPilarDonanteAdvance
```

El [conductor de pruebas](../tools/pilar-path.mjs) mira 2,4 m por delante en estos giros, corrige el objetivo según el cambio de rumbo y modera la aceleración lateral a 0,55 m/s². Este ajuste solo afecta al banco de pruebas. El jugador conserva el control del volante. Se redujo a 50 cm la tolerancia de las dos salidas. En 480 recorridos de diez itinerarios, doce coches, dos velocidades objetivo y dos firmes, todas las ruedas mantuvieron más de 1.337 N de carga. La separación mínima de los estacionados fue de 63,3 cm en el conjunto y 1,23 m en las dos salidas.

| Desviación máxima del conductor de prueba | Objetivo 10 km/h, antes → después | Objetivo 14 km/h, antes → después |
| --- | ---: | ---: |
| Hacia Guillermo | 86,9 → 40,8 cm | 94,6 → 40,7 cm |
| Hacia Diego | 81,3 → 46,5 cm | 85,7 → 46,6 cm |
| Cuatro recorridos nuevos por los extremos | hasta 29,1 cm | hasta 29,1 cm |

En 64 recorridos del tráfico a 30 Hz, el desplazamiento máximo por paso fue 17,78 cm y el cambio de rumbo 0,01771 rad. En otras 32 pruebas con el paso ocupado durante 20 s, la espera mínima fue de 244 pasos. Cuando había cola en Diego, el siguiente coche quedó antes del último arco y lo recorrió después de despejarse. En 3.040 posiciones del tramo 188712 se midió una torsión máxima de 2,501 mm y un cambio máximo de 0,207 mm por paso. La medición del arco se hizo al pasar, sin superponer los dos vehículos.

En la primera ejecución de tráfico libre hubo un contacto en seco en el paso 1.514 de la semilla 26. El coche de 56631 frenó demasiado tarde y quedó detenido con el morro en la trayectoria de 76364. Se desplazó el punto de decisión para que la frenada se complete antes de esa zona. En 66 llegadas escalonadas desde Virgen del Pilar, el vehículo de Donante pasó primero en 24 y esperó en 42. Las dos carrocerías conservaron más de 1,52 m de separación. En una ampliación local se recorrieron los ocho pares de vehículos con el coche del pasillo en el índice de tráfico de 0 a 7 y el de la vía principal cuatro posiciones más adelante, módulo ocho. En 528 encuentros el margen mínimo fue de 1,13 m. El juego de 66 llegadas con los índices 3 y 7 queda en la batería habitual.

```sh
node --import tsx --test tests/donante.test.ts tests/pilar.test.ts
node --import tsx tools/pilar-drive.mjs --donante
node --import tsx tools/pilar-queue.mjs
node --import tsx tools/pilar-traffic.mjs
node --import tsx tools/pilar-brake.mjs
node --import tsx tools/pilar-free.mjs 96 --drain
```

En la repetición de [tráfico libre](../tools/pilar-free.mjs), con 96 semillas por firme, se siguió a cada coche detectado en una de las seis trayectorias guiadas de la miniglorieta. Tras 90 s se cerraron las incorporaciones. De los 790 coches en seco quedaban 105 por salir y de los 810 con lluvia quedaban 117. Salieron todos, con un máximo adicional de 25,77 s en seco y 46,14 s con lluvia. Hubo 691.268 comprobaciones de contacto entre carrocerías cercanas, incluidas las estacionadas, sin solapes en el área examinada. También pasaron los 108 coches de las pruebas de colas, los 96 de las pruebas de tres llegadas y los 144 pares de frenadas.

### Pruebas de la compilación local con lluvia

La compilación de `4eec935` pasó `npm run build` y las 953 pruebas de Node. Vite mantiene el aviso de tamaño de los módulos. Pasaron cuatro pruebas de Python, Ruff para el extractor modificado y las comprobaciones de regeneración de los dos sectores y el mapa de sombras. SHA-256 de `core/donante.json` tras regenerar los puntos y las filas de plazas, `8be7592d18fc5b9ebd4d33f05ff60d74fc4e0d90394f649324d9bd9d2e2006b3`.

Se sirvió `dist` por HTTP local. [Chrome](../tools/streaming.mjs) verificó el módulo `index-CKX2iiFn` y cinco salidas de noche con calidad alta, tráfico alto y lluvia con ajuste de 3 mm. En Donante, Diego Betancor Suárez y Violeta se realizaron dos arranques y dos frenadas, con espera entre ambos. Se recorrieron 16, 18 y 19 m respectivamente. En Pintor Felo Monzón se recorrieron 29 m y en Hoya del Enamorado 28 m. Los cinco informes terminaron sin faltas. Son pruebas breves del arranque y la conducción.

En [Edge 159, Firefox 162 y WebKit 27.2](../tools/browsers.mjs) se arrancó en Donante de noche, se cambió de cámara y se activó el limpiaparabrisas. Los tres mostraron 2,7 mm al arrancar, alcanzaron 19 km/h y abrieron el informe de lluvia sin errores de página ni consola.

## Peatones y cámaras en Siete Palmas

Revisión de la compilación `51f9d2c` del 29 de diciembre de 2026. La [prueba de los ocho pasos de Pintor Felo Monzón](../tools/mall-traffic.mjs) falló en el nodo 4278024200 con la semilla 1. Exigía que la persona estuviera siempre en movimiento dentro de la calzada. En el instante 1.211 de la simulación a 30 Hz había frenado al 27,5 % del cruce. Su velocidad era cero y la reserva de paso seguía activa.

La prueba actual comprueba que la petición se mantiene hasta salir de la calzada, que la posición permanece estable durante la pausa y que la persona reanuda el paso sin retroceder ni desaparecer. Se usan los límites de los bordillos en cada calzada. En tráfico alto se incluyen las dos trayectorias separadas del eje central por 53 cm, que quedaban fuera de la franja anterior de 3 cm a cada lado. Se contrastan las cajas de personas y vehículos próximos, incluidas las bicicletas si las hay. Se ejecutaron 24 semillas por cada pareja de pasos con tres densidades, durante 90 s por sesión.

| Firme | Sesiones | Cruces de una calzada terminados | De ellos, en tráfico alto | Pausas y reanudaciones | Pausa máxima | Comparaciones de proximidad |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Seco | 96 | 339 | 168 | 21 | 2,90 s | 21.352 |
| Mojado | 96 | 344 | 173 | 20 | 2,63 s | 19.320 |

No hubo contactos en esas comparaciones. Se cuentan cruces individuales de una calzada y se excluye el recorrido por la mediana. Un mismo vehículo puede aparecer en varios instantes. El cambio está en el ensayo. La reacción del peatón ante un conflicto ya formaba parte del simulador.

En el ensayo de dos guaguas con semáforo se completaron 32 casos. En las 160 maniobras con tráfico mixto junto a los andenes 704 y 736, la distancia mínima registrada entre guaguas fue de 2,10 m y la separación mínima al bordillo, de 20 cm. Se emplearon llegadas controladas.

```sh
node --import tsx tools/mall-traffic.mjs
node --import tsx tools/mall-traffic.mjs --wet
node --import tsx tools/felo-phase.mjs
node --import tsx tools/felo-platform.mjs --full --mixed
```

### Vista del conductor y cambios de cámara

En Electron local en un Mac con M2 Max, a 1920 × 1080 y calidad alta, se recorrió dos veces el ciclo de nueve cámaras en Pintor Felo Monzón. El coche se movía entre 19 y 32 km/h y el limpiaparabrisas estaba activo. En los 30 intervalos de presentación tras cada cambio, el máximo observado fue de 27 ms. La medición incluye el tiempo del compositor y del navegador. Se utilizó un perfil temporal.

![Vista del conductor en Donante Altruista con lluvia nocturna en la aplicación local](media/donante-cabina.jpg)

En otro perfil temporal de Electron, con lluvia de hasta 3 mm, tráfico alto y horario nocturno en Donante, pasaron 7,16 s desde el inicio de la práctica hasta retirar la pantalla de carga. Al reabrir el perfil fueron 5,98 s. Las 16 ventanas de muestreo registraron entre 70,68 y 74,49 imágenes por segundo. El coche alcanzó 17 km/h en ambos intentos y permaneció detenido durante parte de la medida. Es una observación en un solo equipo, sin aislar el efecto de la caché del sistema ni las demás tareas en curso.

```sh
node tools/desktop-test.mjs "$(node -p "require('electron')")" --local --high --water --mall --moving --cameras
node tools/benchmark-desktop.mjs --donante --night --trace-startup
```

## Incorporación desde el pasillo a Diego

El 29 de diciembre de 2026 se continuó desde `dd6bc39` con un [enlace curvo al acceso sur de la miniglorieta](ingenieria.md#salida-del-pasillo-hacia-diego). Pasaron 947 pruebas de Node, la compilación local con el aviso de tamaño de Vite y la comprobación de la malla de luz. Las [mediciones de la primera revisión](#apoyo-y-tráfico-en-donante-altruista) corresponden al trazado anterior.

### Curva y frenada

Con la nueva geometría, al muestrear cada 5 cm el giro sobre el relieve de la revisión anterior se obtuvo una inclinación transversal máxima del 7,46 %. Al suavizar el perfil a la entrada de Diego quedó en el 5,77 %. En 188711 la torsión máxima en el barrido cada 20 cm pasó de 4,91 a 4,08 mm y en 188712 pasó de 0,74 a 2,56 mm. Estas dos últimas comparaciones incluyen el cambio de trayectoria. En 35.052 posiciones de los seis itinerarios, la torsión máxima con el terreno general fue de 14,23 mm y con el perfil local, de 6,99 mm.

Se realizaron 288 recorridos, 48 de ellos por la nueva salida. La desviación máxima del centro de la carrocería en ese giro fue de 0,81 m a 10 km/h y de 0,86 m a 14 km/h. Superó la tolerancia de 0,50 m del ensayo inicial de los tramos menos cerrados. Se conservó esa tolerancia para ellos. Para el giro nuevo se comprueban 0,90 m de desviación máxima y más de 1 m a los estacionados. En la incorporación hacia Guillermo se mantuvo el máximo de 1 m de desviación y también se exige ahora más de 1 m a los estacionados. La separación mínima medida fue de 1,23 m al salir hacia Diego y 1,31 m hacia Guillermo. Ninguna rueda tocó un bordillo en los recorridos ensayados. Queda por ajustar el seguimiento del volante de los vehículos largos y contrastar el radio real.

Las 144 parejas de frenadas se repitieron con el perfil revisado. A 28 km/h sobre 3 mm de agua se midieron entre 4,71 y 6,22 m, con un aumento de entre 1,6 y 22,5 cm respecto a la misma prueba sin efecto de la pintura. A 28 km/h en seco, la distancia aumentó en 34 de las 36 parejas.

### Vehículos en espera

En la primera ejecución del nuevo giro con tráfico libre se detectaron cuatro alcances. El coche parado ante el ceda quedaba fuera del tramo que se comprobaba antes de girar. Con la detección ampliada, dieciséis escenarios con un vehículo esperando detrás de otro mantuvieron más de un metro de separación entre ellos. Otros dieciséis ensayos dejaron libre el acceso hasta el ceda y mantuvieron el disco ocupado. Se ensayaron ambos destinos, en seco y mojado. Se exigió en los dos grupos una espera superior a ocho segundos, la reanudación, pasos menores de 27 cm y cambios de orientación menores de 0,03 rad por actualización a 30 Hz.

Con las mismas 72 semillas en cada estado del firme, el ensayo de tráfico libre completó los 592 recorridos en seco y los 600 en mojado. Sin contactos en 533.139 comparaciones de proximidad. Al cerrar la admisión a los 90 s quedaban 84 y 72 coches en la miniglorieta, que tardaron como máximo 45,8 y 39,4 s más en salir. La prueba de colas con frenada del jugador volvió a completar 864 pasos y la de cruce sin bloqueo, 768.

### Geometría visible

En las 48 vistas repetidas en Chrome se comprobaron 171.052 posiciones por configuración. De ellas, 6.192 corresponden a las ruedas en la nueva salida de los tramos 188711 y 188712. El máximo absoluto respecto a la malla de suelo en esos dos tramos fue de 0,26 mm. La silueta visible del coche transversal al salir hacia Guillermo fue del 87,34 % y del 86,87 % con calidad reducida. Desde el pasillo que da a Diego se conservó el 100 % en la posición de inspección. Se mantienen los [límites de la medición](#visión-hacia-los-accesos).

### Prácticas en Chrome

En la compilación local con `index--DnmK0Fz` se probaron el arranque, la parada, la espera hasta el segundo 17 del reloj de la práctica y la reanudación. Con tráfico alto y lluvia de hasta 3 mm a las 22 h se recorrieron 16 m en Donante, 18 m en Diego y 19 m en Violeta. Cada informe registró dos aceleraciones, dos frenadas, cero calados y cero incidencias. Son pruebas de aproximación. El recorrido completo por el giro se comprueba por separado con el controlador. Se repitió también la práctica corta con una frenada desde Donante y Diego, el semáforo de Hoya del Enamorado y el centro comercial de Siete Palmas. Los dos últimos informes registraron 29 m cada uno.

Con la web compilada servida en el puerto 5189 se puede repetir la práctica larga. El nombre del módulo de entrada tras la URL debe corresponder a la compilación ensayada.

```sh
node tools/streaming.mjs http://127.0.0.1:5189/ index--DnmK0Fz --donante --pilar-drive --night
node tools/streaming.mjs http://127.0.0.1:5189/ index--DnmK0Fz --pilar-south --pilar-drive --night
```

## Apoyo y tráfico en Donante Altruista

El 29 de diciembre de 2026 se reprodujeron el [ajuste de las filas](palmas.md#aparcamientos-de-donante-altruista), la miniglorieta y la malla de luz. Pasaron las cuatro pruebas de Python, Ruff para el extractor, 945 pruebas de Node y la compilación local con el aviso de tamaño de Vite. Respecto a `205495c` cambian 274 muestras de sombra del arbolado y ninguna altura en la malla de luz descomprimida. Esta malla usa el relieve general. El coche usa además el perfil local. [Método y comandos](ingenieria.md#calzada-y-aparcamientos-de-donante-altruista).

### Calzada y ruedas

Se intersectaron los triángulos de suelo de los sectores cargados con las posiciones de las ruedas. La referencia es la altura vial más el relieve de la huella. En los tramos rectos se muestreó cada 24 cm como máximo y en los accesos guiados cada 14 cm hasta 22 m de cada tramo. La primera columna de medidas procede de una sonda de diagnóstico en `205495c` que imprimió los valores antes de fallar al comprobar la estructura del informe. Se comparan solo trayectorias que conservaron la geometría en planta.

| Tramo | Máximo anterior | Máximo actual |
| --- | ---: | ---: |
| 56668, Donante desde el metro 34 | 482,66 mm | 0,39 mm |
| 188710, pasillo desde el metro 8 | 17,64 mm | 1,43 mm |
| 76364, primeros 69 m de Guillermo | 25,13 mm | 3,65 mm |
| 224665, Virgen del Pilar | 0,28 mm | 0,15 mm |

El máximo anterior de Donante estaba en el empalme con el suelo genérico. Las diferencias son internas al simulador. No miden la distancia a la calle real. El ensayo final por configuración abarcó 149.424 muestras de ruedas en ruta, 128 de coches estacionados, 515 de pintura y 19.929 del interior de la calzada. Las 169.996 quedaron dentro de tolerancia. La mayor diferencia del interior fue de 17,60 mm. Los trazos se dibujan 16 mm por encima para separarlos del asfalto, la altura física de la pintura llega a 1 mm. La distancia mínima entre una carrocería aparcada y un poste o tronco comprobado fue de 1,21 m.

Al recorrer 224665 cada 20 cm con los doce coches, la inclinación transversal máxima en sentido positivo pasó del límite del 10 % al 2,38 % y la torsión absoluta del plano de apoyo, de 7,27 a 1,21 mm. En 76364 la torsión bajó de 8,47 a 1,15 mm y el máximo transversal subió de 1,99 a 2,69 %. En el corto 188711 la torsión aumentó de 0,79 a 4,91 mm. En otro ensayo de 30.072 posiciones de cinco recorridos actuales, la torsión máxima con el terreno general fue de 14,23 mm y con el perfil local, de 7,37 mm. Son dos comparaciones distintas.

### Marcha, frenado y colas

El controlador completó 240 recorridos a 120 Hz con doce vehículos, objetivos de 10 y 14 km/h y firme seco o con 3 mm de agua. Cubrió ambos sentidos entre Virgen del Pilar y Guillermo, la incorporación desde el aparcamiento, la entrada desde Diego y el STOP de Donante. El margen mínimo a estacionados fue de 0,63 m y la carga mínima de una rueda de 1.337 N. Los 48 ensayos con parada dejaron al menos 1,26 m hasta la referencia longitudinal del STOP. La mayor desviación del centro de la carrocería respecto a la trayectoria alcanzó 0,95 m en la incorporación.

Se repitieron 144 frenadas en los tres accesos a la miniglorieta con una segunda pasada que desactiva el efecto de la pintura en el agarre. A 28 km/h con 3 mm de agua, las 36 frenadas sobre pintura necesitaron entre 4,71 y 6,08 m, de 1,6 a 22,5 cm adicionales. En seco a 28 km/h fueron más largas 31 de las 36. Las mediciones empiezan al accionar el freno y carecen de tiempo de percepción y reacción humano.

Al frenar el jugador al salir de la miniglorieta, cuatro de doce escenarios iniciales quedaron por debajo del umbral de separación de 15 cm. Con la reserva de salida revisada, en 96 escenarios pasaron 864 vehículos, 192 de los cuales entraron durante la parada. Separaciones mínimas de 1,36 m respecto al jugador y 1,25 m entre agentes. El último caso tardó hasta 94,8 s simulados en despejarse. La prueba independiente de los cruces sin bloqueo completó 768 pasos.

La primera prueba con tráfico libre detectó contactos en cinco combinaciones de semilla y clima. Un coche parado ya había doblado y quedaba fuera de la franja recta que vigilaba el de atrás. Tras medir la distancia por el arco común, con las mismas 72 semillas en seco y en mojado, pasaron los 595 y 625 vehículos seguidos en la miniglorieta. Los 87 y 91 que aún circulaban al cerrar la admisión a los 90 s terminaron en un máximo de 45,8 y 32,2 s más, respectivamente. Sin contactos en 540.463 comparaciones de carrocerías próximas en el radio de 42 m de la prueba, incluidas las estacionadas. El recuento incluye varias comparaciones de una misma pareja en instantes consecutivos.

### Visión hacia los accesos

![La parte trasera del vehículo aparcado oculta parte del que se acerca a Donante en el simulador](media/donante-izquierda.jpg)

En Chrome se generaron doce vistas de día y otras doce con lluvia nocturna en cada uno de los dos niveles de calidad. Se usaron 25 y 9 sectores respectivamente. Cada porcentaje expresa la parte visible de la silueta opaca del vehículo transversal con respecto a la misma toma sin obstáculos.

| Posición de la cámara de inspección | 25 sectores | 9 sectores |
| --- | ---: | ---: |
| Donante hacia la izquierda | 23,91 % | 23,65 % |
| Segunda posición en Donante, a 1,81 m de la primera | 49,01 % | 49,25 % |
| Salida hacia Guillermo | 87,38 % | 86,88 % |
| Salida del pasillo hacia Diego | 100 % | 100 % |

El obstáculo principal junto al STOP fue el coche aparcado. En Guillermo interviene una farola. La geometría da los mismos recuentos de día y de noche a igual resolución. La cámara está a 1,24 m de altura, sin el interior del vehículo. Quedan fuera el montante del parabrisas, el contraste con lluvia, la trayectoria continua del observador y la respuesta humana. Los resultados no permiten recomendar un punto de detención.

### Prácticas con la compilación local

En Chrome, con tráfico alto y lluvia de hasta 3 mm a las 22 h, se inició la conducción desde Donante, Virgen del Pilar, Guillermo Santana Rivero, el semáforo de Hoya del Enamorado, el cruce de Violeta con Nardo y dos puntos de Pintor Felo Monzón. Los siete informes dieron cero incidencias y cero calados. Los tres primeros ensayos fueron cortos, de 6 m cada uno. En Hoya se recorrieron 28 m, en Violeta 19 m con espera en parado, junto al centro comercial de Siete Palmas 29 m y en el paseo 28 m.

En Donante, Edge 159, Firefox 162 y WebKit 27.2 cargaron el mapa y la sesión nocturna con agua. Se comprobó el mando de limpiaparabrisas, se alcanzaron 19 km/h y se generó el informe en los tres motores. Las pruebas corresponden al equipo de desarrollo con los navegadores automatizados y al código de `7b81f5d`. Quedan pendientes otras GPU y recorridos largos.

## Asfalto, fachadas y apoyo de las ruedas

Revisión del 29 de diciembre de 2026 sobre `f61ba0d`. Pasaron `npm run build`, 939 pruebas de Node y las cuatro de Python de `geo`. Vite sigue avisando del tamaño de los módulos. Se comprobó `geo/acacia.py --check` y se regeneró el contenido de `homes.json` en memoria con `geo/homes.py`. Coincidió con el archivo versionado. Los datos de partida son los ya disponibles en el proyecto.

### Asfalto con la cámara en movimiento

Para [la prueba en Chrome](../tools/check-road-grain.mjs) se fijaron el sol, la escena seca y el nivel de detalle. Se avanzó en la dirección de la mirada seis posiciones por velocidad, con desplazamientos equivalentes a 15 y 40 km/h a 60 Hz. Entre la primera y la última posición hay 0,35 y 0,93 m. En cada posición se comparó el canal verde del píxel central con el promedio de cuatro tomas desplazadas ±0,25 píxeles en ambos ejes. Son 36 posiciones y 180 lecturas por versión.

La tabla recoge el cambio absoluto medio del error con signo entre posiciones sucesivas, en niveles sobre 255. Se comparó cada píxel con la misma posición en pantalla. El primer valor corresponde al material anterior y el segundo al [nuevo filtrado](ingenieria.md#muestreo-del-asfalto-y-del-enlucido). En cada fila se usaron 36.080 pares próximos y 23.320 intermedios, con un lienzo de 1.360 × 808.

| Vista | km/h | Franja próxima | Franja intermedia |
|---|---:|---:|---:|
| Hoya, frente al parque | 15 | 2,147 → 0,675 | 0,666 → 0,450 |
| Hoya, frente al parque | 40 | 2,290 → 0,678 | 0,633 → 0,427 |
| Violeta, junto a Mimosa | 15 | 4,464 → 1,223 | 1,652 → 0,877 |
| Violeta, junto a Mimosa | 40 | 4,590 → 1,218 | 1,663 → 0,883 |
| Hortensia, junto a Acacia | 15 | 4,588 → 1,155 | 2,013 → 0,923 |
| Hortensia, junto a Acacia | 40 | 4,244 → 1,104 | 2,040 → 0,939 |

En otra prueba, a cámara fija, se comparó el desplazamiento horizontal de medio píxel con la media de sus dos vecinos. En los 54.009 píxeles próximos de Violeta, el error medio pasó de 3,360 a 1,066. Los errores de cinco niveles o más pasaron de 13.021 a 222. La desviación típica bajó de 10,758 a 10,171. El filtrado suaviza parte del contraste. Estas cifras miden estabilidad de muestreo en las áreas seleccionadas. La velocidad se usó para colocar la cámara y no indica la frecuencia de imagen conseguida en carretera.

### Portales y luces de las viviendas

En dos zonas del enlucido a ambos lados de la entrada sur de Hoya se repitió la prueba de medio píxel, manteniendo ya las nuevas puertas. En 22.999 y 10.530 píxeles, los errores medios pasaron de 1,864 y 2,445 a 0,379 y 0,358. La desviación típica bajó de 10,251 y 8,691 a 8,671 y 6,954. Desaparece la trama diagonal más visible.

Los [seis portales de Hoya](palmas.md#accesos-de-los-tres-bloques) tenían balcones que cruzaban la entrada. El vidrio delantero se hundía entre 17,4 y 30,3 cm en la acera y el trasero quedaba entre 25,2 y 40,3 cm por encima del terreno. Ahora hay 294 balcones y 140 ventanas de patios y plantas retranqueadas en ambas calidades. En [la prueba de geometría](../tests/street-wall.test.ts), los 192 rayos dirigidos al vidrio desde cuatro alturas y cuatro posiciones por puerta y calidad llegaron sin encontrar barandillas.

La [prueba de umbrales](../tools/check-thresholds.mjs) toma el centro y ambos extremos del canto exterior y busca verticalmente los triángulos del suelo en los sectores cargados. Excluye la propia arquitectura. Se exige que el peldaño quede entre 1 y 20 cm sobre esa superficie, como control visual del modelo.

| Superficie | Accesos | Desnivel observado |
|---|---:|---:|
| Acera de Hoya | 3 | 2,44–17,87 cm |
| Terreno trasero de Hoya, peldaño inferior | 3 | 4,69–13,74 cm |
| Acera de Hortensia | 9 | 2,24–18,68 cm |

El resultado de Hoya coincidió en alta y baja. En Hortensia se midió en alta. En Violeta siguen pasando las 18 comprobaciones de extremos de nueve portales. La precisión numérica sólo describe la malla, sin medición a pie de calle.

Al repetir la [comparación de iluminación](../tools/check-apartments.mjs), la muestra de Mimosa quedó vacía porque las ventanas detalladas usaban el identificador de pintura y un desplazamiento de fila. Se corrigió la asignación del vidrio. En dos sectores, 2.076 ventanas de 118 edificios tienen ahora una dirección de fachada, fila y vano presente en la versión compacta. En Chrome coincidió el encendido de 204 ventanas de Hoya y 243 del entorno de Mimosa. Había 58 y 55 encendidas respectivamente. La prueba óptica compara 52 fachadas y deja fuera los huecos sin correspondencia visual comprobable.

### Carga y despegue

La [prueba de contacto](../tests/axle.test.ts) compara el impulso del paso completo con 32 subdivisiones en 35 combinaciones de velocidad y compresión. La diferencia quedó por debajo de 10⁻¹⁰. Con los doce vehículos, pendientes de −11 %, 0 y 11 % y tres torsiones del plano de apoyo, se simularon 108 descensos desde 54 mm de altura adicional, a 9 m/s y con los bujes bajando a 0,4 m/s. Se contaron 432 recuperaciones de contacto. En 1.773 muestras anteriores al apoyo fueron nulas las fuerzas normal, lateral y longitudinal.

Frente a una copia con la misma transferencia de peso y sin desplazamiento de los bujes, el cálculo anterior de separación difería hasta 7,31 mm. El [cálculo por rueda](ingenieria.md#contacto-parcial-del-neumático) difirió menos de 10⁻¹⁰ m. En Hoya, Hortensia, Alférez y Fondos se comprobó el punto más bajo de las 192 ruedas sobre el plano local y de nuevo al elevarlas 8 mm. El margen geométrico fue de 10⁻⁶ m. Falta contrastar estas hipótesis de carga con mediciones instrumentadas.

### Reproducción

Con Vite en el puerto 5173, se ejecutan las siguientes pruebas. Para las vistas de día en baja se cambia `--motion` por `--low`. Para la lluvia de noche se sustituye por `--rain --night`, con y sin `--low`.

```sh
node --import tsx --test tests/axle.test.ts tests/house.test.ts tests/street-wall.test.ts
node tools/check-apartments.mjs
node tools/park-front.mjs --jpeg --motion houses entradaHoya entradaNorte entradaTrasera
node tools/park-front.mjs --jpeg --motion --saramago diegoPilarAcaciaPaso diegoPilarAcaciaPortal diegoPilarAcaciaPortalB diegoPilarMimosaCebra diegoPilarMimosaVioleta
```

### Conducción en producción local

Se comprobaron nueve vistas de Chrome en cuatro combinaciones de calidad alta o baja y día seco o noche con lluvia. Pasaron las 36, incluida la comprobación de exposición en cuatro zonas de fachada de Violeta bajo la luz de cruce. Las imágenes de los [portales](palmas.md#accesos-de-los-tres-bloques) proceden del motor.

Desde la compilación `index-KDAFgjFp` servida en el puerto 5189 se condujo en Chrome con calidad y tráfico altos, lluvia de hasta 3 mm y salida a las 22:38. Se comprobó el nombre de la calle, se aceleró y frenó por teclado desde cabina y se abrió cada informe. En las dos últimas salidas se comprobó también que el coche se mantenía detenido hasta el segundo 17. Los tres informes registraron cero calados e incidencias.

| Salida | Recorrido | Velocidad máxima | Frenadas |
|---|---:|---:|---:|
| Hoya del Enamorado | 28 m | 25,3 km/h | 1 |
| Hortensia hacia Acacia | 20 m | 22,4 km/h | 2 |
| Violeta junto a Nardo | 19 m | 20,7 km/h | 2 |

En la misma salida de Violeta con lluvia nocturna, Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 alcanzaron respectivamente 23, 23 y 22 km/h y abrieron el informe. Son comprobaciones cortas de funcionamiento en un Mac.

```sh
python3 -m http.server 5189 --bind 127.0.0.1 --directory dist
# En otra terminal, con los navegadores instalados
node tools/streaming.mjs http://127.0.0.1:5189/ --night
node tools/streaming.mjs http://127.0.0.1:5189/ --hortensia --night --pilar-drive
node tools/streaming.mjs http://127.0.0.1:5189/ --nardo --night --pilar-drive
node tools/browsers.mjs http://127.0.0.1:5189/ --nardo --night --water
```

### Preparación en Albahaca hacia Hoya

Se ejecutó dos veces `node tools/benchmark-desktop.mjs --pirez --night --trace-startup --trace-frames` sobre la misma compilación, en Electron local en un Apple M2 Max a 1.920 × 1.080. Cada serie abrió un perfil temporal nuevo y lo volvió a usar. Calidad y tráfico altos, lluvia de hasta 3 mm, 22:38 y reloj solar a 60×. Las dos primeras columnas de tiempo miden la espera hasta el menú y desde iniciar hasta tener las cámaras listas. El lapso se midió entre los avisos de iluminación de calle y vista trasera.

| Serie y apertura | Menú | Entrada | Lapso | Intervalos en marcha | Mayor intervalo |
|---|---:|---:|---:|---:|---:|
| A, nueva | 1,318 s | 30,616 s | 16,575 s | 934 | 25,6 ms |
| A, repetida | 0,942 s | 6,090 s | 0,447 s | 945 | 25,3 ms |
| B, nueva | 0,977 s | 6,098 s | 0,406 s | 911 | 27,5 ms |
| B, repetida | 1,003 s | 6,533 s | 0,414 s | 923 | 28,7 ms |

En la apertura más lenta, la primera cámara dedicó 3,645 s al entorno, 1,807 s al reflejo del firme y 11,122 s a la iluminación. Las llamadas WebGL de más de 2 ms sumaron 16,379 s en esa vista. En iluminación, dos consultas a `getProgramInfoLog` para suelo mojado con ortofoto y cielo consumieron 2,098 y 1,850 s. Dos llamadas a `texSubImage2D` ocuparon 1,614 y 0,952 s. Después, ya en la cabina, otra consulta a un programa de material estándar retuvo 6,206 s adicionales. Estas duraciones miden el hilo que realiza la llamada. Pueden incluir la espera de trabajos enviados antes.

Para la segunda serie se amplió [el registro](../tools/startup-trace.mjs) para sumar por vista todas las llamadas de más de 2 ms antes de limitar la lista a las veinte más lentas. Durante la primera vista, las cuatro llamadas lentas a `texSubImage2D` ocuparon 189,7 y 188,0 ms en las dos aperturas. Las cinco consultas lentas de programa sumaron 17,8 y 16,5 ms. Un perfil nuevo puede reutilizar cachés del sistema. El primer arranque de más de 30 s sigue siendo un problema abierto. Se necesita aislar la preparación de los programas del firme y de la cabina en otros equipos.

### Mapa móvil y frenada en Manuel de Falla

La [comprobación en Chrome](../tools/check-menu-map.mjs) detectó diez lecturas de tamaño por dibujo a 760 px de ancho, por encima de las ocho que admitía el ensayo. La compilación posterior `index-D3ybSJ77` calcula el encuadre con dos lecturas y mantiene la misma referencia al acercar el mapa. A 390, 760, 761 y 1.360 px con densidades de uno y dos píxeles por punto, se midieron dos lecturas al dibujar y cuatro al acercar y redibujar. La mayor deriva del punto bajo el cursor fue inferior a 10⁻⁸ m en las coordenadas internas. Se comprobaron también 32 puntos de partida, la pintura, las torres de Las Ramblas y los patios.

La [práctica con mando simulado](../tools/braking.mjs) no se detenía donde indicaba la grabación. La herramienta calculaba los pedales con el relieve sin aplicar la rasante de las carreteras. Se incorporó [la misma capa que carga la aplicación](../tools/load-network.mjs). No se modificaron los márgenes de evaluación. En Chrome, tras conducir en Hoya y completar la demostración, el compacto llegó a 18,8 km/h en la práctica, paró a 2,3 m de la rampa y cruzó a 13,7 km/h con 37 mm de compresión. El informe registró cero incidencias y se conservó tras recargar. Al repetir sin detenerse apareció el aviso de parada omitida.

Con las rasantes cargadas se repitieron 96 arranques y frenadas de [carga por eje](../tools/axle-run.mjs) y 288 casos de [dirección directa](../tools/wheel-sweep.mjs). En [1.296 frenadas](../tools/arena-braking.mjs) en Hoya y Siete Palmas se compararon tríos de frenadas en seco, con lluvia de hasta 3 mm y con la misma lluvia suprimiendo la pintura. En las 432 comparaciones se prolongó la frenada con pintura mojada respecto a las otras dos. También pasaron 192 frenadas de [ABS](../tools/abs.mjs) en plano y 18 vistas de ruedas con los vehículos 0, 5 y 11. El atlas de luz volvió a coincidir al ejecutar `tools/skylight.mjs --check`.

```sh
node tools/check-menu-map.mjs
node --import tsx tools/braking.mjs http://127.0.0.1:5189/
node --import tsx tools/axle-run.mjs
node --import tsx tools/wheel-sweep.mjs
node --import tsx tools/abs.mjs
for zona in --hoya --central --mall --avenue; do
  node --import tsx tools/arena-braking.mjs "$zona"
done
```

## Examen, clases, mapa y cabina

Revisión del 25 de diciembre de 2026, posterior a la 0.5.0. Está en la web, y las aplicaciones de Windows y macOS siguen en la 0.5.0. Explican los cambios las secciones de [examen y clases](ingenieria.md#examen-y-clases) y [auditoría del mapa](ingenieria.md#auditoría-del-mapa).

* Pasan las 935 pruebas de Node. Veintinueve son nuevas: retrovisores en pantalla, conexiones, cruces y pistas del mapa, vías privadas, ramales que se juntan, examen y clases con un conductor simulado, cuenta de puntos, propuesta personal, ángulo muerto, carácter de los conductores, uniones de calles, salidas de las clases de autopista, destino de la conducción autónoma y parejas de peatones.
* La auditoría recorre los 246.763 tramos de la isla. Compara la versión 0.5.0, la primera revisión del mapa y la segunda:

| Defecto | 0.5.0 | Primera | Segunda |
|---|---:|---:|---:|
| Casas que pisan la calzada | 2.048 | 104 | 5 |
| Metros de calle ocupados por casas | 17.524 | 213 | 11 |
| Calzadas opuestas que se solapan más de 1 m | 257 | 127 | 16 |
| Tramos sobre el mar | 99 | 0 | 0 |
| Vértices que vuelven sobre sí mismos | 43 | 43 | 25 |
| Cruces a la misma altura sin unión | 14 | 14 | 0 |
| Rampas de más del 33 % | 75 | 74 | 70 |
| Anchos dudosos del mapa | 109 | 109 | 0 |
| Tramos sin entrada o salida legal | 2.968 | 2.917 | 361 |

* De los 16 solapes, 13 están en el distrito medido a mano, donde el dibujo no usa esos ejes. Los 25 vértices son cruces en ángulo muy cerrado. Los 361 tramos sin conexión suman 5,4 km y en el mapa están aislados o solo se unen al resto a pie.
* Las 70 rampas son calles de barrios en ladera. El terreno de 5 m confirma cuestas de más del 30 % en El Jurel, Río Tormes o Asebino, pero la pendiente exacta no se ha medido.
* 45 anchos dudosos eran glorietas sin carriles pintados. La ortofoto de la GC-500 muestra unos 11 m, así que la auditoría los admite. Los otros 64 eran calles de menos de 2,6 m, que ahora miden 3.
* Se han recuperado 175 accesos, 38,6 km, que el mapa tenía y el importador descartaba. Otros 6,4 km de sentido único pasan a doble sentido porque sin eso no se podía salir. Ese cambio es una estimación y hay que contrastarlo en la calle.
* La [tabla del terreno](../core/bumps.json) se regeneró con la rasante nueva: tres puntos más, ocho menos y el mismo máximo. Tres paneles de 3,7 millones siguen sin resolverse. Los circuitos del tráfico coinciden con los guardados.
* En 70 s de autopista con el tráfico al máximo hubo 5 cambios de carril en Telde y 4 más al sur, sin coches superpuestos. Una versión intermedia de esta revisión hacía 101.
* A 1600 × 900 y en calidad alta, la vista exterior y la cabina con los tres espejos mantuvieron 60 fotogramas por segundo en una calle de Telde, el límite de esa prueba.
* Interfaz nueva, revisada en Chrome: inicio en oscuro y en claro a 1440 × 860, 1100 × 680 y 1024 × 640, y en móvil en vertical y en horizontal. En marcha, conducción libre, clase de El Puerto, examen, mandos, preparación, pausa e informes.
* Los mandos táctiles se pulsaron en un móvil simulado de 390 × 844 y otro de 844 × 390: P, D, R, intermitentes, avería, limpiaparabrisas y cinturón cambian el estado del coche. No se ha probado un teléfono físico.
* El retrovisor en pantalla se revisó en 390 × 844, 390 × 664, 844 × 390 y 1440 × 860. Baja cuando el panel del examinador o del profesor llega hasta él.
* Se revisaron en Chrome la pantalla de inicio en oscuro, en claro y en móvil, las clases de La Isleta, El Puerto y la GC-1, y el examen hasta la conducción autónoma en la compilación de producción, sin errores de página.
* El examen completo de 25 minutos se ha recorrido con el conductor simulado de las pruebas, no a mano en el navegador. No se han probado Firefox, WebKit, un volante físico ni las aplicaciones de Windows y macOS con esta revisión.

## Carrocerías y casas de cerca

Revisión del 25 de diciembre de 2026, posterior a la de fachadas y muretes. Explican los cambios las secciones de [carrocerías](ingenieria.md#carrocerías-tráfico-y-contacto) y [fachadas](ingenieria.md#fachadas).

* Pasan las 906 pruebas de Node. Seis son nuevas: chapa continua y simétrica en los doce coches, modelos que comparten forma y no color, garajes sin huecos en la pared, manzanas repartidas en casas y dos sobre bloques en ladera.
* Las doce carrocerías conservan sus medidas exteriores: la mayor diferencia es de 1,2 mm de largo y 0,8 mm de alto. Un coche de tráfico tiene unos 24.000 triángulos, frente a unos 15.000 antes, y el conducible unos 86.000.
* Al escalonar los bloques en ladera, cuatro de 17.892 pierden o solapan más del 8,4 % de su planta. El peor, el 36 %. Siguen sin escalonar al menos dos casas junto a un corte del terreno, con paredes de unos 60 m.
* Se comparó con la compilación anterior en Fernando Guanarteme y en Vecindario, en calidad alta, a 1600 × 900 y con dos cargas alternadas de cada versión. Las dos mantienen 60 fotogramas por segundo, el límite de esa prueba. El arranque pasa de entre 8,3 y 9,9 s a entre 8,5 y 10,9 s, con el equipo ocupado por otros proyectos.
* Se condujo por tres salidas en Chrome, dos en Edge de noche con lluvia y dos en WebKit 27.2, sin faltas ni errores de página. En Chrome y Edge son trayectos rectos de 34 a 94 m. En Guanarteme y Arguineguín el coche acaba casi parado contra el borde, igual que en la compilación anterior.
* La aplicación para Apple Silicon, empaquetada como prueba, condujo a 94 fotogramas por segundo a 1920 × 1080 con el equipo muy cargado. Firefox no se ha probado.
* La aplicación 0.5.0 para Mac Apple Silicon condujo a unos 97 fotogramas por segundo a 1920 × 1080. El instalador de Windows se probó en una [máquina virtual de GitHub](https://github.com/Ale-Newport/JustDrive/actions/runs/51783423285) con Windows Server 2025: instaló, condujo y desinstaló sin borrar un archivo ajeno, a entre 2,6 y 4,2 fotogramas por segundo porque la máquina no tiene tarjeta gráfica. La de Mac con Intel no pudo conducir allí, porque esa máquina no ofrece WebGL. Solo se comprobaron su firma y su contenido.
* La [web publicada](https://ale-newport.github.io/JustDrive/) coincide con la compilación local. Se condujo por Vecindario y Maspalomas en Chrome, a 60 fotogramas por segundo y sin errores.

## Fachadas, laderas y muretes

Revisión del 25 de diciembre de 2026, posterior a la 0.4.1. Explican los cambios las secciones de [fachadas](ingenieria.md#fachadas) y [muretes](ingenieria.md#muretes-entre-calzadas).

* Pasan las 900 pruebas de Node, diez de ellas nuevas: fachadas sin agujeros en cinco casas, pintura estable, talud de tierra en Tejeda y Moya, muretes que no cierran ninguna calle e icono del ejecutable de Windows.
* Se revisaron fotografías de unas veinte zonas en Chrome, de día, de noche, con lluvia, desde la cabina y en calidad baja.
* Se comparó con la 0.4.1 en Fernando Guanarteme y en Vecindario, en calidad alta, a 1600 × 900 y con dos cargas alternadas de cada versión. El arranque tardó entre 7,3 y 11,0 s en la 0.4.1 y entre 8,0 y 12,4 s en la nueva, con el equipo ocupado por otros proyectos. Las dos mantuvieron 60 fotogramas por segundo, que es el límite de esa prueba.
* Se condujo por siete salidas en Chrome y Edge, dos de ellas de noche con lluvia, sin faltas ni errores de página. Son trayectos de 34 a 62 m sin girar el volante. En Guanarteme el coche acaba contra la isleta en las dos versiones. Con la compilación final se repitió Arguineguín, 93 m, y se añadió Moya, donde el coche sigue recto en la curva y se detiene a los 29 m.
* La aplicación para Apple Silicon, empaquetada como prueba, condujo a 115 fotogramas por segundo a 1920 × 1080. No se han preparado los paquetes de Windows ni de Intel. El icono de Windows se comprobó sustituyéndolo en el ejecutable de Electron, sin abrirlo en Windows.
* En WebKit 27.2 de Playwright se condujo en calidad alta por Vecindario y Arguineguín sin errores de página. Firefox no se ha probado con esta revisión.

## Rasantes, túneles y puentes de toda la isla

La [prueba de seguimiento](../tests/tracking.test.ts) recorre 1.030 pasos por puentes y túneles y comprueba que el juego cree estar en la calle correcta. Fallan 18. En una medida aparte con 1.049 pasos, en la versión `c520bd1` fallaban 454. La [prueba de niveles](../tests/levels.test.ts) busca saltos en todas las carreteras y en los extremos de cada estructura, y comprueba que el terreno no tape los puentes.

| Medida | Versión `c520bd1` | Esta revisión |
|---|---:|---:|
| Cruces a distinto nivel con 4,5 m o más | 538 de 575 | 573 de 577 |
| Tramos marcados «Revisar» en la [cobertura](cobertura.md) | 726 | 322 |
| Solapes entre carrocerías | 16 en 784 km | 1 en 736 km |
| Coches detenidos sin motivo y semáforos en rojo pasados | 0 | 0 |

El solape que queda está en Callejón del Castillo, una calle estrecha de doble sentido. En ese ensayo tres coches de 1.422 pasaron de su horario al modelo de conducción a 134, 175 y 177 m del jugador. Hasta 900 m se dibujan antes de ese cambio, así que no aparecen de la nada.

### Firme sin escalones

[tools/roughness.mjs](../tools/roughness.mjs) recorre cada carril de 5.435 km de calzadas cada medio metro. La primera columna es de esta misma revisión, antes de calcular [toda la red como una sola superficie](ingenieria.md#una-sola-superficie-para-toda-la-red).

| Tramos, de 244.243 | Antes | Ahora |
|---|---:|---:|
| Escalón de más de 5 cm en un metro | 82.481 | 99 |
| Escalón de más de 8 cm | 39.274 | 2 |
| Escalón de más de 12 cm | 13.399 | 0 |
| Bache de más de 8 cm | 105.497 | 2.718 |
| Bache de más de 12 cm | 58.873 | 52 |
| Bache de más de 20 cm | 16.271 | 0 |

El mayor bache mide 18 cm, en Calle del Níspero. Un bache es aquí cuánto se aparta la calle de un plano en unos 9 m, así que incluye los cambios de rasante suaves. Los reductores de velocidad se dibujan aparte y no cuentan. Con `--check` la herramienta falla si aparece un escalón de más de 10 cm o un bache de más de 20 cm.

Los 383 cruces a distinto nivel que hubo que corregir dejan al menos 5,18 m. El [terreno](../tests/levels.test.ts) no tapa los puentes ni asoma por la calzada.

### Marcas, ancho y señales

La [prueba de pintura](../tests/paint.test.ts) comprueba que cada paso medido cae en su calzada, que los semáforos quedan a la entrada del cruce y que las líneas largas no atraviesan otra calle. Se compararon con la ortofoto ocho cruces y tres ramales elegidos al azar con una semilla fija, además de los nudos corregidos. Así se encontraron las líneas que cruzaban las glorietas y la doble línea de detención junto a algunos semáforos.

![Simulador, a la izquierda, y ortofoto PNOA-MA CC BY 4.0 scne.es, a la derecha, en Mogán, Gáldar e Ingenio](media/isla-ortofoto.jpg)

Es una muestra. No se ha revisado a ojo cada calle de la isla.

### Barreras, carteles y plantas

La [prueba de los márgenes](../tests/roadside.test.ts) comprueba que los carteles quedan a la derecha y fuera de la calzada, que cada señal de velocidad dice el límite de su calle y que ninguna planta nace en el asfalto. Al medir las 326.060 piezas de barrera de la isla, 4.589 habrían rozado a un coche en su carril, casi todas en carreteras locales estrechas. Se quitaron, y en la repetición ninguna de las 319.500 restantes lo toca.

Se fotografiaron 35 lugares elegidos al azar con una semilla fija, la mitad en vías principales. Se corrigieron contenedores dibujados dentro de coches aparcados, fachadas sin ventanas en calles en cuesta, laderas negras donde la ortofoto está en sombra y bordillos deformados al final de los aparcamientos.

![GC-1 a la altura de Telde, con cartel de salida y barrera en el simulador](media/isla-autopista.jpg)

### Conducción

El [conductor automático](../tools/autodrive.mjs) llegó a los 21 municipios en seco y con lluvia, sin recolocaciones. Sigue una ruta fija y por eso no detecta los errores de seguimiento.

Se condujo la versión compilada, sin errores de página:

- **Chrome, de día:** Mesa y López, Arucas, San Mateo, la GC-60 en Tejeda, Vecindario, Telde, Teror y La Feria.
- **Edge, de noche con lluvia:** Telde, Teror y La Aldea de San Nicolás.
- **WebKit 27.2 en calidad baja:** Mesa y López y la GC-2 en Agaete.
- **Firefox:** sin probar. El navegador de pruebas instalado no responde ni con una página vacía.

Son trayectos de 20 a 103 m con el acelerador a fondo y sin girar el volante. En San Mateo y Tejeda el coche acabó contra el quitamiedos y en La Feria contra la isleta, y el informe anotó cada contacto. En los demás no hubo contactos ni faltas.

### Carga y fotogramas

En tres cargas la versión nueva tardó entre 7,6 y 8,6 s, servida desde el propio equipo. La web publicada tardó entre 11,6 y 13,7 s con la descarga por internet, así que las dos cifras no se comparan entre sí. En la revisión anterior tardaba entre 8,3 y 9,2 s.

En los once recorridos de Chrome y Edge el 95 % de los fotogramas duró 16,8 ms o menos, salvo en Mesa y López, con 33,3 ms. El más largo fue de 50 ms. Otro proyecto usaba el equipo durante estas medidas.

Después se añadieron las farolas de las calles con aparcamiento a los dos lados y se repitieron de noche cuatro recorridos en Chrome. En Maspalomas, Vecindario y Telde el 95 % de los fotogramas duró 16,7 ms. En Mesa y López duró 33,4 ms, con un máximo de 66,7.

![Avenida de Gran Canaria de noche, con farolas y coches aparcados en el simulador](media/isla-noche.jpg)

### Primer arranque

La 0.4.1 [pide todos los materiales a la vez](ingenieria.md#preparación-de-materiales-de-la-cabina-y-del-firme). Se midió desde que se pulsa el botón de conducir hasta que aparece la calle, en un MacBook con M2 Max, con Chrome recién abierto y sin materiales guardados. Son tres cargas de cada versión, alternadas.

| Calidad | 0.4.0 | 0.4.1 | Materiales |
|---|---:|---:|---:|
| Baja | 6,0 a 11,8 s | 3,6 a 4,4 s | de 91 a 61 |
| Alta | 7,1 a 8,6 s | 4,8 a 5,0 s | de 86 a 85 |

La espera en la que el navegador no respondía bajó de entre 2,5 y 8,4 s a menos de 0,7. Se compararon capturas de las dos versiones a las 12:00 y a las 19:00. En calidad alta no cambió ningún píxel de forma apreciable y en baja cambió el 0,3 % o menos.

Con esta versión se repitieron nueve recorridos en Chrome y Edge, cinco de ellos de noche con lluvia, y dos en WebKit. No hubo faltas ni errores de página. El 95 % de los fotogramas duró 16,8 ms o menos, salvo en Mesa y López, con 33,4. Hubo un tirón aislado de 200 ms en la GC-150.

**Aplicaciones.** En la de Mac Apple Silicon, a 1920 × 1080, se midieron 85 fotogramas por segundo desde fuera y 114 en la cabina. El instalador de Windows se probó en una [máquina virtual de GitHub](https://github.com/Ale-Newport/JustDrive/actions/runs/51720436425) con Windows Server 2025. Instaló, condujo y desinstaló sin borrar un archivo ajeno, a 3 o 4 fotogramas por segundo porque la máquina no tiene tarjeta gráfica. La de Mac con Intel no pudo conducir allí, porque esa máquina no ofrece WebGL. Solo se comprobaron su firma y su contenido.

El 25 de diciembre de 2026 se borraron de GitHub las versiones 0.1.0, 0.2.0, 0.3.0 y 0.4.0 con sus paquetes y vídeos. Solo se puede descargar la 0.4.1. Las etiquetas del código y los datos `map-261220` y `gc-mdt-1` se conservan.

**Sin tarjeta gráfica no es utilizable.** Si el navegador dibuja con el procesador, el arranque en calidad baja tarda casi tres minutos y después se ve en torno a un fotograma por segundo en el equipo de pruebas. La 0.3.0 tardaba alrededor de un minuto e iba a unos siete, con mucho menos paisaje.

### Edificios

Parte de las calles residenciales, en longitud, con un edificio a menos de unos 25 m. El criterio no es el mismo que el de la [tabla anterior](#edificios-que-faltan-en-el-mapa).

| Municipio | Solo OpenStreetMap | Con el Catastro |
|---|---:|---:|
| Agaete | 80 % | 91 % |
| Agüimes | 81 % | 85 % |
| Artenara | 34 % | 72 % |
| Arucas | 21 % | 92 % |
| Firgas | 7 % | 85 % |
| Gáldar | 27 % | 86 % |
| Ingenio | 94 % | 95 % |
| La Aldea de San Nicolás | 33 % | 75 % |
| Las Palmas de Gran Canaria | 51 % | 91 % |
| Mogán | 50 % | 83 % |
| Moya | 7 % | 86 % |
| San Bartolomé de Tirajana | 73 % | 84 % |
| Santa Brígida | 15 % | 86 % |
| Santa Lucía de Tirajana | 88 % | 92 % |
| Santa María de Guía | 14 % | 86 % |
| Tejeda | 38 % | 70 % |
| Telde | 46 % | 85 % |
| Teror | 6 % | 92 % |
| Valleseco | 11 % | 87 % |
| Valsequillo | 9 % | 83 % |
| Vega de San Mateo | 24 % | 88 % |

La [prueba de los edificios](../tests/towns.test.ts) verifica las piezas y que ninguno pise la calzada en una muestra de seis zonas.

### Repetición

```sh
npm test
node --import tsx tools/grades.mjs --check
node --import tsx tools/levels.mjs --check
node --import tsx tools/joints.mjs --check
node --import tsx tools/alignment.mjs --check
node --import tsx tools/bumps.mjs --check
node --import tsx tools/roughness.mjs --check
node --import tsx tools/loops.mjs --check
node --import tsx tools/autodrive.mjs --island --wet
node tools/town-drive.mjs luengo:202113,0.55,6 aldea:136939,0.12,6
```

## Tráfico, personas y calles de toda la isla

Estas medidas son de la versión `c520bd1`. La [revisión posterior de rasantes y túneles](#rasantes-túneles-y-puentes-de-toda-la-isla) actualiza las de tráfico, cruces y rendimiento.

### Tráfico

Se simularon 48 lugares de la isla durante tres minutos con el tráfico más alto, la mitad con el jugador parado y la otra mitad en marcha. Los coches sumaron 780 km.

| Medida | Resultado |
|---|---:|
| Coches que aparecen a menos de 180 m | 1, a 146 m |
| Saltos de posición | 6, de 0,8 m como máximo |
| Coches detenidos más de 70 s sin motivo | 0 |
| Semáforos en rojo pasados | 0 de 163 cruces |
| Solapes entre carrocerías | 16 |

Los solapes se concentran en cruces con varios nodos muy juntos y glorietas pequeñas, como las de la GC-293 y Paseo Obispo Pildain. Antes de la cesión de cortesía, un coche de Fernando Guanarteme esperaba sin fin para girar hacia Pizarro.

La [prueba de circuitos](../tests/circuits.test.ts) comprueba que cada bucle guardado se cierra por giros permitidos y que hay coches en doce municipios.

### Personas

En seis lugares de Siete Palmas, durante 150 s, ninguna persona apareció ni desapareció a menos de 150 m. La [prueba de paseos](../tests/strolls.test.ts) recorre diez localidades y verifica que nadie pisa la calzada ni atraviesa un edificio. La de [residentes](../tests/residents.test.ts) sigue durante cuatro minutos a las personas de los pasos y comprueba que cruzan, esperan y vuelven con la misma ropa y sin saltos.

### Puentes, rampas y conducción

La [prueba de niveles](../tests/levels.test.ts) mide la altura libre con el terreno de 5 m, recorre las rampas metro a metro en busca de escalones y comprueba que Siete Palmas conserva sus cotas. También verifica que la calle de arriba no baje con la de abajo y que el techo de los túneles excavados quede bajo el suelo.

El [conductor automático](../tools/autodrive.mjs), con la física a 120 Hz, llegó a los siete destinos habituales en seco y con lluvia y a los 21 municipios en seco. Fueron 35 recorridos y 1.076 km, con tramos comunes, sin recolocaciones.

En Chrome se condujo desde Hortensia, Acacia, la isleta y Gómez Bosch, de noche y con lluvia, sin faltas ni calados. Con [tools/town-drive.mjs](../tools/town-drive.mjs) se condujo además en Mesa y López, Vecindario, la Avenida Marítima, la GC-1, Mogán y Telde. Son trayectos de 24 a 45 m, sin faltas ni errores de página. Edge, Firefox y WebKit no se probaron en esta revisión.

Se fotografiaron doce bocas de túnel repartidas por la isla. Esa revisión descubrió que faltaban las paredes de los túneles, los laterales de los puentes y las barreras de autopista fuera de Siete Palmas, por un error de esta misma revisión, y que tierra y asfalto tapaban las bocas. Ambos fallos están corregidos.

### Rendimiento

En el M2 Max se repitió `node tools/benchmark-desktop.mjs --nardo --night --trace-frames`, y lo mismo con `--acacia`, en calidad alta y sin otras tareas del proyecto. Cada fila suma ocho muestras.

| Salida | Versión | Perfil nuevo | Perfil reutilizado | Intervalo máximo |
|---|---|---:|---:|---:|
| Nardo | Anterior (`bda6ed5`) | 776 | 773 | 25,8 ms |
| Nardo | Esta revisión | 784 | 785 | 27 ms |
| Acacia | Esta revisión | 913 | 926 | 25,3 ms |

Las dos versiones rinden igual en Nardo. El equipo dio menos intervalos que en la [medida de Nardo publicada antes](#nardo-hortensia-y-portales-en-pendiente), así que las cifras de días distintos no son comparables. La lentitud de Acacia respecto a Nardo no se ha repetido. El centro de Las Palmas se midió en la [revisión posterior](#carga-y-fotogramas).

![Paso inferior de la Avenida Marítima en el simulador](media/isla-maritima.jpg)

### Edificios que faltan en el mapa

El extracto de OpenStreetMap no tiene edificios junto a muchas calles residenciales. La tabla indica qué parte de ellas tiene alguno cerca.

| Municipio | Calles con edificios |
|---|---:|
| Valsequillo | 9 % |
| Moya | 10 % |
| Teror | 12 % |
| Firgas | 21 % |
| Telde | 22 % |
| Artenara | 28 % |
| Guía | 32 % |
| Santa Brígida y Mogán | 38 % |
| San Mateo | 42 % |
| Tejeda | 43 % |
| Gáldar | 49 % |
| Las Palmas, Vecindario, Ingenio y Playa del Inglés | 97 a 100 % |

Esa versión solo tenía los edificios del Catastro de Las Palmas de Gran Canaria. Los de los demás municipios están en la [revisión posterior](#edificios).

### Repetición

```sh
npm test
node --import tsx tools/loops.mjs --check
node --import tsx tools/levels.mjs --check
node --import tsx tools/autodrive.mjs
node --import tsx tools/autodrive.mjs --wet
node --import tsx tools/autodrive.mjs --island
node tools/town-drive.mjs guanarteme:73778,0.05 mogan:35022,0.05
node tools/place.mjs guanarteme:46700,8072 gc60:32616,47860,0,16,40
```

## Isleta de Cocotero y José Gómez Bosch

### Firme y conducción

El [ensayo de la isleta](../tests/cocotero.test.ts) apoya los doce coches sobre los cuatro recorridos posibles. Compara el [firme modelado](../core/cocotero.ts) con las mismas ruedas sobre el terreno sin perfil de carretera.

| Máximo absoluto, terreno → firme | Pendiente entre ejes | Inclinación transversal | Torsión diagonal |
|---|---:|---:|---:|
| Hortensia a Cocotero | 6,81 → 6,96 % | 8,30 → 8,30 % | 8,52 → 6,27 mm |
| Hortensia a Gómez Bosch | 8,29 → 7,50 % | 4,23 → 4,79 % | 5,81 → 7,71 mm |
| Gómez Bosch a Cocotero | 9,37 → 9,45 % | 8,23 → 8,25 % | 12,26 → 8,84 mm |
| Gómez Bosch, recto | 9,57 → 10,08 % | 5,82 → 3,71 % | 9,25 → 10,32 mm |

El firme es una sola superficie ajustada al terreno, sin escalón donde se juntan las tres calzadas. No siempre mejora la rasante original: en dos recorridos la torsión sube hasta 1,9 mm. Un coche de 4,95 m cabe en los cuatro sin pisar bordillo ni cebreado. El radio mínimo es de 6,57 m. Los 303 tramos de bordillo quedan fuera de los edificios.

Un controlador manejó volante y pedales con la física a 120 Hz, en seco y con agua.

| Recorrido | Intentos | Morro antes de la línea del paso siguiente | Resultado |
|---|---:|---:|---|
| STOP hacia Cocotero, con parada | 24 | 0,97 a 1,14 m | Sin avisos |
| STOP hacia Cocotero, sin parar | 24 | 0,87 a 1,13 m | Un aviso por intento |
| STOP hacia Gómez Bosch, con parada | 24 | 1,03 a 1,31 m | Sin avisos |
| STOP hacia Gómez Bosch, sin parar | 24 | 0,99 a 1,30 m | Un aviso por intento |
| Gómez Bosch a Cocotero, sin STOP | 24 | 1,06 a 1,24 m | Sin avisos |

La desviación máxima del eje trasero fue de 8,4 cm y la carga mínima de una rueda, de 792 N.

La unión con el modelo de Acacia cambió su [ensayo](../tests/acacia.test.ts). Ahora tiene 605 tramos de bordillo. En Hortensia la inclinación transversal llega al 2,71 % y la torsión a 7,31 mm, ambas por debajo de las del terreno.

### Tráfico y peatones

Seis coches se repartieron las dos salidas y el desvío en 24 combinaciones con peatones y otras 24 sin ellos. La separación mínima fue de 1,98 m entre carrocerías y de 3,41 m a un peatón. Cada coche de Hortensia estuvo detenido al menos 1,5 s en su línea. Con el código final se repitió un barrido de 60 combinaciones de reparto, lluvia, peatones y distancia inicial. Todas terminaron en 51 s o menos y ningún coche tocó un bordillo.

En otras doce, el jugador bajaba por Gómez Bosch, giraba a Cocotero o se quedaba parado en la salida. El coche de Hortensia esperó en todas, con 2,01 m de separación mínima.

La batería completa detectó un fallo al añadir la isleta. Los coches de Acacia llegaban demasiado rápido al desvío y se abrían 3,2 m en la curva. Se limitó la velocidad de entrada y la prueba vuelve a pasar. Es una estimación que el 35 % de los coches de Gómez Bosch gire hacia Cocotero.

### Imagen, mapa y navegadores

El [muestreo cenital](../tools/check-mimosa.mjs) comprobó 8.938 puntos de firme, 530 de pintura y 240 de rebaje. Las diferencias máximas con la cota calculada fueron de 16,3, 0,31 y 4,9 mm. No se hallaron huecos en la muestra. En el [mapa](../tools/check-menu-map.mjs) aparecieron las 32 salidas y los 71 trazos de los nueve pasos.

![Llegada a la isleta desde Gómez Bosch de noche y con lluvia](media/isleta-noche.jpg)

En Chrome, con lluvia, tráfico alto y noche, se condujo desde las dos salidas nuevas. Hubo dos aceleraciones y dos frenadas por sesión, sin faltas ni calados. Hortensia sumó 19 m con 21 km/h de máxima y Gómez Bosch 16 m con 17,6 km/h. Son trayectos cortos que no llegan a cruzar la isleta. Edge generó su informe desde Gómez Bosch.

En otras dos sesiones de Chrome, sin tráfico, se cruzó cada STOP sin parar y apareció el aviso. En ambas se registró también un roce con el bordillo, porque el giro se hizo con pulsaciones fijas de teclado. Durante esas pruebas se vio que la salida estaba donde el carril se desplaza y que el coche apuntaba 1 m hacia el bordillo izquierdo. Se retrasó 18 m y, sin tocar el volante, llega recto al paso.

Firefox y WebKit quedan sin probar en esta revisión. Tampoco se ha medido el rendimiento de esta zona. Sigue pendiente aislar por qué Acacia va más lenta que Nardo.

### Repetición

```sh
.venv/bin/python geo/cocotero.py --check
node --import tsx --test tests/cocotero.test.ts tests/acacia.test.ts tests/violeta.test.ts
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --check diegoPilarIsletaPlan
node tools/streaming.mjs http://127.0.0.1:5173/ --isleta --night --pilar-drive
node tools/streaming.mjs http://127.0.0.1:5173/ --bosch --night --pilar-drive
```

Son resultados de escenarios simulados. Faltan medidas de campo de pendientes, anchuras, prioridades y visibilidad.

## Hortensia y el STOP de Acacia

### Firme y conducción

El [ensayo del tramo](../tests/acacia.test.ts) apoya los doce coches cada 20 cm sobre los carriles de Hortensia y sobre el giro desde Acacia. Compara el [firme modelado](../core/acacia.ts) con las mismas ruedas sobre el terreno sin perfil de carretera.

| Máximo absoluto | Hortensia, terreno | Hortensia, firme | Acacia, terreno | Acacia, firme |
|---|---:|---:|---:|---:|
| Pendiente entre ejes | 12,03 % | 11,27 % | 9,13 % | 7,45 % |
| Inclinación transversal | 8,19 % | 1,29 % | 6,65 % | 6,50 % |
| Torsión diagonal del apoyo | 9,57 mm | 3,32 mm | 8,22 mm | 7,40 mm |
| Variación de pendiente en 20 cm | 0,185 puntos | 0,139 puntos | 0,432 puntos | 0,211 puntos |

El radio mínimo de la guía fue de 5,18 m. Los puntos medios de 623 tramos de bordillo quedaron fuera de los edificios. Los 27 coches aparcados dejan al menos 37 cm libres a una furgoneta de 2,02 m de ancho centrada en el carril.

Un controlador manejó volante y pedales con la física a 120 Hz, en seco y con agua.

| Recorrido | Intentos | Morro antes de la línea del paso | Resultado |
|---|---:|---:|---|
| Acacia con parada en el STOP y frenada en el segundo paso | 24 | 1,09 a 1,33 m | Sin avisos |
| Acacia sin parar en el STOP | 24 | 1,09 a 1,33 m | Un aviso por coche |
| Hortensia hasta el primer paso | 24 | 0,89 a 1,17 m | Sin avisos |

Ninguna esquina muestreada salió de la calzada. La desviación máxima del eje trasero fue de 21,2 cm y la carga mínima de una rueda, de 812 N.

### Tráfico y peatones

En doce combinaciones de lluvia, orden de actualización y distancia inicial, tres turismos salieron de Acacia mientras otros tres bajaban por Hortensia. Todos completaron el recorrido en 41 s o menos. Los de Acacia estuvieron detenidos al menos 1,5 s en la línea. La separación mínima fue de 1,98 m entre carrocerías y de 4,02 m a un peatón. En 40 llegadas por Hortensia ningún coche simulado entró en Acacia en contra de la flecha.

Una prueba comprueba la cota detrás de las aceras. Se añadió al ver en una captura la entrada de un garaje hundida 22 cm. Con el error reintroducido, la prueba falla.

### Imagen, mapa y navegadores

El [muestreo cenital](../tools/check-mimosa.mjs) comprobó 19.820 puntos de firme, 375 de pintura y 240 de rebaje en dos vistas. Las diferencias máximas con la cota calculada fueron de 16,3, 0,57 y 6,7 mm. No se hallaron huecos en la muestra. En las ocho configuraciones del [mapa](../tools/check-menu-map.mjs) aparecieron las 30 salidas y los 59 trazos de los siete pasos. Se corrigió el límite norte del mapa detallado, que dejaba sin pintar las marcas nuevas.

La [malla de luz](ingenieria.md#luz-ambiental-en-siete-palmas-y-hoya) gana 90.112 celdas al norte. Las 2.433.024 compartidas con la versión anterior coinciden en ambos canales.

![Bajada de Hortensia de noche con las farolas y los coches aparcados](media/hortensia-noche.jpg)

En Chrome, con lluvia, tráfico alto y noche, se condujo desde las dos salidas. Hubo dos aceleraciones y dos frenadas por sesión, sin faltas ni calados. Hortensia sumó 20 m con 22,5 km/h de máxima y Acacia 17 m con 18,6 km/h. En otras dos sesiones se comprobó que el aviso del STOP aparece al cruzar la línea sin parar y no aparece al detenerse antes. Edge generó su informe desde Acacia. Firefox y WebKit quedan sin probar en esta revisión.

En un Mac con Apple M2 Max se ejecutó `node tools/benchmark-desktop.mjs --acacia --night --trace-startup --trace-frames` y se repitió con `--low`, sin otras tareas del proyecto en marcha.

| Calidad y lienzo | Perfil | Entrada desde el menú | Intervalos entre fotogramas | Máximo |
|---|---|---:|---:|---:|
| Alta, 1.920 × 1.080 | Nuevo | 3,919 s | 905 | 25,1 ms |
| Alta, 1.920 × 1.080 | Reutilizado | 3,992 s | 894 | 23,1 ms |
| Baja, 1.440 × 810 | Nuevo | 8,232 s | 1.276 | 10,4 ms |
| Baja, 1.440 × 810 | Reutilizado | 2,672 s | 1.277 | 10,4 ms |

Ningún intervalo superó 50 ms. En calidad alta la salida de Acacia va más lenta que la de Nardo, que dio 1.123 intervalos y 18,7 ms de máximo con el mismo procedimiento. Falta aislar la causa.

### Repetición

```sh
.venv/bin/python geo/acacia.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/acacia.test.ts tests/violeta.test.ts tests/street-light.test.ts
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --jpeg diegoPilarAcaciaPlanO diegoPilarAcaciaPlanE diegoPilarAcaciaStop
node tools/streaming.mjs http://127.0.0.1:5173/ --acacia --night --pilar-drive
```

Son resultados de escenarios simulados. Faltan medidas de campo de pendientes, anchuras, prioridades y visibilidad.

## Nardo, Hortensia y portales en pendiente

### Firme y conducción

El [modelo del cruce](../core/nardo.ts) mantiene la pendiente longitudinal de Nardo, reduce el bombeo en la zona de giro y empalma la bajada de Violeta en 26 m con una curva cúbica que conserva la pendiente de entrada. La salida hacia Hortensia suaviza el cambio de dirección de 6,4° sobre 4 m. Se conserva la distancia del grafo para la detección del paso y el frenado.

El [ensayo de las siete trayectorias](../tests/violeta.test.ts) compara los apoyos de los doce coches cada 10 cm en 23.592 posiciones. El radio mínimo de las guías fue de 5,59 m. Se comprobaron los ocho extremos de unión con las otras calzadas y 351 tramos de bordillo. Los puntos medios quedaron fuera de los edificios.

| Máximo absoluto | Terreno directo | Firme modelado |
|---|---:|---:|
| Pendiente entre ejes | 6,84 % | 6,67 % |
| Inclinación transversal | 5,43 % | 1,64 % |
| Torsión diagonal del apoyo | 11,33 mm | 5,19 mm |
| Variación de pendiente en 10 cm | 0,136 puntos porcentuales | 0,073 puntos porcentuales |

Se ensayaron tres llegadas a Hortensia con los doce coches en seco y mojado. Un controlador manejó los pedales y el volante con la física a 120 Hz. En los 72 intentos el morro quedó entre 1,12 y 1,53 m antes de la banda durante la parada. Tras un segundo detenido, cada coche volvió a arrancar y pasó al menos 10 m más allá del centro del paso. Las ruedas tocaron pintura solo después de arrancar. La desviación máxima del eje trasero fue de 27,2 cm y la carga mínima de una rueda tras los 50 primeros pasos de cálculo fue de 765,9 N. Ninguna esquina muestreada salió de la calzada. Los [ensayos de contacto](../tests/mimosa.test.ts) cubren además 2.736 apoyos en pintura y 5.280 sobre los rebajes de los cinco pasos.

### La línea 35 y los giros hacia Hortensia

Con la espera junto a la curva de Mimosa, cuatro coches seguían parados al terminar un ensayo de 90 s. Al acercar la espera al cruce quedaban solo 26 cm entre las carrocerías de las guaguas en otro ensayo. Ahora la [guagua que viene de Ojeda](../core/transit.ts) espera a 13,35 m del centro del cruce con Violeta cuando el otro sentido ocupa el tramo estrecho.

- En 32 pruebas de las dos guaguas, la separación mínima fue de 45,4 cm y la máxima desaceleración de 2,02 m/s².
- En 32 combinaciones de trayectorias, orden de actualización, agua y servicio de guaguas, salieron cinco turismos de tres accesos con un peatón en Hortensia. Los 160 coches terminaron en menos de 43 s por grupo. Las separaciones mínimas fueron de 1,24 m entre turismos, 55,5 cm entre turismo y guagua, 63,8 cm entre guaguas y 4,87 m entre turismo y peatón. La aceleración lateral alcanzó 2,05 m/s².
- En 24 recorridos adicionales con dos coches detrás, el vehículo del jugador esperó en Violeta a que pasaran las dos guaguas. La mayor espera fue de 6,98 s. Las distancias mínimas fueron de 5,43 m a una guagua y 1,98 m a un seguidor. En la segunda frenada el morro quedó entre 1,33 y 1,52 m antes de la banda de Hortensia. Todos volvieron a arrancar y cruzaron.

Estas mediciones pertenecen a los escenarios simulados. Falta contrastar pendientes, prioridades, radios de giro y distancias en la calle.

### Asfalto, luz ambiental y fachadas

La [prueba del árido](../tools/check-road-grain.mjs) desplaza horizontalmente la proyección medio píxel en Violeta a 1.360 × 808. Compara el canal verde obtenido con la media de los dos píxeles vecinos de la proyección inicial en dos zonas de asfalto seco. La tabla compara la versión anterior con la nueva textura filtrada y la iluminación actualizada.

| Zona | Píxeles | Error absoluto medio antes y después, sobre 255 | Píxeles con error de al menos 5 |
|---|---:|---:|---:|
| Próxima | 54.009 | 2,442 → 2,236 | 9.904 → 6.145 |
| Intermedia | 16.944 | 0,897 → 0,755 | 332 → 37 |

La desviación típica de la zona próxima bajó de 11,35 a 8,13. Se reduce también el contraste. Es una prueba estática de sensibilidad al muestreo. Falta medir el parpadeo durante una conducción sostenida en varias GPU.

![Textura de asfalto, portales y paso de Violeta en la prueba de día](media/violeta-portales.jpg)

La [malla de luz](ingenieria.md#luz-ambiental-en-siete-palmas-y-hoya) gana 180.224 celdas al norte. Se compararon las 2.252.800 celdas compartidas con la versión anterior. Tras decodificar la altura coincidieron ambas componentes en todas ellas. Los 355 vértices del borde de Nardo y las referencias de los cinco pasos quedan fuera de la zona de desvanecimiento.

En los [ensayos de portales](../tests/street-wall.test.ts) se midieron 2.471 entradas de seis diseños en 499 edificios de 48 sectores. Bajo 815 vidrios la diferencia de altura entre los extremos superó 4 cm. En nueve portales de Violeta se comprobó la acera terminada con 18 rayos. La cara superior del umbral quedó entre 4,0 y 14,9 cm por encima de las baldosas. En la [prueba de ventanas](../tools/check-apartments.mjs), se encendieron los mismos 58 de 216 paños en Hoya y 55 de 243 en el entorno de Mimosa al alternar calidad baja y alta.

### Repetición y alcance

Con los datos locales de [ingeniería](ingenieria.md) y el servidor de desarrollo para las vistas de Chrome, se pueden repetir estas comprobaciones.

```sh
.venv/bin/python geo/hortensia.py --check
.venv/bin/python geo/violeta.py --check
.venv/bin/python geo/mimosa.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/violeta.test.ts tests/mimosa.test.ts tests/street-wall.test.ts tests/street-light.test.ts
node tools/check-menu-map.mjs
node tools/check-apartments.mjs
node tools/park-front.mjs --saramago --jpeg diegoPilarMimosaCebra diegoPilarMimosaPlanoN diegoPilarMimosaPasoH
node tools/park-front.mjs --saramago --jpeg --rain --night diegoPilarMimosaBus
```

En 60 vistas de Chrome se combinaron calidad baja y alta, día seco y lluvia nocturna en el entorno de Nardo y Ojeda, Hoya y el frente comercial de Siete Palmas. El [muestreo cenital](../tools/check-mimosa.mjs) de las calzadas enlazadas comprobó 39.156 puntos de firme, 285 de pintura y 600 de rebaje por vista. Las diferencias máximas con la cota calculada fueron de 16,18 mm, 0,66 mm y 4,47 mm redondeadas hacia arriba. No se hallaron huecos en la muestra. En las ocho configuraciones del mapa aparecieron las 28 salidas previstas y los 45 trazos de los cinco pasos.

En Chrome sobre la compilación local se usaron lluvia, tráfico y hora nocturna. Las cuatro sesiones terminaron sin faltas ni calados. Edge, Firefox y WebKit generaron sus doce informes en las mismas salidas. Se comprobó el arranque desde el menú, el movimiento, la frenada y el informe. Los giros completos se probaron por separado con el motor de física.

| Salida | Recorrido | Velocidad máxima | Frenadas |
|---|---:|---:|---:|
| Violeta hacia Nardo | 19 m | 20,7 km/h | 2 |
| Violeta hacia Gardenia | 18 m | 18,7 km/h | 2 |
| Mimosa hacia la parada 454 | 16 m | 17,7 km/h | 2 |
| Hoya del Enamorado por la vía de servicio | 6 m | 16,2 km/h | 1 |

En un Mac con Apple M2 Max se ejecutó `node tools/benchmark-desktop.mjs --nardo --night --trace-startup --trace-frames` y se repitió con `--low`. En cada calidad se creó un perfil temporal y se reutilizó una vez. Se recogieron ocho muestras de movimiento y frenada por arranque.

| Calidad y lienzo | Perfil | Entrada desde el menú | Intervalos entre fotogramas | Máximo |
|---|---|---:|---:|---:|
| Alta, 1.920 × 1.080 | Nuevo | 9,781 s | 1.123 | 18,7 ms |
| Alta, 1.920 × 1.080 | Reutilizado | 4,102 s | 1.109 | 18,7 ms |
| Baja, 1.440 × 810 | Nuevo | 10,844 s | 1.277 | 10,4 ms |
| Baja, 1.440 × 810 | Reutilizado | 3,023 s | 1.279 | 10,4 ms |

Ningún intervalo medido de `requestAnimationFrame` superó 50 ms. Son sesiones breves de un solo equipo. No se aisló el tiempo de GPU ni se vació la caché del controlador.

## Violeta, Gardenia y las fachadas de Hoya

### Rasante y giro del jugador

Se usaron los [cinco recorridos entre Violeta y Gardenia](../core/violeta-lanes.ts). La guía recorre las curvas según la distancia y calcula la velocidad de entrada a partir de la curvatura y el estado del firme. Cada recorrido termina con 2,55 m de tangente sobre la salida. Se descuenta el tramo ya recorrido al pasar al siguiente enlace, también para anticipar la frenada.

En el [ensayo de apoyo](../tests/violeta.test.ts) se muestrearon los doce coches cada 10 cm desde 8 m antes del punto de espera hasta la tangente de salida. Se compararon 15.732 posiciones con las mismas ruedas sobre el modelo del terreno sin perfil de carretera. La primera transición probada daba 11,66 mm de torsión máxima. Al extenderla a 20 m en ambos accesos de Gardenia bajó a 5,06 mm.

| Máximo absoluto | Terreno directo | Firme modelado |
|---|---:|---:|
| Pendiente entre ejes | 6,79 % | 6,00 % |
| Inclinación transversal | 5,60 % | 3,34 % |
| Torsión diagonal del apoyo | 9,49 mm | 5,06 mm |
| Variación de pendiente en 10 cm | 0,096 puntos porcentuales | 0,063 puntos porcentuales |

El radio mínimo calculado fue de 5,48 m. Se compararon los ocho extremos del contorno con las normales de los cuatro enlaces originales. Los 296 puntos de los bordes quedaron fuera de los edificios de la muestra. Estas cifras miden la continuidad del modelo. Faltan cotas de campo para validar cómo se inclina la calle.

Se recorrieron los tres itinerarios que desembocan en el paso de Violeta con los doce vehículos, en seco y con agua. Un controlador de prueba operó dirección, acelerador y freno sobre el modelo del jugador a 120 Hz. En los 72 recorridos se mantuvo el coche parado durante al menos un segundo, con el morro entre 2,52 y 2,74 m antes de la pintura. El error lateral máximo del eje trasero fue de 0,31 m. La carga mínima medida tras los primeros 50 pasos de integración fue de 1.189 N. Las 24 llegadas desde la entrada de sentido único de Gardenia tocaron la banda transversal con los neumáticos.

Los [ensayos de neumáticos](../tests/mimosa.test.ts) incluyen los seis trazos de Violeta y Gardenia y los 39 de Mimosa. Se probaron 2.160 contactos centrados en la pintura, con menor agarre que en asfalto mojado, y 4.224 posiciones durante el paso por los ocho rebajes. La fracción de acera bajo la huella aumentó sin retroceder en los barridos.

### Cruces ocupados

- **Violeta**. En 32 combinaciones de sentido de giro, orden de actualización, lluvia y ocupación por el jugador, se lanzaron cinco turismos desde tres entradas. El jugador mantuvo el cruce cerrado durante 18 s en la mitad de las tandas. Los cinco terminaron en 51,1 s o menos. La separación mínima entre carrocerías fue de 1,28 m. La velocidad angular máxima fue de 0,61 rad/s y la aceleración lateral estimada de 2,07 m/s². En cuatro ensayos adicionales de tres turismos y un peatón, la separación mínima con el peatón fue de 3,21 m.
- **Gardenia**. Dos coches detenidos sobre los pasos de Mimosa durante 190 s dejaban que los siguientes entrasen en el cruce sin poder salir. Se añadió una comprobación de la cola al otro lado de la curva. En las [cuatro repeticiones](../tests/gardenia.test.ts) con dos guaguas y tres turismos detrás, el primer coche de Gardenia conservó al menos 2,38 m respecto al límite de referencia de la boca. Se liberó la segunda salida 6 s después de la primera. Antes de 225 s los dos peatones habían cruzado y los tres turismos habían terminado de girar. Las separaciones mínimas medidas fueron de 3,29 m entre turismos, 1,91 m respecto a las guaguas y 2,93 m respecto a los peatones que cruzaban.

### Huecos, persianas y luz de cruce

Los [ensayos de geometría](../tests/street-wall.test.ts) compararon dos niveles de detalle. En tres bloques de Hoya coincidieron los huecos de los 306 balcones y las posiciones de los 140 paños de vidrio de las plantas retranqueadas y los patios. Se obtuvieron las catorce posiciones de persiana y 58 combinaciones distintas en las fachadas que tienen al menos tres huecos.

| Hoya del Enamorado en calidad baja | Mismo encuadre en calidad alta |
|---|---|
| ![Balcones y ventanas iluminadas en calidad baja](media/hoya-balcones-baja.jpg) | ![Persianas, pasamanos y reflejos en alta](media/hoya-balcones-alta.jpg) |

En 48 sectores se estudiaron 515 huellas adicionales de Catastro, 320 de ellas con un borde compartido. Se reconocieron 1.290 lados contando ambas caras. En calidad baja se omitió la decoración en 1.283 paños sin modificar el cierre. En alta se ahorraron 267.192 vértices en este ensayo de generación aislada. Para los 2.471 portales genéricos, la altura del vidrio sobre el terreno en sus dos extremos quedó entre 0,56 y 0,89 m. En 1.077 de ellos el terreno varió más de 4 cm de lado a lado. Falta verificar el encuentro con los umbrales y pavimentos reales.

En Chrome, [la prueba de iluminación](../tools/check-apartments.mjs) compara las mismas ventanas en 52 paredes de al menos seis metros. Con cámara ortográfica fija y luz ambiente constante se cambia el encendido y se mide si el canal rojo aumenta más de 25 niveles en el hueco. En Hoya respondieron 58 de 216 ventanas y en Mimosa 55 de 243. No hubo discrepancias entre calidades en esta muestra. El encendido de cada habitación es simulado.

En Violeta los faros dibujaban bandas verticales en la pared. El orden de los vértices de algunas fachadas dirigía la normal del cálculo de sombra al interior. Se conservó ese orden para las coordenadas del vidrio y se corrigió la normal. También se suavizaron los máximos nocturnos de los revestimientos conservando la proporción entre canales. El [control de luz](../tools/check-wall-light.mjs) compara el rojo de 6.033 píxeles de cuatro zonas despejadas con una segunda pasada de diagnóstico. Esta última aleja la sombra mediante un desplazamiento de profundidad, que se restaura antes de la captura. La mayor variación media entre píxeles horizontales vecinos pasó de 23,59 a 4,48 niveles en una escala de 255. Ningún píxel de la muestra final llegó a 250 en rojo.

### Repetición local

Con el entorno geográfico preparado, los [tres recortes de Mimosa](../geo/north.json) en la caché y Vite en el puerto 5173, se puede repetir la revisión.

```sh
.venv/bin/python geo/violeta.py --check
.venv/bin/python geo/mimosa.py --check
node --import tsx --test tests/violeta.test.ts tests/gardenia.test.ts tests/mimosa.test.ts tests/street-wall.test.ts
node tools/check-menu-map.mjs
node tools/check-apartments.mjs
node tools/park-front.mjs --saramago --night --rain --jpeg diegoPilarMimosaCebra diegoPilarMimosaVioleta diegoPilarMimosaPlanoV
node tools/park-front.mjs --night --rain --jpeg balconies frontage houses
node tools/hillside.mjs --hoya --night --rain
```

### Pruebas desde el menú

La revisión final de los edificios y la rasante incluyó 32 vistas en Chrome, con día seco y lluvia nocturna en calidades baja y alta, y dos vistas más junto al parque de Hoya con lluvia nocturna. En el [muestreo de la superficie combinada](../tools/check-mimosa.mjs) de Mimosa, Gardenia y Violeta se comprobaron 30.401 puntos de calzada, 225 de pintura y 480 de rebaje por vista cenital. Las diferencias máximas respecto de la cota calculada fueron de 16,18 mm, 0,66 mm y 4,21 mm, redondeadas hacia arriba. No se hallaron huecos en la muestra. En las ocho configuraciones del mapa se localizaron 27 salidas y los 38 trazos de los cuatro pasos.

En la compilación local, Chrome completó estas sesiones nocturnas con lluvia y tráfico. Los cuatro informes registraron cero faltas, sin contactos ni calados. La prueba de Hoya es una comprobación corta de arranque y frenada en la vía de servicio.

| Salida | Recorrido | Velocidad máxima | Frenadas |
|---|---:|---:|---:|
| Violeta hacia Gardenia | 18 m | 18,9 km/h | 2 |
| Gardenia hacia Mimosa | 17 m | 18,5 km/h | 2 |
| Mimosa hacia la parada 454 | 16 m | 17,7 km/h | 2 |
| Hoya del Enamorado junto al colegio | 6 m | 15,9 km/h | 1 |

Edge, Firefox y WebKit generaron sus doce informes en las mismas cuatro salidas. Las pruebas de navegador cubren la selección, la carga, los controles y la generación del informe. Los giros completos de Violeta se ensayaron por separado con el motor de física.

En el Mac con Apple M2 Max se ejecutó `node tools/benchmark-desktop.mjs --violeta --night --trace-startup --trace-frames` y se repitió con `--low`. Cada configuración empezó con un perfil temporal que se reutilizó una vez. Se registraron ocho muestras de movimiento y frenada por arranque.

| Calidad y lienzo | Perfil | Entrada desde el menú | Intervalos entre fotogramas | Máximo |
|---|---|---:|---:|---:|
| Alta, 1.920 × 1.080 | Nuevo | 12,969 s | 1.006 | 18,6 ms |
| Alta, 1.920 × 1.080 | Reutilizado | 4,181 s | 1.028 | 18,7 ms |
| Baja, 1.440 × 810 | Nuevo | 9,721 s | 1.276 | 10,4 ms |
| Baja, 1.440 × 810 | Reutilizado | 2,577 s | 1.278 | 10,4 ms |

Ningún intervalo medido superó 50 ms. Son intervalos de `requestAnimationFrame` durante una prueba corta. No se midió el tiempo de GPU por separado ni se controló la temperatura de las cachés del controlador.

## Gardenia, la línea 35 y los faros en Mimosa

### Rasante y conducción

En el [ensayo de Gardenia](../tests/gardenia.test.ts) se tomaron 50.784 posiciones cada 10 cm para los doce coches y las doce trayectorias. La misma prueba con la rasante anterior mostraba una depresión al salir de la calle. El enlace corto con el terreno lateral se aplicaba también donde la calle continuaba.

| Magnitud máxima en valor absoluto | Antes | Con el enlace prolongado |
|---|---:|---:|
| Pendiente longitudinal entre ejes | 11,11 % | 5,90 % |
| Inclinación transversal | 6,12 % | 5,96 % |
| Componente diagonal de la altura de las cuatro ruedas | 30,99 mm | 7,94 mm |
| Cambio de pendiente longitudinal en 10 cm | 0,569 puntos porcentuales | 0,177 puntos porcentuales |

El radio mínimo estimado de los giros es de 5,17 m. En el estrechamiento posterior a la 506, la primera guía acercaba la carrocería al borde antes de recuperar el carril general. Se adelantó la transición. En los dos sentidos, 13.558 puntos de una caja de 4,95 × 2,26 m quedaron dentro de la calzada modelada entre las estaciones 0 y 153,7 m. El barrido no incluye la continuación exterior de la calle.

Se hicieron 48 arranques desde Gardenia con la física del jugador a 120 Hz, primera marcha, cambio asistido y un controlador de volante y pedales. Los doce coches giraron a ambos lados en seco y con 3 mm de agua. La guía solo determina los mandos. El integrador calcula la posición y las fuerzas de las ruedas.

- El eje trasero se desvió como máximo 15,53 cm respecto a la trayectoria de referencia.
- Tras un segundo detenido, la esquina delantera más próxima a la línea quedó entre 1,31 y 1,55 m antes de ella. La separación lateral mínima de la carrocería respecto al eje de separación de sentidos fue de 15,33 cm.
- El giro a la izquierda hacia la 506 cruza la pintura y deja poco espacio para enderezar el vehículo al frenar. La carga mínima medida a partir del paso 51 fue de 862 N. Las pruebas se hicieron sin tráfico en ese ejercicio. No se ha contrastado la respuesta con vehículos instrumentados.

### Colas y prioridades

Se comprobaron las llegadas a 30 Hz con tráfico guiado y los dos pasos peatonales en uso. Los coches se retiran del ensayo al terminar su trayectoria. Se registró la distancia entre las cajas orientadas en cada paso de tiempo. Para el peatón se empleó un cuadrado de 55 cm durante el cruce.

| Escenario | Ensayos | Entre coches | Coche y guagua | Coche y peatón | Última salida comprobada |
|---|---:|---:|---:|---:|---:|
| Cuatro coches desde Gardenia, dos guaguas y paso por Nardo | 16 | 3,03 m | 2,22 m | 4,71 m | 52,27 s |
| Cuatro brazos simultáneos, la mitad con guaguas | 24 | 0,75 m | 1,41 m | 5,13 m | 28,03 s |

Los márgenes son mínimos de cada grupo. En la primera serie se esperó también a que la guagua hacia La Ballena superase el giro de Nardo y la de Auditorio rebasase Gardenia. La separación mínima entre ambas fue de 49,9 cm. Al ensayar la cola, el seguidor perdía de vista a quien se detenía en curva antes de la cebra. Se corrigió la distancia de seguimiento usando la longitud recorrida sobre la trayectoria. La velocidad de giro máxima de los coches de esa cola fue de 0,628 rad/s. Falta ensayar tráfico continuo y salidas bloqueadas durante más de un ciclo peatonal.

### Fachadas y luz directa

En las [fachadas](../tests/street-wall.test.ts) se comprobaron 3.522 paños con alturas de prueba y trece recuentos de plantas. Se reservan al menos 75 cm de muro bajo los cristales en esa muestra. La escena de la 454 en calidad baja etiquetó 2.767 paños repartidos en nueve grupos, con 375.720 bytes de atributos adicionales y sin subdividir los triángulos. La medida incluye todos los vértices de esos grupos.

Con Vite en el puerto 5173, se puede repetir la comparación en Chrome. El segundo argumento identifica las capturas guardadas en `.cache`.

```sh
node tools/lighting-coach.mjs 0 baja
node tools/lighting-coach.mjs 1 media
node tools/lighting-coach.mjs 2 alta
```

El [ensayo de exposición](../tools/lighting-coach.mjs) usa la guagua detenida en la 454, lluvia de noche y separaciones de 3,84, 13,92 y 29,92 m. Se mantienen las posiciones de referencia anteriores al ajuste del carril. Se leen 2.592 muestras proyectadas en la trasera desde la cabina y 2.304 en la zona baja del lateral desde la calle. El valor es una media ponderada de los canales de imagen de 0 a 1. Puede incluir oclusiones, gotas y muestras repetidas del mismo píxel. No mide la iluminancia física ni aísla solo el neumático.

| Vista con luces encendidas | Media anterior | Media actual | Percentil 90 anterior | Percentil 90 actual |
|---|---:|---:|---:|---:|
| Trasera a 13,92 m, calidad baja | 0,895 | 0,657 | 1,000 | 0,762 |
| Lateral a 3,84 m, calidad alta | 0,808 | 0,469 | 0,925 | 0,655 |

En el primer caso, la fracción de lecturas por encima de 0,95 pasó del 60,1 % al 0 % redondeado a una décima. En las 18 parejas de imágenes, encender los faros elevó la media al menos 0,04 y menos del 1 % de las lecturas superó 0,95. La corrección actúa sobre la reflexión directa de la carrocería, con una ganancia común a los tres canales antes de añadir luces propias y reflejos del entorno.

En Chrome a 1.360 × 808 se revisaron 14 vistas diurnas y nocturnas con lluvia, en calidad baja y alta, para un total de 56. Los controles de pavimento de Juan Carlos I, Ojeda y Mimosa sumaron 131.189 puntos por pasada sin huecos. El [mapa](../tools/check-menu-map.mjs) encontró los 26 puntos de partida seleccionados en ocho configuraciones.

### Salidas de la web y de Electron

Se ensayó la compilación local con `tools/streaming.mjs`, `--night --pilar-drive` y los selectores de la tabla. En Chrome, con tráfico alto y lluvia de hasta 3 mm, las cuatro sesiones tuvieron dos aceleraciones, dos frenadas, cero calados y cero incidencias registradas. Estas pruebas cortas de teclado terminan antes del cruce. Edge, Firefox y WebKit comprobaron también el nombre de la calle, el movimiento y el informe de los cuatro puntos. Esas doce sesiones y las cuatro de Chrome preceden al último desplazamiento del reloj de cabina.

| Selector | Calle | Recorrido | Velocidad máxima |
|---|---|---:|---:|
| `--mimosa-454` | Mimosa hacia la 454 | 16 m | 17,7 km/h |
| `--mimosa-506` | Mimosa hacia la 506 | 17 m | 18,2 km/h |
| `--gardenia` | Gardenia | 17 m | 18,3 km/h |
| `--reina-zebra` | Profesor Reina, Hoya del Enamorado | 17 m | 18,6 km/h |

Con Electron en el M2 Max se usó `node tools/benchmark-desktop.mjs --mimosa-454 --night --trace-startup --trace-frames` y se añadió `--low` en la prueba de calidad baja. Cada fila resume ocho ventanas de medida. El perfil nuevo es un directorio de usuario temporal. No se vació la caché del controlador gráfico.

| Calidad y lienzo | Perfil | Entrada desde el menú | Intervalos | Máximo |
|---|---|---:|---:|---:|
| Baja, 1.440 × 810 | Nuevo | 12,656 s | 1.275 | 10,4 ms |
| Baja, 1.440 × 810 | Reutilizado | 2,672 s | 1.277 | 10,4 ms |
| Alta, 1.920 × 1.080 | Nuevo | 9,464 s | 1.005 | 25,2 ms |
| Alta, 1.920 × 1.080 | Reutilizado | 4,158 s | 1.009 | 25,0 ms |

El mando detrás del volante ocultaba el primer dígito del reloj en la consola. Se desplazó la hora y se verificó en Chrome a 1.360 × 808 y en [la captura de Electron](media/mimosa-cabina.jpg) a 1.920 × 1.080. En estos dos últimos arranques de Electron con calidad alta, la entrada tardó 4,143 y 4,039 s. Los máximos de los 1.002 y 1.007 intervalos fueron 18,7 y 23,2 ms. Ninguna de las seis sesiones registró intervalos por encima de 50 ms en las ventanas de medida. La dispersión de la primera carga impide atribuirla al nivel de detalle con este ensayo corto.

## Domingo Rodríguez Ojeda, Nardo y Mimosa

### Relieve y neumáticos

La [rasante periódica](../core/round-grade.ts) usa 96 muestras alrededor de la glorieta. En [Ojeda](../core/ojeda.ts) se filtran las cotas y la pendiente transversal cuatro veces antes de limitar esta última al 1,9 %. Se hacen cinco pasadas de suavizado adicionales y se interpola con una curva cúbica de Hermite. Se une al relieve de los accesos antes de calcular los cuatro contactos.

En [25.920 posiciones](../tests/ojeda.test.ts) de los doce coches, a radios de 23,88, 27,80 y 31,86 m, se obtuvieron máximos absolutos de 9,28 % de pendiente, 1,99 % de inclinación transversal del plano de apoyo y 4,46 mm de torsión. La inclinación del plano incluye la curvatura y la distancia entre ruedas. Se comprobaron 15.936 contactos centrados en pintura y 6.336 en los doce rebajes. En [Mimosa](../tests/mimosa.test.ts) se probaron otros 1.872 y 3.168, respectivamente. En ambos sitios bajó la adherencia en mojado respecto al asfalto a igualdad de condiciones. Los ensayos incluyen la espera peatonal y la altura de los pies en los nueve pasos.

### Circulación y maniobras de la 35

Se comprobaron los 16 recorridos entre los cuatro accesos y sus salidas, con 33.850 puntos de las envolventes. En ocho sesiones entraron cuatro turismos a la vez, con peatones, en seco y en mojado. Los cuatro completaron el paso en cada sesión. La menor separación fue de 1,28 m. Estos recorridos siguen el exterior de la glorieta. Falta ensayar el cambio de carril y las salidas desde el interior.

El ensayo de la 35 recorre las curvas cada 7 cm y comprueba 27 posiciones por cada lado de la caja, con 15 cm de holgura lateral. En la tabla se cuentan solo los puntos dentro del tramo de comprobación de cada malla. El radio se deduce del cambio de rumbo en dos metros.

| Giro | Sentido | Puntos comprobados | Radio mínimo estimado |
|---|---|---:|---:|
| Ojeda | Auditorio | 132.233 | 11,90 m |
| Ojeda | La Ballena | 66.281 | 9,96 m |
| Nardo y Mimosa | Auditorio | 138.672 | 13,35 m |
| Nardo y Mimosa | La Ballena | 136.404 | 8,46 m |

En 56 pruebas de cola o tráfico circulante a 30 y 60 Hz, la 35 esperó antes del paso y reanudó la marcha. La menor distancia entre el frontal y la línea de detención modelada fue de 18,3 cm. La primera puerta quedó a 36,0 cm del bordillo de la 454 y a 35,6 cm del de la 506. Ambas permitieron una parada con apertura y una espera adicional ante un paso solicitado.

Las primeras pruebas de encuentro en el giro de Nardo dejaron dos guaguas bloqueadas. Se añadió una reserva del tramo hasta que pase el voladizo trasero. En 32 encuentros posteriores en seco y en mojado terminaron ambas maniobras. La separación mínima entre las cajas fue de 44,1 cm y el máximo de frenada, 2,03 m/s². Son resultados de la [guía simulada](../core/transit.ts) y el modelo de colisión, pendientes de contraste con vehículos reales.

### Vistas y mapa

Las primeras pruebas detectaron aceras antiguas unos 15 cm por encima del firme en dos uniones y un cierre del aparcamiento que invadía el acceso desde Las Ramblas. Se corrigieron los cortes en las vías de entrada y se acortó la barandilla. En la 506 el poste original quedaba dentro de una vivienda. Se ajustó a la franja disponible y se comprobó su posición contra las huellas de los edificios.

En Chrome se generaron catorce vistas por combinación de detalle y ambiente, 56 en total. Cada pasada acumuló 194.654 puntos de control sin huecos, incluidos los 50.305 de Juan Carlos I y los 63.465 de Gregorio Toledo. Las diferencias de la tabla son verticales respecto a la superficie del juego.

| Superficie | [Ojeda](../tools/check-ojeda.mjs) | [Mimosa](../tools/check-mimosa.mjs) |
|---|---:|---:|
| Calzada | 47.061 puntos, hasta 16,76 mm | 22.248 puntos, hasta 16,11 mm |
| Pintura | 1.660 puntos, hasta 0,89 mm | 195 puntos, hasta 0,66 mm |
| Rebajes | 720 puntos, hasta 10,06 mm | 360 puntos, hasta 4,21 mm |
| Anillos de control | 5.040 puntos, hasta 16,10 mm | Fuera de la glorieta |
| Césped central | 3.600 puntos, hasta 7,44 mm | Fuera de la glorieta |

En ocho combinaciones de tamaño y escala del mapa se localizaron las 23 salidas del ensayo y 93 trazos de los nueve pasos nuevos. Se comprobó el nombre de la calle al salir y la generación del informe desde los tres puntos en Edge, Firefox y WebKit. En detalle bajo se simplifican las fachadas. En Mimosa se aprecia un brillo excesivo a la altura de las ruedas de la guagua con lluvia nocturna en esa configuración.

### Conducción y rendimiento desde Ojeda

En la compilación local de producción, con lluvia nocturna y tráfico, Chrome aceleró y frenó dos veces en cada salida. Los tres informes registraron cero calados e incidencias. Las maniobras terminan antes del paso. El ensayo del cruce completo corresponde a los agentes de tráfico.

| Salida | Recorrido | Velocidad máxima |
|---|---:|---:|
| Desde Las Ramblas | 18 m | 19,0 km/h |
| Desde Nardo | 18 m | 18,4 km/h |
| Desde Juan Carlos I norte | 16 m | 17,5 km/h |

Con Electron a 1.920 × 1.080 en el M2 Max, el tiempo desde el menú fue de 9,634 s con perfil nuevo y de 4,004 s al reutilizarlo. Se midieron 684 y 734 intervalos de imagen desde Las Ramblas. Los máximos fueron de 31,7 y 27,0 ms y ningún intervalo superó los 50 ms. Son dos sesiones breves con las cachés del sistema intactas. Vite sigue avisando de paquetes JavaScript de más de 500 kB.

### Reproducción

Con los [datos locales de Las Palmas](palmas.md#de-domingo-rodríguez-ojeda-a-mimosa), las pruebas de escena y mapa usan Vite en el puerto 5173. Se repitieron las escenas con `--low`, con `--night --rain` y con los tres modificadores juntos.

```sh
.venv/bin/python geo/ojeda.py --check
.venv/bin/python geo/mimosa.py --check
.venv/bin/python geo/transit.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/ojeda.test.ts tests/mimosa.test.ts tests/transit.test.ts tests/bus-ride.test.ts
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --jpeg diegoPilarOjedaPlan diegoPilarOjedaVista diegoPilarOjedaSur diegoPilarOjedaNardo diegoPilarOjedaBarry diegoPilarOjedaNorte diegoPilarOjedaIsla diegoPilarOjedaGaraje diegoPilarGregorioPlan diegoPilarJuan403Plan diegoPilarMimosaPlan diegoPilarMimosa454 diegoPilarMimosa506 diegoPilarMimosaGiro
```

## Las Ramblas y viento en Hoya

### Edificios y plaza

El [ensayo de geometría](../tests/ramblas.test.ts) compara los triángulos de las 37 construcciones y las tres galerías con sus polígonos, en ambos niveles de detalle. Se recuperan 6.005,84 y 1.417,13 m², respectivamente. El horizonte conserva las cuarenta cotas, con los 13 cm de separación previstos para la transición de detalle. Los tres techos abiertos se dibujan con un canto de 26 cm en la distancia y 66 apoyos con colisión de cerca. En los accesos del garaje se comprobaron 6.600 puntos de las carrocerías de los doce coches colocados en los dos umbrales, el cierre interior y la separación de la barrera exterior en cuatro tramos.

La primera vista aérea reveló que parte del patio quedaba en un sector que no recibía el pavimento. Tras extender la malla, la [prueba de las juntas](../tools/check-juan.mjs) localizó un punto sin apoyo a 94 m del semáforo. Se hicieron coincidir las divisiones transversales de la acera y la plaza antes de convertir las coordenadas a precisión simple.

| Superficie | Muestras por pasada | Diferencia vertical máxima con la referencia del modelo |
|---|---:|---:|
| Dos calzadas | 44.352 | 16,34 mm |
| Pintura | 558 | 0,26 mm |
| Rebajes | 2.800 | 22,63 mm |
| Plaza, incluidos bordes de alcorques | 517 | 70,28 mm |
| Empalme con la acera | 633 | 35,06 mm |
| Galerías y patio | 1.445 | 0,82 mm |

Se probaron once vistas en Chrome en dos calidades, de día en seco y de noche con lluvia. En cada una de las cuatro pasadas se midieron 50.305 puntos sin huecos. Las dos guaguas se colocaron junto a los postes para revisar la posición de las puertas. Las diferencias de la tabla son internas al modelo. El pavimento y los alzados aún requieren contraste en la calle.

![Avenida Juan Carlos I y fachadas de Las Ramblas con lluvia nocturna en el simulador](media/ramblas-noche.jpg)

### Viento, frenada y dirección

Para las fuerzas laterales, el [modelo de aire](../core/wind.ts) toma dos muestras a lo largo del coche en cada paso físico. Se usan los dos puntos de Gauss de un perfil rectangular centrado un 7,4 % de la longitud por delante del centro de masa. Se promedian las fuerzas y se suman sus momentos con brazos de signo distinto respecto a ese punto. El arrastre longitudinal sigue usando el viento en el centro de masa. Se comprobó el caso uniforme, el cambio de signo al exponer el extremo opuesto y la aparición de un par con fuerza lateral neta nula. El perfil rectangular, los coeficientes y la posición del centro de presión son aproximaciones.

Con las mismas teselas, al sustituir las huellas en [Las Ramblas](palmas.md#las-ramblas-desde-la-parada-404) la fracción de viento del este que llega al eje de la avenida, 75 m antes del semáforo, pasó de 0,837 a 0,317. A 45 m después queda en 0,623. Se corrigió el desvanecimiento artificial del abrigo en el borde norte. La variación máxima entre muestras separadas un centímetro en 189 m fue 0,000902.

Los [144 ensayos de frenada](../tests/wind-profile.test.ts) combinan doce coches, tres carriles, viento del este y del oeste, seco y película de agua de 0,66 mm. Parten en punto muerto a 12 m/s. Un controlador corrige rumbo y posición. El freno se aplica a 44 m del cruce. Las distancias desde la orden hasta la parada quedaron entre 11,94 y 15,67 m. La desviación máxima respecto al eje del carril fue de 8,76 cm y la contribución máxima del gradiente de viento al momento de guiñada fue de 138,89 N·m. Son resultados de simulación con la semilla 42.

En [Dirección con viento](../tools/wind.mjs), Chrome reprodujo en Hoya la demostración y una práctica con lluvia y mando simulado. De los 110 m, el coche recorrió 105 m entre 18 y 30 km/h. El informe registró 3 cm de desviación máxima y una racha transversal máxima de 70 km/h. Se volvió a abrir el informe tras recargar y se comprobó el rechazo de otro intento por superar los 30 km/h.

### Salida y rendimiento en Las Ramblas

El [ensayo del mapa](../tools/check-menu-map.mjs) encontró las veinte salidas solicitadas en ocho combinaciones de tamaño y escala. Comprobó la torre, el comercio y la cubierta de la galería por sus colores y dos espacios abiertos por la ausencia de esos rellenos.

En la compilación local de producción, Chrome realizó dos aceleraciones y dos frenadas con tráfico, lluvia y horario nocturno desde cada salida. La sesión de las torres recorrió 18 m con una máxima de 18,9 km/h. Las de Camelia y la 404 recorrieron 16 y 18 m. Las tres terminaron sin calados ni faltas. Edge, Firefox y WebKit generaron sus nueve informes de prueba.

En dos arranques locales de Electron desde las torres a 1.920 × 1.080 en el M2 Max, el tiempo desde el menú fue de 8,150 s con perfil nuevo y 3,955 s al reutilizarlo. Se midieron 738 y 745 intervalos de imagen, con percentil 95 de 25 ms en ambos y máximos de 27,0 y 26,9 ms. La muestra es corta y la caché del sistema no se purgó. La primera carga y el coste de compilar materiales siguen siendo puntos de mejora.

### Reproducción de Las Ramblas

Con los datos locales de [Las Palmas](palmas.md#las-ramblas-desde-la-parada-404) y las versiones de los archivos fijadas en el manifiesto se usaron estas órdenes. Las dos últimas utilizan el servidor de desarrollo en el puerto 5173. Para variar las vistas se añaden `--low`, `--night --rain` o las tres opciones.

```sh
.venv/bin/python geo/ramblas.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/ramblas.test.ts tests/wind-profile.test.ts
node --import tsx tools/wind-bench.mjs
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --jpeg diegoPilarJuan404Torres diegoPilarJuan404Locales diegoPilarJuan404Portal diegoPilarJuan404Plaza diegoPilarJuan404Galeria diegoPilarJuan404Centro diegoPilarJuan404Cruce diegoPilarJuan404Parada diegoPilarJuan403Plan diegoPilarJuan404Garaje diegoPilarJuan404Puertas
```

## Juan Carlos I y la línea 35

### Desde Camelia y Las Ramblas

Los [ensayos de las dos calzadas](../tests/juan-carlos.test.ts) comprueban los cuatro empalmes con la malla anterior, los inicios del menú y la posición de las franjas en [tres vuelos](palmas.md#pasos-y-paradas-de-juan-carlos-i). Al recorrer los carriles de la derecha, el segmento más cercano cambiaba a Cerraja o Camelia en 63 puntos del muestreo. Se mantuvo el firme de la avenida en las dos bocas aunque el eje de referencia cambie.

| Calzada | Planos de apoyo | Pendiente máxima | Inclinación transversal máxima | Torsión máxima |
|---|---:|---:|---:|---:|
| Parada 403 | 22.968 | 7,01 % | 1,60 % | 3,68 mm |
| Parada 404 | 30.060 | 6,91 % | 1,60 % | 4,08 mm |

Antes del ajuste del perfil longitudinal se medían en el modelo hasta 17,22 mm de torsión cerca de Camelia. Para cada uno de los doce coches se centraron los cuatro neumáticos sobre las 93 marcas pintadas y se midió el contacto en once posiciones por rebaje. Los 4.464 apoyos sobre pintura tuvieron menor agarre en mojado que el asfalto del simulador. Los 2.112 de los rebajes comprobaron el aumento gradual de la superficie de acera bajo la rueda.

En el [ensayo guiado](../tools/gregorio-drive.mjs) con `--juan --full` se recorrieron los seis carriles en seco y con 3,2 mm de agua a una velocidad objetivo de 25 km/h. Los 144 recorridos suman 25,92 km de guía. El error máximo fue de 29,11 cm y la carga mínima por rueda fue de 1.555 N. Los pies de los peatones siguen el rebaje y la pintura durante la fase roja del tráfico. Se comprobó el avance a 1,35 m/s y el apoyo en ambos sentidos de la avenida.

### Desde Albahaca hasta la rotonda

En el [giro del enlace lateral de Albahaca](../tests/archivero-turn.test.ts) el primer trazado alcanzaba el bordillo y una rueda llegaba a descargarse hasta 147 N. Se abrió la curva y se enlazaron los perfiles con la pendiente de Archivero. Se midieron 6.636 planos con máximos del 13,80 % longitudinal, 8,79 % transversal y 11,63 mm de torsión. Las dos maniobras con `--albahaca --full` sumaron 48 recorridos. Se mantuvieron al menos 1.193 N por rueda y la mayor separación de la guía fue de 38,13 cm. Se repitieron también las 72 vueltas y 600 enlaces de Gregorio Toledo y los 480 recorridos del paseo de Archivero.

En Gregorio Toledo se comprobaron [122.060 posiciones](../tests/gregorio-bus.test.ts) a 15 cm de los dos costados de la guagua de 10,4 m. Se probaron 60 esperas con vehículos en la salida o en el anillo, en seco y con lluvia, a 30 y 60 Hz. La esquina delantera mantuvo al menos 10 cm de margen hasta la línea. En Juan Carlos I se probaron otras 16 esperas y reanudaciones ante un semáforo o una cola. La separación lateral entre el costado derecho y el bordillo en las paradas 403 y 404 estuvo entre 32 y 35 cm en los puntos muestreados.

- En [1.100 encuentros de guagua y turismo y 82 entre guaguas](../tools/gregorio-bus.mjs) terminaron ambos vehículos. La distancia mínima entre carrocerías fue de 2,18 m.
- En [672 encuentros con peatones](../tools/gregorio-bus-walk.mjs) la guagua se detuvo 456 veces. El margen mínimo al peatón fue de 1,18 m y la deceleración máxima fue de 3,10 m/s² tras corregir el último instante de frenada.
- La primera prueba de tráfico descubrió solapes al crear una guagua cerca de la glorieta y al cruzarse con coches de la lateral. Tras corregir la entrada en escena y los giros, el [ensayo de servicio](../tools/transit-traffic.mjs) completó 200 ventanas de 90 s en seco y otras 200 con lluvia a 30 Hz. Se observaron las 320 visitas de la 35 y las 80 de la 26 sin pérdida de parada ni solapes con otras guaguas o turismos. Los observadores estaban fuera de la carretera.

### Comprobación visual y arranque

Al comprobar la malla se encontró una caída de 50 cm en el empalme con Gregorio Toledo porque faltaba parte del sector contiguo. También se retiró la acera general que invadía Cerraja y se elevó la copa que tapaba la óptica roja en la aproximación a la 404. Las [doce vistas](../tools/park-front.mjs) se repitieron en Chrome en dos calidades, de día en seco y de noche con lluvia. En cada combinación se [compararon](../tools/check-juan.mjs) 44.352 muestras de calzada, 558 de pintura y 2.800 de rebaje con sus superficies del modelo. Las diferencias máximas fueron de 16,34 mm, 0,26 mm y 22,63 mm respectivamente. Estas diferencias miden la coherencia interna de la escena.

![Llegada de la 35 en la prueba de lluvia nocturna junto a la 404](media/juan-carlos-404.jpg)

La [prueba de las viviendas](../tests/archivero-blocks.test.ts) compara el área de los triángulos de cubierta con los 19 contornos menos los 14 patios de Camelia. Contó 6.368 triángulos en las mallas sencillas y 31.022 en las próximas. Comprueba también la sustitución independiente de las huellas en Archivero y Juan Carlos I, el número de volúmenes del horizonte y la exclusión de los patios en las colisiones. Se regeneró la luz ambiental con 4.092 volúmenes.

El [mapa ampliado](../tools/check-menu-map.mjs) mostró el hueco del patio norte del bloque de la 403, las 22 piezas de los dos pasos y sus líneas, además de las 72 de Gregorio Toledo. Se comprobaron 19 búsquedas en ocho configuraciones. En la compilación local con lluvia nocturna, Chrome registró 16 m desde Camelia, 18 m desde Las Ramblas y 16 m desde la entrada de Gregorio Toledo por Juan Carlos I. Cada sesión terminó con dos aceleraciones, dos frenadas, cero calados y cero faltas registradas.

En el [ensayo de Electron](../tools/benchmark-desktop.mjs) con `--juan-403 --night --trace-startup --trace-frames` sobre el M2 Max a 1.920 × 1.080, la entrada desde el menú tardó 3,756 s con un perfil nuevo y 3,846 s al reutilizarlo. Se midieron 985 y 969 intervalos, con máximos de 33 y 25 ms. En una ejecución anterior a la actualización de las viviendas, el primer arranque había tardado 7,331 s. La caché del controlador gráfico podía estar caliente en la repetición. Estas muestras cortas describen ese equipo.

### Repetir las pruebas de la avenida

Con el entorno geográfico preparado y los recortes de [north.json](../geo/north.json) disponibles, las siguientes órdenes comprueban los datos y la conducción guiada. Los ensayos de tráfico usan semillas fijas. El conductor guiado y las cargas estimadas permiten detectar regresiones en el simulador. La validación de la dinámica real necesita mediciones instrumentadas.

```sh
.venv/bin/python geo/juan_carlos.py --check
.venv/bin/python geo/juan_bloques.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/juan-carlos.test.ts tests/archivero-blocks.test.ts tests/archivero-turn.test.ts tests/gregorio-bus.test.ts
node --import tsx tools/gregorio-drive.mjs --full --juan
node --import tsx tools/gregorio-drive.mjs --full --albahaca
node --import tsx tools/gregorio-bus.mjs --full
node --import tsx tools/gregorio-bus-walk.mjs --full
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
```

Con el servidor de desarrollo abierto en 127.0.0.1 y el puerto 5173, la vista en planta ejecuta también la comparación de la malla. Se puede añadir `--low` para repetirla en calidad baja.

```sh
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --jpeg diegoPilarJuan403Plan diegoPilarJuan403Fachada diegoPilarJuan403Patios diegoPilarJuan404Cruce
node tools/park-front.mjs --saramago --jpeg --rain --night diegoPilarJuan403Plan diegoPilarJuan403Puertas diegoPilarJuan404Parada
```

## Cinco brazos de Gregorio Toledo

### Tres carriles y 25 recorridos

El [ensayo de conducción](../tools/gregorio-drive.mjs) utiliza el mismo modelo de cuatro ruedas que la conducción libre, con dirección y pedales guiados. Se recorrió una vuelta completa a cada uno de los radios de 26,44, 31,02 y 35,55 m, con un objetivo de 25 km/h. También se ensayaron las cinco salidas desde cada entrada, incluidas las vueltas para regresar al mismo brazo. En los enlaces se pidieron 18 km/h y en la incorporación de Manzanilla 15 km/h. El conductor automático reduce la consigna al prever un giro cerrado.

Los doce coches repitieron cada trayectoria en seco y con una película de agua simulada de 3,2 mm. Las 72 vueltas y los 600 enlaces suman unos 101,53 km de guía. El error máximo del centro de la carrocería fue de 0,376 m y la carga vertical mínima fue de 1.404 N por rueda. Ningún vehículo tocó los bordillos en estas pruebas. La tanda de [480 recorridos desde el paseo de Archivero](../tools/profesor-drive.mjs) también se completó.

Una primera transición radial de la rasante introducía casi 5 mm de torsión al pasar del anillo a la bajada de Archivero. Se prolongó el perfil transversal de las dos calzadas por los pasos altos. Al repetir los 21.696 planos de contacto de Archivero, el máximo bajó a 1,33 mm redondeado al alza. En el anillo, los [25.920 planos de contacto](../tests/gregorio.test.ts) dieron máximos de 5,80 % longitudinal, 1,95 % transversal y 2,57 mm de torsión. Se comprobaron 20.448 apoyos sobre pintura, 7.392 junto a los rebajes y 52.026 posiciones del contorno de un vehículo en los giros.

### Colas en Manzanilla y peatones

En la primera serie de [encuentros entre turismos](../tools/gregorio-flow.mjs), un coche que salía hacia Manzanilla se detenía delante de otro que esperaba para entrar. La prolongación recta de la salida cruzaba el carril contrario. Se comprobó el barrido de las dos curvas y se acotó esa excepción a los coches guiados que se encuentran de frente en el mismo tramo. El jugador conserva la comprobación de proximidad.

Se repitieron 2.500 encuentros entre entradas contiguas con cinco desfases, dos órdenes de actualización, las cinco salidas para cada coche y ambos firmes. Los dos coches acabaron el recorrido en todos los ensayos. La separación mínima de las carrocerías fue de 0,523 m. En otros diez casos se mantuvo el carril ocupado durante 15 s. Las cinco entradas dejaron entre 0,848 y 0,850 m delante del parachoques y reanudaron la marcha.

En los [siete pasos](../tools/gregorio-walk.mjs) se probaron ocho sentidos de circulación, ocho vehículos del tráfico simulado, siete tiempos de llegada y dos firmes. De los 896 casos, 489 incluyeron una parada mientras estaba presente el peatón. El margen mínimo al detenerse fue de 0,31 m respecto al límite modelado. La separación mínima con la envolvente de 58 cm del peatón fue de 1,52 m. Las medidas se refieren a los escenarios ensayados. Faltan aforos y comprobaciones de campo.

### Renderizado y conducción libre

Se corrigió una superposición de 14 cm de la mediana de Archivero sobre la calzada. Se probaron [diez vistas](../tools/park-front.mjs) en Chrome con dos calidades, de día en seco y de noche con lluvia. En cada combinación se [comprobaron 63.465 alturas de la malla](../tools/check-gregorio.mjs) de la calzada, la pintura, el césped y los rebajes. Ninguna superó la tolerancia de su categoría. En las pruebas de noche se registraron hasta siete haces por celda, sin superar el presupuesto de ocho. Las imágenes de tráfico se prepararon con cinco coches y el movimiento de peatones activo.

![Glorieta y aproximaciones en la prueba de lluvia nocturna](media/gregorio-lluvia.jpg)

El [mapa ampliado](../tools/check-menu-map.mjs) mostró las 72 piezas de pintura de los siete pasos en ocho configuraciones y encontró las 17 salidas consultadas. En Chrome, sobre la compilación local con tráfico y lluvia nocturna, se hicieron dos aceleraciones y dos frenadas desde cada salida. En Juan Carlos I se midieron 16 m y una máxima de 17,7 km/h, en Pintor Felo Monzón 17 m y 18,3 km/h y en la subida de Archivero 16 m y 17,5 km/h. Los tres informes quedaron sin calados ni incidencias. Se probaron también las dos entradas y la salida del centro comercial en Edge, Firefox y WebKit, con generación de los nueve informes.

En Electron, sobre el M2 Max a 1.920 × 1.080, la entrada desde Juan Carlos I tardó 6,444 s desde el menú con perfil nuevo y 3,690 s al reutilizarlo. Se midieron 848 y 846 intervalos entre cuadros en dos pruebas breves. Los máximos fueron de 25,4 y 25,3 ms. El resultado depende del equipo y de la caché. Los instaladores públicos 0.3.0 son anteriores a estos cambios.

## Paseo completo entre los cuatro pasos de Archivero

### Desnivel y apoyo de los doce coches

Se condujeron [cinco itinerarios](../tools/profesor-drive.mjs) que entran o salen de la glorieta por Archivero. Tres usan la bajada desde el extremo alto y tres la subida hasta el paso opuesto. La vuelta al mismo brazo cuenta una sola vez. Las combinaciones de doce coches, velocidades objetivo de 14 y 21 km/h, calzada seca o con 3 mm de agua y paso con o sin parada dieron 480 recorridos. Se repitieron otros 480 con las aproximaciones cortas.

En los recorridos largos la carga mínima de rueda fue de 1.181 N. La desviación máxima respecto a la trayectoria guiada fue de 0,34 m. En la bajada se conservaron al menos 1,09 m respecto a los vehículos estacionados. Los [ensayos de contacto](../tests/archivero.test.ts) cubrieron 21.696 planos, con pendiente máxima del 12,41 % y pendiente transversal del 2,63 %, además de 4.512 apoyos en pintura y 4.224 muestras junto a los ocho rebajes. Son resultados del modelo de conducción y del perfil filtrado. Faltan medidas de carga, adherencia y rasante en la calle.

### Llegada de la 35 y cesión en la glorieta

Al aproximarse a las paradas 597 y 606 se examinaron 13.183 puntos a 24 cm del costado de la guagua en tres secciones de la carrocería. Todos quedaron en calzada. Se retiró una plaza simulada que dejaba apenas 12 cm de margen al entrar en la 606. La separación mínima final respecto a los coches aparcados fue de 0,93 m. Las dos puertas de cada guagua quedaron entre 24 y 55 cm del bordillo. Los ensayos de puerta abierta parten de una llegada preparada. El tramo de la 35 hacia Auditorio termina unos 11 m antes del nodo del cruce alto.

Se reprodujeron y se corrigieron dos fallos.

- Un coche ocupaba las franjas del paso de salida cuando había una cola a 12 m. El paso superior, 181 m más adelante, sustituía al primero en la previsión. Se repitieron los [546 casos de cola y peatón](../tools/archivero-flow.mjs), incluidos 222 con la salida bloqueada temporalmente. Se completaron sin invadir el paso ocupado.
- Con lluvia, al entrar la 35 cuatro segundos después que un coche en la otra boca, la guagua podía pasar de 4,27 m/s a cero en un instante y ambos quedaban inmóviles. El [ensayo de desfases](../tools/profesor-bus.mjs) recorre de dos a seis segundos en pasos de 1/30 s con tres salidas y dos estados del firme. En 726 encuentros el margen mínimo fue de 2,33 m y la máxima deceleración de la 35 fue de 4,64 m/s². En el barrido general se completaron 984 encuentros de coche y guagua y 82 de dos guaguas. Los márgenes mínimos fueron 0,70 y 0,50 m, respectivamente.

Se repitieron [1.404 encuentros entre turismos y 224 con peatones](../tools/profesor-flow.mjs). La separación mínima entre los coches fue de 1,49 m. El margen mínimo de los que se detuvieron antes de la línea peatonal fue de 0,70 m. Queda por ensayar el carril interior y combinar una cola en la salida con tráfico continuo en el anillo.

### Mallas, patios y mapa

La primera vista alta reveló una discontinuidad de unos 49 cm en el extremo de la acera. Faltaba construir parte de la calle en el sector contiguo. Tras la corrección se comprobaron en Chrome 18 vistas de día y de noche con lluvia, en dos calidades, para un total de 72. En cada planta se [muestreó la malla](../tools/check-profesor.mjs) en 41.754 puntos de calzada y 38.254 adicionales del tramo alto, sin huecos detectados. En los 5.223 puntos de apoyo peatonal del paso alto el error máximo fue de 1,82 cm. El muestreo compara la malla y el modelo, sin dar precisión topográfica a la reconstrucción.

La [prueba de edificios](../tests/archivero-blocks.test.ts) compara las superficies trianguladas de las ocho partes con los contornos menos los diez patios, en dos calidades. Comprueba los huecos en la colisión, los 73 remates dentro de los tejados, la vista lejana y el rechazo de una tesela modificada. El [mapa del navegador](../tools/check-menu-map.mjs) mostró las 47 piezas de pintura de los cuatro pasos y el vacío de un patio, con 15 búsquedas en cuatro anchuras y dos densidades de píxel.

### Dos paradas en Siete Palmas

Se repitió la llegada de dos guaguas con un ciclista y dos peatones en la calzada de Pintor Felo Monzón junto a Hipercor. Se usaron por separado los nodos de la [704](https://www.openstreetmap.org/node/4275734741) y la [736](https://www.openstreetmap.org/node/4275734739). Se alternaron el orden de los vehículos en el motor, la lluvia, cinco demoras, cuatro velocidades de bicicleta y 30 o 60 actualizaciones por segundo.

| Parada | Casos | Guagua y bicicleta | Entre guaguas | Bordillo | Deceleración máxima |
|---|---:|---:|---:|---:|---:|
| 704 | 160 | 0,75 m | 2,08 m | 0,20 m | 3,74 m/s² |
| 736 | 160 | 0,65 m | 2,09 m | 0,23 m | 3,74 m/s² |

En la primera trayectoria de la 736 la cola de la guagua invadía la acera unos 6 cm y el fin del recorrido no dejaba espacio para pasar con el segundo vehículo. Se adelantó la posición de la puerta delantera hasta el poste, se suavizó la maniobra y se prolongó la salida. El margen mínimo al coche aparcado fue de 0,35 m. Las 32 combinaciones de fase pasaron por separado. Estas dos aproximaciones son pruebas guiadas. Incorporarlas al tráfico libre requiere contrastar el recorrido, el carril de aproximación y los horarios.

En otros 320 casos se asignó una parada distinta a cada guagua y se invirtió cuál llegaba primero. Un compacto guiado arrancó en verde en el carril interior, pasó junto a las dos paradas y se detuvo antes del cruce siguiente. El mínimo respecto a los demás participantes fue de 0,75 m para el compacto. Entre las guaguas quedaron al menos 2,09 m y entre la guagua y el coche estacionado, 0,25 m. Se usaron las dimensiones del modelo y las fases del simulador.

### Salidas de Archivero en navegador y Electron

En Chrome se realizaron dos aceleraciones y dos frenadas con tráfico y lluvia nocturna en cada una de las cuatro salidas del menú. Se midieron 20 m en la bajada desde Gregorio Toledo, 16 m en la subida hacia Gregorio Toledo, 11 m en la bajada hacia la glorieta y 16 m en la subida junto al paseo. En estas pruebas cortas de conducción libre el informe no registró incidencias ni calados. Edge, Firefox y WebKit generaron el informe de las dos salidas altas y de la avenida Pintor Felo Monzón.

En Electron local en un Apple M2 Max a 1.920 × 1.080, de noche y con lluvia, se midieron dos arranques desde la bajada alta. El menú tardó 980 y 873 ms y la preparación posterior 8,49 y 3,77 s con el perfil recién creado y reutilizado. La primera etapa de iluminación tardó 2.653 y 73 ms. Las ocho muestras de cada ejecución sumaron 601 y 604 intervalos de animación, con máximos de 26,5 y 27 ms. La mediana por muestra fue de 16,6 a 16,7 ms. Los intervalos incluyen el trabajo del compositor. No se vació la caché del controlador ni se ensayó otra GPU.

### Repetición del tramo completo

```sh
.venv/bin/python geo/archivero_alto.py --check
.venv/bin/python geo/archivero_bloques.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx tools/profesor-drive.mjs --paseo --full
node --import tsx tools/profesor-drive.mjs --archivero --full
node --import tsx tools/archivero-flow.mjs --full
node --import tsx tools/profesor-bus.mjs --timing --full
node --import tsx tools/profesor-flow.mjs --full
node --import tsx tools/felo-platform.mjs --full
node --import tsx tools/felo-platform.mjs --736 --full
node --import tsx tools/felo-platform.mjs --mixed --full
node --import tsx tools/felo-platform.mjs --mixed --736 --full
node --import tsx tools/felo-phase.mjs
node tools/benchmark-desktop.mjs --arch-descent --night --trace-startup --trace-frames --trace-programs
```

Con Vite en el puerto 5173, ejecutar `node tools/check-menu-map.mjs` y `node tools/park-front.mjs --saramago diegoPilarRingPlan diegoPilarRingPaseoDesdeArriba diegoPilarRingPaseoAnden diegoPilarRingPaseoTechos`. Usar `--low` para la calidad baja y `--night --rain` para la lluvia nocturna.

## Archivero y la parada 704 de Siete Palmas

### Suspensión y paso de peatones

La primera tanda larga al bajar por Archivero dio una carga mínima de 143 N en una rueda. Coincidía con la vuelta al terreno sin filtrar antes de alcanzar el paso. Tras corregir [los dos perfiles](ingenieria.md#apoyos-y-esperas-en-archivero), el mínimo en las tres rutas de bajada fue de 1.190 N. El [ensayo ampliado](../tools/profesor-drive.mjs) completó 480 recorridos sobre cinco itinerarios con doce coches, consignas de 14 y 21 km/h, en seco y con 3 mm de agua, con y sin parada. El mínimo del conjunto fue de 1.181 N y el error máximo de trayectoria de 0,34 m. Se repitieron también los 864 recorridos del anillo.

Las [pruebas locales](../tests/archivero.test.ts) muestrearon 4.824 planos de contacto. Los máximos absolutos longitudinal y transversal fueron del 12,41 % y el 2,63 %. Se comprobaron 2.304 apoyos sobre la pintura y 2.112 en los cuatro rebajes. Son resultados del modelo de terreno y del vehículo. Faltan perfiles topográficos y datos de suspensión medidos en la calle.

En el primer montaje gráfico, una segunda cebra automática flotaba sobre la bajada. Se retiró y se comprobó la [malla en el navegador](../tools/check-profesor.mjs) en diez vistas de día y noche con calidad alta y baja, 40 capturas en total. En la vista de control, 39.547 muestras sobre calzada, 1.905 sobre marcas y 5.223 puntos del recorrido peatonal de Archivero encontraron apoyo. La diferencia máxima de altura bajo los pies en Archivero fue de 18,2 mm, redondeada al alza. Se probaron las dos salidas en el mapa a cuatro anchos y dos densidades de píxel. Los 24 segmentos principales corresponden a las 22 partes de las franjas y las dos líneas de detención.

### La 35 y los coches ante el paso

El [ensayo de cruces y colas](../tools/archivero-flow.mjs) varía la llegada del peatón en relación con el conductor y coloca el coche del jugador después del paso durante 17 s en los casos con cola. Se recorren ambas calzadas en seco y mojado. La última columna mide la distancia del extremo delantero del vehículo detenido al borde próximo de la pintura.

| Vehículo y situación | Casos | Paradas | Margen mínimo |
|---|---:|---:|---:|
| Coche con peatón | 288 | 105 | 0,79 m |
| Coche con cola y peatón | 192 | 192 | 0,82 m |
| Guagua con peatón | 36 | 10 | 0,53 m |
| Guagua con cola y peatón | 30 | 30 | 0,53 m |

En los casos sin cola, la menor separación de las carrocerías al peatón fue de 2,08 m con coches y 1,74 m con guaguas. Si la petición llegaba muy tarde, la 35 podía detenerse en un solo fotograma. Con la nueva comprobación de distancia disponible, el máximo de desaceleración de la guagua fue de 2,72 m/s², redondeado al alza. En la prueba independiente del ceda, la esquina trasera de la 35 quedó 53 cm más allá del paso. Se completaron de nuevo 984 encuentros de coche y guagua, 82 entre guaguas, 1.404 entre coches y 224 cruces peatonales en Albahaca.

### Dos guaguas en Pintor Felo Monzón

Se utilizó la [parada 704](https://www.openstreetmap.org/node/4275734741) y el paso 352988331 de la calzada hacia el sur junto a Hipercor. El [ensayo](../tools/felo-platform.mjs) ejecuta el tráfico, el semáforo, el cruce de la pareja de peatones y la conducción de las guaguas. Las horas de llegada, la guía de entrada y salida de la parada y el recorrido de la bicicleta se fijan en la prueba. El modo libre aún no ofrece ese servicio ni ese recorrido ciclista.

El primer ensayo detectó un contacto al salir la guagua mientras pasaba la bicicleta. Se incorporó el [control de la zona junto a las puertas](ingenieria.md#salida-de-una-guagua-junto-a-una-bicicleta) y se comprobó la línea de detención por sus dos extremos. Se ejecutaron 160 combinaciones a 30 y 60 Hz en ambos órdenes de actualización, en seco y mojado, con cinco tiempos de entrada y cuatro velocidades objetivo para la bicicleta. Las dos guaguas completaron la parada en cada combinación. La menor separación fue de 0,755 m entre guagua y ciclista, 2,08 m entre guaguas y 4,19 m entre la pareja de peatones y el tráfico ensayado en la última calzada. El margen mínimo a la pintura fue de 0,42 m y al bordillo derecho de 0,20 m. El máximo de desaceleración fue de 3,74 m/s². Pasaron también los 32 casos independientes de las fases semafóricas.

### Conducción desde el menú

Con la compilación local, en Chrome se hicieron dos arranques y dos frenadas con tráfico y lluvia nocturna en cada una de las salidas de Archivero y Albahaca. En la primera bajada de Archivero se recorrieron 21 m, demasiado para detener el morro antes de la línea. En la prueba corregida se empieza a frenar cuando el contador redondeado muestra 0,01 km. El [guion de conducción](../tools/streaming.mjs) vigila que el coche no ruede durante la espera e impone un máximo de 14 m para el recorrido total en esa bajada. El informe registró 11 m al bajar y 16 m al subir. En Albahaca fueron 18 y 16 m. No hubo calados ni incidencias en esos cuatro informes.

También se comprobaron el mapa, el arranque y el informe en Edge, Firefox y WebKit desde las dos salidas de Archivero y el frente comercial de Siete Palmas. En los nueve arranques se alcanzaron 26 km/h en la bajada, 12 km/h en la subida y de 18 a 19 km/h en Pintor Felo Monzón.

En Electron a 1.920 × 1.080 en el Apple M2 Max, el [ensayo de arranque](../tools/benchmark-desktop.mjs) desde la bajada de Archivero tardó 0,901 s en mostrar el menú y 9,728 s en cargar la escena con perfil nuevo. Con el mismo perfil fueron 0,874 y 3,919 s. En ocho muestras por sesión se registraron 767 y 742 intervalos entre fotogramas, con máximos de 25,2 y 34,3 ms. No hubo enlaces de programas gráficos después de empezar a conducir. Las dos sesiones fueron breves y se conservó la caché del controlador.

### Repetición de los ensayos de Archivero

La extracción requiere los tres recortes registrados del IGN. Para las dos últimas órdenes se necesita el servidor de desarrollo en el puerto 5173.

```sh
.venv/bin/python geo/archivero.py --check
node --import tsx --test tests/archivero.test.ts tests/transit.test.ts
node --import tsx tools/profesor-drive.mjs --archivero --full
node --import tsx tools/archivero-flow.mjs --full
node --import tsx tools/felo-platform.mjs --full
node --import tsx tools/felo-phase.mjs
npm run build
node tools/benchmark-desktop.mjs --arch-in --night --trace-startup --trace-frames --trace-programs
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --night --rain diegoPilarRingPlan diegoPilarRingPaseoPlan diegoPilarRingPaseoBus diegoPilarRingPaseoPaso
```

## Glorieta de Albahaca y cubierta parcial del cristal

El 24 de diciembre de 2026 se reprodujeron las [mediciones de los tres vuelos](palmas.md#isleta-entre-profesor-reina-y-albahaca) y la malla de luz para 4.074 estructuras. Pasaron 710 pruebas de Node, cuatro de Python, la compilación, Ruff y Prettier en los archivos revisados. Vite mantiene el aviso por módulos de más de 500 kB. Los recorridos se hicieron en el simulador y las distancias se refieren a sus guías y cajas de colisión.

### Ruedas y geometría

Se corrigió un roce de una rueda en la boca de Albahaca y se sustituyó el estrechamiento provisional por un tablero continuo hasta el del cruce de Aulaga. Una primera unión solapaba la acera preexistente. La [sonda sobre los triángulos](../tools/check-profesor.mjs) detectó el escalón de unos 14 cm. La malla actual usa la sección de encuentro de Aulaga para ambos extremos de esa unión.

La [prueba del núcleo](../tests/profesor-ring.test.ts) recorrió las nueve combinaciones de entrada y salida a intervalos máximos de 25 cm. En 54.948 planos de apoyo de los doce vehículos, los máximos absolutos fueron 9,88 % longitudinal, 3,34 % transversal y 4,09 mm de torsión entre apoyos, redondeados hacia arriba. Se probaron 3.552 posiciones de contacto centradas en las líneas de cesión, el paso de doce franjas, las dos barras y las cuatro bandas. En todas se detectó pintura, con menor adherencia simulada en mojado que el asfalto mojado.

En [864 recorridos](../tools/profesor-drive.mjs) se combinaron las doce carrocerías, los nueve itinerarios, consignas de 14 y 21 km/h, seco o película de 3 mm y paso continuo o con detención. El controlador de prueba acciona dirección, acelerador y freno. Reduce la consigna antes de girar. Se integraron cuatro pasos a 120 Hz por cada decisión de control. La desviación máxima del centro fue de 34,83 cm, la carga mínima de rueda superó 1.189 N y en los ensayos con detención el margen longitudinal mínimo del parachoques fue de 1,065 m respecto a la línea. No hubo contactos con bordillos. El tramo de Albahaca incluye el enlace 30839, la curva, las bandas y el paso.

### Prioridades de la glorieta

En [1.404 encuentros de dos coches](../tools/profesor-flow.mjs), se alternaron el orden de actualización, el firme, las entradas, las salidas y trece desfases entre −18 y 18 s. La separación mínima de las carrocerías fue de 1,49 m. Todos los pares completaron el recorrido en un máximo de 74,3 s desde la primera salida. Se mantuvo además un vehículo del jugador en el anillo durante 15 s ante cada incorporación, en ambos estados del firme. En los seis ensayos el agente se detuvo y después reanudó la marcha.

En el paso de Albahaca se hicieron 224 ensayos de llegada de un peatón desde la acera con un vehículo en uno de los dos sentidos. En 152 se observó una detención. En esos casos el menor margen del parachoques hasta la barra fue de 70,5 cm. La persona y el vehículo terminaron en los 224.

![Un vehículo espera a la línea 35 al pie de Profesor Reina con lluvia nocturna en el simulador](media/profesor-guagua.jpg)

Al cambiar la guía, el primer ensayo de la 35 superó el límite de dirección y el voladizo barría el borde del giro. Se adelantó la maniobra y se conservó la espera ante el paso. La prueba de la carrocería de 10,4 m compara su rectángulo con los segmentos próximos del bordillo alto cada 10 cm en ambos trayectos. En 60.956 comparaciones el margen menor fue de 11,2 cm. Con el paso ocupado, el margen mínimo delante de la barra fue de 76,75 cm en cuatro ensayos.

En el primer [ensayo mixto](../tools/profesor-bus.mjs) hubo un contacto en mojado y posteriormente un bloqueo recíproco cuando el coche confundió con un líder a la guagua detenida en Archivero. Se amplió la anticipación por el arco y se corrigió esa espera. Con 41 desfases de −20 a 20 s acabaron 984 encuentros de coche y guagua desde accesos distintos y 82 de dos guaguas de la 35. Las menores separaciones entre cajas fueron de 70,2 y 50,4 cm. No se midieron las esperas reales de la línea.

### Imagen, mapa y lluvia

Se comprobaron en Chrome 13 cámaras con día seco y lluvia nocturna en dos calidades, 52 vistas sin bloqueo. En cada planta de la glorieta se consultaron 29.693 puntos de calzada, 3.600 de carriles circulares, 1.225 de pintura, 515 por cada lado del bordillo, 2.880 del jardín y 2.103 de apoyo peatonal. La mayor discrepancia vertical fue de 19,99 mm en el paso. Se comprobó también la planta contigua de Profesor Reina. En el mapa se ampliaron los límites de dibujo y se reservó espacio para evitar que las etiquetas taparan el paso. Se leyeron los 19 intervalos circulares, los 19 trazos de cesión y las 18 marcas de Albahaca en ocho combinaciones de ancho y densidad de pantalla.

En la [prueba de lluvia](../tests/rainfall.test.ts) se muestrearon los dos sentidos de la GC-23 bajo Cronista Martín Moreno y los dos tableros superiores, con tres vientos. De 21.636 tercios de cristal examinados, 135 quedaron parcialmente cubiertos. La diferencia máxima respecto a 500 trayectorias por tercio en las muestras de contraste fue de 0,001 de la anchura del tercio. Se verificaron la inversión izquierda y derecha, una junta simulada, el solape de cubiertas y la boca de la GC-309 en oblicuo. Los dos limpiaparabrisas conservaron la fase y se comparó la recuperación de la película a 30 y 120 Hz. En Siete Palmas se repitieron las dos vistas de salpicaduras sobre Pintor Felo Monzón y los 32 casos de la pareja de peatones con dos guaguas en el semáforo.

En Electron en el Apple M2 Max, a 1.920 × 1.080 y con lluvia nocturna desde Albahaca, el menú tardó 1,261 y 0,846 s. La carga posterior tardó 13,324 y 4,149 s con perfil nuevo y reutilizado. Se observaron 789 intervalos por inicio, con máximos de 25,1 y 27 ms durante las muestras de conducción y ningún enlace de programa posterior al arranque. Son dos sesiones breves en el mismo equipo. No se vació la caché del controlador.

En la compilación local con la última revisión del cristal, Chrome arrancó y frenó dos veces en cada una de las salidas de Albahaca con lluvia nocturna y tráfico. Los informes registraron 18 y 16 m, sin calados ni incidencias. Se completaron también las seis sesiones de Edge, Firefox y WebKit desde Albahaca hacia la glorieta y desde Pintor Felo Monzón. Cada motor abrió el mapa, arrancó el coche y generó el informe. La prueba en Albahaca alcanzó de 22 a 23 km/h, y en Siete Palmas de 18 a 19 km/h. Ninguna de estas sesiones breves sustituye un recorrido completo por la ciudad.

### Repetición de los ensayos de Albahaca

Las dos últimas órdenes necesitan el servidor de desarrollo de JustDrive en el puerto 5173. Los recortes del IGN se verifican con sus huellas antes de la extracción.

```sh
.venv/bin/python geo/profesor_ring.py --check
.venv/bin/python geo/albahaca_norte.py --check
node --import tsx --test tests/profesor-ring.test.ts tests/rainfall.test.ts
node --import tsx tools/profesor-drive.mjs --full
node --import tsx tools/profesor-flow.mjs --full
node --import tsx tools/profesor-bus.mjs --full
node --import tsx tools/felo-phase.mjs
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --night --rain diegoPilarRingPlan diegoPilarRingWalk diegoPilarRingBus diegoPilarTaludPlan
```

## De la glorieta a Reina Mercedes

El 24 de diciembre de 2026 se reprodujeron las mediciones de [los dos pasos de Profesor Reina](palmas.md#recta-y-talud-de-profesor-reina) y de los accesos de la urbanización. El mapa a doce aumentos mostró 14 trazos bajo los árboles, 12 franjas junto al talud y las 12 bandas. Se probaron las nueve salidas de la zona a 390, 760, 761 y 1.360 píxeles de ancho con densidades de pantalla 1 y 2.

| Prueba | Resultado en el simulador |
| --- | --- |
| 50.208 muestras de los cuatro apoyos en el conjunto de recorridos de la plaza | La torsión máxima bajó de 42,83 a 2,86 mm frente al perfil de terreno sin corregir |
| 96 trayectos por el nuevo tramo en los dos sentidos, doce modelos, 14 y 21 km/h en seco y con 3 mm | Desviación máxima de 0,291 m, separación mínima de 0,570 m y carga mínima por rueda de 1.712 N redondeada |
| 42 marcas, dos sentidos, cuatro ruedas y doce coches | 4.032 comprobaciones de contacto con la pintura |
| 48 encuentros por paso con una fila en cada sentido | Al menos 0,902 y 0,878 m hasta las líneas, 4,094 y 5,085 m entre las envolventes del coche y el peatón, redondeados al milímetro |
| Vegetación y piedras en 4.514 celdas, seis sectores, orden directo e inverso | 92.934 triángulos en calidad alta y 8.432 en baja. Mismas sumas de control al dividir y reordenar |

En el conjunto de la zona se repitieron 1.344 recorridos con seis opciones de `pilar-drive` y 288 por los seis giros de Reina Mercedes. Estos recuentos incluyen los 96 trayectos del nuevo tramo en el primer conjunto. En 2.640 cruces de trayectorias sin peatones la menor separación entre vehículos fue de 0,341 m. En otros 2.640 con peatones los mínimos fueron de 0,997 m entre vehículos y 3,064 m respecto a personas.

### Las dos colas de la urbanización

Se ensayaron [dos turismos por STOP](../tools/mercedes-queues.mjs), con los dos pasos solicitados a la vez y el jugador interrumpiendo una salida durante 16 o 21 s. Una primera trayectoria programada mantenía la velocidad incluso al alcanzar a otro coche detenido en el paso siguiente. Se corrigió el conductor de prueba para que mantuviese distancia al volver a arrancar. Se conservaron los dos desfases de llegada de peatones. Con el desfase tardío un coche puede salir antes de la segunda solicitud.

Los cuatro turismos se detuvieron y despejaron el cruce en 1.536 casos de 31,7 a 49,6 s. Hubo 211 casos con deceleración adicional del jugador. La mínima separación fue de 0,282 m entre vehículos y 2,192 m frente a los peatones. Los dos pasos permanecieron ocupados a la vez durante al menos 5,3 s. El jugador sigue una guía con velocidad regulada en este ensayo.

### Dos vehículos de frente en Doctor Julio Barry

En [el ensayo de doble frenada](../tools/barry-flow.mjs) se añadieron dos turismos separados inicialmente 13 m en sentido contrario. El jugador utiliza el modelo físico, con tres turismos en el STOP, una guagua detrás y dos pasos activos. Las 960 pruebas en seco y 960 con lluvia terminaron con 3.840 frenadas del jugador, 5.760 paradas en el STOP y 1.920 reanudaciones de la guagua. Los márgenes mínimos entre la guagua y un turismo del tráfico fueron 0,377 y 0,382 m. Entre los dos turismos de frente fueron 1,985 y 1,339 m. El segundo pasó a menos de 6 m con ambos en movimiento en 928 y 956 casos. La trayectoria de la guagua se usa solo para la prueba.

### Agua y visibilidad en Siete Palmas

En [el paso 352988331](../tools/felo-phase.mjs) la primera guagua se mantuvo detenida al otro lado. Una persona cruzó y su acompañante esperó en la mediana. Con tráfico alto simulado, la segunda guagua permaneció parada los 30 s de rojo ensayados, arrancó en verde y dejó el paso libre antes de la siguiente fase peatonal. En 32 casos a 30 y 60 Hz en ambos carriles, en seco y mojado, la mínima separación entre persona y guagua fue de 2,07 m. Se usaron guías de ensayo y el programa de fases del simulador. Los horarios y las fases municipales reales quedan por contrastar.

En [la prueba del parabrisas](../tests/spray.test.ts) dos guaguas circulan a 8,9 m/s con 13,8 y 18,3 m de adelanto. El coche se desplaza 3,12 m en tres segundos. Con viento lateral sucesivo de +3,5, −6 y +2 m/s, la diferencia máxima respecto al cálculo a 120 Hz fue 0,0107 en la escala visual de 0 a 1 al comparar 30 y 60 Hz. Se comprobó el transporte de una emisión aislada frente a la solución analítica. La exposición en el lado izquierdo llegó a superar en 0,146 a la derecha y la derecha en 0,231 a la izquierda.

En la boca de la GC-309 se probaron 19.296 apoyos de rueda, con los doce coches en ambos sentidos, cada 10 cm. El cambio máximo de exposición del pavimento por muestra fue 0,0131 redondeado hacia arriba. La guagua de prueba aún produjo gotas en la entrada y dejó de emitir a 16 m dentro del túnel. Son comprobaciones del modelo y no mediciones de lluvia ni de agarre real.

Para repetir estas pruebas con los datos preparados se pueden usar los siguientes comandos.

```sh
.venv/bin/python geo/reina_recta.py --check
.venv/bin/python geo/reina_talud.py --check
.venv/bin/python geo/reina_sur.py --check
node --import tsx --test tests/reina-sur.test.ts tests/spray.test.ts
node --import tsx tools/pilar-drive.mjs --plaza
node --import tsx tools/mercedes-queues.mjs --full
node --import tsx tools/barry-flow.mjs --convoy --repeat --tandem --full
node --import tsx tools/felo-phase.mjs
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --night --low diegoPilarMercedesPlan diegoPilarTaludPlan
node tools/park-front.mjs --mall --rain sprayChange sprayGust
```

### Comprobación local de la recta y del talud

Pasaron 698 pruebas de Node, cuatro de Python, la compilación, la comparación de las extracciones de Profesor Reina y Reina Mercedes con los datos guardados y la reproducción del atlas para 4.074 estructuras. Vite mantiene el aviso de módulos de más de 500 kB. Los [42 recorridos a destinos municipales](recorridos.md) terminaron sin recolocaciones.

En Chrome se generaron 188 vistas de Hoya y 84 del frente comercial en cuatro condiciones, con día seco, lluvia diurna, noche seca en calidad baja y lluvia nocturna en alta. Se añadieron otras diez con lluvia nocturna en baja. En las 282 pruebas se cargaron las ventanas de 25 o 9 sectores sin bloqueo de cámara. En la escena con dos guaguas, la resta entre el depósito izquierdo y el derecho pasó de −0,2268 a +0,1444 en calidad alta. En seco o con el efecto desactivado en baja se mantuvo en cero.

La prueba de malla completa incluyó 105.499 puntos de firme, 1.224 muestras de pintura, 5.928 de neumático y 10.959 de apoyo de los pies. El mayor error fue de 18,15 mm redondeado hacia arriba. La primera prueba de calidad baja intentaba medir tramos cuyo sector propietario todavía no estaba cargado. Se repitió la comprobación en dos ventanas solapadas, sin modificar las tolerancias. Otras 6.368 comprobaciones de espacio frente a postes y troncos dieron un margen mínimo de 1,023 m redondeado al milímetro.

En la compilación local Edge, Firefox y WebKit generaron quince informes con lluvia nocturna desde las cuatro salidas y la avenida de Siete Palmas. En Chrome, tres recorridos adicionales con parada y reanudación en Hoya cubrieron 17, 52 y 54 m. Cada informe registró dos aceleraciones, dos frenadas y cero calados. Estos trayectos cortos no validan un examen.

En Electron a 1.920 × 1.080 en un Apple M2 Max, con calidad alta, lluvia nocturna y la salida **Ocho bandas junto al talud**, el menú tardó 0,962 s con un perfil temporal nuevo y 0,858 s al reutilizarlo. La carga de la calle duró 7,814 y 3,796 s respectivamente. Se registraron 795 y 785 intervalos con máximos de 26,6 y 28,4 ms. En ambas aperturas se enlazaron 54 programas gráficos, se usaron 52 y no se detectaron enlaces nuevos tras el arranque. La prueba llegó a 15 km/h y no vació la caché del controlador. Falta medir sesiones largas, otras cámaras y otras GPU.

### Mapa de la glorieta de Albahaca

Después de las pruebas de las cámaras se incorporó la [medición de la isleta](palmas.md#isleta-entre-profesor-reina-y-albahaca) al mapa y se repitieron la compilación, cuatro pruebas de Python y las 700 de Node. En ocho configuraciones del lienzo de Chrome se muestrearon las 19 discontinuas. Se desplazó la vista de prueba para incluir el arco norte en pantallas estrechas. Se revisó la posición de las franjas existentes y se mantuvo el trazado del grafo para la capa de cobertura y la navegación.

La [comprobación de la red](../tests/profesor-ring.test.ts) cerró el anillo con veinte segmentos, tres entradas y tres salidas. Se compararon 660 posiciones de la línea importada con el centro ajustado. La prueba se puede repetir con `.venv/bin/python geo/profesor_ring.py --check`, `node --import tsx --test tests/profesor-ring.test.ts` y `node tools/check-menu-map.mjs`, este último con Vite en marcha.

### Salida desde la urbanización

En la web de `4c3b49a` se probaron 19 salidas. En la **Recta desde la urbanización** la primera frenada a los 6 m dejó el coche libre de obstáculos. Al alargar el recorrido y arrancar por segunda vez sin tocar la dirección, se produjo un contacto con un turismo estacionado a los 32 m. El punto inicial estaba en la transición desde la curva de Reina Mercedes, con unos 2° de desvío hacia la fila.

El punto de salida se adelantó 2,2 m sobre la guía, hasta la recta. La [comprobación geométrica](../tests/reina-sur.test.ts) prolonga el rumbo inicial durante 41,84 m sin corrección. La separación mínima de las doce carrocerías respecto a los coches aparcados en 211 posiciones por modelo fue de 0,81 m. Esta distancia corresponde a posiciones estáticas. En marcha intervienen además la pendiente, el agarre y la suspensión.

La [prueba de conducción](../tools/streaming.mjs) utiliza el teclado en Chrome con tráfico alto, lluvia nocturna y la cámara del conductor. El coche se detiene, espera hasta el segundo 17 y vuelve a arrancar sin mover la dirección. El punto de frenado se toma del cuentakilómetros, redondeado a decenas de metros. Las distancias de la tabla proceden del informe final.

| Salida | Opción | Distancia local |
| --- | --- | ---: |
| Recta desde la urbanización | `--recta-down` | 50 m |
| Recta bajo los árboles | `--recta-up` | 19 m |
| Paso desde la glorieta | `--talud-up` | 19 m |
| Ocho bandas junto al talud | `--talud-down` | 28 m |

Se repitieron también el paso sur de Profesor Reina y los dos sentidos del paso de Virgen del Pilar, con 17, 52 y 54 m respectivamente. En los siete informes hubo dos frenadas, dos aceleraciones, cero calados y cero faltas registradas por el simulador. Se repitió la salida corregida en Edge, Firefox y WebKit hasta los 17 km/h indicados y se comprobaron de nuevo las ocho configuraciones del mapa. La compilación y las 701 pruebas de Node pasaron junto con las cuatro de Python.

Con `dist` servido en el puerto 5189 se puede repetir cada salida cambiando la opción de la segunda línea.

```sh
node tools/streaming.mjs http://127.0.0.1:5189/ \
  --recta-down --night --pilar-drive
```

## Los seis giros de Reina Mercedes

El 24 de diciembre de 2026 se comprobaron los [tres pasos](palmas.md#urbanización-residencial-reina-mercedes), los dos STOP y el ceda de la urbanización. Las tres salidas del menú se ensayaron con doce carrocerías. En el mapa a doce aumentos se localizaron las 21 franjas nuevas y los 16 trazos del paso sur de Profesor Reina con anchos de 390, 760, 761 y 1.360 píxeles y relaciones de píxeles de 1 y 2.

En las primeras vueltas el coche perdía la guía en la unión de dos segmentos cortos. Al salir por el sur, un vehículo largo llegó a tocar un estacionado. Se compartieron las tangentes en los enlaces, se abrió el giro cerrado y se reservó espacio para el morro en los dos giros junto a coches. Con una consigna de 1,60 m el margen del STOP sur llegó a 1,16 m. Se adelantó la frenada del conductor de prueba 20 cm, manteniendo el mínimo exigido de 1,17 m. La referencia de este ensayo es el nodo de control, distinto de la línea oblicua del paso.

| Prueba | Resultado |
| --- | --- |
| [Conducción](../tools/pilar-drive.mjs) con doce vehículos, 10 y 14 km/h, seco y 3 mm de agua | 288 recorridos, 192 con detención de al menos 1,5 s y arranque |
| Máxima separación del centro de la carrocería respecto a la guía | 0,828 m |
| Menor hueco junto a un estacionado y menor margen en el STOP | 0,401 m y 1,338 m |
| Carga mínima registrada en una rueda | 1.233 N |
| Torsión máxima en 17.304 muestras de apoyo | 45 mm con la superficie de referencia y 5,12 mm con la calzada local |
| [Tráfico sin otros coches en movimiento](../tests/mercedes.test.ts), ocho carrocerías por giro y firme | 96 salidas, máximo de 14,6 cm por intervalo a 30 Hz |
| Cruces con un peatón, cuatro sentidos de circulación y tres velocidades | 192 encuentros, 3,06 m de separación mínima y al menos 2,10 s de parada durante el cruce |

Se repitieron 1.344 recorridos de los seis grupos anteriores de Hoya. En el tramo de la plaza que pasa por 25534, entre las nuevas plazas ocupadas, quedaron al menos 57 cm de separación. En Hoya y Siete Palmas se completaron también 228 interrupciones de paso y 276 ensayos con una segunda llegada. Las pruebas individuales de giro no cubren todas las combinaciones de tráfico simultáneo.

El modelo de quince partes suma 27.379 triángulos en detalle y 3.305 en la distancia de prueba. Se contrastaron las cubiertas con el horizonte y el cálculo de luz. En la vista general se comprobaron 95.809 puntos de calzada, 1.172 de pintura, 5.738 de rodadura en los accesos, 2.240 sobre los giros dentro de la calzada detallada, 5.016 apoyos de vehículos y 9.273 de suelas. El mayor error en los giros fue de 16,18 mm. En 5.985 comprobaciones de paso junto a fachadas y obstáculos quedaron como mínimo 1,02 m hasta los obstáculos medidos.

### Tráfico simultáneo en los accesos de Reina Mercedes

En una primera serie de 400 encuentros, 46 bajaron de 12 cm de holgura entre los dos coches, algunos con solapamiento. En 25 el vehículo que giraba no alcanzó la salida en 36 s. La referencia genérica del cruce estaba después del lugar en el que se cortan las dos trayectorias. Se trasladó la decisión al inicio del giro y a los STOP. Al probar los pasos con un observador estacionario, este también retenía el tráfico desde lejos. Se limitó la reserva de vehículos detenidos al entorno de la incorporación.

El primer [ensayo con peatones](../tools/mercedes-flow.mjs) que cubría las cuatro aproximaciones de salida y las dos entradas mostró otra incidencia. En doce casos, al introducir un coche directamente en −25535, aparecía sobre el paso anterior con alguien cruzando. Se cambió el inicio a −25536 para que el vehículo recorra el acceso y pueda frenar. Se mantuvo la exigencia de al menos 48 cm de separación peatonal.

Se completaron 2.640 encuentros sin peatones y 2.640 con ellos. Las diez combinaciones de giro y sentido se repitieron con el segundo vehículo a 3, 6 y 9 m/s, 22 desfases de llegada de −4 a 6,5 s, ambos órdenes de actualización, en seco y mojado. Se exigió la llegada de los dos coches a sus salidas, el cumplimiento de los STOP cuando correspondía y, con peatones, que se completase el paso de la urbanización. El menor hueco entre vehículos fue de 0,341 m sin peatones y 1,079 m con ellos. La menor separación entre coche y peatón fue de 3,064 m. Los máximos de tiempo fueron 28,57 y 34,83 s. Siguen pendientes las colas simultáneas en los dos STOP y el bloqueo de la salida por el jugador.

### Doble frenada y tráfico de frente en Doctor Julio Barry

En la primera serie en seco, 65 de 960 encuentros incumplieron el margen de 15 cm de la guagua respecto al tráfico. El mínimo fue de 12,9 cm. Tras cambiar la posición dentro del carril y volver a medir las longitudes, el [barrido estático](../tools/check-barry.mjs) dejó 10,84 cm o más junto a los bordillos altos y 20,06 cm o más frente a la carrocería de referencia. Se repitieron los 1.920 viajes con una frenada y se hicieron otros 1.920 con un turismo de frente y dos frenadas, la segunda tras avanzar 3,75 m desde la primera parada.

| Dos frenadas y un coche de frente | Seco | Agua de 3 mm |
| --- | ---: | ---: |
| Viajes completados por el jugador y la guagua | 960 | 960 |
| Frenadas del jugador | 1.920 | 1.920 |
| Paradas cumplidas por los tres coches de la cola | 2.880 | 2.880 |
| Mayor distancia en la segunda frenada | 1,959 m | 2,480 m |
| Separación mínima entre guagua y jugador | 1,989 m | 1,977 m |
| Separación mínima entre guagua y otro turismo | 0,377 m | 0,382 m |
| Deceleración máxima de la guagua a 30 Hz | 2,304 m/s² | 1,678 m/s² |

Son [ensayos programados](../tools/barry-flow.mjs) con peatones en los dos pasos. Las distancias se refieren a los contornos simulados. Falta contrastar el barrido, la respuesta de los neumáticos y el cabeceo con vehículos reales.

### Dos peatones y la estela de una guagua en Siete Palmas

Se ensayaron cuatro itinerarios, dos orientaciones, dos momentos de arranque de la guagua y frecuencias de 30 y 60 Hz. En las [32 pruebas](../tests/refuge.test.ts), la pareja llegó a la segunda calzada con un desfase máximo de 0,217 s y esperó al menos 3,36 s con la guagua en movimiento. Quedaron como mínimo 1,437 m entre peatón y guagua y 0,393 m entre los contornos de las dos personas.

![Dos personas esperan ante un coche que pasa junto a la guagua de prueba](media/felo-pareja.jpg)

El segundo recorrido lateral descubrió una diferencia de 26,42 mm sobre un bordillo y un hueco de hasta 24,21 cm en la mediana. Se corrigieron el remate de las esquinas de Fariñós y la junta oblicua de los paños de la mediana. Al repetir las 58.914 muestras por configuración, la mayor diferencia entre el apoyo y el triángulo fue de 22,79 mm en los pasos y 15,56 mm en los refugios.

En la [prueba del cristal](../tests/water.test.ts) la exposición lateral tras tres segundos fue de 0,3201 a 30 Hz y 0,3202 a 120 Hz. Una racha desplazó la nube a un lado. En Chrome se siguió a la guagua de ensayo a 8,9 m/s durante 49 fotogramas a 24 Hz, con y sin barrido. Con lluvia, a 12,8 m entre centros el máximo de la intensidad del depósito fue 0,999. A 29 m fue cero. Las dos distancias son condiciones de ensayo. El modelo visual carece de calibración fotométrica.

### Comprobaciones de la compilación local

Se completaron 136 vistas de Hoya y 76 de Siete Palmas con Chrome. Se usaron día seco, lluvia diurna, noche seca en calidad baja y lluvia nocturna en alta. No se detectaron cámaras bloqueadas. Firefox, Edge y WebKit generaron doce informes de conducción con lluvia nocturna en Felo y en las tres salidas nuevas. La compilación local en Chrome registró dos aceleraciones, dos frenadas y cero faltas en cada una de las salidas de Profesor Reina y los dos sentidos de Virgen del Pilar. Las distancias finales fueron 17, 52 y 54 m respectivamente.

Pasaron la compilación de la web, 689 pruebas de Node, cuatro de Python, la comparación de las dos extracciones de Profesor Reina, la reproducción del atlas para 4.074 estructuras y las comprobaciones de formato. Vite mantiene el aviso por tamaño de los módulos. Se completaron 42 trayectos a los destinos de los 21 municipios en seco y mojado, sin recolocaciones.

En Electron a 1.920 × 1.080 en el Apple M2 Max, el menú apareció en 0,958 s con un perfil nuevo y 0,831 s al reutilizarlo. La carga desde **Profesor Reina · Bandas de Reina Mercedes** con lluvia nocturna tardó 10,818 y 3,736 s. En los dos recorridos breves se midieron 794 y 809 intervalos entre imágenes. Los máximos fueron 25,3 y 26,6 ms. En ambos se enlazaron 55 programas antes de iniciar la marcha y se usaron 53. Ninguno se enlazó después de la salida. Queda por provocar el primer uso de los otros dos y repetir las mediciones en recorridos largos y con equipos distintos. Un perfil nuevo no garantiza que la caché del controlador esté vacía.

Para repetir las comprobaciones específicas con los archivos de origen preparados y el servidor local de desarrollo en marcha se pueden usar estos comandos.

```sh
.venv/bin/python geo/mercedes.py --check
.venv/bin/python geo/reina_sur.py --check
node --import tsx tools/skylight.mjs --check
node --import tsx --test tests/mercedes.test.ts tests/refuge.test.ts tests/water.test.ts
node --import tsx tools/pilar-drive.mjs --mercedes
node --import tsx tools/mercedes-flow.mjs --full
node --import tsx tools/mercedes-flow.mjs --full --walk
node --import tsx tools/check-barry.mjs
node --import tsx tools/barry-flow.mjs --convoy --repeat --opposing --full
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --night --rain diegoPilarMercedesPlan diegoPilarMercedesCab diegoPilarMercedesNorte diegoPilarMercedesSur
node tools/park-front.mjs --mall --rain sprayCab sprayBlade sprayFar coachPairWait coachPairClear zebra0 zebra1 zebra4 zebra5
node tools/streaming.mjs http://127.0.0.1:5173/ --reina-zebra --night --pilar-drive
node tools/benchmark-desktop.mjs --mercedes-bands --night --trace-startup --trace-frames --trace-programs
```

## Guagua detrás del jugador en Doctor Julio Barry

El 23 de diciembre de 2026 se ejecutó el [ensayo combinado](../tools/barry-convoy.mjs) con la transmisión y las ruedas del jugador a 120 Hz, una guagua que sigue su trayectoria, tres coches en la cola del STOP y los peatones de ambos pasos a 30 Hz. La guía de la guagua solo se usa para la prueba. Se ensayaron los doce coches, dos sentidos, cinco demoras de salida, dos puntos de frenada y cuatro combinaciones de giro. El conductor automático frena a fondo, permanece doce segundos parado y vuelve a arrancar.

El primer barrido produjo una caída de velocidad equivalente a 29,00 m/s² en un intervalo. Se refinó la distancia de contacto y se dejó espacio para terminar de frenar dentro de la separación objetivo. En una segunda prueba fallaron ocho de 64 encuentros con lluvia. Un coche que giraba dejó solo 13,94 cm junto a la guagua. La [reserva ampliada de la curva](ingenieria.md#guaguas-en-cola-y-visibilidad-en-los-pasos) cubre ahora la aproximación anterior a −228912.

| Ensayo final | Seco | Agua de 3 mm |
| --- | ---: | ---: |
| Viajes terminados por ambos vehículos | 960 | 960 |
| Salidas de la cola tras respetar el STOP | 2.880 | 2.880 |
| Intervenciones del ABS del jugador, una por frenada | 864 | 960 |
| Distancia máxima de frenado del jugador en planta | 2,472 m | 3,099 m |
| Separación mínima entre guagua y jugador | 1,906 m | 1,906 m |
| Separación mínima entre guagua y otro turismo en circulación | 0,817 m | 0,728 m |
| Deceleración máxima de la guagua entre muestras | 2,370 m/s² | 1,654 m/s² |
| Mayor tiempo con ambos vehículos parados a la vez | 10,20 s | 9,93 s |

Las guaguas volvieron a arrancar en los 1.920 casos. En [Albahaca](../tests/bus-ride.test.ts) se repitió la llegada a una cola inmóvil con cinco posiciones intermedias, en ambos sentidos, con dos estados del firme y a 30 y 120 Hz. En las 40 pruebas la separación final entre carrocerías quedó entre 2,0995 y 2,1027 m. El máximo de deceleración fue 1,844 m/s². En los recorridos de tráfico habitual se registraron 160 visitas en seco y 160 con lluvia, sin contactos ni bloqueos. Terminaron 718 y 717 cruces peatonales, respectivamente.

### Dos guaguas y un giro en el refugio de Felo

En los [cuatro cruces de prueba](../tests/refuge.test.ts) se cambiaron el lado de llegada, el orden de las dos guaguas y la frecuencia de simulación. En 32 casos el peatón comprobó las dos visuales. La separación mínima de las guaguas fue de 3,11 m respecto a la persona. En otros 32, una bicicleta pasó por la mediana y un turismo giró al reanudarse la marcha. Las separaciones mínimas fueron de 1,076 y 0,520 m. Son trayectorias de ensayo. No se ha añadido un carril ciclista en el refugio.

![Espera detrás de una guagua durante el ensayo en Siete Palmas](media/felo-zaga.jpg)

Entre Siete Palmas y Hoya se repitieron 192 interrupciones simples y 240 dobles, 48 de ellas en la mediana. En el ensayo del [agua en las ruedas](../tests/water.test.ts) sobrevivieron 38 partículas con posiciones idénticas tras integrar 80 ms en un intervalo o en ocho. En Chrome, a 8,9 m/s, las dos vistas con lluvia terminaron con 112 y 118 partículas después de 19 imágenes. En seco terminaron con cero.

![Guagua de prueba bajo la lluvia con la rejilla y el letrero traseros](media/felo-estela.jpg)

### El paso sur y el mapa de Hoya

El [paso 480987896](palmas.md#paso-sur-de-profesor-reina) eleva a dieciséis el número de rebajes de este conjunto. En 48 encuentros con dos vehículos a velocidades iniciales de 3,2, 4,2 y 5,1 m/s, en seco y con lluvia, ambos sentidos se detuvieron y volvieron a salir. Los mínimos fueron 3,716 m de separación al peatón y 0,656 m de margen antes de la línea.

En la curva se detectaron una torsión de 20,49 mm con la superficie de referencia y, en un primer ajuste, un hueco de 43,46 cm junto a un coche estacionado. Se revisó la geometría y se movió ese coche. En las 32.808 muestras de apoyo de la plaza, la torsión máxima con el perfil local fue de 2,86 mm. De los 240 recorridos, 96 cubrieron los tramos 25535 a 25543 en ambos sentidos con consignas de 14 y 21 km/h. El mínimo junto a los coches aparcados en esos 96 recorridos fue de 57 cm. También se completaron 288 recorridos en Barry con los doce coches.

En cada vista de control de la malla se compararon 86.176 puntos de calzada, 1.058 trazos, 3.648 muestras de rueda y 6.744 de suela. Los máximos de diferencia de altura fueron 17,95, 0,49, 17,18 y 17,98 mm, respectivamente. Chrome completó 152 vistas sin bloqueo de cámara, con luz diurna, lluvia diurna, noche seca en baja y lluvia nocturna. Las nueve pruebas cortas de Felo y las dos salidas de Profesor Reina en Edge, Firefox y WebKit generaron informe. Se completaron además 42 trayectos insulares a los 21 destinos sin recolocaciones.

En el primer [ensayo del mapa ampliado](../tools/check-menu-map.mjs) el rótulo de la salida ocultaba parte de la pintura. Se reservó espacio para los ocho pasos. En 390, 760, 761 y 1.360 píxeles de ancho y densidades de uno y dos píxeles físicos por píxel CSS, se detectaron las catorce franjas y los dos fragmentos, con el hueco libre. Las muestras se tomaron fuera del punto que marca el control. El dibujo de la isla completa necesitó seis o siete lecturas de las dimensiones del lienzo. El error al mantener el punto de zoom por debajo del cursor fue inferior a 0,000001 m.

### Apertura del mapa y uso de programas en Electron

En un Apple M2 Max se instrumentó temporalmente el menú para separar la construcción de la red, el mapa y la vista del coche. Desde la creación de la red hasta que quedó listo el mapa, el tiempo pasó de 711 y 722 ms a 43 y 41 ms al [reutilizar las coordenadas del centro](ingenieria.md#mediciones-del-menú-y-de-webgl). En esas dos parejas de aperturas de Diego, los tiempos completos hasta habilitar el inicio pasaron de 2,875 y 2,509 s a 0,896 y 0,815 s.

Se probó después la compilación local ordinaria a 1.920 × 1.080 con lluvia nocturna. Cada pareja usa primero un perfil nuevo y luego el mismo perfil.

| Medición | Diego Betancor Suárez | Profesor Reina, bandas |
| --- | ---: | ---: |
| Menú | 0,852 y 0,834 s | 0,832 y 0,820 s |
| Preparación de la calle | 3,149 y 3,165 s | 4,719 y 3,658 s |
| Programas enlazados y usados por inicio | 52 y 50 | 53 y 51 |
| Enlaces durante la marcha | 0 | 0 |
| Intervalos de presentación en ambos inicios | 1.650 | 1.399 |
| Intervalo máximo | 33,3 ms | 35,3 ms |

Se comprobó la continuidad del registro antes y después de conducir. En las dos calles quedaron sin usar un programa de material básico con mapa y niebla y otro de material personalizado, ambos de doble cara. Se mantuvieron para otras cámaras y condiciones. La medición abarca recorridos cortos, con los observadores activos y sin aislar la caché del controlador.

### Cómo repetir la revisión

Con los datos locales de [ingeniería](ingenieria.md), las ortofotos de [Profesor Reina](../geo/north.json) en la caché y el servidor de desarrollo abierto en 127.0.0.1, ejecutar desde la raíz.

```sh
.venv/bin/python geo/reina_sur.py --check
npm run build
npm test
node --import tsx tools/barry-flow.mjs --convoy --full
node --import tsx tools/pilar-drive.mjs --plaza
node --import tsx tools/pilar-drive.mjs --barry
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/check-menu-map.mjs
node tools/park-front.mjs --saramago --rain diegoPilarSurPlan diegoPilarSurHigh diegoPilarSurNear diegoPilarSurWalk diegoPilarSurBands diegoPilarSurCab
node tools/park-front.mjs --mall --rain coachTail coachLook sprayPass sprayWheel
node tools/benchmark-desktop.mjs --pilar-south --night --trace-startup --trace-frames --trace-programs --trace-menu
node tools/benchmark-desktop.mjs --reina-bands --night --trace-startup --trace-frames --trace-programs
```

## Frenada a la salida de Doctor Julio Barry

El 23 de diciembre de 2026 se reprodujeron dos maniobras entre Virgen del Pilar y la plaza con doce coches, dos direcciones, cinco momentos de salida, dos puntos de frenada y cuatro combinaciones de giro en una cola de tres coches. Los peatones estaban activos. El conductor automático del [ensayo](../tools/barry-brake.mjs) frena a fondo a 2,4 o 6,2 m del inicio del tramo de salida, espera tres segundos detenido y vuelve a arrancar. La consigna es de 4,65 o 5,7 m/s según la posición de frenada. Se utiliza el [coche con transmisión, suspensión y neumáticos a 120 Hz](ingenieria.md#segunda-llegada-al-paso-y-vehículos-largos).

| Medición del simulador | Seco | Agua de 3 mm |
| --- | ---: | ---: |
| Frenadas con posterior arranque y recorrido completo | 960 | 960 |
| Paradas ante la barra y salidas de la cola | 2.880 | 2.880 |
| Frenadas en las que intervino el ABS | 864 | 960 |
| Distancia máxima en planta desde la orden hasta bajar de 0,03 m/s | 2,472 m | 3,099 m |
| Carga delantera máxima durante la frenada | 84,0 % | 75,5 % |
| Cabeceo absoluto máximo | 0,01894 rad | 0,01278 rad |
| Hueco mínimo entre el jugador y un coche de la cola | 0,348 m | 0,460 m |
| Hueco mínimo entre el jugador y un peatón | 4,391 m | 4,392 m |

Las separaciones se midieron a 30 Hz. Los máximos de cada fila pueden proceder de coches distintos. Son resultados de un controlador en dos curvas y con velocidades bajas. La medición no incluye el tiempo de reacción de un conductor real.

### Guagua en la curva y en el paso de Siete Palmas

En la primera serie seca de 768 encuentros con una guagua fallaron 50. En la aproximación desde la plaza, el giro hacia el sur dejaba menos de 15 cm entre vehículos. Se observó un hueco de 2,2 cm. Tras cambiar la espera en el STOP se completaron 768 casos en seco y 768 con lluvia, con un mínimo de 66,7 cm entre guagua y coche en ambos grupos. Hubo 4.608 paradas ante la barra y otras tantas salidas. Se usó un vehículo largo con recorrido prescrito en lugar del coche del jugador. La circulación simultánea de los dos queda pendiente. El [ensayo](../tools/barry-flow.mjs) no da de alta una línea en el barrio.

En Pintor Felo Monzón se reprodujeron una aproximación, una comprobación con el carril de al lado libre, una espera con un coche que pasa y la reanudación. La persona y el turismo mantuvieron al menos 1,46 m en el recorrido hasta la última captura. La [prueba del parabrisas](../tests/coach-glass.test.ts) comprueba las dos articulaciones de cada escobilla y su posición durante 600 muestras. En las vistas lluviosas se midió un desplazamiento horizontal de 16 cm entre los extremos observados en seis fotogramas. En las dos condiciones secas las escobillas permanecieron aparcadas.

![Visibilidad desde el paso de Felo Monzón con una guagua de ensayo bajo la lluvia](media/felo-escobillas.jpg)

### Dos interrupciones y el acceso al parque

* En un primer ensayo una persona tardó más de 20 s en completar un solo paso después de volver a arrancar. Al corregir el ritmo todavía quedaban 23,2 cm de separación en la peor segunda llegada. Con la pisada acortada, se completaron las [228 secuencias de doble interrupción](../tests/crossing-restart.test.ts), 114 con cambio de sentido del segundo vehículo y 48 en la mediana. Se obtuvieron 55,1 y 55,0 cm de separación mínima para la primera y la segunda llegada. El desplazamiento entre muestras de una misma suela apoyada fue inferior a 0,001 mm sobre el plano inclinado del ensayo.
* Las 180 pruebas con una sola llegada se repitieron con el nuevo movimiento de descanso. De 29.288 muestras de espera, en 20.558 ya se había recogido el pie atrasado. El hueco mínimo entre las envolventes siguió siendo de 51,5 cm.
* En las [dos aceras de la plaza](palmas.md#la-zona-de-juegos-y-las-aceras-de-barranco-la-ballena) se probaron 181 estaciones por camino y cinco posiciones transversales en cada estación. La discrepancia máxima respecto a la malla pasó de 37,02 a 9,02 mm tras ajustar el relleno a la pendiente de cada rebaje. La comparación se hace con los triángulos del simulador. Faltan cotas de campo.
* Al repetir las pruebas anteriores se completaron 768 llegadas triples, 768 colas, 3.328 secuencias con el jugador siguiendo una trayectoria prescrita y 3.328 más con peatones. Se repitieron también los seis grupos de `pilar-drive.mjs`, con 1.344 recorridos en total.
* Se inspeccionaron 116 vistas en Chrome, 18 en Hoya y 11 en Siete Palmas para cada condición. Se utilizaron día seco, día con lluvia, noche seca en calidad baja y noche con lluvia. Hubo nueve informes de conducción libre en Edge, WebKit y Firefox, desde la plaza, Barry y Felo Monzón. Tras incorporar el ensayo de restauración del destino HDR, pasaron 673 pruebas de Node y cuatro de Python. La compilación muestra el aviso de Vite por tamaño de los módulos.

### Preparación de la calle en Diego Betancor Suárez

En un Apple M2 Max a 1.920 × 1.080 se comparó la misma salida de noche con lluvia, con un perfil temporal de Electron por versión. En la primera ejecución se acumularon 7,426 s en llamadas lentas a `getProgramInfoLog`. Una sola de ellas coincidió con 2,885 s de espera al abrir la cabina. Tras [adelantar el enlace de los materiales](ingenieria.md#preparación-de-materiales-de-la-cabina-y-del-firme), el envío inicial de los programas ocupó 28 y 29 ms.

| Medición | Antes | Con envío anticipado |
| --- | ---: | ---: |
| Apertura del menú con perfil nuevo | 2,721 s | 6,562 s |
| Preparación de la calle con perfil nuevo | 10,393 s | 3,723 s |
| Preparación de la calle en la segunda apertura | 3,688 s | 3,412 s |
| Enlaces de programas por arranque | 50 | 52 |
| Enlaces adicionales durante la conducción | Sin verificar | Sin verificar |
| Mayor intervalo de presentación en las dos aperturas | 26,0 ms | 34,9 ms |

En esta comparación inicial, al terminar el registro del arranque también se desconectaba el observador de enlaces. Se retiran los dos ceros de la fila de conducción. La [medición posterior](#apertura-del-mapa-y-uso-de-programas-en-electron) comprueba que el observador permanece instalado.

Se observaron 1.542 intervalos antes y 1.493 después, con una velocidad máxima de 23 km/h. Ninguno superó 50 ms. El menú tardó más en el primer inicio de la segunda serie. Las cachés de controladores pueden reutilizar programas entre perfiles y la duración de cada serie es breve. Estas cifras no permiten atribuir al cambio toda la reducción observada ni predecir la fluidez en equipos modestos. Se reproduce con `node tools/benchmark-desktop.mjs --pilar-south --night --trace-startup --trace-frames --trace-programs` tras compilar.

### Repetición de los ensayos de la plaza

Con los datos locales de [ingeniería](ingenieria.md), ejecutar desde la raíz. Las vistas requieren el servidor de desarrollo abierto en 127.0.0.1 y los recortes geográficos requieren los tres vuelos registrados en `geo/north.json`.

```sh
npm run build
npm test
.venv/bin/python -m unittest discover geo
.venv/bin/python geo/plaza_play.py --check
.venv/bin/python geo/barry.py --check
node --import tsx tools/barry-flow.mjs --brake --full
node --import tsx tools/barry-flow.mjs --coach --full
node --import tsx tools/pilar-drive.mjs --barry
node tools/park-front.mjs --mall --rain coachBlind coachLook coachWait coachClear
node tools/park-front.mjs --saramago diegoPilarPlazaPlan diegoPilarPlazaPost diegoPilarPlazaPostBox diegoPilarPlazaPlay diegoPilarPlazaPlayHigh
```

## Espera peatonal en Hoya y Siete Palmas

El 23 de diciembre de 2026 se introdujo un turismo a 13 m del eje de marcha del peatón, a 7 m/s, cuando la persona ya había recorrido el 21 % de la primera calzada. Antes del cambio se solapaban los rectángulos del peatón y el coche tanto en Virgen del Pilar como en Pintor Felo Monzón.

El [ensayo de interrupciones](../tests/crossing-motion.test.ts) cubre los siete pasos de Hoya y las dos calzadas de los cuatro pares de pasos del frente comercial. En cada uno se prueban dos sentidos de llegada del obstáculo, tres tipos de vehículo y dos secuencias. Una pasa de largo a 7 m/s a 30 Hz. La otra llega a 5,8 m/s, se queda sobre el paso durante 2,1 s y vuelve a moverse, a 60 Hz. Se impide que comience un nuevo cruce con luz favorable durante la interrupción. Las guaguas se introducen como obstáculos de prueba y no representan recorridos de una línea.

* Las 180 secuencias terminaron sin retroceso del peatón ni pérdida de la reserva. Se comprobaron 29.102 posiciones de espera con ambos pies apoyados. En dos casos se conservó el doble apoyo que ya existía. La mayor pausa fue de 5,32 s.
* El menor hueco entre el cuadrado de 58 cm del peatón y la carrocería fue de 51,5 cm. La prueba no representa el volumen barrido por cada dedo o zapato. No garantiza una reacción suficiente si el coche aparece encima de la persona.
* En las [dos direcciones de los siete pasos de Hoya](../tests/street-gait.test.ts) se inspeccionaron 6.648 posiciones, 7.078 pares de apoyos consecutivos y 1.416 contactos en los rebajes. La máxima deriva de la suela apoyada fue inferior a 0,001 mm respecto a su estación en la escena. La diferencia respecto a los triángulos visibles se mide por separado.

![Interrupción de la marcha en la prueba de lluvia de Virgen del Pilar](media/pilar-espera.jpg)

### Colas con el jugador y peatones

En [Doctor Julio Barry](../tools/barry-flow.mjs), la primera prueba conjunta falló en 16 de los 1.664 casos secos. En un giro desde el STOP la separación con el jugador bajó a 10,2 cm. El primer coche de la cola trataba al jugador como estacionado justo antes de que este reanudara la marcha al terminar el cruce peatonal.

Tras [corregir la anticipación](ingenieria.md#interrupción-de-un-cruce-y-contacto-en-los-rebajes), con `--shared --full` se completaron 3.328 encuentros de tres coches en la bajada, el jugador y peatones de ambos pasos. El jugador sigue un recorrido prescrito y frena en función de la solicitud del paso. El ensayo usa velocidades y cajas orientadas a 30 Hz. La dinámica de neumáticos se comprueba por separado.

| Resultado | Seco | Con agua |
|---|---:|---:|
| Casos con peatón andando, jugador en marcha y cola presente | 1.664 | 1.664 |
| Casos con el jugador detenido a menos de 8 m del peatón en marcha | 312 | 312 |
| Paradas en el STOP y salidas completadas | 4.992 | 4.992 |
| Hueco mínimo entre jugador y tráfico | 0,664 m | 0,666 m |
| Hueco mínimo entre jugador y peatón | 4,629 m | 4,629 m |
| Hueco mínimo entre los tres coches de la cola | 2,017 m | 2,018 m |
| Duración máxima | 54,60 s | 55,03 s |

También se completaron 768 llegadas triples, 768 colas con y sin peatones y las 3.328 colas con jugador sin peatones del ensayo anterior. En la [salida del aparcamiento](../tools/plaza-flow.mjs) apareció un bloqueo al detenerse un vehículo a mitad del paso del jardín. Tras adelantar la frenada en la curva pasaron 192 incorporaciones y 216 colas sin agotar el tiempo.

### Ruedas sobre los rebajes de Hoya

El [ensayo de eje delantero](../tools/pilar-ramps.mjs) usa punto muerto, sin tráfico ni personas. Para cada recorrido se repite el cálculo anulando la altura, las pendientes y la baldosa del rebaje, con la misma rasante general. Se ensayan los doce modelos, dos ángulos de aproximación de ±0,16 rad, catorce rebajes y 0 o 3 mm de agua. La profundidad se refiere al desplazamiento del centro del eje en la dirección de entrada desde el labio.

| Entrada y profundidad | Pares a 120 Hz | Pérdida de velocidad frente al control | Carga mínima por rueda | Cambio máximo de cota en un paso de cálculo |
|---|---:|---:|---:|---:|
| 2,30 m/s hasta 0,88 m | 672 | 0,272–0,662 m/s | 1.677 N | 3,31 mm |
| 2,86 m/s hasta 1,50 m | 672 | 0,270–0,584 m/s | 1.575 N | 4,07 mm |

En cada par hubo al menos siete muestras de apoyo parcial en cada rueda delantera y una fase con una ya sobre baldosa y la otra todavía sobre calzada. El máximo absoluto de cabeceo de suspensión fue 0,0745 rad y el de balanceo, 0,0173 rad. Un ensayo adicional en el paso oeste, con el primer coche a 2,30 m/s y objetivo de 1,50 m, detectó retroceso. En el modelo con rebaje, al cabo de 2 s el coche se movía a −0,52 m/s. En el control alcanzó el objetivo a 0,99 m/s. Se conserva este caso en la prueba.

De los 4.563 segmentos de bordillo originales, 183 quedaban por debajo de 72 mm y algunos seguían por el dorso de la isleta. Tras acotar los frentes se verifican [169 segmentos rebajados](../tests/pilar-ramps.test.ts), cada uno en una sola rampa. Los demás conservan la colisión rígida. Se completaron además 864 recorridos por Barry, Profesor Reina, la plaza y Pablo Rada, 432 pares de frenadas en el paso oeste y 42 viajes a destinos de los 21 municipios sin recolocar el coche.

### Verificación visual de los pasos

En la primera comprobación del apoyo de las ruedas, la superficie de la acera junto al buzón sobresalía hasta 20,75 mm por encima de la rampa. Se retrasó el borde del relleno y se enlazó el perfil de las ruedas con la superficie superior. Se mantuvo la tolerancia de 20 mm. Sobre [3.192 posiciones entre 19 y 159 cm de profundidad](../tools/check-pilar.mjs), el máximo final fue de 17,18 mm. En las 5.901 posiciones de las suelas se midieron hasta 17,88 mm.

Se completaron 76 vistas en Chrome, doce de Hoya y siete de Siete Palmas en cada condición. Se probó de día, con lluvia diurna, de noche en calidad baja y con lluvia nocturna. En cada grupo se comprobó la pausa desde dos cámaras y la continuación de la marcha en ambos barrios. En Siete Palmas se repitieron 13.992 comprobaciones de cota en los pasos y 5.646 en los refugios por condición. Las diferencias máximas fueron de 22,79 mm y 13,03 mm. No se detectaron huecos en las zonas inspeccionadas.

![Prueba nocturna de una espera en Pintor Felo Monzón con lluvia](media/felo-espera-noche.jpg)

### Navegadores y aplicación local

Las dos salidas de Barry y Virgen del Pilar con lluvia nocturna generaron seis informes entre Edge, Firefox y WebKit. En Electron local, con un Apple M2 Max, imagen de 1.920 × 1.080 y hora simulada de las 22:38, preparar la conducción en los portales llevó 3,812 s con perfil nuevo y 3,668 s al reutilizarlo. Se midieron 605 y 606 intervalos de presentación, con máximos de 43,3 y 43,2 ms. El coche llegó a 18 y 17 km/h respectivamente y pasó buena parte de la prueba parado. Son dos sesiones breves. Las cifras no predicen el rendimiento con otra GPU ni el de una conducción larga.

La compilación local generó el módulo principal de 926,01 kB, 354,37 kB con gzip. Vite mantiene el aviso por tamaño. Pasaron 667 pruebas de Node, cuatro de Python, la comprobación geográfica de Barry, formato, Ruff y `git diff --check`. Los instaladores se mantienen en la versión publicada 0.3.0.

## Cruce de Doctor Julio Barry y refugios de Siete Palmas

El 23 de diciembre de 2026 se reprodujeron las [mediciones de los pasos, el STOP y la pista](palmas.md#cruce-de-doctor-julio-barry-rodríguez). El primer ensayo en la bajada de Doctor Julio Barry perdió el seguimiento tras 21 m y registró 5,64 m de error. Se unificó la guía de los tramos −57015 y −57014 y se ajustó el muestreo del terreno en las dos entradas.

### Conducción y encuentros

El [ensayo de conducción](../tools/pilar-drive.mjs) compara 19.488 posiciones por superficie con los doce modelos. Se usa el mismo trazado para el perfil estándar y el nuevo perfil local. La pendiente transversal máxima aumentó. Queda por contrastar el peralte en la calle.

| Máximo absoluto | Referencia | Perfil local |
|---|---:|---:|
| Torsión en los cuatro apoyos | 12,82 mm | 4,50 mm |
| Pendiente longitudinal | 10,32 % | 9,11 % |
| Pendiente transversal | 3,06 % | 3,80 % |
| Cambio de pendiente por metro, estimado cada 25 cm | 0,02618 | 0,01012 |

Se completaron 288 recorridos a 120 Hz, con seis giros, doce vehículos, consignas de 14 y 21 km/h en la aproximación y 0 o 3 mm de agua. El conductor automático se desvía como máximo 0,541 m de la guía. Se midieron un mínimo de 1.200 N por rueda, redondeado al newton, y 0,460 m hasta los coches estacionados. En las 96 aproximaciones desde la cuesta se detuvo con al menos 1,312 m de margen a la línea. No se detectaron contactos con el bordillo.

En la primera serie de [encuentros de tres vehículos](../tools/barry-flow.mjs) fallaron 12 de 48 casos en seco. La separación mínima entre carrocerías fue de 6,3 cm y hubo esperas que agotaron los 50 s del ensayo. El giro a la izquierda desde la plaza ahora espera a que se despeje la salida hacia la cuesta. Al repetir la prueba a 30 Hz con ocho combinaciones de giros, ocho asignaciones de vehículo, tres distancias iniciales, con y sin peatones y en dos estados del firme, se completaron 768 casos y salieron los 2.304 coches. Los 768 que bajaban se detuvieron al menos 1,5 s. El margen mínimo al STOP fue de 0,577 m. Las separaciones mínimas fueron de 0,781 m entre coches en marcha, 0,487 m a los aparcados y 1,210 m a los peatones. El último grupo tardó como máximo 23,97 s en despejar la zona. Se fijaron los movimientos de cada grupo y la posición del observador.

### Colas en la bajada y paso del jugador

Se añadieron dos modos al [ensayo de tráfico de Barry](../tools/barry-flow.mjs). Con `--queue --full` entran tres coches seguidos en la bajada. Cambian los modelos, la distancia al paso, la separación inicial, los giros, la presencia de peatones y el estado del firme. En 768 grupos, los 2.304 coches se detuvieron ante la barra y salieron. La menor separación entre ellos fue de 2,017 m. El grupo más lento tardó 40,6 s.

Con `--moving --full` se prescribe el avance de la carrocería del jugador por la curva en ambos sentidos, sin peatones. Se comparan los rectángulos orientados de cada vehículo a 30 Hz. En la primera serie, 18 de 1.024 casos bajaron del margen de prueba de 15 cm. Al prolongar uno de ellos, un coche que salía del STOP hacia los portales llegó a solaparse con el jugador. El cálculo original proyectaba la velocidad actual sobre la tangente de la calle. Se incorporaron la aceleración al reanudar la marcha, el tiempo para despejar el carril y la curvatura de la aproximación sur.

La prueba final abarca cinco velocidades de paso de 2,6 a 5,7 m/s y salidas del jugador con retrasos de 0 a 20 s. En los 3.328 casos, los 9.984 conductores de la cuesta hicieron su parada y completaron el giro. La separación mínima respecto al jugador fue de 0,664 m en seco y 0,666 m en mojado. Ningún grupo superó 52,2 s. Son trayectorias programadas y comparaciones discretas. Queda por probar la coincidencia del jugador en movimiento con los peatones y la guagua.

### Apoyo de los pies y geometría visible

En las [pruebas de animación](../tests/street-gait.test.ts) de Siete Palmas se siguieron los cuatro itinerarios comerciales en ambos sentidos, con tres tramos por viaje. Se registraron 13.896 posturas a 60 Hz, 416 muestras de espera en refugio y 15.612 comparaciones consecutivas de la misma suela en apoyo. El cambio máximo de orientación por muestra fue de 0,332° redondeando hacia arriba. En seis pasos de Hoya se comprobaron 5.384 posturas, 5.734 comparaciones de apoyo y 1.218 apoyos en rampas. El desplazamiento entre muestras de una suela fija fue inferior a 0,01 mm en el modelo de animación.

La primera [comparación con los triángulos del frente comercial](../tools/check-refuge.mjs) detectó hasta 23,75 cm de diferencia en el refugio. Se cerraron juntas entre las calzadas y se ajustó la transición de Fariñós. En cada condición se midieron 13.992 posiciones en las cebras y 5.646 en el refugio a 30 Hz, con una muestra central y dos laterales. El error máximo de altura respecto a la superficie dibujada fue de 22,8 y 13,1 mm respectivamente.

En Hoya, la primera cámara de planta de Barry en calidad baja dejaba dos marcas al sur fuera de los nueve sectores cargados. Se centró la carga en 89706. Se mantuvieron los mismos límites de error. El [sondeo de la malla](../tools/check-pilar.mjs) cubrió 81.717 puntos de calzada, 1.025 centros de marcas, 1.164 posiciones de rueda en los seis giros y 5.058 alturas de los seis pasos. La diferencia máxima en los pasos fue de 17,9 mm. En 546 puntos de líneas de la pista fue de 2,1 mm o menos. Se verificó la interpolación del terreno en 407 celdas. La separación mínima con los obstáculos registrados fue de 1,517 m en 3.017 posiciones de la plaza y del cruce.

Se completaron 52 vistas en Chrome, nueve de Hoya y cuatro comerciales por condición, con sol, lluvia diurna, lluvia nocturna y noche seca en baja. Sin huecos en los sondeos ni bloqueos de cámara registrados. Se probaron las dos salidas en Edge 159, Firefox 162.0.1 y WebKit 27.2 con lluvia a las 22:38. Las seis sesiones cortas generaron informe. Los giros completos se comprobaron en el núcleo.

Pasaron la compilación, 662 pruebas de Node, cuatro de Python, la comprobación geográfica de Barry y las de formato. Vite mantiene el aviso de módulos mayores de 500 kB. Se repitieron 240 recorridos, 192 incorporaciones y 216 colas en la plaza, además de los [42 recorridos municipales](recorridos.md) sin recolocación. Los [comandos](ingenieria.md#de-la-cuesta-de-doctor-julio-barry-a-los-refugios-de-siete-palmas) permiten repetir las pruebas locales.

En el [ensayo de Electron](../tools/benchmark-desktop.mjs) con `--barry-stop --night --trace-startup --trace-frames` a 1.920 × 1.080 en un M2 Max, la preparación de la conducción con lluvia llevó 11,378 s en el primer arranque y 3,234 s al reutilizar el perfil. El mayor de los 1.339 intervalos de imagen registrados fue de 34,2 ms. El coche se detuvo durante buena parte de cada prueba de 12 s. Estas muestras no acreditan el rendimiento sostenido de una ruta larga ni el de otros equipos.

## Apoyo de los peatones en Hoya y Siete Palmas

El 23 de diciembre de 2026 se reprodujo el deslizamiento de las suelas en los dos pasos del aparcamiento. La animación utilizaba un avance de 12,60 m por cruce. Las trayectorias de estos dos peatones miden 5,96 m cada una, con las dos zonas de espera. Se cambió el cálculo para usar los metros recorridos por cada persona.

La [prueba de marcha](../tests/street-gait.test.ts) recorre 12.800 posiciones en llano separadas un milímetro. Comprueba el apoyo de al menos un pie, las fases de apoyo doble, el alcance de las piernas y la distancia entre el tobillo y el centro de la suela al girar el zapato. En los quince vestuarios se revisan las normales de la ropa, el movimiento opuesto de brazos y piernas y la retirada del detalle próximo.

En Hoya se simularon ambos sentidos de los pasos de la plaza, Profesor Reina y Virgen del Pilar a 60 Hz. Se alternó la distancia de detalle en cada muestra. En 3.650 posturas se compararon 3.886 pares consecutivos de apoyos del mismo pie. Hubo 798 muestras de apoyo en los rebajes. La deriva entre posiciones de apoyo fue inferior a 0,01 mm en las matrices de dibujo. Es una comprobación numérica del modelo. La altura de la superficie dibujada se comprueba por separado.

En Siete Palmas se siguieron las tres partes del recorrido de un peatón del frente comercial, incluidas la espera y la reanudación tras el refugio. El total de 34,26 m coincide con la suma de los desplazamientos en el plano. Falta medir cómo se mueven los pies al detenerse a mitad de zancada o cambiar de dirección.

En la [prueba de la geometría visible](../tools/check-pilar.mjs) faltaba pavimento entre la cebra y el buzón. En el primer punto la superficie bajo la acera quedaba 61 cm por debajo de lo previsto. Se completaron las dos conexiones hacia el buzón y los juegos y se retiraron las caras interiores que sobresalían junto a la marquesina. La cuadrícula de baldosas continúa por la isleta y el desgaste del asfalto cambia progresivamente al llegar a la curva.

Se repitieron 116 vistas en Chrome. Para cada una de las cuatro condiciones de iluminación, lluvia y detalle, la vista de planta comprobó 3.372 posiciones en los pasos y 122 en las conexiones con las aceras. Las diferencias máximas entre el perfil y los triángulos fueron de 17,9 mm en los pasos y 22,0 mm en los dos itinerarios hacia el [buzón](media/plaza-entrada.jpg) y el parque. Son medidas relativas dentro del simulador. Faltan cotas de campo y una evaluación con captura de movimiento.

Pasaron la compilación, 653 pruebas de Node, cuatro de Python y la comprobación de formato del código. Se repitieron los 240 recorridos del aparcamiento y las dos curvas, las 192 incorporaciones y las 216 colas. La tabla de apoyos se corrigió con el recuento final de 27.720 posiciones y el mínimo de carga de ambos sentidos de Virgen del Pilar. Las [42 rutas municipales](recorridos.md) terminaron sin recolocaciones. Vite mantiene el aviso por el tamaño de los módulos.

En el M2 Max, el [ensayo de Electron](../tools/benchmark-desktop.mjs) con `--plaza-out --night --trace-startup --trace-frames` a 1.920 × 1.080 midió 9,455 s para preparar la conducción con perfil nuevo y 3,448 s al reutilizarlo. De 1.315 intervalos medidos, 437 pertenecían a muestras que arrancaron o terminaron con el vehículo en marcha. El máximo fue de 41,7 ms. Ambas sesiones duraron unos doce segundos de conducción libre. Las fases de iluminación de la calle y de la cabina consumieron 2,149 y 2,370 s en el primer arranque.

## Conducción en la plaza Barranco La Ballena

El 23 de diciembre de 2026 se reprodujeron las [mediciones de las dos cebras y las dos curvas](palmas.md#plaza-barranco-la-ballena). Los comandos de [reproducción](ingenieria.md#pasos-y-giro-de-la-plaza-barranco-la-ballena) incluyen los ensayos del aparcamiento y de la cola de salida.

El primer recorrido del aparcamiento falló con una carrocería larga al girar junto a la última fila. Se abrió la curva, se retiraron cuatro plazas simuladas en la zona de barrido y se corrigió el seguimiento de calle. En el giro, el eje del grafo queda a más de ocho metros. Ahora se comprueban consecutivamente los ocho segmentos de la vía de servicio.

En 27.720 posiciones, el [ensayo de los cuatro apoyos](../tools/pilar-drive.mjs) compara la misma trayectoria sobre el perfil anterior de referencia y el perfil suavizado.

| Máximo absoluto | Superficie de referencia | Ajuste local |
|---|---:|---:|
| Torsión | 13,73 mm | 2,86 mm |
| Pendiente longitudinal | 7,63 % | 6,89 % |
| Pendiente transversal | 6,12 % | 5,37 % |
| Variación de pendiente por metro | 0,02342 | 0,00821 |

Los doce modelos completaron 240 recorridos a 120 Hz con firme seco y con 3 mm de agua. Se programaron 14 y 21 km/h en las dos curvas y 10 y 14 km/h en el aparcamiento. El conductor automático modula los pedales y el giro. Los máximos de velocidad registrados superan en algunos tramos las consignas. Se comprueba cada paso de integración, incluidos el arranque tras frenar y la carga vertical por rueda.

| Tramo en ambos sentidos, salvo el pasillo | Recorridos | Desviación máxima del centro | Carga mínima por rueda | Distancia mínima a un aparcado |
|---|---:|---:|---:|---:|
| Virgen del Pilar | 96 | 0,291 m | 1.454 N | 9,952 m |
| Profesor Reina | 96 | 0,291 m | 1.643 N | 0,581 m |
| Pasillo de sentido único | 48 | 0,403 m | 1.236 N | 0,490 m |

En los 48 recorridos del pasillo, el conductor se mantuvo parado al menos 1,5 s con un margen mínimo de 1,222 m hasta el centro de la barra. Pasaron además las 144 maniobras de la isleta de Profesor Reina y los 192 recorridos de Pablo Rada. Las cifras describen el simulador, sin calibración de campo.

En 192 encuentros a 30 Hz, el [tráfico de la plaza](../tools/plaza-flow.mjs) recorrió el circuito, cedió en los dos pasos y se incorporó a Virgen del Pilar. Se variaron ocho turismos, cuatro instantes de llegada de la pareja que circula por la calle y tres fases de solicitud peatonal por estado del firme. El ensayo activa por separado las dos solicitudes. Las distancias mínimas fueron de 1,461 m entre el coche del circuito y el tráfico, 0,529 m con los estacionados y 2,400 m con peatones en marcha en esas cebras.

En otra prueba de 216 casos se mantuvo el coche del jugador parado en Virgen del Pilar durante 30 s. Tres turismos llegaron a la salida separados inicialmente por 9, 13 o 16 m. Se programaron tres instantes de llegada de peatones y las doce carrocerías del jugador. Tras la espera se hizo avanzar al jugador por una trayectoria prescrita. Los 648 turismos llegaron a detenerse y salieron en un máximo de 24,57 s tras la liberación. La separación mínima entre turismos fue de 1,978 m. La prueba termina al entrar en el segmento 224673.

Se revisaron 21 cámaras de Hoya y ocho de Siete Palmas con sol, lluvia de día, lluvia de noche y noche con calidad baja. En 116 vistas se comprobaron las cargas de sectores y la iluminación. Las dos escenas de paso muestran un turismo parado con el peatón a mitad de camino. En la vista cenital de la plaza, por condición, se verificaron 77.267 puntos de firme, 1.000 trazos y 9.664 apoyos laterales de las nuevas trayectorias. La diferencia vertical máxima bajo esas huellas fue de 16,2 mm, con pintura incluida. Una superficie genérica de aparcamiento sobresalía por encima de la calzada y se eliminó de ese polígono. Para calidad baja, la comprobación completa se hace desde el plano occidental, ya que el sector más lejano queda fuera de las nueve celdas que carga la cámara de Diego. Las vistas orientales conservan el control de su tramo y las mismas tolerancias.

En 2.432 posiciones de la prueba de obstáculos se verificó la separación de las fachadas y de 55 troncos o postes. La distancia mínima a esos obstáculos cilíndricos fue de 1,668 m. El [recorrido nocturno](media/plaza-noche.jpg) muestra los reflejos en el pasillo. La prueba no mide la precisión fotométrica de esos reflejos.

El primer intento de seleccionar el aparcamiento en Chrome devolvió dos botones porque el subtítulo de la salida repetía el nombre de la otra opción. Se simplificó el nombre de la vía a «Plaza Barranco La Ballena» y se corrigió la zona de las tres nuevas salidas en el menú. Se probaron las tres en Chrome, Edge, Firefox y WebKit con lluvia a las 22:38. Las doce sesiones generaron informe. La prueba de Chrome cubrió 6 m por salida a máximas de 16,2 a 16,6 km/h. La comprobación de las curvas completas corresponde a los ensayos del núcleo.

En el [ensayo de Electron](../tools/benchmark-desktop.mjs) local en el M2 Max, 1.920 × 1.080, desde Profesor Reina a las 22:38, se midieron 10,795 s de carga con un perfil nuevo y 3,450 s al reutilizarlo. Dos preparaciones de iluminación de la primera carga duraron 2,321 y 2,395 s. El máximo de los 1.050 intervalos entre imágenes registrados en las dos sesiones fue de 41,7 ms. La muestra breve incluye periodos con el coche detenido y no permite concluir que se sostengan 60 imágenes por segundo en una ruta completa.

Pasaron la compilación, 649 pruebas de Node, cuatro de Python, seis comprobaciones geográficas, la reproducción del mapa de luz, Ruff para los extractores revisados y Prettier para el código modificado. Vite mantiene el aviso de módulos de más de 500 kB. Los [42 recorridos municipales](recorridos.md) se completaron sin recolocaciones tras el ajuste final de proyección dentro del aparcamiento. No se recompilaron los instaladores de distribución.

## Llegadas escalonadas a Valeriano

La [prueba de tres grupos](../tools/valeriano-spillback.mjs) se repitió en Siete Palmas con entradas simultáneas y con las solicitudes de los grupos segundo y tercero desplazadas por brazo. En ambos casos el conductor bloquea una salida, espera a que vuelva el peatón, avanza y frena de nuevo. Los cuatro accesos aportan doce turismos en total por caso. Los coches pendientes esperan fuera del paso si todavía está ocupado.

Con el ajuste anterior, el caso más lento de la tanda simultánea en seco tardó 82,30 s a partir del inicio de la liberación y hubo coches que perdieron cuatro veces su salida. El [nuevo ajuste](../core/valeriano-orbit.ts) anticipa 18 m más la búsqueda de hueco cuando el coche ha perdido dos veces la salida. El punto límite para iniciar el cambio, la separación exigida y la salida elegida se conservan.

| Llegadas y superficie | Casos | Turismos que salieron | Vueltas adicionales acumuladas | Máximo por coche | Último en salir tras la liberación | Separación mínima entre turismos |
|---|---:|---:|---:|---:|---:|---:|
| Simultáneas en seco | 288 | 3.456 | 576 | 2 | 75,37 s | 1,832 m |
| Simultáneas con lluvia | 288 | 3.456 | 438 | 2 | 67,43 s | 1,791 m |
| Escalonadas en seco | 288 | 3.456 | 612 | 3 | 75,37 s | 1,580 m |
| Escalonadas con lluvia | 288 | 3.456 | 522 | 2 | 71,70 s | 0,972 m |

En los 1.152 casos se completaron dos cruces del peatón observado, hubo solicitudes simultáneas en dos salidas y se midió una distancia mínima de 2,663 m a los peatones que caminaban. Se completaron 13.824 trayectos de tráfico. En la tanda escalonada en seco quedaron 612 vueltas adicionales frente a 789 con la búsqueda anterior. En la misma tanda bajo lluvia se mantuvieron las 522 vueltas. Las llegadas son sintéticas. Queda por probar el bloqueo simultáneo de dos salidas por vehículos y por contrastar el comportamiento con tráfico real.

## Isleta y pasos de Profesor Reina

El 23 de diciembre de 2026 se reprodujeron el [levantamiento con tres vuelos](palmas.md#el-parque-entre-profesor-reina-y-virgen-del-pilar) y las [pruebas de los dos pasos](../tests/reina.test.ts). Estas últimas comprueban los sentidos de los controles, el contacto total y parcial de la rueda con las franjas, las rampas de acera, las tres salidas con los doce coches, los once estacionados y la espera hasta el paso del peatón en seco y con lluvia.

En 20.736 muestras del plano de las cuatro ruedas, el máximo de torsión bajó de 18,14 a 7,10 mm al aplicar el perfil local a la superficie base. El valor absoluto máximo de la variación de pendiente longitudinal por metro bajó de 0,02033 a 0,00709. La pendiente longitudinal máxima resultante fue del 5,00 % y la transversal del 6,45 %. Son cálculos del simulador. Faltan perfiles topográficos de las dos calles para evaluar la precisión real.

El [conductor de prueba](../tools/pilar-drive.mjs) completó 144 recorridos con doce coches, dos velocidades iniciales de 14 y 21 km/h y dos condiciones de calzada, seca y con 3 mm de agua. Ejecutó los mandos a 30 Hz y la física a 120 Hz. En 96 recorridos frenó ante el STOP y volvió a arrancar. La tabla reúne los casos más desfavorables de cada giro.

| Recorrido | Desviación del centro | Carga mínima de una rueda | Separación de estacionados | Margen al STOP |
|---|---:|---:|---:|---:|
| Ramal del parque hacia el sur | 0,313 m | 1.126 N | 1,365 m | 1,244 m |
| Profesor Reina hacia Pablo Rada | 0,296 m | 1.239 N | 0,593 m | 1,250 m |
| Desde Pablo Rada hacia el sur | 0,366 m | 1.272 N | 0,936 m | Sin STOP |

No se detectó pérdida de apoyo ni contacto con bordillos. El margen se mide a lo largo de la trayectoria desde el centro de la caja del coche, adelantado en media longitud. En el ramal se usa la intersección con la barra y en la incorporación el final del segmento de STOP. Se repitieron 192 recorridos de Pablo Rada y 192 por el sur de la miniglorieta.

En [384 encuentros de tres coches](../tools/reina-flow.mjs), con ocho modelos de tráfico, se completaron 1.152 salidas. Se observaron 576 detenciones en STOP de al menos 1,53 s. La separación mínima entre los coches en circulación fue de 0,747 m y con los estacionados de 0,974 m. En la mitad de los casos se activaron los dos pasos. El mínimo respecto a un peatón en marcha fue de 5,64 m. En otros 576 casos, el tráfico esperó al conductor y completó su giro con al menos 1,16 m de margen. En esta última prueba el conductor se desplazó sobre una trayectoria prescrita a 2,7 m/s, con la envolvente de cada uno de los doce coches.

En Chrome se examinaron 20 vistas de Hoya y ocho de Siete Palmas con sol, lluvia, lluvia de noche y calidad baja de noche. Las 112 vistas terminaron sin bloqueo ni exceso de luces. En el sector de Virgen del Pilar se comprobaron 47.241 puntos de calzada y 958 de pintura. La separación vertical absoluta máxima fue de 16,69 y 0,49 mm respectivamente. En las 5.394 muestras nuevas bajo las huellas de Profesor Reina y los ramales de la isleta el máximo fue de 16,21 mm. En las dos vistas de cruce el peatón caminaba y ambos conductores estaban a 0 m/s.

La primera prueba desde **Ceda de la isleta** en Chrome mostró «Vía sin nombre». El eje del ramal quedaba más cerca del coche que el eje de Virgen del Pilar. Se corrigió el seguimiento de carril sin mover el punto de partida. En 1.881 muestras de los 19 tramos dirigidos se recuperó el segmento original, con error de posición inferior a una milésima de la longitud del tramo. Se comprobó el punto de partida con las doce carrocerías.

Tras la corrección, Chrome identificó la calle en las tres salidas con lluvia a las 22:38 y tráfico alto. Las pruebas breves de arranque y frenada cubrieron 5 m desde el ceda, 6 m desde Profesor Reina y 6 m hacia Profesor Reina desde el este. Las velocidades máximas fueron de 15,5, 16,4 y 15,7 km/h respectivamente. Cada informe recogió una aceleración, una frenada y cero calados o faltas. Edge 159, Firefox 162 y WebKit 27.2 generaron los nueve informes de lluvia y registraron entre 19 y 23 km/h tras acelerar durante 2,1 s. Estas pruebas de teclado cubren el inicio de la práctica. Los giros completos se comprobaron por separado con el conductor automático.

El [ensayo local de Electron](../tools/benchmark-desktop.mjs) partió de Profesor Reina en un Apple M2 Max a 1.920 × 1.080 con tráfico alto y lluvia nocturna. Con perfil nuevo tardó 2,77 s en abrir el menú y 9,18 s en cargar la conducción. Al reutilizar el perfil tardó 2,66 y 3,16 s. Dos etapas de iluminación ocuparon 2,10 y 2,40 s en la primera preparación. Las ocho muestras de cada sesión registraron de 57,45 a 63,81 y de 60,10 a 63,52 fotogramas por segundo. En los 1.325 intervalos medidos el máximo fue de 35,1 ms. Son dos arranques breves en el mismo equipo y parte de la medida transcurrió con el coche detenido.

## Tres grupos de coches y dos cruces en Valeriano

El [ensayo de colas](../tools/valeriano-spillback.mjs) combina las cuatro salidas, los doce vehículos del conductor, tres distancias después de la cebra, dos repartos de destinos y dos estados del suelo. En cada caso se incorporan tres grupos de cuatro turismos a la glorieta. Los cuatro últimos entran tras el segundo cruce del peatón. El coche que bloquea la salida empieza a avanzar, frena de nuevo y arranca otra vez. Se verifica la distancia a todos los peatones que caminan y se exige que coincidan solicitudes de paso en dos salidas distintas. Los grupos esperan fuera cuando su punto de entrada está ocupado.

Con el intervalo de búsqueda anterior, dos coches hicieron ocho vueltas adicionales en el ensayo en seco de la salida 26571 con el coche 10, un bloqueo a 6,25 m y destinos repartidos. El último salió 186,9 s después de iniciarse la liberación. Al [ampliar la búsqueda de hueco tras perder una salida](ingenieria.md#isleta-de-profesor-reina-y-salidas-de-valeriano) el mismo ensayo necesitó como máximo tres vueltas adicionales y 82,27 s. El destino y la separación exigida al cambiar de carril se mantuvieron.

| Medida en los 288 casos por condición | Seco | Lluvia |
|---|---:|---:|
| Salidas completadas | 3.456 | 3.456 |
| Incorporaciones tras el retorno del peatón | 1.152 | 1.152 |
| Cruces completos en la salida observada | 576 | 576 |
| Separación mínima entre turismos del tráfico | 0,992 m | 1,791 m |
| Separación mínima con un peatón en marcha | 2,663 m | 2,663 m |
| Máximo de vueltas adicionales por turismo | 4 | 2 |
| Tiempo máximo desde la liberación hasta la última salida | 82,30 s | 67,43 s |

En el [ensayo de los 256 repartos de destinos](../tools/valeriano-queues.mjs) por condición se completaron las 4.096 salidas. Las separaciones mínimas fueron de 0,912 m en seco y de 1,718 m con lluvia. Los tiempos dependen de la demanda simulada, las velocidades y el instante de las incorporaciones. Queda por contrastar la frecuencia de pérdidas de salida con observaciones reales.

## Giros y arranque en Pablo Rada

El 23 de diciembre de 2026 se reprodujeron el [levantamiento de las marcas](palmas.md#pablo-rada-y-el-aparcamiento-oeste) y las comprobaciones del [cruce de tres brazos](../tests/rada.test.ts). Se ensayaron los dos sentidos de incorporación desde Pablo Rada y los dos de entrada desde Virgen del Pilar.

En 26.280 muestras de los cuatro giros con doce coches, la torsión máxima del apoyo pasó de 26,48 a 9,27 mm con la interpolación local. La magnitud se calcula como la diferencia entre las sumas de altura de las dos diagonales del coche dividida entre cuatro. El cambio máximo de pendiente por metro entre muestras a 25 cm pasó de 0,04089 a 0,01236. El máximo absoluto de la inclinación transversal se mantuvo en 0,06955. El control previo a esta modificación usaba la misma malla peatonal y las mismas curvas. El control que imprime el guion en cada ejecución usa el terreno de carretera sin los ajustes locales.

En [192 recorridos a 120 Hz](../tools/pilar-drive.mjs) se usaron los doce coches, velocidades iniciales de 14 y 21 km/h, firme seco y 3 mm de agua. El conductor de prueba actualiza la dirección y los pedales a 30 Hz. Modera la velocidad antes de girar. En las 96 aproximaciones desde el norte frena hasta detenerse, espera al menos 1,5 s y arranca en pendiente. Es un ensayo en circuito despejado.

| Giro | Desviación máxima del centro | Carga mínima de una rueda | Separación mínima de aparcados | Margen mínimo al detenerse |
|---|---:|---:|---:|---:|
| Norte a oeste | 0,447 m | 1.088 N | 0,934 m | 1,179 m |
| Norte a este | 0,347 m | 1.180 N | 4,719 m | 1,190 m |
| Oeste a norte | 0,346 m | 1.340 N | 1,323 m | Sin STOP |
| Este a norte | 0,475 m | 1.228 N | 5,070 m | Sin STOP |

No se detectaron bordillazos ni ruedas sin apoyo. El margen se mide desde el centro de la carrocería adelantado en media longitud hasta el borde norte de la franja. El valor depende del modelo de conducción y del freno automatizado de la prueba.

En [768 encuentros de tres coches](../tools/rada-flow.mjs), con ocho modelos de tráfico, se fijaron los destinos, tres distancias de aproximación y dos condiciones de la calzada. En la mitad hubo un peatón. Los 2.304 coches despejaron el enlace. El vehículo de Pablo Rada esperó al menos 1,53 s por debajo de 0,07 m/s. La menor separación durante la espera fue de 85,7 cm con la barra. Se detectaron y corrigieron dos problemas durante el desarrollo.

* Un coche que giraba desde el este se detenía frente a un vehículo parado en el sentido opuesto. La [comprobación de la trayectoria curva](ingenieria.md#rasante-y-prioridad-en-pablo-rada) también se probó con el jugador invadiendo la salida. En 384 encuentros con el jugador detenido en su carril y ocho modelos girando desde ambos lados, el menor margen fue de 95,3 cm.
* Cuando dos conductores querían girar a la izquierda, uno podía arrancar al mismo tiempo que el que esperaba en la vía preferente. Al reservar también el hueco del coche detenido, el mínimo entre vehículos de los 384 casos secos aumentó de 29,0 a 80,3 cm. Con agua pasó de 55,4 a 76,3 cm. La distancia mínima al peatón en marcha fue 4,15 m y la de los aparcados 76,5 cm.

En Chrome local, en cabina, con tráfico alto y lluvia nocturna, los dos ensayos de teclado desde Pablo Rada terminaron después de 29 y 31 m, a máximas de 27,6 y 28,6 km/h. Los informes recogieron una frenada en cada sentido, sin contactos ni calados. Estas dos pruebas terminan en la recta. Los giros de la tabla se comprueban con el motor de física.

```sh
.venv/bin/python geo/pablo_rada.py --check
node --import tsx --test tests/rada.test.ts
node --import tsx tools/pilar-drive.mjs --rada
node --import tsx tools/rada-flow.mjs --full
node tools/park-front.mjs --saramago diegoPilarRadaPlan diegoPilarRadaHill diegoPilarRadaPark diegoPilarRadaLine
node tools/streaming.mjs http://127.0.0.1:5173/ --rada-stop --night
node tools/streaming.mjs http://127.0.0.1:5173/ --rada-north --night
```

### Cabina de noche en Pablo Rada

![Cabina en la prueba de Electron al aproximarse a Virgen del Pilar](media/rada-cabina.jpg)

Se hicieron dos arranques locales de Electron en el Apple M2 Max, a 1.920 × 1.080, con tráfico alto y lluvia. El primer arranque usó un perfil temporal vacío y el segundo reutilizó el mismo perfil. El tiempo de carga abarca desde la pulsación de inicio hasta que se retira la pantalla de preparación. La prueba incluye un arranque, una frenada y varios segundos con el coche detenido.

| Perfil | Menú | Carga | Intervalos de animación | Frecuencia por muestra | Intervalo máximo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 2,70 s | 10,52 s | 637 | 53,20–62,11 Hz | 42,2 ms |
| Reutilizado | 2,63 s | 3,01 s | 644 | 53,15–64,71 Hz | 34,7 ms |

Cada fila reúne ocho ventanas de `requestAnimationFrame`. Los 1.281 intervalos muestreados incluyen el trabajo del compositor. El observador independiente de fotogramas largos detectó uno de 51 ms y otro de 53 ms. El coste de la primera preparación sigue pendiente de optimización. Las cifras no extrapolan a una sesión larga ni a otros equipos.

```sh
npm run build
node tools/benchmark-desktop.mjs --rada-stop --night --trace-startup --trace-frames
```

## Frenada y cesión en Virgen del Pilar

En el [paso junto a la pista](palmas.md#paso-oeste-de-virgen-del-pilar) se probaron los doce coches en los dos sentidos, con tres posiciones transversales, tres velocidades y dos estados del firme. Cada una de las 432 frenadas de [la prueba a 120 Hz](../tools/pilar-west-brake.mjs) se repite con adherencia de asfalto sobre la pintura. Se conserva el mismo relieve y se recalcula la trayectoria. El ensayo empieza a 4,31 m del centro de las bandas y se hace sin peatón. Las distancias se miden desde la orden de frenar hasta bajar de 0,03 m/s. Son resultados del modelo, sin tiempo de reacción ni calibración en la calle.

| Velocidad inicial | Agua | Distancia de frenado | Diferencia media con el control | Frenadas más largas con pintura |
|---|---:|---:|---:|---:|
| 25,2 km/h | 0 mm | 2,79–3,59 m | +0,08 m | 72 de 72 |
| 36 km/h | 0 mm | 5,61–7,04 m | +0,14 m | 67 de 72 |
| 40 km/h | 0 mm | 6,89–8,92 m | +0,16 m | 62 de 72 |
| 25,2 km/h | 3 mm | 4,35–5,27 m | +0,47 m | 72 de 72 |
| 36 km/h | 3 mm | 8,84–10,37 m | +0,82 m | 72 de 72 |
| 40 km/h | 3 mm | 10,85–12,66 m | +0,87 m | 72 de 72 |

En todas las frenadas sobre las bandas actuó el ABS. La desviación máxima fue de 15,7 cm sin mover el volante. En el segundo siguiente a la detención la velocidad no superó 0,015 m/s. Quince pares en seco terminaron antes con la pintura, hasta 25,3 cm de diferencia. Se conserva el resultado de cada comparación sin forzar que la pintura alargue la distancia.

En [432 encuentros con dos vehículos y un peatón](../tools/pilar-west-flow.mjs), se cambiaron el momento de la solicitud, la velocidad, la separación inicial, los modelos y el estado del firme. Los dos coches llegaron a detenerse simultáneamente en 96 de 216 casos en seco y 136 de 216 con lluvia. También hubo coches que ya estaban encima del paso al llegar la solicitud. El peatón tardó hasta 4,4 s en empezar a cruzar. Las separaciones mínimas fueron 4,02 m con la persona en marcha, 0,81 m entre vehículos en circulación y 0,77 m con los estacionados. En los 432 casos los dos vehículos superaron el centro del cruce en más de 7 m.

![Escena nocturna con el peatón en marcha y las dos aproximaciones retenidas](media/pilar-lluvia.jpg)

Una primera prueba de teclado desde la miniglorieta registró un golpe de bordillo y un contacto con otro usuario. A los 21,58 s, la rueda alcanzaba el extremo de un bordillo que cortaba la zona rayada de la esquina de Pablo Rada. Se contrastó la curva en los tres vuelos y se prolongó la acera hacia el norte. El [ensayo de regresión](../tests/pilar-west.test.ts) reproduce la trayectoria afectada con los doce coches. El [guion de teclado](../tools/streaming.mjs) detiene el vehículo antes de las bandas, espera hasta el segundo 17 del simulador, arranca de nuevo y comprueba el informe entero. El marcador de distancia redondea a decenas de metros. Tras ajustar la pendiente de Pablo Rada, se repitieron ambos sentidos con lluvia y tráfico alto en Chrome. Los informes recogieron 52 m desde el oeste y 54 m desde la miniglorieta, con dos frenadas, dos aceleraciones, ningún calado y ninguna incidencia en cada uno.

```sh
.venv/bin/python geo/pilar_west.py --check
node --import tsx --test tests/pilar-west.test.ts tests/valeriano-pace.test.ts
node --import tsx tools/pilar-west-brake.mjs
node --import tsx tools/pilar-west-flow.mjs
node tools/park-front.mjs --saramago diegoPilarWestPlan diegoPilarWalkWest diegoPilarWalkHigh
node tools/streaming.mjs http://127.0.0.1:5173/ --pilar-cross --night --pilar-drive
node tools/streaming.mjs http://127.0.0.1:5173/ --pilar-return --night --pilar-drive
```

En el [muestreo de la malla](../tools/check-pilar.mjs) se comprobaron 35.583 puntos de calzada, 813 de pintura, 2.020 de ruedas en ambos sentidos por Virgen del Pilar, 324 sobre las uniones, 2.104 de ruedas por Pablo Rada y 2.562 en los giros de la miniglorieta. El máximo error vertical respecto al suelo del juego fue de 16,69 mm en calzada, 16,08 mm en las rodadas de Pablo Rada y 0,48 mm en pintura. No hubo huecos en estos sondeos. Son errores de interpolación sobre la malla del juego. La precisión de las cotas reales queda por medir.

## Salida de la cola en Valeriano

El [ensayo](../tools/valeriano-walk-stop.mjs) sigue los dos coches detenidos y también a los dos seguidores si comparten salida. Los del carril interior tienen otro destino. Para contar una salida, el parachoques trasero debe superar en 3 m el nodo del paso, medido sobre el enlace siguiente. El guion continúa al menos hasta que el jugador alcanza la referencia de 64 m y admite hasta 144 m para vaciar la cola. Se usaron doce modelos, dos sentidos del cambio de carril, tres momentos de frenada, dos carriles de seguimiento y dos distancias en cada una de las cuatro salidas.

| Ensayo | Casos | Vehículos despejados | Última salida tras liberarse el paso | Primera parada tras liberarse | Segunda parada |
|---|---:|---:|---:|---:|---:|
| Ida en seco | 1.152 | 3.456 | 18,93 s | 130 | 0 |
| Ida con 3 mm | 1.152 | 3.456 | 19,80 s | 124 | 0 |
| Vuelta en seco | 1.152 | 3.456 | 18,90 s | 129 | 0 |
| Vuelta con 3 mm | 1.152 | 3.456 | 19,77 s | 124 | 0 |

**Corrección del recuento anterior.** El detector inicial registró 370 descensos de más de 1 m/s a menos de 0,07 m/s tras liberarse el paso. Un coche aún en su primera frenada también cumplía la condición. Al volver a ejecutar la prueba se exigió una primera detención, un nuevo avance por encima de 1 m/s tras liberarse el paso y una segunda detención. Ninguno de los 13.824 vehículos completó la secuencia antes de salir. Se midieron 507 primeras paradas tardías, incluidas las de quienes ya iban a 1 m/s o menos al liberarse el paso.

La comparación anterior de dos modelos por firme, con 576 vehículos asignados en cada grupo, contó descensos de velocidad en el enlace inmediato sin petición peatonal. Pasaron de 264 a cero en seco y de 177 a cero con agua. En las nuevas series ningún vehículo iba a 1 m/s o menos en la referencia de 64 m. La separación mínima del jugador con los coches fue de 1,110 m, entre ellos de 1,849 m y respecto al peatón en marcha de 4,210 m.

En `--return` el reloj de los peatones avanza desde el inicio hasta la segunda solicitud del mismo personaje en el mismo nodo, con orientación opuesta. En ese momento se reproduce la maniobra con otra cola. En ninguna serie llegó una tercera solicitud antes de que terminara de salir el grupo. En el [ensayo con la misma cola](../tools/valeriano-spillback.mjs) el jugador se queda a 6,25, 8 o 10 m después del nodo peatonal mientras llegan dos tandas de cuatro coches. Se conserva el estado de cada vehículo hasta la vuelta del peatón. Se verifica el nodo, el aspecto y el rumbo opuesto del personaje. El jugador reanuda la marcha 1,5 s después de iniciarse el segundo cruce. Para el vehículo que comparte salida, se exige que su parte trasera supere la posición inicial del jugador en al menos 3 m.

| Firme | Escenarios | Cruces peatonales | Coches parados entre ambas solicitudes en la salida bloqueada | Vehículos que terminaron | Último en salir tras el arranque |
|---|---:|---:|---:|---:|---:|
| Seco | 288 | 576 | 1.728 | 2.304 | 55,90 s |
| 3 mm | 288 | 576 | 1.692 | 2.304 | 63,53 s |

En cada escenario se retuvo al menos un vehículo entre las dos solicitudes. La última vuelta comenzó a los 79,97 s. Durante los cruces la distancia mínima al peatón fue de 2,66 m. En el conjunto de la prueba los vehículos mantuvieron al menos 1,44 m entre sí y 7,27 m con el jugador. El movimiento del jugador en este ensayo de tráfico sigue una trayectoria prescrita.

```sh
node --import tsx tools/valeriano-walk-stop.mjs --clear --full
node --import tsx tools/valeriano-walk-stop.mjs --return --full
node --import tsx tools/valeriano-spillback.mjs --walk --full
node --import tsx tools/valeriano-spillback.mjs --walk --rain --full
node --import tsx tools/valeriano-merge.mjs
node --import tsx tools/valeriano-spillback.mjs
node --import tsx tools/valeriano-spillback.mjs --rain
```

## Geometría enviada en Diego y Valeriano

La [medición de Chrome](../tools/street-cost.mjs) compara la misma secuencia en `191fa17` y la revisión que incorpora el [recorte de sectores](ingenieria.md#visibilidad-de-sectores-y-coste-de-los-materiales) y las [cubiertas de Diego](palmas.md#cubiertas-de-diego-y-edificio-triangular-de-virgen-del-pilar). Se sumaron seis fotogramas después de otros seis de preparación. La cámara está en cabina, con 1.360 × 808 píxeles, calidad alta y semilla 42. Se incluyen espejos, sombras, reflejos y la escena principal. Se cuenta el envío a WebGL, de modo que un triángulo puede aparecer en varios pases.

| Acceso y condición | Triángulos antes | Triángulos después | Reducción | Envíos antes y después |
|---|---:|---:|---:|---:|
| Diego 56607 de día | 17.495.269 | 16.585.755 | 5,20 % | 4.741 → 4.674 |
| Diego 56607 de noche con lluvia | 21.302.133 | 20.182.787 | 5,25 % | 5.601 → 5.497 |
| Valeriano 56489 de día | 20.097.877 | 17.832.092 | 11,27 % | 3.580 → 3.480 |
| Valeriano 56489 de noche con lluvia | 28.990.377 | 24.989.061 | 13,80 % | 4.677 → 4.502 |

En Chrome se examinaron doce encuadres de Hoya y seis de Siete Palmas con sol, lluvia de día, lluvia de noche y calidad baja de noche. Las 72 capturas terminaron sin bloqueos de cámara registrados ni exceso de haces de farola. Los sondeos de la senda, los marcos, el firme y la pintura que incluyen esas vistas no detectaron huecos. En los arranques locales de noche con lluvia por las dos salidas se comprobó el informe final en Edge 159, Firefox 162 y WebKit 27.2. Son recorridos cortos.

```sh
node tools/street-cost.mjs --pilar-south
node tools/street-cost.mjs --pilar-south --night --rain
node tools/street-cost.mjs --valeriano-west
node tools/street-cost.mjs --valeriano-west --night --rain
node --import tsx --test tests/street-bounds.test.ts tests/diego-roofs.test.ts
```

## Frenada con peatón y cola en las cuatro salidas de Valeriano

Las cifras de esta sección corresponden a la revisión `184d6c6`, previa a la [regulación de la salida de la cola](#salida-de-la-cola-en-valeriano).

El [ensayo combinado](../tools/valeriano-walk-stop.mjs) coloca dos vehículos antes del paso de cada salida y dos seguidores en la rotonda. Sin añadir tráfico aleatorio, se ejecutan las solicitudes y el movimiento de los peatones a 30 Hz, con la posición de cada coche. La salida del jugador se sincroniza 64 ciclos después de que se pida el paso. Se identifica al peatón por el nodo concreto de su cruce y se descarta el recorrido por el refugio. El ensayo usa la [misma dirección y frenada](../tools/valeriano-trajectory.mjs) de la prueba de dos seguidores, ahora hasta la estación de referencia de 64 m y con distancias iniciales de 9 o 16 m.

Se compararon las carrocerías entre sí y con un rectángulo de 58 cm de lado alrededor del peatón en marcha. El umbral de separación de 40 cm, el tamaño del peatón y la velocidad de partida son parámetros del ensayo. Los mínimos corresponden a instantes muestreados, sin interpolación entre ciclos.

| Observación | Seco | Agua de 3 mm |
|---|---:|---:|
| Encuentros con los doce coches | 1.152 | 1.152 |
| Paso aún solicitado al soltar el freno | 628 | 560 |
| Tiempo mínimo con el peatón en marcha, el jugador frenado y los dos coches de delante por debajo de 0,07 m/s | 1,40 s | 1,17 s |
| Separación mínima del jugador con el tráfico | 1,110 m | 1,513 m |
| Separación mínima entre los otros coches | 1,821 m | 1,846 m |
| Separación mínima de un vehículo con el peatón | 4,210 m | 4,210 m |
| Menor intervalo continuo de avance conjunto por encima de 1 m/s tras soltar el freno y quedar libre el paso | 1,97 s | 2,27 s |
| Encuentros con algún coche del tráfico a 1 m/s o menos al terminar | 45 | 20 |

La primera versión miraba sólo la velocidad del último instante. A 54 m, doce casos en seco tenían algún coche a 1 m/s o menos. A 64 m fueron 65 entre ambos firmes. En una traza del ramal 19412 se observó una nueva detención cuando el coche anterior aún dejaba poco espacio al otro lado del paso. Por eso se conserva el recuento final y se exige también que, en cada encuentro, los cuatro hayan avanzado juntos al menos medio segundo después de despejar el cruce. Las 2.304 combinaciones cumplieron ese criterio, el margen de 40 cm y el límite de frenada del tráfico de 5 m/s². Queda por seguir cada cola hasta que la abandone el último vehículo.

```sh
node --import tsx tools/valeriano-walk-stop.mjs --full
node --import tsx tools/valeriano-stop.mjs --full
node --import tsx tools/valeriano-merge.mjs
node --import tsx tools/valeriano-spillback.mjs
node --import tsx tools/valeriano-spillback.mjs --rain
```

## Frenada entre los dos carriles de Valeriano

La [prueba de frenada](../tools/valeriano-stop.mjs) hace circular al jugador con cuatro contactos de neumático, ABS y dirección a 120 Hz. El tráfico recibe la posición y la velocidad a 30 Hz. A una velocidad inicial de 5,5 m/s, el conductor inicia un cambio de 32 m de longitud de referencia. Se pisa el freno a fondo a los 9, 15 o 22 m, se mantiene tres segundos tras bajar de 0,03 m/s y se vuelve a acelerar.

Se probaron cuatro accesos, los dos sentidos de cambio entre carriles y los doce modelos. Se repitió cada trayectoria con dos seguidores en el carril interior o en el exterior y el primero a 9, 12 o 16 m. El segundo partió 11 m detrás del primero. Cada firme reúne 288 trayectorias únicas y 1.728 encuentros. Se controló la distancia entre las carrocerías y la reanudación de la marcha por ambos seguidores.

| Medida en la simulación | Seco | Agua de 3 mm |
|---|---:|---:|
| Trayectorias que tocan pintura durante la frenada | 53 | 70 |
| Recorrido hasta la parada | 1,598 a 2,412 m | 2,276 a 3,153 m |
| Separación mínima del jugador | 0,862 m | 1,513 m |
| Separación mínima entre seguidores | 1,994 m | 1,999 m |
| Primer seguidor por debajo de 0,07 m/s durante la maniobra | 1.352 | 1.180 |
| Tiempo máximo tras soltar el freno hasta que el primero supera 1 m/s | 1,10 s | 0,87 s |

En la prueba inicial con dos modelos, 16 de 576 encuentros quedaron por debajo del umbral de 40 cm. La distancia mínima llegó a cero en ambos firmes. Al detenerse el jugador, el tráfico consideraba libre el carril que el coche aún invadía en diagonal. Con la [proyección del morro](../core/valeriano-orbit.ts), los 3.456 encuentros de la prueba ampliada superaron el mismo umbral. El error radial del jugador fue inferior a 21 cm y la deceleración máxima de los seguidores fue de 5 m/s². En mojado, estos últimos arrancan a 4,7 m/s, frente a los 5,5 m/s en seco. Las diferencias entre los márgenes de los dos grupos también reflejan esa elección.

Por separado se completaron 2.880 incorporaciones y 4.096 salidas en cola, con veinte salidas perdidas y recuperadas en seco. Otros 448 vehículos terminaron las pruebas de salida obstruida. Falta combinar esa retención con la frenada del jugador y peatones en el paso. Son pruebas virtuales y los márgenes no están validados para circulación real.

```sh
node --import tsx tools/valeriano-stop.mjs --full
node --import tsx tools/valeriano-merge.mjs
node --import tsx tools/valeriano-queues.mjs
node --import tsx tools/valeriano-queues.mjs --rain
node --import tsx tools/valeriano-spillback.mjs
node --import tsx tools/valeriano-spillback.mjs --rain
```

## Parque de Hoya y luz urbana

Pasaron la compilación, 614 pruebas de Node, cuatro de Python, Ruff y Prettier para los archivos revisados. La extracción de los [perfiles del parque](palmas.md#el-parque-de-guillermo-santana-rivero) reprodujo `core/pilar.json` con SHA-256 `a6c8c9bd64845cc2665c13c118420269db5058aa627a2d527a5fe3196adc7c49`. El cálculo de la malla de luz reprodujo los dos canales de `street-sky.bin`. La copia local comprimida ocupa 1.683.141 bytes frente a los 676.962 anteriores. Su SHA-256 es `de0bff3020e8ed76f143c083b06a25f29a4c3136edc7335217c64e86e976ea77`. En el rectángulo común se conservaron las 921.600 cotas y cambiaron 6.630 valores del canal de luz.

El último centro detectado de la senda quedaba fuera del pavimento al redondear las coordenadas de la malla a precisión simple. El [sondeo de la escena](../tools/check-pilar.mjs) encontró un salto de 13,1 cm hasta el suelo inferior. Se extendió la última losa medio metro dentro del recorte. Después se comprobaron 663 puntos del paso, los 40 centros detectados en máxima actualidad, 70 puntos del rellano y los 18 apoyos de las pérgolas. La mayor diferencia con la altura prevista fue de 3,1 mm. Esta comprobación mide la continuidad de las mallas del simulador.

En el mirador diurno de Hoya se comprobaron 90.839 lados de 8.924 volúmenes y 14.628 grupos de hojas con envolvente de copa. En Valeriano fueron 50.811 lados de 5.088 volúmenes y 32.148 grupos de hojas. Las matrices de posiciones, atributos de fachada e índices del horizonte ocupaban 12.040.748 y 6.544.434 bytes respectivamente. Las cifras dependen de las teselas cargadas cuando se realiza la captura.

![Luz sobre el arbolado y las fachadas de la curva de Valeriano](media/valeriano-copas.jpg)

Se ejecutaron 25 vistas de Hoya y 12 de Siete Palmas con sol, con lluvia diurna, de noche con lluvia y de noche en calidad baja. En las 148 capturas de Chrome terminaron las verificaciones automáticas sin huecos en los sondeos ni errores de consola. En baja se confirmó que no se cargan la textura ampliada, los bloques del horizonte ni el atributo adicional de las copas. Edge, Firefox y WebKit completaron el arranque, la conducción y el informe en Lomo San Lázaro y Guillermo Santana Rivero con lluvia nocturna.

En Electron sobre Apple M2 Max, a 1.920 × 1.080, la preparación de la calle en Diego duró 8,57 s con un perfil nuevo y 2,67 s en el segundo arranque. Las dieciséis ventanas cortas sumaron 1.377 intervalos entre solicitudes de animación, con tasas de 59,57 a 66,90 Hz y un máximo de 27,0 ms por intervalo. En la revisión anterior, con el mismo ensayo, se observaron 72,09 a 83,52 Hz y cargas de 8,03 y 2,61 s. La bajada de frecuencia merece seguimiento. Hace falta repetir los recorridos y aislar el coste de las copas, los materiales y la geometría. Estas muestras no equivalen a tiempos de GPU.

Para reproducir el sondeo se puede usar esta selección de cámaras con el servidor local de desarrollo en el puerto 5173. Se repiten los dos comandos de Chrome con `--rain`, `--rain --night` y `--low --night`. La prueba de escritorio requiere compilar la web primero.

```sh
.venv/bin/python geo/pilar.py --check
node --import tsx tools/skylight.mjs --check
node tools/park-front.mjs --saramago diegoPilarPlan diegoPilarParkPlan diegoPilarTrail diegoPilarShade diegoPilarRow diegoPilarMirador diegoPilarPanorama
node tools/park-front.mjs --avenue paseoFrontDrive paseoFrontMirador paseoFrontPanorama paseoOrbit
node tools/benchmark-desktop.mjs --pilar-south --night --trace-startup --trace-frames
```

## Virgen del Pilar y Donante Altruista

Pasaron la compilación, 609 pruebas de Node, cuatro de Python, Ruff y Prettier para los archivos revisados. La extracción a partir del PBF y los tres recortes reprodujo el JSON con SHA-256 `ae9b7b2fdc45e18af3fb367fc1472784e3fee6f16244b446f93cf0b04a28d539`. Los [comandos de reproducción](ingenieria.md#miniglorieta-de-diego-y-donante-altruista) permiten separar medidas del mapa y resultados de la simulación.

### Apoyos en los seis giros

Se compararon 14.904 posiciones de los doce coches por modelo de altura. En la referencia se usó la superficie de carretera general y en la comparación se activaron los perfiles locales. El máximo absoluto de la diferencia entre diagonales dividida entre cuatro bajó de 16,20 a 6,68 mm. La máxima pendiente longitudinal pasó de 8,23 a 6,91 % y la transversal de 5,17 a 5,02 %. Es una comprobación de continuidad dentro del simulador. Faltan perfiles de calzada medidos en la calle.

El [ensayo a 120 Hz](../tools/pilar-drive.mjs) completó 288 recorridos con dirección automática, objetivos de 10 y 14 km/h, en seco y con 3 mm de agua. Ningún neumático perdió la carga por completo. La mínima fue 1.556 N. El error máximo del centro de la carrocería respecto a la trayectoria de referencia fue 49 cm. El margen mínimo a los aparcados fue 4,81 m y se comprobó el contacto con los bordillos en cada paso.

Se añadieron 192 recorridos que incluyen el tramo entre el paso de las palmeras y el cruce, con los mismos coches, firmes y velocidades. La distancia mínima a un vehículo estacionado en la plaza en línea de Diego fue 53,7 cm, inferior a los 1,30 m que se exigen en la zona de la miniglorieta. El ensayo conserva ese umbral en el cruce y comprueba por separado un margen de 45 cm en el tramo con aparcamiento. Ambos valores son criterios de prueba del simulador. Los siete coches aparcados dejaron más de 25 cm respecto al contorno de los bordillos modelados después de ajustar el inicio de la bahía oeste.

### Frenada al llegar al ceda

Se hicieron [144 pares de frenadas](../tools/pilar-brake.mjs) en los tres accesos. El eje delantero empieza 43 cm antes de la fila de marcas. El control mantiene el relieve y sustituye la adherencia de la pintura por asfalto. En cada pareja hubo contacto parcial de al menos una huella con la pintura.

| Agua | Velocidad inicial | Distancia con pintura | Diferencia frente al control | Casos con mayor recorrido |
| --- | ---: | ---: | ---: | ---: |
| 0 mm | 20 km/h | 1,665 a 2,365 m | −17 a +37 mm | 26 de 36 |
| 0 mm | 28 km/h | 3,186 a 4,382 m | −8 a +30 mm | 32 de 36 |
| 3 mm | 20 km/h | 2,387 a 3,309 m | −1 a +213 mm | 35 de 36 |
| 3 mm | 28 km/h | 4,709 a 6,099 m | +20 a +220 mm | 36 de 36 |

La diferencia cambia de signo en parte de la serie. Las distancias se refieren a esta entrada con velocidad impuesta y frenada inmediata, sin tiempo de reacción. No son recomendaciones de frenado.

### Llegadas simultáneas y circulación libre

En [256 casos de tres llegadas](../tools/pilar-traffic.mjs), con ocho combinaciones de destinos, ocho repartos de vehículos, en seco y con lluvia, se comparó la entrada despejada con la ocupación inicial por el jugador durante doce segundos. Los 768 agentes salieron del cruce. La última salida se registró a los 45,27 s. El margen mínimo entre carrocerías fue 1,66 m y frente al jugador detenido 7,52 m.

Con generación normal aparecieron alcances al oeste y conflictos en el acceso oriental y junto a coches aparcados. Se ajustaron la anticipación al frenar, los giros de salida y la ubicación de los estacionados. En los primeros 90 s se vieron terminar 499 de 593 giros. Al prolongar la observación sin generar más tráfico, 24 coches seguían parados tras dos minutos adicionales. En cuatro escenarios, un conductor que giraba desde Diego hacia Guillermo confundía el primero de la cola contraria con un obstáculo en su carril.

El [caso de regresión](../tests/pilar.test.ts) reproduce el bloqueo en seco y mojado. Se corrigió el seguimiento durante el giro que tiene la reserva de paso, solo cuando el otro coche espera en el carril de entrada al este, a tres metros o más de su marca. En la repetición de ese caso ambas carrocerías dejaron un margen mínimo de 1,82 m.

En la [repetición de 36 semillas por firme](../tools/pilar-free.mjs), 529 de los 605 coches completaron su giro en los primeros 90 s. Se dejó de generar tráfico y se siguió a los 76 restantes. Terminaron los 39 en seco y los 37 con lluvia, en un máximo de 54,34 s y 27,10 s adicionales respectivamente. En 203.548 comprobaciones de proximidad dentro de la zona no se detectó contacto entre coches ni contra los estacionados. Cambiar la circulación también afecta a la generación posterior de agentes. Por eso varía el número de giros con las mismas semillas.

Al duplicar las semillas de tráfico se detectaron dos contactos, uno en la salida lateral de Guillermo y otro en la boca del aparcamiento. El primer ajuste hizo que algunos coches se detuvieran demasiado tarde e invadieran la trayectoria del tráfico principal. Se adelantó la decisión de ceder y se mantuvo el giro cuando el vehículo ya no podía parar antes del cruce. Si hay coches saliendo por el pasillo estrecho, el tráfico que viene por Diego elige seguir hacia la miniglorieta antes de iniciar la maniobra.

En la serie final de 72 semillas por firme, 597 vehículos en seco y 595 con lluvia completaron los giros. Terminaron 1.044 en los primeros 90 s y los otros 148 en un máximo de 54,34 s adicionales sin generar nuevos agentes. Las 406.236 comprobaciones de proximidad no detectaron contacto en la zona de observación de 42 m de radio. No se ensayó la totalidad del pasillo ni la llegada de nuevos coches durante el vaciado de la cola.

En Pacuco Penichet se repitieron 16 semillas por firme. En Valeriano se completaron 448 salidas en 56 escenarios de bloqueo y 2.880 incorporaciones.

### Imagen y conducción local

![El disco con ocho radios en una captura nocturna del simulador con lluvia](media/pilar-noche.jpg)

Se probaron 14 vistas de la miniglorieta y tres de Pacuco Penichet en Chrome en cuatro condiciones, día seco, día con lluvia, noche con lluvia y noche en calidad baja. En cada planta se revisaron 10.227 puntos de calzada, 533 trazos y 2.562 posiciones de rueda. Las máximas diferencias de altura con la malla fueron de 16,36, 0,30 y 16,15 mm, respectivamente. Se corrigió la ocultación de la señal de STOP tras una palmera y se revisaron de nuevo las vistas desde la calle y la cabina. En Siete Palmas se comprobaron once vistas nocturnas de Valeriano bajo la lluvia. Desde Virgen del Pilar, Edge, Firefox y WebKit alcanzaron 17 km/h de noche en mojado y generaron el informe de sesión.

En Electron a 1920 × 1080 en un M2 Max, desde Diego de noche con lluvia, `node tools/benchmark-desktop.mjs --pilar-south --night --trace-startup --trace-frames` midió 8,03 s de carga de la calle en un perfil nuevo y 2,61 s al repetir. En ocho muestras por arranque, la frecuencia por muestra varió de 72,09 a 76,69 y de 77,21 a 83,52 imágenes por segundo. El intervalo más largo fue 26,4 ms entre los 1.650 registrados durante las muestras. La espera de preparación queda fuera de estos intervalos. Es una prueba corta en un solo equipo.

## Jardín y salidas de Valeriano

Pasaron la compilación, 600 pruebas de Node, cuatro de Python, Ruff y Prettier en los archivos revisados. El [extractor](../geo/palms.py) reprodujo la ficha de las dieciséis copas byte a byte. Los [ensayos de geometría](../tests/palms.test.ts) comprueban que cada nodo aparece una vez, que la junta de las 192 divisiones cierra y que los tres niveles mantienen las dimensiones. También verifican que la variante de fachada tenga clave propia y el firme conserve su programa cuando hay geometría mixta.

### Salida ocupada

La primera serie de 28 maniobras en seco dejó ocho escenarios por debajo del umbral de 40 cm, incluido un alcance en el enlace 56491 con el jugador detenido a 6 m. Tras la corrección se repitió el [ensayo](../tools/valeriano-spillback.mjs) con cuatro salidas, doce coches del jugador, siete posiciones de parada entre 1 y 19 m y dos destinos para la segunda tanda. El tráfico se integra a 30 Hz. A los 39 s el jugador inicia una aceleración programada de 1,6 m/s² hasta 6 m/s. La referencia se retira 37 m después del final de la curva.

| Firme | Casos | Coches que completaron la maniobra | Margen mínimo al jugador | Margen mínimo entre coches del tráfico | Último en salir tras liberar la vía |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seco | 672 | 5.376 de 5.376 | 99,45 cm | 165,08 cm | 56,67 s |
| Lluvia | 672 | 5.376 de 5.376 | 99,39 cm | 46,75 cm | 59,63 s |

En cada serie, 3.912 coches destinados a la salida bloqueada bajaron de 0,05 m/s durante la espera. Ninguno atravesó el punto de control antes de la liberación. La desaceleración máxima fue de 5 m/s². La [regresión breve](../tests/valeriano-spillback.test.ts) incluye 32 casos con una referencia de mapa que sigue apuntando al anillo. La prueba larga usa un obstáculo con trayectoria programada. Quedan por comprobar las detenciones imprevistas del jugador mientras cambia de carril y las colas con peatones en los cuatro pasos a la vez.

Se repitieron también los [256 repartos de destinos](../tools/valeriano-queues.mjs) con ocho coches por escenario en cada firme. Salieron los 4.096, con márgenes mínimos de 91,25 cm en seco y 171,83 cm bajo la lluvia. En [2.880 incorporaciones](../tools/valeriano-merge.mjs) con 0, 1 y 3 mm de agua, la separación mínima fue de 1,84 m. El [banco de conducción](../tools/valeriano-drive.mjs) completó 96 recorridos por los dos carriles y 192 cambios de carril con error lateral máximo de 29,86 cm. En Diego se repitieron los 96 recorridos y 192 frenadas de la sección siguiente. El margen mínimo al aparcamiento fue de 54,38 cm.

### Gráficos y tiempo de entrada

En Chrome local se comprobaron 18 vistas de Valeriano en cuatro condiciones, día seco, día lluvioso, noche lluviosa y noche seca en baja. Otras diez vistas cubrieron Pacuco y el paso de las palmeras con lluvia nocturna. La [inspección de los sectores cargados](../tools/check-orbit.mjs) encontró las ocho copas de cada zona una sola vez, con escala y sombras acordes con el modo elegido. Edge, Firefox y WebKit generaron el informe de conducción desde la entrada oeste de Valeriano de noche y con lluvia.

Con la [traza de inicio](ingenieria.md#primer-uso-de-los-materiales) en Electron, M2 Max, 1920 × 1080 y calidad alta en la entrada este de noche, se midió el lapso entre los rótulos «Iluminación de la calle» y «Vista trasera». Cada fila usa un perfil temporal nuevo y lo vuelve a abrir una vez.

| Serie | Lapso inicial | Carga inicial completa | Lapso al repetir | Carga completa al repetir |
| --- | ---: | ---: | ---: | ---: |
| Antes de separar las fachadas | 16,486 s | 24,357 s | 1,178 s | 3,400 s |
| Variante de fachadas | 2,609 s | 4,846 s | 1,146 s | 3,378 s |
| Segunda serie con la variante | 1,219 s | 3,481 s | 1,129 s | 3,372 s |

En el primer intervalo de 16,486 s, 15,942 s transcurrieron dentro de llamadas de WebGL de más de 2 ms. La espera se concentró al consultar el estado de los programas con `getProgramInfoLog`. El fragmento de una fachada con iluminación de cielo pasó de 114.261 a 83.266 caracteres. En el arranque completo de las tres series, las llamadas lentas a esa función sumaron 20,629 s, 2,139 s y 0,742 s. El perfil nuevo puede reutilizar cachés del sistema. Con estos ensayos no se puede atribuir toda la diferencia al cambio del material ni deducir tiempos puros de GPU.

## Pacuco Penichet y el paso de las palmeras

La [extracción](../geo/penichet.py) reprodujo byte a byte la [ficha](../core/penichet.json). Pasaron Ruff, Prettier, la compilación, 594 pruebas de Node y cuatro de Python. Las [cinco pruebas del cruce](../tests/penichet.test.ts) incluyen los sentidos de los ramales, el contacto de cada rueda sobre asfalto, media franja y franja entera, las dos trayectorias de giro, la espera del peatón y una incorporación bloqueada por el conductor en seco y en mojado.

### Firme y frenada

En [el banco de conducción](../tools/diego-drive.mjs) se recorren 102 m, incluido el enlace con la parada 76. Los doce coches, dos sentidos y 409 posiciones cada 25 cm producen 9.816 planos de apoyo por superficie. Con respecto al terreno previo a la corrección del perfil, la máxima torsión entre apoyos pasa de 20,75 a 4,82 mm y el cambio máximo de pendiente entre estaciones de 2,14 a 0,76 puntos porcentuales. La pendiente máxima resultante es del 8,85 %. Estas cifras miden la continuidad del modelo.

Los 96 recorridos con corrección de dirección a 24 y 34 km/h de consigna, en seco y con 3 mm de agua, terminaron con carga positiva en todas las ruedas. El error lateral máximo fue de 13,63 cm y la separación mínima de los coches aparcados, de 54,38 cm. En bajada se llegó a 36,59 km/h.

En las 192 frenadas se comparó cada combinación con otra idéntica donde se asignó a las marcas el agarre del asfalto. Se conservó su relieve. Se empieza con el eje delantero cerca de la barra y el freno a fondo. La distancia excluye la reacción del conductor.

| Velocidad inicial | Agua | Distancia hasta detenerse | Diferencia frente al control | Casos con más distancia |
|---|---:|---:|---:|---:|
| 24 km/h | 0 mm | 2,39 a 3,37 m | −0,13 a +55,21 mm | 20 de 24 |
| 24 km/h | 3 mm | 3,62 a 4,98 m | +0,12 a +0,58 m | 24 de 24 |
| 34 km/h | 0 mm | 4,73 a 6,68 m | +0,06 a +0,24 m | 24 de 24 |
| 34 km/h | 3 mm | 7,61 a 10,68 m | +0,60 a +1,38 m | 24 de 24 |

Se repitieron los 96 recorridos y 192 frenadas de la parada 76, además de los 48 giros a su aparcamiento. Quedan pendientes las mediciones de agarre y escorrentía en la calle.

### Tráfico y geometría visible

El primer barrido en mojado detectó un alcance al final de la cola en la semilla 20. Se añadió una reserva en función de la velocidad relativa. En el [barrido final](../tools/diego-traffic.mjs), con 128 semillas por estado, tres densidades alternas y 90 s a 30 Hz por sesión, se completaron 256 cruces peatonales. Hubo 45.902 comparaciones coche-peatón en seco y 43.862 en mojado. Ningún contacto detectado con peatones, otros coches o vehículos aparcados en el área de observación. En este tramo no se ensayó la guagua.

Se corrigieron dos invasiones de la calzada y las alturas de los rebajes de la isleta. En cada uno de los cuatro modos, [el sondeo de los triángulos](../tools/check-doble.mjs) cubrió 8.863 puntos de calzada, 208 centros de trazos y 400 puntos de acera. Las discrepancias máximas frente al modelo fueron de 16,17 mm, 0,38 mm y 4,75 mm, respectivamente. Ningún punto faltante ni fuera de tolerancia. Se verificaron 14 vistas en Chrome en cada modo, de día, con lluvia, de noche con lluvia y de noche en calidad baja. También pasaron nueve vistas nocturnas con lluvia de Valeriano en Siete Palmas. Edge, Firefox y WebKit generaron el informe saliendo desde el sur del paso a las 22:38.

![Paso de Diego Betancor Suárez desde el acceso oriental con lluvia y alumbrado](media/rain-night-diegoPenPaso.jpg)

### Rendimiento local desde el norte

Dos arranques de Electron con el mismo perfil temporal en Apple M2 Max, a 1.920 × 1.080, calidad alta, lluvia nocturna y tráfico alto. La carga de la conducción tardó 8,649 s y 2,583 s, aparte del menú. Las 16 muestras cortas registraron entre 57,94 y 62,64 imágenes por segundo. De 1.298 intervalos entre fotogramas, el mayor fue de 33,4 ms. Faltan pruebas sostenidas en equipos de menor potencia.

```sh
node --import tsx --test tests/penichet.test.ts
node --import tsx tools/diego-drive.mjs --penichet
node --import tsx tools/diego-traffic.mjs 128 --penichet
node --import tsx tools/diego-drive.mjs --giro
node --import tsx tools/diego-giro.mjs
node tools/park-front.mjs --saramago --night --rain diegoPenNorth diegoPenSouth diegoPenStop diegoPenMain diegoPenBar diegoPenPlan diegoPenPaso diegoPenPalm diegoPenBlocks diegoPenTurn diegoGiroMark diegoGiroPlan diegoGiroNorth diegoGiroSouth
node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --palmeral-south
node tools/benchmark-desktop.mjs --palmeral-north --night --trace-frames
```

## Retención y frenada en pendiente

El [ensayo de estacionamiento](../tools/parking-hold.mjs) combina los doce modelos con suelo seco o mojado y 21 salidas. Se usaron doce de Diego Betancor Suárez, las dos de la vía de servicio del colegio, dos de Alférez Provisional, las cuatro entradas a Valeriano García Vilela y el paseo de Pintor Felo Monzón.

- En los 504 casos el coche permaneció dos segundos en punto muerto con el freno de mano. Ninguna rueda delantera aportó fuerza longitudinal. La rueda más exigida utilizó el 42,81 % de su adherencia calculada.
- Las pendientes del plano de las cuatro ruedas estuvieron entre −9,88 % y +9,64 %. En las 480 salidas con más de un 3 % en valor absoluto, al soltar el freno sin dar gas el coche rodó cuesta abajo al menos 11,6 cm durante el primer segundo.
- En otros 504 intentos se partió a 2 m/s en el sentido de bajada y se aplicaron ambos frenos. Todos terminaron parados. La distancia máxima en este ensayo sin tiempo de reacción fue de 46,51 cm.

Se probaron aparte 288 combinaciones con rampas artificiales del 19 %, fuera de las 21 salidas. El ensayo dura tres segundos y mantiene el mismo material bajo cada rueda. La tabla muestra cuántos coches se desplazaron en mojado solo con el freno de mano.

| Sentido | Traseras en asfalto | Una trasera en pintura | Dos traseras en pintura |
|---|---:|---:|---:|
| Bajada | 0 de 12 | 5 de 12 | 9 de 12 |
| Subida | 0 de 12 | 0 de 12 | 0 de 12 |

En seco o con el pedal a fondo además de la palanca, los doce modelos permanecieron inmóviles. Antes del cambio el compacto asignaba unos 780 N de retención a cada rueda delantera libre en la bajada mojada. Con las dos ruedas traseras sobre pintura, la adherencia disponible en ese eje resulta insuficiente. Se comprobó también que el coche vuelve a detenerse al aplicar el pedal y que el rebote de carga al empezar a deslizar no bloquea la carrocería en fotogramas alternos. Los ensayos son del [modelo físico](ingenieria.md#aparcamiento-y-freno-de-mano) y no representan distancias ni garantías de sujeción de un coche real.

## Coste gráfico en Hoya y Siete Palmas

Se comparó la revisión anterior `f836a86` con los cambios de aparcamiento, fachadas y sombras. [El contador](../tools/street-cost.mjs) usa Chrome local a 1.360 × 808, calidad alta, cámara del conductor y tráfico de semilla 42. Se mantiene la misma posición y se dibujan seis fotogramas previos y seis medidos. Las cifras acumulan todas las cámaras y las pasadas de sombra. Miden geometría enviada a WebGL, sin estimar el tiempo que ocupa cada objeto en la GPU.

| Salida | Envíos antes → ahora | Triángulos antes → ahora | Reducción de triángulos |
|---|---:|---:|---:|
| Parada 76 norte, lluvia nocturna | 12.696 → 8.738 | 32.605.651 → 21.098.547 | 35,3 % |
| Parada 76 sur, día seco | 9.365 → 8.407 | 23.279.828 → 19.560.400 | 16,0 % |
| Paso doble sur, lluvia nocturna | 14.543 → 9.417 | 40.361.678 → 24.013.089 | 40,5 % |
| Valeriano este, lluvia nocturna | 5.942 → 5.284 | 38.480.910 → 30.553.179 | 20,6 % |

![Vista diurna fija desde el sur de la parada 76 con la fila de estacionamiento a la derecha](media/diego-76-fila.jpg)

En la 76 norte se conservaron los 47 coches. De ellos, 43 se dibujaron con la malla de distancia. Al cambiar únicamente los coches, la escena pasó de 32,61 a 24,34 millones de triángulos. La agrupación de fachadas la redujo a 23,00 millones a cambio de 342 envíos adicionales. Suspender el mapa de sombras solar a oscuras evitó otros 1,91 millones en los seis fotogramas. Esta última diferencia afecta sobre todo al arranque y al reloj detenido. En el resultado quedan 5,51 millones para el reflejo del firme, 3,38 para las sombras de los faros, 2,40 para la captura cúbica, 2,13 para los espejos y 7,68 para la cámara principal.

En las cuatro capturas, como máximo 233 de 1.098.880 píxeles cambiaron más de 40 niveles en algún canal RGB de ocho bits. Una segunda ejecución de la referencia no dio ningún cambio sobre ese umbral. Esta comparación fija no evalúa los cambios de silueta durante la marcha. Las [pruebas geométricas](../tests/row-models.test.ts) cotejan cada vértice seleccionado en las doce carrocerías inclinadas con dos ajustes de suspensión.

Con `npm run dev` en el puerto 5173 se puede repetir la comparación de las cuatro vistas y el [ejercicio de teclado](uso.md#freno-de-mano-en-pendiente).

```sh
node --import tsx tools/parking-hold.mjs
node tools/street-cost.mjs --giro-north --night --rain
node tools/street-cost.mjs --giro-south
node tools/street-cost.mjs --doble-south --night --rain
node tools/street-cost.mjs --valeriano-east --night --rain
node tools/streaming.mjs http://127.0.0.1:5173/ --giro-south --night --neutral
```

### Pruebas a 1080p y conducción en navegador

Se ejecutó [la prueba de Electron](../tools/benchmark-desktop.mjs) en Apple M2 Max a 1.920 × 1.080, calidad alta, lluvia a las 22:38 y tráfico alto. Se ensayó la salida desde cabina, una aceleración breve y una frenada. Cada fila contiene dos sesiones de ocho muestras cada una. El primer arranque usa perfil nuevo, sin limpiar la caché del sistema operativo.

| Punto de partida | Carga inicial y repetida | Imágenes por segundo de las muestras | Intervalos de más de 50 ms | Máximo |
|---|---:|---:|---:|---:|
| Parada 76 norte | 3,013 s y 2,935 s | 48,35 a 56,24 | 1 de 1.090 | 51,6 ms |
| Valeriano este | 15,575 s y 3,400 s | 54,38 a 60,53 | 0 de 1.245 | 27,0 ms |

En el primer arranque de Valeriano transcurrieron 10,015 s entre los rótulos de iluminación de la calle y vista trasera. Hay que separar el tiempo de compilación de materiales y de preparación de las cámaras para localizar la causa. Estas sesiones cortas no establecen una tasa sostenida.

En Chrome se revisaron 19 vistas de Hoya de día, con lluvia, con lluvia nocturna y de noche en calidad baja. También se ensayaron nueve vistas nocturnas de Valeriano con lluvia. En las dos salidas de la 76 y en la entrada este de Valeriano se comprobaron las teclas de freno de mano, punto muerto, rodadura sin acelerar y detención con el pedal. Edge, Firefox y WebKit llegaron a 23, 24 y 23 km/h respectivamente y generaron informe en la prueba de conducción desde el sur del paso doble.

## Parada 76 y giro al aparcamiento

Las pruebas cubren tres salidas de [Diego Betancor Suárez](uso.md#la-parada-76-y-el-acceso-norte) en el mapa actual. Los valores proceden del simulador. Faltan mediciones de frenada, aceleración lateral, geometría y tiempos del servicio en la calle.

### Conducción del acceso norte

El [ensayo de calle](../tools/diego-drive.mjs) usa 100,4 m de vía con una consigna fija por recorrido. El [ensayo de giro](../tools/diego-giro.mjs) parte del paso, atraviesa el acceso oblicuo y alcanza los últimos 1,6 m de una guía de 110,09 m en la vía de servicio. Un regulador controla acelerador y freno. El volante sigue un punto adelantado desde el eje trasero. El coche se integra a 120 Hz con la dirección, los neumáticos y la suspensión del juego. En ambas pruebas se usaron las doce carrocerías, en seco y con 3 mm de agua.

| Medida | Calle en ambos sentidos | Giro a la derecha |
|---|---:|---:|
| Consignas | 24 y 34 km/h | 10 y 14 km/h |
| Recorridos completos | 96 | 48 |
| Error lateral máximo del centro de la carrocería | 5,80 cm | 39,19 cm |
| Distancia mínima a un turismo aparcado | 85,29 cm | 44,44 cm |
| Carga mínima por rueda | 1.575 N | 1.551 N |
| Contactos detectados con bordillos | 0 | 0 |

Al revisar los 9.648 planos de apoyo apareció un margen de solo 4,26 cm con uno de los coches al este de la parada. Tras centrar el carril en la zona estrecha y acercar los dos coches en línea al bordillo, el barrido geométrico dio 82,96 cm como mínimo. El ajuste transversal local sobre el MDT bajó el máximo de pendiente lateral de 2,91 % a 1,93 % y el máximo de residuo diagonal de 6,61 a 1,99 mm frente a la superficie de referencia.

Se hicieron 96 pares de frenadas desde las dos líneas de detención, con y sin el efecto de la pintura. Con 3 mm de agua la distancia adicional fue de 0,13 a 0,65 m a 24 km/h y de 0,54 a 1,46 m a 34 km/h. En seco a 24 km/h solo 21 de los 24 pares dieron una diferencia positiva. Los resultados dependen de la trayectoria de cada rueda sobre la pintura.

### Servicio entre las paradas 76 y 74

El [ensayo de la guagua](../tests/diego-giro.test.ts) recorre las dos paradas en el orden de la [línea 24](https://www.guaguas.com/lineas/24/1000). Los puntos de apertura distan 316,02 m a lo largo de la trayectoria de 16 aristas. Se repitió a 30, 60 y 120 Hz en seco y en mojado. Se comprobó que las puertas se abren en parado, que el autobús respeta al peatón y que recupera la parada cuando el jugador despeja el carril.

Con [tráfico](../tools/diego-traffic.mjs) se probaron 128 semillas por firme, alternando tres densidades y los dos lados de observación. En 256 ejecuciones de 90 s a 30 Hz se completaron 256 cruces peatonales y otras tantas aperturas y salidas de la 76. Hubo 170.602 comprobaciones de solapamiento entre vehículo y peatón, incluidas 103.234 con la guagua. No se detectaron contactos entre vehículos, con los coches aparcados ni con el peatón en la ventana examinada. Se repitieron 256 ejecuciones en el paso doble y 32 en cada una de las zonas de Sargento y de la 74.

### Vistas del acceso norte

En Chrome se generaron 16 vistas por configuración, de día en seco y con lluvia, de noche con lluvia y de noche en calidad baja. El [análisis de malla](../tools/check-doble.mjs) encontró firme en 9.395 puntos nuevos, acera en 1.046 y pintura en 235, sin huecos en la muestra. El residuo vertical máximo del firme fue de 16,2 mm, incluida la pintura elevada. Se revisó la separación entre el zigzag y las letras tras detectar un trazo que cruzaba la palabra BUS. Se repitieron nueve vistas de Valeriano García Vilela en Siete Palmas. Edge, Firefox y WebKit abrieron la salida desde el sur, circularon y generaron el informe de noche con lluvia.

En Electron, sobre Apple M2 Max a 1.920 × 1.080, la salida norte con lluvia nocturna y tráfico alto tardó 10,270 s con perfil nuevo y 3,020 s al reutilizarlo. De 965 intervalos de imagen, tres superaron 50 ms y el máximo fue 58,6 ms. Las ocho muestras de cada sesión dieron entre 43,1 y 49,3 imágenes por segundo. Queda por reducir el coste de esta vista y repetir la medida en otras GPU y durante recorridos largos.

### Repetición de la prueba de la 76

Con el servidor en el puerto 5173, los navegadores instalados y la aplicación compilada, desde la raíz se usaron los siguientes comandos. El de capturas se repite con `--rain`, con `--night --rain` y con `--low --night`.

```sh
node --import tsx --test tests/diego-giro.test.ts tests/diego-norte.test.ts
node --import tsx tools/diego-drive.mjs --giro
node --import tsx tools/diego-giro.mjs
node --import tsx tools/diego-traffic.mjs 128 --giro
node --import tsx tools/diego-traffic.mjs 128 --doble
node --import tsx tools/diego-traffic.mjs 16 --mini
node --import tsx tools/diego-traffic.mjs 16 --parada
node tools/park-front.mjs --saramago diegoGiroMark diegoGiroPlan diegoGiroStop diegoGiroBus diegoGiroWait diegoGiroTurn diegoGiroDeck diegoGiroBlocks diegoGiroShelter diegoGiroNorth diegoGiroSouth diegoGiroInlet diegoDoblePlan diegoDobleBus diegoDobleWait diegoDobleRefuge
node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --giro-south
node tools/benchmark-desktop.mjs --giro-north --night
```

## Incorporaciones y fachadas de Valeriano

El 23 de diciembre de 2026 se reprodujo una incorporación prematura en la arista 26540. Con el jugador pasando al interior a 18 km/h de consigna, el coche de la entrada avanzaba más allá de la espera mientras el jugador seguía a unos 22 m de la unión. En el caso más ajustado, con 1 mm de agua seleccionado, quedaron 2,4 cm entre carrocerías. Se cambió [el cálculo de la espera](ingenieria.md#encuentro-del-jugador-con-una-incorporación) y se repitió la prueba.

### Cruce de la divisoria

El [ensayo](../tools/valeriano-merge.mjs) aplica volante y pedales a 30 Hz con cuatro pasos de física de 120 Hz por orden. Para cada firme hay 192 trayectorias del jugador, con las doce carrocerías, cuatro entradas, los dos sentidos del cambio y consignas de 18 y 26 km/h. El cambio hacia el exterior comienza 39 m antes de la unión y el paso al interior comienza 18 m antes. El conductor sigue una referencia sobre el anillo y no reacciona al otro coche. Se repite cada trayectoria haciendo llegar al otro vehículo cuando faltan 14, 22, 30, 36 o 39 m de arco exterior. La separación se mide entre rectángulos orientados cada 1/30 s.

| Agua seleccionada | Incorporaciones completadas | Bajaron de 0,1 m/s antes de entrar | Separación mínima | Error radial máximo del jugador |
|---|---:|---:|---:|---:|
| 0 mm | 960 de 960 | 868 | 1,554 m | 0,289 m |
| 1 mm | 960 de 960 | 848 | 1,545 m | 0,298 m |
| 3 mm | 960 de 960 | 848 | 1,545 m | 0,299 m |

En los 2.880 encuentros el otro vehículo se incorporó después de pasar el jugador. Los resultados incluyen instantes de llegada nuevos respecto al ensayo inicial, que usaba cuatro distancias y dos firmes. La columna de agua indica el ajuste del jugador. La película local depende de la rasante y del material. Los vehículos ambientales usan la variante seca o mojada del controlador. La [regresión de colas](../tools/valeriano-queues.mjs) mantuvo las 2.048 salidas por firme y los márgenes de la [prueba anterior](#tráfico-y-retorno-al-exterior). Quedan por contrastar las reacciones con tráfico real.

### Geometría y rendimiento

Las [pruebas de los edificios](../tests/vilela.test.ts) exigen una sola instancia de cada parte, el número de plantas del registro, la superficie de los siete patios y la ausencia de huecos de ventana en medianeras completamente tapadas. Se corrigieron dos defectos durante la inspección. La fachada curva se quedaba sin ventanas al tratar cada segmento corto como un frente. Además, la ruta de dibujo de los patios de Fondos del Segura omitía los nuevos remates.

En Chrome se generaron 19 vistas por configuración, en seco de día, con lluvia de día y de noche y en calidad baja de noche. Se comprobaron 16.945 puntos del anillo y 90 de las cubiertas por configuración. El [sondeo de la malla](../tools/check-orbit.mjs) comprobó los 45 remates y un punto contiguo en cada azotea. En calidad baja comprobó la cubierta en ambas posiciones. No se detectaron huecos. En las ocho vistas de Hoya del Enamorado se repitió el sondeo de 19.799 puntos del paso doble y 9.990 de la miniglorieta, de noche y con lluvia. Los 96 recorridos por Diego Betancor Suárez y 48 por el aparcamiento conservaron como mínimo 1,946 y 0,757 m de distancia a los coches aparcados.

![Los dos carriles de la glorieta y la esquina noroeste en el simulador](media/vilela-fachadas.jpg)

Desde la entrada sur de Valeriano se completaron arranque, conducción y generación de informe con 1,9 mm de agua a las 22:38 en Edge, Firefox y WebKit. Pasaron 576 pruebas de Node, cuatro de Python, la compilación, Ruff, Prettier y la reproducción del registro geográfico. Vite avisó del tamaño de los módulos.

En Electron sobre Apple M2 Max, a 1.920 × 1.080 y con lluvia nocturna, la escena de la entrada este tardó 12,91 s desde la selección con un perfil nuevo y 3,49 s al repetir. El intervalo más largo entre fotogramas de las 1.195 muestras fue de 33,1 ms. Son dos ensayos breves de una sola máquina. El intervalo entre llamadas de dibujo incluye la planificación del navegador y no mide directamente el tiempo de GPU.

### Repetición de los encuentros

Para la medición se necesitan los archivos de [Catastro](../geo/palmas.json) y del [PNOA](../geo/north.json) en `.cache`. El generador comprueba las sumas de los originales. Las pruebas gráficas usan el servidor de desarrollo local en el puerto 5173. La de Electron requiere una compilación previa.

```sh
.venv/bin/python geo/vilela.py --check
node --import tsx --test tests/vilela.test.ts tests/valeriano-orbit.test.ts
node --import tsx tools/valeriano-merge.mjs
node --import tsx tools/valeriano-queues.mjs
node --import tsx tools/valeriano-queues.mjs --rain
node --import tsx tools/diego-drive.mjs --doble
node --import tsx tools/diego-drive.mjs --aisle
node tools/park-front.mjs --avenue --night --rain paseoFrontNorth paseoFrontEast paseoFrontDrive paseoFrontWest paseoFrontSouth paseoFrontCourt paseoOrbitDriver paseoOrbit paseoFrontSky paseoOrbitWait paseoOrbitBack paseoRing paseoArm0 paseoArm1 paseoArm2 paseoSouth paseoGiveWay paseoBus paseoFoot
node tools/park-front.mjs --saramago --night --rain diegoDoblePlan diegoDobleBus diegoDobleAisle diegoDobleNose diegoDobleNorth diegoDobleWait diegoMiniWait diegoMiniPlan
node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --valeriano-south
node tools/benchmark-desktop.mjs --valeriano-east --night
```

## Paso doble de Diego Betancor Suárez

En [Hoya del Enamorado](uso.md#doble-paso-en-diego-betancor-suárez) se comprobaron las dos calzadas por separado y la transición a pie entre ellas. El criterio geométrico se aplica al modelo. El [contraste cartográfico](palmas.md#dos-pasos-al-norte-de-sargento-provisional) sigue pendiente de comprobación en la calle.

### Conducción y adherencia

El [ensayo a 120 Hz](../tools/diego-drive.mjs) usa las doce carrocerías, consignas de 24 y 34 km/h, calzada seca y 3 mm de agua. Son condiciones de ensayo del simulador. Se recorrieron 126 m en cada sentido en la calle y 92 m en el sentido de circulación de la vía lateral. Se corrigió la asignación al último tramo oblicuo cuando el vehículo seguía por la calle hacia el sur. Se conservó la comprobación de vía durante todo el recorrido.

| Magnitud | Calle | Vía del aparcamiento |
|---|---|---|
| Recorridos completados | 96 | 48 |
| Error lateral máximo del centro de la carrocería | 2,65 cm | 2,01 cm |
| Holgura mínima con coches estacionados | 1,946 m | 0,757 m |
| Carga mínima por rueda | 1.626 N | 1.793 N |
| Muestras del plano de apoyo | 12.120 | 4.428 |
| Residuo diagonal máximo antes y después del ajuste | 6,46 y 2,40 mm | 4,57 y 4,03 mm |

Se compararon 144 pares de frenadas, repitiendo el mismo estado inicial con y sin el efecto de la pintura. Con agua, la distancia creció entre 0,11 y 1,45 m en la calle y entre 0,36 y 1,51 m en la lateral. En esta última se tomó como referencia el comienzo de las franjas, pues no se identificó una línea transversal equivalente. El apoyo puede ser parcial incluso en el máximo de la maniobra. [La prueba por rueda](../tests/diego-norte.test.ts) compara por separado 432 posiciones sin pintura, con media huella y con la huella cubierta.

### Tráfico y línea 24

En las primeras 64 semillas se detectaron tres contactos entre coches junto a la entrada este con lluvia. Se corrigieron las trayectorias y la espera en el enlace. Una prueba independiente detectó que la guagua soltaba el freno antes de que el peatón alcanzara el refugio. El umbral de 9,7 m descartaba la petición pese a que la guagua todavía estaba detrás de la línea. Se corrigió ese caso y se comprobó la espera, la salida y la apertura de puertas en la 74 a 30, 60 y 120 Hz en ambos firmes.

En la [prueba de tráfico](../tools/diego-traffic.mjs) se alternó el lado de partida del peatón. Con 128 semillas por firme, tres densidades y 90 s por sesión a 30 Hz, se completaron 256 cruces dobles en seco y 256 en mojado. Se hicieron 535.758 comparaciones de envolventes de vehículos con el peatón, de ellas 159.797 de la línea 24. No se detectaron solapamientos con el peatón, los coches estacionados ni entre vehículos en la ventana examinada. Se repitieron 16 semillas por firme en la miniglorieta y en la parada 74. La guagua abrió y salió en las 64 sesiones.

### Escena y navegadores

En Chrome se generaron doce vistas en cada condición. Se probó de día en seco y con lluvia, de noche con lluvia y de noche en calidad baja. El primer sondeo confundió tapas de contenedores con elevaciones del pavimento. El [sondeo actual](../tools/check-doble.mjs) inspecciona el lote de suelo de los sectores. Los volúmenes de los contenedores y farolas se prueban aparte. Por configuración se verificaron 17.793 posiciones de calzada, 1.812 de aceras y refugio y 194 de pintura. Desviaciones máximas frente al modelo de 16,88, 11,38 y 0,72 mm respectivamente. No hubo huecos en estas muestras ni desbordamientos del presupuesto de luces. Se repitieron nueve vistas de Valeriano con lluvia nocturna en Siete Palmas. Edge, Firefox y WebKit cargaron el acceso desde el aparcamiento, alcanzaron 15, 15 y 16 km/h con agua y generaron el informe.

![Un turismo espera ante el paso lateral de noche y con lluvia en el simulador](media/diego-doble-lateral.jpg)

En Electron sobre Apple M2 Max, a 1.920 × 1.080 y de noche con lluvia, la carga desde el sur tardó 16,07 s con perfil nuevo y 3,18 s al repetir. El intervalo más largo de las 1.332 muestras de ambos arranques fue de 34,9 ms. Es una prueba corta en un único equipo. Faltan rutas largas y comparaciones con otras GPU.

### Repetición del ensayo en Hoya

Con los datos preparados y el servidor local de Vite en el puerto 5173 para las vistas, desde la raíz del proyecto se usaron estos comandos. Para las otras tres series de Chrome se añadieron `--rain`, `--rain --night` y `--low --night` por separado.

```sh
node --import tsx --test tests/diego-norte.test.ts
node --import tsx tools/diego-drive.mjs --doble
node --import tsx tools/diego-drive.mjs --aisle
node --import tsx tools/diego-traffic.mjs 128 --doble
node --import tsx tools/diego-traffic.mjs 16 --mini
node --import tsx tools/diego-traffic.mjs 16 --parada
node tools/park-front.mjs --saramago diegoDoblePlan diegoDobleRefuge diegoDobleWait diegoDobleAisle diegoDobleNorth diegoDobleSouth diegoDobleWest diegoDobleNose diegoDobleDeck diegoDobleEast diegoDobleBus diegoDobleBusHigh
node tools/park-front.mjs --avenue --night --rain paseoOrbit paseoOrbitBack paseoArm0 paseoArm1 paseoArm2 paseoRing paseoSouth paseoBus paseoFoot
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --doble-west
node tools/benchmark-desktop.mjs --doble-south --night
```

## Dos carriles en Valeriano García Vilela

Ensayos del 23 de diciembre de 2026 con map-261220 y gc-mdt-1. Pasaron 565 pruebas de Node, cuatro de Python, la compilación, Prettier y Ruff. Vite avisó del tamaño de los módulos de JavaScript. Al regenerar las [lecturas de los márgenes](../core/valeriano-border.json) y el [registro de vegetación](../core/canopy.json) se obtuvieron archivos idénticos byte a byte. Se conservan las 239 lecturas anteriores y se agregan 18 de la glorieta.

### Tráfico y retorno al exterior

Las [pruebas del planificador](../tests/valeriano-orbit.test.ts) recorrieron los dieciséis pares de entrada y salida en cada firme. Siete pasaron por el interior con el anillo libre. También se ensayó la cuarta salida desde los cuatro brazos, en seco y en mojado, con el jugador a la misma altura en el carril exterior durante toda la ventana de retorno. En los ocho casos el coche siguió por dentro, dio una vuelta adicional y tomó la salida prevista desde el exterior. Se comprobó el ángulo recorrido alrededor del centro, independiente de la orientación de la carrocería al virar.

En la [prueba de llegadas simultáneas](../tools/valeriano-queues.mjs) cuatro turismos llegaron a la vez, uno por brazo. Se ensayaron las 256 combinaciones de destinos. A partir del segundo ocho se incorporó otro coche por brazo hacia la segunda salida cuando quedaban 9 m libres para situarlo. Se siguió cada turismo hasta el 96 % del enlace de salida. Se compararon rectángulos orientados a 30 Hz.

| Firme | Vehículos que salieron por su enlace | Usaron el interior | Vueltas adicionales | Separación mínima entre carrocerías | Última salida |
|---|---:|---:|---:|---:|---:|
| Seco | 2.048 de 2.048 | 448 | 110 | 0,50 m | 79,77 s |
| Mojado | 2.048 de 2.048 | 448 | 0 | 1,06 m | 72,70 s |

Al principio se exigía una vuelta adicional en ambos firmes en este ensayo. En mojado cambiaron los tiempos de llegada y todos encontraron hueco. Se conservó la misma secuencia y se separó el requisito de vuelta adicional en la prueba con obstrucción deliberada.

Con [tráfico ambiental](../tools/valeriano-traffic.mjs) se simularon 128 semillas por firme en la glorieta y otras 128 por firme en el extremo norte del paseo, con tres densidades y 90 segundos a 30 Hz por caso. En la tabla se cuentan vehículos distintos dentro de cada sesión, salvo la última columna, que cuenta intentos aplazados. Al terminar el intervalo todavía había coches circulando.

| Firme | Entraron | Salieron | Alcanzaron el interior | Iniciaron el retorno | Salidas aplazadas |
|---|---:|---:|---:|---:|---:|
| Seco | 1.144 | 994 | 299 | 273 | 41 |
| Mojado | 1.143 | 1.010 | 294 | 285 | 6 |

El registro no detectó solapamientos en las zonas ensayadas. Incluye coches, aparcados y peatones próximos, con 4.093.454 comprobaciones entre vehículos y peatones en la glorieta. Los resultados dependen del controlador, la distribución de destinos y las semillas. No son aforos.

### Dirección y agarre por rueda

El [ensayo de conducción](../tools/valeriano-drive.mjs) aplica volante y pedales a 30 Hz con la física del jugador a 120 Hz. Tras 96 recorridos de dos vueltas por carril fijo, se probaron 48 recorridos de dos vueltas con dos cambios de carril por vuelta. Cada fila reúne los doce coches y 48 cambios. La holgura se mide entre las esquinas de la carrocería y los límites radiales. La carga se compara con el apoyo estático de cada rueda después de los primeros 0,4 s.

| Consigna | Agua | Error radial máximo | Carga mínima | Holgura mínima | Aceleración lateral máxima |
|---|---:|---:|---:|---:|---:|
| 20 km/h | 0 mm | 0,206 m | 82,3 % | 1,55 m | 2,55 m/s² |
| 20 km/h | 3 mm | 0,207 m | 82,3 % | 1,55 m | 2,30 m/s² |
| 26 km/h | 0 mm | 0,288 m | 71,6 % | 1,49 m | 3,07 m/s² |
| 26 km/h | 3 mm | 0,299 m | 71,6 % | 1,48 m | 3,08 m/s² |

Todos los coches tocaron pintura en cada configuración. Se repitieron las [576 frenadas de los seis pasos](#frenada-en-los-seis-pasos-de-valeriano) y los [432 recorridos de la miniglorieta en Hoya](#miniglorieta-de-sargento-provisional). Las velocidades son consignas del ensayo virtual.

### Cobertura de la plaza y luces

Se comprobaron doce vistas de Siete Palmas en cada configuración de Chrome, de día en seco y con lluvia, de noche con lluvia y de noche en calidad baja. En la semilla 17 con observador en el centro, el turismo blanco inicia el cambio al interior con el intermitente izquierdo. A los 32,1 segundos se ve la señal derecha antes de volver. A los 36,1 s en seco aplaza la salida y apaga el intermitente. Con lluvia encuentra un hueco. La [comprobación de las ópticas](../tools/check-orbit.mjs) lee la emisión de las dos luces del modelo en la fase encendida del destello.

![Turismo que regresa al carril exterior en lluvia nocturna en el simulador](media/valeriano-retorno.jpg)

Se contrastaron 16.945 puntos de la malla por configuración. Se midieron 15.120 del firme, 217 de los arcos exteriores, 201 del bordillo y 1.407 de las aceras. Las diferencias respecto al modelo quedaron por debajo de un milímetro en la calzada y 22 mm en las aceras, incluidos los alcorques. Un primer barrido confundió varios troncos con el suelo. En las aceras se excluyen caras con más de 9 cm de desnivel entre vértices y se comprueban por separado los contactos de los 19 árboles con los doce coches. Se ajustaron los marcos de los alcorques a la inclinación del pavimento. La inspección visual también detectó que las rodadas recibían el acabado metálico de las rejillas. Se separó ese material y se repitieron las capturas. Las distancias entre la malla y el modelo no cuantifican la precisión respecto a la calle real.

Se verificaron otras ocho vistas nocturnas de Hoya con la línea 24 y lluvia. En el acceso norte a Valeriano, Edge 159, Firefox 162 y WebKit 27.2 generaron el informe de conducción en local con agua y salida a las 22:38.

En Electron con Apple M2 Max, 1.920 × 1.080, cabina, tráfico alto y lluvia a las 22:38, la entrada este tardó 16,39 s en cargar con perfil nuevo y 3,38 s al repetir. Entre las fases de iluminación de calle y vista trasera pasaron 10,79 s en la primera ejecución y 1,15 en la segunda. En 1.197 intervalos el máximo fue 27 ms. Las medias por muestra fueron de 53,36 a 58,54 imágenes por segundo. El ensayo breve incluye aceleración, frenada y tiempo en parado. Queda por medir la fluidez de recorridos largos.

### Repetición de las pruebas de los dos carriles

Se usaron los archivos de [geo/north.json](../geo/north.json) y la capa lp-1 en local. La [regeneración de copas](../geo/canopy.py) requiere también los recortes de las otras calles. Para las capturas, con el servidor de desarrollo en el puerto 5173, repite el comando de la avenida con `--rain`, `--night --rain` y `--low --night`.

```sh
.venv/bin/python geo/valeriano.py
.venv/bin/python geo/valeriano_border.py
.venv/bin/python geo/canopy.py
npm run build
npm test
.venv/bin/python -m unittest discover geo
node --import tsx tools/valeriano-drive.mjs
node --import tsx tools/radiales-drive.mjs
node --import tsx tools/mini-drive.mjs
node --import tsx tools/valeriano-queues.mjs
node --import tsx tools/valeriano-queues.mjs --rain
node --import tsx tools/valeriano-traffic.mjs 128
node --import tsx tools/valeriano-traffic.mjs 128 --rain
node tools/park-front.mjs --avenue paseoOrbit paseoOrbitDriver paseoOrbitWait paseoOrbitBack paseoRing paseoArm0 paseoArm1 paseoArm2 paseoSouth paseoGiveWay paseoBus paseoFoot
node tools/park-front.mjs --saramago --night --rain diegoMiniPlan diegoMiniBus diegoMiniWait diegoMiniNorth diegoMiniSouth diegoParadaPlan diegoBus diegoPlan
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --valeriano-north
node tools/benchmark-desktop.mjs --valeriano-east --night
```

## Miniglorieta de Sargento Provisional

El 23 de diciembre de 2026 se reprodujo [mini.json](../core/mini.json) con el PBF de Canarias y los tres recortes de Parque Atlántico. La comparación fue idéntica byte a byte. El SHA-256 fue `a128f55e5f32cec577386a802f463df056dfa5fe319faee5405a9ad0bb991093`. Los [nueve casos del núcleo](../tests/mini.test.ts) incluyen una comprobación de la proporción de pintura a tres distancias del borde, con cada rueda girada, doce vehículos y dos sentidos.

### Conducción y contacto

El [ensayo](../tools/mini-drive.mjs) compara la misma trayectoria sobre el perfil anterior y el nuevo. En 16.908 muestras por perfil, el residuo diagonal máximo entre ruedas pasó de 20,13 a 4,92 mm y la pendiente longitudinal máxima del 9,37 al 7,88 %. En el tramo contiguo de la parada, la inclinación transversal máxima quedó en el 2,69 % frente al 1,94 % medido en la revisión anterior. Queda por contrastar el peralte en campo.

El primer giro desde el sur hacia el este era demasiado cerrado. En el giro desde el este hacia el sur, un vehículo alcanzó el bordillo a 14 km/h. Se amplió el primer arco y se ajustó el conductor de prueba para anticipar la curva y reducir la velocidad. Los 432 recorridos finales combinaron nueve movimientos, doce vehículos, dos firmes y consignas de 10 y 14 km/h. Se completaron sin tocar el bordillo ni los coches detenidos. El mayor error respecto a la guía fue de 75,3 cm y la menor carga de rueda fue de 1.275 N. El controlador de la prueba actúa sobre los pedales y la dirección. Las velocidades de consigna no son velocidades constantes en el giro.

Las 192 frenadas forman 96 pares. Se repite la maniobra cambiando solo la adherencia de la pintura por la del asfalto. En cada pareja se parte del mismo lugar, con el eje delantero cerca del comienzo del paso oblicuo. Se mide el recorrido desde la aplicación del freno, sin tiempo de reacción.

| Velocidad inicial | Agua simulada | Pares | Recorrido adicional con pintura |
|---|---:|---:|---:|
| 24 km/h | 0 mm | 24 | 0,9–14,8 cm |
| 34 km/h | 0 mm | 24 | 6,0–32,6 cm |
| 24 km/h | 3 mm | 24 | 19,2–85,2 cm |
| 34 km/h | 3 mm | 24 | 56,9–120,6 cm |

También se repitieron 96 recorridos y 192 frenadas en cada uno de los dos tramos anteriores de Diego Betancor Suárez. Son magnitudes internas del simulador, pendientes de contraste con vehículos físicos.

### Prioridades, línea 24 y peatones

En la semilla 44 se bloqueaban dos vehículos de sentidos opuestos junto a Parque Atlántico. Al dar paso a todo el tráfico que se dirigía al sur apareció un contacto en la semilla 41. Se limitó la corrección al vehículo que sigue recto hacia el sur frente al que gira a la izquierda hacia el acceso comercial. Ambos casos se volvieron a ensayar. En la miniglorieta, las 24 combinaciones simultáneas de destinos desde los cuatro brazos se resolvieron en seco y en mojado. Se ensayó además una entrada desde el oeste con el jugador ya dentro del anillo.

En el [barrido de tráfico](../tools/diego-traffic.mjs) se alternaron tres densidades, 128 semillas por firme y 90 s por sesión a 30 Hz. Las 256 guaguas de cada zona abrieron las puertas en la parada 74 y reanudaron el trayecto. Se comprobaron los voladizos de la guagua en el paso norte y el giro. Los 501 cruces completos en el paso norte corresponden a 251 en seco y 250 con lluvia.

| Zona observada | Cruces peatonales completos | Comprobaciones vehículo y peatón | Solapamientos detectados con peatones, coches detenidos u otros vehículos |
|---|---:|---:|---:|
| Miniglorieta y paso al norte | 501 | 165.358 | 0 |
| Parada 74 | 512 | 110.311 | 0 |

![La 24 espera a que el peatón termine de cruzar el paso norte en JustDrive](media/miniglorieta-paso.jpg)

### Pruebas gráficas y rendimiento local

En la primera revisión de la malla, la baldosa cubría varios trazos junto al cebreado. Se corrigieron los bordes de la calzada. Se probaron en Chrome 16 vistas de Hoya de día, con lluvia, con lluvia nocturna y de noche con detalle reducido. En cada configuración, [la prueba de malla](../tools/check-hill.mjs) cubrió 9.990 puntos de la miniglorieta. La diferencia máxima respecto a la altura de referencia fue de 16,17 mm en las rodadas, incluyendo las marcas, y de 0,42 mm sobre la pintura respecto a la altura de dibujo. Se añadieron siete vistas de regresión en Siete Palmas con lluvia nocturna. Edge 159, Firefox 162 y WebKit 27.2 generaron el informe de la salida norte en local.

En Electron con Apple M2 Max, 1.920 × 1.080, vista de cabina, tráfico alto y lluvia a las 22:38 se observaron ocho ventanas de animación por arranque. Las frecuencias corresponden a las llamadas de animación del navegador. La prueba incluye una aceleración breve, el frenado y la espera en parado.

| Perfil | Carga de la escena | Intervalos | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|
| Nuevo | 14,28 s | 524 | 46,96–52,76 Hz | 41,5 ms |
| Reutilizado | 3,26 s | 529 | 48,09–53,34 Hz | 41,7 ms |

### Reproducir la prueba de Sargento Provisional

Con el mapa preparado, coloca en `.cache` el [PBF](../geo/sources.json) y los tres JPEG `parada`, `parada21` y `parada18` del [manifiesto](../geo/north.json). Para las capturas usa el servidor de desarrollo en el puerto 5173. Repite el primer comando de capturas añadiendo por separado `--rain`, `--rain --night` y `--low --night`.

```sh
.venv/bin/python geo/mini.py
node --import tsx --test tests/mini.test.ts tests/parada.test.ts
node --import tsx tools/mini-drive.mjs
node --import tsx tools/diego-drive.mjs --parada
node --import tsx tools/diego-drive.mjs
node --import tsx tools/diego-traffic.mjs 128 --mini
node --import tsx tools/diego-traffic.mjs 128 --parada
node tools/park-front.mjs --saramago diegoMiniPlan diegoMiniBus diegoMiniBusHigh diegoMiniWait diegoMiniWaitHigh diegoMiniWest diegoMiniEast diegoMiniRise diegoMiniNorth diegoMiniSouth diegoMiniFront diegoMiniBays diegoParadaPlan diegoBusWalk diegoBus diegoPlan
node tools/park-front.mjs --avenue --night --rain paseoArm0 paseoArm1 paseoArm2 paseoRing paseoSouth paseoBus paseoFoot
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --mini-north
npm run build
node tools/benchmark-desktop.mjs --mini-north --night
```

## Línea 24 y paso de Parque Atlántico

El 23 de diciembre de 2026 se reprodujo [parada.json](../core/parada.json) con el PBF de Canarias y tres recortes del IGN. Su SHA-256 fue `7dca8dab2645eb6d37b9153d32765a933381763bf28eb784bf80a69720ca7b35`. Pasaron Ruff, Prettier, la compilación, 550 pruebas de Node y cuatro de Python. Vite avisó del tamaño de los tres módulos principales.

### Entrada al apartadero y cesión

La primera guía de la guagua situaba algunas ruedas sobre la acera. Al intersectar la malla se encontró una diferencia de hasta 13,82 cm con la cota de la calzada. Se corrigieron la entrada y la salida, el punto de detención y el suavizado de la [guía](ingenieria.md#el-apartadero-de-diego-betancor-suárez). El [barrido por la carrocería](../tests/parada.test.ts) probó ambos laterales en 27 posiciones, avanzando de 10 en 10 cm en la ruta. La separación del bordillo superó 4 cm en el tramo nuevo y el costado junto a la puerta delantera quedó a unos 37 cm en la parada. La caja de la guagua excluye los espejos.

Con el peatón esperando antes de la llegada, la guagua frenó antes de la raya, dejó libre el paso, abrió las puertas con las ruedas paradas y retomó la marcha. Se probaron las dos condiciones de firme. En la primera serie de 64 semillas se bloqueó la salida en la semilla 41 tanto en seco como en lluvia. Un coche que iba recto y otro que giraba a la derecha hacia el aparcamiento se cedían mutuamente el paso. Se separó ese caso del giro a la izquierda.

En la [prueba final](../tools/diego-traffic.mjs) se alternaron tres densidades en 128 semillas por firme, con 90 s simulados por sesión. Hubo 256 llegadas con apertura completa y 256 salidas de la guagua más allá de la calle lateral. Los peatones completaron 512 cruces. Hubo 54.606 comprobaciones de vehículo frente a peatón en seco y 56.513 en lluvia. De las 111.119 comprobaciones, 76.694 correspondieron a la guagua. En la zona observada no se detectó solapamiento con peatones, con otros vehículos activos ni con los 14 estacionados. Son escenarios simulados con un observador al oeste del paso.

![Peatón en las diez franjas del paso junto a Parque Atlántico](media/parada-paso.jpg)

### Apoyos, dirección y frenada

Con 6.744 posiciones por perfil y las mismas trayectorias, el máximo residuo diagonal entre ruedas bajó de 6,33 a 5,92 mm y la inclinación transversal máxima pasó del 2,94 al 1,94 %. En la primera prueba el conductor automático se desvió hasta 19,9 cm a 24 km/h. Tras alargar las transiciones de ambos carriles, el [ensayo](../tools/diego-drive.mjs) completó 96 recorridos de 70 m a 120 Hz con objetivos de 24 y 34 km/h, las doce carrocerías, ambos sentidos y dos condiciones de firme. La desviación máxima fue de 9,52 cm, la carga mínima de rueda superó 1.590 N y la distancia mínima al estacionamiento fue de 1,32 m. Se repitieron también los 96 recorridos en los 80 m del colegio.

En cada par de frenadas se usó la misma geometría y se sustituyó el agarre de la pintura por el del asfalto en el control. El eje delantero empezó unos 44 cm antes de la primera línea de detención. Las distancias describen el simulador con el embrague desacoplado y sin tiempo de reacción.

| Inicio | Firme simulado | Pares | Distancia con pintura | Diferencia frente al control |
|---|---|---:|---:|---:|
| 24 km/h | Seco | 24 | 2,38–3,34 m | 0–5,3 cm |
| 24 km/h | 3 mm de agua | 24 | 3,63–4,96 m | 12,8–50,2 cm |
| 34 km/h | Seco | 24 | 4,76–6,69 m | 2,7–25,5 cm |
| 34 km/h | 3 mm de agua | 24 | 7,60–10,75 m | 74,7–145,7 cm |

### Vistas y rendimiento

Se comprobaron en Chrome 20 vistas de Hoya con cuatro configuraciones de detalle, lluvia y luz. El [barrido de la geometría](../tools/check-hill.mjs) evaluó 2.232 puntos en ambos carriles, 837 en el recorrido del apartadero, 1.161 en las marcas y 1.204 en los rebajes. Se repitieron diez vistas al atardecer tras subdividir el remate de las plazas. El máximo error vertical en el recorrido de la guagua fue de 16,21 mm, incluida la elevación visual de 16 mm de la pintura. También se probaron siete vistas en Siete Palmas con lluvia nocturna, tráfico y peatones.

Edge agotó la espera en el primer intento durante una recarga del servidor de desarrollo. Al repetir la serie con el servidor estable, Edge 159, Firefox 162 y WebKit 27.2 llegaron a 22 km/h y generaron el informe desde la parada 74 con lluvia nocturna.

En Electron a 1.920 × 1.080 en Apple M2 Max, con cabina, tráfico alto y lluvia a las 22:38, el arranque con perfil nuevo tardó 16,93 s en cargar la escena. Al reutilizar el perfil tardó 3,25 s. Las 16 ventanas registraron entre 47,18 y 52,64 Hz, con una media de 50,02 Hz. Hubo un intervalo de más de 50 ms, de 50,4 ms. Faltan 60 FPS sostenidos y mediciones en otras GPU.

### Repetición en local

Usa el mapa preparado y coloca en `.cache` el [extracto canario](../geo/sources.json) y los tres JPEG `parada`, `parada21` y `parada18` del [manifiesto](../geo/north.json). Para las capturas inicia el servidor local en el puerto 5173. Repite el primer grupo de vistas con `--rain`, `--night --rain` y `--low --night`.

```sh
.venv/bin/python geo/parada.py
node --import tsx --test tests/parada.test.ts
node --import tsx tools/diego-drive.mjs --parada
node --import tsx tools/diego-traffic.mjs 128 --parada
node tools/park-front.mjs --saramago diegoParadaPlan diegoBus diegoBusHigh diegoBusRamp diegoBusWalk diegoBusLeaving diegoCanopy diegoCross diegoTransition diegoNewFront diegoRide diegoNorthRide diegoRetail diegoRetailLow diegoParque diegoSteps diegoPlan diegoWait hillPlan diegoLong
node tools/park-front.mjs --saramago --dusk diegoParque diegoCanopy diegoBus diegoBusHigh diegoBusWalk diegoBusLeaving diegoParadaPlan diegoRetailLow diegoRide diegoNorthRide
node tools/park-front.mjs --avenue --night --rain paseoArm0 paseoArm1 paseoArm2 paseoRing paseoSouth paseoBus paseoFoot
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --parada-74
npm run build
node tools/benchmark-desktop.mjs --parada-74 --night
```

## El paso del colegio en Diego Betancor Suárez

El 23 de diciembre de 2026 se volvió a generar [diego.json](../core/diego.json) con las mismas tres ortofotos del IGN. Se reprodujo el SHA-256 `7b584b8d29062df9c46ae44c3139b11714d46b9dbfe961836028bf96aa0f2d2a`. Pasaron la compilación, 543 pruebas de Node, cuatro de Python y Ruff sobre el extractor. Vite avisó del tamaño de los tres módulos principales.

### Apoyos y frenada

Con las [mismas trayectorias](../tools/diego-drive.mjs) se compararon 7.704 posiciones por perfil. Se tomaron muestras cada 25 cm en 80 m, para doce carrocerías y los dos sentidos. El residuo diagonal máximo entre las ruedas bajó de 5,36 a 3,99 mm. La inclinación transversal máxima pasó del 1,95 al 1,47 %. La mayor variación de pendiente por metro bajó de 1,49 a 0,39 puntos porcentuales. Estas medidas describen el suavizado interno del modelo.

Se completaron 96 recorridos con dirección y pedales automáticos a 120 Hz, con objetivos de 24 y 34 km/h, en seco y con 3 mm de agua. La desviación lateral máxima fue de 10,7 cm, la carga mínima de rueda superó 1.609 N y se mantuvo una distancia mínima de 1,24 m entre las cajas de colisión y los coches estacionados. En la primera prueba el seguimiento de la vía saltó al acceso oriental a unos 23,2 m del paso. Se corrigió el peso de la orientación y se comprobó también que se reconoce el giro hacia esa entrada. Se repitió el [ensayo de la calle del patio](../tools/fondo-saco-drive.mjs) tras compartir el cálculo de las rasantes.

En las 96 parejas de frenadas, el eje delantero comenzó a 44 cm de la primera línea de detención. Se pisó el freno a fondo con el embrague desacoplado. En el control se conservaron el relieve y la película de agua y se usó la adherencia del asfalto en los trazos. Hay 24 pares por fila, repartidos entre subida y bajada.

| Velocidad inicial | Firme simulado | Distancia con pintura | Diferencia frente al control | Pares con aumento |
|---|---|---:|---:|---:|
| 24 km/h | Seco | 2,40–3,31 m | −0,08 a 50,61 mm | 21 de 24 |
| 24 km/h | 3 mm de agua | 3,63–4,88 m | 13,5 a 49,8 cm | 24 de 24 |
| 34 km/h | Seco | 4,72–6,58 m | 1,8 a 24,3 cm | 24 de 24 |
| 34 km/h | 3 mm de agua | 7,54–10,48 m | 39,2 a 136,8 cm | 24 de 24 |

Las [pruebas por rueda](../tests/diego.test.ts) comprueban las fracciones de cobertura 0, 0,5 y 1 con el neumático girado. En seco a 24 km/h no hubo un aumento sistemático en todos los modelos. Las distancias son resultados del simulador y excluyen el tiempo de reacción.

### Cesión, tráfico y representación

El [barrido de tráfico](../tools/diego-traffic.mjs) duró 90 s simulados por sesión, con 64 semillas y tres densidades alternadas, primero en seco y luego en lluvia. Completaron el paso 128 peatones por condición. En las 19.001 comparaciones coche–peatón no se detectó solapamiento. Tampoco lo hubo entre los turismos activos observados ni con los 36 estacionados. En una prueba dirigida aparte se formaron dos colas de dos turismos. Los cuatro se detuvieron, respetaron las líneas y reanudaron la marcha tras el cruce en las dos condiciones. No se midieron aforos reales.

![Peatón y vehículos en espera en el simulador durante la noche](media/diego-noche.jpg)

En Chrome se generaron 16 vistas de Hoya en cuatro configuraciones. Cada [barrido de la malla](../tools/check-hill.mjs) verificó 2.952 puntos en los carriles, 495 en la pintura y 1.204 en los rebajes. Hay una comprobación adicional de 9.195 puntos en las pistas, la escalera y la calle del patio. Se repitieron once vistas de Hoya y cinco de Siete Palmas con lluvia nocturna y se añadieron cinco al atardecer en el colegio. En la primera captura con lluvia el segundo coche de una fila aún avanzaba a 0,44 m/s. Se retrasó el instante de captura dos segundos sin cambiar el criterio de detención.

En el servidor local, Edge 159, Firefox 162 y WebKit 27.2 iniciaron la bajada desde el sur con lluvia a las 22:38. Los tres llegaron a 22 km/h y generaron el informe.

### Cadencia y primera aparición de un peatón

En Electron, con Apple M2 Max, 1.920 × 1.080, cabina, lluvia, tráfico alto y salida norte a las 22:38, la primera ejecución tardó 15,32 s en cargar con perfil nuevo y 3,50 s al reutilizarlo. Se detectó un intervalo de 483,3 ms durante la frenada. Al repetir la prueba con trazas se observó un enlace de programa de profundidad unos 2,7 s después de entrar en conducción. El pico inicial no se reprodujo en las trazas y su causa queda abierta.

Al [preparar las sombras de las dos mallas del peatón](ingenieria.md#sombras-al-aparecer-el-primer-peatón), los enlaces posteriores a la carga pasaron de uno por arranque a cero, tanto con un perfil nuevo como al reutilizarlo. La media de las 16 ventanas con trazas fue de 40,75 Hz antes y 40,59 Hz después. El cambio adelanta el trabajo de enlace. Las cifras no demuestran un aumento de FPS sostenidos.

En la última repetición sin trazas las cargas fueron de 3,60 y 3,51 s. La caché gráfica ya se había utilizado en las pruebas anteriores. Las 16 ventanas registraron de 37,57 a 43,80 Hz. El intervalo más largo fue de 43,3 ms. Sigue pendiente alcanzar los 60 FPS sostenidos y reproducir las mediciones con otras GPU.

### Repetición del ensayo de Diego Betancor Suárez

Con el mapa preparado, coloca `diego.jpg`, `diego21.jpg` y `diego18.jpg` del [manifiesto](../geo/north.json) en `.cache`. Las pruebas de navegador requieren el servidor local en el puerto 5173. Para repetir las otras tres configuraciones de Hoya añade `--rain`, `--night --rain` o `--night --low` al primer comando de capturas.

```sh
.venv/bin/python geo/diego.py
node --import tsx --test tests/diego.test.ts
node --import tsx tools/diego-drive.mjs
node --import tsx tools/diego-traffic.mjs 64
node --import tsx tools/fondo-saco-drive.mjs
node tools/park-front.mjs --saramago hillPlan sackMouth sackDrive diegoPlan diegoSchool diegoFront diegoWest diegoRamp diegoEast diegoNorth diegoSouth diegoMouth diegoAisle diegoLong diegoWait diegoWaitHigh
node tools/park-front.mjs --saramago --night --rain diegoWait diegoWaitHigh diegoPlan diegoWest diegoSouth diegoNorth sackMouth hillPlan northWait northPlan zebraPalm
node tools/park-front.mjs --avenue --night --rain paseoRing paseoArm0 paseoArm1 paseoArm2 paseoSouth
node tools/park-front.mjs --saramago --dusk diegoFront diegoEast diegoWest diegoWait diegoLong
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --diego-south
node tools/benchmark-desktop.mjs --diego-north --night
node tools/benchmark-desktop.mjs --diego-north --night --trace-frames --trace-programs
```

## La vía de servicio de Hoya

El 23 de diciembre de 2026 se regeneró [patio-alto.json](../core/patio-alto.json) con las seis ortofotos del colegio y el aparcamiento. Se reprodujo el SHA-256 `7bfdb52f366c610bde3bdf22ceed7b1c88c26d9b0897baedec18ccf1c9aa8a8e`. Pasaron 534 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño de los tres módulos JavaScript.

### Pendiente y separación entre carrocerías

El [ensayo](../tools/fondo-saco-drive.mjs) compara la misma trayectoria sobre la superficie anterior y la actual. Se tomaron 6.936 posiciones por perfil con las doce carrocerías, ambos sentidos y un intervalo de 25 cm. El máximo residuo diagonal entre ruedas bajó de 15,34 a 5,96 mm y la pendiente longitudinal máxima del 7,46 al 6,89 %. La inclinación transversal anterior alcanzaba el tope de cálculo del 10 %. Ahora el máximo es del 4,35 % en la transición a la calle transversal. La primera versión del ajuste superó el 11 % al final de las dos sendas peatonales. Se corrigió el empalme y se repitió la prueba de continuidad original sin cambiar su tolerancia.

Se completaron 96 recorridos de unos 65 m con dirección y pedales automáticos, en los dos sentidos, en seco y con 3 mm de agua. Las velocidades objetivo fueron 8 y 14 km/h. Ninguna rueda perdió apoyo ni tocó un bordillo. El centro de las carrocerías se desvió hasta 3,8 cm de la trayectoria de referencia. La separación mínima de las cajas de colisión respecto a los coches aparcados fue de 9,5 cm. La holgura geométrica sin error de seguimiento fue de 13,2 cm. Las cajas no incluyen el saliente de los espejos.

### Frenada con una rueda sobre una tapa

En cada pareja se colocó la rueda delantera izquierda a 39 cm del centro de la tapa en el sentido de la marcha. Se frenó a fondo con el embrague pisado y el volante recto. En el control se mantuvieron el rebaje, la suspensión y el terreno y se anuló únicamente el cambio de adherencia. Cada fila resume 24 pares, uno por modelo y tapa. En las 96 parejas la distancia aumentó al aplicar el coeficiente del metal.

| Velocidad | Firme simulado | Distancia con tapa | Aumento frente al control |
|---|---|---:|---:|
| 8 km/h | Seco | 0,355–0,396 m | 0,7–1,7 cm |
| 8 km/h | 3 mm de agua | 0,533–0,651 m | 4,1–7,1 cm |
| 14 km/h | Seco | 1,007–1,379 m | 1,7–10,1 cm |
| 14 km/h | 3 mm de agua | 1,564–1,938 m | 1,8–15,2 cm |

Las [pruebas de contacto](../tests/patio-alto.test.ts) comparan el [área calculada](ingenieria.md#rasante-y-contacto-con-las-tapas-de-hoya) con un muestreo independiente de 320 × 320 puntos por huella y comprueban las cuatro ruedas por separado. Estas distancias solo describen el modelo del juego.

### Comprobación de las mallas y del rendimiento

En Chrome local se comprobaron 17 vistas de Hoya en cuatro configuraciones y cuatro de Siete Palmas con lluvia nocturna. Se corrigió un triángulo de terreno que atravesaba la acera junto a la curva del jardín. En cada configuración de Hoya se cruzaron [9.195 puntos](../tools/check-hill.mjs) con las mallas cargadas, todos dentro de tolerancia. En los 1.944 de baloncesto la diferencia máxima respecto al suelo fue de 17,01 mm, incluida la pintura elevada. En 864 puntos del pasillo fue de 2,91 mm. En 32 sobre las tapas fue de 4,07 mm, incluido el relieve de la pieza. En 888 sobre la acera sur y 162 sobre los peldaños del jardín fue inferior a 1 mm. Estas comparaciones miden el ajuste entre dos representaciones dentro del simulador.

En el servidor local se eligió **Vía de servicio del colegio** a las 22:38 con lluvia. Edge 159, Firefox 162 y WebKit 27.2 llegaron a 20, 19 y 19 km/h respectivamente y generaron el informe. En Electron con M2 Max, imagen de 1.920 × 1.080, cabina, tráfico alto y lluvia, los tiempos de carga fueron 15,27 s con perfil nuevo y 3,42 s al reutilizarlo. Las 16 ventanas de muestreo dieron entre 47,98 y 57,06 Hz. Cuatro intervalos superaron 50 ms, con máximo de 91,7 ms. Queda por alcanzar el objetivo sostenido de 60 FPS y medir otras GPU.

### Repetición del ensayo de Hoya

Con el mapa preparado y las seis imágenes `patioalto*.jpg` y `fondosaco*.jpg` del [manifiesto](../geo/north.json) en `.cache`, desde la raíz del proyecto y con el servidor de desarrollo en el puerto 5173 para las capturas y los navegadores, ejecuta los siguientes comandos.

```sh
python3 geo/patio_alto.py
node --import tsx --test tests/patio-alto.test.ts tests/graderio.test.ts
node --import tsx tools/fondo-saco-drive.mjs
node tools/park-front.mjs --saramago pitchRed pitchBasket pitchHall pitchGround sackPlan sackDrive sackOut sackEnd sackIron sackMouth sackRows sackPlaza hillTop hillPlan pitchCourt sackStairs sackGarden
node tools/park-front.mjs --avenue --night --rain paseoRing paseoArm0 paseoArm1 paseoArm2
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --fondo-saco
npm run build
node tools/benchmark-desktop.mjs --fondo-saco --night
```

Para las demás capturas de Hoya añade `--rain`, `--rain --night` o `--low --night` al comando de `park-front.mjs`. El selector `--fondo-salida` permite probar la subida en lugar de la bajada en los ensayos de navegador y escritorio.

## Frenada en los seis pasos de Valeriano

Pruebas del 23 de diciembre de 2026 con la red map-261220 y el terreno gc-mdt-1. Pasaron 527 pruebas de Node, cuatro de Python y la compilación. Vite señaló el tamaño de tres módulos JavaScript. Al regenerar [las mediciones](../core/radiales.json) se obtuvo el mismo SHA-256, `79c86dcce59ed63fac9cb5f3d0235f80b57dab41ceb3d796bf3318d9bccc4775`.

### Rasante y frenado

Se comparó la [curva de enlace](ingenieria.md#ajuste-de-los-accesos-oeste-sur-y-este) con la transición radial anterior, que recuperaba el terreno entre 31 y 48 m de radio. El [ensayo](../tools/radiales-drive.mjs) mantuvo las mismas posiciones de las cuatro ruedas, con 121 secciones por calzada separadas 25 cm y las doce carrocerías. En las 8.712 muestras se midieron la pendiente longitudinal en valor absoluto y el residuo diagonal de los cuatro apoyos. La tabla muestra los máximos por calzada.

| Calzada | Pendiente anterior | Pendiente actual | Residuo anterior | Residuo actual |
|---|---:|---:|---:|---:|
| Oeste, entrada | 7,64 % | 7,10 % | 4,10 mm | 1,78 mm |
| Oeste, salida | 5,80 % | 6,23 % | 6,61 mm | 1,79 mm |
| Sur, entrada | 10,45 % | 6,75 % | 7,24 mm | 3,38 mm |
| Sur, salida | 10,90 % | 6,59 % | 7,66 mm | 5,24 mm |
| Este, entrada | 10,86 % | 9,18 % | 4,68 mm | 1,38 mm |
| Este, salida | 13,08 % | 10,07 % | 8,67 mm | 2,83 mm |

En la salida oeste subió la pendiente máxima. En las seis calzadas se redujo la variación máxima de pendiente por metro y el residuo diagonal. Son comparaciones de continuidad numérica. Falta comparar la rasante con perfiles medidos en la calle.

Se iniciaron 576 frenadas a 120 Hz desde 5,25 m antes del centro del paso con el volante recto y el freno a fondo. Por velocidad y vehículo se recorrieron las seis calzadas en seco, con 3 mm de agua y en dos controles con la misma agua. Un control anula la pendiente longitudinal y el otro elimina el efecto de la pintura sobre el agarre. Las diferencias se calculan respecto al control correspondiente, caso por caso.

| Velocidad inicial | Distancia en seco | Distancia con agua | Diferencia por pendiente | Diferencia por pintura en mojado |
|---|---:|---:|---:|---:|
| 25 km/h | 2,52–3,85 m | 3,77–5,58 m | −0,69 a +1,00 m | +0,08 a +0,72 m |
| 30 km/h | 3,66–5,48 m | 5,55–8,52 m | −1,02 a +1,45 m | +0,24 a +1,01 m |

En las 144 combinaciones el coche recorrió más distancia antes de detenerse con pintura que en el control mojado sin pintura. El giro máximo fue de 0,80° redondeando hacia arriba. El ensayo aísla las fuerzas tras pisar el pedal. Excluye la reacción del conductor, el tráfico y la incertidumbre del pavimento real.

### Circulación, peatones y visibilidad

Con [64 semillas](../tools/valeriano-traffic.mjs) por zona y clima se simularon 90 segundos a 30 Hz por caso. En Valeriano entraron 567 vehículos en seco y 568 en lluvia. Salieron 520 y 518 dentro del intervalo, respectivamente. Se registraron 1.266 tramos peatonales completados en seco y 1.271 en lluvia. La prueba compara las envolventes de los coches con los peatones, con las quince carrocerías aparcadas y entre vehículos próximos al anillo. No se detectaron solapamientos en esos casos. En el extremo norte del paseo se repitieron 128 sesiones de control. Sigue pendiente analizar las colas restantes y los cambios al carril interior.

Los [ensayos del anillo](../tools/valeriano-drive.mjs) completaron 96 recorridos de dos vueltas a 20 y 30 km/h por ambos carriles en seco y con agua. Las [pruebas locales](../tests/radiales.test.ts) cubren la unión con el grafo, las cuatro flechas, el despeje de las quince carrocerías, los dos bordes de cada cruce, las solicitudes peatonales y el reparto de la huella entre materiales.

En Chrome se generaron trece vistas en cuatro condiciones, con 25 sectores de día en seco, de día con lluvia y de noche con lluvia, y nueve sectores de noche en calidad baja. En cada condición se comprobaron 6.903 puntos de la pintura de la glorieta y los accesos sobre los triángulos de asfalto cargados en la vista `zebraSW`. Todos tenían soporte. La prueba detecta huecos en la malla, aunque un árbol o una carrocería pueden ocultar el pavimento en pantalla.

### Cabina junto al paso este

En un Apple M2 Max, Electron arm64, 1.920 × 1.080, calidad alta, tráfico alto y lluvia con salida a las 22:38, se probó la [entrada este en cabina](media/valeriano-cabina.jpg). El coche alcanzó 13 km/h en las muestras y se detuvo antes del paso. Se registraron ocho ventanas por apertura. El perfil nuevo puede reutilizar cachés del sistema.

| Perfil | Entrada en escena | Intervalos | Frecuencia por ventana | Mayor intervalo | Más de 50 ms |
|---|---:|---:|---:|---:|---:|
| Nuevo | 3,37 s | 641 | 57,79–61,24 Hz | 27,0 ms | 0 |
| Reutilizado | 3,24 s | 647 | 58,93–61,81 Hz | 27,1 ms | 0 |

El resultado corresponde a este recorrido corto. No se mantienen 60 Hz en todas las ventanas. En la salida oeste se comprobó el arranque con agua, la aceleración hasta 15 km/h y el informe en Edge, Firefox y WebKit. En Hoya del Enamorado se volvieron a generar las cuatro vistas nocturnas `hillSteps`, `hillPlan`, `pitchCourt` y `pitchPlan` con lluvia.

### Repetición de las pruebas de los accesos

Usa los [tres recortes de Pintor Felo](palmas.md#farolas-del-paseo-de-pintor-felo-monzón) y prepara los datos del juego. Para las vistas y los navegadores se necesita el servidor local de Vite en el puerto 5173. Para Electron se usa la compilación de producción.

```sh
python3 geo/radiales.py
npm run build
npm test
python3 -m unittest discover geo
node --import tsx tools/radiales-drive.mjs
node --import tsx tools/valeriano-traffic.mjs 64
node --import tsx tools/valeriano-traffic.mjs 64 --rain
node --import tsx tools/valeriano-drive.mjs
node tools/park-front.mjs --avenue --rain --night paseoArm0 paseoArm1 paseoArm2 paseoArmDrive0 paseoArmDrive1 paseoArmDrive2 paseoRing zebraSW paseoHatch paseoSouth paseoArmBays0 paseoArmBays1 paseoArmBays2
node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --valeriano-west
node tools/benchmark-desktop.mjs --valeriano-east --night
```

Para las demás vistas quita las dos opciones meteorológicas, deja solo `--rain` o usa `--low --night`. Los selectores de conducción admiten también `--valeriano-south` y `--valeriano-east`.

## Retirada en Alférez y acceso a la plaza

El 23 de diciembre de 2026 se regeneró [graderio.json](../core/graderio.json) con las tres ortofotos indicadas en el [registro de fuentes](../geo/north.json). Se obtuvo de nuevo la huella SHA-256 `e09475db1160daed43aa97abe66b867b671206e5da82d42ac44b7184e90848e9`. Se comprobaron la compilación, 519 pruebas de Node, cuatro de Python, Prettier y Ruff. Vite avisa del tamaño de los tres módulos JavaScript antes de la compresión de transporte.

### Distancias y reacción ante obstáculos

En [cada serie](../tools/terrace-meeting.mjs) se cruzaron los doce coches del jugador con ocho posiciones del tráfico en ambos sentidos, en seco y con 3 mm de agua. El tráfico avanzó a 30 Hz y el coche del jugador a 120 Hz. El controlador de prueba maneja volante y pedales. Tras la retirada espera 1,6 s y luego pasa junto al otro coche. Se comprueba que el coche se reincorpora y que el jugador termina parado.

| Inicio del encuentro | Casos | Tiempo hasta que el otro coche queda apartado | Mínimo entre carrocerías | Mínimo con espejos estimados |
|---|---:|---:|---:|---:|
| Jugador parado, retirada del contrario | 384 | 16,73–18,90 s | 54,16 cm | 5,19 cm |
| Jugador avanza y frena a partir de 4 m | 384 | 17,57–19,73 s | 54,19 cm | 5,23 cm |
| Encuentro anterior con entrada de frente | 384 | Sin medición | 54,16 cm | 5,19 cm |

En las 768 retiradas, el coche que retrocede mantuvo al menos 14,01 cm respecto a los límites laterales. El menor margen de cualquiera de los dos coches frente a los estacionados fue de 61,31 cm. El giro máximo alcanzó el 73,43 % del tope. Para estimar el espacio de los espejos se amplía todo el rectángulo de cada carrocería hasta la anchura de las carcasas. Los resultados dependen del trazado, la alineación del controlador y las dimensiones simuladas.

La [prueba del arco](../tests/terrace-retreat.test.ts) recorre 291 posiciones en cada una de 160 combinaciones de dos huecos, dos sentidos, cinco desplazamientos y ocho vehículos. En ambos sentidos y con ambos firmes también se añadió un obstáculo antes de salir y durante el retroceso. Se comprobó que el coche se detiene, espera de nuevo tras despejarse el hueco, cruza con las ruedas girando en el sentido correspondiente y se reincorpora. Se ensayó la cancelación y el efecto de invertir la pendiente al frenar. La [prueba de las luces](../tests/coachwork.test.ts) incluye las doce carrocerías.

### Suelo y animación del peatón

En los dos caminos de la plaza se midieron 1.536 intervalos con una pendiente máxima del 10,92 %. El [peatón](../core/hill-walker.ts) tarda 131,32 s en completar un recorrido de 268 pasos. En [8.576 muestras](../tests/graderio.test.ts) se comprobó que el apoyo se mantiene fijo durante cada fase de carga. En la curva de la rampa, el centro y los bordes de cada losa tienen distinta pendiente. Ahora se calcula la altura de cada apoyo sobre el triángulo correspondiente y se conserva la escala vertical de la figura. La separación máxima entre el apoyo previsto y la malla pasó de 23,19 a 4,57 mm. Se contrastaron además 1.340 posiciones del extremo inferior de las suelas dibujadas con los puntos de apoyo, alternando los dos niveles de detalle.

Con Chrome a 1.360 × 808 se probaron 17 vistas de Hoya de día, con lluvia de día, con lluvia de noche y de noche en calidad baja. También se probaron cuatro vistas nocturnas de Siete Palmas con lluvia. La [comprobación sobre triángulos cargados](../tools/check-hill.mjs) reveló que el suelo atravesaba seis apoyos junto a la plaza y que la albardilla del muro invadía la senda. Se corrigieron el corte de terreno, la esquina del muro y el empalme de la barandilla. Tras la corrección se obtuvieron estos máximos en las cuatro series.

| Superficie | Muestras por serie | Diferencia máxima de altura |
|---|---:|---:|
| Peldaños | 252 | 3,01 mm |
| Senda de vuelta, centro y bordes | 2.160 | 15,43 mm |
| Apoyo de los pies | 268 | 4,57 mm |
| Pista con líneas pintadas | 2.625 | 12,01 mm |

Las diferencias indican la separación entre la superficie dibujada y el perfil usado en la simulación. La precisión de la reconstrucción en calle queda por comprobar. En el acceso norte hubo contacto en las 171 posiciones de control de los cierres y se mantuvo libre el eje de la senda.

### Navegadores y escritorio

En Edge 159, Firefox 162 y WebKit 27.2 se completó el encuentro hacia el norte a las 22:38 con lluvia. En los tres casos el contador llegó a 0,05 km en 33 s de simulación. Se generaron los informes sin contactos ni faltas.

En Electron local sobre Apple M2 Max se comparó la misma salida hacia el sur antes y después de [repartir el dibujo de los retrovisores](ingenieria.md#actualización-de-los-retrovisores). Las dos versiones incluyen el nuevo foco trasero del tráfico. Esta comparación se hizo antes del ajuste final de las suelas del peatón. Se usó calidad alta a 1.920 × 1.080 en cabina, tráfico alto y lluvia a las 22:38. Se midieron 18 ventanas de al menos 1,7 s por recorrido. El registro abarca la espera inicial, el paso junto al otro coche y la frenada final.

| Actualización | Perfil | Intervalos entre fotogramas | Frecuencia por ventana | Mayor intervalo | Intervalos mayores de 50 ms |
|---|---|---:|---:|---:|---:|
| Tres vistas juntas | Nuevo | 1.386 | 40,59–48,81 Hz | 66,7 ms | 34 |
| Tres vistas juntas | Reutilizado | 1.349 | 39,99–47,41 Hz | 67,0 ms | 38 |
| Vistas visibles repartidas | Nuevo | 1.505 | 43,79–53,26 Hz | 50,0 ms | 0 |
| Vistas visibles repartidas | Reutilizado | 1.515 | 45,08–53,01 Hz | 50,0 ms | 0 |

Los dos recorridos finales duraron 34 s y cubrieron 48 m, con máximos de 20,8 y 21,5 km/h. Los informes terminaron sin faltas ni calados. La carga de escena tardó 3,78 y 3,65 s. El perfil nuevo puede beneficiarse de cachés del sistema. En este ensayo bajaron los intervalos largos, pero no se alcanzaron 60 FPS sostenidos. Los intervalos de `requestAnimationFrame` incluyen la programación del navegador y del compositor.

Las [pruebas de los cristales](../tests/fitting.test.ts) cubren la reaparición de un espejo, la mirada individual, el rebobinado, el campo estrecho y 171 orientaciones en cada una de tres posiciones de la cabina. En el ensayo a 60 Hz se comprobó la actualización alterna de los dos cristales visibles con ambos períodos. En Chrome se centraron los tres espejos en la práctica de Hoya del Enamorado, se cambió al formato de 390 × 844 y se comprobaron el informe, la cancelación, la demostración y los nueve ajustes tras recargar.

### Repetición de las pruebas de la plaza y la retirada

Con los tres recortes de la plaza en `.cache`, la red y el relieve del proyecto, el servidor de desarrollo en el puerto 5173 y los navegadores instalados, se pueden repetir los ensayos desde la raíz.

```sh
python3 geo/graderio.py
npm run build
npm test
python3 -m unittest discover geo
node --import tsx tools/terrace-meeting.mjs --reverse
node --import tsx tools/terrace-meeting.mjs --reverse --early
node --import tsx tools/terrace-meeting.mjs
node tools/park-front.mjs --saramago hillApron hillRoad hillSteps hillPath hillTop hillPlan pitchCourt pitchPlan yieldBack yieldBackRear yieldBackHeld northPlan northRamp northLeft yieldSide serviceA zebraPalm
node tools/park-front.mjs --avenue --night --rain paseoRing paseoHatch paseoSouth zebra2
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --retreat-north
node tools/fitting.mjs
node tools/benchmark-desktop.mjs --retreat-south --night
```

Se repitió la prueba de navegadores sobre la compilación local con `python3 -m http.server 5265 --bind 127.0.0.1 --directory dist` y la URL `http://127.0.0.1:5265/` para evitar que una recarga automática del servidor de desarrollo interrumpiera la conducción. Para las otras tres series de Hoya, repetir el comando con `--saramago` añadiendo por separado `--rain`, `--rain --night` y `--low --night`.

## Pruebas del paseo y la rotonda Valeriano García Vilela

El 23 de diciembre de 2026 se regeneraron los [cuatro pasos de los extremos](palmas.md#pasos-del-paseo-y-rotonda-valeriano-garcía-vilela), las luminarias y la geometría del anillo con los tres recortes de Pintor Felo Monzón. Los tres archivos JSON conservaron su huella SHA-256. Pasaron 507 pruebas de Node, cuatro de Python y la compilación web.

### Conducción y apoyo de las ruedas

Se comparó la torsión diagonal entre apoyos antes y después del ajuste local de la [rasante](ingenieria.md#rasante-y-tráfico-en-valeriano-garcía-vilela). La referencia es la superficie de la red sin el filtro del paseo ni el de la glorieta. Los dos cálculos usan el mismo vehículo en la misma posición. Se tomaron muestras cada 25 cm en las cuatro aproximaciones y cada medio grado en dos circunferencias, con las doce carrocerías.

| Recorrido | Muestras | Máximo de referencia | Máximo ajustado |
|---|---:|---:|---:|
| Paso noroeste | 3.708 | 3,56 mm | 1,96 mm |
| Paso suroeste | 3.084 | 3,17 mm | 2,41 mm |
| Paso sureste | 3.084 | 4,43 mm | 1,89 mm |
| Paso noreste | 3.948 | 4,79 mm | 2,15 mm |
| Glorieta a 23 m de radio | 8.640 | 7,62 mm | 3,51 mm |
| Glorieta a 27,429 m de radio | 8.640 | 27,20 mm | 2,47 mm |

La [prueba de las aproximaciones](../tools/paseo-drive.mjs) y la [de vuelta completa](../tools/valeriano-drive.mjs) manejan dirección y pedales. La física avanza a 120 Hz con consignas de 20 y 30 km/h en seco y con 3 mm de agua. En las 192 pasadas por los extremos, la desviación lateral máxima fue de 13,1 cm y el apoyo mínimo tras los primeros 0,4 s fue del 84,6 % de la carga estática de esa rueda. En otras 96 ejecuciones de dos vueltas cada una, los resultados fueron 27,8 cm y 60,5 %. No hubo contactos con bordillos. Son ensayos de estabilidad numérica sin tráfico. Las cotas, la adherencia y las cargas siguen pendientes de contraste instrumental.

### Prioridad, peatones y visibilidad

El [ensayo de tráfico](../tools/valeriano-traffic.mjs) duró 90 s por combinación de observador, semilla y firme. En 48 semillas por observador, con tres intensidades, se registraron 434 entradas al anillo en seco y 439 en lluvia. Se observaron 398 y 396 salidas de esos vehículos dentro de la ventana. Se completaron 960 tramos peatonales entre las dos observaciones y los dos climas. No se detectaron solapamientos en las zonas comprobadas. El recuento de tramos incluye el recorrido por la mediana. Se repitió también la prueba de las líneas 26 y 35 en seco y lluvia, con 160 visitas a paradas en cada serie y sin contactos ni bloqueos detectados.

El ensayo anterior de espera en la avenida dependía de que el coche número 11 de una secuencia aleatoria llegara parado al paso. Con el cambio de tráfico ese coche lo cruzó antes de que el peatón iniciara la marcha. Ahora la [prueba de regresión](../tests/mall-walk.test.ts) coloca un coche a 7,32 m y exige que mantenga la espera mientras el peatón cruza y vuelva a circular tras su paso.

En Chrome a 1.360 × 808 se probaron 41 vistas de día en seco, de día con lluvia, de noche con lluvia y de noche en calidad baja. Cada serie verificó 15.471 puntos de marcas y rejillas sobre los triángulos. El contraste mínimo de las 118 franjas fue de 95 niveles en seco y 66 con lluvia de día. En `zebra2` hubo 25 farolas encendidas al anochecer, 24 bolardos y cuatro postes de parada en los 25 sectores. Los doce coches dieron los 636 contactos previstos. Con nueve sectores quedan fuera tres farolas y cuatro bolardos del norte, con 552 contactos comprobados. En Hoya del Enamorado se volvieron a revisar cuatro vistas de noche, con 2.862 muestras y sin huecos en la calzada.

![Los pasos ante la rotonda con lluvia de noche](media/valeriano-noche.jpg)

En la [salida hacia la rotonda](uso.md#los-extremos-del-paseo-de-pintor-felo-monzón) a las 22:38 y con lluvia, Edge 159, Firefox 162 y WebKit 27.2 iniciaron la conducción y generaron el informe en local.

En Electron sobre Apple M2 Max, a 1.920 × 1.080 en cabina, con tráfico alto y lluvia, se cronometraron dos arranques locales. El ensayo corto acelera hasta 15 km/h y frena antes del paso. Incluye tiempo con el coche detenido.

| Perfil | Carga de escena | Intervalos | Frecuencia por ventana | Mayor intervalo | Intervalos mayores de 50 ms |
|---|---:|---:|---:|---:|---:|
| Nuevo | 15,26 s | 804 | 72,58–77,36 Hz | 26,8 ms | 0 |
| Reutilizado | 3,41 s | 762 | 69,36–72,93 Hz | 31,4 ms | 0 |

La medición corresponde a esa escena y equipo. La compilación sigue avisando de tres módulos JavaScript por encima de 500 kB antes de la compresión de transporte.

### Repetición de los ensayos de Valeriano

Se emplearon los mismos tres JPEG y el servidor local de la [prueba de alumbrado](#iluminación-y-guaguas-en-siete-palmas-y-hoya-del-enamorado). Para escritorio se usa la compilación local.

```sh
python3 geo/avenue_ends.py
python3 geo/avenue_lamps.py
python3 geo/valeriano.py
npm test
python3 -m unittest discover geo
npm run build
node --import tsx tools/paseo-drive.mjs --ends
node --import tsx tools/valeriano-drive.mjs
node --import tsx tools/valeriano-traffic.mjs 48
node --import tsx tools/valeriano-traffic.mjs 48 --rain
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/park-front.mjs --avenue
node tools/park-front.mjs --avenue --rain
node tools/park-front.mjs --avenue --rain --night
node tools/park-front.mjs --avenue --low --night
node tools/park-front.mjs --saramago --night yieldSide serviceA northPlan zebraPalm
node tools/browsers.mjs http://127.0.0.1:5173/ --water --night --paseo-end
node tools/benchmark-desktop.mjs --paseo-end --night
```

## Iluminación y guaguas en Siete Palmas y Hoya del Enamorado

El 23 de diciembre de 2026 se volvió a generar el [registro de las luminarias](palmas.md#farolas-del-paseo-de-pintor-felo-monzón) con la misma huella SHA-256 `80eefaabb31f09410f5c8dca4e0695d4a8e78c82c8ed27625bab09489a59d494`. La [prueba del índice de luces](../tests/street-lighting.test.ts) compara los pies con todos los árboles importados y comprueba el cruce entre sectores, el apagado y la retirada del lote. Un caso artificial con 400 fuentes en una celda fuerza el crecimiento de la textura y repite la carga en orden inverso.

### Lecturas de la imagen

En Chrome se compararon las capturas nocturnas de la revisión `9ee1553` y de esta revisión a 1.360 × 808. Se promediaron los tres canales de 8 bits sin ponderar sobre los rectángulos indicados, desde la esquina superior izquierda de las capturas PNG originales. Son valores de pantalla tras el tratamiento de la imagen. Se desconoce la iluminancia de la calle real.

| Vista y región | Origen y tamaño en píxeles | Anterior | Actual |
|---|---|---:|---:|
| [Lateral, óptica encima de los coches](media/alferez-luces.jpg) | 766, 39 · 42 × 7 | 31,86 | 215,67 |
| Lateral, asfalto | 570, 575 · 105 × 24 | 46,92 | 64,53 |
| Lateral, control sobre el cielo | 930, 100 · 100 × 50 | 28,59 | 28,59 |
| [Pintor Felo, paso de peatones](media/felo-alumbrado.jpg) | 450, 292 · 46 × 8 | 52,13 | 130,51 |
| Pintor Felo, fachada por encima del foco | 930, 100 · 100 × 50 | 100,44 | 40,40 |

En Hoya se comprobaron 164 vistas de noche, con 7.398 puntos de marcas y rejillas apoyados sobre la calzada y 1.005 contactos de prueba contra barreras. Diez vistas se repitieron de día y otras diez de noche con lluvia en calidad baja. En la escena `serviceA` la línea 35 tardó más en alcanzar la curva de Aulaga tras cambiar la frenada. La prueba espera a que el vehículo llegue al punto de comparación y sigue exigiendo que coincida con el coche que gira, tanto en seco como en lluvia.

En Pintor Felo se revisaron las 32 vistas de día y de noche en seco y de noche con lluvia. En cada serie se comprobaron 11.997 puntos del pavimento y 39 contactos con barreras. En `zebra2` se registraron 20 farolas con luz, 16 bolardos y cuatro postes de parada. Se ensayaron 480 aproximaciones de los doce coches al límite de contacto. En catorce vistas del paseo había dos guaguas y once peatones. En `paseoHigh` se comprobaron además 3.202 posiciones libres de obstáculos.

En las vistas de noche se encontraron como máximo cinco haces por celda en Hoya y cuatro en el paseo. En seis vistas de cada zona el 12 de julio a las 20:52 la potencia del alumbrado varió entre 49,31 y 50,51 % según la posición. Se comprobó el [ciclo solar](../tools/twilight.mjs) en veinte instantes en seco y otros veinte con lluvia, incluidos el paso por medianoche, el amanecer y el salto atrás al día anterior. Al volver al momento inicial se recuperaron los mismos valores de iluminación y los focos de la calle quedaron apagados.

### Frenada al llegar a la parada

La [prueba con las líneas 26 y 35](../tests/bus-ride.test.ts) recorre las cuatro trayectorias en ambos estados del firme a 30 Hz, sin interferencia de otros agentes. En esas ocho pasadas la mayor variación de aceleración por segundo fue de 3,20 m/s³ y la deceleración máxima fue de 2,12 m/s². Las ruedas dejaron de girar durante el embarque. Se comprobaron recorridos distintos entre las ruedas interiores y exteriores de la 35. Los [ensayos con tráfico](../tools/transit-traffic.mjs) registraron 160 visitas a paradas y 718 cruces peatonales completos en cada estado del firme, sin contactos ni bloqueos detectados.

En la aproximación corta desde 20 m a 4,35 m/s se tomó la primera muestra por debajo de −0,15 m/s². Cada par de distancias indica la separación hasta el objetivo a 30 y 120 Hz, respectivamente.

| Parada | Firme seco | Lluvia |
|---|---:|---:|
| 637 | 6,95 y 7,02 m | 8,11 y 8,26 m |
| 700 | 6,95 y 7,02 m | 8,26 y 8,33 m |

En el [ensayo de paso junto a la línea 26](../tools/paseo-drive.mjs) se recorren 45 m desde 24 m antes del centro del autobús. El coche se controla con pedales y dirección a 30 Hz y se integra a 120 Hz. La guagua lleva dos segundos en la parada al comenzar. En los 96 recorridos con doce coches, dos sentidos, objetivos de 20 y 30 km/h y 0 o 3 mm de agua, el margen mínimo entre carrocerías fue de 1,016 m. Quedaron al menos 33 cm hasta la línea del carril reservado. Cada coche coincidió con las puertas abiertas al menos 0,72 s mientras su centro pasaba a menos de cinco metros longitudinales del centro de la guagua. Es una prueba aislada, sin espejos en el cálculo de distancia ni vehículos interpuestos. Se repitieron además 288 recorridos por los carriles generales, incluidos los cambios de carril.

### Conducción nocturna y rendimiento

A las 22:38, con lluvia, Edge 159, Firefox 162 y WebKit 27.2 generaron los informes de las dos salidas en local. En la lateral hacia el norte, con tráfico alto, los tres alcanzaron 0,05 km en el contador sin contactos ni faltas. En el paseo alcanzaron 17, 16 y 17 km/h, respectivamente, después de 2,1 s de acelerador con teclado.

La [prueba de Electron](../tools/benchmark-desktop.mjs) se ejecutó en un M2 Max a 1.920 × 1.080 en cabina, con tráfico alto, lluvia y calidad alta en el encuentro hacia el norte. En cada arranque se midieron trece ventanas de 1,7 s del reloj de presentación. Para comparar se compiló la versión `9ee1553` y se utilizó el mismo control del reloj. La primera implementación del índice nocturno recorría las luces con un bucle de longitud variable por píxel. Las dos ejecuciones sumaron 172 intervalos mayores de 50 ms de 1.516 medidos. Se sustituyó por [ocho evaluaciones condicionales](ingenieria.md#alumbrado-de-las-calles).

| Revisión y perfil | Carga de escena | Intervalos | Frecuencia por ventana | Mayor intervalo | Intervalos mayores de 50 ms |
|---|---:|---:|---:|---:|---:|
| Anterior, nuevo | 3,51 s | 1.313 | 55,88–62,35 FPS | 51,4 ms | 1 |
| Anterior, reutilizado | 3,52 s | 1.317 | 56,76–61,71 FPS | 50,0 ms | 0 |
| Actual, nuevo | 3,67 s | 1.264 | 53,47–62,85 FPS | 58,4 ms | 5 |
| Actual, reutilizado | 3,41 s | 1.297 | 54,76–62,03 FPS | 51,7 ms | 1 |

La revisión actual completó 49 y 50 m sin contactos, faltas ni calados. La máxima fue de 21,9 y 21,1 km/h. Con las luces nuevas se superaron los 50 ms en seis intervalos de 2.561. En la versión anterior ocurrió una vez de 2.630. El perfil nuevo no garantiza que el sistema haya descartado su caché de sombreadores. Son dos ensayos breves en este equipo. Queda por comprobar la estabilidad en recorridos largos y con otras GPU.

### Repetición local

Se parte de los datos preparados y de los tres JPEG `pintor18.jpg`, `pintor21.jpg` y `pintor.jpg` identificados en [north.json](../geo/north.json). La descarga solo se necesita para repetir la extracción. Se usa el servidor de desarrollo en 127.0.0.1, puerto 5173, para las pruebas de Chrome. El ensayo de escritorio usa la compilación local.

```sh
python3 geo/avenue_lamps.py
npm test
python3 -m unittest discover geo
npm run build
node --import tsx tools/paseo-drive.mjs --bus
node --import tsx tools/paseo-drive.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/park-front.mjs --saramago --night
node tools/park-front.mjs --saramago --dusk yieldSide yieldWall northPlan yardG zebraPalm serviceA
node tools/park-front.mjs --saramago --low --rain --night yieldSide yieldPass yieldPlan yieldGate yieldNorth yieldSouth northPlan northBeds zebraPalm serviceA
node tools/park-front.mjs --avenue
node tools/park-front.mjs --avenue --night
node tools/park-front.mjs --avenue --rain --night
node tools/park-front.mjs --avenue --dusk zebra2 paseoHigh paseoBus paseoTurn stop700 stop637
node tools/twilight.mjs
node tools/twilight.mjs http://127.0.0.1:5173/ --rain
node tools/browsers.mjs http://127.0.0.1:5173/ --water --meeting-north --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --paseo --night
node tools/benchmark-desktop.mjs --meeting-north --night
```

## Encuentro en la lateral de Alférez

El 23 de diciembre de 2026 se generaron dos veces las [medidas de aparcamiento](palmas.md#aparcamiento-en-la-lateral-de-alférez) a partir de las tres ortofotos y la tesela 46_10. Ambas salidas dieron el SHA-256 `d6315ea46e740805be059676a50ea7dec44c4b11103bec00b0d6fac0db85bc4c`. Las [ocho pruebas de la lateral](../tests/terrace-meeting.test.ts) cubren la pintura, las fachadas, el apoyo de las ruedas, la detección del encuentro y la maniobra. [Otra prueba](../tests/distance-coverage.test.ts) cambia el destino de dibujo entre vista principal y reflejos. Pasaron 494 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño de los módulos de JavaScript.

### Espacio al pasar y al reincorporarse

El [conductor automático](../tools/terrace-meeting.mjs) usa dirección, acelerador y freno. Sale en primera, apunta a 15,3 km/h y empieza a frenar a los 49 m. La física del jugador avanza a 120 Hz y el tráfico a 30 Hz. Se ejecutaron 12 modelos de jugador frente a ocho carrocerías del tráfico en cada caso. El ensayo exige que el otro coche se aparte, espere y vuelva al carril y que el jugador termine parado tras el encuentro.

| Sentido del jugador | Agua | Cruces completados | Menor distancia entre carrocerías | Menor margen con anchura ampliada | Espera del otro coche |
|---|---:|---:|---:|---:|---:|
| Norte | 0 mm | 96 | 54,16 cm | 5,19 cm | 4,97–5,67 s |
| Norte | 3 mm | 96 | 54,16 cm | 5,19 cm | 4,23–4,97 s |
| Sur | 0 mm | 96 | 54,19 cm | 5,22 cm | 4,57–5,60 s |
| Sur | 3 mm | 96 | 54,19 cm | 5,22 cm | 3,37–4,43 s |

Para estimar el espacio de los retrovisores se amplía todo el rectángulo de cada coche multiplicando su ancho por `2 × 1,126 / 1,8`. El ensayo no calcula el contacto de cada espejo por separado. El coche que se apartó quedó al menos a 9,72 cm del borde de la calzada. La separación mínima a los aparcados fue de 45,9 cm. La dirección del tráfico alcanzó un 31,1 % de su recorrido y el mayor avance en un paso de 1/30 s fue de 11,24 cm. El jugador llegó a 15,94 km/h. Su desviación respecto a la recta fue inferior a 6 mm con el controlador automático. Los márgenes son propios de estas trayectorias.

Se repitieron 48 recorridos de unos 219 m a través de los cambios de lado, 240 pasadas por la boca norte, 192 por la sur y 672 encuentros de tráfico en ambas bocas. Las 42 rutas a las cabeceras municipales en seco y con lluvia terminaron sin recolocaciones.

### Imagen de la lateral y del horizonte

En Chrome se capturaron 164 vistas de día y se repitieron con lluvia, de noche y en calidad baja. En cada serie tuvieron soporte 7.398 puntos de pintura y rejillas y respondieron las 1.005 comprobaciones de barreras. Se incluyen 12 encuadres nuevos que cubren la aproximación, el paso, los garajes y los cambios de lado. En el paseo de Pintor Felo Monzón se repitieron cuatro vistas con once peatones, dos guaguas, 39 posiciones de barrera y 3.202 posiciones de paso libres.

Se comparó el mismo encuadre diurno `yieldPass` a 1.360 × 808 antes y después de cambiar el [dibujo a distancia](ingenieria.md#ventanas-y-siluetas-a-distancia). Se promediaron los canales RGB de cada píxel en la escala de 0 a 255 y se calculó la media del valor absoluto de las segundas diferencias, dando el mismo peso al eje horizontal y al vertical. En los edificios del fondo, desde (0, 211) en una región de 141 × 50, el valor bajó de 15,73 a 4,78 y el nivel medio pasó de 172,56 a 173,03. En los coches próximos, desde (405, 401) en una región de 369 × 187, se mantuvo en 10,08 con dos decimales. La comparación cuantifica el punteado de esa vista. Quedan por medir el parpadeo en movimiento y el resultado en otras GPU.

### Conducción con teclado

Edge 159, Firefox 162 y WebKit 27.2 completaron en local las dos salidas con lluvia y tráfico alto. En los seis informes se recorrieron al menos 45 m sin contacto ni faltas. La primera ejecución hacia el sur encontró Edge y buscó los otros dos navegadores en una caché distinta. Se repitió la serie con la ruta del proyecto. En Chrome local se perdió el indicador de velocidad en el primer intento hacia el norte mientras se actualizaban los datos. Al repetir con los archivos estables, se recorrieron 50 m a un máximo de 22,2 km/h.

En Electron local en un Apple M2 Max se usó la salida hacia el norte con cabina a 1.920 × 1.080, lluvia, tráfico y calidad altos. Se registraron 13 ventanas de 1,7 s por arranque, desde la espera inicial hasta después de la frenada. Los intervalos se midieron entre fotogramas consecutivos dentro de cada ventana.

| Perfil | Carga de escena | Intervalos | Frecuencia por ventana | Mayor intervalo | Intervalos mayores de 50 ms |
|---|---:|---:|---:|---:|---:|
| Nuevo | 16,83 s | 1.379 | 59,09–65,28 FPS | 51,7 ms | 1 |
| Reutilizado | 3,47 s | 1.349 | 58,23–62,71 FPS | 49,1 ms | 0 |

En ambas sesiones se recorrieron 50 m sin contacto, faltas ni calados. La velocidad máxima fue de 22,7 y 22 km/h, respectivamente. Son dos sesiones breves en una sola máquina. El perfil nuevo tardó 16,83 s en cargar la escena, frente a los 10,27 s medidos en la revisión anterior en el STOP norte. Las posiciones de inicio son distintas. Queda por aislar el coste del primer arranque.

### Repetir las pruebas de la lateral

Con las tres [ortofotos de Saramago](../geo/north.json) en `.cache`, el mapa preparado, el servidor local en 5173 y los navegadores instalados, se puede repetir la serie. Ajusta la ruta de Playwright si están en otra carpeta.

```sh
.venv/bin/python geo/terrace_parking.py
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/terrace-meeting.mjs
node --import tsx tools/terrace-traffic.mjs
node --import tsx tools/pirez-court-drive.mjs --terrace
node --import tsx tools/alferez-mouth-drive.mjs --north
node --import tsx tools/alferez-mouth-drive.mjs
node --import tsx tools/autodrive.mjs --island
node --import tsx tools/autodrive.mjs --island --wet
node tools/park-front.mjs --avenue paseoHigh paseoBus paseoNorth paseoFoot
node tools/park-front.mjs --saramago
for mode in --rain --night --low
do
  node tools/park-front.mjs --saramago "$mode"
done
for route in --meeting-north --meeting-south
do
  PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water "$route"
done
node tools/streaming.mjs http://127.0.0.1:5173/ --meeting-north
node tools/benchmark-desktop.mjs --meeting-north
```

## STOP norte de Alférez en Hoya del Enamorado

El 23 de diciembre de 2026 se volvió a ejecutar el [análisis del paso y de la bifurcación](palmas.md#extremo-norte-de-la-lateral-de-alférez) con las tres ortofotos y el mapa local. El SHA-256 de las medidas se mantuvo en `eef4e82aea5d6bb559c9310aedc880c164a1477cef0c0d4e989750833136c86e`. Las [diez pruebas específicas](../tests/alferez-norte.test.ts) cubren la correspondencia con los datos, los empalmes, los rebajes, el contacto, el giro, el STOP y el cruce a pie.

### Frenada y reincorporación desde la lateral

El [ensayo físico](../tools/alferez-mouth-drive.mjs) recorrió 48 m de guía con las doce carrocerías, en seco y con 3 mm de agua. La simulación avanzó a 120 Hz con órdenes de volante y pedales a 30 Hz. Las velocidades son consignas iniciales. La carga se expresa respecto al apoyo estático de la rueda, sin los primeros 0,4 s de asentamiento. La guía incluye el giro que realiza el tráfico. Se comprobó el contorno del coche junto a los vehículos aparcados y el de cada rueda junto al bordillo.

| Maniobra | Objetivos | Pasadas | Error lateral máximo | Menor carga relativa | Separación mínima al aparcamiento |
|---|---|---:|---:|---:|---:|
| Entrada y salida continuas | 12 y 18 km/h | 96 | 20,7 cm | 74,1 % | 37,9 cm |
| Calzada principal en ambos sentidos | 20 y 30 km/h | 96 | 6,2 cm | 85,5 % | 45,9 cm |
| Salida con parada y arranque | 12 y 18 km/h | 48 | 17,8 cm | 50,3 % | 43,3 cm |

En las 48 detenciones se mantuvo la posición durante 1,5 s. La esquina delantera quedó entre 87 y 127 cm antes de la pintura. El [detector de la práctica](ingenieria.md#frenada-en-el-extremo-norte-de-alférez) registró una sola omisión en cada una de las 48 salidas deliberadamente sin detención. No la registró en las demás pasadas. Esta prueba usa un controlador automático y el motor de física, sin tráfico simultáneo. En el primer montaje un coche aparcado invadía la trayectoria del giro. Se liberó la curva y se ajustó el recorrido al comenzar la fila. El barrido del modelo más ancho volvió a pasar sin contacto.

![Raya de detención junto a la isleta de noche](media/lateral-norte-noche.jpg)

### Cruce a pie y tráfico de la lateral

* En los [512 ensayos peatonales](../tools/pirez-rise-traffic.mjs) hubo dos o cuatro coches por escena, ocho combinaciones de carrocerías, cuatro de velocidad, cuatro instantes de solicitud y dos estados del firme. Completaron el paso los 512 peatones. Se observaron 657 paradas, una separación mínima de 1,85 m entre peatón y coche y de 91 cm entre coches. La espera máxima del peatón fue de 3,57 s.
* En la primera prueba con cola y lluvia una frenada rebasó en 47 cm el margen virtual del paso. El cálculo de la cola ahora incluye el extremo de la franja, la posición del nodo y el largo del vehículo. Al repetir la serie, el menor margen observado al parar fue de 38 cm.
* Se completaron 672 [encuentros por parejas](../tools/terrace-traffic.mjs), 288 en el extremo norte. En estos últimos la separación mínima fue de 1,19 m entre coches en movimiento y 50,5 cm respecto al aparcamiento. Los 96 vehículos que llegaron desde la lateral esperaron al menos 1,5 s y dejaron entre 63 y 65 cm antes de la raya. Se mantuvo una sola reserva de la calle estrecha en las veinte sesiones de tráfico con diez semillas y dos estados del firme. El [encuentro en la recta](#encuentro-en-la-lateral-de-alférez) se ensayó por separado en la revisión siguiente.
* Se repitió el [servicio de guaguas](../tools/transit-traffic.mjs) en seco y con lluvia. Hubo 160 visitas y 718 cruces del entorno escolar en cada serie, sin contactos ni bloqueos detectados. Las [42 rutas municipales](recorridos.md) se completaron sin recolocaciones.

### Escena del paso norte

Pasaron 485 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño de los módulos de JavaScript. En Chrome se comprobó el encuentro entre el coche que gira hacia Aulaga y la guagua 35 con las semillas 27 en seco y 15 en lluvia. Tras cambiar los recorridos del tráfico, la semilla 25 ya no situaba a los dos vehículos juntos en la toma. Para la captura del STOP se esperó a que el coche llevara 0,43 s detenido, también con lluvia. Se corrigieron un extremo de la barandilla sin cobertura de colisión, la altura de la senda y la vegetación sobre la acera.

En Siete Palmas se repitieron cuatro vistas de Pintor Felo Monzón con lluvia. La prueba detectó once peatones y dos guaguas, comprobó 39 posiciones de barrera y dejó libres 3.202 posiciones de paso.

Chrome completó 152 vistas en cada configuración de día, con lluvia, de noche y con calidad baja. En cada serie 6.624 puntos de pintura y rejillas tenían soporte sobre los triángulos de la calzada. En el extremo norte se comprobaron 495 de esos puntos, 170 posiciones de colisión, 128 posiciones libres en la senda, 3.208 posiciones en las calzadas y seis luminarias y una señal con los doce coches. El menor contraste entre una franja y su hueco vecino fue de 101 niveles de día, 71 con lluvia y 152 en calidad baja. Se omitió la medida de contraste nocturna.

Las tres posiciones de salida permitieron acelerar con lluvia y generar informes locales en Edge 159, Firefox 162 y WebKit 27.2. En la primera ejecución de WebKit desde la lateral se agotó el tiempo de consulta del velocímetro. La repetición completa de esa salida en los tres motores finalizó sin errores. En Chrome local se avanzó desde el paso norte 29 m, con una frenada y una máxima de 25,6 km/h.

En Electron local en un Apple M2 Max, con cabina a 1.920 × 1.080, tráfico y calidad altos y lluvia, los dos arranques desde la lateral terminaron con informe y sin contacto. El coche recorrió 8 m en cada uno y alcanzó 19,2 km/h. La medición abarca el arranque en el tramo recto y la espera tras frenar. El giro completo se comprobó en la prueba de física.

| Perfil de Electron | Carga de escena | Intervalos de fotograma | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|
| Nuevo | 10,27 s | 674 | 62,07–68,47 FPS | 41,7 ms |
| Reutilizado | 3,40 s | 661 | 61,98–66,99 FPS | 43,1 ms |

Cada serie contiene ocho ventanas de medición. La variación de carga se concentró en la preparación de la iluminación, la vista trasera y la cabina. Falta aislar la causa con más repeticiones. Son medidas breves del navegador integrado en un único equipo.

## Salida sur de la lateral de Alférez

El 23 de diciembre de 2026 se reprodujo el [análisis de tres vuelos y del jardín](palmas.md#salida-sur-de-la-lateral-de-alférez) con SHA-256 `021e5a61178b883d775d5458b62e1d0a6e1c76f8716ad29f59d6e19b46de3846`. Las [ocho pruebas de la zona](../tests/alferez-mouth.test.ts) verifican los perfiles, las uniones y las reacciones en ambas caras de la isleta. Comprueban las cinco rejillas con huella completa y parcial y las tres salidas con los doce coches.

### Incorporación y descenso

El [ensayo de conducción](../tools/alferez-mouth-drive.mjs) usa una guía de 48 m sobre los segmentos del grafo. Hubo cuatro trayectorias, doce modelos, dos velocidades objetivo por trayectoria y dos condiciones de agua, 0 y 3 mm. El ensayo arranca en marcha y solo modifica volante y pedales a 30 Hz. A 120 Hz se comprueban el contacto con el bordillo y las carrocerías aparcadas. El tráfico en movimiento se ensaya aparte.

| Trayecto | Objetivos | Pasadas completas | Error lateral máximo | Menor carga relativa por rueda | Hueco mínimo al aparcamiento |
|---|---|---:|---:|---:|---:|
| Entrada y salida de la lateral | 12 y 18 km/h | 96 | 22,8 cm | 64,3 % | 31,6 cm |
| Calzada principal en ambos sentidos | 20 y 30 km/h | 96 | 4,0 cm | 70,2 % | 62,5 cm |

El primer montaje dejó solo 8,1 cm al salir de la lateral. Se ajustó el tamaño y la posición del coche aparcado al oeste. Durante el giro también se detectó una asignación errónea de calle al seguir recto. Después del ajuste, con desviaciones de 0 y ±11 cm, cada recorrido cambia de segmento una sola vez. El máximo residuo diagonal entre ruedas fue de 10,84 mm con el ajuste final del peralte. Las cargas se compararon con la carga estática a partir de los primeros 0,43 s. Los resultados son del modelo y quedan pendientes de contraste en carretera.

Se completaron los 672 [encuentros por parejas](../tools/terrace-traffic.mjs) en los dos extremos de la lateral. En los 384 del extremo sur, 96 requirieron parar. Se midió un mínimo de 1,194 m entre coches en movimiento y 0,636 m a los aparcados. Los seis casos con el jugador ocupando la incorporación durante ocho segundos, en seco y con agua, reanudaron la marcha al despejarse el paso. La prueba no incluye dos vehículos que ya estén frente a frente en el estrechamiento.

![Espera en la lateral mientras otro coche continúa hacia La Feria](media/lateral-sur-espera.jpg)

En la revisión de las zonas vecinas se completaron 48 incorporaciones desde Germán Pirez y 42 recorridos a municipios sin reinicios. En cada condición de agua se contabilizaron 160 visitas de las líneas 26 y 35 y 718 travesías a pie en el entorno de Hoya, sin contactos ni bloqueos detectados.

### Comprobación visual y rendimiento

Pasaron 475 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño de tres módulos de JavaScript superiores a 500 kB. En Chrome se comprobaron de día, con lluvia, de noche y en calidad baja 131 vistas del entorno escolar y 17 de La Feria por configuración. Se cubrieron 6.129 y 8.235 muestras de marcas y rejillas por serie, respectivamente. La prueba de la boca sur detectó el pretil en 36 puntos y dejó libres las nueve plazas y 1.604 posiciones de circulación. Se comprobaron cuatro farolas con luz y colisión en los doce modelos.

Una inspección desde el lado de La Feria descubrió un triángulo de vegetación que sobresalía por las baldosas. Se ajustó el jardín a la pendiente y se sustituyeron las puertas que daban al parterre por ventanas. Se repitieron 18 vistas de la zona en las cuatro configuraciones. Las 2.763 muestras de cada repetición tuvieron soporte de calzada.

![La calle de noche vista desde el jardín](media/lateral-sur-noche.jpg)

Se repitieron cuatro vistas de Siete Palmas con lluvia, incluida la presencia de once paseantes y dos guaguas en la avenida. Edge 159, Firefox 162 y WebKit 27.2 iniciaron las tres salidas de Alférez con lluvia, cambiaron de cámara, activaron el limpiaparabrisas y generaron los nueve informes. Un intento anterior en Firefox agotó los 30 s de espera al elegir el agua. La repetición completa terminó sin errores.

En dos arranques locales de Electron en M2 Max, a 1.920 × 1.080 en cabina, con calidad y tráfico altos y lluvia, el tramo desde iniciar la conducción hasta cargar la escena duró 14,57 s en el primer perfil y 3,70 s al reutilizarlo. Las dieciséis ventanas registraron entre 55,78 y 64,40 fotogramas por segundo. De 1.282 intervalos, uno superó los 50 ms y el máximo fue 50,5 ms. El protocolo inicial mantenía el volante recto y esperaba demasiado para frenar al acercarse a los aparcados.

En la repetición se acortó la aceleración para detenerse antes de la curva. En Electron se cargó la escena en 3,41 y 3,53 s. Se avanzó 6 y 7 m a máximas de 15,8 y 17,2 km/h. El informe de cada sesión registró dos aplicaciones de freno, incluida la sujeción en la pendiente durante la preparación, sin avisos de contacto. Las 16 ventanas registraron de 59,47 a 69,07 fotogramas por segundo. De 1.344 intervalos, el más largo duró 43,7 ms. Ambas series miden intervalos de presentación en pruebas breves, con el coche detenido parte del tiempo. Quedan pendientes las sesiones largas y otras GPU.

En la [versión desplegada](https://github.com/Ale-Newport/JustDrive/actions/runs/51264874489) coincidieron los siete recursos de la aplicación con la compilación local. En Chrome, con lluvia, tráfico alto y cámara de conductor, se aceleró y frenó desde las tres salidas. En la lateral se recorrieron 5 m hasta 15,5 km/h. En la calzada principal fueron 26 m de subida hasta 23,8 km/h y 33 m de bajada hasta 29,8 km/h. Los tres informes registraron una frenada y cero faltas. Estas comprobaciones cortas verifican el arranque, la conducción y el informe en la web pública. Para el giro completo se usó la prueba de conducción de 48 m descrita arriba.

## Pruebas del paseo de Siete Palmas

El 23 de diciembre de 2026 se volvió a ejecutar el [análisis de las bandas de la mediana](palmas.md#el-paseo-entre-las-dos-calzadas). Se obtuvo el mismo archivo de medidas con SHA-256 `01e917d883bf0f55ebce2516f18ba918294cae8b9fb703450c8de5cd107fc454`. Las [pruebas de geometría](../tests/paseo.test.ts) verifican las lecturas, los empalmes de los ocho rebajes, el sentido de las dos salidas y la separación respecto a los coches aparcados.

### Apoyo y cambios de carril

Se evaluaron las cuatro huellas de cada uno de los doce coches cada 25 cm en 248 m por sentido. Se usaron dos carriles generales y el trazado de la línea 26 en cada calzada. En total fueron 71.496 posiciones, comparadas sobre la misma red antes y después de ajustar la rasante. El residuo diagonal es la cuarta parte de la diferencia entre las sumas de altura de las parejas de ruedas opuestas.

| Máximo del residuo diagonal | Relieve previo | Perfil ajustado |
|---|---:|---:|
| Dos carriles de subida | 4,728 mm | 0,0034 mm |
| Dos carriles de bajada | 4,470 mm | 0,0056 mm |
| Trayectoria exterior de subida | 7,402 mm | 0,099 mm |
| Trayectoria exterior de bajada | 6,497 mm | 0,115 mm |

El resultado cuantifica el alisado de la base geométrica. No incluye el efecto individual de rejillas y pintura, ni mide la rugosidad de la calle real.

En los [ensayos de conducción](../tools/paseo-drive.mjs), un regulador aplicó volante y pedales a 30 Hz, con la dinámica del vehículo a 120 Hz. Se combinaron los doce coches, los dos sentidos, objetivos de 30 y 40 km/h, calzada seca y 3 mm de agua. El tercer trayecto pasa al carril interior y regresa al de origen. Se mantuvieron los 34 coches estacionados. Se excluyeron los peatones, las fases del semáforo y el resto de la circulación en estas pasadas.

| Trayecto de 248 m | Completados | Desviación máxima | Carga mínima sobre la estática | Hueco mínimo al aparcamiento |
|---|---:|---:|---:|---:|
| Junto al carril exterior | 96/96 | 1,02 cm | 91,69 % | 3,017 m |
| Junto al estacionamiento | 96/96 | 1,01 cm | 91,73 % | 0,356 m |
| Doble cambio de carril | 96/96 | 8,30 cm | 89,08 % | 0,401 m |

La carga mínima y la aceleración lateral se cuentan a partir del primer medio segundo. La aceleración lateral máxima fue de 0,872 m/s², redondeada al alza. Ningún vehículo alcanzó un bordillo o un coche aparcado. El margen mínimo de la carrocería hasta el eje de la línea que separa el carril exterior fue de 25 cm.

![Rebaje y banda de encaminamiento en uno de los pasos de la avenida](media/paseo-rebaje.jpg)

### Frenada sobre los ocho pasos

La [serie de frenadas](../tools/paseo-stop.mjs) empieza con el eje delantero a 40 cm del inicio de cada paso. Se aplicó el freno a fondo con el embrague pisado y sin tiempo de reacción. Se repitió cada entrada en seco, con 3 mm de agua y en dos controles mojados que anulan por separado la pendiente longitudinal o el efecto de la pintura. Son 1.536 frenadas en total.

| Sentido y entrada | Distancia en seco | Con 3 mm de agua | Efecto de la pendiente en mojado | Aumento por la pintura en mojado |
|---|---:|---:|---:|---:|
| Subida a 30 km/h | 3,83–4,68 m | 5,98–7,21 m | −0,68 a −0,45 m | 0,57–1,32 m |
| Subida a 40 km/h | 6,71–8,04 m | 10,44–12,42 m | −1,08 a −0,64 m | 0,70–1,75 m |
| Bajada a 30 km/h | 4,15–5,24 m | 6,77–8,64 m | +0,44 a +0,80 m | 0,25–1,54 m |
| Bajada a 40 km/h | 7,27–8,86 m | 12,01–14,10 m | +0,81 a +1,13 m | 0,30–2,04 m |

En las 384 entradas mojadas de referencia se registró contacto parcial y completo con la pintura. El giro máximo del coche durante la frenada fue inferior a 0,97°. Las distancias son resultados del simulador y falta contrastarlas con vehículos instrumentados.

### Encuentros peatonales y guaguas

En la primera versión, una persona que ya podía pasar se detenía en el eje del cruce. Su centro llegó a 11,5 cm de quien atravesaba el paso con semáforo. Se corrigió la decisión de frenar considerando la distancia que les falta a los dos para coincidir.

En la [prueba corregida](../tools/paseo-people.mjs) se simularon diez instantes iniciales del ciclo, 620 s por serie a 30 Hz. Los once paseantes completaron más de una vuelta en cada serie. En 2.046.000 posiciones hubo 114 detenciones. La separación mínima entre centros fue de 1,106 m en el paso con semáforo, 1,138 m en los otros tres cruces y 1,840 m entre paseantes. La prueba aísla el tráfico peatonal.

![Paso central y semáforos en el paseo de noche](media/paseo-noche.jpg)

Con la circulación activa, las líneas 26 y 35 completaron en conjunto 160 visitas en seco y otras 160 en lluvia, sin contactos ni bloqueos detectados. En las calles del entorno de Hoya del Enamorado se contabilizaron 718 travesías completas por condición. Se repitieron 48 incorporaciones desde Germán Pirez y cuatro vistas de la confluencia, el paso de las palmeras y el giro ante la línea 35 con lluvia. Los 42 recorridos a municipios terminaron sin recolocaciones.

### Imagen y rendimiento del paseo

Pasaron 467 pruebas de Node, cuatro de Python y la compilación web. Vite avisó de tres módulos JavaScript mayores de 500 kB. Chrome completó 32 vistas en cada configuración de día, con lluvia, de noche y en calidad baja. En cada serie se verificaron 11.997 muestras de las marcas y rejillas sobre los triángulos de calzada, sin huecos. El detector de obstáculos reconoció los 39 puntos de los trece bancos y dejó libres 1.214 posiciones a pie y 1.988 en los carriles generales.

En Edge 159, Firefox 162 y WebKit 27.2 se abrieron las dos salidas con lluvia, se probaron las cámaras y el limpiaparabrisas y se generó el informe. Tras 2,1 s de acelerador, el indicador marcaba entre 16 y 17 km/h en subida y 20 km/h en bajada.

En Electron sobre Apple M2 Max, a 1.920 × 1.080 en cabina, con tráfico alto, calidad alta y lluvia, la carga después de elegir la subida duró 13,55 s con perfil nuevo y 3,17 s al repetir. Entre las fases de iluminación de la calle y vista trasera transcurrieron 10,29 y 1,08 s. En ocho ventanas de observación por arranque se midieron 53,20–57,88 y 51,49–59,77 fotogramas por segundo. De 1.198 intervalos registrados, uno duró más de 50 ms y llegó a 51,6 ms. Esta muestra corta no acredita 60 fotogramas por segundo sostenidos.

Para reproducir la serie principal se necesitan las tres ortofotos en caché, la red y el relieve preparados. Las pruebas de navegador local usan el servidor de desarrollo en el puerto 5173.

```sh
.venv/bin/python geo/paseo.py
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/paseo-drive.mjs
node --import tsx tools/paseo-stop.mjs
node --import tsx tools/paseo-people.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node --import tsx tools/pirez-court-drive.mjs --merge
node --import tsx tools/pirez-court-drive.mjs --merge --thirty
node tools/municipalities.mjs
node tools/park-front.mjs --avenue
for mode in --rain --night --low
do
  node tools/park-front.mjs --avenue "$mode"
done
node tools/park-front.mjs --saramago forkPlan forkWait zebraPalm serviceA --rain
for start in --paseo --paseo-north
do
  node tools/browsers.mjs http://127.0.0.1:5173/ --water "$start"
done
node tools/benchmark-desktop.mjs --paseo
```

## Parada y arranque entre Germán Pirez y Alférez

El 23 de diciembre de 2026 se volvió a ejecutar el [análisis de las tres ortofotos](palmas.md#la-confluencia-de-germán-pirez-y-alférez). Las dos extracciones dieron el mismo fichero, con SHA-256 `7451af9bd63410e2c48f5821bcf8732cae5ffaa4d4aebf1c9e9701ec38e3cc89`. Los resultados siguientes corresponden a la simulación.

### Carriles y ruedas

Se comprobaron [diez empalmes y cuatro uniones de acera](../tests/pirez-fork.test.ts), el reconocimiento de la barra y las ocho rejillas, la superficie de la isleta y la continuidad del nombre de la calle al pasar por el nodo. En el primer descenso, ocho carrocerías en mojado cambiaban erróneamente a Germán Pirez al pasar por la tangente común. Se corrigió el seguimiento y se repitió también con la trayectoria desplazada 11 cm a cada lado.

En 36.072 posiciones de los doce coches sobre tres enlaces en dos sentidos, ninguna carrocería tocó el bordillo. El hueco mínimo hasta los dos coches aparcados fue de 97,5 cm. Al ajustar la unión entre rasantes se midió un alabeo máximo del apoyo de 4,18 mm en subida por el ramal y 13,80 mm en sentido inverso. En la prueba de los carriles paralelos de la subida anterior se conserva la comparación de longitudes de arco hasta que los ejes se separan. Los límites de inclinación transversal y alabeo se comprueban por separado en la parte que converge.

En [conducción con el modelo completo](../tools/pirez-court-drive.mjs), la guía aplica volante y pedales a 30 Hz y el coche se integra a 120 Hz. Se combinaron firme seco y 3 mm de agua. En Alférez se recorrieron 66 m en ambos sentidos. Desde Germán Pirez se frenó hasta parar y se mantuvo el freno 1,5 s antes de subir al carril de Alférez.

| Trayecto | Entrada | Completados | Desviación máxima | Carga mínima sobre la estática | Aceleración lateral máxima |
|---|---:|---:|---:|---:|---:|
| Alférez | 19,8 km/h | 48/48 | 5,22 cm | 82,96 % | 0,51 m/s² |
| Alférez | 30 km/h | 48/48 | 5,74 cm | 83,22 % | 1,36 m/s² |
| Parada y salida | 19,8 km/h | 24/24 | 18,87 cm | 62,80 % | 1,31 m/s² |
| Parada y salida | 30 km/h | 24/24 | 18,87 cm | 64,26 % | 1,32 m/s² |

El primer regulador pedía demasiado freno al final de la parada y dejó una rueda al 47,8 % de su carga estática. Se adelantó la reducción de velocidad en el ensayo. En los 48 intentos finales la esquina delantera quedó entre 1,16 y 1,39 m antes de la pintura. El retroceso máximo durante la salida fue de 1,31 cm. Se completaron además 96 pasadas por las palmeras y 96 por la lateral.

![El coche que llega por Germán Pirez permanece detenido mientras pasa otro por Alférez](media/confluencia-espera.jpg)

### Frenada sobre el rótulo y la barra

En una [prueba aparte](../tools/pirez-rise-braking.mjs) se aplicó el freno a fondo tres metros antes del centro de la barra, con embrague pisado y sin girar. Se midió hasta la detención, aunque el coche rebasara la línea. La pendiente inicial modelada varió del 11,62 al 11,80 %. Se realizaron 96 frenadas con los doce coches. Las dos últimas columnas comparan cada frenada sobre agua con controles sin pendiente y sin efecto de la pintura, respectivamente.

| Entrada | Seco | Con 3 mm de agua | Reducción por la subida | Aumento por la pintura |
|---|---:|---:|---:|---:|
| 25 km/h | 2,51–3,06 m | 3,68–4,02 m | 0,57–0,76 m | 0,19–0,34 m |
| 30 km/h | 3,56–4,34 m | 5,37–6,03 m | 0,92–0,98 m | 0,28–0,36 m |

Se repitieron 192 frenadas en cada uno de los dos pasos anteriores. Las distancias excluyen el tiempo de reacción. Queda pendiente la validación con instrumentación en vehículos reales.

### Incorporación y encuentro con la guagua

En [512 encuentros dirigidos](../tools/pirez-fork-traffic.mjs), con ocho repartos de vehículos, cuatro condiciones de llegada al ramal, cuatro distancias del coche prioritario, con y sin un segundo coche en cola y en seco y mojado, todos los coches del ramal pararon y salieron. El menor margen a la línea fue de 68,2 cm y la espera máxima de 5,67 s. La menor separación entre vehículos móviles fue de 3,65 m. En tráfico libre se probaron veinte semillas por estado del firme durante 90 s a 30 Hz. Entre las dos series se contabilizaron 101 paradas y 94 incorporaciones completadas antes del corte. Siete seguían pendientes al finalizar su ventana. En 59.179 observaciones de coches dentro del tramo se midió una separación mínima de 1,18 m entre vehículos del tráfico y de 1,01 m hasta los estacionados.

Se completaron los 512 encuentros en cada paso y los 672 ensayos de las bocas de la lateral. Los 42 recorridos a los municipios terminaron sin reinicios.

Al repetir el servicio se encontró una colisión en La Feria en la semilla 5, a los 28,73 s de la observación de la parada 608. La guagua arrancaba mientras un coche detenido en diagonal seguía ocupando parte de su carril. Se extendió la anticipación al girar y se incluyó la proyección de la carrocería oblicua en la detección. Se añadió una [prueba con el coche inmovilizado](../tests/transit.test.ts). Al repetir la serie se observaron 160 visitas de las líneas 35 y 26 por condición, en seco y en lluvia, sin contactos ni paradas omitidas. En cada serie se completaron 718 cruces peatonales en la zona escolar, 160 en cada uno de los dos pasos de Alférez y Germán Pirez. Para la captura del encuentro con la 35 en Albahaca se usaron las semillas 25 y 15 en seco y con lluvia. Se mantuvieron el instante y los márgenes de posición.

![El descenso por Alférez con lluvia y las pistas junto a la isleta](media/confluencia-descenso.jpg)

### Revisión visual y reproducción

Se superaron 459 pruebas de Node, cuatro de Python y la compilación web. Vite avisó del tamaño de tres módulos JavaScript de más de 500 kB. En Chrome se comprobaron 115 vistas en cada configuración de día, con lluvia, de noche y en calidad baja. En cada una de las cuatro series, los 5.823 puntos de prueba de pintura y rejillas coincidieron con el asfalto. De ellos, 801 pertenecen a la confluencia. Se activó la colisión del cerramiento en 113 posiciones, se comprobaron las tres luces, los cuatro postes con los doce coches, las dos plazas ocupadas y el paso de un vehículo de 2 × 5 m en 1.604 posiciones. En Siete Palmas se repitieron bajo lluvia 2.151 apoyos de pintura y rejillas y 540 comprobaciones contra postes en Pintor Felo Monzón.

Edge 159, Firefox 162 y WebKit 27.2 iniciaron los tres puntos de partida con lluvia, cambiaron de cámara, usaron el limpiaparabrisas y generaron el informe. Al acelerar durante 2,1 s se registraron 11 km/h desde Germán Pirez, 19 km/h desde la subida de Alférez y 26 km/h en el descenso. Estas nueve sesiones breves verifican los accesos y los mandos. Los ensayos de trayectoria se hicieron por separado en Node.

En dos arranques locales de Electron en Apple M2 Max, a 1.920 × 1.080 en cabina, con tráfico alto, calidad alta y lluvia, la carga después de elegir la salida duró 9,42 y 3,46 s. Entre iluminación de la calle y vista trasera transcurrieron 6,15 y 1,20 s. En ocho ventanas por arranque, las medias variaron entre 55,40 y 65,81 imágenes por segundo. De los 1.307 intervalos, uno superó los 50 ms y llegó a 50,2 ms. Son dos recorridos breves de unos diez metros, con parte de las muestras en reposo. Queda por aislar la espera en el primer arranque y medir sesiones prolongadas.

Con las tres ortofotos de Saramago en caché, las capas locales preparadas y la web en el puerto 5173, se puede repetir la serie principal con estos comandos.

```sh
.venv/bin/python geo/pirez_fork.py
npm test
.venv/bin/python -m unittest discover geo
npm run build
for route in --fork --merge --palms --terrace
do
  node --import tsx tools/pirez-court-drive.mjs "$route"
  node --import tsx tools/pirez-court-drive.mjs "$route" --thirty
done
node --import tsx tools/pirez-rise-braking.mjs --fork
node --import tsx tools/pirez-fork-traffic.mjs
node --import tsx tools/pirez-rise-traffic.mjs
node --import tsx tools/pirez-rise-traffic.mjs --palms
node --import tsx tools/terrace-traffic.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/municipalities.mjs
node tools/park-front.mjs --saramago
node tools/park-front.mjs --saramago --rain
node tools/park-front.mjs --saramago --night
node tools/park-front.mjs --saramago --low
node tools/park-front.mjs --avenue grate zebra2 --rain
for route in --fork-stop --fork --fork-down
do
  PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water "$route"
done
node tools/benchmark-desktop.mjs --fork
```

## Alférez a dos alturas

El 23 de diciembre de 2026 se ejecutó dos veces la [extracción de Saramago](palmas.md#el-paso-de-las-palmeras-y-la-vía-lateral-de-alférez). Ambas salidas coincidieron byte por byte con [palm-crossing.json](../core/palm-crossing.json). Pasaron 452 pruebas de Node, cuatro de Python y la compilación web. Vite avisó del tamaño de los tres módulos JavaScript, superiores a 500 kB. Los resultados siguientes proceden del simulador.

### Apoyo de las ruedas y dirección

Se midieron 24.024 posiciones en los carriles de Alférez y 43.344 en los seis enlaces de la lateral. Se probaron [los doce modelos en ambos sentidos](../tests/palm-crossing.test.ts). No se detectaron invasiones de bordillo ni contactos con coches estacionados. La separación mínima entre carrocerías fue de 46,7 cm en la principal y de 44,6 cm en la lateral. En la primera, los máximos absolutos de pendiente, inclinación transversal y alabeo fueron 6,35 %, 2,63 % y 1,59 mm. En la lateral y sus accesos fueron 10,01 %, 8,14 % y 5,93 mm. En 1.001 muestras de la trayectoria positiva, la diferencia máxima respecto al terreno original fue de 0,62 m en la principal y de 1,81 m en la lateral con sus accesos.

En los [recorridos dinámicos](../tools/pirez-court-drive.mjs) se actualizaron los mandos a 30 Hz y las fuerzas a 120 Hz. Cada fila combina los dos sentidos en seco y con 3 mm de agua. Se descartaron los primeros 0,4 s al medir las cargas y aceleraciones. La lateral incluye las dos curvas salvo los 3,90 m finales en cada extremo. Tras una desviación inicial de 33,6 cm en la curva norte a 30 km/h se reajustaron dos puntos de la trayectoria en 14 y 46 cm.

| Recorrido | Velocidad de entrada | Completados | Desviación máxima | Carga mínima respecto al reposo | Aceleración lateral máxima |
|---|---:|---:|---:|---:|---:|
| Principal | 19,8 km/h | 48/48 | 5,41 cm | 85,03 % | 0,39 m/s² |
| Principal | 30 km/h | 48/48 | 5,80 cm | 88,13 % | 0,97 m/s² |
| Lateral | 19,8 km/h | 48/48 | 16,10 cm | 84,11 % | 1,44 m/s² |
| Lateral | 30 km/h | 48/48 | 20,74 cm | 68,64 % | 3,47 m/s² |

![Vista desde el puesto de conducción de la vía lateral](media/palmeras-cabina.jpg)

### Frenada en el paso de nueve franjas

En las [192 frenadas](../tools/pirez-rise-braking.mjs) se aplicó el freno a fondo cinco metros antes del centro del paso con embrague pisado y dirección recta. Por cada modelo, velocidad y sentido hubo cuatro ensayos. A la frenada en seco y con 3 mm de agua se añadieron dos controles en mojado. En uno se anuló la pendiente y en el otro se reemplazó el agarre de la pintura por el del asfalto. La última columna compara distancias con y sin pintura para cada coche.

| Entrada | Sentido | Seco | Con agua | Distancia añadida por la pintura en mojado |
|---|---|---:|---:|---:|
| 25 km/h | Subida | 2,63–3,28 m | 4,02–4,35 m | 0,11–0,23 m |
| 25 km/h | Bajada | 2,91–3,62 m | 4,56–5,25 m | 0,06–0,57 m |
| 30 km/h | Subida | 3,79–4,69 m | 5,93–6,60 m | 0,33–0,46 m |
| 30 km/h | Bajada | 4,16–5,08 m | 6,57–7,38 m | 0,15–0,77 m |

La pendiente inicial modelada es del 3,8 % en subida y del 5,6 % en bajada. En descenso a 30 km/h con agua la pendiente añadió entre 0,55 y 0,64 m de frenada respecto al control horizontal. Se repitieron también las 192 frenadas de Germán Pirez. No se incluyen tiempos de reacción ni se dispone de frenadas medidas en la calle.

### Peatones y tráfico de la vía lateral

En cada uno de los dos puntos de observación, durante 90 s a 30 Hz, un peatón completó cuatro cruces y recorrió dos veces la escalera. Nunca mantuvo solicitados ambos pasos a la vez. Se comprobó que puede detenerse al llegar a la segunda calle si se aproxima un coche. También se ensayó la posición del pie de apoyo en los quince escalones en ambos sentidos.

Se completaron [512 encuentros en cada paso](../tools/pirez-rise-traffic.mjs) con dos o cuatro coches. En la calzada de Alférez se registraron 700 paradas, un mínimo de 53,5 cm entre frontal y línea virtual y 2,28 m de separación mínima respecto al peatón. En Germán Pirez las mismas medidas fueron 740 paradas, 44,2 cm y 1,09 m. La espera máxima tras la petición fue de 4,53 y 7,25 s respectivamente.

La primera prueba libre con la semilla 9 produjo una colisión al girar a la izquierda hacia la lateral. También se encontraron dos coches en sentidos opuestos dentro del tramo estrecho. Tras reservar la entrada, 20 de los primeros 480 encuentros dirigidos seguían parados al terminar la prueba. Se eliminó una doble cesión entre carriles separados y se incorporaron dos casos de paso recto. Terminaron [672 de 672 encuentros](../tools/terrace-traffic.mjs) en los dos accesos con ocho repartos de coches, seis distancias de aproximación y dos estados del firme. En otros veinte ensayos libres de 80 s con tráfico alto se registraron 16 entradas al tramo estrecho sin solapamientos con otros coches en la zona comprobada. En los 672 ensayos dirigidos la menor separación entre carrocerías fue de 1,19 m. El observador permaneció fuera de la calzada.

En las líneas 35 y 26 se observaron 160 visitas por condición, sin contactos ni paradas omitidas. Se completaron 715 cruces peatonales en seco y 716 en lluvia, incluidos 160 en cada uno de los dos pasos enlazados en cada condición. Para la captura de la línea 35 al girar hacia Aulaga se usaron las semillas 47 y 34, respectivamente, con el mismo instante y margen de posición para ambos vehículos. Finalizaron también los 42 recorridos a los municipios, 1.243,71 km en conjunto sin reinicios.

### Comprobación visual y reproducción

Se comprobaron en Chrome 99 vistas en cada una de cuatro configuraciones de día, con lluvia, de noche y en calidad baja. En cada configuración se proyectaron 5.022 puntos sobre la calzada, sin huecos. De ellos, 1.656 corresponden a los 164 trazos y 20 rejillas nuevos. Se comprobó la colisión del muro en 320 posiciones, el registro de diez luces con sus bases, los 39 aparcamientos y el paso de una carrocería de 2 × 5 m en 1.604 posiciones. En el segundo paso de Pintor Felo Monzón se repitieron con lluvia 2.151 apoyos y 540 comprobaciones contra postes. En Edge, Firefox y WebKit se salió en Alférez con 2,6 mm de agua, se alcanzaron 19 km/h y se generó el informe.

En Electron sobre Apple M2 Max, a 1.920 × 1.080 en cabina, con calidad y tráfico altos y lluvia, los dos arranques locales tardaron 9,67 s y 3,57 s tras elegir el recorrido. Entre las fases de iluminación de la calle y vista trasera transcurrieron 6,32 s y 1,26 s respectivamente. En ocho ventanas por arranque, las medias variaron entre 55,37 y 63,51 imágenes por segundo. En los 1.289 intervalos registrados durante la conducción el máximo fue 41,7 ms. La muestra es corta y la causa del retraso inicial sigue sin aislar.

Con las tres ortofotos de Saramago en caché, las capas locales preparadas y la web en el puerto 5173, se puede repetir la revisión con estos comandos.

```sh
.venv/bin/python geo/palm_crossing.py
node --import tsx --test tests/palm-crossing.test.ts
for road in --palms --terrace
do
  node --import tsx tools/pirez-court-drive.mjs "$road"
  node --import tsx tools/pirez-court-drive.mjs "$road" --thirty
done
node --import tsx tools/pirez-rise-braking.mjs --palms
node --import tsx tools/pirez-rise-traffic.mjs --palms
node --import tsx tools/terrace-traffic.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/transit-traffic.mjs --rain
node tools/municipalities.mjs
node tools/park-front.mjs --saramago
for mode in --rain --night --low
do
  node tools/park-front.mjs --saramago "$mode"
done
node tools/park-front.mjs --avenue grate zebra2 --rain
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --water --palms
node tools/benchmark-desktop.mjs --palms
```

## Subida de Germán Pirez hacia Alférez

El 23 de diciembre de 2026 se ejecutó dos veces la [extracción de los tres vuelos de Saramago](palmas.md#las-tres-pistas-y-el-paso-de-germán-pirez-hacia-alférez). Ambas salidas coincidieron byte por byte con [pirez-rise.json](../core/pirez-rise.json). Pasaron 441 pruebas de Node, cuatro de Python y la compilación web. Vite avisó de tres módulos de más de 500 kB.

### Apoyo y dirección en la ladera

Se muestrearon [1.001 posiciones por sentido con doce vehículos](../tests/pirez-rise.test.ts). No se detectaron contactos con los 344 segmentos de bordillo. Los máximos absolutos fueron 8,04 mm de alabeo en los apoyos, 1,98 % de inclinación transversal y 17,13 % de pendiente. Para comprobar que [la transición de cotas](ingenieria.md#rasante-compartida-junto-a-alférez) también respeta la calle superior se tomaron otras 301 posiciones por sentido y vehículo en cada segmento. El alabeo máximo fue de 1,40 mm en el 56417 de Alférez y 2,96 mm en el 56663 de Germán Pirez.

En el [recorrido dinámico](../tools/pirez-court-drive.mjs) los mandos se actualizan a 30 Hz y las fuerzas a 120 Hz. Cada fila incluye los dos sentidos en seco y con 3 mm de agua. Para calcular la carga y la aceleración lateral se excluyeron los primeros 0,4 s de asentamiento de la suspensión. Con el primer trazado, a 30 km/h la desviación alcanzaba 0,280 m y una rueda llegaba a soportar solo el 56,73 % de su carga estática. Se suavizó la curva que precede al paso y se repitió el recorrido completo.

| Entrada | Completados | Máxima desviación lateral | Menor carga por rueda | Aceleración lateral máxima |
|---|---:|---:|---:|---:|
| 19,8 km/h | 48/48 | 0,124 m | 76,28 % | 1,29 m/s² |
| 30 km/h | 48/48 | 0,178 m | 66,65 % | 2,95 m/s² |

![Subida desde la cabina con las pistas junto al carril derecho](media/subida-cabina.jpg)

### Frenada sobre el paso

En las [192 frenadas](../tools/pirez-rise-braking.mjs) se aplicó el freno a fondo a 6,5 m del centro del paso con embrague pisado y dirección recta. Se comparó cada vehículo en seco, con 3 mm de agua, con agua anulando la pendiente en el cálculo de fuerzas y con agua sustituyendo la pintura por asfalto. Las dos últimas columnas restan a la distancia en mojado la del ensayo de control correspondiente para el mismo vehículo.

| Sentido y entrada | Seco | Agua | Diferencia por pendiente | Diferencia por pintura |
|---|---:|---:|---:|---:|
| Subida a 25 km/h | 2,43–2,95 m | 3,40–3,74 m | −1,01 a −0,88 m | +0,06 a +0,15 m |
| Bajada a 25 km/h | 3,38–4,12 m | 6,37–6,96 m | +1,96 a +2,30 m | +0,69 a +1,06 m |
| Subida a 30 km/h | 3,46–4,15 m | 5,01–5,48 m | −1,48 a −1,33 m | +0,12 a +0,35 m |
| Bajada a 30 km/h | 4,90–6,17 m | 9,43–10,02 m | +2,82 a +3,28 m | +0,92 a +1,44 m |

Estas distancias empiezan al accionar el freno. Excluyen el tiempo de reacción. Las pendientes, la acumulación de agua y los coeficientes del neumático son valores del simulador pendientes de validación en calle.

### Cruce de peatones con tráfico en pendiente

El [ensayo a 30 Hz](../tools/pirez-rise-traffic.mjs) combina dos o cuatro coches, ocho repartos de vehículos, cuatro pares de velocidades de entrada, cuatro instantes de llegada del peatón y firme seco o mojado. Se calculó en cada instante la separación entre los contornos orientados de las carrocerías y un rectángulo de 0,60 × 0,65 m centrado en el peatón.

El primer cálculo permitía rebasar la barra hasta 0,225 m en seco y 2,26 m en mojado. Ocho de los 128 casos de dos coches con lluvia quedaron bloqueados. Al anticipar la frenada desde el segmento anterior y conservar la decisión de despejar el paso mientras el peatón espera, terminaron los 512 encuentros sin contactos y el peatón completó los 512 cruces. La espera máxima fue de 7,25 s. Se observaron separaciones mínimas de 1,095 m entre coches y 1,092 m respecto al peatón. En 740 paradas con velocidad inferior a 0,08 m/s en los últimos once metros, los márgenes mínimos a la barra fueron 0,670 m en seco y 0,443 m con lluvia.

![Luces de freno y paso ocupado durante el ascenso nocturno](media/subida-noche.jpg)

También finalizaron los 512 encuentros enlazados en Aulaga y Germán Pirez, los 144 recorridos físicos y los 128 encuentros de tráfico de la curva anterior. En las líneas 35 y 26 se observaron 160 visitas por condición sin contactos ni bloqueos. De los 556 cruces a pie en seco y 554 con lluvia, 160 por condición ocurrieron en la subida y 80 junto al aparcamiento. En las 42 rutas municipales se recorrieron 1.243,71 km simulados sin reposiciones.

### Calzada, cerramientos y rendimiento

En Chrome se revisaron 68 vistas en cada configuración de día en alta y baja, lluvia y noche. No hubo huecos en las 3.366 muestras por configuración, incluidas 198 en la subida. Se corrigió el extremo del muro que atravesaba la acera junto a la [rejilla](media/subida-rejilla.jpg). Se detectó el cerramiento en los 126 puntos probados y no se detectaron obstáculos al situar una carrocería de 5 × 2 m en 384 puntos de cada carril. Se comprobaron los impactos de las doce carrocerías con los cuatro postes y la separación en ambos sentidos. En el segundo paso de Pintor Felo Monzón se comprobaron 2.151 muestras de superficie y 540 impactos con lluvia.

En Edge 159, Firefox 162 y WebKit 27.2 se alcanzaron 17, 17 y 16 km/h con lluvia desde la salida de subida y se generó el informe. En dos arranques locales de Electron con el mismo perfil en M2 Max, a 1.920 × 1.080 en cabina con tráfico alto y lluvia, la carga después de elegir el recorrido duró 3,34 y 3,54 s. En ocho ventanas por arranque, las medias variaron entre 80,28 y 91,13 imágenes por segundo. El mayor de los 1.837 intervalos duró 27 ms. La muestra cubre el arranque, una aceleración breve, la frenada y la espera.

Para repetir las comprobaciones con los datos locales de Las Palmas y el relieve, inicia el servidor de desarrollo para las pruebas de navegador y compila antes de la prueba de Electron.

```sh
.venv/bin/python geo/pirez_rise.py
node --import tsx --test tests/pirez-rise.test.ts
node --import tsx tools/pirez-court-drive.mjs --rise
node --import tsx tools/pirez-court-drive.mjs --rise --thirty
node --import tsx tools/pirez-rise-braking.mjs
node --import tsx tools/pirez-rise-traffic.mjs
node tools/park-front.mjs --saramago
node tools/park-front.mjs --saramago --rain
node tools/park-front.mjs --saramago --low
node tools/park-front.mjs --saramago --night
node tools/browsers.mjs http://127.0.0.1:5173/ --water --rise
node tools/benchmark-desktop.mjs --rise
```

## Curva y aparcamiento de Germán Pirez

El 23 de diciembre de 2026 se reprodujo dos veces el [análisis del aparcamiento](palmas.md#el-aparcamiento-en-batería-de-germán-pirez) con las tres ortofotos de Saramago. Ambos ficheros coincidieron byte por byte con el versionado. Pasaron 434 pruebas de Node, cuatro de Python, Ruff para el nuevo análisis y la compilación web. Vite mantiene el aviso por módulos de más de 500 kB.

### Conducción con cuatro apoyos

Las [pruebas geométricas](../tests/pirez-court.test.ts) recorren 1.001 posiciones por sentido con doce vehículos. En las 24.024 posiciones el alabeo del plano de apoyo se mantuvo por debajo de 7 mm en valor absoluto y ninguna carrocería invadió un bordillo. El eje del pasillo se comprobó cada 20 cm con los doce coches. También se ensayaron los dos extremos del enlace, las divisiones, las seis rejillas y las separaciones entre los 17 coches estacionados.

El [ensayo dinámico](../tools/pirez-court-drive.mjs) calcula los mandos a 30 Hz y avanza el coche con cuatro pasos físicos de 1/120 s entre decisiones. Se repitió cada maniobra en ambos sentidos con los doce vehículos en seco y con 3 mm de agua. Se comprobó el contacto con los bordillos y con cada coche aparcado en cada paso físico. Se mide el error lateral del centro de la carrocería frente a la trayectoria de prueba. La carga mínima se expresa respecto a la carga estática de esa rueda tras descartar los primeros 0,4 s.

| Maniobra y velocidad inicial | Completadas | Máximo error lateral | Menor carga por rueda | Máxima aceleración lateral |
|---|---:|---:|---:|---:|
| Curva a 19,8 km/h | 48/48 | 0,115 m | 80,70 % | 1,51 m/s² |
| Curva a 30 km/h | 48/48 | 0,201 m | 61,57 % | 3,67 m/s² |
| Entrada a 8,82 km/h | 48/48 | 0,272 m | 63,22 % | 0,64 m/s² |

Antes del ajuste de la [rasante](ingenieria.md#rasante-y-frenada-en-la-curva-de-germán-pirez), a 19,8 km/h se llegó al 5,85 % de carga con agua. En el primer ensayo a 30 km/h, tres modelos tocaron el bordillo al bajar en ambas condiciones. El controlador de la prueba miraba demasiado lejos y recortaba la curva. Se limitó su anticipación a 3,2 m. Los 144 recorridos finales terminaron sin tocar bordillos ni coches. La maniobra de entrada acaba en el pasillo antes del cierre del fondo. La prueba deja fuera la maniobra de colocar el coche en una plaza y el tráfico que viene de frente.

![Curva del instituto desde la cabina con lluvia](media/german-parabrisas.jpg)

### Encuentros en la curva

El [ensayo de tráfico](../tools/pirez-court-traffic.mjs) combina dos o cuatro coches, ocho repartos de carrocerías, cuatro pares de velocidades y dos estados del firme. Cada 1/30 s se comprueban las separaciones. Se estima la aceleración lateral a partir del desplazamiento y del giro entre fotogramas tras omitir los primeros 25 pasos. Los picos pasaron de 4,78 m/s² en ambos firmes a 2,40 en seco y 2,11 con lluvia. Los 128 casos concluyeron en menos de 19 s sin bloqueo ni contactos detectados. La separación mínima entre carrocerías en movimiento fue de 0,648 m.

En los cruces de Albahaca pasaron los 512 escenarios enlazados de Aulaga y Germán Pirez. En la prueba de guaguas se registraron 160 visitas por condición, con 396 cruces a pie en seco y 395 con lluvia, incluidos 80 en Germán Pirez en cada caso. No hubo bloqueos ni contactos detectados. También se repitieron las 216 frenadas de Aulaga y las 42 rutas municipales, con 1.243,71 km simulados y cero reposiciones.

### Escena y rendimiento

En Chrome se revisaron 50 vistas por configuración en alta, baja, lluvia y noche. No hubo huecos en las 3.168 muestras de superficie de cada configuración, incluidas 378 del aparcamiento. El cerramiento bloqueó los 141 puntos ensayados sin invadir ninguno de los 17 vehículos aparcados. En Siete Palmas se repitió la prueba del segundo paso y la rejilla con lluvia. Edge 159, Firefox 162 y WebKit 27.2 cargaron Germán Pirez, alcanzaron 20 km/h y generaron el informe.

![Iluminación de portales y ventanas desde la hilera de coches](media/german-portales.jpg)

En Electron local en un Mac con M2 Max, a 1.920 × 1.080 en cabina, con tráfico alto y lluvia de 3 mm, se midieron ocho ventanas por arranque, con aceleración, frenada y espera. La carga tras seleccionar el recorrido duró 6,46 y 2,99 s. En los 1.980 intervalos se observaron medias por ventana de 81,74 a 99,53 imágenes/s, con un máximo de 18,3 ms para el percentil 95 y un intervalo máximo de 25,3 ms. Son dos arranques cortos en el mismo equipo.

Con los datos locales de Las Palmas y el relieve instalados, los ensayos nuevos se pueden repetir desde la raíz. La prueba de Chrome usa el servidor de desarrollo.

```sh
.venv/bin/python geo/pirez_court.py
node --import tsx --test tests/pirez-court.test.ts
node --import tsx tools/pirez-court-drive.mjs
node --import tsx tools/pirez-court-drive.mjs --thirty
node --import tsx tools/pirez-court-traffic.mjs
node tools/park-front.mjs --saramago --rain
node tools/browsers.mjs http://127.0.0.1:5173/ --water --court
node tools/benchmark-desktop.mjs --court
```

## De Aulaga a Germán Pirez

El 23 de diciembre de 2026 se reprodujo dos veces el [contraste de los tres vuelos](palmas.md#la-isleta-pintada-de-aulaga). Ambos resultados coincidieron byte por byte con [aulaga.json](../core/aulaga.json). Pasaron 428 pruebas de Node, cuatro de Python y la compilación. Vite avisó de tres módulos de más de 500 kB. Las 42 rutas de regresión sumaron 1.243,71 km en los 21 municipios, con 42 llegadas y cero reinicios.

### Continuidad de los dos cruces

En la primera versión de Aulaga se detectaron contactos en 32 de 64 encuentros con tres turismos y en los 64 con seis en seco. Al entrar y salir a la vez se solapaban las carrocerías. Además, el coche de detrás podía acelerar en cuanto el primero empezaba a girar. Se separaron los arcos de entrada y salida y se conservó la distancia al vehículo precedente durante la apertura de los carriles.

El [ensayo](../tools/pirez-traffic.mjs) combina las ocho elecciones de salida de los tres brazos con ocho distribuciones de vehículos y velocidades. Con seis coches, el segundo de cada fila elige la otra maniobra. Se comprueban contactos entre vehículos y con peatones a 30 Hz. Para aislar cada cruce se termina el seguimiento al llegar al extremo del movimiento o al aproximarse a la transición del tramo compartido. En modo `--linked` el seguimiento continúa hasta que los turismos que usan ese tramo salen del segundo cruce.

| Origen | Coches | Casos aislados en seco y lluvia | Casos enlazados en seco y lluvia | Tiempo máximo enlazado |
|---|---:|---:|---:|---:|
| Aulaga | 3 | 128 | 128 | 37,2 s |
| Aulaga | 6 | 128 | 128 | 49,2 s |
| Germán Pirez | 3 | 128 | 128 | 39,9 s |
| Germán Pirez | 6 | 128 | 128 | 63,4 s |

Se completaron los 512 escenarios aislados y sus 512 repeticiones enlazadas sin contactos detectados ni bloqueos. Los tiempos se redondean hacia arriba a una décima. Los [barridos geométricos](../tests/aulaga.test.ts) de los seis movimientos de Aulaga cubren 17.424 posiciones de las doce carrocerías. En ninguna se detectó invasión de bordillo ni contacto de las ruedas con la grava. El cambio entre trayectorias, en cuatro salidas a la altura de 173 m, introdujo menos de 1 mm de salto de posición en la muestra.

Se muestreó cada sentido de la línea 35 a intervalos de 10 cm en los 23 m centrales. En 230 posiciones por sentido se comprobaron seis puntos del contorno. Quedaron al menos 50 cm hasta los márgenes de referencia y ningún punto coincidió con pintura. En las pruebas de servicio de las líneas 35 y 26 se observaron 160 visitas por configuración y 395 cruces peatonales en Albahaca en seco y 396 con lluvia, de los que 80 por configuración fueron en Germán Pirez. No se detectaron contactos con las guaguas ni bloqueos en esas series.

![La línea 35 y un turismo que gira hacia Aulaga tras 39 segundos de simulación](media/aulaga-35.jpg)

### Frenadas en la zona rayada y en la grava

El [ensayo a 120 Hz](../tools/aulaga-braking.mjs) fuerza el paso sobre el cebreado o coloca una pareja de ruedas en el borde de la calzada. Se frena a fondo con el embrague pisado y sin corregir la dirección. Para cada modelo y sentido se repite la detención en seco, con 3 mm de agua y con 3 mm sustituyendo la contribución local de la pintura o la grava por asfalto. Son 24 comparaciones por fila y 216 frenadas en total.

| Zona y velocidad | Seco | Con agua | Control mojado | Aumento frente al control de cada coche |
|---|---:|---:|---:|---:|
| Pintura a 30 km/h | 3,75–4,82 m | 5,89–6,88 m | 5,58–6,72 m | 0,16–0,48 m |
| Pintura a 40 km/h | 6,70–8,41 m | 11,02–12,30 m | 10,14–11,72 m | 0,58–1,11 m |
| Grava lateral a 25 km/h | 2,95–3,55 m | 4,25–4,73 m | 4,12–4,59 m | 0,10–0,19 m |

Las 72 diferencias por parejas fueron positivas. En la grava el cambio absoluto de rumbo al parar bajo lluvia osciló entre 0,18 y 0,50°. Las cifras describen la respuesta del simulador ante maniobras deliberadas. Falta medir materiales, pendientes y vehículos reales.

### Capturas y rendimiento en Albahaca

En Chrome se comprobaron 38 vistas por configuración de día en alta y baja calidad, de noche y con lluvia. Las 2.790 muestras de marcas y rejillas por configuración cayeron sobre la calzada, incluidas las 846 del tramo norte. El contraste mínimo de las franjas de los pasos fue de 139 niveles de día en alta, 136 en baja y 51 con lluvia. Desde la isleta se comprobaron once postes, ocho luces alineadas y 132 contactos de prueba, sin intersecciones con las posiciones de circulación. La prueba de colisión detectó las 38 secciones del muro este y dejó libre la calzada. El control de Siete Palmas con lluvia cubrió otras 2.151 muestras sin huecos en Pintor Felo Monzón.

Edge 159, Firefox 162 y WebKit 27.2 arrancaron en Calle Aulaga con agua configurada a 2,5 mm, alcanzaron 19, 18 y 19 km/h respectivamente y generaron el informe.

En Electron se hicieron dos arranques locales en un Apple M2 Max arm64 a 1.920 × 1.080 desde **Albahaca · Isleta de Aulaga**, con tráfico alto, calidad alta y lluvia configurada a 3 mm. La [captura de cabina](media/aulaga-cabina.jpg) corresponde al segundo. Se midieron ocho ventanas de aceleración, frenada y espera por arranque.

| Perfil | Menú | Carga | Intervalos | Presentaciones por segundo por ventana | Mayor percentil 95 | Máximo |
|---|---:|---:|---:|---:|---:|---:|
| Nuevo | 3,05 s | 7,69 s | 989 | 87,80–102,03 | 18,2 ms | 41,5 ms |
| Reutilizado | 2,95 s | 3,06 s | 997 | 89,93–98,07 | 18,0 ms | 40,9 ms |

No se midieron intervalos de más de 50 ms en estas dos sesiones cortas. Entre los avisos de iluminación y vista trasera transcurrieron 4,78 s y 1,07 s. Sigue pendiente aislar ese coste inicial y repetir en sesiones largas y otras GPU. [Comandos para reproducir los ensayos](ingenieria.md#aulaga-y-el-ensanchamiento-de-albahaca).

## Germán Pirez y las colas de Albahaca

El 23 de diciembre de 2026 se reprodujo dos veces el [análisis de tres vuelos](palmas.md#germán-pirez-y-el-ceda-de-albahaca). Los dos resultados coincidieron byte por byte con [pirez.json](../core/pirez.json). Pasaron 421 pruebas de Node, cuatro de Python y la compilación. Vite mantiene el aviso de módulos de más de 500 kB. Las 42 rutas de regresión sumaron 1.243,71 km simulados, con 42 llegadas y cero reinicios.

### La entrada al paso de peatones

La [prueba de tráfico](../tools/pirez-traffic.mjs) combina las dos opciones de salida de cada brazo con ocho configuraciones de coches y velocidad inicial. A 30 Hz se comprueba la intersección de las carrocerías entre sí y con los peatones hasta que los coches alcanzan el final de su movimiento. Hay una serie de tres vehículos y otra de seis con dos por acceso.

En la primera serie de colas en seco, 10 de los 64 escenarios seguían bloqueados tras 90 s. Dos coches giraban hacia el mismo paso y ocupaban la intersección mientras un tercero esperaba en el ceda. Se limitó la entrada al espacio libre ante la primera barra y se anticipó la decisión de prioridad. En la repetición final se obtuvieron estos resultados.

| Coches | Firme | Escenarios completados | Tiempo hasta la última salida | Cruces peatonales en Germán Pirez | Contactos detectados |
|---|---|---:|---:|---:|---:|
| 3 | Seco | 64 de 64 | 19,07–32,57 s | 64 | 0 |
| 3 | Mojado | 64 de 64 | 19,07–32,57 s | 64 | 0 |
| 6 | Seco | 64 de 64 | 25,27–47,13 s | 64 | 0 |
| 6 | Mojado | 64 de 64 | 25,27–47,13 s | 64 | 0 |

Las [pruebas de trayectoria](../tests/pirez.test.ts) comprobaron los seis movimientos a 61 posiciones por tramo, dos tramos por movimiento y doce carrocerías. Ninguna de las 8.784 poses activó el contacto de neumático con el bordillo. Es un barrido geométrico. Las maniobras con dirección, deriva y suspensión pueden ocupar más espacio.

En la [prueba de servicio de las líneas 35 y 26](../tools/transit-traffic.mjs) se observaron 160 visitas en seco y 160 con lluvia. Hubo 391 y 393 cruces peatonales completos en el conjunto de Albahaca, incluidos 80 en Germán Pirez en cada condición. No se detectaron bloqueos ni contactos en las comprobaciones del ensayo.

### Frenada y rebajes de Germán Pirez

Se [simularon 180 frenadas](../tools/arena-braking.mjs) a 120 Hz con doce vehículos. En el paso se parte a 3,65 y 5,70 m del centro, respectivamente, en ambos sentidos. Para las cuatro bandas se parte a 2,45 m de la primera en sentido Hoya. El control de cada pareja conserva el relieve y los 3 mm de agua y retira el efecto de la pintura. El aumento se calcula por pareja antes de obtener los extremos.

| Lugar | Ensayos | Seco | Con lluvia | Control mojado | Aumento con pintura |
|---|---:|---:|---:|---:|---:|
| Paso a 30 km/h | 72 | 4,02–5,01 m | 6,53–7,76 m | 5,77–6,81 m | 0,65–1,02 m |
| Paso a 40 km/h | 72 | 7,03–8,50 m | 11,28–12,97 m | 10,35–11,63 m | 0,80–1,40 m |
| Bandas a 30 km/h | 36 | 3,95–4,82 m | 6,25–6,85 m | 5,92–6,66 m | 0,20–0,49 m |

Al [cruzar los rebajes](../tools/central-ramp.mjs) a 13 km/h en punto muerto se observó pérdida de carga al retirar demasiado pronto el apoyo tras la acera. Se prolongó la transición posterior. En 48 subidas y 48 bajadas, con otros 96 controles sin relieve, las cuatro ruedas pasaron por apoyo mixto y mantuvieron carga positiva. Los extremos de carga por rueda fueron 0,605–1,288 veces la estática en subida y 0,555–1,457 en bajada. El recorrido relativo máximo de suspensión fue de 30,1 mm. Estas magnitudes describen el simulador y requieren comparación con vehículos instrumentados.

![Salida hacia el este con lluvia y rejilla en el margen sur](media/pirez-rejilla.jpg)

### Visibilidad y rendimiento en el cruce

Se generaron [30 vistas](../tools/park-front.mjs) en cada modalidad de Chrome local. En alta, baja, lluvia y noche se localizaron sobre la calzada las 1.944 muestras de 200 trazos y 16 rejillas. Se comprobaron nueve postes, seis luminarias, 108 contactos de paragolpes y 42 puntos de los cerramientos por modalidad. Las siete franjas del nuevo paso registraron contrastes mínimos de 153, 153 y 74 en alta, baja y lluvia en escala de 0 a 255. De noche se comprobó la cobertura geométrica. En la regresión de Pintor Felo Monzón con lluvia se localizaron 2.151 muestras y pasaron los 540 contactos de poste.

Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 iniciaron la conducción con lluvia desde Germán Pirez, alcanzaron 21 km/h en la prueba de movimiento y generaron el informe.

En [Electron local](../tools/benchmark-desktop.mjs), desde **Albahaca · Hacia Hoya del Enamorado**, se midió un tramo corto en cabina con lluvia configurada a 3 mm, tráfico alto y calidad alta en un Apple M2 Max arm64 a 1.920 × 1.080. Se midieron ocho ventanas de presentación por arranque, con aceleración, frenada y espera.

| Perfil | Menú | Entrada a la conducción | Intervalos | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 2,60 s | 7,73 s | 804 | 72,63–78,95 Hz | 26,7 ms |
| Reutilizado | 2,62 s | 3,06 s | 821 | 70,96–81,28 Hz | 26,6 ms |

Entre los avisos de iluminación y vista trasera transcurrieron 4,90 s en el primer perfil y 1,12 s en el segundo. Queda por aislar la causa de la diferencia durante la preparación. Tras comenzar a conducir, ninguno de los 1.625 intervalos observados superó 50 ms. Los resultados incluyen el compositor y no describen el rendimiento sostenido de una ruta larga.

![Bandas de la entrada norte a Albahaca bajo la luz de los faros](media/pirez-bandas.jpg)

## Albahaca y las paradas 663 y 670

El 23 de diciembre de 2026 se reprodujo dos veces el [levantamiento de Albahaca](../core/school-walk.json) con idéntico contenido byte a byte. Se contrastaron los centros de las 24 franjas en tres ortofotos y se documentó la [procedencia de los extremos y las bandas](palmas.md#los-pasos-del-ies-josé-saramago). Pasaron 412 pruebas de Node, cuatro de Python y la compilación. Vite avisó de tres módulos JavaScript de más de 500 kB antes de la compresión gzip. En los [42 recorridos a los 21 municipios](recorridos.md) se sumaron 1.243,71 km sin recolocaciones.

### Frenada y suspensión en Albahaca

En [360 frenadas simuladas](../tools/arena-braking.mjs) se aplicó el freno a fondo con los doce coches. Las series de los pasos cubren ambos sentidos y arrancan a 3,65 o 5,70 m del centro de la pintura. Para las bandas se parte a 2,45 m de la primera de cada grupo en el carril correspondiente. El control mantiene el relieve y los 3 mm de agua y retira el efecto de la pintura. Las diferencias se calcularon emparejando cada caso con su propio control.

| Zona y velocidad | Ensayos | Seco | Con lluvia | Control mojado | Aumento con pintura |
|---|---:|---:|---:|---:|---:|
| Dos pasos a 30 km/h | 144 | 3,91–4,98 m | 6,19–7,76 m | 5,80–6,72 m | 0,17–1,12 m |
| Dos pasos a 40 km/h | 144 | 6,86–8,43 m | 10,96–12,61 m | 10,44–11,56 m | 0,26–1,31 m |
| Dos grupos de bandas a 30 km/h | 72 | 3,80–4,99 m | 5,96–7,34 m | 5,60–7,14 m | 0,20–0,48 m |

Se [ensayaron los cuatro rebajes](../tools/central-ramp.mjs) a 13 km/h en punto muerto en seco y con 3 mm de agua. Hubo 96 subidas y 96 bajadas, más 192 controles sin relieve. Todas las ruedas pasaron por apoyo mixto sin perder la carga. Los extremos de carga por rueda fueron 0,586–1,257 veces la estática en subida y 0,471–1,412 en bajada. El recorrido relativo máximo de suspensión fue 35,3 mm. La desviación máxima en el eje de la calle fue 5,54 mm. Estos resultados describen el modelo y dependen de los parámetros elegidos.

![Rejilla junto a la acera del instituto](media/albahaca-rejilla.jpg)

### Visibilidad y paso de las guaguas

En [Chrome](../tools/park-front.mjs) se comprobaron 18 encuadres de 1.360 × 808 en cada una de cuatro modalidades. En cada modalidad se localizaron 1.593 muestras de 166 trazos y once rejillas sobre los triángulos cargados. El contraste mínimo entre franja y hueco contiguo fue 139 en alta, 136 en baja y 51 con lluvia en escala de 0 a 255. De noche se comprobó la cobertura geométrica sin medir contraste. Se registraron cinco focos y siete postes por modalidad. Pasaron 84 pruebas de contacto con el morro a un centímetro a cada lado del umbral y 336 posiciones de comprobación en carriles y dársenas sin colisión. Se repitieron también las vistas de una rejilla y un paso de Pintor Felo Monzón con lluvia.

La [prueba de tráfico](../tools/transit-traffic.mjs) completó 160 visitas por condición en las líneas 35 y 26. Se probaron 40 semillas, ventanas de 90 segundos y tres densidades. En Albahaca se observaron 314 cruces peatonales completos en seco y 315 con lluvia. No se detectaron intersecciones entre los peatones comprobados y los vehículos del tráfico ni contactos de las guaguas con otros vehículos. Son observaciones de escenarios acotados, sin aforos locales.

La [práctica de la línea 35](../tools/transit.mjs) completó la demostración y el recorrido con lluvia mediante entradas de mando reproducidas en Chrome. El informe registró 4,9 m hasta la trasera de la guagua, 10,8 s de espera tras el primer segundo, 2 m de margen en el paso y cero incidencias. Se recuperó el mismo informe tras recargar. En la repetición sin esperar se detectó el error. Los [ensayos de geometría](../tests/school-walk.test.ts) compararon el margen con 1.001 muestras del paragolpes en cuatro orientaciones por coche.

Desde Albahaca, Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 generaron el informe tras iniciar la conducción con lluvia. Los tres registraron 19 km/h en la primera serie de movimiento.

### Rendimiento en cabina desde Albahaca

Se midieron dos arranques locales de [Electron](../tools/benchmark-desktop.mjs) en Apple M2 Max arm64, a 1.920 × 1.080, con tráfico alto y lluvia configurada a 3 mm. La prueba incluye aceleración, frenada y espera en el mismo tramo corto. Las frecuencias son de presentación por ventana y dependen también del compositor.

Se detectó una pausa de 332,2 ms en el primer perfil al avanzar. La salida queda a 78 cm del límite de un sector. En dos arranques adicionales con trazas se enlazó un programa WebGL por arranque después de comenzar la conducción. Los intervalos máximos en esas dos pruebas fueron 58,3 y 59,8 ms. No se pudo atribuir toda la pausa inicial al enlace.

La [selección de sectores](../apps/web/sector-queue.ts) ahora anticipa los primeros 12 m según el rumbo al preparar la salida. Se mantuvo la cantidad de sectores. Al llegar al nuevo sector o alejarse del origen se vuelve a usar la posición real. Tras el cambio, dos arranques con trazas enlazaron 54 programas cada uno antes de iniciar la marcha y ninguno después. En los 1.605 intervalos registrados, el máximo fue 27,1 ms.

En la repetición sin trazas se midieron los siguientes valores.

| Perfil | Menú | Entrada a la conducción | Intervalos | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 2,66 s | 3,19 s | 778 | 68,38–76,47 Hz | 26,6 ms |
| Reutilizado | 2,94 s | 3,02 s | 801 | 68,75–78,64 Hz | 26,8 ms |

No hubo intervalos superiores a 50 ms en esta repetición. Un perfil nuevo puede reutilizar la caché gráfica del sistema. Queda por repetir con caché fría, más trayectos y otras GPU.

## Las paradas 637 y 700 en Siete Palmas

El 23 de diciembre de 2026 se reprodujeron dos veces los [datos de pintura](../core/avenue-walk.json) y los [alcances de vegetación](../core/canopy.json) con coincidencia byte a byte. Al recalcular la [luz ambiental](ingenieria.md#luz-ambiental-en-siete-palmas-y-hoya) también coincidieron las dos generaciones. Respecto a la versión anterior cambiaron 5.060 muestras de iluminación al norte y 71 en el frente comercial. Las 921.600 cotas de referencia se mantuvieron. Pasaron 402 pruebas de Node, cuatro de Python, la compilación y los [42 recorridos automáticos](recorridos.md) con 1.243,71 km y cero recolocaciones. Vite señala tres módulos de más de 500 kB.

### Frenada y rebajes del tramo norte

Se simularon [576 frenadas](../tools/arena-braking.mjs) a 30 km/h en los ocho pasos, por los dos carriles generales, con los 12 vehículos. El origen se fijó 3,65 m antes del centro del paso y se aplicó el freno a fondo. El control mojado conserva la pendiente y los 3 mm de agua y elimina el efecto de la pintura.

| Serie | Ensayos | Distancia hasta detenerse |
|---|---:|---:|
| Seco | 192 | 3,83–5,30 m |
| Mojado | 192 | 5,99–8,62 m |
| Control mojado | 192 | 5,37–7,25 m |

En las 192 parejas, el incremento con pintura fue de 0,29 a 1,46 m. La [prueba de huella](../tests/avenue-walk.test.ts) mide la fracción de contacto en los dos bordes de cada una de las 17 bandas con las ruedas giradas, las 80 franjas y las 25 rejillas. Comprueba también el caso de un turismo largo cuyo eje delantero ya está en el rebaje mientras el trasero todavía toca el bordillo alto.

El [banco de suspensión](../tools/central-ramp.mjs) cruza perpendicularmente los 16 rebajes a 13 km/h en punto muerto. Hubo 384 subidas, 384 bajadas y otros tantos controles sin relieve. Todas las ruedas pasaron por apoyo mixto y conservaron carga positiva. La carga instantánea sobre la estática quedó entre 0,52 y 1,33 en subida y entre 0,42 y 1,48 en bajada. El recorrido relativo máximo de suspensión fue de 28,4 mm. Son resultados de simulación pendientes de contraste instrumental.

![Óvalos y líneas transversales junto a la línea 26](media/avenida-marcas.jpg)

### Visibilidad y circulación junto a la línea 26

En [Chrome](../tools/park-front.mjs) se comprobaron 18 encuadres de 1.360 × 808 en cada modalidad, con 25 sectores activos en alta, lluvia y noche y nueve en baja. En cada modalidad se localizaron sobre los triángulos las 11.997 muestras de los 1.308 trazos y las 25 rejillas, cada una con su índice correcto. La diferencia mínima de intensidad media RGB entre franja y hueco contiguo fue de 118 en alta, 145 en baja y 62 con lluvia, en la escala de 0 a 255. De noche se comprobó la geometría y la secuencia de luces sin exigir contraste diurno.

En la primera distribución, anterior a la [revisión del alumbrado](#iluminación-y-guaguas-en-siete-palmas-y-hoya-del-enamorado), se comprobaron 25 focos registrados y 45 obstáculos cilíndricos, incluidas las farolas, 16 bolardos y cuatro postes de parada y marquesina. Se hicieron 540 pruebas por modalidad con cada morro a un centímetro antes y después del contacto. En los tres carriles se descartaron interferencias en 1.620 posiciones por modalidad. Falta ensayar choques oblicuos y aproximaciones por detrás de la marquesina.

En el [ensayo de colas](../tools/signal-queues.mjs) los diez grupos por sentido dejaron libres las dos aproximaciones al semáforo, sin invasión de la barra ni solapamientos detectados. El [ensayo de guaguas](../tools/transit-traffic.mjs) registró 160 visitas en seco y 160 con tráfico configurado para mojado, entre las líneas 26 y 35. Cada sesión duró 90 s a 30 Hz. No se detectaron contactos de guaguas con otros vehículos ni de los peatones observados con vehículos en el tramo norte de Pintor Felo Monzón.

![Paso central iluminado junto a la parada 700](media/avenida-noche.jpg)

En la salida del semáforo, Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 iniciaron la conducción con lluvia a 1.280 × 720 y generaron el informe. En la última ejecución alcanzaron respectivamente 22, 21 y 22 km/h. También se comprobó el primer paso y una rejilla del frente comercial con lluvia.

### Fluidez en el semáforo de Pintor Felo Monzón

La prueba de [Electron](../tools/benchmark-desktop.mjs) usó un Mac M2 Max en arm64, 1.920 × 1.080 en cabina, detalle alto, tráfico alto y lluvia configurada a 3 mm. El agua local varía durante la marcha. Se aceleró y frenó durante un recorrido corto de unos 20 m en cada arranque. Las frecuencias son medias por ventana de observación y los intervalos incluyen la planificación de pantalla.

| Perfil | Menú | Entrada a la práctica | Intervalos | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 2,57 s | 9,73 s | 614 | 52,88–58,82 Hz | 41,7 ms |
| Reutilizado | 2,47 s | 3,04 s | 573 | 50,18–56,41 Hz | 67,9 ms |

Un intervalo de la segunda apertura superó 50 ms. El mayor percentil 95 por ventana fue de 35 ms. El ensayo no mide tiempos de GPU ni permite extrapolar a sesiones prolongadas.

## Ocho pasos en Siete Palmas

El 23 de diciembre de 2026 se reprodujo dos veces el [ajuste de las ortofotos](palmas.md#ocho-pasos-en-pintor-felo-monzón). Ambos resultados coincidieron byte a byte con [mall-walk.json](../core/mall-walk.json). Se comprobó la procedencia de las 80 franjas, las ocho líneas de detención, los cuatro empalmes con la red y los 57 pares de juntas de la mediana. Se conservan las incertidumbres de la toma aérea.

### Frenada y apoyo de cada rueda

En el [ensayo de frenada](../tools/arena-braking.mjs) se aplicó el freno a fondo a 30 km/h en los dos carriles de cada calzada de sentido único. Los doce coches pasaron por los ocho pasos, con firme seco, con 3 mm de agua y en un control con la misma lluvia y pendiente sin efecto de la pintura. Son 576 frenadas simuladas, sin tiempo de reacción ni vehículos delante.

| Condición | Distancia mínima | Distancia máxima |
|---|---:|---:|
| Seco | 3,82 m | 5,29 m |
| Lluvia | 5,81 m | 8,09 m |
| Lluvia sin efecto de la pintura | 5,38 m | 7,28 m |

En las 192 parejas de ensayos con lluvia, la pintura alargó la frenada entre 0,38 y 1,38 m. Se verificó la transición de agarre también en los extremos y las esquinas de las franjas, con cuatro orientaciones. El resultado depende del modelo de rozamiento y necesita contraste con vehículos instrumentados.

El [banco de suspensión](../tools/central-ramp.mjs) atravesó perpendicularmente los 16 rebajes a 13 km/h en seco y con 3 mm de agua. Se hicieron 384 subidas, 384 bajadas y otros tantos controles sin relieve del vado. Ninguna rueda perdió toda la carga. El pico por rueda fue de 1,23–1,31 veces su carga estática al subir y de 1,32–1,46 al bajar. El recorrido relativo máximo de suspensión fue de 17,7 y 23,7 mm respectivamente. No se simularon peatones ni mobiliario en este ensayo aislado.

![Detalle de la rejilla y de la rigola en Siete Palmas](media/felo-rejilla.jpg)

Se verificó en las [26 rejillas](../tests/mall-walk.test.ts) la cobertura completa en el centro y del 50 % en cada borde con dirección girada, el signo de la pendiente transversal y el cambio de agarre en mojado. Se modela una profundidad de 8 mm. La posición, la profundidad y la adherencia del metal están pendientes de medición.

### Peatones y circulación en Pintor Felo Monzón

* En [96 sesiones](../tools/mall-traffic.mjs) de 90 s a 30 Hz, con 24 semillas por pareja de pasos y tres densidades, se observó actividad en los ocho cruces. No se detectaron solapamientos entre las carrocerías y los peatones observados al pasar por las franjas.
* En las [72 sesiones de la glorieta](../tools/farinos-traffic.mjs) se contaron 595 vehículos distintos dentro de las ventanas de cada ensayo y 448 salidas. Se completaron 648 tramos peatonales incluyendo los enlaces por la mediana. No hubo contactos detectados entre vehículos o con peatones, ni centros de vehículos fuera de la calzada en el radio de control. No pasó ninguna guagua por el anillo en estas sesiones.
* En el tramo norte de la avenida se reprodujo un solapamiento en el nodo 4278024228. Con la semilla 20, un turismo volvía a acelerar al acercarse a menos de 7,5 m del nodo mientras una persona cruzaba. Se corrigió el uso del índice de lista en los dos ensayos de tráfico para seguir las dimensiones reales del modelo asignado a cada coche. El fallo persistía con la identidad correcta. Ahora se anticipa la frenada desde el tramo anterior y se mantiene la espera al llegar a la línea. Una [prueba de regresión](../tests/mall-walk.test.ts) comprueba la detención. El [ensayo de las guaguas](../tools/transit-traffic.mjs) registró las 160 visitas previstas sin solapamientos detectados.

### Malla y visibilidad

El primer barrido detectó tres muestras sin asfalto en una franja al sur de la glorieta. Al comprobar la glorieta por separado se detectaron otras 17 muestras fuera de la malla en cuatro trazos. Se ajustaron los empalmes y se revisaron el contorno noreste y la pintura con las ortofotos. Las [1.494 muestras](../tests/farinos.test.ts) de los 166 trazos propios de la glorieta quedaron sobre el asfalto triangulado.

En [76 vistas de Chrome](../tools/park-front.mjs) a 1.360 × 808 se probaron 19 encuadres con detalle alto, bajo, lluvia y noche. En cada modalidad se localizaron sobre los triángulos 1.845 muestras de 179 trazos y 26 rejillas. Se comprobó el índice de cada rejilla. La diferencia mínima de intensidad media RGB entre franja y hueco adyacente en las vistas cenitales fue de 140 niveles en alta, 151 en baja y 55 con lluvia, sobre 255. Las vistas nocturnas se revisaron sin aplicar ese umbral.

![Iluminación del paseo y la calzada de Siete Palmas por la noche](media/felo-calzada-noche.jpg)

Con lluvia a 1.280 × 720, Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 cargaron la salida del centro comercial y generaron el informe de conducción. En la última repetición se alcanzaron 19 km/h en los tres navegadores. También se revisaron el paso oblicuo y la rejilla de Alférez con lluvia tras compartir el material de firme.

### Primer cambio de sector en Siete Palmas

En Electron local en un Mac con M2 Max, a 1.920 × 1.080 en cabina, con detalle alto, tráfico alto y lluvia de 3 mm, el primer arranque registró una pausa de 716,9 ms al avanzar. Se reprodujo otra de 781,7 ms al inspeccionar los programas de WebGL. Se enlazaban dos variantes del material de suelo al entrar en la fila de sectores con mezcla de sombras de copas y atlas. Se unificaron los programas y se selecciona la textura mediante una variable uniforme.

Con el [registro de programas y fotogramas](../tools/benchmark-desktop.mjs) activado, cada apertura enlazó 50 programas antes de ponerse en marcha y ninguno después. Los intervalos máximos de animación fueron de 42,0 y 41,6 ms. En la segunda apertura el observador del navegador registró también dos fotogramas largos de 50 y 53 ms con su propio método de medida. Sin instrumentar los programas se obtuvieron estos resultados en ocho ventanas por apertura.

| Perfil | Menú | Carga | Intervalos | Frecuencia por ventana | Mayor percentil 95 | Intervalo máximo |
|---|---:|---:|---:|---:|---:|---:|
| Nuevo | 2,40 s | 2,95 s | 692 | 60,00–68,98 Hz | 33,3 ms | 41,6 ms |
| Reutilizado | 2,47 s | 2,81 s | 720 | 64,68–72,34 Hz | 33,3 ms | 41,9 ms |

La primera carga instrumentada tardó 10,94 s. Un perfil nuevo de Electron puede reutilizar la caché gráfica del sistema. Estas cifras corresponden a aceleraciones y frenadas cortas en una sola máquina. Quedan por medir trayectos largos, cruces diagonales de sectores y otras GPU.

## El STOP de Alférez y La Feria

El 23 de diciembre de 2026 se reprodujo dos veces el [ajuste de las ortofotos](palmas.md#paso-oblicuo-y-aceras-de-alférez) con coincidencia byte a byte. Pasaron 389 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño de dos módulos. En 42 recorridos a los 21 municipios se acumularon 1.243,71 km sin recolocaciones.

### Frenada en los pasos de Alférez

El [ensayo](../tools/arena-braking.mjs) aplica el freno a fondo a 30 km/h en ambos sentidos con los doce modelos. Se repite en seco, con 3 mm de agua y con el mismo agua y perfil de terreno anulando la pintura. En el paso oblicuo se sigue la dirección de la calle. La última columna compara cada vehículo con su propio control. En las 96 parejas la pintura alargó la distancia en mojado. Son resultados del simulador.

| Paso | Seco | Con agua | Con agua sin pintura | Diferencia en mojado |
|---|---:|---:|---:|---:|
| Norte oblicuo | 3,84–5,39 m | 6,16–8,13 m | 5,48–7,26 m | 0,56–0,96 m |
| Sur | 3,81–5,47 m | 5,86–8,35 m | 5,23–7,40 m | 0,54–1,45 m |
| Este | 3,77–5,25 m | 5,73–8,00 m | 5,49–7,10 m | 0,18–1,08 m |
| Intermedio | 3,77–5,24 m | 5,73–8,12 m | 5,53–7,19 m | 0,15–0,97 m |

### Relieve y carga por rueda

La [prueba del terreno](../tests/alferez-walk.test.ts) compara dos perfiles sobre 24.125 puntos de calzada a intervalos de 25 cm dentro de un radio de 45 m. Se calcula el módulo del gradiente con diferencias centradas. Para la torsión se resta la suma de las cotas de una diagonal a la de la otra y se divide por cuatro. La prueba usa 2,60 m de batalla y 1,54 m de vía con tres orientaciones por punto.

| Magnitud | Ajuste anterior | Cruce con el MDT y transición a los accesos |
|---|---:|---:|
| Gradiente máximo en cualquier dirección | 49,41 % | 17,38 % |
| Puntos con gradiente mayor del 15 % | 1.633 | 1.787 |
| Torsión máxima en valor absoluto | 92,35 mm | 20,00 mm |
| Casos por encima del límite de 45 mm | 2.275 | 0 |

El cambio elimina un pico entre dos calzadas e incrementa en 154 los puntos por encima del 15 %. El gradiente incluye el desnivel transversal. Queda por contrastar la rasante real.

En el primer [ensayo de rebajes](../tools/central-ramp.mjs), al bajar por la esquina noreste una rueda se quedó sin carga y en otro vehículo se registró un pico de 4,47 veces la carga estática. Se aisló un salto al cambiar el segmento de bordillo más cercano y una torsión del propio terreno. Con ambas correcciones se repitieron 192 subidas y 192 bajadas a 13 km/h iniciales, con y sin agua, y 384 controles anulando la altura local. Se cruzaron los ocho rebajes en ambos sentidos con los doce modelos. Todas las ruedas pasaron por apoyo mixto y mantuvieron carga positiva. Los extremos de carga fueron 0,419 y 1,608 veces la estática. El recorrido relativo de suspensión llegó a 39,2 mm. Las pruebas de frenada y rebajes de la glorieta de La Feria también volvieron a pasar.

![Rejilla simulada junto al bordillo de la Avenida de La Feria](media/alferez-rejilla.jpg)

Se comprobó la cobertura completa en el centro y del 50 % en ambos bordes laterales de las 32 rejillas. Se verificaron la altura, la pendiente transversal y el cambio de agarre en mojado. La prueba de suspensión se hace sin obstáculos ni tráfico.

### Incorporación hacia el sur y giro hacia Hoya

El [ensayo de tráfico](../tools/alferez-traffic.mjs) identifica los modelos por el número estable de cada coche. Se reprodujeron dos solapamientos en seco. En la semilla 52 un seguidor alcanzaba al coche parado en la curva. En la 116 un coche que seguía de frente alcanzaba al que ya se había incorporado. La [distancia entre vehículos](../core/alferez-lanes.ts) tiene en cuenta el arco pendiente y quién ha rebasado la zona de cesión. Se corrigió también una parada ante la cola del sentido contrario que quedaba en la prolongación de la tangente de la curva.

Se repitieron 144 sesiones de 90 s a 30 Hz por condición, repartidas entre tres niveles de tráfico. En seco entraron 772 vehículos y salieron 711. En mojado entraron 781 y salieron 723. Se cuenta una entrada a menos de 8 m del centro y una salida al superar los 19 m tras entrar. Se registraron 288 visitas de guaguas en cada serie. No se detectaron solapamientos de carrocerías dentro del radio de 25 m ni centros fuera del firme en las vías comprobadas. La diferencia entre entradas y salidas incluye a quienes siguen dentro al corte. No se ha descartado todo bloqueo.

En Chrome se completó la demostración y se repitió la maniobra en la práctica con lluvia y mando virtual. El informe del giro de 65 m registró 12,5 s en parado, 1,6 m de margen al STOP y 9,9 km/h al entrar. Se recuperó tras recargar y se detectó una infracción intencionada al cruzar sin detenerse. En conducción libre se alcanzaron 23,8 km/h con tráfico alto y lluvia y el vehículo volvió a detenerse.

![Luz de las farolas y marcas en los cuatro ramales del cruce de Alférez](media/alferez-cruce-noche.jpg)

En [68 capturas de Chrome](../tools/park-front.mjs) a 1.360 × 808 se probaron 17 vistas en detalle alto, bajo, con lluvia y de noche. En cada modalidad se encontraron en la malla los 8.172 puntos de prueba, nueve por cada uno de los 876 trazos y 32 rejillas, incluidas las referencias de cada rejilla. En las 45 franjas se comparó la mediana de 15 muestras del centro con la del hueco contiguo más claro. Las diferencias mínimas fueron de 136 niveles de 255 en detalle alto, 146 en bajo y 39 con lluvia. De noche se comprobó la cobertura geométrica sin aplicar el umbral diurno.

La [prueba de navegadores](../tools/browsers.mjs) se repitió desde la misma salida a 1.280 × 720 con lluvia. Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 cargaron la calle, admitieron el cambio de cámara y el limpiaparabrisas, alcanzaron 13 km/h y generaron el informe sin errores de consola. Para Firefox y WebKit se usaron las compilaciones de Playwright de la caché local del proyecto.

### Fluidez en el acceso al STOP

Se probó [Electron](../tools/benchmark-desktop.mjs) a 1.920 × 1.080 en el Apple M2 Max en cabina, con detalle alto, lluvia de 3 mm y tráfico alto. Se aceleró y se frenó en la aproximación corta. En cada apertura se tomaron ocho ventanas de medida. La carga se mide a partir de pulsar el botón de inicio.

| Perfil | Menú | Carga | Intervalos | Mayor percentil 95 por ventana | Intervalo máximo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 2,48 s | 14,85 s | 871 | 18,3 ms | 26,6 ms |
| Reutilizado | 2,37 s | 2,84 s | 883 | 17,9 ms | 25,4 ms |

Ningún intervalo superó los 50 ms en estas dos aproximaciones. En la primera apertura transcurrieron 9,92 s entre los registros de iluminación de la calle y vista trasera. La medición incluye el tiempo que se pasó parado tras frenar y cubre un solo equipo. Sigue pendiente aislar los tirones observados al frenar en Hoya.

## Glorieta de La Feria y Hoya norte

El 22 de diciembre de 2026 se reprodujeron dos veces los datos de [La Feria](../core/feria-walk.json) y del [paso central](../core/central-walk.json). Ambos archivos coincidieron byte a byte con los del proyecto. Las [cinco pruebas nuevas](../tests/feria-walk.test.ts) cubren la procedencia de las franjas, ambos bordes de cada una, las ocho rampas, la unión de las máscaras en dos sectores y dos conflictos de tráfico. Pasaron 383 pruebas de Node, cuatro de Python y la compilación. Vite mantiene el aviso por tamaño de módulo. En 42 recorridos automáticos a los 21 municipios se sumaron 1.243,71 km sin recolocaciones.

### Frenada y rebajes de La Feria

En el [ensayo a 30 km/h](../tools/arena-braking.mjs) se aplicó el freno a fondo a 3,65 m del centro de cada paso. Se mantuvo la dirección recta en ambos sentidos con los doce coches. Se repitieron los 96 casos en seco, con lluvia y película nominal de 3 mm, y con la misma lluvia retirando del cálculo solo la pintura. La tabla reúne las 288 detenciones. La última columna compara pares individuales.

| Paso | Seco | Agua | Agua sin pintura | Aumento con pintura |
|---|---:|---:|---:|---:|
| La Feria | 3,86–5,41 m | 5,72–8,20 m | 5,37–7,36 m | 0,31–1,09 m |
| Hoya hacia el parque | 4,02–4,89 m | 6,55–7,59 m | 5,83–6,66 m | 0,63–1,04 m |
| Las Borreras | 3,85–5,39 m | 5,90–8,27 m | 5,29–7,47 m | 0,60–1,23 m |
| Hoya hacia Albahaca | 3,61–5,74 m | 5,30–9,10 m | 5,04–7,90 m | 0,25–1,21 m |

Al probar las rampas se detectó una descarga completa de rueda por una caída brusca al final de la acera. Se prolongó la transición de altura al terreno. En las primeras pruebas a 10 km/h un vehículo no logró subir por inercia en una de las pendientes. Para comparar toda la flota se usó una entrada a 13 km/h en punto muerto con el eje delantero a 74 cm del bordillo. El [banco de simulación](../tools/central-ramp.mjs) aísla las rampas del mobiliario y de los demás usuarios.

En 192 subidas y 192 bajadas en seco y mojado, las cuatro ruedas pasaron por apoyo mixto y mantuvieron carga positiva. Se repitieron las 384 pasadas anulando la altura local para aislar el efecto de la rampa. La carga máxima llegó a 1,803 veces la nominal en subida y a 1,754 en bajada. El desplazamiento relativo máximo entre rueda y carrocería fue de 28,4 y 37,2 mm, respectivamente. Son resultados del modelo con perfiles de acera y coeficientes de agarre estimados. Falta contraste con vehículos reales.

![Borde rebajado y baldosa de botones en el ramal hacia el parque](media/feria-lip.jpg)

### Incorporación y visibilidad en La Feria

Se reprodujeron dos contactos. En la semilla 40 el coche que salía se detuvo con la parte trasera todavía en el recorrido de entrada. En la 2 un coche avanzó antes de dejar pasar a otro que circulaba por el anillo. La [prioridad](../core/traffic.ts) ahora considera los primeros 4,5 m de la salida y sigue comprobando el tráfico del anillo hasta que queden 2,7 m del segmento de entrada.

El [ensayo de tráfico](../tools/feria-traffic.mjs) usa las dimensiones asociadas al identificador estable de cada coche. Se simularon 144 sesiones de 90 segundos a 30 Hz con tres densidades por condición. En seco se contaron 1.345 entradas al anillo, 1.278 salidas y 248 presencias de guaguas. En mojado fueron 1.376, 1.310 y 245. En ambos grupos hubo cero solapamientos detectados y cero centros de vehículos fuera de la calzada comprobada. El observador permanece en la isla y solo registra pares dentro de 32 m. Algunas maniobras siguen en curso cuando termina cada sesión.

En Chrome se completaron la demostración y la práctica con lluvia y mando virtual. La maniobra duró 22 s, con 4,7 s de espera en parado, 9,6 km/h a la entrada y 2,9 m hasta el paso al detenerse. Se recuperó el informe tras recargar y se detectó una entrada prematura provocada al repetir. En conducción libre desde el selector, con lluvia y tráfico alto, el coche recorrió 29 m y alcanzó 25,4 km/h.

En [76 capturas](../tools/park-front.mjs) de 1.360 × 808 se probaron 19 encuadres con detalle alto, bajo, lluvia y noche. En cada configuración se proyectaron 1.152 puntos de la glorieta y 306 de la prolongación sobre los triángulos cargados. Ninguno quedó fuera de su superficie. Se bajó la cámara cenital para que las copas no ocultasen las franjas durante la medida. En las tres series diurnas se comparó el brillo medio RGB de cada franja con el del hueco adyacente más claro. Las diferencias mínimas fueron 131, 149 y 76 niveles sobre 255. La noche se revisó visualmente.

![Cabina de noche en el acceso desde Hoya del Enamorado](media/feria-night-cab.jpg)

### Fluidez en la aproximación

Se hicieron dos arranques de [Electron](../tools/benchmark-desktop.mjs) con la misma carpeta de perfil en un Apple M2 Max, a 1.920 × 1.080, en cabina, con detalle alto, tráfico alto y lluvia de 3 mm. Se aceleró y se frenó dentro del tramo de aproximación. Entre pulsar el botón de inicio y retirar la pantalla de carga transcurrieron 20,19 s en la primera apertura y 3,39 s en la segunda. El mayor tiempo de la primera carga se concentró en la iluminación de la calle. Hubo un intervalo de más de 50 ms entre los 1.639 registrados. Duró 374,8 ms durante la frenada de la segunda apertura. La prueba incluye tiempo en parado y mide la cadencia de los callbacks del navegador.

Se repitieron dos aperturas con registro de programas WebGL activado. Se observaron 57 enlaces por apertura y ninguno en marcha. El mayor intervalo de los 1.723 registrados en estas dos ejecuciones fue de 41,8 ms. Con el registro de fotogramas largos, en dos aperturas adicionales el máximo fue de 31,8 ms sobre 1.714 intervalos y el navegador no notificó fotogramas largos. La pausa anterior sigue sin atribuirse a una causa concreta.

## Semáforo central y plaza de Hoya del Enamorado

El 22 de diciembre de 2026 se ejecutó dos veces la [extracción](../geo/central_walk.py) a partir de las fuentes locales verificadas. Se obtuvo el mismo archivo de [medidas](../core/central-walk.json) byte a byte. Las [seis pruebas de esta zona](../tests/central-walk.test.ts) cubren cambios de dirección del eje, los dos lados de la calzada, el área de contacto, la continuidad entre sectores y las coordenadas del pavimento. Se comprobó también que la vía privada queda fuera del grafo y que hay suelo bajo los accesos.

### Frenada y apoyos en el paso central

En [72 frenadas](../tools/arena-braking.mjs) se partió a 40 km/h, con el centro del vehículo a 5,7 m del centro del paso. Se mantuvo el freno a fondo en dos sentidos con los doce vehículos. En las 24 parejas sobre mojado se alargó la detención al introducir la pintura. La diferencia se calcula por pareja, conservando el relieve y la película de 3 mm.

| Configuración | Distancia de detención |
|---|---:|
| Seco | 6,76–8,43 m |
| Lluvia | 10,77–12,34 m |
| Lluvia con la pintura retirada del cálculo | 10,26–11,71 m |
| Diferencia por la pintura sobre mojado | +0,32 a +0,85 m |

En el [ensayo perpendicular a los rebajes](../tools/central-ramp.mjs), se retiraron los demás usuarios y el mobiliario. El vehículo parte a 10 km/h en punto muerto con la suspensión asentada. Se ensayaron ambas aceras, subida y bajada, doce vehículos, seco y lluvia. Cada una de las 96 pasadas tiene un control que conserva la adherencia y suprime el relieve local de la rampa. Es un banco de pruebas virtual.

| Magnitud | Subida | Bajada |
|---|---:|---:|
| Recorrido relativo máximo entre rueda y carrocería | 12,97–13,54 mm | 13,67–14,69 mm |
| Carga mínima respecto a la nominal | 80,1–90,1 % | 68,7–71,5 % |
| Carga máxima respecto a la nominal | 121,2–124,1 % | 110,7–117,4 % |

En las 96 pasadas las cuatro ruedas alcanzaron un apoyo parcial durante la transición y conservaron carga positiva. En [otras 96 pasadas y sus controles](../tools/drain.mjs) se alineó una rueda de cada eje sobre la rejilla a 29,16 m al norte del semáforo. A 12 km/h en punto muerto, el descenso máximo del buje abarcó 8,73–9,05 mm. Las pendientes del rebaje, la profundidad de las rejillas y las adherencias son parámetros de simulación. Queda pendiente contrastarlos con mediciones físicas.

### Visibilidad y paso de las colas

![Semáforo y rebaje de la acera oeste de noche](media/hoya-central-night-lamp.jpg)

En Chrome se generaron 25 vistas por cada una de cuatro configuraciones. Con calidad alta de día, con lluvia y de noche se cargaron 25 sectores. En baja de día se cargaron nueve. Se corrigieron dos extremos de pintura que sobrepasaban el bordillo en el lado del parque. Las 1.305 muestras de los 129 trazos blancos, tres fondos azules y trece rejillas cayeron sobre los triángulos de calzada con textura en las cuatro configuraciones.

La [prueba de imagen](../tools/park-front.mjs) proyecta los centros de las veinte marcas y los huecos contiguos. Para cada posición se usa la mediana de 15 lecturas del promedio RGB. La diferencia mínima frente al hueco más claro fue de 109 niveles de día, 152 en calidad baja y 81 con lluvia en una escala de 0 a 255. No se midió el contraste de noche. Se comprobaron los cinco estados de los halos de los dos semáforos, incluido el parpadeo peatonal.

Las [colas de tráfico](../tools/signal-queues.mjs) completaron las diez semillas de cada uno de siete accesos sin contacto entre vehículos ni con el peatón. En los dos sentidos de Hoya quedaron al menos 0,98 y 0,26 m hasta el borde de la línea, redondeados al centímetro. Los programas de fases y la afluencia son simulados.

En Chrome se completaron las dos demostraciones y las prácticas con lluvia a través de la interfaz de mandos. De día se registraron 15,8 s en rojo y 1,7 m a la línea. De noche fueron 16,1 s y 2,7 m, con 31,3 s de luces de cruce. Los dos informes quedaron sin faltas y se conservaron al recargar. En las repeticiones se detectaron el exceso de velocidad de día y la salida sin luces de noche.

Pasaron 378 pruebas de Node y cuatro de Python. La compilación de producción conserva el aviso de Vite por el módulo de vehículos de más de 500 kB. También se completaron 288 casos de volante virtual y 42 recorridos municipales con 1.243,71 km acumulados y cero recolocaciones. Se repitieron 72 frenadas en el paso meridional de Hoya y 216 en los tres pasos de Matías Vega Guerra.

### Arranque con las dos plazas de Juan Pablo II

En Electron, con Apple M2 Max, calidad alta, 1920 × 1080, tráfico alto y lluvia de 3 mm, se cronometró [la salida desde Hoya](../tools/benchmark-desktop.mjs) en dos aperturas del mismo perfil. El tiempo desde el botón de inicio hasta la conducción fue de 16,70 s con el perfil nuevo y 3,28 s al reutilizarlo. En la primera carga transcurrieron 11,74 s entre los mensajes de iluminación de la calle y vista trasera. El intervalo entre mensajes engloba varias tareas.

En ocho ventanas por apertura se registraron 790 y 808 intervalos de animación, con tasas de 53,07 a 63,51 imágenes por segundo. El intervalo más largo fue de 42 ms. El valor máximo del percentil 95 por ventana fue de 34,5 ms. Son dos trayectos de unos 80 m en una máquina. Falta reducir la primera espera y repetir el recorrido en otras GPU. En dos arranques adicionales con registro WebGL se enlazaron 58 programas antes de conducir en cada uno y ninguno en marcha. Los tiempos de esos arranques instrumentados quedan fuera de la comparación.

## Calzada y escalinata en Hoya del Enamorado

El 22 de diciembre de 2026 se volvió a generar [la planta de la plaza](palmas.md#escalinata-y-jardines-de-juan-pablo-ii) a partir de tres ortofotos y el MDT. Al repetir la extracción se obtuvo el mismo SHA-256. En la [prueba de malla](../tests/park-front.test.ts) se lanzaron rayos verticales sobre las nueve gradas a cada lado, los 18 peldaños del centro, la entrada, la salida y los cuatro rombos. Se comprobaron las alturas contra la construcción prevista. El recuento real de escalones y las cotas siguen pendientes de verificación sobre el terreno.

### Ruedas sobre las rejillas

![La rejilla y el bordillo junto al estacionamiento de Hoya bajo la lluvia](media/hoya-rejilla.jpg)

Se colocó la rueda delantera exterior de cada uno de los doce vehículos sobre cada una de las 18 rejillas. En los 216 casos solo esa rueda recibió el rebaje. También se ensayó la huella parcial con giro, inversión de rumbo y escalas longitudinales de 0,7 a 1,3.

El [ensayo dinámico](../tools/drain.mjs) parte a 12 km/h en punto muerto, sin frenar ni acelerar. Recorre 9 m junto a la acera, con una rueda de cada eje alineada con la rejilla situada a 60,32 m. Se retiraron los coches aparcados y el tráfico. Se probaron los doce modelos, los dos lados de la calzada y ambos sentidos en seco y con 3 mm de agua. Cada una de las 96 pasadas tiene una repetición de control sin el efecto de la rejilla.

| Resultado de la simulación | Seco | Con agua |
|---|---:|---:|
| Descenso máximo del buje | 8,68–9,08 mm | 8,68–9,11 mm |
| Carga mínima respecto a la nominal | 73,6–85,5 % | 73,1–85,6 % |
| Aumento del pico de carga frente al control, en puntos de carga nominal | 10,5–21,4 | 10,4–21,2 |
| Desviación lateral máxima | 0,33–2,06 cm | 0,33–2,06 cm |

Las dos ruedas exteriores llegaron a apoyar toda la huella en la rejilla en las 96 pasadas. La película local máxima durante el apoyo completo estuvo entre 0,47 y 0,55 mm en lluvia. Son resultados del modelo con [parámetros estimados](ingenieria.md#parque-juan-pablo-ii-y-calzada-de-hoya). El agua, el rozamiento y la carrera de la suspensión carecen de calibración física en estas rejillas.

### Frenada y unión con la entrada de vehículos

Al comenzar desde el sur, una búsqueda por distancia sin trayectoria previa asignó el coche a la vía de acceso 756936039. A la altura del empalme, su eje pasa a unos 6 cm del centro del coche y el eje de Hoya queda a 1,56 m. Se corrigió el contacto para que la barra de detención se conserve al cambiar de segmento. Se comprobaron ambas orientaciones del acceso, los dos tramos de Hoya y 20 posiciones a lo largo del acceso en los doce vehículos. La malla de la entrada se verificó con 23 rayos.

En [72 frenadas](../tools/arena-braking.mjs) se inició el seguimiento desde el carril de aproximación y se aplicó todo el freno a 40 km/h a 5,70 m del centro del paso. Cada pareja de vehículo y sentido se repitió en seco, con 3 mm de agua y con la misma agua retirando la pintura de la simulación. Las distancias fueron 6,48–9,19 m, 10,00–14,41 m y 9,36–13,00 m respectivamente. La pintura aumentó la distancia de frenada en mojado entre 0,46 y 1,41 m en las 24 comparaciones. Se mantuvo la pendiente en cada caso. Se trata de un ensayo virtual de frenada, sin tiempo de reacción ni peatones.

### Escena y conducción

En Chrome se generaron [18 vistas](../tools/park-front.mjs) en cada una de cuatro configuraciones. Con calidad alta de día, con lluvia y de noche se cargaron 25 sectores. En baja de día se cargaron nueve. El conjunto de parque y patios pasó de 24.067 a 27.525 triángulos en alta y quedó en 17.269 en baja. En las 72 vistas el vehículo quedó en Hoya y libre de obstáculos. Las cuatro comprobaciones del paso localizaron 2.538 puntos de los 264 trazos y las 18 rejillas sobre los 632 triángulos de calzada que reciben la máscara.

El contraste se calculó como la mediana de 15 muestras de brillo en el centro de cada franja menos la mayor de las medianas de los huecos contiguos. El mínimo entre las diez franjas fue de 92 niveles sobre 255 en alta de día, 151 en baja y 78 con lluvia. La [vista con los faros](media/hoya-paso-noche.jpg) se revisó visualmente. Se repitieron también las tres vistas cenitales de Matías Vega Guerra con lluvia.

En la interfaz de Academia se completó el paso de peatones con 3,2 m de margen y 9,7 s de espera. Al repetirlo sin esperar se detectó el rebase anticipado. En el estacionamiento en línea se recorrieron 7,1 m en marcha atrás y quedaron 14 cm hasta el bordillo y 23 cm hasta el carril, sin contactos. En los dos ejercicios se recuperó el informe tras recargar y se comprobó la repetición desde el inicio.

Pasaron 372 pruebas de Node, cuatro de Python, la compilación, 288 casos de volante virtual y los 42 recorridos a los 21 municipios, con 1.243,71 km acumulados y cero recolocaciones. Se repitieron las 216 frenadas y los 48 recorridos del Arena. Vite mantiene el aviso por el módulo de vehículos de unos 618 kB minificado.

### Rendimiento de la salida de Hoya

Se midieron dos arranques locales de Electron en Apple M2 Max, a 1920 × 1080 en cabina, con calidad y tráfico altos, lluvia de 3 mm y el reloj acelerado desde las 17:38. Se recorrieron unos 70 m por salida. Cada frecuencia procede de una de ocho ventanas de 1,7 s de `requestAnimationFrame`, incluida la composición.

| Perfil | Menú | Carga de la conducción | Intervalos | Frecuencia por ventana | Mayor intervalo | Más de 50 ms |
|---|---:|---:|---:|---:|---:|---:|
| Nuevo | 2,54 s | 16,57 s | 778 | 54,11–59,85 Hz | 50,0 ms | 0 |
| Reutilizado | 2,90 s | 3,34 s | 777 | 52,33–61,12 Hz | 50,3 ms | 2 |

En el primer arranque pasaron 11,67 s entre los avisos de iluminación y vista trasera. En el segundo, 1,14 s. El primer arranque fue más lento que los 6,73 s de la revisión anterior en Hoya. El orden de las salidas cambió y las cachés del sistema no se aislaron. Falta medir por separado la preparación de materiales, las primeras vistas y el trabajo de la GPU.

Con `node tools/benchmark-desktop.mjs --moving --trace-programs` se repitieron los dos arranques con otro perfil. En cada uno se enlazaron 58 programas de WebGL antes de iniciar el movimiento y ninguno durante el recorrido. Las cargas duraron 3,39 y 3,30 s. La instrumentación y la reutilización de las cachés del sistema limitan la comparación con las primeras medidas.

## Los tres pasos de Matías Vega Guerra

El 22 de diciembre de 2026 se volvió a generar [la planta de la calle](palmas.md#matías-vega-guerra-y-el-paso-del-arena) a partir del PBF de referencia y los dos recortes PNOA. Dos ejecuciones dieron el mismo JSON con SHA-256 `1048715665c3945b5d47f23023f486b45345d3a8f6cb2652342cd5d404930a00`. Pasaron 363 pruebas de Node, cuatro de Python, Ruff para los dos extractores, TypeScript y Vite. Sigue el aviso de Vite sobre un módulo de más de 500 kB. Llegaron los 42 recorridos municipales sin recolocar el coche.

### Ensayos de rueda y recorrido

Se comprobaron [las 21 franjas y sus huecos](../tests/matias.test.ts) en los tres rumbos ensayados por franja. En cada modelo se situó la rueda delantera izquierda 3 cm dentro del inicio de cada franja, girada 0,23 radianes y con tres cargas. Se comparó la adherencia seca y mojada con el área resultante del recorte. Otras pruebas cubren la transición a la acera, la normal del bordillo en curva y el reparto de la pintura a ambos lados de los cortes de textura.

Las [216 frenadas](../tools/arena-braking.mjs) parten a 40 km/h, 5,70 m antes del centro del paso, en ambos sentidos con las doce carrocerías. Las ruedas se inicializan en rodadura a la velocidad del coche y el motor al régimen correspondiente a segunda o a la relación única del eléctrico. El conductor pisa el freno a fondo sin tiempo de reacción. Cada caso incluye una pasada en seco, otra con 3 mm de agua y una tercera con la misma agua eliminando solo la pintura del contacto. La última columna compara pares individuales.

| Paso | Seco | Con agua | Con agua sin pintura | Aumento con pintura |
|---|---:|---:|---:|---:|
| Sur | 6,76–8,35 m | 11,01–12,61 m | 10,40–11,63 m | 0,39–1,08 m |
| Central | 6,83–8,50 m | 10,95–12,56 m | 10,12–11,91 m | 0,13–0,89 m |
| Norte | 6,70–8,80 m | 10,50–13,39 m | 9,77–12,41 m | 0,28–1,13 m |

En los [48 recorridos continuos](../tools/arena-run.mjs) se recorrieron 27,71 km en conjunto. El conductor automático de prueba mira siete metros por delante y apunta a 1,56 m del eje. Los doce coches pasaron sobre las marcas de los tres pasos en ambos sentidos, en seco y con 3 mm de agua, sin tocar bordillo ni apoyar una rueda en la acera. La velocidad se mantuvo entre 31,90 y 36,08 km/h. El máximo error transversal fue de 9,81 cm respecto a la trayectoria objetivo del programa. La prueba se hizo sin tráfico. Las distancias describen el modelo y no sirven para determinar distancias de seguridad reales.

### Peatones y ciclistas

Con `node --import tsx tools/cycle-traffic.mjs --all` se ejecutaron 36 semillas de 90 segundos a 30 Hz por paso con tres densidades. Se contaron 108 cruces completos al sur, 102 en el centro y 107 al norte. Los peatones iniciaron otros dos cruces que seguían abiertos al terminar las muestras. No se detectaron solapamientos de peatón con turismo o bicicleta, de bicicleta con turismo ni entre ciclistas en las muestras. La prueba no cubre todas las interacciones con guaguas ni la conducción humana. Los tiempos de espera y la elección del momento para entrar son simulados.

![Peatón cruzando junto al estadio](media/matias-sur.jpg)

En Chrome se completaron la demostración y [la práctica de lluvia](../tools/rain.mjs) con señales de mando reproducidas mediante la API de gamepads. El informe registró 78 m, 27,6 km/h de máxima, 4,2 m de margen y 10,9 s en parado, sin incidencias educativas. Tras recargar la página se abrió el mismo informe. Al repetir y arrancar sin activar luces ni limpiaparabrisas se mostró el aviso previsto.

### Comprobación de imagen

[El recorrido de cámara](../tools/matias.mjs) en Chrome produjo 20 vistas a 1360 × 808 por configuración, en alta y baja de día, alta con lluvia y alta de noche. Las 80 vistas comprobaron la vía, los sectores activos, los ciclistas y la ausencia de obstáculos en la posición del vehículo. Las dos escenas con un peatón en los extremos toman su posición del modelo de espera y cruce. Las poses de las bicicletas en estas vistas están fijadas para comparar encuadres.

En las tres series diurnas se proyectaron al fotograma los centros de las franjas y los huecos vecinos. Se tomó la mediana de 15 muestras longitudinales de la media RGB y se restó el hueco vecino más claro. Las 63 diferencias superaron el umbral de 15 sobre 255. La mínima fue de 109 en alta, 146 en baja y 44 con lluvia. La serie de noche comprueba la ejecución sin aplicar un umbral de legibilidad.

### Rendimiento en Matías Vega Guerra

Se ensayó la compilación local con `node tools/benchmark-desktop.mjs --arena` en Electron, Apple M2 Max, a 1920 × 1080. Se eligieron cabina, calidad alta, tráfico alto y lluvia con 3 mm seleccionados. La película de agua local varía durante la marcha. Cada salida midió ocho ventanas de aproximadamente 1,7 s después de cargar.

| Perfil | Desde iniciar hasta entrar | Intervalos | Frecuencia por ventana | Mayor intervalo |
|---|---:|---:|---:|---:|
| Nuevo | 11,394 s | 1.447 | 98,71–120,00 Hz | 23,8 ms |
| Reutilizado | 2,313 s | 1.410 | 99,39–112,83 Hz | 26,1 ms |

Los 2.857 intervalos entre llamadas a `requestAnimationFrame` quedaron por debajo de 50 ms. La primera carga tardó 9,08 s más y acumuló casi 6,3 s entre los avisos de iluminación y vista trasera. Queda por aislar el coste de compilar materiales. Las muestras cubren unos 100 y 90 m respectivamente y no permiten extrapolar el resultado a toda la isla ni a otros equipos.

![Cabina en Matías Vega Guerra al terminar la primera medición de Electron](media/matias-cabina.jpg)

Se repitió el recorrido de control desde Hoya del Enamorado con `--moving`, con el mismo equipo y ajustes. Las cargas fueron de 6,73 y 3,26 s. Se midieron 789 y 791 intervalos, con frecuencias por ventana de 54,10 a 61,47 Hz y de 54,49 a 63,30 Hz respectivamente. Los máximos fueron 42,0 y 50,1 ms. Un intervalo superó los 50 ms en la segunda salida. Se recorrieron unos 80 m cada vez. Las dos zonas difieren en visibilidad, tránsito y carga geométrica.

## Frenada y neumáticos entre Hoya y Siete Palmas

La revisión del 22 de diciembre de 2026 se comparó con la versión `a74f743`. Pasaron 356 pruebas de Node, cuatro de Python, TypeScript y Vite. Sigue el aviso de tamaño del módulo de vehículos. También pasaron 52 pruebas ampliadas y los 288 casos del [volante virtual](../tools/wheel-sweep.mjs). En los [recorridos municipales](recorridos.md) se completaron las 42 sesiones sin recolocaciones.

### Carga y movimiento de la carrocería

El [ensayo de ejes](../tools/axle-run.mjs) combina las doce configuraciones, asfalto seco o con 2 mm de agua y cuatro salidas. Se mantiene el freno un segundo, se acelera al 68 % durante dos segundos y se frena al 58 % hasta detenerse. Son 780 pasos por prueba a 120 Hz, con la dirección centrada. En los 96 casos se verifican el apoyo de las cuatro ruedas, el límite de fuerza por adherencia, la suma de las reacciones normales y el reparto estático en la pendiente al terminar.

| Salida | Pendiente inicial | Velocidad máxima | Desfase al frenar |
|---|---:|---:|---:|
| Alférez Provisional en subida | 2,96 a 3,06 % | 10,13 a 31,26 km/h | 75 a 100 ms |
| Alférez Provisional en bajada | −1,53 a −1,21 % | 12,43 a 35,43 km/h | 66,7 a 100 ms |
| Hoya del Enamorado | 0,38 % | 11,39 a 33,12 km/h | 75 a 100 ms |
| Fondos del Segura | −1,80 a −1,54 % | 12,41 a 34,99 km/h | 66,7 a 100 ms |

El desfase mide el tiempo entre dos sucesos después de pisar el freno. Primero la fracción de carga delantera supera el reparto estático en llano y luego el cabeceo pasa a ser positivo, con el morro hacia abajo. Antes transcurrían de 183,3 a 233,3 ms. El cambio de inclinación durante el primer segundo inmóvil llegó a 0,034° en la subida con el modelo anterior. Ahora es inferior a 10⁻⁸ rad en las 96 salidas. Son comprobaciones internas del modelo, pendientes de contraste con vehículos instrumentados.

### ABS con adherencia desigual

El [barrido de frenadas](../tools/abs.mjs) combina cuatro velocidades, doce vehículos y cuatro superficies en llano. Se prueba asfalto seco, asfalto mojado y pintura mojada solo bajo el lado izquierdo o el derecho. Se exige simetría al intercambiar lados, coherencia del trabajo de frenado y detención en los 192 casos.

| Velocidad de partida | Máximo desvío final anterior | Máximo desvío final actual | Máximo deslizamiento actual por encima de 2 m/s |
|---|---:|---:|---:|
| −15 km/h | 0,00 m | 0,00 m | 0,189 |
| 30 km/h | 0,07 m | 0,05 m | 0,164 |
| 60 km/h | 0,63 m | 0,26 m | 0,144 |
| 90 km/h | 1,89 m | 0,63 m | 0,151 |

La reducción del desvío tiene un coste. Con pintura mojada bajo un lado, el compacto automático a 60 km/h pasó de 0,56 a 0,23 m de desvío y de 28,69 a 30,16 m de frenada. Al probar el regulador se detectó una recuperación brusca de presión cuando cesaba la corrección por guiñada. Se limitó la velocidad de recuperación por rueda y se repitió la serie. En el [paso norte de Alférez](#comprobaciones-de-mapa-y-física), donde se alternan franjas y asfalto bajo el coche, el mismo compacto desde 40 km/h pasó de 12,07 a 11,85 m en mojado. Los resultados corresponden a coeficientes sintéticos.

### Ruedas y pasos de peatones

![Rueda delantera del compacto con la dirección girada junto al parque en Hoya del Enamorado](media/rueda-hoya.jpg)

Las [ocho pruebas de ejes y ruedas](../tests/axle.test.ts) incluyen 144 apoyos con dirección, cabeceo y balanceo en tres calles. La separación mínima de los vértices de cada cubierta respecto al plano de referencia de su rueda se comprobó con tolerancia numérica de 10⁻⁶ m. La prueba cubre el ajuste al plano local. La precisión de las alturas de las calles es mucho menor. Se comprobó el sentido del giro, la orientación de la pinza, la recuperación del perfil sin carga y el recorte del reflejo en pausa.

![Rueda del deportivo, disco, pinza y flanco bajo lluvia en Fondos del Segura](media/rueda-fondos.jpg)

En Chrome se revisaron las 48 ruedas de los doce modelos en el selector. Se ensayaron seis vistas por vehículo con el compacto en seco, el deportivo con 2 mm de agua, la furgoneta en calidad baja y el SUV compacto de noche. Las vistas de [Hoya](media/ruedas-hoya-lluvia.jpg), [Alférez](media/rueda-alferez.jpg) y [Fondos](media/ruedas-estadio.jpg) utilizan la cámara libre con un estado físico detenido. Se revisó un fallo que estiraba los reflejos al cambiar la cámara durante la pausa.

Se regeneraron `alferez-sur.json` y `hoya-alta.json` dos veces con idénticas huellas SHA-256. En dos series de 23 vistas de Hoya y Alférez se comprobaron también los [dos pasos sobre el asfalto](palmas.md#las-once-franjas-del-paso-sur). Para cada franja, la prueba cenital de Chrome toma la mediana de 17 píxeles sobre el centro y la compara con el más claro de los huecos vecinos, muestreados del mismo modo. En las ocho franjas del norte y las once del sur los mínimos fueron 118 y 109 niveles en seco. Con lluvia y 3 mm de agua fueron 74 y 61. La prueba mide el contraste de la escena generada con luz diurna. La detección en las ortofotos es independiente.

Con el servidor de desarrollo en el puerto 5173 se puede repetir la serie con estos comandos.

```sh
node --import tsx tools/axle-run.mjs
node --import tsx tools/abs.mjs
node --import tsx tools/wheel-sweep.mjs
node tools/showroom.mjs http://127.0.0.1:5173/ --wheels
node tools/tyres.mjs 0
node tools/tyres.mjs 7 --rain
node tools/tyres.mjs 10 --low
node tools/tyres.mjs 5 --night
node tools/hillside.mjs
node tools/hillside.mjs --rain
```

### Rendimiento en cabina con lluvia

Se ejecutó `node tools/benchmark-desktop.mjs --slope` y luego el mismo programa con `--moving` en la compilación local de Electron. En cada calle se hizo una salida con un perfil nuevo y otra reutilizándolo. En el Apple M2 Max se usaron 1920 × 1080, calidad y tráfico altos, lluvia con ajuste de 3 mm y reloj solar a 60× desde las 17:38. Se tomaron ocho ventanas por salida de unos 70 a 80 m. La carga se mide desde el inicio de la conducción en el menú hasta el cierre de la pantalla de preparación.

| Calle y perfil | Carga | Intervalos entre fotogramas | Frecuencia por ventana | Más de 50 ms | Mayor intervalo |
|---|---:|---:|---:|---:|---:|
| Alférez, nuevo | 8,80 s | 858 | 51,74 a 70,58 Hz | 3 | 334,0 ms |
| Alférez, reutilizado | 3,04 s | 886 | 57,03 a 72,01 Hz | 1 | 50,9 ms |
| Hoya, nuevo | 5,48 s | 780 | 53,85 a 60,58 Hz | 0 | 50,0 ms |
| Hoya, reutilizado | 3,26 s | 783 | 53,63 a 62,06 Hz | 0 | 43,3 ms |

Se observó una pausa de 334 ms durante la sexta ventana de la primera salida en Alférez, con el coche en movimiento. No se aislaron las cachés del sistema. Los intervalos de animación incluyen el trabajo del navegador y la composición. Quedan pendientes sesiones largas y pruebas en otras GPU.

Al repetir el recorrido de Alférez con un registro de WebGL se detectó que el programa del aerosol de las ruedas se enlazaba por primera vez a 8 km/h. Se envía ahora al motor gráfico durante la preparación de las cámaras con cero partículas, sin avanzar el generador aleatorio. Con `node tools/benchmark-desktop.mjs --slope --trace-programs` se registraron 53 enlaces en cada arranque, incluido el aerosol, todos antes de salir. La inspección altera los tiempos. El enlace observado se produjo antes en el trayecto que la pausa de 334 ms y se desconoce la causa de esta última.

Se repitieron los dos arranques de Alférez sin el registro de programas. Las cargas duraron 3,08 y 3,01 s. Hubo 877 y 885 intervalos con máximos de 60,0 y 58,4 ms. Dos intervalos superaron 50 ms en total. Las frecuencias medias por ventana fueron de 58,18 a 71,69 Hz. La pausa de 334 ms sigue sin reproducirse en estas dos pasadas.

## La Ballena en dos niveles

En la revisión de Doctor Juan Díaz Rodríguez del 22 de diciembre de 2026 pasaron 348 pruebas de Node, cuatro de Python, la comprobación de TypeScript y la compilación Vite. Sigue el aviso por tamaño del módulo de vehículos. Se volvió a generar [diaz.json](../core/diaz.json) con idéntica suma SHA-256. Los 39 ensayos ampliados de espejos, prácticas, autovía, GC-340, huellas y adelantamientos también pasaron. El barrido municipal completó las 21 rutas en seco y las 21 en mojado sin recolocaciones. Los totales de 621,86 y 621,85 km incluyen tramos compartidos.

### Cinco pruebas del óvalo

Ejecuta `DIAZ_SWEEP=1 node --import tsx --test tests/diaz.test.ts` para repetir el [barrido completo](../tests/diaz.test.ts).

* En las 49 aristas se comprobaron origen, orientación, altura, muestras de trayectoria y continuidad con la sección siguiente. Las curvas suman 428,84 m. El radio mínimo estimado por cuerdas fue de 5,33 m. Sobre la trayectoria de la furgoneta se obtuvo un máximo absoluto de pendiente longitudinal de 5,80 % y transversal de 6,43 %. Son valores del modelo y requieren contraste de campo.
* Se revisaron los centros de los 291 trazos, la fracción de pintura bajo el neumático en el límite del borde interior y la continuidad en el ramal sur. Se situó el mismo coche sobre cada calzada de la GC-23 y a la altura de la isleta. Se comprobó que la pintura y los bordillos superiores no interfiriesen en las dos galerías.
* Cada combinación de cinco entradas y cuatro salidas se recorrió con el compacto de escuela, el SUV compacto y la furgoneta ligera, en seco y con 2 mm de agua. Un controlador de prueba actuó sobre volante, acelerador y freno a 120 Hz. En 120 trayectos se completaron curvas con una longitud de referencia acumulada de 16,43 km. La mayor distancia a la trayectoria fue de 0,393 m. La aceleración lateral llegó a 3,29 m/s² y la dirección al 87 % del tope. Ninguna rueda activó el contacto con un bordillo.
* En la primera versión dos furgonetas se solapaban a los 5,53 s junto al STOP del noroeste. El tráfico ahora busca los vehículos que llegan a la incorporación por las aristas anteriores y espera antes de que su parte delantera invada la trayectoria. Se repitieron 128 escenarios con siete furgonetas, variando los destinos, el orden de actualización, el firme y la velocidad inicial. Todas salieron antes de 62 s. La menor separación calculada entre carrocerías fue de 1,60 m. Cada escenario incluyó una parada de al menos un segundo ante el STOP.
* En la prueba con el jugador detenido, una furgoneta del acceso norte esperó seis segundos con el jugador en el anillo. Pasó cuando el jugador ocupó el mismo punto horizontal en el túnel. Tras retirar el obstáculo ambos casos acabaron en el anillo.

Las furgonetas usan trayectorias guiadas. La dinámica completa corresponde a los ensayos con los coches del jugador. Las pruebas no cubren cambios de carril, demanda continua ni todas las combinaciones de llegada.

### Escena y escritorio

Se comprobaron diez vistas con `node tools/diaz.mjs` en Chrome y se repitieron en calidad baja, con lluvia y de noche. Las 40 vistas cargaron 25 sectores en alta o nueve en baja, sin errores de consola. En cada caso se comprobaron 1.617 posiciones frente a la geometría de los edificios. Los cinco coches de las [vistas de inspección](media/diaz-rampa.jpg) se colocaron sobre las curvas a velocidad cero. La circulación se ensayó por separado.

![Frenada antes del óvalo con lluvia, vista de escritorio](media/diaz-cabina.jpg)

En Electron local, Apple M2 Max, a 1920 × 1080, con cabina, lluvia y tráfico alto, la primera ejecución de prueba tardó 15,17 s en cargar y se observó una pausa de 378,1 ms. El ensayo se interrumpió al comprobar que 0,95 s de acelerador solo habían permitido alcanzar 6 km/h. Con `node tools/benchmark-desktop.mjs --diaz` se prolongó la aceleración a 1,90 s y se frenó antes de la entrada. En los dos arranques siguientes, con un perfil nuevo y al reutilizarlo, la conducción estuvo disponible en 2,95 y 2,83 s desde el clic. En las 16 ventanas hubo 1.605 intervalos de animación, máximo de 42,5 ms y percentil 95 por ventana de hasta 25 ms. La repetición puede aprovechar cachés de la GPU. La pausa del primer arranque requiere más investigación.

### Coste de las luces en Hoya

Se repitió `node tools/benchmark-desktop.mjs --slope` en la ladera de Alférez Provisional con la misma máquina, lluvia, cabina, tráfico alto y luces del atardecer. El primer cambio de sombreado hizo que todo el mapa compilara el cálculo de las luces del óvalo. El segundo restringió ese programa a las dos mallas locales que lo necesitan.

| Dos arranques de la misma escena | Intervalos | Mayores de 50 ms | Máximo | Frecuencia por ventana |
|---|---:|---:|---:|---:|
| Cálculo incluido en todas las zonas | 1.207 | 60 | 66,7 ms | 40,37 a 46,93 Hz |
| Cálculo limitado al óvalo | 1.768 | 1 | 50,1 ms | 58,25 a 71,76 Hz |

La conducción de la segunda serie estuvo disponible a los 6,01 y 3,17 s. Se midieron los intervalos entre llamadas a `requestAnimationFrame` durante unos 80 m por salida. En el óvalo, con el sombreado local definitivo, las dos cargas llevaron 7,35 y 2,95 s. En la primera aceleración se observó un intervalo de 350,8 ms. Fue el único superior a 50 ms de los 2.096 registrados. La segunda salida tuvo un máximo de 25 ms. La mejora observada en la ladera no elimina los tirones de arranque en La Ballena. Falta medir la transición desde un sector vecino y repetir la prueba con más GPU.

### Primer atardecer en marcha

En otra salida desde La Ballena a las 17:38, con el reloj a 60×, se registraron las llamadas a `WebGL2RenderingContext.linkProgram`. El sistema enlazó los dos programas de extracción y desenfoque de luces 2.142 y 2.162 ms después de la orden de marcha. El velocímetro marcaba 16 km/h. Ahora, si la escena admite halos, la [iluminación](../apps/web/lighting.ts) dibuja las tres pasadas en sus texturas durante la preparación de las cámaras. Los halos siguen ocultos de día. Al repetir la traza, esos dos enlaces ocurrieron 1.055 y 1.053 ms antes de la orden de marcha.

Se volvió a ejecutar `node tools/benchmark-desktop.mjs --diaz` sin instrumentar WebGL, en Electron local en el M2 Max a 1920 × 1080 con lluvia, cabina y tráfico alto. Los tiempos de carga se miden desde el clic en el menú. El percentil corresponde a la peor de ocho ventanas de cada recorrido.

| Perfil | Carga | Intervalos | Frecuencia por ventana | P95 máximo | Intervalo más largo |
|---|---:|---:|---:|---:|---:|
| Nuevo | 3,03 s | 1.105 | 100,74 a 110,53 Hz | 16,8 ms | 24,9 ms |
| Reutilizado | 2,92 s | 1.142 | 104,66 a 112,52 Hz | 16,7 ms | 17,7 ms |

La traza confirma el cambio de momento de enlace. Las cachés de la GPU pueden persistir entre ejecuciones incluso con perfil nuevo. Dos trayectos cortos son insuficientes para atribuir toda la pausa anterior a esos programas o descartar otras pausas.

En Chrome se repitieron las diez vistas nocturnas de La Ballena. La [prueba del reloj](../tools/twilight.mjs) comprueba ahora que el lienzo ocupa los 1280 × 720 píxeles de la ventana y cuenta las pasadas ejecutadas. Se probaron veinte instantes por clima, con tres fotogramas por instante, en despejado y bajo lluvia. Solo el primer fotograma diurno preparó los halos. Cada fotograma por debajo de 5° de elevación solar ejecutó una extracción y dos desenfoques. En el tramo 20021, a las 17:27 quedaba visible un 0,4 % del disco solar con el relieve actual. Se prolongó la observación un minuto para comprobar la ocultación total.

## Harald Flick y Alférez Provisional

En la revisión del 22 de diciembre de 2026 pasaron 343 pruebas de Node, cuatro de Python, TypeScript y la compilación Vite. El empaquetador sigue avisando del módulo de vehículos de 611,04 kB. También pasaron 39 pruebas ampliadas de prácticas, apoyo de rueda, curvas, ramal, adelantamiento y espejos. Los dos generadores del cruce, el generador de la ladera y la malla de luz reprodujeron las cinco huellas SHA-256 locales.

### Seis movimientos y tres colas

Se pueden repetir las [ocho pruebas del cruce](../tests/harald.test.ts) con `HARALD_SWEEP=1 node --import tsx --test tests/harald.test.ts`. El barrido ampliado incluye los siguientes casos.

* En 36 recorridos se usaron el compacto de escuela, el SUV compacto y la furgoneta ligera, los seis movimientos, seco y película de agua de 2 mm. Un controlador de prueba acciona dirección, acelerador y freno a 120 Hz con velocidad objetivo de 3,65 m/s. La desviación máxima respecto al punto de seguimiento fue de 0,30 m y la aceleración lateral máxima de 2,05 m/s² redondeada al alza. Ninguna rueda entró en el triángulo rayado ni hubo contacto de bordillo. Es una prueba geométrica y dinámica sin peatones ni detención obligatoria.
* En las colas se pusieron dos furgonetas por ramal. Se alternaron las ocho combinaciones de destinos de las primeras, las segundas tomaron el otro destino y se invirtió el orden de procesamiento en la mitad de los casos. Ocho instantes de salida y dos estados del firme dieron 128 ejecuciones. Todas despejaron el cruce en 77,54 s o menos. La menor separación entre cajas de vehículos fue de 0,514 m. Entre la caja y el disco peatonal de 32 cm de radio quedaron al menos 2,53 m. En el giro con STOP se midieron como mínimo 45 pasos a 30 Hz a menos de 0,05 m/s junto a la línea.
* La velocidad angular del tráfico guiado llegó a 0,589 rad/s. Por encima de 0,4 m/s, el mayor cociente entre giro y velocidad fue 0,159 m⁻¹. El producto máximo de giro y velocidad fue 2,25 m/s². Son estimaciones a partir de poses consecutivas. La prueba con cuatro neumáticos usa las fuerzas del modelo del jugador.
* Además se ensayaron los tres pasos en ambos sentidos, con 82 desfases de medio segundo, tres velocidades de entrada y dos estados del firme. En las 2.952 aproximaciones se completó el tramo y el margen mínimo al disco peatonal fue de 3,69 m.

Se detectaron dos bloqueos durante el desarrollo. Un seguidor reservaba la salida antes que el coche detenido en el STOP. Una furgoneta que giraba frenaba al apuntar fugazmente hacia la cola contraria. La selección por orden en el carril y el uso de las reservas al cruzarse corrigieron esos casos. Al reducir la velocidad antes del giro también se corrigió la estimación del tiempo para dejar atrás el paso norte. Se repitieron sus 164 aproximaciones de regresión.

Las pruebas de tráfico empiezan aguas arriba de los pasos. Inyectar artificialmente un coche ya dentro de la curva sobre la recta del grafo todavía puede causar una corrección brusca de rumbo al recibir el carril. El generador de tráfico libre evita crear coches a menos de 30 m del centro del cruce. Queda por probar la interacción con jugadores que interrumpan la maniobra y con colas prolongadas fuera del tramo.

### Comprobación visual

Se ejecutó `node tools/hillside.mjs --harald` en Chrome con SwiftShader, además de las variantes `--low`, `--rain` y `--night`. Se comprobaron 15 vistas por variante, con 25 sectores activos en alta y nueve en baja, los dos peatones en su fase prevista, las cajas de la furgoneta sobre las seis curvas frente a los edificios y los tres vehículos de la toma de tráfico. Se elevó la cámara de inspección de la cola para despejar una copa y se repitió esa toma en las cuatro variantes. La vista de la cola coloca los vehículos sobre las trayectorias para inspeccionar la escena. El movimiento se verifica por separado.

![Paso de Harald Flick bajo la lluvia](media/harald-rain-walk-east.jpg)

En la aplicación local se abrió **Harald Flick · Cruce con Alférez Provisional** desde el selector y se condujo desde cabina con lluvia, acumulación de hasta 3 mm y tráfico alto. El informe de la sesión de 12 m registró 22,7 km/h de máxima, una frenada y dos cambios. El ensayo se puede repetir con `node tools/streaming.mjs http://127.0.0.1:5173/ --harald`. Solo cubre el arranque y la aproximación.

### Coste de los materiales y carga

En la primera ejecución de Electron se observaron intervalos de 358,4 y 324,9 ms al avanzar por Alférez. Se cambió el material del cruce para que la máscara de desgaste sea opcional dentro del mismo programa de sombreado que usan otros sectores pavimentados. Se volvió a compilar y se repitió `node tools/benchmark-desktop.mjs --slope`. Ambos recorridos usaron el M2 Max, cabina a 1920 × 1080, calidad y tráfico altos, lluvia y agua de hasta 3 mm.

| Ejecución final | Carga tras pulsar el botón | Distancia indicada | Intervalos de fotograma | Más de 50 ms | Máximo |
|---|---:|---:|---:|---:|---:|
| Perfil nuevo | 6,23 s | 80 m | 854 | 3 | 56,6 ms |
| Segundo inicio | 3,09 s | 70 m | 840 | 1 | 58,3 ms |

Se midieron ocho ventanas por recorrido. El percentil 95 más alto de una ventana fue de 41,7 ms. Son intervalos entre llamadas del navegador, incluida la planificación del compositor. Los recorridos parten de la ladera al norte del cruce. Las cachés del sistema, el perfil gráfico y la carga del equipo pueden variar entre pruebas. No se puede atribuir toda la diferencia al cambio de material ni extrapolar estos tiempos al resto de la ciudad.

## Carrocerías y tráfico en Hoya y Alférez

El 22 de diciembre de 2026 pasaron 335 pruebas de Node, cuatro de Python, la comprobación de TypeScript y la compilación Vite. El módulo de vehículos mide 611,04 kB tras minimizarlo, 157,54 kB con gzip. Vite advierte del tamaño superior a 500 kB. Los comandos de la serie general fueron `npm test`, `.venv/bin/python -m unittest discover geo` y `npm run build`.

### Geometría y dinámica

Las [nueve pruebas de esta revisión](../tests/coachwork.test.ts) se pueden repetir con `node --import tsx --test tests/coachwork.test.ts`.

* Se comprobaron los extremos delantero y trasero y la altura de 36 combinaciones de carrocería y detalle, con tolerancia de 3 mm respecto a las dimensiones programadas. Esa tolerancia mide la coherencia interna del modelo. Los coches son diseños originales. Se comprobaron también los faros, la dirección al retroceder, los arcos de las cuatro ruedas, el cambio de orden de los coches cercanos y la distancia de los sensores.
* En choques excéntricos a 4 m/s y 19 m/s, con el contacto desplazado a ambos lados, se comprobó el giro, la velocidad de separación, el límite de guiñada y la energía. En el caso de 4 m/s se comprobó la velocidad proyectada de cada rueda, incluida una bloqueada.
* Se ensayaron una berlina, un urbano y una furgoneta en los dos sentidos del primer tramo de Alférez, en seco y en mojado. Cada uno pasó junto a los coches aparcados y, en otra ejecución, tuvo que parar detrás de una furgoneta. Las separaciones al detenerse quedaron entre 1,9 y 2,1 m. En la bajada, la furgoneta empezó a frenar en el paso de cálculo 20 con lluvia y en el 34 en seco, unos 0,47 s de diferencia a 30 Hz.
* Dos furgonetas recorrieron los cinco segmentos desde extremos opuestos. Se simularon siete instantes de salida en seco y otros siete con lluvia. La distancia mínima entre cajas orientadas fue de 1,304 m. Frente a los 49 estacionados, el mínimo fue de 0,710 m. Las cajas excluyen los espejos.
* En la aproximación descendente al paso sur, una salida a los 32 s dejaba parada la furgoneta sobre las franjas. El contorno de prueba del peatón llegaba a solaparse unos 16 cm en mojado. Tras ajustar el punto de parada y anticipar la presencia del peatón, se recorrieron los 41 segundos iniciales posibles a intervalos de un segundo, en los dos sentidos, en seco y mojado. En esas 164 ejecuciones con una furgoneta a 4 m/s iniciales, la separación mínima respecto al disco de 32 cm de radio durante el cruce superó los 4,70 m. Queda por comprobar el caso de colas complejas y otras velocidades de entrada.

Se ejecutaron además 39 pruebas con los barridos ampliados de espejos, prácticas, contacto de los neumáticos, curvas, adelantamiento y ramal.

```sh
MIRROR_SWEEP=1 MOTORWAY_SWEEP=1 PASS_SWEEP=1 BEND_SWEEP=1 FOOTPRINT_SWEEP=1 REHEARSAL_SWEEP=1 node --import tsx --test --test-concurrency=1 tests/{fitting,rehearsal,ramal,tamaraceite,footprint,overtake}.test.ts
```

### Escenas y rendimiento

Con el servidor de desarrollo en el puerto 5173, `node tools/coachwork.mjs fleet41` produjo cuatro láminas de doce coches. Se pueden comparar [los frontales](media/flota-frente.jpg) y [los perfiles](media/flota-perfil.jpg). La vista lateral del coche conducible registró de 39.712 a 44.210 triángulos. La representación móvil de tráfico registró de 14.536 a 15.698 con 22 llamadas de dibujo por coche. Las cifras se refieren al estudio aislado, sin el suelo.

Las escenas de [Hoya con lluvia](media/hoya-furgoneta.jpg) y del paso de Alférez durante la [espera](media/alferez-espera.jpg) y el [cruce](media/alferez-peaton.jpg) proceden del motor. El ensayo usa Chrome con SwiftShader. Se retira un vehículo que precede a la furgoneta en la lista y se comprueba que esta sigue usando la misma malla. La espera y la marcha se comprueban en el mundo cargado, con una sola figura en la posición prevista.

```sh
node tools/hillside.mjs
node tools/hillside.mjs --rain
node tools/hillside.mjs --rain --night
node tools/hillside.mjs --low
```

Se completaron las cuatro series de 21 vistas a 1360 × 808 sin errores de consola. En cada vista se verificaron los 25 sectores de calidad alta o los nueve de calidad baja, el inicio libre del jugador y los 49 estacionados sin solaparse con los edificios detectados.

Tras compilar, `node tools/benchmark-desktop.mjs --slope` recorrió dos veces unos 80 m en Electron a 1920 × 1080 en un Mac con M2 Max. Se usaron la cabina, la calidad alta, tráfico alto y lluvia con ajuste de agua de 3 mm. Cada recorrido incluye ocho ventanas de medición de 1,7 s.

| Perfil | Carga de la escena | Llamadas de animación por segundo, rango entre ventanas | Mayor intervalo | Intervalos de más de 50 ms |
|---|---:|---:|---:|---:|
| Nuevo | 3,084 s | 59,97–70,48 | 50,1 ms | 1 de 887 |
| Reutilizado | 2,970 s | 57,35–70,99 | 66,2 ms | 2 de 880 |

Estos intervalos incluyen el planificador del navegador. Hubo pausas y ventanas por debajo de 60 llamadas por segundo. Falta medir los tiempos de GPU y las sesiones largas en otros equipos. No se acredita un rendimiento sostenido de 60 FPS.

## Alférez Provisional y la ladera de Hoya

El 22 de diciembre de 2026 pasaron 326 pruebas de Node, cuatro de Python y la compilación TypeScript y Vite (`npm test`, `.venv/bin/python -m unittest discover geo` y `npm run build`). Vite advierte del módulo de vehículos de 603,96 kB antes de gzip. Se repitió `node --import tsx tools/municipalities.mjs` en los [21 destinos desde Hoya](recorridos.md). Las 42 sesiones terminaron sin recolocaciones y las cifras del informe se mantuvieron.

### Comprobaciones de mapa y física

* Se regeneraron los dos JSON con `.venv/bin/python geo/alferez_sur.py` y la malla de luz con `node --import tsx tools/skylight.mjs`. Las huellas SHA-256 coincidieron en la repetición. Respecto a la revisión `a488acb` cambiaron 3.512 muestras de pérdida de luz y ninguna de la cota de referencia. Se conservó la misma cuadrícula de 960 × 960.
* Las [nueve pruebas del tramo](../tests/alferez-sur.test.ts) recorren los empalmes de cinco aristas, la proyección inversa hasta el borde de la calzada, los 415 trazos de la revisión actual, el paso en ambos sentidos durante un ciclo de 41 s, los dos rebajes y la sección de contacto según la altura. También se comprueban las coordenadas del firme por sector, la superficie de las nueve partes, sus cotas de cubierta en los dos niveles de detalle y la continuidad del solar desde Hoya.
* Se muestrearon 13.128 posiciones de carrocería cada medio metro sobre ambos carriles, incluyendo las doce configuraciones. La menor separación calculada frente a 49 vehículos estacionados fue de 0,675 m. La comprobación presupone seguimiento ideal del carril.
* El ensayo de frenada comienza a 38 m del inicio del tramo, con las ruedas girando a 40 km/h, presión de freno inicial nula, pedal a fondo y embrague pisado. Se integra a 120 Hz hasta bajar de 0,05 m/s. Se conserva la pendiente y se mide el desplazamiento del centro de masa. En el control mojado se desconecta la capa de marcas para aislar su efecto. Se usó adherencia en mojado sin lámina de agua acumulada.

| Vehículo | Paso seco | Paso mojado | Control de asfalto mojado |
|---|---:|---:|---:|
| Compacto escuela automático | 8,54 m | 11,85 m | 10,85 m |
| SUV compacto | 7,21 m | 11,24 m | 9,95 m |
| Eléctrico urbano | 7,02 m | 11,10 m | 9,92 m |
| Familiar | 8,54 m | 11,87 m | 11,03 m |

Se repitió la tabla tras la revisión del ABS y la suspensión. Son resultados del modelo con coeficientes simulados. Falta contrastar el frenado con medidas independientes.

### Escena y conducción en carga

Con el servidor de desarrollo en 5173, `node tools/streaming.mjs` y `node tools/streaming.mjs --slope` recorrieron los cambios de sector en Hoya y Alférez. Se ensayó la vuelta atrás con trabajos pendientes y el cierre en las tres calidades. Los sectores entraron de uno en uno, sin publicar en la espera obstáculos de zonas incompletas. En Alférez, la transición de 20 a 25 sectores en alta ocupó once observaciones de animación, incluidas las dos de los extremos.

En Chrome local, `node tools/hillside.mjs` en alta a las 14 h y `node tools/hillside.mjs --low --rain --night` de noche con lluvia en baja generaron 16 vistas por serie, entre ellas los dos sentidos, el paso del peatón, el ascenso desde Hoya y las cubiertas. Se comprobó la carga de 25 y 9 sectores respectivamente. En esas vistas, el coche y los 49 estacionados pasaron la comprobación de obstáculos cargados. No se registraron errores de página ni de consola.

`node tools/streaming.mjs http://127.0.0.1:5173/ --slope` eligió la nueva salida desde el menú, aceleró en cabina, frenó y abrió el informe en Chrome con calidad y tráfico altos. Se recorrieron 38 m con lluvia y una profundidad máxima de agua simulada de 2,68 mm. Esta prueba usa la interfaz y una ventana de distancia redondeada, por lo que las cifras pueden variar.

En Electron con Apple M2 Max, `node tools/benchmark-desktop.mjs --slope` recorrió 80 m desde cabina a 1920 × 1080 en calidad alta, tráfico alto, lluvia de hasta 3 mm y reloj 60×. Se midieron ocho ventanas de 1,7 s por arranque. En el cruce al sur de z = 11.520 m, el sector 289_74 tardó de 56,3 a 60,4 ms solo en construir geometría en tres pasadas de diagnóstico en Chrome. Esa observación motivó fraccionar el trabajo entre fases.

| Construcción local | Máximo en la sexta ventana, perfil nuevo | Máximo en la sexta ventana, reapertura | Intervalos superiores a 50 ms en las 16 ventanas |
|---|---:|---:|---:|
| Un sector por turno | 298,5 ms | 66,4 ms | 3 de 1.910 |
| Sector con pausas entre fases | 49,9 ms | 50,2 ms | 1 de 1.918 |

En la segunda pareja se registraron de 62,91 a 77,47 llamadas de animación por segundo según la ventana. Entre el clic y la desaparición de la pantalla de carga pasaron 3.082 y 3.054 ms. En la primera pareja fueron 13.979 y 2.980 ms. Un perfil nuevo puede reutilizar cachés del sistema. Con dos arranques por versión no se puede atribuir el valor de 298,5 ms a una sola causa ni garantizar esa cadencia en otro equipo.

![Sesión local en Electron al final de la frenada en Alférez Provisional](media/alferez-cabina.jpg)

## Carga de sectores al circular por Hoya

En la [versión 1650e47](https://github.com/Ale-Newport/JustDrive/actions/runs/51136908287) se verificaron los siete archivos principales de Pages comparándolos byte a byte con la compilación local. El tema 25 se completó desde Pages con demostración y mando simulado. El informe de 305 m mostró 77,6 s desde la salida, márgenes de 1,72 y 0,78 m, esperas de 15,8 y 9,6 s, sin faltas ni calados. Tras recargar, el informe se conservó y la repetición detectó el exceso de velocidad. En Chrome local se repitieron con éxito las pruebas de aparcamiento en línea, paso de peatones, embrague, cambio y viento. El aparcamiento registró 7,1 m marcha atrás sin contactos. En el ejercicio de viento la desviación máxima respecto al centro fue de 3 cm.

En esa revisión se detectó una pausa al circular unos siete metros desde la salida inicial de Hoya. En ese punto se cruza el límite local z = 11.360 m. En calidad alta se reemplazan cinco de los 25 sectores de 160 m de lado. La [cola de construcción](../apps/web/sector-queue.ts) reparte la preparación de las nuevas mallas entre fotogramas, con prioridad para las más cercanas. El sector en el que circula el vehículo mantiene su geometría y sus colisiones. Se conserva la carga completa al abrir la escena y al saltar a una zona sin cargar.

* Con el servidor de desarrollo en el puerto 5173, `node tools/streaming.mjs` comprobó en Chrome el salto de 6 a 9 sectores en baja y media y de 20 a 25 en alta, de uno en uno. También se ensayaron la inversión del recorrido con trabajo pendiente, las listas de colisiones, troncos y farolas, y el cierre con tres o cinco sectores en espera. Tras el cambio pasaron 316 pruebas de Node, cuatro de Python y la compilación TypeScript y Vite.
* La opción `node tools/benchmark-desktop.mjs --moving` reproduce la salida en Electron en el M2 Max, a 1920 × 1080, desde cabina, con tráfico alto, lluvia de 3 mm y ritmo solar 60×. Se acelera con el teclado, se suelta el pedal al aproximarse al límite de sector y se vuelve a acelerar si la velocidad baja de 18 km/h en las muestras siguientes. Se frena en la octava ventana. Cada ventana dura al menos 1,7 s. Los seis recorridos acabaron detenidos tras 70–80 m según el indicador.
* En las dos primeras parejas se utilizó el guion exploratorio. En la última se repitió la prueba con la opción integrada. La tabla da el mayor intervalo entre llamadas de animación en la segunda ventana, cuando el vehículo cruza el límite. Las dos columnas de tiempos corresponden al primer y segundo arranque de un mismo perfil temporal.

| Construcción | Perfil nuevo | Reapertura | Intervalos mayores de 50 ms en las 16 ventanas |
|---|---:|---:|---:|
| Agrupada | 107,9 ms | 99,6 ms | 2 de 1.753 |
| Repartida | 41,8 ms | 50,0 ms | 0 de 1.749 |
| Repartida, repetición | 41,6 ms | 48,3 ms | 0 de 1.747 |

En la última pareja, entre el clic y el comienzo de la preparación del entorno transcurrieron 572 y 625 ms. La fase de iluminación comenzó a los 1.587 y 1.620 ms. La pantalla de carga desapareció a los 2.963 y 2.870 ms. Son marcas de cambios del texto de progreso. Las cachés del sistema pueden seguir calientes entre perfiles. No se repitió en esta serie la espera de 15 s medida anteriormente. Faltan rutas largas, accesos diagonales, datos de GPU y otros equipos.

![Cabina al finalizar la prueba de lluvia en Hoya a 1080p](media/hoya-cabina-lluvia.jpg)

## Hoya y Fondos con dos hileras

El 22 de diciembre de 2026 pasaron 314 pruebas de Node, cuatro de Python, TypeScript y Vite con `npm test`, `.venv/bin/python -m unittest discover geo` y `npm run build`. Vite advierte del tamaño del módulo de vehículos, 603,96 kB antes de comprimir. Ambos generadores de [geometría de Hoya](ingenieria.md#banda-del-parque-contacto-lateral-y-flota) reprodujeron los JSON con el mismo SHA-256. Se comprobaron también Ruff, Prettier y las imágenes de las dos calles en Chrome.

### Conducción

* En 427 posiciones de la trayectoria sur se comprobó el rumbo y que los doce modelos conservaran más de 44 cm de separación de los coches próximos de ambas hileras. Se ensayaron los 251 trazos del modelo de Hoya colocando cada rueda del compacto sobre sus puntos medios en ambos sentidos. Se comprobó el área de las 27 marcas del parque con los doce modelos.
* En [192 contactos](../tests/park-west.test.ts) de rueda girada, en ambos bordes de Hoya y Fondos, se ensayaron los dos sentidos de avance a 2 m/s, con giros de ±0,38 rad, penetración de 4 mm y deriva de 0,82 m/s. Se verificaron el brazo del impulso, la velocidad longitudinal conservada junto a una pared recta, la velocidad normal nula en el punto de contacto y la reducción de energía. También se ensayó la normal en una transición de anchura. Faltan mediciones de neumáticos reales.
* Al volver al eje de llegada muy cerca del paso, el recorrido de dos paradas superaba el umbral de aceleración lateral de la prueba con viento. Se adelantó la transición. Con `REHEARSAL_SWEEP=1 node --import tsx --test tests/rehearsal.test.ts` pasaron las 60 combinaciones de agua, viento y semilla. Los márgenes fueron de 1,659–1,733 m y 0,705–0,815 m, con aceleración lateral máxima de 0,531 m/s². También se repitieron los [42 recorridos municipales](recorridos.md) sin recolocaciones.

### Imagen y geometría

Con el servidor de desarrollo en el puerto 5173, se ejecutó `node tools/structures.mjs http://127.0.0.1:5173/` con las opciones de la tabla. En los 56 casos se comprobaron los obstáculos del tráfico y el aparcamiento. Con la misma cámara a 1280 × 720, se compararon imágenes con el freno suelto y pisado. Se cuentan píxeles cuyo canal rojo aumenta más de 12 niveles y supera 1,3 veces el verde dentro de cada zona del piloto. En calidad baja las luces laterales quedaban saturadas y no se distinguía bien la frenada. Se separó la superficie de freno de la de posición y se repitió la prueba.

| Opciones | Casos | Izquierda | Derecha | Central |
|---|---:|---:|---:|---:|
| `--frontage --low` | 12 | 278 | 276 | 228 |
| `--frontage --hour=16` | 12 | 280 | 269 | 219 |
| `--frontage --rain --night` | 16 | 1.882 | 1.725 | 2.288 |
| `--fondos --rain --hour=16` | 16 | — | — | — |

En el ensayo nocturno la muestra de calzada dio 31,68 con faros apagados, 60,64 en cruce, 74,91 en carretera y 77,84 con antiniebla. Son valores de imagen dependientes de la exposición. Se guardaron vistas del [freno bajo la lluvia](media/hoya-freno.jpg), del [solar](media/hoya-solar.jpg) y de [las dos filas de Hoya](media/hoya-dos-filas.jpg).

![Paso de Fondos del Segura con lluvia y las nuevas carrocerías estacionadas](media/fondos-pilotos.jpg)

* `node tools/bodywork.mjs` renderizó los doce modelos desde atrás y en tres cuartos con luces. En esta última vista el renderizador contabilizó 37 llamadas de dibujo por modelo. `node tools/showroom.mjs http://127.0.0.1:5173/ --wheels` comprobó 48 ruedas. Ambas ejecuciones terminaron sin errores de consola.
* `node --import tsx tools/parking-profile.mjs` comparó en cuatro pases plantillas compartidas y modelos individuales de la misma revisión para 91 coches de Hoya y Fondos. Las geometrías distintas pasaron de 1.456 a 63, las mallas de 1.456 a 637 y los bytes de índices y atributos de 89.063.856 a 11.959.836 (−86,6 %). Ambos métodos sumaron 1.174.162 triángulos. La medición excluye texturas, sombras, descarte de objetos y costes de WebGL.

### Arranque en Electron y cadencia de la cabina

Después de compilar, `node tools/benchmark-desktop.mjs` abrió un perfil temporal y volvió a abrirlo en un Apple M2 Max. En ambos arranques el lienzo midió 1920 × 1080. Se seleccionaron calidad alta, tráfico alto, lluvia de 3 mm y hora inicial 17:38 con ritmo solar 60×. El coche se mantuvo parado con el freno en Hoya. Se tomaron cinco ventanas de al menos 8,5 s en cabina por arranque.

| Perfil | Menú habilitado | Desde pulsar conducir hasta la calle | Intervalos | Llamadas por segundo | Mediana por ventana | Percentil 95 | Máximo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nuevo | 3,03 s | 15,24 s | 2.868 | 66,64–68,17 | 14,8–15,0 ms | 26,8–33,0 ms | 41,8 ms |
| Reutilizado | 2,53 s | 3,12 s | 2.880 | 66,59–68,69 | 10,3–15,5 ms | 26,6–31,6 ms | 43,3 ms |

Se esperó a que apareciera el nombre de la calle y se retirase la pantalla de entrada. Ningún intervalo de `requestAnimationFrame` durante las muestras superó 50 ms. La cadencia observada incluye la planificación del navegador. Faltan tiempos de GPU, medidas en movimiento, recorridos largos y otras máquinas. Un solo par de arranques no permite atribuir los tiempos de carga a una causa concreta.

## Hora de salida y arranque en alta

Al probar la hora de salida, la X podía recibir la pulsación sobre un trazo del icono y perder el clic al renovarse el formulario. Se reprodujo dos veces en Chrome a 1920 × 1080. El botón conserva ahora el destino de ambos eventos y dispone de 44 × 44 píxeles de área activa. Con `node tools/dialogs.mjs` se alternaron la X y **Aplicar** tras modificar hora y minutos, con y sin cambiar el ritmo del reloj. Los ocho cierres en Chrome local, cuatro a 1920 × 1080 y cuatro a 390 × 844, aplicaron los minutos del 38 al 41.

* La [revisión 1eee939](https://github.com/Ale-Newport/JustDrive/actions/runs/51128070347) pasó la publicación. El HTML, los tres módulos principales y la malla de luz coincidieron byte por byte con los resultados locales. En Chrome contra Pages, `tools/rehearsal.mjs` completó las dos paradas con mando simulado, recuperó el informe tras recargar y detectó el exceso de velocidad al repetir. Márgenes de 1,72 y 0,78 m, 77,6 s de ejercicio y 306 m al cerrar la práctica. Sin errores de consola.
* La compilación de desarrollo `0.3.0-dev.054077d319` creada con `node tools/package.mjs darwin-arm64 --preview` contiene la misma carpeta dist. La firma local pasó `codesign --verify --deep --strict`. El ejecutable del paquete completó la demostración en el M2 Max con perfil temporal, sin servidor, a 1600 × 900. Se identificó por su versión de desarrollo. Electron indicó `isPackaged=false` y la aplicación usa `app.getAppPath()`. No se acredita firma de distribución ni notarización.
* En otra prueba exploratoria de Electron local en el M2 Max a 1920 × 1080 se eligieron calidad alta, hora inicial 17:38, ritmo solar 60×, lluvia de 3 mm y tráfico alto. Con el coche detenido y freno pisado en Hoya del Enamorado se cambió a cabina. En el primer inicio de un perfil nuevo se midieron 11,53 s desde la orden de conducir hasta la vista utilizable. Al cerrar y reabrir el programa con ese perfil se midieron 4,01 s. Cinco muestras sucesivas de 8,5 s por ejecución dieron 56,8–59,9 y 60,9–78,6 llamadas a animación por segundo, respectivamente. El percentil 95 por muestra no superó 33,4 ms. Hubo un intervalo de más de 50 ms en la segunda ejecución. Coincidieron con pruebas de navegador y empaquetado. Son dos sesiones con carga externa distinta. No permiten atribuir el cambio a la caché ni garantizar 60 FPS.

## Dos paradas en Hoya y apoyo de los neumáticos

El 22 de diciembre de 2026 pasaron 306 pruebas con `npm test`, cuatro con `.venv/bin/python -m unittest discover geo` y la compilación TypeScript y Vite con `npm run build`. Vite advierte del tamaño del módulo de vehículos, 600,63 kB. No se regeneraron instaladores.

### Práctica de preparación del examen

* `REHEARSAL_SWEEP=1 node --import tsx --test tests/rehearsal.test.ts` ejecutó 60 recorridos del compacto a 120 Hz con cinco configuraciones de viento, semillas 42, 165 y 329, en seco y con 1, 2 y 3 mm de agua. Las seis secciones desde 20016 hasta 20021 se enlazan con 20022 al finalizar la demostración. Los dos peatones y el vehículo contrario siguen ciclos de práctica. Se comprobaron también los vehículos aparcados. Los 60 recorridos terminaron sin contacto ni error en 77,49–78,04 s, con máximas de 28,27–28,41 km/h y aceleración lateral de hasta 0,531 m/s². Las paradas se situaron a 1,66–1,73 m de la primera línea y 0,70–0,81 m de la segunda.
* Se probaron 75 s con el freno de mano inicial, reanudación prematura en ambos cruces, desplazamiento discontinuo, salida lateral, retroceso y contacto inyectado. La prueba comprueba el motivo del rechazo. El ensayo final incluye una comprobación de inmovilidad del compacto tras la frenada automática de cierre de la demostración.
* En Chrome local, `node --import tsx tools/rehearsal.mjs` a 1360 × 808 completó la demostración y después una práctica por las entradas de mando y freno de mano simulados. Al pulsar C se mantuvo el asiento. El informe registró 304 m en 78 s, 77,6 s desde la salida del ejercicio, 28,4 km/h de máxima y 0,3 m/s² de aceleración lateral máxima. Mostró 1,72 y 0,78 m de margen, esperas de 15,9 y 9,6 s, cero faltas y cero calados. Tras recargar, el texto recuperado coincidió con el original. Al repetir acelerando a fondo apareció el aviso al superar los 30 km/h. Sin errores de consola.
* Tras compilar, `node tools/rehearsal-desktop.mjs` en Electron con perfil temporal, ajuste de estabilización, calidad alta y ventana de 1600 × 900 completó las dos paradas sin errores. Se obtuvieron 5.877 marcas de `requestAnimationFrame` en 77.187 ms, con mediana de intervalo de 10,3 ms, percentil 95 de 24,9 ms, percentil 99 de 26,2 ms y un intervalo superior a 50 ms. Hubo capturas y otra sesión de Chrome durante la medición. La cadencia de llamadas del navegador no mide los tiempos de la GPU. Las [pruebas de cámara](../tests/head-motion.test.ts) compararon la respuesta del modelo a 24, 48, 60, 120 y 144 Hz, las vistas repetidas en pausa y el reinicio al cambiar de cámara.

### Neumáticos y escenarios

* `FOOTPRINT_SWEEP=1 node --import tsx --test tests/footprint.test.ts` compara en el acceso al estadio 216 frenadas con la longitud de huella variable y otras 216 con la referencia fija. Se toman doce vehículos, posiciones laterales de 1,50, 1,71 y 1,92 m y dos velocidades iniciales. Se aplica el freno al máximo con el embrague pisado y sin corregir la dirección, desde la estación 108 m hasta que la velocidad cae por debajo de 0,01 m/s. Las distancias de la tabla son del modelo variable. La diferencia de distancia respecto al fijo varió de −10,84 a +6,98 cm. El desplazamiento lateral máximo del modelo variable fue de 8,13 cm. Las diferencias no demuestran mayor precisión real.

| Firme simulado | Frenada desde 30 km/h | Frenada desde 39 km/h |
|---|---:|---:|
| Seco | 4,07–5,70 m | 6,89–8,78 m |
| Mojado sin lámina adicional | 6,63–8,15 m | 11,14–12,52 m |
| Mojado con ajuste de 3 mm | 6,75–8,26 m | 11,47–12,87 m |

* Se repitieron `.venv/bin/python geo/hoya_axis.py`, `.venv/bin/python geo/canopy.py` y `node --import tsx tools/skylight.mjs`. Se verificaron los tres resultados con SHA-256. Los 127 árboles con medidas están presentes en la capa de detalle y ninguno cae dentro del descarte por invasión de calzada. En Chrome, `node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=16` y la variante `--fondos --rain --hour=16` dieron 14 y 16 imágenes a 1280 × 720 con la malla de luz cargada y sin posiciones bloqueadas.
* `PASS_SWEEP=1 BEND_SWEEP=1 node --import tsx --test tests/overtake.test.ts tests/tamaraceite.test.ts` completó 60 adelantamientos y 120 encuentros en curvas. Con `node tools/municipalities.mjs` se completaron los [42 recorridos](recorridos.md) sin recolocaciones.

La [publicación anterior de Fondos del Segura](https://github.com/Ale-Newport/JustDrive/actions/runs/51122008885) terminó correctamente. El HTML, los tres módulos principales y la malla de luz de Pages coincidieron con la compilación local de `d1d4ab7`. Chrome completó allí la demostración de adelantamiento, la práctica, la consulta del informe tras recargar y el reintento con exceso de velocidad.

## Adelantamiento y paso del estadio

El 22 de diciembre de 2026 se ejecutaron 296 pruebas de Node, cuatro de Python y la compilación TypeScript y Vite en el Mac de desarrollo. Todas pasaron. Se mantiene el aviso del módulo de vehículos de 600,63 kB. Los [42 recorridos municipales](recorridos.md) llegaron a destino sin recolocaciones. Son ensayos automatizados.

* Se repitieron `.venv/bin/python geo/tribuna.py` y `node --import tsx tools/skylight.mjs`. Los SHA-256 de las salidas locales coincidieron en ambas ejecuciones. Para [la geometría](../core/tribuna.json) se obtuvo `112f30a4fb02835887ad8678f4d38a316c522aeaa06415903ad81881d21effff` y para [la luz](../apps/web/street-sky.bin) de 677.261 bytes, `3f8dc119aadd688424a47bb519ab76e3a3157fbbe4fd60c7b014365b0b5572ec`. Los perfiles de los tres vuelos están en [datos de Las Palmas](palmas.md#acceso-este-del-estadio).
* Las [pruebas de calle](../tests/tribuna.test.ts) comprueban bandas y huecos, separación entre el circuito y la calle, ambos rebajes, las cuatro ruedas de las doce configuraciones, resistencia y agarre en seco y mojado, la malla de los accesos y la cota de la textura. Se ensayaron seis coches con un peatón a 24, 30 y 60 Hz en ambos órdenes de iteración, además del caso en que el turismo se acerca demasiado rápido para que el peatón inicie el cruce.
* `PASS_SWEEP=1 BEND_SWEEP=1 node --import tsx --test tests/overtake.test.ts tests/tamaraceite.test.ts` completó 60 adelantamientos y 120 encuentros de la GC-340. Se combinaron cinco vientos, cuatro estados de agua y semillas 42, 165 y 329. El adelantamiento más lento duró 30,78 s hasta cumplir el objetivo. La mínima separación entre carrocerías fue 1,4069 m. Los mínimos al iniciar la salida y el regreso fueron 30,55 y 42,35 m. La mayor aceleración lateral fue 0,654 m/s². También se ensayaron señales omitidas, tardías o canceladas, un retorno anticipado con reacción de frenado, contacto, salto de posición, exceso de velocidad y salida de calzada.
* `node --import tsx tools/overtake.mjs` en Chrome local completó la demostración y una práctica con pulsos de cruceta, dirección y pedales simulados, sin cambiar la posición del vehículo en el navegador. El informe recogió 227 m en 31 s, 1,43 m de separación mínima y 4 y 3,3 s de aviso. Tras recargar, el informe conservó el mismo texto y repetir con el acelerador a fondo provocó el aviso de exceso de velocidad. Electron en Apple Silicon completó la demostración a 1600 × 900 en calidad alta y volvió al tema sin errores de consola. La prueba usó la compilación local con un perfil temporal.
* En dos encuadres de 1280 × 720 en Chrome se compararon capturas antes y después de activar la malla de luz, con las sombras solares activas, a las 11 del 21 de diciembre simulado. En el rectángulo de pantalla de x 510 a 759 e y 569 a 664, la media ponderada RGB bajó de 65,89 a 57,59 en Fondos del Segura (56546, fracción 0,35) y de 70,38 a 67,42 en Hoya (20021, fracción 0,44). Con la sombra solar anulada en el control final se midieron 73,38 y 75,89. Son valores de pantalla de 0 a 255, sin calibración fotométrica.
* En Chrome local se probaron `node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=16` y la variante `--fondos --night --rain`. El primer ensayo nocturno tomó por error la ruta de Hoya y el siguiente apagó las luces al cambiar la cámara. Corregidas ambas ramas del guion, se recorrieron 16 vistas diurnas, 16 nocturnas y cuatro controles del mismo encuadre de Hoya. En el control se midieron 28,85 con las luces apagadas, 55,53 con cruce, 68,53 con carretera y 69,98 con antiniebla. También se ensayaron 14 encuadres con `--hoya-sur --hour=17`. En las 50 capturas la malla de luz se cargó y ninguna posición inicial estaba bloqueada.

La [publicación anterior de la GC-340](https://github.com/Ale-Newport/JustDrive/actions/runs/51115483226) completó sus dos tareas. Se compararon el HTML y los tres módulos principales publicados con la compilación local. Coincidieron byte a byte. Chrome completó en Pages la demostración sur y la práctica norte, 299 m en 46 s, con 52 cm de margen y 1,5 m de separación. Se volvió a abrir el informe y la repetición detectó el exceso de velocidad.

## Curvas de la GC-340

El 22 de diciembre de 2026 pasaron 286 pruebas de Node y cuatro de Python. TypeScript y Vite completaron la compilación. Se mantiene el aviso por el módulo de vehículos de 600,63 kB. Los [42 recorridos de los municipios](recorridos.md) se repitieron sin recolocaciones.

* Dos ejecuciones de [tamaraceite.py](../geo/tamaraceite.py) produjeron el mismo informe y la misma geometría, SHA-256 `16166be0a6efa1c01726822c6ce9062fb892f2da82503e45d461f3d7604c911b`. Se documentan [medidas y límites](palmas.md#curvas-de-la-gc-340) por separado.
* Las [nueve pruebas](../tests/tamaraceite.test.ts) cubren enlaces en ambos sentidos, cuatro apoyos, continuidad de la inclinación, marcas, muros, la superficie renderizada, el acceso lateral y los motivos de interrupción. Se comparó el área de neumático que pisa grava con la integración de 151 × 151 puntos en seis orientaciones. La primera comprobación del margen oriental cayó en la entrada lateral, donde el borde está abierto. Se desplazó al arcén y se mantuvo la comprobación de la abertura.
* `BEND_SWEEP=1 node --import tsx --test tests/tamaraceite.test.ts` combinó dos sentidos, cinco vientos, cuatro estados de agua y semillas 42, 165 y 329. Terminaron los 120 encuentros. La separación mínima entre carrocerías fue de 1,47 m, el margen mínimo respecto de la pintura de 45 cm y las velocidades de entrada estuvieron entre 20,38 y 21,52 km/h. Un primer ensayo reveló que el turismo se quedaba en punto muerto. Ahora arranca en primera y se comprueba que al cruzarse circule a más de 4,5 m/s.
* En el acceso lateral, la pendiente entre dos muestras de la versión inicial era del 66 %. Se reemplazó esa discontinuidad por una rasante progresiva. En los cuatro recorridos físicos del compacto, la mayor pendiente instantánea entre ejes fue del 19,55 %. Apuntar siempre al centro provocaba roces de la esquina exterior. Con 30 cm de anticipación lateral hacia el interior de los giros completó la subida y la bajada en seco y con 3 mm de agua en 43,65 a 46,57 s sin tocar las paredes. Son pruebas del modelo. No validan el paso de otros vehículos ni la circulación real.
* En Chrome, `node tools/structures.mjs http://127.0.0.1:5173/ --bends --hour=14` recorrió 24 encuadres del tramo y la horquilla. Se corrigieron la entrada en pendiente y la puerta elevada de la plataforma. La variante `--bends --night --rain` recorrió 28 encuadres y permitió detectar y corregir las ópticas apagadas. Se comprobó también la vista desde cabina y la transición entre el valle y el fondo montañoso.
* `BOTH_TOURS=1 node --import tsx tools/bends.mjs` completó las dos demostraciones en Chrome local, una práctica en sentido norte con mando simulado, la recuperación del informe y una repetición fallida por exceso de velocidad con teclado. La práctica registró 299 m en 46 s, entradas a 21,5 y 20,6 km/h, 52 cm de margen y cero faltas. Electron local con calidad alta a 1600 × 900 completó la demostración sur. `node --import tsx tools/motorway.mjs` volvió a completar el ramal y comprobó el historial con el controlador compartido.

La [publicación anterior de la GC-23](https://github.com/Ale-Newport/JustDrive/actions/runs/51108370232) completó la compilación y el despliegue. El HTML y los tres módulos principales coincidieron con los ficheros locales. La prueba pública del ramal terminó en 28 s y 418 m con un intervalo mínimo de 3,3 s. En una prueba local con 2 mm de agua se registraron 29 s y 419 m.

## Autovías y ramal sur

El 22 de diciembre de 2026 pasaron 277 pruebas de Node y cuatro de Python. TypeScript y Vite completaron la compilación. Vite mantiene un aviso por el módulo de vehículos de 600,63 kB antes de comprimir. Los [42 recorridos municipales](recorridos.md) terminaron sin recolocaciones.

* Dos ejecuciones de [ramal.py](../geo/ramal.py) sobre las imágenes verificadas produjeron el mismo informe y la misma geometría con SHA-256 `0f51713e3f4c829e6ab63891f16089035fc2a92c087e84465eb93eb6486b5fa1`. Los residuos se recogen en [Las Palmas](palmas.md#ramal-sur-de-la-gc-23).
* Las [diez pruebas del enlace](../tests/ramal.test.ts) recorren los dos carriles de entrada cada 40 cm y comprueban las uniones, las barreras, el nivel bajo los dos tableros, la lluvia sobre el asfalto, la inclinación, los vértices y el área de pintura. Una primera prueba aplicaba 10 cm en la dirección este incluso en curva. Con el desplazamiento perpendicular a la línea y la huella orientada por su tangente se obtuvo entre 49,73 y 50,22 % de cobertura. El muestreo de los tableros da más de 4,9 m libres en el modelo, sin inferir un gálibo real.
* El compacto y los dos turismos completaron el ejercicio a 120 Hz en seco y con 1, 2 y 3 mm de agua. En el ensayo seco el compacto pasó el final de las líneas convergentes a 71,34 km/h con un mínimo de 3,06 s de intervalo, 44,96 m al precedente y 1,51 m al turismo del carril contiguo. Se ensayaron también las salidas del carril, el retroceso, el exceso de velocidad, llegar despacio, recortar la ruta, seguir demasiado cerca y el contacto.
* En [Chrome local](../tools/motorway.mjs) se completaron tanto la demostración como la práctica con entradas de mando simuladas y liberación del freno con el teclado. El informe de la segunda prueba registró 417 m, 28 s, 71,7 km/h de máxima y 3,3 s de intervalo mínimo, sin faltas. Al recargar se recuperó el mismo informe. Al repetir acelerando sin modular se detectó el exceso de velocidad del primer tramo. La salida de los demás coches depende de cuánto se tarde en soltar el freno.
* Electron ejecutó la compilación local con perfil temporal, calidad alta y ventana de 1600 × 900. En el primer guion se esperaba un mensaje que quedaba oculto por el aviso de otro vehículo. Se repitió detectando el cambio de nombre del ramal a la GC-23. La demostración terminó a los 28 s y regresó al selector sin errores de consola.
* La inspección de la calzada opuesta detectó terreno del tablero atravesando la vía y un hueco visible en el talud. Tras corregir el recorte y la rasante se verificaron con [structures.mjs](../tools/structures.mjs) las 19 vistas diurnas, incluidas las dos elevadas, y 17 muestras nocturnas bajo lluvia, sin bloqueos de edificios en los puntos de cámara. Son comprobaciones puntuales, sin validación física en carretera.

La [publicación inicial del ramal](https://github.com/Ale-Newport/JustDrive/actions/runs/51105874211) completó ambos trabajos. El HTML y los tres módulos JavaScript servidos coincidieron con la compilación local de df4e6d3. En Chrome sobre Pages se alcanzó el objetivo en la demostración y con mando simulado. El informe registró 413 m en 28 s, con un mínimo de 3,3 s y sin faltas. Se recuperó tras recargar y se detectó una aceleración excesiva al repetir.

En una comprobación posterior se observó que, aunque coincidiera el centro del coche, al cambiar de segmento una rueda podía variar hasta 15,6 cm al comenzar el ramal y 24 cm al terminar la curva. Se prolongó el perfil sobre los segmentos adyacentes y se enlazó de forma gradual con el terreno. Se repitió la prueba por eje y lado de las doce carrocerías. En ambos extremos la diferencia quedó por debajo de 0,00000001 m en los puntos muestreados. En el enlace de paso desde la galería fue inferior a 1 cm. Se volvieron a inspeccionar los 19 encuadres con calidad reducida.

La [revisión de las cotas](https://github.com/Ale-Newport/JustDrive/actions/runs/51106800139) volvió a completar integración y publicación. El HTML y los tres módulos principales coincidieron con la compilación local de aa75b15. Se repitieron los 42 recorridos sin recolocaciones. En la web pública el guion esperaba una indicación de velocidad que puede quedar oculta por el aviso del vehículo de la izquierda. Se agotó la espera. Se corrigió el verificador para reconocer ambos mensajes y en la repetición se superó la práctica en 28 s con 413 m y sin faltas.

* El ensayo ampliado `MOTORWAY_SWEEP=1 node --import tsx --test tests/ramal.test.ts` combina cinco opciones de viento, tres semillas y cuatro niveles de agua. Los 60 recorridos del compacto terminaron sin tocar barreras ni vehículos. La velocidad al finalizar la cuña osciló entre 71,06 y 71,58 km/h. El mínimo intervalo al coche precedente fue de 3,04 s y la menor distancia al turismo de la izquierda fue de 1,19 m. El viento solo se aplicó al compacto del jugador.
* En las [pruebas de lluvia](../tests/rainfall.test.ts) se comprobaron las dos direcciones bajo la avenida, la franja abierta entre las losas, 100 posiciones sobre cada tablero, la pendiente, el cambio de cámara y el viento lateral. Con `--ramal --night --rain` se inspeccionaron 23 puntos en Chrome, con 0,3 s de abrigo acumulado en cada uno de los encuadres interiores seleccionados y cero sobre los dos tableros. La duración corresponde al intervalo simulado por el guion en cada posición. Otros 23 puntos con lluvia diurna y viento del oeste mostraron que la zona de abrigo se desplazaba con el viento.

La [publicación anterior de Mandos](https://github.com/Ale-Newport/JustDrive/actions/runs/51099096557) completó compilación y despliegue. El HTML y los tres módulos principales coincidieron byte por byte con la compilación local. Chrome en Pages completó los 14 pasos y recuperó el informe. En una prueba adicional de diez motores térmicos, el cruce, el antiniebla y los limpias redujeron inicialmente el ralentí entre 4,30 y 12,69 rpm. En cinco segundos la diferencia se redujo a menos de 0,15 rpm. Las cifras corresponden al regulador simulado.

## Mandos, alumbrado y niebla

El 22 de diciembre de 2026 se ejecutaron 264 pruebas de Node, cuatro de Python, TypeScript y la compilación Vite. Todas pasaron. El paquete de Three.js y vehículos sigue superando el aviso de 500 kB, con 600,63 kB minificados y 153,07 kB gzip. Se repitieron los [42 recorridos de los municipios](recorridos.md) tras incorporar el par del alternador. Llegaron todos con cero recolocaciones.

* Los [ensayos de electricidad](../tests/electrics.test.ts) cubren balance de corriente y energía, agotamiento, desconexión de luces al arrancar, recarga limitada por régimen, recuperación del ralentí, consumo de tracción en las doce variantes y copia para reintentos. El primer ensayo de arranque detectó que la energía del motor de arranque se calculaba antes de aplicar la caída de tensión por las luces de freno. Se corrigió el circuito en paralelo y se volvió a comprobar la integral de potencia del motor de arranque.
* El ejercicio del [tema 1](../tools/controls.mjs) llegó al final en la demostración y mediante teclado. También se completaron los 14 pasos en una pantalla táctil emulada de 844 × 390 con Chrome. Se comprobaron los cuatro alcances, el aviso por activar el antiniebla antes del cruce, el bloqueo de la transmisión y el informe tras recargar. En el ensayo táctil el coche recorrió 0 m, alcanzó un pico de 204 W y usó 0,44 Wh. Sigue pendiente un móvil físico.
* En la [prueba del búfer de niebla](../tools/mist.mjs) se corrigió una declaración de densidad que impedía compilar el sombreador. En Hoya, a 75 m y calidad alta, las medias del canal de dispersión de los faros fueron 0 apagados, 0,01138 con cruce, 0,03073 con largas y 0,01631 con antiniebla. Son valores lineales internos. La cámara trasera no recibió contribución de los faros, la cabina sí y ninguna muestra a profundidad inferior a 1,1 m recibió luz de ese canal. La prueba incluye calidad media a 40 y 180 m y la ruta básica a 120 m.
* Se regeneraron las [filas de Siete Palmas](palmas.md#estación-y-aparcamiento-de-hoya-de-la-gallina) y el [alumbrado de Hoya](palmas.md#eje-de-hoya-e-iluminación). Se verificaron los quince centros de línea en el material de contacto, los siete coches centrados, las 21 posiciones de las ópticas y los márgenes a troncos. El ensayo de Chrome recorrió 17 vistas de la estación y 18 de la serie nocturna, sin errores de WebGL.
* En el Apple M2 Max, Electron local a 1920 × 1080 con calidad alta, tráfico alto, 22 h, niebla de 75 m y antiniebla activo, dos muestras consecutivas de seis segundos dieron 88,98 FPS en exterior y 92,42 FPS en cabina. Los percentiles 95 fueron 17,1 y 18,1 ms. El coche se dejó rodar tras alcanzar 38 km/h. En otra sesión entre 11 y 32 km/h se observaron 104,3 ms de máximo en los primeros 60 fotogramas. En las 18 transiciones posteriores entre las nueve vistas no hubo nuevos enlaces de programas y el máximo fue 26 ms. Son mediciones puntuales en este equipo.
* Se grabó la demostración de mandos desde Electron local. FFprobe identificó H.264, 1600 × 900, 685 fotogramas y 22,83 s. FFmpeg decodificó todo el vídeo sin errores. Se conserva localmente en release/Mandos-Hoya.mp4.

Para reproducir con los datos preparados y el servidor local de Vite en el puerto 5173, ejecuta desde la raíz los siguientes comandos. La grabación necesita una ruta de salida libre y FFmpeg.

```sh
.venv/bin/python geo/forecourt.py
.venv/bin/python geo/hoya_axis.py
npm test
.venv/bin/python -m unittest discover geo
npm run build
node tools/municipalities.mjs
node tools/mist.mjs
node --import tsx tools/controls.mjs
node --import tsx tools/controls.mjs http://127.0.0.1:5173/ --touch
node tools/structures.mjs http://127.0.0.1:5173/ --forecourt --hour=11
node tools/structures.mjs http://127.0.0.1:5173/ --night --hoya-sur
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --mist
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --mist --cameras --moving
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --controls
```

La [publicación anterior 587a4fc](https://github.com/Ale-Newport/JustDrive/actions/runs/51092363414) pasó las pruebas y el despliegue. El HTML y los tres módulos coincidieron byte por byte con la compilación local. En Chrome público pasaron la demostración del tema 3, el ejercicio con teclado, la recuperación del informe y el intento de arrancar sin revisar los espejos. En Chrome local se probaron los tres contactos táctiles simultáneos de freno, freno de mano y P en 844 × 390. El vídeo local de preparación se decodificó completo, con 568 fotogramas a 1600 × 900 y 18,93 s.

## Preparación en Siete Palmas y cámaras en Hoya

El 22 de diciembre de 2026 pasaron 258 pruebas de Node, cuatro de Python, TypeScript y Vite. Sigue el aviso de tamaño de Three.js y vehículos, 600,31 kB minificados y 152,92 kB en gzip. Los [42 recorridos municipales](recorridos.md) llegaron a destino sin reposiciones. Los dos generadores geográficos pasaron Ruff. Se volvieron a procesar las ortofotos locales verificadas y se contrastaron los [extremos de las plazas](palmas.md#estación-y-aparcamiento-de-hoya-de-la-gallina) y el paso peatonal.

### Pruebas de conducción y visualización

* [Preparación](../tests/preparation.test.ts) se completó en seco y mojado con cuatro cadencias simuladas de cámara, incluida una espera inicial de 30 s. Con muestras cada 100 ms, el compacto avanzó 2,03 m y dejó 35,1 cm de margen lateral. La velocidad máxima fue 1,34 km/h. También se ensayaron ocho errores y pulsaciones de observación demasiado breves.
* En [320 salidas](../tests/converter-assist.test.ts) de los cinco automáticos térmicos, el aumento del pedal de 0 a 40 % en ocho niveles elevó la velocidad al cabo de uno y tres segundos. Se probaron D y R, suelo plano y subida del 5 %, seco y mojado. Se comprobó el agotamiento y la recuperación del servofreno en los diez térmicos y la independencia de los dos eléctricos.
* En la prueba numérica a 50 km/h, en neutro con el motor apagado, firme plano y demanda de pedal del 60 %, el compacto se detuvo en 17,74, 23,56, 35,32 y 58,28 m tras cero, una, dos y tres carreras completas previas. Son resultados del modelo y no predicciones para un coche real.
* Las [pruebas de contacto](../tests/lane-detail.test.ts) recorrieron los siete extremos de la retícula, el centro de cada trazo, las cuatro ruedas de las doce configuraciones en hormigón seco y mojado, la unión entre los segmentos de Hoya y ambos rebajes. Se repitieron 45.756 proyecciones de los espejos en Three.js y 25 incorporaciones en Hoya con distintas esperas y niveles de lluvia. No hubo contactos.
* Chrome local completó el tema 3 con la demostración y con teclado. Se observaron cinco encuadres, 1,9 m de avance y 35 cm de margen. Al recargar se recuperó el mismo informe. Al repetir sin visitar los espejos se registró el fallo. Se probó también el paso peatonal con parada a 3,2 m de la línea, espera de 9,7 s y segundo intento rebasando la línea.
* En Chrome se congeló la escena, se trasladó la cámara, se volvió a la conducción y se aceleró. En la práctica de examen se probaron C, 9 y 0 con la vista restringida. Se reprodujo una salida sin cinturón y se recuperó el informe tras recargar. Fue una sesión corta, sin completar la ruta de cinco minutos.
* Electron local en un Mac M2 Max, a 1.920 × 1.080, con lluvia, calidad alta y vehículo parado, tardó 4,59 s en preparar la escena. Tras 60 fotogramas iniciales se dieron dos vueltas a las nueve vistas. En 540 fotogramas no hubo enlaces nuevos de programas ni intervalos superiores a 50 ms. El máximo redondeado fue 30 ms. Esta muestra no cubre otras GPU ni circulación prolongada.
* Se había probado también la incorporación en Hoya en la [web publicada anterior](https://github.com/Ale-Newport/JustDrive/actions/runs/51085410116), incluida la recarga de la sesión.

### Reproducción local

Con dependencias, mapa y fuentes locales según [ingeniería](ingenieria.md), ejecutar desde la raíz. Los ensayos de navegador usan Chrome y el servidor de desarrollo abierto en otra terminal.

```sh
.venv/bin/python geo/forecourt.py
.venv/bin/python geo/hoya_crossing.py
npm test
.venv/bin/python -m unittest discover geo
MIRROR_SWEEP=1 node --import tsx --test tests/fitting.test.ts
node tools/municipalities.mjs
npm run build
node --import tsx tools/preflight.mjs http://127.0.0.1:5173/
node tools/cameras.mjs http://127.0.0.1:5173/
node tools/journey.mjs http://127.0.0.1:5173/
node tools/crossing.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --cameras
```

## Incorporación y bordillos en Hoya y Siete Palmas

El 22 de diciembre de 2026 se ejecutaron 245 pruebas de Node, cuatro de Python, TypeScript y Vite. El módulo de Three.js y vehículos mantiene el aviso de tamaño con 595,94 kB minificado y 151,02 kB en gzip. Los dos análisis de bordes regeneraron los mismos JSON al repetirlos. Ruff pasó en ambos scripts. Se completaron los [42 recorridos municipales](recorridos.md) sin recolocaciones.

### Medidas de conducción

En [Hoya](../tests/merge.test.ts) se integraron ambos turismos a 120 Hz durante 26 s. El margen al eje se mide desde la esquina más próxima de cualquiera de los dos coches. El tiempo de finalización comienza al abrirse el ejercicio. El primer turismo también sale desde una plaza y deja un mínimo de 26 cm a los coches estacionados. No hubo contactos con ellos, entre vehículos ni con el bordillo.

| Condición | Fin del ejercicio | Separación al salir | Mínimo al coche de delante | Margen al eje | Velocidad máxima del alumno |
|---|---:|---:|---:|---:|---:|
| Seco | 23,18 s | 12,98 m | 31,7 cm | 15,1 cm | 7,26 km/h |
| Mojado | 23,28 s | 12,95 m | 30,8 cm | 16,1 cm | 7,27 km/h |
| Acumulación de 1 a 3 mm | 23,29 s | 12,94 a 12,95 m | 30,8 cm | 16,1 cm | 7,27 km/h |

* Se probaron salidas anticipadas, señal tardía, cancelación prematura, contacto, velocidad excesiva, distancia insuficiente e invasión del carril contrario. También se comprobó el giro independiente de las ruedas en la reproducción y el apoyo en la pendiente.
* En [Siete Palmas](../tests/mall.test.ts) se muestrearon los límites de los 91 trazos longitudinales para las doce carrocerías, con dirección girada sobre firme mojado. Se comprobó el recorte sobre las 77 franjas del ajuste inicial de los ocho pasos con cuatro rumbos. En los cuatro tramos se probaron ambos bordillos a un milímetro de cada lado del umbral calculado.
* En la [prueba de dirección](../tests/steering.test.ts) en parado se aplicó de golpe el 30 % del recorrido en modo directo. La estimación inicial del compacto antes de asistencia fue de −36,29 N·m en seco y −22,82 N·m en mojado. Son resultados del modelo, sin medición física. Se verificaron la inversión, la relajación, el límite de adherencia y la inmovilidad en los doce coches.

### Escenas y rendimiento

En Chrome local, la demostración terminó en seco. Se condujo bajo lluvia con un mando virtual que reproduce entradas de conducción y con pulsaciones de teclado para freno de mano e intermitente. El informe marcó 7,3 km/h de máxima, 13 m al salir y 31 cm de margen mínimo. Se recuperó tras recargar, se repitió la salida y se comprobó el aviso por arrancar antes de tiempo. También pasaron la práctica de marcha atrás en línea, el ajuste de los espejos y el barrido geométrico ampliado de 45.756 encuadres.

Se revisaron 14 vistas de Hoya bajo lluvia y 17 posiciones del recorrido comercial de día y de noche, sin solapes detectados de la salida ni del estacionamiento con edificios. La primera combinación de recorrido comercial y control nocturno no incluyó los fotogramas de referencia y falló con lecturas vacías. Se corrigió el comprobador para añadir las cuatro tomas de Hoya y usar las 22 h por defecto en modo nocturno. En la repetición con lluvia, el recorte de calzada de 180 × 98 píxeles dio 39,49 con luces apagadas, 61,94 con cruce, 73,79 con carretera y 75,72 con antiniebla en la escala de pantalla. No son lux.

En Electron local en el M2 Max, a 1920 × 1080 y calidad alta, se arrancó en Pintor Felo Monzón con tráfico denso, viento y lluvia. Se alcanzaron 28 km/h y después se frenó hasta parar. Con el coche detenido, seis segundos por vista dieron 69,66 FPS en exterior y 71,76 en cabina con limpiaparabrisas. El percentil 95 fue de 25 ms en ambas cámaras. Ningún intervalo superó 50 ms. Quedan por medir sesiones largas, movimiento continuo y otros equipos.

Se verificaron además los ejercicios de espejos y cambio de carril sobre la revisión web anterior tras [su publicación](https://github.com/Ale-Newport/JustDrive/actions/runs/51078613722).

### Repetición local

Los scripts geográficos usan los ficheros ya descargados de `geo/north.json`. Las pruebas de navegador requieren el servidor local de desarrollo.

```sh
.venv/bin/python geo/park_edge.py
.venv/bin/python geo/mall_edge.py
npm test
.venv/bin/python -m unittest discover geo
npm run build
MIRROR_SWEEP=1 node --import tsx --test tests/fitting.test.ts
node tools/municipalities.mjs
node --import tsx tools/merge.mjs http://127.0.0.1:5173/
node tools/parking.mjs http://127.0.0.1:5173/
node tools/fitting.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=22 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --mall --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --mall --rain --night
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --mall
```

## Aparcamiento y adherencia en Fondos y Hoya

El 22 de diciembre de 2026 pasaron 235 pruebas de Node, cuatro de Python, TypeScript y Vite. Permanece el aviso de tamaño del módulo de vehículos y Three.js, 595,78 kB minificado y 150,93 kB en gzip. La segunda ejecución de [la extracción](../geo/segura.py) produjo el mismo JSON byte a byte. El [recorte de 274,94 m](palmas.md#fondos-del-segura) se interpreta a partir de vuelos históricos. Queda pendiente su comprobación en calle.

### Geometría y física

* Se comprobó el punto inicial de cada marca de la escena al alternar calle, circuito y calle. Las cuatro esquinas de los 57 coches quedan dentro de las bandas de aparcamiento. Se comprobaron las parejas de carrocerías y el paso por el centro del carril de los 12 vehículos. Se verificaron las 45 partes, los cuatro huecos de cubierta y su coincidencia con las plantas bajas. La malla de fondo conserva el área recortada con tolerancia de 0,24 m² por el almacenamiento en coma flotante.
* En la calle se simularon seis coches seguidos que se detienen ante un vehículo, esperan y reanudan la marcha. Pasaron los dos órdenes de actualización a 24, 30 y 60 Hz sin contacto ni entrada en las plazas oblicuas. En el circuito de dos carriles, 96 escenarios con tres agentes produjeron 288 adelantamientos con retorno y cero contactos.
* Se comprobó el recorte de la superficie de contacto sobre marcas coincidentes, cruces, extremos, giros y óvalos. En 211 posiciones separadas 1 mm por cada uno de los doce coches, el incremento de agarre mojado por paso fue menor de 0,001 al salir de una raya. Se ensayaron los dos estados del firme en las cuatro ruedas, el ángulo de giro, 63 trazos del eje y 210 del entorno del parque. Se repitieron los 288 ensayos de volante virtual y los [42 recorridos municipales](recorridos.md) sin recolocaciones.

### Chrome

El comprobador de escenas aisladas usaba el tamaño predeterminado del lienzo tras el cambio del ajuste de cabina. Se corrigió su hoja de estilo y se añadió una comprobación de las dimensiones y la relación de aspecto. Las pruebas siguientes se hicieron a 1280 × 720 con calidad alta.

* Se verificaron once vistas en seco y once con lluvia en Fondos y catorce en cada configuración en Hoya. Las 50 posiciones dieron paso libre y cero coches estacionados bloqueados. Se inspeccionaron los reflejos en los portales, la perspectiva de los interiores, las plazas y los patios. Tras retocar el procesado HDR se repitieron las 22 de Fondos y las 14 nocturnas de Hoya.
* El filtrado de altas luces conserva la relación de los tres canales al comprimir el brillo. En una comparación de la vista de cabina de Hoya en el segmento −20021, fracción 0,738, con 2 mm y luz de cruce, se analizó el rectángulo de 72 × 47 píxeles desde (705, 298). En la trasera del vehículo turquesa pasaron de 795 a 22 los píxeles con algún canal saturado a 255. La media ponderada de todo el fotograma pasó de 30,00 a 29,75 sobre 255.
* Se ejecutaron 15 vistas nocturnas adicionales con lluvia. En el recorte de carretera a la altura de la fracción 0,86, el promedio ponderado de RGB dio 38,37 con las luces apagadas, 59,62 con cruce, 70,72 con largas y 72,05 con antiniebla. Son valores de pantalla de una escena sintética y carecen de calibración fotométrica.

![Conducción nocturna con lluvia en Hoya del Enamorado](media/hoya-noche-lluvia.jpg)

En sesiones interactivas locales se probaron la cabina, el agua, el Arena y el cambio en circuito antes del último ajuste de reflejos y altas luces. El guion de cambio completó la práctica en lluvia a 24 km/h con 2,3 s de aviso, 22,2 m de separación y cero faltas. Se comprobaron la recarga, el error de carril ocupado y la repetición del circuito libre con tráfico. La sesión de Hoya alcanzó 1,84 mm, 2,7 % de sustentación y 10,5 N de resistencia máxima. El intento de salir en el Arena sin activar luces ni escobillas se interrumpió a 11 km/h.

### Reproducción local

Con los datos indicados en [Las Palmas](palmas.md#fondos-del-segura) y el servidor de desarrollo en el puerto 5173 se ejecutaron estas pruebas.

```sh
.venv/bin/python geo/segura.py
node --import tsx --test tests/segura.test.ts tests/fondos.test.ts
node --import tsx tools/passing.mjs
node --import tsx tools/wheel-sweep.mjs
node tools/municipalities.mjs
node tools/fitting.mjs http://127.0.0.1:5173/
node tools/water.mjs http://127.0.0.1:5173/
node --import tsx tools/change.mjs http://127.0.0.1:5173/
node --import tsx tools/rain.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=14
node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=20 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=22 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --night --hour=22 --rain
```

## Óptica de cabina y dirección directa

El 22 de diciembre de 2026 terminaron 227 pruebas de Node, cuatro de Python, TypeScript y Vite. El módulo del coche sigue dando el aviso de tamaño con 595,78 kB minificado y 150,93 kB en gzip.

Las [pruebas geométricas](../tests/fitting.test.ts) combinaron 12 carrocerías, nueve alturas y siete posiciones longitudinales del asiento. Se pudieron ajustar los 2.268 encuadres con los mandos enteros de la práctica. Las coordenadas calculadas coincidieron con la proyección de las cámaras de Three.js en CPU, incluida la inversión horizontal. La comprobación ampliada recorrió también todos los pasos de 1 cm en las dos dimensiones del asiento. Las 45.756 proyecciones pasaron las mismas comprobaciones. Se lanzaron rayos contra las mallas. En los doce coches el rayo central corta el cristal del turismo aparcado a menos de 0,01 mm del punto elegido en el modelo. Las carrocerías del jugador y del turismo trasero dejan libres los rayos hacia las referencias de los dos conos. También se ensayaron los topes de asiento frente a los pilares, la inclinación de la carrocería, el desplazamiento de cabeza, los avances y retrocesos de la lección y la demostración reproducida con saltos. La tolerancia numérica del cálculo es ajena a la precisión de las medidas en la calle.

En las [pruebas de dirección](../tests/steering.test.ts) se usaron señales sintéticas. Se ensayaron topes asimétricos, inversión, pérdida del dispositivo, retorno al centro, intervención del teclado, simetría de las fuerzas y los 12 coches con recorridos de 180, 540, 900 y 1.440 grados. En el compacto sobre plano, con entrada equivalente a 30° en un volante de 900° y velocidad inicial de 16 m/s, tras un segundo se obtuvieron 30° en directo y 7,50° con la ayuda de velocidad.

El [barrido por las dos calles](../tools/wheel-sweep.mjs) ejecutó 288 pruebas de dos segundos en las superficies simuladas de Hoya del Enamorado y Fondos del Segura. Se usaron 12 coches en punto muerto con motor apagado, un volante virtual de 900°, velocidades iniciales de 20, 30 y 40 km/h, los dos sentidos iniciales del giro y dos estados de la calzada. Se aplicó un ciclo sinusoidal completo de ±18° en cada pasada a 120 Hz. Coincidieron los 69.120 ángulos pedidos con los del modelo dentro de 10⁻⁸ grados. Se comprobó el presupuesto de adherencia en cada rueda. La tabla incluye los máximos absolutos de cada grupo de 72 pasadas. La desviación se mide desde la recta tangente a la posición inicial, sin corrección de trayectoria.

| Calle | Firme | Par antes de asistencia (N·m) | Aceleración lateral (m/s²) | Guiñada (rad/s) | Desviación (m) |
|---|---|---:|---:|---:|---:|
| Hoya del Enamorado | Seco | 5,74 | 1,10 | 0,104 | 0,746 |
| Hoya del Enamorado | Lluvia, hasta 2 mm | 5,60 | 1,10 | 0,104 | 0,744 |
| Fondos del Segura | Seco | 5,70 | 1,13 | 0,105 | 0,770 |
| Fondos del Segura | Lluvia, hasta 2 mm | 5,57 | 1,12 | 0,105 | 0,768 |

En 756 sesiones del núcleo se siguieron las pistas de la lección en pasos de un grado desde la posición inicial de los espejos. Los doce coches completaron las tres referencias en las 63 posiciones de asiento de la prueba básica. Hubo 62.600 correcciones en total y un máximo de 52 en un espejo.

Se comprobó la secuencia de ajustes del guion en el núcleo y se compararon byte a byte el HTML y los módulos de entrada, conducción y vehículos servidos por HTTP en el puerto local 5190 con los de `dist`. Los cuatro coincidieron. Se completó después la [prueba de interfaz](../tools/fitting.mjs) en Chrome tras corregir una carrera del comprobador. Ahora espera a que IndexedDB llene la lista antes de contar las sesiones. Pasaron el ajuste de los tres espejos, la desalineación intencionada del derecho, la vista a 390 × 844, el informe, la repetición, la cancelación, la demostración y los nueve valores guardados tras recargar. Falta contraste en pista y con volante físico.

```sh
node --import tsx --test tests/fitting.test.ts tests/steering.test.ts
MIRROR_SWEEP=1 node --import tsx --test tests/fitting.test.ts
node --import tsx tools/wheel-sweep.mjs
```

## Lluvia y viviendas de Hoya

El 22 de diciembre de 2026 pasaron 215 pruebas de Node, cuatro de Python, TypeScript y Vite. Permanece el aviso de tamaño del módulo del coche, 595,79 kB minificado y 150,93 kB con gzip. La revisión de [Arranque publicada anteriormente](https://github.com/Ale-Newport/JustDrive/actions/runs/51060166513) se había verificado en Pages por comparación del HTML y tres módulos, y con el ejercicio de teclado en Chrome.

### Frenada y carga en cada contacto

El [estudio de presión bajo el neumático en firme mojado](https://link.springer.com/article/10.1007/s41104-020-00056-z) motivó distinguir la profundidad y la velocidad. Los coeficientes del [modelo](ingenieria.md) son propios. Los resultados siguientes proceden del simulador y carecen de validación experimental en pista.

Se hicieron [240 paradas](../tests/water.test.ts) en asfalto horizontal a 120 Hz, con 12 vehículos, cuatro velocidades y cinco condiciones. Se parte de la misma posición y orientación, motor desconectado, punto muerto, freno a fondo y sin tiempo de reacción. Se termina por debajo de 0,03 m/s. La lámina cambia con la posición de cada rueda. La tabla da los metros recorridos por el compacto escuela, con máximos de profundidad configurados para las tres últimas columnas.

| Velocidad inicial | Seco | Mojado | Hasta 1 mm | Hasta 2 mm | Hasta 3 mm |
|---|---:|---:|---:|---:|---:|
| 30 km/h | 4,08 | 5,80 | 5,87 | 5,91 | 5,94 |
| 50 km/h | 10,97 | 15,97 | 16,46 | 16,73 | 16,90 |
| 90 km/h | 34,57 | 51,10 | 56,37 | 59,25 | 60,91 |
| 120 km/h | 60,58 | 89,88 | 106,69 | 115,31 | 120,58 |

Se comprobó el presupuesto combinado de fuerzas en cada paso, el cambio de sentido de la guiñada en marcha atrás con agua a un lado, la recuperación de una instantánea, la reducción de exposición en la GC-23 y la ausencia de sustentación sin velocidad o sin carga. Se repitieron los [42 recorridos a los 21 municipios](recorridos.md) en seco y con el mojado de referencia, sin acumulación añadida ni recolocaciones. Cambiaron ligeramente los máximos de seguimiento de cuatro rutas.

### Inspección y conducción

* Se regeneró [la geometría](palmas.md#viviendas-frente-al-parque-juan-pablo-ii) con el mismo SHA-256. Se verificaron las áreas trianguladas de nueve partes y se colocó cada rueda sobre cada uno de los 210 segmentos de pintura en ambos sentidos, 1.680 muestras.
* Chrome generó 14 vistas en cada configuración, con calidad alta en seco a las 15 h y con agua a las 22 h y baja con agua a las 11 h. Las 42 posiciones quedaron libres de obstáculos. La prueba de calidad baja distinguió la descarga del instituto en las dos vistas del norte que quedan a dos sectores de distancia. La iluminación HDR estaba disponible en las vistas de lluvia de calidad alta. También se ensayó la máscara de gotas sin HDR.
* En [Chrome con teclado](../tools/water.mjs) se seleccionaron 2 mm y se comprobó la persistencia tras recargar, el cambio de cámara, la activación y la parada de las escobillas, la telemetría y la recuperación del informe tras seleccionar tiempo seco. En una pasada se alcanzaron 22,7 km/h, 1,84 mm en una rueda, 2,0 % de sustentación y 8,4 N de resistencia total. Los tiempos de pulsación dependen del equipo.
* En la [lección del Arena](../tools/rain.mjs) terminaron tanto la demostración como la práctica de Chrome, con un margen de 3 m y 10,8 s de espera en la segunda. El comprobador exigía decimales incluso para valores enteros. Se corrigió y se verificó contra el informe capturado, decimales y valores fuera de rango. Tras el vencimiento inicial del control de permisos, se volvió a ejecutar el guion completo en la revisión de Fondos. Pasó también el intento sin luces ni limpiaparabrisas tras repetir.
* Edge 159.0.4402.72, Firefox 162.0.1 y WebKit 27.2 en macOS, automatizados con Playwright, mostraron 2,7 mm al arrancar en el escenario de hasta 3 mm. Los tres alcanzaron 19 km/h y abrieron el informe. No se ha probado Safari físico en este ensayo.
* En Electron local del M2 Max, con calidad alta, 2 mm y las escobillas activas, se probaron 16 cambios de cámara parado y otros 16 entre 15 y 30 km/h. Después de 60 cuadros iniciales se midieron 30 por cambio. En parado la preparación duró 3,01 s y el peor cuadro tardó 23 ms. En movimiento el peor tardó 20 ms. No hubo enlaces de programas nuevos ni intervalos de más de 50 ms en esas muestras. No son mediciones de una sesión larga.
* En la grabación local con Electron, 3 mm y tráfico desactivado se alcanzaron 36 km/h en Hoya, se cambió a la cabina y se frenó hasta detenerse. Se revisaron fotogramas del recorrido y se decodificó entero el vídeo H.264 sin audio de 1600 × 900 y 12,73 s. El archivo local no forma parte de la distribución pública.

```sh
.venv/bin/python geo/homes.py
node --import tsx --test tests/water.test.ts
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=22 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=11 --rain --low
node tools/water.mjs http://127.0.0.1:5173/
node tools/browsers.mjs http://127.0.0.1:5173/ --water
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --water --cameras
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --water --cameras --moving
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --water
```

## Arranque en Hoya y calzadas comerciales

El 22 de diciembre de 2026 pasaron 208 pruebas de Node, cuatro de Python, TypeScript y Vite. Sigue el aviso de tamaño del módulo del coche, 595,79 kB minificado y 150,91 kB con gzip. Los [42 recorridos municipales](recorridos.md) terminaron sin recolocaciones. Se mantuvieron las sumas de 621,86 km en seco y 621,85 km en mojado. Cambió ligeramente el máximo de seguimiento de Ingenio y Telde.

### Arranque

El [arrancador](../core/starter.ts) toma como referencia funcional la [descripción de HELLA](https://www.hella.com/techworld/mx/informacion-tecnica/electricos-y-electronica-del-automovil/sistema-de-arranque-y-carga/revision-del-motor-de-arranque/). Se simulan el acoplamiento, el giro eléctrico y el desacoplamiento al iniciar la combustión. Se usa una máquina de corriente continua equivalente referida al cigüeñal. La fuerza contraelectromotriz aumenta con el giro, disminuyendo la corriente. La inercia se toma del modelo de conducción y la resistencia periódica se calcula a partir de las vueltas acumuladas.

Son decisiones de simulación los 55 Ah, la resistencia interna inicial de 8 mΩ, el tiempo de acoplamiento, el rizado de compresión, los umbrales de 1,68 vueltas y 195 rpm y la recarga simplificada. Se integra la energía en bornes durante el giro eléctrico. Se mide el tiempo desde el contacto hasta la entrega al modelo de ralentí. La simulación omite los accesorios, la química de la batería, los cilindros individuales y el desgaste del arrancador. El sonido usa síntesis local. No se midió su semejanza acústica.

| Ensayo | Resultado |
|---|---|
| Diez térmicos en frío en el modelo, a 20 °C | Entre 667 y 1.008 ms hasta entregar el control al ralentí. Los diez se estabilizaron cerca de 850 rpm. |
| Dos eléctricos | Conexión sin giro del arrancador ni gasto en este componente. |
| Cinco manuales en la salida de Hoya | Diez salidas de 4 m sin acelerar, cinco en seco y cinco en mojado. |
| Compacto manual con teclado en Chrome | 717 ms, mínimo de 9,7 V, máximo de 373 A, 752 J, 0,6 s de ralentí estable y 4 m. |

Las [pruebas](../tests/start.test.ts) comprueban corriente, energía, caída de tensión, interrupción del giro, falta de combustible, bloqueo con marcha engranada, reanudación a mitad del giro y errores de procedimiento. En [Chrome](../tools/start.mjs) se completaron la demostración y el ejercicio con teclado, se recuperó el mismo informe después de recargar y se rechazó un intento en primera. En Edge 159, Firefox 162 y WebKit 27.2 se inició conducción en Hoya, se alcanzaron 30, 30 y 28 km/h respectivamente y se generaron los informes. La grabación de la demostración en Electron produjo un MP4 H.264 local de 12,73 s a 1600 × 900 sin audio. Se verificó con ffprobe y decodificación completa con ffmpeg.

### Avenida Pintor Felo Monzón

La regeneración del [ajuste de las calzadas y la cubierta](palmas.md#carriles-y-cubierta-frente-al-centro-comercial) repitió las huellas SHA-256 de los dos JSON. Se comprobó el contacto en tres puntos de cada uno de los 84 trazos y las siete marcas laterales, así como los huecos entre trazos. Las doce carrocerías recorrieron por muestreo de posición cada metro de los cinco segmentos sin contacto con los 42 coches estacionados ni con el bordillo. Esta prueba geométrica no comprueba el comportamiento de conductores en movimiento. Se revisó la separación entre las seis pistas y la geometría de cubierta en los dos niveles de detalle.

En Chrome se generaron 17 vistas por configuración, incluida una de control en la GC-60. Se usó calidad alta a las 15 h y a las 22 h con lluvia, y baja a las 11 h. Las posiciones de cámara y los coches estacionados próximos quedaron libres de huellas bloqueantes. Se comprobaron la carga y retirada del grupo comercial y del vidrio de las pistas. Las carrocerías recibieron un paragolpes trasero continuo, pilotos laterales y juntas que siguen el perfil de las puertas. Se verificaron posiciones y normales finitas para los doce vehículos en las variantes de tráfico y conducción.

En Electron local en un M2 Max, calidad alta y lluvia en la salida del centro, la preparación tardó 10,88 s. Con el freno pisado, tras 60 cuadros iniciales se recorrieron dos veces las ocho vistas. Hubo cero enlaces nuevos de programas gráficos y cero intervalos por encima de 50 ms en esos 480 cuadros. El mayor intervalo fue de 32 ms. Es una medición puntual en este equipo.

```sh
.venv/bin/python geo/commercial.py
node --import tsx --test tests/start.test.ts tests/mall.test.ts tests/vehicle-mesh.test.ts
node --import tsx tools/start.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --mall --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --mall --hour=22 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --mall --low --hour=11
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --mall --cameras
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --start
```

## Marchas y pabellón en Hoya del Enamorado

El 22 de diciembre de 2026 se ejecutaron 199 pruebas de Node, cuatro de Python y la compilación TypeScript y Vite. Pasaron todas. Vite mantiene el aviso por el módulo del coche de 594,72 kB minificado, 150,33 kB con gzip. La regeneración del plano produjo el mismo SHA-256. En los [42 recorridos municipales](recorridos.md) el automático completó 621,86 km en seco y 621,85 km en mojado sin recolocaciones.

### Cambio manual

[El modelo](../core/synchronizer.ts) separa las revoluciones del motor, el eje primario y el régimen que impone el diferencial con la nueva relación. El [principio de sincronización por fricción](https://www.mdpi.com/2076-3417/9/17/3622) se aproxima con una inercia de 0,012 kg·m² y un par límite de 11,4 N·m referidos al primario. Son parámetros de simulación. A más de 0,4 m/s, al seleccionar una marcha hacia delante, el cono corrige la diferencia de giro antes de transmitir el par del embrague. La reacción llega a las ruedas motrices. La palanca se mantiene en el recorrido central si la sincronización necesita más tiempo. El selector rechaza reducciones que exigirían superar 6.600 rpm.

El modelo toma la velocidad de salida como constante durante cada paso de 1/120 s y recorta el último intervalo de contacto. Con salida fija, la integral de calor debe dar la mitad de la inercia por el cuadrado de la diferencia inicial de velocidad angular. Se comprobaron seis saltos de régimen en ambos sentidos, el signo del impulso, la desconexión del disco y la independencia de los datos al repetir una incidencia. En punto muerto el arrastre y el acoplamiento al motor son aproximados. Faltan medidas de cada caja real, fuerza en la palanca, holguras y calibración del desgaste.

| Compacto manual en Hoya | Subida a segunda | Reducción | Recorrido | Velocidad máxima | Tiempo de cono | Calor del cono |
|---|---:|---:|---:|---:|---:|---:|
| Demostración en el núcleo en seco | 23,35 km/h | 17,37 km/h | 42,10 m | 24,73 km/h | 235 ms | 155 J |
| Práctica con teclado en Chrome | 21 km/h | 19 km/h | 36,8 m | 26,1 km/h | 229 ms | 145 J |

[Los cinco manuales](../tests/gears.test.ts) completaron la demostración tanto en seco como en mojado. Se rechazaron el inicio en segunda, saltarse los cuatro metros de segunda, reducir fuera de la ventana, el contacto, el calado, la salida de carril y el exceso de velocidad. En Chrome se usó el teclado con reloj de prueba. Se comprobó el resultado, se recargó la página, se recuperó el mismo informe y se repitió el ejercicio adelantando el cambio para comprobar el aviso. También se repitió la salida al ralentí del tema 5 con y sin aceleración. El vídeo local de Marchas se capturó en Electron, en H.264 sin audio a 1600 × 900. Se comprobaron los 454 cuadros y 15,13 s con ffprobe y una decodificación completa con ffmpeg.

### Recinto y contacto con el firme

Se comprobaron [las seis huellas y el paso por el acceso](../tests/hoya-sur.test.ts), los dos niveles de detalle, las cumbreras, las veinte bandas del pabellón y los 170 resaltos del [instituto](palmas.md#hoya-del-enamorado-frente-al-ies-los-tarahales). Diez vistas de Chrome a las 15 h y las mismas diez con lluvia a las 22 h cargaron la geometría. La comprobación de bloqueo por edificios quedó libre en las posiciones de observación y los vehículos estacionados que entraron en la muestra.

La [oclusión bajo el vehículo](../apps/web/contact-shade.ts) combina la silueta de los bajos con cuatro zonas más oscuras a la altura de los neumáticos. La intensidad de cada apoyo del coche del usuario disminuye al separarse la rueda del firme. La malla se adapta al perfil del tramo y los reductores aunque se incline la carrocería. Se verificaron los vértices para las doce carrocerías y la guagua en cuatro tramos, incluido el nivel inferior de la GC-23. La separación gráfica de 48 mm evita que el asfalto y la pintura tapen la sombra. No modifica la distancia física al suelo. También se ejecutaron las 14 vistas de la prueba de guaguas.

En Electron con calidad alta, lluvia y el vehículo detenido, 16 cambios de cámara registraron un intervalo máximo de 39 ms y dos enlaces de programa gráfico. Al ocaso con lluvia se registraron 43 ms y un enlace en otras 16 transiciones. No se superaron los 50 ms en esas muestras. La espera hasta el primer cuadro de prueba fue de 7,15 y 3,12 s respectivamente, con otras pruebas locales en ejecución. Queda pendiente repetir con caché fría sin carga externa. Edge, Firefox y WebKit cargaron el mapa, iniciaron una sesión en Hoya y generaron el informe.

En una repetición instrumentada se identificaron dos variantes tardías de profundidad y color que comparten los peatones y ciclistas. El primer peatón del grupo se prepara ahora con cero instancias visibles mientras se carga la calle. Conserva los mismos materiales cuando comienza a caminar. Con este cambio se registraron cero enlaces adicionales en 16 transiciones con lluvia y otras 16 al ocaso con lluvia. Los máximos fueron 25 y 39 ms respectivamente y las esperas iniciales de 3,29 y 3,23 s. Son muestras locales en un M2 Max. Las esperas de carga no se midieron en condiciones controladas.

Con el servidor de desarrollo abierto y los [datos de referencia](palmas.md#hoya-del-enamorado-frente-al-ies-los-tarahales) disponibles, se puede repetir la comprobación local con estos comandos.

```sh
.venv/bin/python geo/hoya_sur.py
node --import tsx --test tests/gears.test.ts tests/hoya-sur.test.ts
node --import tsx tools/gears.mjs http://127.0.0.1:5173/
node --import tsx tools/clutch.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --hoya-sur --hour=22 --rain
node tools/bus-view.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --cameras
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --gears
```

## Dos pasos inferiores y la glorieta de Escaleritas

El 22 de diciembre de 2026 pasaron 190 pruebas de Node, cuatro de Python, la compilación y los [42 recorridos municipales](recorridos.md). Vite mantiene el aviso por el módulo del coche de 594,72 kB minificado. El ensayo insular no valida por sí mismo las galerías.

* En [las pruebas de la GC-23](../tests/gc23.test.ts) se muestrearon 101 posiciones por segmento. La máxima pendiente absoluta de la nueva rasante en el carril derecho fue del 6,85 %. Al tomar directamente el terreno en las secciones abiertas se llegaba al 53,93 % antes de aplicar el límite del simulador. La diferencia se debe a las estructuras superpuestas. No se midió la pendiente real.
* En las 3.024 posiciones de las doce carrocerías sobre el carril derecho no hubo contacto con los muros. Se provocaron contactos laterales en cada tramo. También se ensayaron la separación entre las dos alturas, los empalmes, los dos niveles de detalle, la pintura y los 30 trazos de la glorieta. La exposición de las cuatro ruedas a la lluvia pasa del 100 % en la boca al 14 % a 24 m hacia el interior. Es una interpolación para el juego.
* El demostrador a 120 Hz terminó en 31,88 s tanto en seco como con lluvia, con unos 5,19 s de margen mínimo estimado. En el ensayo de Chrome con teclado se recorrieron 300 m, de ellos 143,6 m con cruce dentro del paso. El informe registró 38,3 km/h de máxima, 64,3 m de separación mínima y 6,7 s de intervalo mínimo. Tras recargar, el informe conservó los datos. En el segundo intento sin luces falló el objetivo. La distancia usa las proyecciones de los parachoques sobre el eje norte-sur y el intervalo se estima dividiendo esa separación por la velocidad. No se miden tiempos de paso por un hito fijo.
* Se generaron 28 vistas de día y otras 28 de noche con lluvia. Todas cargaron la geometría y pasaron la comprobación de obstáculos de edificios. La revisión de las vistas permitió corregir jardines suspendidos sobre el viaducto y una imagen anterior que persistía en el espejo al reiniciar el reloj del ensayo. Los tiempos se reinician entre muestras en esta herramienta.
* En Electron local, con lluvia y calidad alta en el acceso norte, 16 cambios de cámara registraron un intervalo máximo de 20 ms y ningún enlace nuevo de programa gráfico. La primera espera fue de 4,43 s. Es una sesión corta con el coche detenido. Edge, Firefox y WebKit cargaron la salida de Hoya del Enamorado, avanzaron y abrieron el informe.

La captura local de la demostración en Electron produjo un MP4 H.264 sin audio de 37,33 s y 1600 × 900. Se comprobó con ffprobe y se decodificó de principio a fin con ffmpeg. El ritmo de salida de 30 fotogramas por segundo se obtiene del tiempo de cada captura. Para repetirla tras compilar, usa `node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --tunnel` con ffmpeg instalado. Puedes añadir una ruta de salida nueva al final.

Con el servidor de desarrollo abierto y los [datos de la GC-23](palmas.md#dos-pasos-inferiores-de-la-gc-23) disponibles, los comandos específicos son

```sh
.venv/bin/python geo/gc23.py
node --import tsx --test tests/gc23.test.ts
node --import tsx tools/tunnel.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --gc23 --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --gc23 --hour=22 --rain
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --gc23 --rain --cameras
```

## Estación y marcha atrás en Siete Palmas

El 22 de diciembre de 2026 pasaron 181 pruebas de Node, cuatro de Python y la compilación. Vite mantiene el aviso por el módulo del coche de 594,72 kB, 150,33 kB con gzip. Los [42 recorridos desde Hoya del Enamorado](recorridos.md) terminaron sin recolocaciones. Las distancias redondeadas se mantuvieron en 621,86 km en seco y 621,85 km en mojado. Los recorridos se solapan.

### Geometría y conducción

* Al regenerar las [plazas de Hoya de la Gallina](palmas.md#estación-y-aparcamiento-de-hoya-de-la-gallina) se obtuvieron 39, 40, 43, 43, 43, 43 y 40 muestras a menos de 15 cm del ajuste de cada divisoria en máxima actualidad y 34, 28, 43, 39, 28, 34 y 31 en 2021. La transversal aportó 126 y 117 muestras aceptadas respectivamente.
* En las [pruebas de posición](../tests/forecourt.test.ts) se muestrearon los 29 segmentos en 31 posiciones con cada una de las 12 configuraciones. Las 10.788 posiciones quedaron libres de contacto con las isletas, postes, coches estacionados y bordillo del recinto. El muestreo no prueba que cada giro pueda trazarse con todos los vehículos. Se probaron contactos directos, detección trasera, pintura bajo las ruedas y el reconocimiento de las cinco huellas.
* En Chrome se renderizaron 17 vistas a las 15 h y las mismas 17 con lluvia a las 22 h. Las posiciones de observación y los coches aparcados pasaron la comprobación de bloqueo por edificios. En Electron local, con calidad alta, lluvia, tráfico alto y el coche detenido junto a la estación, la vista exterior dio 100,3 FPS y la cabina 111,8 FPS a 1.920 × 1.080. El percentil 95 del intervalo entre cuadros fue de 16,8 y 16,4 ms. Son dos muestras de seis segundos en M2 Max.
* En [la práctica](../core/reverse-bay.ts), el compacto arranca con el morro orientado hacia la avenida y retrocede entre los dos coches. Se mide la envolvente girada del vehículo respecto del borde interior de la pintura. La demostración acciona el cambio y los frenos sin modificar la posición del vehículo. Se repitió también con la secuencia de teclas simulada a 120 Hz, sin modular la velocidad durante la bajada y con 200 ms de reacción al aviso de frenada.

| Prueba de núcleo | Retroceso | Velocidad punta | Margen lateral mínimo al terminar | Margen al fondo |
|---|---:|---:|---:|---:|
| Demostración en seco | 5,63 m | 4,35 km/h | 34,8 cm | 42,7 cm |
| Demostración en mojado | 5,64 m | 4,35 km/h | 34,8 cm | 41,6 cm |
| Teclas en seco | 5,70 m | 8,06 km/h | 34,4 cm | 35,8 cm |
| Teclas en mojado | 5,79 m | 8,06 km/h | 34,4 cm | 27,1 cm |

En [Chrome con teclado](../tools/bay.mjs), se completaron la demostración y la práctica, se comprobó la selección de P y se recuperó el informe tras recargar. Al repetir y acelerar se interrumpió el intento. La [grabación real en Electron](../tools/film.mjs) produjo un vídeo local H.264 de 1.600 × 900, 368 fotogramas a 30 FPS y 12,27 s, decodificado por completo con FFmpeg.

### Automáticos al ralentí

El [modelo simplificado](../core/converter.ts) emplea las relaciones de velocidad y par y el factor de capacidad descritos por [MathWorks](https://se.mathworks.com/help/sdl/ref/torqueconverter.html). El par de la bomba es proporcional al cuadrado de las rpm. La relación de par parte de 1,9 y decae hacia uno. Se calcula la potencia disipada por diferencia entre la entrada y la salida, incluso si el coche está frenado. El consumo incluye la parte de esas pérdidas que corresponde al motor. La intervención se reduce al acelerar y al acercarse a la sincronización. Fuera de la maniobra se conserva la transmisión simplificada. Las curvas y los parámetros son propios y no se han calibrado en banco.

* Tras seleccionar D o R se aplicó un 60 % de pedal durante dos segundos y se soltó durante cinco segundos en llano. Ninguna de las cinco configuraciones térmicas automáticas se desplazó con el freno aplicado. Al concluir avanzaban entre 0,90 y 1,18 m/s en D o retrocedían entre 0,95 y 1,25 m/s en R. En el compacto la disipación estimada pasó de 1.586 W en parado a 133 W en D o 202 W en R. Los dos eléctricos permanecieron inmóviles.
* En la primera integración se agotaba el tiempo en el turismo pequeño y el compacto quedaba demasiado cerca del bordillo de Hoya. Se ajustaron la curva de par al ralentí y el momento de invertir el giro del volante en la demostración. Las [24 maniobras de Hoya](../tests/reverse.test.ts) terminaron sin contacto. La más lenta duró 15,27 s. El margen al bordillo quedó entre 9,4 y 26,5 cm. En [Chrome](../tools/parking.mjs) el compacto completó el estacionamiento en línea con teclado, retrocedió 7,1 m y se detuvo a 20 cm del bordillo. Los botones táctiles de esa maniobra pasaron las pruebas en ambas orientaciones.

Con el servidor de desarrollo en el puerto 5173 y Chrome instalado, desde la raíz del proyecto se pueden repetir estas comprobaciones.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --forecourt --hour=15
node tools/structures.mjs http://127.0.0.1:5173/ --forecourt --hour=22 --rain
node --import tsx tools/bay.mjs http://127.0.0.1:5173/
node tools/parking.mjs http://127.0.0.1:5173/
node tools/parking-touch.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --station --high --rain
```

## Embrague, horizonte y refugios

El 22 de diciembre de 2026 pasaron 173 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo de coche, 594,72 kB y 150,33 kB con gzip. Los [42 recorridos municipales](recorridos.md) en el compacto automático terminaron sin recolocaciones. Se mantuvieron las distancias redondeadas de la revisión anterior.

### Salida y maniobras con embrague

El [modelo de embrague seco](../core/clutch.ts) combina rozamiento limitado por la presión del plato, elasticidad torsional y amortiguación. En adherencia, una diferencia de velocidad momentánea puede deformar el cubo sin generar calor de deslizamiento. Cuando patina, se integra el producto del par y la velocidad angular de deslizamiento. Se reparte la energía entre dos masas térmicas y se modela intercambio y enfriamiento. Véase [Heat generation and transfer in automotive dry clutch engagement](https://knowledge.lancashire.ac.uk/id/eprint/32112/) para el principio físico.

La curva de presión, la inercia del motor por par nominal, las capacidades térmicas, el descenso de par a partir de 180 °C, el sonido y el recorrido digital son hipótesis propias. El teclado suaviza el paso por la zona de fricción en primera y marcha atrás. Un eje calibrado transmite el recorrido continuo. El modelo no mide el desgaste ni predice temperaturas de un coche concreto. Los automáticos y el modo asistido siguen un modelo de transmisión aparte.

* Los [ensayos](../tests/clutch.test.ts) incluyen adherencia, inversión de par, pedal suelto de golpe, desembrague, saturación térmica, recuperación y posiciones de palanca. A 2.250 rpm de diferencia y 120 Nm de capacidad inicial durante 15 s, con ventilación de vehículo parado, el caso artificial de 200 Nm nominales llegó a 301,7 °C y 75,4 Nm. Tras 90 s sin transmitir par y con ventilación correspondiente a 25 m/s quedó en 84,8 °C.
* Las cinco configuraciones manuales completaron [la práctica](../core/clutch-lesson.ts) en seco y mojado sin gas ni asistencia. En seco, el compacto se detuvo tras 7,12 m. Recorrió 4,79 m con el pedal suelto. El mínimo fue de 675 rpm y la aceleración máxima de 2,50 m/s². Hubo 1,36 s por encima de 12 W de disipación y se integraron 2,34 kJ.
* La transición inicial del nuevo modelo dejó cuatro demostraciones manuales en seco sin terminar el estacionamiento en 16 s. Se corrigió el cálculo del recorrido del pedal del conductor de demostración invirtiendo la curva de presión. Las [24 maniobras](../tests/reverse.test.ts) acabaron sin contacto y sin relajar las condiciones. La más lenta duró 14,03 s. La holgura al bordillo quedó entre 9,7 y 26,5 cm.

En [Chrome](../tools/clutch.mjs) se completó la demostración, se alternó la vista de la palanca con la de la carretera y se terminó una salida con teclado. Se reabrió el informe tras recargar, se repitió la sesión y se comprobó que usar el acelerador la interrumpía. La [grabación local en Electron](../tools/film.mjs) con la opción --clutch produjo un vídeo H.264 de 1.600 × 900, 348 fotogramas y 11,60 s. FFmpeg decodificó el vídeo completo sin errores.

### Luz en Hoya y Siete Palmas

Se comparó el [cálculo para la conducción](../core/horizon.ts) con [otro muestreo cada 5 m](../tools/sun-terrain.mjs) que dispone de los sectores de terreno de toda la isla. Se evaluaron 32 direcciones de salida y puesta del sol en el punto de embrague, la aproximación a La Feria y ambos accesos de Hoya de la Gallina los días 20 de marzo, 21 de junio, 23 de septiembre y 21 de diciembre de 2026. La diferencia angular absoluta máxima fue de 0,024° redondeada al alza. La medición comprueba la aproximación frente a otro muestreo de datos relacionados. Falta contraste fotográfico a pie de calle.

En la prueba inicial en Chrome se tomaron [19 muestras](../tools/twilight.mjs) por clima en una misma sesión, en despejado y bajo lluvia. Incluyen ocaso, noche, amanecer y vuelta a instantes anteriores. En el segmento 20021 al 23 %, el obstáculo del terreno quedó a unos 192 m en la dirección del sol. La luz directa sobre la calle se fue apagando antes de que el cielo oscureciese.

| Hora canaria del 21 de diciembre | Elevación del sol | Horizonte del terreno | Fracción geométrica visible | Intensidad direccional de la escena en despejado |
|---|---:|---:|---:|---:|
| 17:24 | 8,11° | 7,787° | 100 % | 1,834 |
| 17:25 | 7,93° | 7,799° | 79,1 % | 1,427 |
| 17:26 | 7,74° | 7,811° | 32,9 % | 0,585 |
| 17:27 | 7,55° | 7,823° | 0 % | 0 |

Al activar y desactivar sombras y focos durante el ciclo se detectó una pausa de 7.020 ms en vista exterior en Electron local. Se mantuvo estable el número de luces y proyectores durante la sesión con reloj en movimiento. Los proyectores inactivos conservan su recurso y tienen intensidad cero. Se omiten los pasos de difusión luminosa diurna y las actualizaciones innecesarias de sombras.

Se repitió el recorrido en un M2 Max a 1920 × 1080 en calidad alta, tráfico alto, lluvia, rachas del oeste y reloj a 60×. Las mediciones se hicieron tras frenar en Hoya, 32 s por cámara. Las dos ejecuciones alcanzaron velocidades distintas antes de frenar. La comparación no aísla todas las variables.

| Cámara después del ajuste | Hora inicial y final | Cuadros | FPS medios | P95 del intervalo | Máximo |
|---|---|---:|---:|---:|---:|
| Exterior | 17:22 a 17:54 | 2.973 | 92,9 | 16,8 ms | 33,4 ms |
| Conductor | 17:54 a 18:25 | 2.685 | 83,9 | 17,0 ms | 899,2 ms |

En la primera revisión del ciclo solar quedó una pausa superior a 50 ms coincidiendo con el primer cambio a cabina. Se investigó en la prueba de cámaras que sigue.

![Última luz en Hoya con la calzada mojada y el reloj a 60×](media/ocaso-hoya.jpg)

### Preparación de la cabina y de los reflejos

Se encontró una pausa al cambiar desde la vista exterior a la del conductor. Ahora, antes de arrancar el reloj de simulación, [se dibuja la escena](../apps/web/view.ts) desde ambos sentidos, la cabina y sus retrovisores. En los manuales se prepara también la palanca. En calidad media y alta se incluye la vista del acompañante y se completa el cubo de reflejos a tiempo para la primera imagen jugable. La pantalla de carga muestra el nombre de la calle y la fase de preparación. El indicador representa fases, sin cálculo de tiempo restante.

Los focos de cruce y la luz que ilumina la calzada al frenar o dar marcha atrás conservan su lugar en la escena también a mediodía con el reloj parado. Al apagarlos se anula la intensidad. Así se evitan cambios del programa de iluminación para todos los materiales de la escena. El coste incluye tener los proyectores asignados aunque se circule sin las luces.

Se probó el cambio con el [ensayo de cámaras](../tools/desktop-test.mjs) en Electron local en un M2 Max. En la tabla se usaron perfiles temporales, una ventana de 1.920 × 1.080 y el freno pulsado. Tras 60 cuadros de estabilización se recorren dos vueltas de ocho cámaras. Se miden 30 intervalos por cambio incluido el primero con el reloj de alto rendimiento en el navegador. La medida incluye el trabajo de JavaScript y la espera hasta el siguiente cuadro. No mide la presentación física del monitor. Las llamadas a linkProgram de WebGL cuentan solicitudes de enlace durante los cambios, sin indicar cuánto tardó cada una.

| Escena | Revisión | Acceso al juego desde el clic | Enlaces en la primera vista de conductor | Primer intervalo al entrar en cabina | Máximo de los 480 intervalos | Intervalos de más de 50 ms |
|---|---|---:|---:|---:|---:|---:|
| Hoya, alta, ocaso y lluvia | f4094d7 | 2,89 s | 5 | 94 ms | 608 ms | 3 |
| Hoya, alta, ocaso y lluvia | Con preparación | 3,04 s | 0 | 21 ms | 43 ms | 0 |
| Hoya, alta, despejado | f4094d7 | 2,46 s | 4 | 62 ms | 256 ms | 2 |
| Hoya, alta, despejado | Con preparación | 3,08 s | 0 | 17 ms | 42 ms | 0 |
| Hoya, baja, despejado | f4094d7 | 4,70 s | 18 | 3.051 ms | 3.051 ms | 3 |
| Hoya, baja, despejado | Con preparación | 1,95 s | 0 | 12 ms | 17 ms | 0 |
| Siete Palmas, Hoya de la Gallina, alta, hora fija | Con preparación | 2,44 s | 0 | 11 ms | 20 ms | 0 |

Las tres mediciones de referencia se hicieron con la aplicación de f4094d7 y el mismo procedimiento de cámaras. El acceso se mide hasta el primer cuadro de prueba una vez visibles la calle y los mandos. El tiempo de inicio en calidad alta aumentó en ambos ensayos de Hoya. Son muestras individuales y no se controló la caché del controlador gráfico. Todavía hubo un enlace durante los cambios en lluvia y dos en cada prueba con seco en Hoya. En Siete Palmas ninguno. La inspección no permite separar con precisión el coste de los materiales, las texturas y el resto de la escena.

También se repitió la prueba de 32 s por vista con lluvia al ocaso, reloj a 60×, tráfico alto y viento del oeste. El coche llegó a 28 km/h al soltar el acelerador antes de detenerse. Las dos ventanas de medida se tomaron una vez parado. No se repitió la pausa de 899 ms de la primera versión. Falta repetir con el coche en movimiento durante toda la medición, en sesiones largas y en equipos más modestos.

| Cámara tras la preparación | Hora canaria | Cuadros | FPS medios | P95 del intervalo | Máximo |
|---|---|---:|---:|---:|---:|
| Exterior | 17:22 a 17:54 | 2.792 | 87,2 | 17,2 ms | 25,6 ms |
| Conductor | 17:55 a 18:27 | 2.768 | 86,5 | 17,6 ms | 26,7 ms |

![Vista del conductor a las 18:27 en la prueba de Hoya del Enamorado](media/cabina-ocaso-hoya.jpg)

Se repitieron 16 cambios en movimiento en Hoya, con calidad alta, tráfico alto, ocaso acelerado, viento y lluvia. Se soltó el acelerador al alcanzar al menos 28 km/h. Durante los 480 intervalos la velocidad indicada osciló entre 11 y 31 km/h. El máximo fue de 31 ms al entrar por primera vez en cabina. En los cambios no hubo enlaces de programas. El ensayo cubre solo la salida, sin recorrer el barrio entero.

Durante la carga de la práctica manual se simuló la tecla de cambio de vista. En [Chrome](../tools/clutch.mjs) se observaron las fases de cabina, retrovisores, pedales y palanca. La práctica comenzó en vista exterior a 0 km/h, tiempo 00:00 y 0,00 km. Pasaron la salida manual, la recuperación del informe y la repetición con error de acelerador. En [Edge 159, Firefox 162 y WebKit 27.2](../tools/browsers.mjs) se arrancó en Hoya, se alcanzaron 28, 28 y 27 km/h respectivamente y se generó el informe. Estas pruebas usaron el servidor local de desarrollo.

### Dos medianas en la glorieta comercial

Los [ensayos de los refugios](../tests/farinos.test.ts) comprueban la dirección del contacto en los lados elevados, el rebaje, la espera ante un coche comprometido y el segundo cruce desde la mediana. Se repitieron 14 posiciones de cámara con cielo despejado y otras 14 con lluvia nocturna en Chrome. Las vistas elevadas incorporan peatones del recorrido por etapas.

En [144 simulaciones de 90 s](../tools/farinos-traffic.mjs) se observaron 1.167 coches en el anillo y 866 primeras salidas. Se completaron 1.296 etapas a pie, contando por separado cada calzada y la conexión entre ambas. No se detectaron solapes entre vehículos en los 45 m centrales ni con peatones en el área ampliada de 55 m, a 30 Hz. No pasaron guaguas por este ensayo.

Se repitieron las semillas con [seguimiento de las colas](../tools/farinos-drain.mjs). A los 90 s se interrumpió la creación de tráfico y se siguió a los 301 coches que seguían en el anillo, manteniendo las otras aproximaciones. Salieron todos en los siguientes 180 s. La mediana de la espera adicional fue de 32,57 s, el percentil 95 de 93,2 s y el máximo de 163,23 s. El ensayo no mide el vaciado de los accesos ni el rendimiento de la glorieta con demanda continua. El tráfico usa el carril exterior.

### Reproducción de esta revisión

Desde la raíz, con los datos preparados y el servidor local de Vite en el puerto 5173 para las pruebas de Chrome. El comando de Electron utiliza la compilación local para macOS.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/sun-terrain.mjs
node --import tsx tools/farinos-traffic.mjs 144
node --import tsx tools/farinos-drain.mjs 144
node tools/municipalities.mjs
node --import tsx tools/clutch.mjs
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/
node tools/twilight.mjs
node tools/twilight.mjs http://127.0.0.1:5173/ --rain
node tools/structures.mjs http://127.0.0.1:5173/ --farinos --wind --hour=17
node tools/structures.mjs http://127.0.0.1:5173/ --farinos --wind --hour=22 --rain
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --sunset
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --clutch
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --sunset --cameras
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --rain --sunset --cameras --moving
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --cameras
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --basic --cameras
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --fixed --farinos --high --cameras
```

## Glorieta comercial, ciclo de luz y viento urbano

El 22 de diciembre de 2026 se ejecutaron 159 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo de coche de 594,70 kB, 150,31 kB con gzip. La regeneración desde los dos recortes PNOA y el extracto fijado de OpenStreetMap reprodujo el mismo SHA-256 de [farinos.json](../core/farinos.json).

### Entradas y salidas de la glorieta de Siete Palmas

Los [ensayos de la glorieta](../tests/farinos.test.ts) verifican la vuelta completa por 23 segmentos de ocho vías y la continuidad de entrada o salida por 19 segmentos. Se muestrearon los centros de carril en las 12 configuraciones sin contacto de rueda con los bordillos. También se ensayaron contactos provocados, las 27 franjas peatonales, la coincidencia entre semáforos y peatones y las dos salidas en sentidos opuestos por Hoya de la Gallina.

Al ensayar las colas se observaron solapes al incorporarse desde el este, detrás de un coche que giraba y con peatones ante vehículos detenidos sobre el paso. Se adelantó la espera en el carril de acceso, se midió la separación por arco y se reservó espacio tras el paso. En [144 sesiones](../tools/farinos-traffic.mjs) de 90 segundos a 30 Hz con tres densidades, 1.215 turismos llegaron al anillo y se observaron 903 salidas antes del final de cada muestra. No hubo solapes entre vehículos dentro de 45 m, centros fuera de la calzada dentro de 39 m ni solapes con los peatones de los dos pasos transversales en el radio de 55 m. El observador permaneció sobre la isleta. El recuento no distingue las colas pendientes de los coches que aún circulaban al final.

Se comprobaron en Chrome 14 vistas diurnas y las mismas 14 con lluvia nocturna. Se cargaron los nueve semáforos del entorno y las 28 posiciones de cámara con coche quedaron libres de obstáculos. Las vistas elevadas usan tráfico generado por el simulador.

![Cabina en la rotonda comercial con lluvia y luces de cruce](media/farinos-noche.jpg)

En Electron local en el M2 Max, el coche llegó a 37 km/h antes de frenar. A 1920 × 1080 con calidad alta y tráfico alto, ya detenido, se midieron 120,2 FPS en exterior y 120,0 en cabina durante seis segundos por cámara. El percentil 95 del intervalo entre cuadros fue de 10,2 y 10,3 ms. Son mediciones puntuales de desarrollo antes del último ajuste del alumbrado del mástil.

### Transiciones en Hoya del Enamorado

Se [muestrearon 15 instantes](../tools/twilight.mjs) en una misma escena y otros 15 con lluvia, avanzando el reloj a 60×. El recorrido de prueba mueve el observador en el tramo 20021 y salta entre instantes, con un turismo de frente. Pasó de las 16:30 del 21 de diciembre a las 09:15 del 22, con dos saltos hacia atrás al final. Se comprobaron los valores del cielo y horizonte, los focos de la calle, el halo, la luz de la lluvia y la recuperación del estado al volver al instante inicial. Se corrigió el recuento para excluir proyectores invisibles y se usó la intensidad del sol bajo lluvia al comparar día y noche.

La [prueba del reloj](../tests/twilight.test.ts) incluye ambos cambios estacionales, el año bisiesto y la medianoche de fin de año. El [recorrido interactivo en Chrome](../tools/clock-drive.mjs) abre las dos salidas de la rotonda a las 17:54 del 21 de diciembre, recibe el aviso de poca luz y prueba el alumbrado, la aceleración y la frenada. El informe conserva la hora de partida, el factor 60× y las rachas del oeste. Se repite tras recargar el historial.

### Viento en las calles y en los túneles

El [modelo de abrigo](../core/shelter.ts) rasteriza a 2 m las huellas con altura o plantas disponibles en doce sectores de 1 km de lado. En la revisión de Las Ramblas intervinieron 7.628 contornos en la malla. Se combinan cinco líneas de muestreo hasta 96 m a barlovento según la dirección de la racha predominante, con interpolación entre celdas y transición a campo abierto en los límites. La atenuación máxima elegida es del 73 %. La aproximación omite turbulencia de esquinas, relieve, permeabilidad y canalización entre edificios.

Se detectaron 394 conexiones entre segmentos cubiertos y abiertos en la red insular. Se siguieron los enlaces del grafo para reducir el viento gradualmente entre 12 m antes y 8 m después de la boca. Se comprobó el perfil en ambos sentidos en la unión de los segmentos 5081 y 65726. Hay que contrastar las bocas, especialmente en ramales cortos, e instrumentar el resto de túneles.

En las doce configuraciones en punto muerto a 9 m/s en el tramo 20021, la deriva lateral al cabo de 1,5 s con viento del este fue menor que el 80 % del valor sin abrigo. El [ensayo de dirección](../tools/wind-bench.mjs) de semilla 42 completó 110 m con corrección en los cuatro casos. La racha transversal máxima en seco y mojado fue de 69,9 y 70,0 km/h desde el oeste y de 52,3 y 50,7 km/h desde el este. Sin corregir se abandonó el carril en los cuatro ensayos. En Chrome se repitieron la demostración y la práctica con lluvia, el informe y el fallo al superar los 30 km/h. Las cifras proceden de simulación.

### Regresión y reproducción

Se repitieron las [42 rutas municipales](recorridos.md) sin recolocaciones, las colas semafóricas, las frenadas ABS, los descensos, las visitas a 160 paradas y los ensayos de La Feria y Alférez. Los dos últimos observaron 1.313 y 678 salidas respectivamente, sin solapes entre vehículos en sus áreas de prueba.

Con las fuentes locales descritas en [Las Palmas](palmas.md#datos-y-licencias) y el servidor de desarrollo para las pruebas de Chrome se usaron los siguientes comandos.

```sh
.venv/bin/python geo/farinos.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/farinos-traffic.mjs 144
node --import tsx tools/wind-bench.mjs
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --farinos --wind --hour=16
node tools/structures.mjs http://127.0.0.1:5173/ --farinos --wind --hour=22 --rain
node tools/twilight.mjs http://127.0.0.1:5173/
node tools/twilight.mjs http://127.0.0.1:5173/ --rain
node tools/clock-drive.mjs http://127.0.0.1:5173/
node --import tsx tools/wind.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --farinos --high
```

## Rachas en Hoya y zona comercial de Siete Palmas

El 22 de diciembre de 2026 pasaron 148 pruebas de Node, cuatro de Python y la compilación. Vite avisó del módulo de coche de 594,70 kB, 150,32 kB con gzip. La regeneración desde los datos fijados reprodujo los cuatro JSON de Alférez y Siete Palmas con el mismo SHA-256. Se repitieron los [42 recorridos municipales](recorridos.md) en calma, sin recolocaciones. Las distancias redondeadas sumaron 621,84 km por condición.

### Qué efecto tiene el viento en el coche

El [campo de viento](../core/wind.ts) se calcula según posición, tiempo simulado y semilla. El [modelo de vehículo](../core/vehicle.ts) usa la velocidad relativa del aire en los ejes del coche. El empuje lateral añade un momento de guiñada y modifica la transferencia de carga. El centro de presión se estima al 55 % de la altura y un 7,4 % de la longitud por delante del centro de masa. Se usa el producto de longitud y altura por 0,61 como superficie lateral efectiva. Los parámetros no se han calibrado en túnel de viento. Las fuerzas exteriores cesan al entrar en un tramo etiquetado como túnel. Quedan por modelar las transiciones en los portales, el abrigo de edificios y el efecto sobre los otros vehículos.

El [banco de pruebas](../tools/wind-bench.mjs) parte a 57,6 km/h en punto muerto, en llano y sin corregir la dirección. Los tres primeros ensayos miden velocidad final tras 2 s con viento longitudinal de 12 m/s o calma. El cuarto mide desplazamiento lateral y cambio de rumbo con aire transversal de 16 m/s.

| Configuración | En contra | Calma | A favor | Desvío lateral | Giro |
|---|---:|---:|---:|---:|---:|
| Compacto escuela automático | 55,26 km/h | 56,30 km/h | 56,78 km/h | 0,62 m | 1,99° |
| SUV grande | 55,39 km/h | 56,34 km/h | 56,77 km/h | 0,54 m | 1,67° |
| Gran turismo EV | 55,97 km/h | 56,53 km/h | 56,78 km/h | 0,44 m | 1,35° |
| Furgoneta ligera | 54,96 km/h | 56,20 km/h | 56,76 km/h | 0,65 m | 2,01° |

Las [pruebas de las doce configuraciones](../tests/wind.test.ts) exigen simetría en rachas opuestas, más carga a sotavento, suma de cargas igual al peso en llano, respuesta longitudinal también en marcha atrás y ausencia de desplazamiento con freno de mano. Con la opción de calma se obtiene el mismo estado que al omitir el argumento de viento.

### Práctica de dirección y reproducción

La [lección](../core/wind-lesson.ts) usa el tramo 20021 junto al parque, un carril estimado de 3,12 m y una tolerancia de 6,5 cm al comprobar el contorno de la carrocería. En los cuatro ensayos de semilla 42 con rachas de este y oeste, en mojado y seco, la demostración completó 110 m en 20,53 a 20,68 s. Al anular la dirección en esas mismas condiciones el coche salió del carril entre los 43,33 y los 46,87 m.

En [Chrome](../tools/wind.mjs) se eligieron rachas del este y después la práctica del oeste. La demostración terminó y el ensayo con lluvia y entradas de mando reproducidas registró 105 m en la banda de velocidad, máxima de 23,5 km/h, pico transversal de 70 km/h y desvío de 20 cm. Se recuperó el mismo informe tras recargar. Al repetir acelerando apareció el aviso por superar 30 km/h. Los umbrales son educativos. El vídeo local sin audio de la demostración se generó a partir de 414 capturas de Electron, en H.264 a 1600 × 900 y 30 fps. FFmpeg decodificó sus 673 fotogramas de salida y 22,43 s.

En [Web Audio](../tools/acoustics.mjs), con coche e impulsor parados y viento transversal de 16 m/s, el nivel eficaz de los canales de barlovento y sotavento fue de 0,00313 y 0,00101 en escala digital. Se invirtieron los canales con el sentido de la racha. Se verificó una mayor amplitud contra el viento que a favor. Falta contraste con grabaciones en carretera.

### Avenida y estanques

Los [ensayos de cartografía](../tests/mall.test.ts) comprueban las cuatro huellas, la correspondencia de las tres salidas con su sentido y el contacto del neumático delantero izquierdo en el centro de las 77 franjas del primer recuento. El [ajuste posterior](#ocho-pasos-en-siete-palmas) contiene 80. Se corrigió una cubierta representada como muro ante El Corte Inglés. Las [vistas de control](../tools/structures.mjs) incluyeron 16 capturas con sol, 16 nocturnas con lluvia y 12 en el entorno de los estanques con lluvia. Se comprobó la descarga y recarga de las dos parcelas, la ausencia de contacto inicial y la compilación de los sombreadores de las copas, las sombras, los escaparates y el agua.

Con Electron en el Mac de desarrollo, a 1920 × 1080 en calidad alta y tráfico alto, el coche alcanzó 39 km/h antes de frenar. Ya detenido junto al centro comercial, en muestras de seis segundos por vista, se registraron 120,1 y 118,0 llamadas de animación por segundo en exterior y cabina y un percentil 95 de intervalo de 9,3 ms en ambas. La medición es local y breve. Queda por medir conducción sostenida con carga de sectores.

### Repetición local

Con los datos preparados y el servidor de desarrollo abierto en el puerto 5173, ejecutar desde la raíz en macOS.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/wind-bench.mjs
node tools/municipalities.mjs
node tools/acoustics.mjs
node --import tsx tools/wind.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --mall --hour=11 --wind
node tools/structures.mjs http://127.0.0.1:5173/ --mall --wind --rain --hour=22
node tools/structures.mjs http://127.0.0.1:5173/ --lake --wind --rain --hour=17
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --mall --high
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --wind
```

## Conducción nocturna y suspensión por eje

El 22 de diciembre de 2026 pasaron 139 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo de coche, 594,67 kB y 150,29 kB comprimido con gzip. La regeneración de los dos JSON de [marcas y proyección](palmas.md#eje-de-hoya-e-iluminación) reprodujo sus SHA-256. Las pruebas muestrearon las 63 bandas con las cuatro ruedas, el cambio de hora, las dos estaciones, los haces con inclinación de carrocería y el límite de luces activas.

### Paso hacia La Feria

Desde el tramo −20021, la [demostración](../core/light-lesson.ts) sigue el carril norte hasta la línea situada a 5,4 m del centro del semáforo. El [ensayo a 120 Hz](../tests/night.test.ts) comprobó en seco y mojado que el coche respetara la línea, esperara en rojo y saliera en verde. No se detectaron contactos con el turismo de frente ni el peatón. El control de luces distingue apagado, largas y antiniebla incluso después de detener el coche.

En [Chrome](../tools/signal.mjs) se seleccionó el 21 de junio a las 20 h y después el 21 de diciembre a la misma hora. Se comprobó el cambio del indicador de luces y los dos botones de sol bajo. La demostración del tema 23 terminó y la práctica con lluvia, lecturas de mando simuladas y teclas L, Espacio y V registró 24,9 km/h de máxima, 16 s de espera, 31 s con luces de cruce y 1,6 m de margen. El informe del 21 de diciembre a las 22 h se recuperó tras recargar la página. Al repetir sin encender las luces se detectó el fallo. Las duraciones varían con el momento de pulsar las teclas.

En Electron local se capturaron 801 imágenes de la demostración para el vídeo sin audio de 32,77 s, 1600 × 900 y 30 fotogramas por segundo. FFmpeg decodificó todo el archivo. El vídeo se genera en `release/Noche-Hoya.mp4` y queda fuera de las descargas 0.3.0.

### Visibilidad e iluminación

Los [faros](../apps/web/headlights.ts) usan una distribución angular sintética. En calidad alta cada faro proyecta su propia sombra. El [alumbrado urbano](../apps/web/night.ts) prioriza hasta una, tres o cinco farolas cercanas según calidad y hasta dos proyecciones de tráfico. Los halos dependen de la radiancia visible en la cámara y se calculan a un cuarto de ancho y alto. El velo de sol bajo comprueba cinco muestras de profundidad. Se corrigió una oclusión en el horizonte de Alférez en la que el follaje del color de la niebla tapaba la base de los edificios.

Se comprobaron en Chrome 45 vistas a las 22 h y ocho a las 17:43, sin errores de sombreadores ni puntos de cámara de conducción con el automóvil dentro de un edificio. Se midió el mismo rectángulo de asfalto de 180 × 98 píxeles en Hoya a 1280 × 720, con una media ponderada de RGB de pantalla entre 0 y 255. La comparación solo verifica que el haz cambia en la imagen. No mide lux ni el alcance real de los faros.

| Calidad y clima | Apagado | Cruce | Largas | Cruce con antiniebla |
|---|---:|---:|---:|---:|
| Alta en seco | 41,22 | 68,18 | 78,60 | 83,54 |
| Alta con lluvia | 38,57 | 61,18 | 72,04 | 74,27 |
| Baja en seco | 16,64 | 33,47 | 33,94 | 37,45 |

En el M2 Max, Electron local a 1920 × 1080 y calidad alta mostró 78,9 FPS en exterior y 73,8 en cabina. El percentil 95 del intervalo de animación fue 17,3 ms en ambas. Fueron seis segundos por cámara con el coche detenido y otros ensayos en curso. Sigue pendiente medir sesiones largas, otras GPU, lluvia en movimiento y cambios de sector.

### Carga y contacto en cada rueda

La [barra estabilizadora simulada](../core/vehicle.ts) usa la diferencia de recorrido de suspensión entre ruedas del mismo eje. Cada paso de 1/120 s integra cuatro subpasos y aplica fuerzas opuestas a partir de las dos posiciones iniciales de cada subpaso. La rigidez adicional equivale al 26 % de la de un resorte delantero y al 17 % de uno trasero. Estos valores se eligieron para simular y están pendientes de calibración. Se corrigió el reinicio de la suspensión al perder apoyo con el coche detenido.

En [48 ensayos unilaterales](../tests/dynamics.test.ts) con un impulso de 34 mm durante un sexto de segundo en las doce configuraciones, la masa suspendida del lado opuesto se movió entre 2,12 y 2,86 mm. El impulso vertical neto respecto al peso del eje quedó por debajo de 0,00001 N·s al volver al equilibrio. Invertir el lado invirtió el balanceo. Al subir las dos ruedas por igual el balanceo fue inferior a 10⁻¹² rad. Se actualizó el ensayo del escalón de 54 mm para exigir movimiento de la rueda opuesta y mantener el eje posterior en reposo.

Se repitieron 192 frenadas, doce descensos y los [42 recorridos municipales](recorridos.md). Las pruebas de tráfico cubrieron 70 colas semafóricas, 160 visitas de guaguas y 144 sesiones de 90 s en cada cruce de La Feria y Alférez. Se observaron 1.375 y 742 entradas respectivamente, sin contactos detectados en esas muestras.

### Repetición de la prueba nocturna

Preparar los [datos locales](palmas.md#regeneración-local), ejecutar `npm run dev` en otra terminal para las pruebas de Chrome y usar Electron de macOS y FFmpeg para la grabación.

```sh
.venv/bin/python geo/daylight.py
.venv/bin/python geo/hoya_axis.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/signal.mjs http://127.0.0.1:5173/ --night
node tools/structures.mjs http://127.0.0.1:5173/ --night --hour=22
node tools/structures.mjs http://127.0.0.1:5173/ --night --hour=22 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --night --hour=22 --low
node tools/structures.mjs http://127.0.0.1:5173/ --dusk
node --import tsx tools/abs.mjs
node --import tsx tools/brake-descent.mjs
node --import tsx tools/signal-queues.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/feria-traffic.mjs
node --import tsx tools/alferez-traffic.mjs
node tools/municipalities.mjs
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --night --high
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --night
ffmpeg -v error -xerror -i release/Noche-Hoya.mp4 -f null -
```

## Giro en Alférez y transferencia longitudinal

El 22 de diciembre de 2026 pasaron 130 pruebas de Node, cuatro de Python y la compilación. Vite mantiene el aviso por el módulo de coche de 593,23 kB, 149,69 kB con gzip. La regeneración desde los dos recortes PNOA y el extracto OSM reprodujo los dos JSON de Alférez con idéntico SHA-256.

### Práctica y circulación

En [la prueba del compacto a 120 Hz](../tests/alferez.test.ts) se comprobó la parada ante el paso oblicuo, la trayectoria del peatón, la guagua desde la parada 595, el uso del intermitente y la salida hacia Hoya. También se ensayaron entrada sin parar, avance con el paso ocupado, contacto, giro sin indicar e intermitente sin cancelar.

| Firme | Espera inmóvil | Margen al STOP | Velocidad de entrada |
|---|---:|---:|---:|
| Seco | 12,50 s | 1,62 m | 10,51 km/h |
| Mojado | 12,47 s | 1,61 m | 9,58 km/h |

En Chrome la demostración llegó al objetivo. La práctica con mando simulado, intermitente mediante teclado y lluvia registró 65 m, espera de 12,5 s, margen de 1,6 m, entrada a 9,6 km/h y un segundo centrado. Se recuperó el mismo informe después de recargar. Al repetir acelerando sin detenerse, se registró la omisión de la parada. Estos resultados no validan hardware físico ni conducta real.

Las 12 trayectorias del cruce se muestrearon cada 22 cm dentro de 23 m, con cinco puntos por flanco en una caja de 4,8 × 2 m. En la línea 35 se comprobaron ambos extremos y el centro de los dos flancos cada 30 cm sobre el tramo reconstruido. También se comprobó el material de las 45 franjas y se generaron las 26 partes altas desde la tesela publicada.

| Tráfico simulado durante 144 sesiones de 90 s por zona | Entradas | Salidas observadas | Visitas de guaguas | Solapamientos detectados |
|---|---:|---:|---:|---:|
| [Alférez](../tools/alferez-traffic.mjs) | 742 | 678 | 288 | 0 |
| [Glorieta de La Feria](../tools/feria-traffic.mjs) | 1.375 | 1.313 | 247 | 0 |

Alférez usa un observador tras la valla. Se cuenta una entrada por agente a menos de 8 m del centro y la primera salida más allá de 19 m. El ramal que pasa fuera del centro puede no sumar una entrada. Se comprueban las cajas dentro de 25 m. La glorieta usa los segmentos del anillo y un radio de 32 m. El final de la ventana puede dejar vehículos dentro y estos ensayos no excluyen bloqueos en otras situaciones. Se repitieron 160 visitas a paradas sin contactos ni pérdidas registradas y 70 pruebas de colas semafóricas.

### Física y gráficos

El [modelo de cabeceo](../core/vehicle.ts) transmite de inmediato el 32 % del momento longitudinal. El resto responde con muelle y amortiguador. Los parámetros son de simulación. Se verificaron en las doce configuraciones el equilibrio en pendientes de ±14 %, la suma de las cargas y la continuidad al restaurar la sesión. En 192 frenadas el pico de deslizamiento a 90 km/h fue 0,152 y la mayor desviación lateral a esa velocidad fue 1,89 m. En los doce descensos las temperaturas máximas simuladas estuvieron entre 389,75 y 409,05 °C. Los [42 recorridos insulares](recorridos.md) terminaron sin recolocaciones.

En Chrome se capturaron 16 vistas a las 13 h, 16 a las 17 h con lluvia y 16 a las 22 h. Ningún punto de prueba ni vehículo de la muestra de estacionados apareció dentro de un edificio. En Electron local, Mac M2 Max, calidad y tráfico altos, 1920 × 1080, se alcanzaron 30 km/h antes de frenar. Con el coche parado se midieron seis segundos por cámara. La vista exterior dio 120,1 FPS y p95 de 9,0 ms. La cabina dio 119,2 FPS y p95 de 9,1 ms. Estas muestras cortas no miden el rendimiento sostenido en movimiento.

### Repetición del giro

Usar los [datos locales](palmas.md#regeneración-local), el servidor de desarrollo para las pruebas de Chrome y la versión local de Electron para macOS para la última orden.

```sh
.venv/bin/python geo/alferez.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/alferez-traffic.mjs
node --import tsx tools/feria-traffic.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/signal-queues.mjs
node --import tsx tools/abs.mjs
node --import tsx tools/brake-descent.mjs
node tools/municipalities.mjs
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/ --alferez
node tools/structures.mjs http://127.0.0.1:5173/ --alferez --hour=13
node tools/structures.mjs http://127.0.0.1:5173/ --alferez --hour=17 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --alferez --hour=22
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --alferez --high
```

## Cesión en La Feria y pérdida de apoyo

El 22 de diciembre de 2026 pasaron 123 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo de coche, 593,23 kB y 149,68 kB con gzip. La regeneración desde los dos recortes PNOA y el extracto OSM dio el mismo SHA-256 de [feria.json](../core/feria.json). Se verificó la reproducibilidad del cálculo. Sigue pendiente contrastar en calle las [estimaciones geométricas](palmas.md#glorieta-de-la-feria-y-hoya-del-enamorado).

### Conducción y contacto

En los [ensayos de rueda](../tests/dynamics.test.ts) se elevó una esquina 52 mm con la rueda al 96 % de la velocidad de rodadura, en ambos sentidos a 11 m/s y en las doce configuraciones. Sin apoyo y en punto muerto se conservaron las revoluciones y desaparecieron las fuerzas de contacto. El pedal redujo el giro y calentó el freno. Al recuperar el apoyo apareció una reacción opuesta al movimiento, limitada por la carga y el agarre. Tras 150 pasos el deslizamiento absoluto era inferior al 1 %. En otra prueba, con las cuatro ruedas elevadas 70 mm, el par del eléctrico aceleró los rotores motrices sin acelerar el coche. La intervención para limitar el giro es una aproximación. Falta instrumentar la suspensión y el diferencial en vehículos reales.

Las [pruebas locales](../tests/feria.test.ts) recorrieron 16 combinaciones de entrada y salida. Se muestrearon los flancos de una caja de 4 × 2 m cada 22 cm. Para la línea 35 se comprobaron los extremos, ejes y centro de ambos lados cada 15 cm dentro de 34 m del centro, en ambos sentidos. Todos los puntos quedaron dentro de la calzada. Se ensayaron los dos bordillos de cada acceso, los rebajes, el contacto con la isleta en las doce carrocerías y la separación de 21 coches del aparcamiento. La comprobación de la pintura usa las mismas franjas para las ruedas, la escena y el mapa.

| Compacto con controlador a 120 Hz | Espera en parado | Entrada | Margen al paso |
|---|---:|---:|---:|
| Seco | 4,75 s | 10,44 km/h | 2,84 m |
| Lluvia | 4,69 s | 9,61 km/h | 2,84 m |

En Chrome, la [demostración y la práctica](../tools/roundabout.mjs) alcanzaron el objetivo. La segunda usó entradas de mando simuladas bajo lluvia y la tecla del intermitente. El informe registró 60 m, 24,6 km/h de máxima y 2,8 m hasta el paso. Se recuperó tras recargar. Al repetir acelerando antes de que pasara el turismo se registró el error. El núcleo también detectó el contacto y la salida sin indicar. La parada final forma parte de este ejercicio educativo.

### Tráfico y presentación

Al ensayar las entradas se observaron solapes al abandonar el nodo de unión. El cálculo ahora contempla la parte trasera del vehículo circulante, el acceso anterior ya comprometido y la frenada antes del paso. Otro solape de la línea 35 junto a Alférez Provisional se produjo al crear un turismo demasiado cerca de la intersección. Se reservó espacio al generar tráfico en cruces compartidos con guaguas.

* En [144 sesiones de 90 segundos](../tools/feria-traffic.mjs), con tres densidades, un observador fijo sobre la isleta contó 1.301 vehículos en el anillo y 1.246 observados después en un ramal de salida. Los 55 restantes carecen de salida observada dentro de la ventana. No se detectaron solapes de carrocerías a 30 Hz entre vehículos con ambos centros a menos de 32 m de la isleta. Es un muestreo local y no demuestra ausencia de bloqueos o accidentes en otros escenarios.
* Se repitieron 160 visitas a las paradas de las líneas 35 y 26 sin contactos detectados con las guaguas ni visitas perdidas, 70 colas semafóricas, 192 frenadas, doce descensos y los [42 recorridos a los 21 municipios](recorridos.md) sin recolocaciones.
* Se capturaron 15 vistas de la zona a las 13 h en seco, 15 a las 17 h con lluvia y 15 a las 22 h. Los puntos de cámara y los aparcamientos próximos pasaron la comprobación de edificios. En Electron local, Mac M2 Max, calidad alta y tráfico alto, la ventana de 1920 × 1080 dio 120,1 FPS en ambas cámaras, p95 de 10,1 ms. Se midieron seis segundos por vista con el coche detenido tras acelerar y frenar. La película local de la demostración se decodificó completa, H.264 de 1600 × 900, 713 fotogramas a 30 FPS, 23,77 s, sin audio.

### Repetición local

Una vez preparados los [datos geográficos](palmas.md#regeneración-local), ejecutar los ensayos de navegador con el servidor de desarrollo en el puerto 5173. Los dos últimos comandos usan Electron para Mac.

```sh
.venv/bin/python geo/feria.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/feria-traffic.mjs
node --import tsx tools/transit-traffic.mjs
node --import tsx tools/signal-queues.mjs
node --import tsx tools/abs.mjs
node --import tsx tools/brake-descent.mjs
node tools/municipalities.mjs
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/ --feria
node tools/structures.mjs http://127.0.0.1:5173/ --feria --hour=13
node tools/structures.mjs http://127.0.0.1:5173/ --feria --hour=17 --rain
node tools/structures.mjs http://127.0.0.1:5173/ --feria --hour=22
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --feria --high
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --feria
```

## Avenida Pintor Felo Monzón y suspensión

El 22 de diciembre de 2026 se ejecutaron 115 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo de 593,23 kB que incluye Three.js. El extractor de la avenida volvió a generar [los mismos datos](../core/avenue.json) a partir de las entradas locales verificadas.

### Contacto y movimiento vertical

En el [modelo de vehículo](../core/vehicle.ts) cada esquina tiene una masa suspendida y una masa de rueda, con topes progresivos y amortiguación distinta en extensión y compresión. La elevación de un reductor excita la base del neumático. Cuatro subpasos por ciclo de 120 Hz permiten calcular el impulso vertical, con fuerza de contacto limitada a compresión. La animación emplea el desplazamiento del buje. Las masas y rigideces son estimadas y la transferencia de peso se superpone por separado. Falta acoplar los cuatro puntos mediante una suspensión multibrazo y caracterizar cada neumático.

El ensayo del paso elevado de Manuel de Falla conserva el perfil del reductor y elimina la inclinación del terreno. Se repitió a 7 m/s en doce vehículos, en seco y mojado, tanto de frente como en marcha atrás. Se comprobaron el orden de entrada de los ejes, el límite de fuerza por rueda y la recuperación de la posición de reposo. Los valores siguientes son del compacto en seco.

| Entrada | Elevación máxima de carrocería | Pico de carga total dividido por el peso | Máximo absoluto de aceleración vertical suspendida en una esquina |
|---|---:|---:|---:|
| 5 m/s | 11,77 cm | 1,25 | 4,78 m/s² |
| 14 m/s | 12,57 cm | 1,71 | 12,24 m/s² |

Otro ensayo aplicó un escalón sintético de 54 mm a una rueda de cada vehículo, guardó y restauró el estado durante la compresión y verificó pérdida temporal de apoyo y recuperación sin cargar las otras tres ruedas verticalmente. Se repitieron 192 frenadas de ABS, doce descensos sintéticos y [42 recorridos insulares](recorridos.md) sin recolocaciones. Los recorridos no prueban la seguridad del tráfico.

### Avenida y ramal

* Las [pruebas locales](../tests/avenue.test.ts) verificaron las uniones de los diez segmentos, las 58 franjas, las marcas de velocidad, las 34 plazas ocupadas y la separación respecto a la circulación. Para la línea 26 se iniciaron dos aproximaciones a 4 m del punto de parada con velocidad de 2 m/s. Tras abrir puertas, ambos vehículos esperaron el verde. Los márgenes mínimos del frontal respecto al centro de la barra fueron 0,85 y 0,84 m.
* Se detectaron dos solapes entre peatones y turismos en el paso de la calzada oeste al usar una aparición por tiempo fijo. Se sustituyó por [espera condicionada por distancia y velocidad](../core/avenue-crossings.ts). Al repetir 24 sesiones de 90 s con observadores junto a las dos calzadas no se detectaron esos solapes.
* El [ensayo de guaguas](../tools/transit-traffic.mjs) observó 120 visitas de la 35 y 40 de la 26, alternando sentidos y tres densidades. En ventanas de 90 s a 30 Hz se alcanzaron las 160 paradas objetivo sin intersecciones de guaguas con otras guaguas o turismos. En la avenida también se comprobaron los encuentros con peatones. Los observadores permanecieron fuera de la vía. Falta probar cortes de trayectoria por parte del jugador.
* En las [70 salidas de colas](../tools/signal-queues.mjs), diez por aproximación, todos los turismos avanzaron después del verde sin coincidir con el peatón ni con el vehículo precedente. El ramal se probó además con los doce coches en nueve segmentos, con 33 posiciones por segmento. La línea de detención y las franjas de este ramal se estimaron.
* Chrome comprobó 17 vistas en seco, 17 con lluvia y 17 de noche, además de las 15 de los semáforos. El ensayo coloca las guaguas en las paradas para reproducir los encuadres. Se comprobaron obstáculos en el punto de vista y en los coches estacionados próximos. En Hoya se completaron la demostración y la práctica con mando simulado bajo lluvia. El informe de la práctica registró 24,5 km/h de máxima, 15,8 s de espera y 1,7 m a la línea. La salida con exceso de velocidad activó el aviso esperado.
* Electron local en Mac M2 Max, calidad alta y tráfico alto, 1920 × 1080 en seco. Se aceleró hasta 42 km/h y se frenó hasta detenerse en Pintor Felo Monzón. En dos ventanas de seis segundos se midieron 119,2 y 119,3 llamadas de animación por segundo en exterior y cabina, con percentiles 95 de intervalo de 9,8 y 9,3 ms. El coche estaba detenido durante la medida. Es una comprobación corta en un equipo concreto.

### Repetición local

Tras [preparar los datos](palmas.md#regeneración-local), ejecutar desde la raíz. Para las pruebas de Chrome, mantener el servidor de desarrollo abierto en otra terminal con `npm run dev`.

```sh
.venv/bin/python geo/avenue.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/abs.mjs
node --import tsx tools/brake-descent.mjs
node --import tsx tools/signal-queues.mjs
node --import tsx tools/transit-traffic.mjs
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --avenue --hour=13
node tools/structures.mjs http://127.0.0.1:5173/ --avenue --rain --hour=17
node tools/structures.mjs http://127.0.0.1:5173/ --avenue --hour=21
node tools/structures.mjs http://127.0.0.1:5173/ --signals
node --import tsx tools/signal.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --avenue --high
```

## Semáforos y frenada por rueda

El 22 de diciembre de 2026 pasaron 108 pruebas de Node, cuatro de Python y la compilación. Vite avisó del tamaño del módulo que incluye Three.js, de 593,23 kB antes de la compresión de transporte. La red sigue en map-261220.

### Frenada

El [modelo de rueda](../core/vehicle.ts) usa la velocidad angular de la integración anterior y el avance longitudinal local para estimar la tendencia al bloqueo. A 120 Hz cada canal puede reducir, mantener o recuperar el esfuerzo de freno. Por debajo de 1,6 m/s deja de modular. Durante la intervención, el exceso de giro respecto al solicitado puede reducir hasta un 62 % la demanda del lado que agrava ese giro. El momento proviene de las fuerzas en las ruedas. El freno de mano sigue bloqueando el eje trasero.

El uso de la velocidad de rueda y la modulación de presión se apoya en la [descripción de Bosch](https://www.bosch-mobility.com/en/solutions/braking-systems/antilock-braking-system/) y el [estudio de un sistema genérico de la NHTSA](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13497a_812574_hydraulicbrakingsystem.pdf#page=35). Los coeficientes son propios del modelo. Los canales expresan la acción hidráulica como fuerza equivalente en el neumático. Faltan latencias de sensores, dinámica completa de las válvulas y calibración por vehículo.

El [banco de frenada](../tools/abs.mjs) probó las doce configuraciones en llano, punto muerto, sin corrección de volante, con demanda plena, a 30, 60 y 90 km/h hacia delante y a 15 km/h hacia atrás. Hubo 192 detenciones. La adherencia desigual se mantuvo bajo las mismas dos ruedas durante todo el ensayo, incluso con desplazamiento lateral. Es una condición sintética. La tabla muestra el compacto automático desde 60 km/h, sin tiempo de reacción.

| Superficie | Recorrido | Desvío lateral | Pasos con reducción de presión, DI / DD / TI / TD |
|---|---:|---:|---|
| Asfalto seco | 15,66 m | 0 m | 0 / 0 / 0 / 0 |
| Asfalto mojado | 22,92 m | 0 m | 29 / 29 / 24 / 24 |
| Pintura mojada a la izquierda y asfalto mojado a la derecha | 28,62 m | +0,55 m | 38 / 13 / 46 / 8 |
| Superficies intercambiadas | 28,62 m | −0,55 m | 13 / 38 / 8 / 46 |

Sin la corrección de guiñada, el mismo ensayo con pintura a la izquierda había dado 26,98 m y +1,53 m. La reducción del desvío alarga aquí la frenada. A 90 km/h, el peor desvío de las doce configuraciones bajó de 9,30 a 1,90 m. Es suficiente para salirse de un carril. Falta validar la respuesta con mediciones externas. Se repitieron también los doce descensos sintéticos de diez minutos al −22 % y los [42 recorridos a los municipios](recorridos.md) sin recolocaciones.

### Cruces y práctica

Las [pruebas](../tests/signals.test.ts) comprobaron las seis aproximaciones, la correspondencia entre pintura y puntos de contacto, la parada de los agentes antes de la barra y su reanudación. Se muestreó un ciclo de 58 s a 30 Hz para comprobar que los peatones cruzan sin saltos ni luz verde para los coches. Se comprobaron los volúmenes del [edificio oriental](palmas.md#pasos-semaforizados), la plaza, el estacionamiento y los rebajes. Se probaron las salidas prematuras, una parada insuficiente y dos ejecuciones de la demostración con la física a 120 Hz.

La prueba adicional de generación de tráfico reveló que algunos coches aparecían demasiado cerca de la línea para detenerse. En 1.500 inicializaciones con cinco puntos de observación se encontraron 70 de 1.457 turismos de aproximación con menos de 3,5 m entre su centro y la línea. El generador ahora reserva 3,1 m más la distancia de frenada desde 2 m/s a 2,5 m/s². En la repetición, los 1.398 turismos de aproximación cumplieron ese margen de 3,9 m.

Se [ensayaron 60 colas](../tools/signal-queues.mjs) de dos o tres coches con separaciones iniciales de 8 m entre centros y velocidades entre 1,63 y 3,70 m/s. A 30 Hz no se observaron contactos con el peatón ni entre coches consecutivos en el acceso. El margen mínimo estimado de la fila a la pintura fue de 0,29 m. En todos los casos los coches salieron del tramo de aproximación en los 14 s posteriores al verde. Un escenario artificial con coches insertados a menos de 6 m del nodo llegó a rebasar la barra en 0,68 m. El filtro afecta a las nuevas apariciones y no corrige situaciones impuestas con distancia insuficiente.

En Chrome se generaron 15 vistas en seco a las 12 h y 15 con lluvia a las 19 h. Las posiciones de cámara de inspección son exclusivas de la prueba. Ninguna de las posiciones de vehículo ensayadas ni los coches aparcados en un radio de 120 m invadían las huellas de edificio cargadas. Se revisó visualmente una muestra. Las fachadas, el terreno y la iluminación de las calles adyacentes aún presentan diferencias visibles respecto a la ciudad.

Se completaron la [demostración](uso.md#semáforos-en-hoya-del-enamorado) y una práctica en lluvia con un mando emulado. El informe registró 24,5 km/h de máxima, 15,8 s de espera y 1,7 m hasta la línea. Se conservó al recargar. Al repetir acelerando con el teclado se rechazó el intento por superar los 30 km/h. También se ensayaron los ocho controles táctiles en 390 × 844 y 844 × 390, y el estacionamiento de Hoya con consulta del historial y repetición. No se conectó un volante físico.

En Electron de desarrollo con Mac M2 Max, calidad alta y 1920 × 1080 se observaron 49,3 y 119,5 llamadas por segundo a `requestAnimationFrame` en exterior y cabina durante dos ventanas de seis segundos con el coche detenido. El primer intervalo incluye carga inicial y coincide con otras pruebas. Estas cifras no representan el rendimiento sostenido en movimiento. En una ejecución aparte se grabó `release/Semaforo-Hoya.mp4` con 813 muestras de pantalla. Se verificaron 982 fotogramas H.264 a 1600 × 900 y 30 fps, 32,73 s de duración. El vídeo se conserva localmente.

### Reproducción

Después de [preparar los datos](palmas.md#regeneración-local), ejecutar en la raíz. Las pruebas web necesitan Chrome y el servidor de desarrollo abierto en otra terminal con `npm run dev`.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/abs.mjs
node --import tsx tools/signal-queues.mjs
node --import tsx tools/brake-descent.mjs
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --signals
node tools/structures.mjs http://127.0.0.1:5173/ --signals --rain --hour=19
node --import tsx tools/signal.mjs http://127.0.0.1:5173/
node tools/parking-touch.mjs http://127.0.0.1:5173/ --signals
node tools/parking.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --signals
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --signals
```

## Fondos del Segura y transferencia lateral

Esta sección recoge la versión anterior de dos carriles, conservada para el circuito de Academia. Para la vía en conducción libre consulta [la revisión de las plazas en espiga](#aparcamiento-y-adherencia-en-fondos-y-hoya).

El 22 de diciembre de 2026 pasaron 99 pruebas de Node, cuatro de Python y la compilación con la red map-261220. Vite mantiene un aviso de tamaño por el módulo que incluye Three.js, de 592,46 kB sin comprimir. El [tramo](palmas.md#fondos-del-segura) y la [práctica](uso.md#cambio-de-carril-en-fondos-del-segura) están incluidos en la compilación web. Las descargas de escritorio 0.3.0 corresponden a una revisión anterior.

### Física

El modelo de [transferencia lateral](../core/vehicle.ts) separa una fracción directa del 28 % y una respuesta amortiguada del 72 % con un grado de libertad de balanceo. Se integra a 120 Hz con precarga al aparecer en un peralte. La reacción del muelle y el amortiguador redistribuye la carga entre lados. El máximo de fuerza lateral de cada neumático se reduce de forma progresiva si la fuerza vertical supera el valor estático. La forma del modelo toma como referencia conceptual el [apartado 4.5.3 del compendio de dinámica de vehículos de Chalmers](https://publications.lib.chalmers.se/records/fulltext/253045/253045.pdf#page=230). El reparto, la frecuencia, el amortiguamiento y la sensibilidad a carga son parámetros de simulación pendientes de medición.

| Ensayo controlado | Resultado en el modelo |
|---|---|
| 12 vehículos, asfalto seco y mojado, dos sentidos, una oscilación de 2,4 s al 24,5 % de dirección desde 50 km/h | 48 ejecuciones en punto muerto. Picos de aceleración lateral de 2,20 a 2,96 m/s² y de balanceo visible de 0,57 a 1,02°. El cambio de signo de la aceleración equivalente de transferencia se produjo entre cero y dos pasos después de la aceleración lateral |
| Cargas en la misma prueba | Mínimo observado de 1.460 N. La suma de las cuatro cargas se mantuvo igual al peso en llano con una tolerancia de 0,00001 N. Se comprobó la simetría de las magnitudes al invertir el volante |
| Descenso sintético de diez minutos al −22 %, objetivo de 60 km/h, seguido de tres minutos de enfriamiento en llano | Las doce configuraciones alcanzaron máximos de 389 a 409 °C por vehículo. La temperatura final de cada rueda descendió con respecto al fin de la bajada. El regulador mantuvo el error de velocidad por debajo de 1 m/s durante el descenso |
| [21 destinos desde Hoya del Enamorado](recorridos.md) en seco y mojado | 42 llegadas sin recolocaciones. Suma de 621,84 km por condición. Se comprueba la continuidad de conducción sin tráfico ni evaluación de señales |

La bajada en punto muerto es una prueba numérica para aislar el trabajo de los frenos. Se trata de un perfil artificial. No constituye una recomendación de conducción ni una medición de resistencia térmica real.

### Geometría y tráfico

Las [pruebas de núcleo](../tests/fondos.test.ts) comprobaron las 82 franjas centrales y sus huecos, las transiciones con los dos tramos vecinos, la separación de 36 vehículos estacionados, los dos bordillos con las doce carrocerías y la restauración de la dinámica lateral. La demostración del compacto en seco y mojado completó el cambio en torno a 23,1 s. Se rechazaron la invasión prematura, la falta de aviso, la cancelación antes de terminar, el contacto y la salida de la zona.

En conducción libre, el [controlador](../core/passing.ts) se limita a este tramo de sentido único. Ante un vehículo detenido o lento comprueba el espacio actual y una proyección a 3,6 s. Espera al menos 0,95 s con el intermitente y utiliza 32 m de transición para cada desplazamiento lateral. Los 36 encuentros individuales de la prueba de núcleo incluyen tres velocidades del otro vehículo. Se comprueban también tres situaciones en las que el carril izquierdo no está disponible.

En la primera ejecución del [ensayo con tres vehículos](../tools/passing.mjs), tres coches se quedaron sin espacio para iniciar el desplazamiento al despejarse el carril. Se corrigió la distancia de espera y se prolongó la observación hasta el extremo de la recta para registrar dos retornos tardíos. En 96 escenarios con orden y separación iniciales variables, a 24, 30 y 60 Hz para el tráfico, se comprobaron 288 salidas y 288 retornos sin solapes de las carrocerías. Quedan por validar el comportamiento ante cambios repentinos de trayectoria, las colas más largas y las intersecciones vecinas.

### Práctica y renderizado

En Chrome, la [secuencia automatizada](../tools/change.mjs) abrió el lugar desde el mapa, observó la demostración y completó la práctica con lluvia, ejes de mando simulados y la tecla Z. El informe registró 140 m en 23 s, un máximo de 24,7 km/h y 24 km/h cuando la primera esquina cruzó la línea. Llevaba 2,6 s señalizando y había 22,2 m libres. Se recuperó el mismo informe después de recargar. Al repetir y girar hacia el carril ocupado se rechazó el intento. Se comprobaron los ocho botones táctiles por emulación a 390 × 844 y 844 × 390.

![Comprobación de la izquierda antes del cambio en la demostración](media/cambio-espejo.jpg)

Se verificaron nueve posiciones en calidad alta a las 14 h con cielo despejado, las 17 h con lluvia y las 21 h en seco. Se comprobaron la carga del conjunto deportivo, los troncos, la ausencia de edificios en la salida o en los coches estacionados próximos y los errores de consola. La revisión de la imagen detectó un nombre reservado en el programa de sombreado. Se corrigió y se repitieron las capturas. Las nubes emplean dos capas y una muestra en dirección al sol. La posición aparente del disco solar es independiente del límite de inclinación de las sombras. Las luminarias de esta calle proyectan manchas de luz aproximadas.

En Electron arm64 de desarrollo sobre M2 Max, calidad alta y 1920 × 1080, el coche permaneció frenado al comienzo de la práctica. En dos ventanas consecutivas de seis segundos se midieron 106,7 FPS en exterior y 119,4 FPS en cabina, con percentiles 95 de intervalo de 9,6 y 10,3 ms. Son medidas locales de presentación con el coche detenido. El vídeo local `release/Fondos-del-Segura.mp4` contiene una demostración completa, con 615 capturas de la aplicación codificadas en 751 fotogramas H.264 a 1600 × 900 y 30 FPS. La duración medida es de 25,03 s. La grabación cambia entre exterior, cabina y capó.

### Reproducción de esta revisión

Con las fuentes locales verificadas y el servidor de Vite en el puerto 5173, se pueden ejecutar las pruebas desde la raíz. La grabación requiere FFmpeg y una ruta de salida libre.

```sh
.venv/bin/python geo/fondos.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node --import tsx tools/lane-response.mjs
node --import tsx tools/brake-descent.mjs
node --import tsx tools/passing.mjs
node tools/municipalities.mjs
node --import tsx tools/change.mjs http://127.0.0.1:5173/
node tools/parking-touch.mjs http://127.0.0.1:5173/ --change
node tools/parking.mjs http://127.0.0.1:5173/
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/
node --import tsx tools/rain.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=14
node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=21
node tools/structures.mjs http://127.0.0.1:5173/ --fondos --hour=17 --rain
electron=node_modules/electron/dist/Electron.app/Contents/MacOS/Electron
node tools/desktop-test.mjs "$electron" --local --high --change
node tools/film.mjs "$electron" --local --change
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration release/Fondos-del-Segura.mp4
```

## Lluvia en el Arena y frenos

El 22 de diciembre de 2026 pasaron 91 pruebas de Node, cuatro de Python y la compilación. Vite mantiene un aviso de tamaño por el módulo que incluye Three.js, de 591,79 kB sin comprimir. La regeneración de [matias.json](../core/matias.json) a partir de las fuentes locales conservó el SHA-256. Se documentan por separado [los perfiles, las huellas y las decisiones de reconstrucción](palmas.md#matías-vega-guerra-y-el-paso-del-arena).

### Trabajo y temperatura por rueda

El pedal alimenta una presión común de primer orden, con constantes de subida y bajada de 48 y 31 ms. En cada rueda se integra el producto del par de frenado efectivo por el giro. Se separa la recuperación eléctrica y se incluye el trabajo del freno selectivo. El modelo no asigna al disco el calor del contacto de un neumático bloqueado con la carretera. La presión, la temperatura y la potencia se conservan en las muestras del historial. Las muestras antiguas usan valores iniciales cuando faltan esos campos.

Cada conjunto se aproxima mediante una masa térmica uniforme, con el 0,65 % de la masa del vehículo por freno delantero y el 0,45 % por trasero, y calor específico de 480 J/(kg·K). La diferencia respecto a 20 °C decae con un coeficiente de 0,0028 más 0,00032 veces la rapidez en m/s. La capacidad de frenado mecánico baja linealmente del 100 % al 58 % entre 340 y 585 °C. Se tomaron como referencia general el [balance de calor en un disco](https://doc.comsol.com/6.3/doc/com.comsol.help.models.heat.brake_disc/brake_disc.html) y las [limitaciones del modelado térmico](https://www.mdpi.com/1996-1073/13/1/203). Todos los parámetros de esta aproximación son estimados. Falta instrumentar vehículos, medir la ventilación y resolver hidráulica por rueda, gradientes térmicos y temperatura del líquido.

El [ensayo a 120 Hz](../tests/arena.test.ts) usa el compacto en punto muerto en una superficie horizontal con freno de servicio al máximo desde el primer paso. Las distancias excluyen el tiempo de reacción del conductor. La fila a 580 °C parte de un estado impuesto para comprobar la pérdida de eficacia.

| Velocidad inicial | Asfalto | Temperatura inicial | Distancia | Delanteros al parar | Traseros al parar |
|---|---|---:|---:|---:|---:|
| 60 km/h | Seco | 20 °C | 15,97 m | 36,9 °C | 27,2 °C |
| 60 km/h | Mojado | 20 °C | 24,20 m | 35,7 °C | 29,1 °C |
| 100 km/h | Seco | 20 °C | 43,39 m | 66,3 °C | 39,2 °C |
| 100 km/h | Seco | 580 °C | 70,99 m | 601,3 °C | 585,1 °C |

Los [42 recorridos](recorridos.md) en seco y mojado terminaron sin recolocaciones. En el primer ensayo de la glorieta, el retardo de presión redujo la separación mínima a menos de 6 m en mojado. Se adelantó 35 cm el objetivo de parada del conductor de demostración. Se mantuvo la prueba de separación. En Chrome se repitió la segunda salida de Lomo San Lázaro con espera de 7,2 s y señalización. En Manuel de Falla se completó el ejercicio en lluvia y se detectó el intento sin detención. En el estacionamiento por teclado en Hoya del Enamorado se recorrieron 7 m marcha atrás sin contactos, con 25 cm libres junto al bordillo y 12 cm hasta el carril.

### Carril bici y demostración

Se comprobaron los bordillos y el rebaje con los doce coches. En 36 ensayos de 90 s a 30 Hz con semillas distintas, tres densidades y observador fijo, se iniciaron 102 cruces y se registraron 48 ciclistas que se detuvieron y reanudaron la marcha. No se detectaron solapamientos de los ciclistas entre sí, con el peatón ni con los turismos, ni de estos últimos con el peatón del paso. El ensayo no mide choques entre turismos, tiempos reales de cesión ni la red de vías ciclistas de la ciudad.

En Chrome local, la demostración y el [ejercicio con mando simulado](../tools/rain.mjs) completaron el cruce en unos 29 s de simulación. El informe del ejercicio registró 79 m, máxima de 27,8 km/h, margen de 3,1 m y espera de 10,9 s. Se comprobó el historial tras recargar y se detectó una salida sin luces ni limpiaparabrisas. Se pulsaron los dos botones en emulación táctil y se verificó el centro de los seis controles a 390 × 844 y 844 × 390. Son pruebas de navegador sin dispositivos físicos. Se comprobaron 15 vistas técnicas en seco y 15 con lluvia, incluida una de control fuera del sector en cada serie.

![Paso desde la cabina durante la demostración](media/lluvia-cabina.jpg)

En Electron arm64 de desarrollo sobre M2 Max, a 1920 × 1080 y calidad alta, se mantuvo el coche frenado en la salida bajo lluvia con luces y limpiaparabrisas. En dos ventanas consecutivas de seis segundos se midieron 109,5 FPS en exterior y 120,1 FPS en cabina. Los percentiles 95 de intervalo entre cuadros fueron 9,7 y 10,2 ms, respectivamente. Son periodos breves sin desplazamiento del jugador. La grabación independiente `release/Lluvia-Arena.mp4` contiene la demostración real, con cambio de cámara y sin audio. Se usaron 767 capturas temporizadas y se verificaron 922 fotogramas H.264 a 1600 × 900 y 30 FPS, con duración de 30,73 s.

### Reproducción local

Con dependencias instaladas, datos preparados y el servidor de Vite en el puerto 5173 para las pruebas de Chrome, se usaron los siguientes comandos. La grabación requiere FFmpeg y una ruta de salida libre.

```sh
.venv/bin/python geo/matias.py
.venv/bin/python -m unittest discover geo
npm test
npm run build
node tools/municipalities.mjs
node --import tsx tools/cycle-traffic.mjs
node --import tsx tools/rain.mjs http://127.0.0.1:5173/
node tools/parking-touch.mjs http://127.0.0.1:5173/ --rain
node tools/parking.mjs http://127.0.0.1:5173/
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/
node --import tsx tools/braking.mjs http://127.0.0.1:5173/
node tools/structures.mjs http://127.0.0.1:5173/ --venues
node tools/structures.mjs http://127.0.0.1:5173/ --venues --rain
electron=node_modules/electron/dist/Electron.app/Contents/MacOS/Electron
node tools/desktop-test.mjs "$electron" --local --high --arena --rain
node tools/film.mjs "$electron" --local --rain
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration release/Lluvia-Arena.mp4
```

## Marcha atrás y diferencial

El 22 de diciembre de 2026 pasaron 83 pruebas de Node, cuatro de Python y la compilación. Vite mantiene el aviso por tamaño del módulo que incluye Three.js, de 590,19 kB antes de comprimir. La regeneración de [patios.json](../core/patios.json) conservó el SHA-256. Las [fuentes y limitaciones de las dos calles](palmas.md#patios-de-hoya-y-quince-de-noviembre) se documentan aparte.

### Física de los doce coches

Se calcula el régimen de transmisión a partir de la media de velocidades angulares del eje motriz. En los coches de tracción total el reparto entre ejes es fijo al 50 %. Se resuelve la reserva longitudinal después de estimar carga y deriva de las cuatro ruedas. El [diferencial abierto](https://www.eaton.com/us/en-us/products/differentials-traction-control/open-differential.html) aplica el mismo par a ambos semiejes. Se añade [frenado de la rueda con menos adherencia](https://www.fromtheroad.ford.com/ca/en/articles/2026/maverick-hybrid-awd-upgrades) durante la aceleración. Se limita la intervención a una fuerza equivalente a 0,31 veces el peso del vehículo. El límite es una elección de simulación. Esta revisión anterior a la práctica bajo lluvia no incluía la respuesta de presión ni el modelo térmico de frenos.

* En el primer ensayo en seco con la fuerza limitada por la rueda de menor reserva, hubo 22 recolocaciones en siete rutas. Con la intervención selectiva, los [42 trayectos insulares](recorridos.md) llegaron sin recolocaciones con los mismos criterios de seguimiento. Se acumularon 621,83 km por clima en rutas que comparten tramos. Queda por contrastar la inclinación de las rampas derivadas del terreno. Se excluyen tráfico, obstáculos urbanos y renderizado.
* En el primer paso a plena carga sobre pintura y asfalto mojados, el eléctrico entregó 736 N·m por semieje delantero y 205 N·m de freno selectivo en la izquierda. Las fuerzas resultantes fueron 1.563 y 2.166 N. Se comprobó el sentido del par y el límite de adherencia en avance y retroceso.
* El [ensayo a 120 Hz](../tests/reverse.test.ts) condujo cada configuración en seco y en mojado. La maniobra usa los pedales, la transmisión y la dirección del modelo. Anticipa el contravolante según la batalla y el giro alcanzado. Las 24 maniobras acabaron sin contacto con los coches aparcados ni con el bordillo. El máximo fue de 3,21 km/h y la duración máxima de 13,95 s. Al terminar, los márgenes al bordillo fueron de 9,83 a 26,84 cm, el menor hueco trasero fue de 62,78 cm y el desvío angular máximo de 0,473°. Es una salida fija con el hueco simulado de 8 m, sin tráfico.

### Cabina y mandos

La [cámara trasera](../apps/web/reverse.ts) renderiza la escena en una textura de 512 × 300 y proyecta las dos esquinas del parachoques siguiendo el arco del eje trasero. El sistema de [proximidad](../core/proximity.ts) lanza 17 rayos por cada uno de los cuatro sensores contra las cajas orientadas de los vehículos en el mismo nivel. Se comprobaron obstáculos oblicuos, laterales, fuera del alcance y en otro nivel. El tono continuo con un obstáculo simulado a 21 cm por la izquierda produjo amplitudes eficaces de 0,0626 y 0,0114 en los canales izquierdo y derecho a 48 kHz, sin saturación.

En Chrome local, la [prueba de mandos](../tools/reverse.mjs) configuró dirección, gas, freno, embrague, marcha atrás y freno de mano con tres dispositivos simulados. Las entradas analógicas se generaron fuera del navegador a partir del controlador de la demostración. Se recuperó el último informe tras recargar la página. Las tres sesiones terminaron sin contactos ni calados. No se usaron periféricos físicos.

| Ejercicio | Clima | Marcha atrás | Margen al bordillo | Desvío |
|---|---|---:|---:|---:|
| SUV grande | Despejado | 7,6 m | 10 cm | 0,4° |
| Furgoneta ligera | Lluvia | 7,7 m | 14 cm | 0,4° |
| Eléctrico urbano | Lluvia | 7,1 m | 22 cm | 0,5° |

El compacto automático completó el ejercicio con teclado y reloj controlado en Chrome. Hubo 7 m de retroceso, 21 cm de margen al bordillo y cero contactos. Se recuperó el informe tras recargar y se detectó una repetición interrumpida. En vista táctil se comprobó la respuesta de los ocho controles a 390 × 844 y 844 × 390, el inicio de la marcha y la interrupción de la práctica.

En Edge 159, Firefox 162 y WebKit 27.2 se abrió la práctica, se cambió a la vista del conductor, se inició el retroceso y se generó un informe en cada motor. WebKit no equivale a una prueba en Safari.

Se comprobaron once vistas de cabina y exterior al mediodía y otras once a las 23 h, incluidos los asientos, retrovisores, cambio de marcha y desconexión de la ayuda. Se corrigió la actualización de la textura del cuadro al cambiar de marcha. El ensayo comprueba la extensión del texto iluminado y el avance de versión de la textura para tolerar diferencias de suavizado entre rasterizadores. El sensor calculó 1,385 m en la colocación conocida. Las 22 vistas independientes de las calles, en seco y lluvia, comprobaron la carga de 54 troncos en Hoya y tres en Quince de Noviembre, con ida a la GC-60 y regreso. Se ensayó la separación del vehículo tras un impacto oblicuo en un tronco y la trayectoria de los doce coches en ambas direcciones de Quince de Noviembre.

En Electron arm64 de desarrollo sobre M2 Max, a 1920 × 1080 y calidad alta, se mantuvo el compacto frenado en R en la salida de la práctica. Cada ventana duró seis segundos. La cabina incluye espejos y cámara de marcha atrás. Se activó el limpiaparabrisas con lluvia.

| Vista | FPS en seco | P95 en ms | FPS con lluvia | P95 en ms |
|---|---:|---:|---:|---:|
| Exterior | 115,44 | 10,2 | 119,87 | 10,2 |
| Conductor | 107,46 | 9,9 | 113,79 | 10,2 |

Son intervalos breves con el coche inmóvil. La grabación local independiente `release/Cabina-Hoya.mp4` contiene la demostración en Electron, con cambio de vista y sin sonido. Se usaron 374 capturas temporizadas y se verificó el vídeo H.264 de 15,03 s a 1600 × 900 y 30 FPS. La [captura del SUV](media/cabina-hoya.jpg) procede de la sesión de Chrome. Los paquetes públicos 0.3.0 se mantienen en la versión anterior.

Para reproducir las comprobaciones del navegador con el servidor de desarrollo abierto en otra terminal, usar estas órdenes desde la raíz. Los ensayos de vistas y sonido importan módulos de desarrollo. Las pruebas de Electron leen la última compilación.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node --import tsx tools/municipalities.mjs
url=http://127.0.0.1:5173/
node --import tsx tools/reverse.mjs "$url"
node tools/parking.mjs "$url"
node tools/parking-touch.mjs "$url"
node tools/reverse-view.mjs "$url"
node tools/reverse-view.mjs "$url" --night
node tools/acoustics.mjs "$url"
node tools/structures.mjs "$url" --patios
node tools/structures.mjs "$url" --patios --rain
node tools/browsers.mjs "$url" --reverse
electron=node_modules/electron/dist/Electron.app/Contents/MacOS/Electron
node tools/desktop-test.mjs "$electron" --local --high --reverse
node tools/desktop-test.mjs "$electron" --local --high --reverse --rain
node tools/film.mjs "$electron" --local --reverse
```

## Guaguas y respuesta lateral

Revisión de la web del 22 de diciembre de 2026. Se completaron 77 pruebas de Node, cuatro de Python y la compilación. Vite mantiene un aviso de tamaño del módulo de coches y Three.js de 590,16 kB antes de comprimir. Se regeneró [transit.json](../core/transit.json) con el mismo SHA-256. Los [datos de Albahaca](palmas.md#línea-35-y-calle-albahaca) incluyen las fuentes, las medidas y las limitaciones de las paradas.

### Tráfico y geometría

* [Dos recorridos sin otros vehículos](../tests/transit.test.ts) recorren las dos secuencias de vías de la 35. Cada vehículo efectúa cuatro paradas de unos nueve segundos a 30 Hz con puertas abiertas solo en reposo. Se comprueban frenada, señalización, descenso lateral, bordillos, trece coches estacionados y separación de las catorce siluetas del recinto occidental. Hay pruebas independientes de seguimiento de un vehículo detenido, de espera ante un paso ocupado y de incorporación con un turismo al lado.
* El primer barrido de la carrocería dio un exceso de unos 7 cm sobre el bordillo en el lado este. Tras desplazar la detención hacia el carril, las esquinas quedaron dentro de los límites simulados. Las doce carrocerías del jugador se probaron en ambos bordillos y en el rebaje. En los dos pasos se probaron las fuerzas sobre pintura y asfalto en los centros de las franjas y sus huecos.
* La primera versión del [ensayo con tráfico](../tools/transit-traffic.mjs) reprodujo 120 sesiones de 90 s, 20 por parada, con tres densidades y observador fijo fuera de la carretera. El primer barrido de 120 detectó cinco sesiones con solapes. Se anticipó la cesión en glorietas y tramos cortos y se corrigió la distancia de seguimiento en curva. En la repetición final hubo 120 visitas a la parada observada y cero solapes de las envolventes de las guaguas entre sí o con turismos activos. Se añaden 24 encuentros de 36 s con el jugador detenido en las dos salidas.
* Estos ensayos no excluyen bloqueos, solapes entre turismos o problemas con otras semillas, peatones o un conductor en movimiento. El tráfico regional y los horarios no se han calibrado. El embarque es una animación local en 663 y 670. La trayectoria central se suaviza y se muestrea por longitud de arco. El modelo de guagua de 10,4 × 2,48 m con 5,2 m de batalla usa aceleración limitada y una envolvente orientada. La simulación se detiene antes del extremo del trazado y retira el vehículo cuando se aleja el jugador.

### Neumáticos y conducción

Se añadió un retardo de primer orden al desarrollo de la fuerza lateral de cada neumático, antes de limitar las fuerzas combinadas según la adherencia. La longitud de relajación usa el ajuste de la [ecuación 6 y la tabla 2 de Sensors 22, 6380](https://www.mdpi.com/1424-8220/22/17/6380). Se acotan los parámetros del ajuste a 2–6 kN y 30–70 km/h y se reduce progresivamente el retardo hasta anularlo a 3 m/s para maniobras lentas. Son decisiones de modelado, sin calibración individual de los coches.

A 60 km/h y 4 kN, la longitud calculada es de 0,714 m. Se verificó el 63,2 % de la fuerza de destino tras esa distancia en 1, 6 y 36 subpasos. Se comprobó el límite de fuerza al pasar a pintura mojada con carga asimétrica. Los [42 recorridos a los 21 municipios](recorridos.md) se completaron sin recolocaciones, 621,84 km acumulados en cada clima con tramos compartidos. Este ensayo aísla la conducción y el terreno.

### Aplicación

En Chrome local se probaron 14 vistas en seco y 14 con lluvia, incluida la salida a la GC-60 y la vuelta a Albahaca. Se comprobó la descarga de postes y vehículos, la visibilidad de las puertas y la posición de los coches estacionados respecto a edificios. Una inspección visual mostró que un vehículo del recinto atravesaba la valla. Se ajustó la acera occidental y se repitieron los encuadres. El audio sin salida a 48 kHz distinguió el lado del motor y el accionamiento neumático. El canal próximo dio una amplitud eficaz de 0,029 con puertas cerradas y 0,083 en movimiento.

En la [práctica de la guagua](uso.md#salida-de-una-guagua) se comprobó la demostración en seco en Chrome y Electron. En Chrome, con lluvia y mando simulado, el compacto recorrió 77 m, alcanzó 21,5 km/h, dejó 5 m hasta la trasera y esperó 10,8 s después del primer segundo detenido. La distancia final al paso fue de 2 m. Se recuperó el informe tras recargar y se verificó un intento fallido al omitir la espera. Edge 159, Firefox 162 y WebKit 27.2 abrieron Albahaca, aceleraron y generaron informes. WebKit no equivale a una prueba en Safari.

La grabación local `release/Guagua-35.mp4` procede de 883 capturas de la demostración en Electron, con vista exterior y de cabina. El archivo H.264 dura 35,4 s, con 1.062 fotogramas a 1600 × 900 y 30 FPS, sin pista de audio. Para medir el rendimiento se ejecutó por separado la compilación local con Electron arm64 a 1920 × 1080 y calidad alta en el M2 Max. Cada intervalo de seis segundos en Albahaca empezó después de acelerar y detener el coche. La conducción continua, los equipos de gama baja y la red completa necesitan más ensayos.

| Clima | FPS exterior | Percentil 95 | FPS cabina | Percentil 95 |
|---|---:|---:|---:|---:|
| Despejado | 120,10 | 10,1 ms | 119,91 | 10,3 ms |
| Lluvia | 120,10 | 10,3 ms | 120,14 | 10,2 ms |

Para repetir los ensayos con los datos del mapa y el servidor local preparados, ejecutar desde la raíz del proyecto.

```sh
node --import tsx tools/transit-traffic.mjs
node tools/bus-view.mjs http://127.0.0.1:5173/
node tools/bus-view.mjs http://127.0.0.1:5173/ --rain
node --import tsx tools/transit.mjs http://127.0.0.1:5173/
node tools/acoustics.mjs http://127.0.0.1:5173/
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/ --bus
npm run build
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --bus
node tools/desktop-test.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --high --bus --rain
```

## Frenada y estanques de Siete Palmas

Revisión de la web posterior a 0.3.0 del 22 de diciembre de 2026. Pasaron 64 pruebas de Node, cuatro de Python, la compilación, Prettier y Ruff en los archivos de código modificados. Se regeneraron los tres JSON de parque, estanques y reductores con los mismos SHA-256. Vite mantiene el aviso por tamaño del módulo de coches y Three.js, 590,15 kB antes de comprimir.

### Respuesta de la suspensión

Se comprueban los 145 [perfiles activos](palmas.md#manuel-de-falla-y-reductores), su continuidad sobre ambos brazos de cada vía y los materiales en el centro de las franjas. La pendiente se integra sobre la [huella orientada de cada neumático](ingenieria.md#contacto-sobre-los-reductores) y se proyecta en el sistema del coche. Cada esquina del chasis sigue el perfil con muelle y amortiguación distinta en compresión y extensión. La aceleración vertical modifica la carga que limita la fuerza de fricción. El desplazamiento medio y las diferencias entre ruedas orientan la carrocería, la cámara y los espejos. Se sintetiza el golpe según la velocidad relativa. Los topes y coeficientes son estimaciones. No se resuelve el vuelo de un neumático ni se han calibrado los resortes en coches físicos.

La prueba a 120 Hz usa el primer paso de Manuel de Falla con el terreno base nivelado para aislar el resalto. Se hicieron 48 pasadas con las doce carrocerías, ambos sentidos de marcha a 7 m/s, en seco y mojado. Se comprueba el orden de los ejes, la pérdida de velocidad en punto muerto, la recuperación, la carga no negativa y el círculo de adherencia. Con el compacto también se compararon dos velocidades iniciales en seco.

| Velocidad | Primera rueda delantera y trasera en contacto, pasos de simulación desde cero | Elevación máxima de la carrocería | Pico de carga total respecto al peso |
|---|---:|---:|---:|
| 18 km/h | 52 y 118 | 11,76 cm | 1,23 |
| 50 km/h | 19 y 41 | 12,57 cm | 1,68 |

El segundo caso se repitió con resultados idénticos. En una aproximación oblicua en mojado las delanteras entraron con cuatro pasos de diferencia. Es un ensayo numérico de sensibilidad, sin recomendación de velocidad. Otras pruebas cubren la salida inmóvil encima de la plataforma, la reducción de velocidad de un agente, el rechazo de contactos y paradas incorrectas y la recuperación de una sesión anterior a este modelo.

### Zona y práctica

* Se repitieron los [42 recorridos a los 21 destinos](recorridos.md). Todos llegaron sin recolocaciones. Solo cambió una cifra redondeada de seguimiento, de 3,16 a 3,14 en Santa Lucía de Tirajana.
* En Chrome local se probaron en seco y lluvia diez vistas por clima alrededor de los reductores y doce por clima alrededor de los estanques, con ida a la GC-60 y regreso en cada serie. Se comprobó que las huellas de edificio no invadieran los puntos de prueba ni los coches estacionados próximos. Se verificaron también los 48 centros y radios de rueda en el garaje. Una prueba independiente comprueba que la cámara de reflejos del lago excluye el subsuelo.
* En Chrome se eligieron las dos salidas, se condujo en Hoya y se completó la demostración de [Frenada progresiva](uso.md#frenada-en-manuel-de-falla). En la práctica sin tráfico, con lluvia y mando simulado, el informe registró 18,7 km/h de aproximación, una deceleración máxima en 0,5 s de 2,1 m/s², parada a 2,2 m de la rampa, cruce a 13,7 km/h y 35 mm de compresión por el resalto. Se reabrió el informe tras recargar y se repitió con teclado sin efectuar la parada. El ejercicio detectó la omisión.
* La grabación local `release/Manuel-de-Falla.mp4` procede de la demostración en Electron, con exterior y cabina, antes del último ajuste del reflejo del lago y la ocupación al norte de Hoya. Son 359 capturas temporizadas, codificadas en H.264 a 1600 × 900, 30 FPS, 14,67 s, sin audio. [Fotograma de la aproximación](media/manuel-de-falla.jpg). La [vista del lago](media/estanque.png) es una cámara de inspección de la malla, fuera del recorrido de conducción.

Se midió Electron arm64 con la compilación local en el M2 Max, a 1920 × 1080 y calidad alta en la salida inicial de Hoya. Cada intervalo de unos seis segundos cuenta llamadas de animación. Estas muestras cortas no miden estabilidad en rutas largas.

| Clima | FPS exterior | Percentil 95 del intervalo | FPS cabina | Percentil 95 del intervalo |
|---|---:|---:|---:|---:|
| Despejado | 119,94 | 10,3 ms | 119,92 | 10,2 ms |
| Lluvia | 120,06 | 9,7 ms | 116,41 | 9,8 ms |

La aplicación local para Apple Silicon `0.3.0-dev.e1ef412d49` tiene firma ad hoc verificada y una copia de dist idéntica a la compilación medida. No está notarizada. Las descargas de la versión 0.3.0 se mantienen sin cambios.

Para repetir la validación con el servidor de desarrollo abierto, utiliza un nombre de salida libre al grabar.

```sh
npm test
.venv/bin/python -m unittest discover geo
npm run build
node tools/municipalities.mjs
node tools/showroom.mjs http://127.0.0.1:5173/ --wheels
node tools/structures.mjs http://127.0.0.1:5173/ --calming
node tools/structures.mjs http://127.0.0.1:5173/ --calming --rain
node tools/structures.mjs http://127.0.0.1:5173/ --lake
node tools/structures.mjs http://127.0.0.1:5173/ --lake --rain
node --import tsx tools/braking.mjs http://127.0.0.1:5173/
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --braking release/Manuel-de-Falla.mp4
```

## Glorieta de Siete Palmas

El 22 de diciembre de 2026 se ejecutaron 56 pruebas de Node, cuatro de Python, la compilación, Prettier y Ruff sobre los archivos modificados. Se repitió la extracción de [las medidas en Lomo San Lázaro](palmas.md#glorieta-de-lomo-san-lázaro) con el mismo SHA-256 `a8812f9cecd99756373d1c3de5bb789224cbb2477ed7b2a449a73ae1e7ac8aa6`. Vite avisa del módulo de vehículos y Three.js de 587,63 kB sin comprimir.

* A 120 Hz, el compacto de la demostración completó la segunda salida en 28,17 s en seco y 28,56 s en mojado. Se dejó frenar hasta el segundo 31. Los centros de referencia de los coches mantuvieron más de 6 m de separación y no hubo contacto de las carrocerías. Se probaron las doce configuraciones ante el bordillo circular y la orientación y el recorrido diferencial de las ruedas de tráfico. Su movimiento visual se deriva de las posiciones sucesivas. El otro coche sigue una trayectoria cinemática.
* Se ensayaron los 16 pares de entrada y salida de la glorieta con un agente individual a 30 Hz. Ninguna muestra superó los umbrales de 4,6 m/s de desplazamiento o 1 rad/s de giro. En diez encuentros con dos agentes, el entrante redujo, dejó circular al otro y se incorporó sin solapamiento. No se cubren todos los conflictos posibles. Las [42 sesiones municipales](recorridos.md) se repitieron tras incorporar la pintura a los contactos, sin recolocaciones. Esas sesiones se hacen sin tráfico ni renderizado.
* En una prueba adicional se soltaron cuatro turismos a la vez, uno por cada acceso, a 3 m/s. En 64 semillas se encontraron dos casos de solapamiento y siete con un coche detenido dentro de 20 m del centro a los 30 s. Un coche ya incorporado parcialmente podía pararse atravesado para ceder el paso a otro que a su vez frenaba. Se limitó la espera en el acceso hasta el punto de compromiso estimado en la trayectoria. Se conserva el freno ante un obstáculo frontal. Al repetir las 64 semillas no se detectaron solapamientos en el entorno de 24 m ni coches detenidos al final en el de 20 m. Esta prueba evalúa los cuatro turismos durante 30 s a 30 Hz sin jugador cerca.
* Chrome local abrió la salida por el selector y el buscador. Se probaron la demostración en seco en dos cámaras y la práctica con lluvia, pedal y dirección por Gamepad API simulado e intermitente con X. La secuencia de entradas se calcula fuera de la página usando el compacto y el mismo relieve. Se completaron 81 m, con 7,2 s de espera en parado, 26,6 km/h de máxima y sin incidencias. Se recuperó el informe tras la recarga y se detectó una entrada anticipada en la repetición con W. No es una prueba de periférico físico ni de la destreza de una persona.
* En las 12 vistas técnicas en seco y las 12 con lluvia se incluyen una salida a la GC-60 y el regreso al barrio para verificar la descarga y recarga. La malla de calzada de detalle alto tiene 28.650 triángulos. Ninguno de los 27 coches aparcados en las filas simuladas se detectó dentro de una huella cargada. Se corrigieron la alineación de los dos arcos de la plaza y una discontinuidad de la acera.
* En Electron arm64 de desarrollo sobre el M2 Max, a 1920 × 1080 y calidad alta, las ventanas de seis segundos de la práctica inicial de Hoya dieron 120,16 FPS en exterior y 120,02 en cabina en seco. Con lluvia se obtuvieron 120,03 y 120,09. Se midió antes de añadir la rotación visual de las ruedas de tráfico. El [fotograma de la demostración](media/glorieta.jpg) procede de la revisión con esas ruedas. El vídeo local `release/Glorieta-Siete-Palmas.mp4` dura 29,80 s a 1600 × 900 y 30 FPS, sin audio. Se codificó a partir de 743 capturas temporizadas de la sesión en Electron.

Con el servidor de desarrollo abierto se pueden repetir las pruebas desde la raíz. Para otra grabación usa un nombre de archivo libre.

```sh
npm test
npm run build
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --ring
node tools/structures.mjs http://127.0.0.1:5173/ --ring --rain
node --import tsx tools/roundabout.mjs http://127.0.0.1:5173/
node tools/film.mjs node_modules/electron/dist/Electron.app/Contents/MacOS/Electron --local --ring release/Glorieta-Siete-Palmas.mp4
```

## Parque Juan Pablo II y tipos de firme

El 22 de diciembre de 2026 se ejecutaron 47 pruebas de Node, cuatro de Python, la compilación TypeScript y Vite, Ruff sobre el extractor y Prettier sobre los módulos modificados. Todas pasaron. Vite mantiene el aviso del módulo de vehículos y Three.js de 586,58 kB sin comprimir. Dos extracciones de las [geometrías del parque](palmas.md#parque-juan-pablo-ii) produjeron el mismo SHA-256 `5922ec7c6d324086e045603ac9e7fa74d5c41faf78f1e086775bda8720a90896`.

* Chrome local abrió la salida del parque mediante el selector y el buscador. Se reprodujo la demostración en tiempo real en las vistas exterior y de cabina. En la práctica por teclado con reloj controlado, el compacto se detuvo con 3,2 m de margen, esperó 9,6 s y terminó con una máxima de 38,9 km/h. El informe se recuperó tras recargar. En la repetición sin frenar apareció el aviso por rebasar la línea antes de tiempo.
* El controlador de la demostración pasó la misma prueba física a 120 Hz en seco y con lluvia. Los márgenes fueron 0,84 y 0,81 m, con máximas de 28,84 y 28,37 km/h. Se verificaron la ausencia de contacto con el peatón, la espera, la salida de toda la carrocería y la detención final. También se ensayaron dos agentes simultáneos en sentidos opuestos y la espera del peatón ante un coche próximo.
* Se inspeccionaron nueve vistas técnicas en Chrome, incluidas las cámaras altas de la plaza y las canchas, la descarga al cambiar a GC-60 y la recarga al regresar. El conjunto en calidad alta contiene 13.190 triángulos, sin contar arbolado, cercas del recinto ni calzada. Se comprobaron ocho tramos con diferentes tipos de pavimento, cada uno en seco y con lluvia. La primera inspección mostró un árbol sobre el carril en la calle Quince de Noviembre. Tras filtrar elementos que invaden el ancho de paso se repitieron las 16 vistas y se añadió una prueba de esa posición.
* El ensayo de Electron con el directorio dist local en Apple M2 Max, calidad alta y 1920 × 1080 dio 120,09 FPS en exterior y 119,90 en cabina en seco. Con lluvia se obtuvieron 120,07 y 116,92 FPS respectivamente. Son intervalos de seis segundos, con el compacto en la salida de Hoya. Se grabó aparte la demostración del paso en `release/Paso-Juan-Pablo-II.mp4`, 26,37 s, 1600 × 900, H.264 a 30 FPS sin sonido. No se regeneraron instaladores.
* Los [42 recorridos insulares](recorridos.md) terminaron sin recolocaciones. El máximo del indicador de seguimiento llegó a 4,55 en Valsequillo. Son ensayos de seguimiento del grafo sin otros agentes y se repiten segmentos entre destinos.

![El peatón deja atrás el centro del paso en la demostración de Electron](media/hoya-paso.jpg)

### Frenada del compacto en el modelo

Salida en punto muerto a 60 km/h, terreno horizontal y freno de servicio a fondo desde el primer paso. La prueba cubre cada material de manera homogénea, incluso la pintura como caso límite. Las cifras excluyen el tiempo de reacción. Son parámetros de desarrollo sin medición instrumental en carretera. No sirven para calcular distancias de seguridad.

| Material | Metros en seco | Metros con lluvia |
|---|---:|---:|
| Asfalto | 15,31 | 23,95 |
| Hormigón | 15,99 | 25,12 |
| Losetas | 17,76 | 29,17 |
| Adoquín | 19,22 | 32,62 |
| Compactado | 19,91 | 27,63 |
| Grava | 22,22 | 29,14 |
| Tierra | 22,01 | 36,49 |
| Barro | 29,53 | 41,92 |
| Pintura | 17,11 | 32,89 |

El [modelo de firme](../core/surface.ts) distingue siete grupos adicionales al asfalto en 743 vías del extracto. Los tramos sin etiqueta útil conservan el asfalto. La adherencia de cada rueda depende de la lluvia y, en el paso de Hoya, de la pintura bajo el centro del neumático. Las dos franjas de detención y los rectángulos blancos usan la misma posición en física y gráficos. La prueba con asfalto en un lado y pintura mojada en el otro comprueba la simetría de la guiñada al invertir las superficies. Las ondulaciones pequeñas, la resistencia de rodadura, la animación de ruedas y el sonido son aproximaciones. En el resto de calzadas se usa el material del segmento activo para las cuatro ruedas.

Con el servidor de desarrollo abierto se pueden repetir los ensayos desde la raíz del proyecto. El último comando necesita ffmpeg, Electron para Apple Silicon o Intel y una ruta de vídeo libre.

```sh
npm test
npm run build
node tools/municipalities.mjs
node tools/structures.mjs http://127.0.0.1:5173/ --park
node tools/structures.mjs http://127.0.0.1:5173/ --surface
node tools/structures.mjs http://127.0.0.1:5173/ --surface --rain
node tools/crossing.mjs http://127.0.0.1:5173/
app=node_modules/electron/dist/Electron.app/Contents/MacOS/Electron
node tools/desktop-test.mjs "$app" --local --high
node tools/desktop-test.mjs "$app" --local --high --rain
node tools/film.mjs "$app" --local --crossing release/Paso-Juan-Pablo-II.mp4
```

## Estacionamiento, salida en pendiente y reflejos

El 22 de diciembre de 2026 pasaron 40 pruebas de Node, cuatro de Python, la compilación TypeScript y Vite y la comprobación de formato de los archivos de código modificados. Se mantiene el aviso del módulo de vehículos y Three.js, 586,53 kB sin comprimir. Se repitieron los [42 recorridos a 21 destinos](recorridos.md) después de cambiar la frenada y la sección de Hoya. Llegaron sin recolocaciones y las tablas redondeadas no cambiaron.

* En la prueba de estacionamiento de Node se usaron las cotas del mapa bajo cada rueda a 120 Hz, la caja automática en R y el volante de la demostración. La proyección longitudinal en marcha atrás fue de 6,96 m. El compacto terminó con 27,2 cm de margen al bordillo, 12,6 cm al carril y 0,15° de desvío, sin contacto en ningún paso. La prueba contrasta las tres huellas residenciales, la separación de los vehículos estacionados y los bordes de la carrocería en las doce configuraciones. Solo se ensayó la maniobra completa con el compacto automático.
* La primera prueba de frenada lenta durante un giro en R detectó velocidad residual de signo contrario. Se corrigió el equilibrio entre rueda bloqueada y fuerza del suelo. Se cubren ambos sentidos y los dos niveles de adherencia. La prueba de 80 km/h en llano dio 26,72 m en seco y 41,38 m en mojado. La prueba de pendiente recorre seis inclinaciones constantes entre el 4 y el 10,5 % con el compacto manual y se detiene entre los 10 y los 12 m. No hay validación instrumental en un vehículo físico.
* Chrome local reprodujo las dos demostraciones en tiempo real. En pendiente se practicó con embrague, primera y freno de mano por teclado. En la subida estimada del 5,4 % se alcanzaron 10 m con 0 cm de retroceso y sin calado. En estacionamiento se accionaron los mandos por teclado con el reloj de Playwright controlado. Una ejecución dio 21 cm de margen al bordillo, 19 cm al carril y 0,1° de desvío, sin contactos. El ensayo comprueba el objetivo y la ausencia de incidencias puntuadas. No mide destreza humana ni rendimiento de fotogramas.
* Se emuló la pantalla táctil de Chrome en 390 × 844 y 844 × 390. Un primer intento detectó que un toque muy breve podía no liberar el freno entre fotogramas. Tras corregirlo se comprobaron los ocho botones del automático, el intermitente, la selección de R, el comienzo del retroceso y el informe de objetivo pendiente al interrumpir la maniobra. Queda la prueba en dispositivos físicos.

Al recargar Chrome y abrir el historial solo apareció la práctica, con el mismo informe. Repetirla y finalizar antes de moverse dejó el nuevo objetivo pendiente. La prueba espera a que IndexedDB muestre la entrada, tras detectar que una consulta inmediata leía el diálogo vacío.

En conducción libre local Edge 159, Firefox 162 y WebKit 27.2 generaron un informe tras alcanzar 29, 28 y 28 km/h respectivamente. Para repetirlo se usó la ruta de navegadores del proyecto. El primer intento buscaba Firefox y WebKit fuera de ella. No se probó Safari.

La aplicación para Apple Silicon `0.3.0-dev.d387f41ea2` pasó la verificación de firma ad hoc y la comparación de su carpeta dist con la web compilada. Doce sesiones en el mismo perfil temporal cubrieron los doce coches y cinco climas. En M2 Max a 1920 × 1080 se contaron 720 fotogramas por intervalo de unos seis segundos desde Hoya. Se usa el tiempo entre llamadas a requestAnimationFrame. Estos intervalos no representan conducción prolongada.

| Calidad y clima | Vista | FPS medios | P95 de intervalo |
|---|---|---:|---:|
| Media, despejado | Exterior | 119,97 | 10,2 ms |
| Media, despejado | Cabina | 119,95 | 10,3 ms |
| Alta, lluvia | Exterior | 119,88 | 10,3 ms |
| Alta, lluvia | Cabina | 119,98 | 10,2 ms |

En calidad media y alta, la pintura y los cristales de los coches comparten un mapa de entorno cúbico de 128 o 256 píxeles por cara. Se dibuja una cara por actualización y se muestra el último cubo completo. Puede haber desfase en movimiento y errores de perspectiva en coches alejados. El reflejo de lluvia usa otro pase. El vídeo local Academia-Hoya.mp4 se grabó en la revisión previa al ajuste táctil, `0.3.0-dev.2a1b14facd`. Son 551 capturas de la aplicación en ejecución, codificadas en H.264, 1600 × 900, 30 FPS, 22,2 s y sin audio.

Para repetir los ensayos con Vite activo, prepara la aplicación siguiendo la [guía de ingeniería](ingenieria.md). La variable `app` es la ruta del ejecutable. Elige un nombre de vídeo libre.

```sh
npm test
.venv/bin/python -m unittest discover geo
node tools/municipalities.mjs
node tools/hill.mjs http://127.0.0.1:5173/
node tools/parking.mjs http://127.0.0.1:5173/
node tools/parking-touch.mjs http://127.0.0.1:5173/
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/
node tools/fleet.mjs "$app"
node tools/desktop-test.mjs "$app" --capture
node tools/desktop-test.mjs "$app" --capture --rain --high
node tools/film.mjs "$app" release/Academia-Hoya.mp4 --academy
```

## Reconstrucción urbana, iluminación y tren de rodaje

El 22 de diciembre de 2026 se ejecutaron 33 pruebas de Node y la compilación TypeScript y Vite. Se mantuvo el aviso de tamaño de Three.js y modelos, unos 586 kB antes de comprimir. En el sector 45_11 se generaron 507 volúmenes de fondo con las huellas simplificadas de ambas fuentes y se comprobó que las 44 piezas deportivas quedaran excluidas.

En Chrome se generaron las doce vistas de selección y se midieron las transformaciones de los neumáticos con la dirección delantera a 0,37 rad y cada rueda girada 1,28 rad. Las 48 ruedas conservaron radio, semivía, distancia al centro entre ejes y altura de reposo dentro de una tolerancia de 0,01 mm. Es una comprobación interna de las matrices. No mide la exactitud de los parámetros del coche frente a neumáticos físicos.

La aplicación local para Apple Silicon `0.3.0-dev.0f2ff854bc` pasó la verificación de firma ad hoc y su carpeta dist coincidió con la compilación. Prueba en M2 Max, 1920 × 1080, seis segundos por vista. Se utilizó el mismo compacto desde Hoya del Enamorado en dos perfiles temporales. Las cifras cuentan llamadas a requestAnimationFrame y no miden el peor caso en el centro urbano ni la tasa sostenida.

| Calidad y clima | Vista | Fotogramas | FPS medios | P95 de intervalo |
|---|---|---:|---:|---:|
| Media, despejado | Exterior | 720 | 119,95 | 10,3 ms |
| Media, despejado | Cabina | 721 | 120,12 | 10,2 ms |
| Alta, lluvia | Exterior | 721 | 120,16 | 10,2 ms |
| Alta, lluvia | Cabina | 688 | 114,66 | 10,3 ms |

Se ejecutaron doce sesiones consecutivas con las doce configuraciones de coche en el nuevo paquete. Todas las sesiones produjeron informes. Se grabó la conducción local en tres tomas mediante Electron, una salida con lluvia en Hoya y dos con tiempo despejado en Matías Vega Guerra. Las 415 capturas con sus marcas de tiempo se codificaron a 30 FPS, H.264, 1600 × 900, 18,57 segundos sin audio. La grabación coincidió en parte con las pruebas de flota, después de las mediciones de cadencia.

![Vista exterior en seco en la aplicación Mac](media/hoya-exterior.jpg)

![Escobilla y espejos en lluvia, calidad alta](media/hoya-cabina.jpg)

Para repetir las pruebas, con el servidor local de Vite en marcha y la aplicación generada mediante el [empaquetado de desarrollo](ingenieria.md), sustituye la ruta en la variable por la que imprime el empaquetador. El último comando requiere FFmpeg y una ruta de salida libre.

```sh
node tools/showroom.mjs http://127.0.0.1:5173/ --wheels
app=release/JustDrive-0.3.0-dev.0f2ff854bc-arm64.app/Contents/MacOS/Electron
node tools/desktop-test.mjs "$app" --capture
node tools/desktop-test.mjs "$app" --capture --rain --high
node tools/fleet.mjs "$app"
node tools/film.mjs "$app" release/Siete-Palmas.mp4
```

## Dos recintos en Siete Palmas

En la siguiente revisión pasaron 31 pruebas de Node, incluidas las rutas desde Hoya a los dos puntos de salida y la construcción de las 44 piezas deportivas. El conjunto ocupa 14.309 triángulos en calidad baja y 53.927 en media y alta. Se cambió un vértice de prueba para comprobar que una geometría alterada deja de reconocerse.

El ensayo de estructuras toma diez capturas, incluidas dos inspecciones aéreas con cámara de diagnóstico y un desplazamiento a la GC-60. Comprueba que se carga un único conjunto, se descarga al salir y se recupera al volver, sin bloquear el vehículo en los puntos muestreados. Desde la interfaz normal se eligieron las dos salidas, se aceleró a más de 23 km/h, se frenó y se comprobó el nombre de la calle en ambos casos. [Vistas desde la calzada](palmas.md#ciudad-deportiva-de-siete-palmas).

```sh
node tools/structures.mjs http://127.0.0.1:5173/ --venues
node tools/venues.mjs http://127.0.0.1:5173/
```

## Revisión web posterior a la 0.3.0

* Pasaron 29 pruebas de Node y cuatro de Python. TypeScript y Vite completaron la compilación. Se probó el solapamiento de carrocerías rectangulares giradas, el giro inducido por un impacto descentrado y la separación de un coche en superficie y otro en la GC-23 bajo el primero. La respuesta al contacto supone que el otro coche conserva la trayectoria del planificador. La altura de separación y la inercia se aproximan. No se modelan daños.
* Chrome local abrió Academia sin datos previos, mantuvo el coche con el freno de mano y completó la salida en Hoya con cambio manual. La pendiente inicial estimada fue del 5,4 %. En los primeros 10 m se registraron 0 cm de retroceso y ningún calado. Otras sesiones locales comprobaron la marcha en sentido inverso con lluvia y la reproducción y recuperación del historial después de 54 m de conducción.
* En el paquete 0.3.0 arm64, doce sesiones consecutivas con un perfil temporal, cinco manuales y siete automáticas, recorrieron las doce configuraciones y los cinco climas. Se comprobó aceleración, cambio de cámara, frenada completa, informe y doce entradas del historial. Las velocidades observadas al soltar el acelerador variaron entre 21 y 65 km/h. El paquete precede a los cambios web de Academia y contactos.
* La [revisión cartográfica](https://github.com/Ale-Newport/JustDrive/actions/runs/50945093204) comparó dos extractos de diciembre de 2026. Del 20 al 21 se añadieron 9 vías, se retiraron 10 y cambiaron 85. Entre los controles hubo 29 altas, 6 bajas y 43 modificaciones. No hubo cambios de restricciones de giro detectados. Siete archivos cambiaron de contenido y 1.022 solo de compresión. Se probó el parche sobre una copia y tras la reversión se obtuvieron cero diferencias. Las diferencias entre extractos requieren revisión antes de atribuirlas a cambios en la calle.

```sh
node tools/hill.mjs http://127.0.0.1:5173/
node tools/fleet.mjs release/JustDrive-0.3.0.app/Contents/MacOS/Electron
```

## Versión 0.3.0 · 22 de diciembre de 2026

Se ejecutaron 25 pruebas de Node, dos de Python y la compilación TypeScript y Vite. El fragmento de Three.js y modelos avisa por tamaño, 584 kB antes de comprimir. Se comprobó la integridad de los tres ZIP y la firma local de la aplicación arm64. La grabación de 9,44 segundos a 1280 × 720 proviene de 168 capturas de Chrome con tiempos de presentación, codificadas en H.264 sin audio.

### En carretera

* Las [42 sesiones](recorridos.md) en seco y mojado avanzaron en la red a 120 Hz con la altura bajo cada rueda. La primera pasada sobre el antiguo modelo de superficie necesitó dos recolocaciones en la GC-60 con lluvia. Tras incorporar el MDT se repitieron todas las sesiones sin recolocación y sin modificar los umbrales de fallo. La suma de avisos de pendiente o giro en los 21 itinerarios bajó de 1.694 a 726, con tramos repetidos. En el recorrido a La Aldea quedaron 290 avisos. Estos números no equivalen a infracciones ni a fallos verificados de geometría.
* Se probaron contactos opuestos, conservación de carga, deriva simétrica, arranque manual al ralentí, calado y frenada máxima desde 80 km/h en llano. El compacto necesitó 26,72 m en seco y 41,38 m en mojado. Sin tiempo de reacción ni comparación con coche físico.
* En Chrome local se condujeron 62 m y se recuperó la práctica después de la repetición y recarga. Edge 159, Firefox 162 y WebKit 27.2 alcanzaron 31 km/h y generaron informes. WebKit es el motor de prueba de Playwright. No se ha ejecutado Safari.
* La prueba de distrito comprueba el acceso a la ortofoto, el rumbo de salida y el calibrador, invierte el sentido, conduce en cabina, frena y acciona el limpiaparabrisas con lluvia. Se revisaron las capturas del cruce. Las seis posiciones de control de estructuras incluyen la GC-23, Julio Luengo, GC-60 y Hoya del Enamorado. La primera inspección encontró objetos de superficie dentro del túnel. Las capturas posteriores a la separación por capas ya no mostraron la acera y la copa atravesando la vía en Julio Luengo.
* En siete escenarios de Web Audio con renderizado sin conexión se comprobaron encendido, ralentí, carga, motor eléctrico, lluvia, cabina y lateralidad. La amplitud eficaz bajo carga con lluvia fue 0,07889 en el exterior y 0,05108 en cabina. El máximo absoluto fue 0,255. Son niveles digitales internos. No se ha medido la fidelidad acústica con micrófonos.

### Aplicación arm64 en M2 Max

Medición de requestAnimationFrame sobre lienzo 1920 × 1080, calidad media, tráfico medio y salida en Hoya del Enamorado. Se activó la escobilla en la prueba de cabina con lluvia. Cada intervalo dura unos seis segundos. Se estaba generando el instalador Windows durante las mediciones. La cifra no mide latencia de entrada, memoria ni rendimiento sostenido.

| Clima | Vista | Fotogramas | FPS medios | P95 de intervalo |
|---|---|---:|---:|---:|
| Despejado | Exterior | 721 | 120,03 | 10,2 ms |
| Despejado | Conductor | 721 | 120,12 | 10,3 ms |
| Lluvia | Exterior | 721 | 120,14 | 10,3 ms |
| Lluvia | Conductor | 676 | 112,60 | 10,2 ms |

Para reproducirlo, prepara los datos y los navegadores como se indica en [ingeniería](ingenieria.md) y al final de esta página. Con el servidor de desarrollo abierto en el puerto 5173, ejecutar desde la raíz.

```sh
node tools/municipalities.mjs
node tools/district.mjs http://127.0.0.1:5173/ --rain
node tools/structures.mjs
node tools/acoustics.mjs
node tools/journey.mjs http://127.0.0.1:5173/ --record
PLAYWRIGHT_BROWSERS_PATH=.cache/pw node tools/browsers.mjs http://127.0.0.1:5173/
node tools/desktop-test.mjs release/JustDrive-0.3.0.app/Contents/MacOS/Electron
node tools/desktop-test.mjs release/JustDrive-0.3.0.app/Contents/MacOS/Electron --rain
```

### Comprobaciones tras publicar la 0.3.0

El [despliegue de Pages](https://github.com/Ale-Newport/JustDrive/actions/runs/50943980803) superó las pruebas. Coincidieron con el equipo local el manifiesto insular y el sector 7-2 de la web. Las cinco huellas SHA-256 de los ZIP, instalador y vídeo coincidieron con los metadatos de GitHub Releases. Esa versión se retiró de las descargas el 25 de diciembre de 2026.

La primera comprobación pública superó el tiempo de espera de 60 s al abrir la conducción, mientras se subían los paquetes. No se pudo determinar la causa. En la repetición instrumentada el menú se habilitó en 3,68 s y la última descarga del entorno inicial, la ortofoto, terminó a los 26,26 s desde la navegación, incluyendo la interacción con los menús. Chrome aceleró a 44 km/h, recorrió 55 m, produjo el informe y recuperó el historial tras la repetición y recarga. Una sesión pública adicional recorrió unos 60 m en sentido inverso con lluvia y accionó la escobilla. Ambas terminaron sin errores registrados.

En [Windows Server 2025 virtualizado](https://github.com/Ale-Newport/JustDrive/actions/runs/50944456874/job/157268363987) se instaló y desinstaló el paquete por usuario, comprobando la conservación de un archivo ajeno. Con Microsoft Basic Render Driver y lienzo de 768 × 480 el coche alcanzó 41 km/h. Se midieron 12,49 FPS exteriores y 9,99 en cabina. La cadencia es insuficiente para entrenar. En [macOS Intel virtualizado](https://github.com/Ale-Newport/JustDrive/actions/runs/50944456874/job/157268364399) se verificó la firma ad hoc, se abrió el menú y falló la creación del contexto WebGL 2. El flujo combinado de escritorio terminó con error por esta prueba. No se ha comprobado Windows 11 físico ni conducción en Intel.

## Archivo histórico de 0.2.0

El [segundo ensayo completado de Windows Server](https://github.com/Ale-Newport/JustDrive/actions/runs/50939405352/job/157251453195) alcanzó 39 km/h, 10,27 FPS exteriores y 7,83 FPS en cabina con lienzo de 768 × 480. Se verificó la desinstalación. En [macOS Intel virtualizado](https://github.com/Ale-Newport/JustDrive/actions/runs/50939405352/job/157251452753) se verificó la firma local y la apertura del menú. El entorno no ofreció WebGL 2. El trabajo de conducción Intel falló y quedó pendiente comprobarlo en un equipo compatible.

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
| Logitech G29, G920, G923 y Driving Force Shifter | P | P | P | P | P | P | P | — | P | P | P |
| Thrustmaster T150, T248, T300 y TH8A | P | P | P | P | P | P | P | — | P | P | P |
| Fanatec, MOZA, Simagic y USB genéricos | P | P | P | P | P | P | P | — | P | P | P |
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
