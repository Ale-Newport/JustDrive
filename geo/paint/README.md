# Lectura de marcas viales en la ortofoto

Estos programas leen los pasos de peatones, las líneas de STOP y ceda el paso, el ancho de la calzada y las rayas largas en la ortofoto PNOA-MA (CC BY 4.0 scne.es, nivel 19, 26 cm por píxel) y escriben `core/paint.json`. No se ha calcado Google Maps ni ninguna otra plataforma que lo prohíba.

Los datos intermedios quedan en `.cache/orto/`, fuera del repositorio. Se ejecutan desde la raíz, con numpy, OpenCV, SciPy y scikit-learn; `red.py` necesita además PyTorch. `tramos.mjs`, `controles.mjs` y `llegadas.mjs` exportan la red del mapa y deben ejecutarse con `core/paint.json` vacío, porque los números de tramo y de nudo son los del mapa original.

| Orden | Programas | Resultado |
| --- | --- | --- |
| 1 | `tramos.mjs`, `controles.mjs`, `llegadas.mjs`, `baja.py` | Red del mapa y teselas junto a las calles |
| 2 | `clasifica.py`, `barrido.py`, `pasos.py`, `monta.py` | Pasos vistos, emparejados con los del mapa, y pasos nuevos |
| 3 | `datos.py`, `lector.py`, `senales.py`, `verifica.py`, `recortes.py`, `red.py`, `revisa.py` | Letras de STOP, triángulos y su línea |
| 4 | `anchos.py`, `calles.py`, `rayas.py`, `trazos.py`, `poncalles.py` | Ancho libre, raya central y rayas de borde |
| 5 | `semaforos.py` | Línea de detención de los semáforos |
| 6 | `arma.py` | `core/paint.json` |

## Decisiones tomadas a ojo

- `malos.txt`: pasos dudosos que la foto desmiente.
- `ojo.json`: 519 llegadas etiquetadas mirando la foto (0 nada, 1 STOP, 2 ceda). Con ellas se ajusta y se mide `red.py`.
- `aceptadas.json`: señales nuevas admitidas. Se revisaron las 540 menos seguras y se quitaron 18.

## Límites

- La foto no enseña los postes, los semáforos ni sus tiempos. Solo sitúa la pintura.
- Bajo árboles, sombras muy oscuras o coches no se lee nada y queda lo que dice el mapa.
- El ancho es el paso libre entre bordillos o coches aparcados. Las filas de aparcamiento del juego siguen siendo una estimación.
- La zona de Siete Palmas y la avenida de Escaleritas conservan sus medidas a mano.
