# Terreno insular gc-mdt-1

[Descargar paquete](https://github.com/Ale-Newport/JustDrive/releases/tag/gc-mdt-1) · [Entradas y huellas](../geo/island.json) · [Generador](../geo/relief.py).

**Origen y atribución**. Modelo digital del terreno del Sistema Cartográfico Nacional, © SCNE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Servicio WCS del IGN](https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities), cobertura Elevacion4083_5. Descarga del 22 de diciembre de 2026. La fecha corresponde a la consulta. No se conoce la fecha de vuelo de cada celda.

* Se verifican 26 bloques por SHA-256, CRS EPSG:4083 y resolución de 5 m. La malla de trabajo cubre el entorno de la red viaria. Se recorta por el norte, se sustituyen valores negativos o sin datos por cero, se atenúan escalones con un filtro gaussiano de 4,25 m y se codifican décimas de metro. La resolución vertical de la respuesta WCS es de un metro.
* El archivo contiene 86 sectores de 5 km con un borde compartido de una muestra. Las celdas que sobrepasan el límite de la malla en los sectores de borde repiten el último valor. No se incluyen los sectores completamente a cero. La decodificación acumula diferencias horizontales de enteros de 16 bits con signo y orden little endian. Cada sector incluye 1.001 × 1.001 muestras. El origen de los centros de celda es E 418.002,5 y N 3.119.997,5 m.
* Se comprobó una celda válida antes del filtrado para los 228.904 nodos de la red map-261220. El indicador se refiere al terreno bajo los nodos. Las cotas de los tableros, los túneles y las superficies asfaltadas requieren información específica.
* El paquete se puede regenerar tras preparar la red y el entorno de Python con `.venv/bin/python geo/relief.py --fetch`. Las descargas de la fuente se reutilizan desde la caché. Si la autoridad revisa un bloque, la comprobación de huellas interrumpe la actualización hasta revisar la nueva edición. La compresión de una regeneración puede variar según la versión de las bibliotecas.

## Comprobaciones sobre la calzada

Una prueba con lluvia se detuvo dos veces en la GC-60 mientras se usaba el modelo de superficie insular anterior y se calculaba la carga bajo cada rueda. En la posición local x 29.035,76 y z 27.353,25, el valor anterior era de unos 1.444,6 m. La muestra del nuevo MDT filtrado es de 1.350,85 m. La estimación deja de alcanzar el límite de pendiente del simulador. La [prueba en los 21 municipios](recorridos.md) se repitió sin relajar las condiciones de llegada.

En Calle Hoya del Enamorado, a un 34 % del segmento 20018 y tres metros hacia el lado este, la diferencia respecto al eje del MDT local pasa de 63 cm a 6 cm en el firme modelado. Es una corrección de diseño. Se desconoce el peralte real. Ver [ensayo](../tests/simulation.test.ts).

El perfil longitudinal de cada túnel sigue aproximándose con una recta por cadena de tramos. La malla de terreno se recorta contra el volumen interior y las partes superiores de aceras, vías y fachadas se separan de la vista interior. La comprobación de la GC-23 y Julio Luengo se hizo desde posiciones fijas en Chrome. Continúan pendientes las cotas reales, los gálibos, las dos bocas de cada estructura, la señalización, la iluminación y la continuidad en enlaces complejos.

![Vista del tramo 56746 de la GC-23 en Chrome](media/gc23.jpg)
