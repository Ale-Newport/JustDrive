// Choose by the same label as the driver so new venues can be appended.
export const startName = [
  ["--mimosa-454", "Mimosa · Hacia la parada 454"],
  ["--mimosa-506", "Mimosa · Hacia la parada 506"],
  ["--nardo", "Violeta · Cruce con Nardo"],
  ["--violeta", "Violeta · Cruce con Gardenia"],
  ["--hortensia", "Hortensia · Cruce con Acacia"],
  ["--acacia", "Acacia · STOP hacia Hortensia"],
  ["--isleta", "Hortensia · Isleta y sus dos STOP"],
  ["--bosch", "Gómez Bosch · Desvío hacia Cocotero"],
  ["--gardenia", "Gardenia · Cruce con Mimosa"],
  ["--ojeda", "Domingo Rodríguez Ojeda · Desde Las Ramblas"],
  ["--ojeda-nardo", "Domingo Rodríguez Ojeda · Desde Nardo"],
  ["--ojeda-norte", "Domingo Rodríguez Ojeda · Desde Juan Carlos I norte"],
  ["--ramblas", "Las Ramblas · Torres de Juan Carlos I"],
  ["--juan-403", "Juan Carlos I · Camelia y parada 403"],
  ["--juan-404", "Juan Carlos I · Las Ramblas y parada 404"],
  ["--gregorio-north", "Gregorio Toledo · Entrada desde Juan Carlos I"],
  ["--gregorio-south", "Gregorio Toledo · Entrada desde Pintor Felo Monzón"],
  ["--arch-descent", "Archivero · Bajada desde Gregorio Toledo"],
  ["--arch-climb", "Archivero · Subida hacia Gregorio Toledo"],
  ["--arch-in", "Archivero · Bajada hacia la glorieta"],
  ["--arch-out", "Archivero · Subida junto al paseo"],
  ["--albahaca-up", "Albahaca · Glorieta de Profesor Reina"],
  ["--albahaca-down", "Albahaca · Cuatro bandas hacia Aulaga"],
  ["--barry-stop", "Doctor Julio Barry Rodríguez · Paso y STOP"],
  ["--barry-east", "Virgen del Pilar · Paso de los portales"],
  ["--mercedes-north", "Reina Mercedes · STOP del acceso norte"],
  ["--mercedes-south", "Reina Mercedes · STOP del acceso sur"],
  ["--mercedes-bands", "Profesor Reina · Bandas de Reina Mercedes"],
  ["--talud-up", "Profesor Reina · Paso desde la glorieta"],
  ["--talud-down", "Profesor Reina · Ocho bandas junto al talud"],
  ["--recta-up", "Profesor Reina · Recta bajo los árboles"],
  ["--recta-down", "Profesor Reina · Recta desde la urbanización"],
  ["--reina-zebra", "Profesor Reina · Paso sur hacia la plaza"],
  ["--reina-bands", "Profesor Reina · Bandas antes del paso sur"],
  ["--plaza-south", "Profesor Reina · Curva de la plaza"],
  ["--plaza-lot", "Plaza Barranco La Ballena · Aparcamiento"],
  ["--plaza-out", "Plaza Barranco La Ballena · Salida"],
  ["--donante", "Donante Altruista · STOP hacia Diego Betancor Suárez"],
  ["--reina-south", "Profesor Reina · Paso junto al parque"],
  ["--reina-west", "Virgen del Pilar · Hacia Profesor Reina"],
  ["--reina-give", "Virgen del Pilar · Ceda de la isleta"],
  ["--rada-stop", "Pablo Rada · STOP de Virgen del Pilar"],
  ["--rada-north", "Pablo Rada · Hacia el norte"],
  ["--pilar-cross", "Virgen del Pilar · Paso desde el oeste"],
  ["--pilar-return", "Virgen del Pilar · Paso desde la miniglorieta"],
  ["--pilar-south", "Diego Betancor Suárez · Hacia Virgen del Pilar"],
  ["--pilar-west", "Virgen del Pilar · Hacia Guillermo Santana Rivero"],
  ["--pilar-east", "Guillermo Santana Rivero · Hacia Diego Betancor Suárez"],
  [
    "--palmeral-north",
    "Diego Betancor Suárez · Paso de las palmeras desde el norte",
  ],
  [
    "--palmeral-south",
    "Diego Betancor Suárez · Paso de las palmeras desde el sur",
  ],
  ["--penichet-main", "Diego Betancor Suárez · Cruce con Pacuco Penichet"],
  ["--penichet-stop", "Pacuco Penichet · STOP hacia Diego Betancor Suárez"],
  ["--giro-north", "Diego Betancor Suárez · Parada 76 desde el norte"],
  ["--giro-south", "Diego Betancor Suárez · Parada 76 desde el sur"],
  ["--giro-inlet", "Diego Betancor Suárez · Giro al aparcamiento norte"],
  ["--doble-north", "Diego Betancor Suárez · Doble paso desde el norte"],
  ["--doble-south", "Diego Betancor Suárez · Doble paso desde el sur"],
  ["--doble-west", "Diego Betancor Suárez · Doble paso desde el aparcamiento"],
  ["--mini-north", "Diego Betancor Suárez · Miniglorieta desde el norte"],
  ["--mini-south", "Diego Betancor Suárez · Miniglorieta desde el sur"],
  ["--parada-74", "Diego Betancor Suárez · Parada 74"],
  ["--parada-norte", "Diego Betancor Suárez · Desde Sargento Provisional"],
  ["--diego-north", "Diego Betancor Suárez · Desde el norte"],
  ["--diego-south", "Diego Betancor Suárez · Desde el sur"],
  ["--solar-north", "Hoya del Enamorado · Recta del solar hacia el norte"],
  ["--solar-south", "Hoya del Enamorado · Recta del solar hacia el sur"],
  ["--fondo-saco", "Hoya del Enamorado · Vía de servicio del colegio"],
  ["--fondo-salida", "Hoya del Enamorado · Salida hacia Diego Betancor Suárez"],
  ["--valeriano-north", "Pintor Felo Monzón · Hacia la rotonda Valeriano"],
  ["--valeriano-west", "Lomo San Lázaro · Entrada oeste"],
  ["--valeriano-south", "Pintor Felo Monzón · Entrada sur"],
  ["--valeriano-east", "Lomo San Lázaro · Entrada este"],
].find(([flag]) => process.argv.includes(flag))?.[1];
export const startStreet = startName?.startsWith("Violeta")
  ? /^Calle Violeta(?= ·|$)/m
  : startName?.startsWith("Hortensia")
    ? /^Calle Hortensia(?= ·|$)/m
    : startName?.startsWith("Gómez Bosch")
      ? /^Calle José Gómez Bosch, Doctor(?= ·|$)/m
      : startName?.startsWith("Acacia")
        ? /^Calle Acacia(?= ·|$)/m
        : startName?.startsWith("Mimosa")
          ? /^Calle Mimosa(?= ·|$)/m
          : startName?.startsWith("Gardenia")
            ? /^Calle Gardenia(?= ·|$)/m
            : startName?.startsWith("Domingo Rodríguez Ojeda")
              ? startName.endsWith("Nardo")
                ? /^Calle Nardo(?= ·|$)/m
                : /^Avenida Juan Carlos I(?= ·|$)/m
              : startName?.includes("Juan Carlos I")
                ? /Juan Carlos I/
                : startName?.startsWith("Archivero")
                  ? /Archivero/
                  : startName?.startsWith("Albahaca")
                    ? /Albahaca/
                    : startName?.startsWith("Reina Mercedes")
                      ? /Reina Mercedes/
                      : startName?.startsWith("Doctor Julio")
                        ? /Doctor Julio Barry Rodríguez/
                        : startName?.startsWith("Plaza Barranco")
                          ? /Barranco La Ballena/
                          : startName?.startsWith("Profesor Reina")
                            ? /Profesor Reina/
                            : startName?.startsWith("Pablo Rada")
                              ? /Pablo Rada/
                              : startName?.startsWith("Donante")
                                ? /Donante Altruista/
                                : startName?.startsWith("Virgen")
                                  ? /Virgen del Pilar/
                                  : startName?.startsWith("Guillermo")
                                    ? /Guillermo Santana Rivero/
                                    : startName?.startsWith("Pacuco")
                                      ? /Pacuco Penichet/
                                      : startName?.startsWith("Diego")
                                        ? /Diego Betancor Suárez/
                                        : startName?.startsWith("Hoya")
                                          ? startName.includes(
                                              "Recta del solar",
                                            )
                                            ? /Calle de la Hoya del Enamorado/
                                            : /Vía de servicio/
                                          : startName?.startsWith("Lomo")
                                            ? /Lomo San Lázaro/
                                            : /Pintor Felo Monzón/;
