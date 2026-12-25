import type { CueKind } from "./ahead.ts";

// Reglamento General de Circulación, consolidated text of 26/06/2026, in
// force since 01/10/2026. The numbers changed in that reform: do not copy
// them from older manuals.
export const edition = "RGC · texto en vigor desde el 01/10/2026";
export type Lesson = {
  title: string;
  // What to do now, in one breath. Said aloud.
  now: string;
  // The rule and its exceptions, to read when there is time.
  why: string;
  steps: string[];
  norm: string;
};
export const rulebook: Record<CueKind, Lesson> = {
  stop: {
    title: "STOP",
    now: "STOP. Detén el coche del todo antes de la línea.",
    why: "Hay que parar siempre, aunque no venga nadie. Si desde la línea no ves bien, avanza despacio y vuelve a parar donde tengas visibilidad.",
    steps: [
      "Levanta el pie y frena con suavidad",
      "Ruedas quietas antes de la línea",
      "Mira a la izquierda, a la derecha y otra vez a la izquierda",
      "Sal en primera solo si nadie tiene que frenar por ti",
    ],
    norm: "RGC art. 56.5 · DGT 11.4",
  },
  yield: {
    title: "Ceda el paso",
    now: "Ceda el paso. Reduce y prepárate para parar.",
    why: "No obliga a detenerse si está libre, pero nadie con prioridad puede tener que frenar ni desviarse por ti.",
    steps: [
      "Segunda velocidad y pie sobre el freno",
      "Mira pronto hacia el tráfico que tiene prioridad",
      "Si dudas, espera",
    ],
    norm: "RGC art. 56.5 · DGT 11.4",
  },
  lights: {
    title: "Semáforo",
    now: "Semáforo. Mira la luz y prepárate para parar.",
    why: "Con ámbar fijo se para igual que con rojo, salvo que ya no puedas hacerlo con seguridad. Con verde no entres si vas a quedarte dentro del cruce.",
    steps: [
      "Observa la luz y a quien llevas detrás",
      "Si lleva rato en verde, cuenta con que va a cambiar",
      "Para antes de la línea, no encima del paso de peatones",
    ],
    norm: "RGC art. 56.3 y 59.1 · Anexo I, 4.2 · DGT 11.3",
  },
  zebra: {
    title: "Paso de peatones",
    now: "Paso de peatones. Levanta el pie y mira las dos aceras.",
    why: "El peatón que cruza tiene prioridad. También cuando giras hacia una calle que alguien está cruzando, aunque no haya paso pintado.",
    steps: [
      "Reduce antes, no encima",
      "Busca a quien quede tapado por coches aparcados",
      "No adelantes en el paso ni cerca de él",
      "No te detengas encima si hay cola",
    ],
    norm: "RGC art. 65.1 y 87.1 · DGT 11.5.2",
  },
  ring: {
    title: "Glorieta",
    now: "Glorieta. Cede a quien ya está dentro.",
    why: "Tienen prioridad los que circulan por el anillo. Se sale siempre desde el carril exterior y con el intermitente derecho.",
    steps: [
      "Reduce y mira a la izquierda",
      "Entra por el carril derecho si no lo conoces bien",
      "Señaliza a la derecha al pasar la salida anterior a la tuya",
      "Si te pasas, da otra vuelta",
    ],
    norm: "RGC art. 57.1 c y 43.2 · DGT 7.2 y 7.3",
  },
  right: {
    title: "Cruce sin señales",
    now: "Cruce sin señales. Cede a quien venga por tu derecha.",
    why: "Si ninguna señal dice otra cosa, pasa primero quien llega por la derecha. La vía asfaltada tiene prioridad sobre la de tierra.",
    steps: [
      "Reduce hasta poder parar",
      "Mira primero a la derecha",
      "Nadie te garantiza que el de la izquierda ceda: compruébalo",
    ],
    norm: "RGC art. 57.1 · DGT 7.5",
  },
  bend: {
    title: "Curva",
    now: "Curva cerrada. Frena antes de entrar.",
    why: "Se frena en recta y se traza con gas suave. En curvas sin visibilidad no puedes ocupar nada de la otra mitad de la calzada.",
    steps: [
      "Ajusta la velocidad antes de girar",
      "Marcha corta para que el motor retenga",
      "Mira hacia la salida de la curva",
      "Pégate a tu derecha",
    ],
    norm: "RGC art. 29.1 y 87.1 a · DGT 13.2.5",
  },
  limit: {
    title: "Cambio de límite",
    now: "Cambia el límite de velocidad.",
    why: "El nuevo límite vale desde la propia señal, así que hay que llegar ya a esa velocidad. Pasarse más de 10 km/h es falta leve, más de 20 deficiente y más de 30 eliminatoria.",
    steps: [
      "Levanta el pie con tiempo",
      "Llega a la señal ya a la velocidad nueva",
    ],
    norm: "RGC art. 48 y 50 · DGT 4.5 y 11.4",
  },
  merge: {
    title: "Incorporación",
    now: "Incorporación. Intermitente izquierdo y acelera en el carril.",
    why: "Tienen prioridad los que ya circulan por la autovía. El carril de aceleración está para igualar su velocidad y buscar un hueco, no para pararse al final.",
    steps: [
      "Espejo, intermitente y ángulo muerto",
      "Acelera hasta la velocidad del tráfico",
      "Entra en el hueco sin frenar",
      "Si no hay sitio, espera al principio del carril",
    ],
    norm: "RGC art. 57.1 d y 72.4 · DGT 3.3",
  },
  exit: {
    title: "Salida",
    now: "Tu salida está cerca. Pasa al carril derecho y señaliza.",
    why: "Entra cuanto antes en el carril de deceleración y frena allí, no en la autovía.",
    steps: [
      "Colócate a la derecha con antelación",
      "Intermitente derecho",
      "Frena ya dentro del carril de deceleración",
      "Si te la pasas, sigue hasta la siguiente",
    ],
    norm: "RGC art. 77 · DGT 5.3",
  },
  tunnel: {
    title: "Túnel",
    now: "Túnel. Luces de cruce y más distancia.",
    why: "Las luces son obligatorias a cualquier hora. Guarda 100 metros o 4 segundos con el de delante. No se puede parar, dar la vuelta ni ir marcha atrás.",
    steps: [
      "Enciende el cruce antes de entrar",
      "Quítate las gafas de sol",
      "Aumenta la distancia",
      "No cambies de carril sin necesidad",
    ],
    norm: "RGC art. 95.6 y 98.1 · DGT 12.3",
  },
  narrow: {
    title: "Tramo estrecho",
    now: "La calle se estrecha. Reduce y mira si viene alguien.",
    why: "Si no caben dos coches y no hay señal, pasa quien entró primero. En pendientes del 7 % o más tiene preferencia el que sube.",
    steps: [
      "Reduce y busca un ensanche",
      "Quien esté más cerca de un apartadero cede",
      "Al subir tienes prioridad; al bajar, espera",
    ],
    norm: "RGC art. 60.1 y 63.1 · DGT 4.6",
  },
  steep: {
    title: "Pendiente fuerte",
    now: "Pendiente fuerte. Usa una marcha corta.",
    why: "Bajando, el motor debe retener el coche para no calentar los frenos. Subiendo, reduce antes de que el motor se ahogue.",
    steps: [
      "Bajando, la misma marcha que usarías para subir",
      "Frena a intervalos, no de continuo",
      "Para arrancar en cuesta, freno de mano y punto de embrague",
    ],
    norm: "RGC art. 63.1 · DGT 13.1.5",
  },
  turn: {
    title: "Giro",
    now: "Prepara el giro.",
    why: "Se señaliza antes de frenar y se mantiene hasta terminar. A la derecha, pegado al borde. A la izquierda, junto al eje y cediendo a quien viene de frente.",
    steps: [
      "Espejos",
      "Intermitente con tiempo",
      "Colócate y reduce",
      "Cede a los peatones de la calle en la que entras",
    ],
    norm: "RGC art. 74.1, 75.1 y 109 · DGT 7.2",
  },
};
// Things to know that are not a place of the road.
export const topics: { title: string; text: string; norm: string }[] = [
  {
    title: "Velocidad en poblado",
    text: "20 km/h en calles con calzada y acera al mismo nivel, 30 km/h si hay un carril por sentido y 50 km/h si hay dos o más. En travesías, 50 km/h salvo que se indique otra cosa. Los ayuntamientos pueden rebajarla con señales.",
    norm: "RGC art. 50",
  },
  {
    title: "Velocidad fuera de poblado",
    text: "En turismo, 120 km/h en autopista y autovía, 90 km/h en carretera convencional y 30 km/h en vías sin pavimentar.",
    norm: "RGC art. 48.1",
  },
  {
    title: "Ir demasiado despacio",
    text: "Tampoco se puede circular sin motivo a menos de 60 km/h en autovía, ni por debajo de la mitad del límite genérico en las demás vías.",
    norm: "RGC art. 49.1",
  },
  {
    title: "Distancia de seguridad",
    text: "La que te permita parar si el de delante frena de golpe. Dos segundos es una buena referencia en seco y el doble con lluvia.",
    norm: "RGC art. 54.1",
  },
  {
    title: "Adelantar",
    text: "Por la izquierda, con intermitente y con sitio de sobra para volver. Prohibido en curvas y cambios de rasante sin visibilidad, en pasos de peatones y cerca de ellos, en cruces y en túneles con un carril por sentido.",
    norm: "RGC art. 82, 84 y 87",
  },
  {
    title: "Ciclistas y peatones en la carretera",
    text: "Deja al menos 1,5 metros y ocupa el otro carril; si hay más de uno por sentido, cambia de carril entero. Fuera de poblado, baja además 20 km/h.",
    norm: "RGC art. 85.4",
  },
  {
    title: "Parar y estacionar",
    text: "Nunca en curvas sin visibilidad, túneles, cruces, pasos de peatones, carriles bus o bici, ni en autovía. En doble fila sin conductor, tampoco.",
    norm: "RGC art. 90, 91 y 94",
  },
  {
    title: "Cambio de sentido",
    text: "Prohibido en túneles, autovías, pasos a nivel, donde no haya visibilidad y donde esté prohibido adelantar.",
    norm: "RGC art. 78 y 79",
  },
  {
    title: "Autobuses",
    text: "En poblado, facilita la salida a la guagua que señaliza desde su parada. Cede también a quien sube o baja de ella.",
    norm: "RGC art. 73 y 65.1 d",
  },
  {
    title: "Vehículos de emergencia",
    text: "Apártate a la derecha y para si hace falta. Con retención en autovía, deja libre un pasillo entre los carriles.",
    norm: "RGC art. 32.1 y 69.1",
  },
  {
    title: "Alumbrado",
    text: "Cruce de noche y en túneles, y también de día con niebla, lluvia intensa o calima densa. Las largas, solo fuera de poblado, sin nadie de frente ni delante.",
    norm: "RGC art. 98, 100, 101 y 106",
  },
  {
    title: "Cinturón y móvil",
    text: "Todos los ocupantes, en cualquier trayecto. El teléfono no se toca conduciendo.",
    norm: "RGC art. 18 y 117",
  },
  {
    title: "No bloquear el cruce",
    text: "Aunque tengas prioridad o el semáforo en verde, no entres en un cruce o en un paso si puedes quedarte parado dentro.",
    norm: "RGC art. 59.1",
  },
];
