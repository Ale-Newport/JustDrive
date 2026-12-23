// Choose by the same label as the driver so new venues can be appended.
export const radialName = [
  ["--valeriano-west", "Lomo San Lázaro · Entrada oeste"],
  ["--valeriano-south", "Pintor Felo Monzón · Entrada sur"],
  ["--valeriano-east", "Lomo San Lázaro · Entrada este"],
].find(([flag]) => process.argv.includes(flag))?.[1];
export const radialStreet = radialName?.startsWith("Lomo")
  ? /Lomo San Lázaro/
  : /Pintor Felo Monzón/;
