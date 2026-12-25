const WORT = [
  'null',
  'ein',
  'zwei',
  'drei',
  'vier',
  'fünf',
  'sechs',
  'sieben',
  'acht',
  'neun',
  'zehn',
  'elf',
  'zwölf',
];

/** „mit-glied“ bleibt immer in einer Zeile. */
const MIT = 'mit-\u2060glied';

/** Nur für die Liste im Admin: „schiefer-schwengel hat schon fünf mit-glieder angeworben. mit oder ohne glied.“ */
export function geworben(name: string, zahl: number) {
  const wen = zahl === 1 ? MIT : `${MIT}er`;
  return `${name} hat schon ${WORT[zahl] ?? zahl} ${wen} angeworben. mit oder ohne glied.`;
}

/** „fünf sind wegen dir hier.“ Ohne Clubnamen, damit ein Bildschirmfoto nichts verrät. */
export function wegenDir(zahl: number) {
  return zahl === 1 ? 'jemand ist wegen dir hier.' : `${WORT[zahl] ?? zahl} sind wegen dir hier.`;
}
