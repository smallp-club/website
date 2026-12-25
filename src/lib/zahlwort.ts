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

/** Bis zwölf als Wort, danach als Ziffer. */
export function zahlwort(zahl: number): string {
  return WORT[zahl] ?? String(zahl);
}
