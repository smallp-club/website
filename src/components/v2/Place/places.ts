import type { Build } from './types';

/**
 * Orte, an denen die Titelplakate hängen. Jede Seite hat ihren eigenen, und an
 * jedem hält das Plakat anders. Hell, sauber, Tageslicht: kein Rost, keine
 * Plakatfetzen, kein Gekritzel. Der Quast gehört Startseite und Mythen.
 *
 * `ding`: Es steht etwas zum Anfassen neben dem Text, der Kopf hält Platz frei.
 * `knapp`: Was man anfassen kann, hängt oben. Unter dem Text bleibt nichts frei.
 */
export const PLACES = {
  /** Datenschutz. Klebeband. */
  rollladen: { ink: 'light', hint: 'klopf ruhig. bleibt zu.' },
  /** Stimmen. Wasser und Abzieher. */
  kacheln: { ink: 'dark', hint: 'wisch was in den dampf.' },
  /** Shop. Tacker. */
  holz: { ink: 'dark', hint: 'tipp aufs holz. klebt.' },
  /** Kontakt. Briefmarken. */
  briefkasten: { ink: 'dark', hint: 'wirf mal was ein.', ding: true },
  /** Einloggen. Schnur am Nagel. */
  klingel: { ink: 'dark', hint: 'klingel mal.', ding: true },
  /** Impressum. Stecknadeln. */
  kork: { ink: 'dark', hint: 'pinn was dazu.' },
  /** Hausregeln. Klemmleiste. Kommen die AGB, brauchen sie einen eigenen Ort. */
  tafel: { ink: 'light', hint: 'mal was hin. wird gewischt.' },
  /** Anonym bleiben. Saugnäpfe. */
  riffelglas: { ink: 'dark', hint: 'da ist wer. mehr sieht keiner.', ding: true },
  /** Für Organisationen. Klapprahmen. */
  rahmen: { ink: 'dark', hint: 'der hier ist noch frei.', ding: true },
  /** Mit-glied. Magnete. */
  kuehlschrank: { ink: 'dark', hint: 'tipp hin. haftet.' },
  /** Magazin. Wäscheklammern. */
  leine: { ink: 'dark', hint: 'tipp mal dran. dann weht’s.', ding: true },
  /** Unterstützen. Ösen und Seile. */
  beton: { ink: 'dark', hint: 'tipp auf den beton. da geht was.' },
  /** Was ist normal? Foldback-Klammern am Nagel. Der einzige Ort bei Nacht. */
  nachtlicht: { ink: 'light', hint: 'zieh mal an der schnur.', knapp: true },
} as const satisfies Record<string, { ink: 'light' | 'dark'; hint: string; ding?: boolean; knapp?: boolean }>;

export type PlaceName = keyof typeof PLACES;

/** Jeder Ort ist eine eigene Datei und lädt nur auf seiner Seite. */
export const BUILD: Record<PlaceName, () => Promise<{ build: Build }>> = {
  rollladen: () => import('./orte/rollladen'),
  kacheln: () => import('./orte/kacheln'),
  holz: () => import('./orte/holz'),
  briefkasten: () => import('./orte/briefkasten'),
  klingel: () => import('./orte/klingel'),
  kork: () => import('./orte/kork'),
  tafel: () => import('./orte/tafel'),
  riffelglas: () => import('./orte/riffelglas'),
  rahmen: () => import('./orte/rahmen'),
  kuehlschrank: () => import('./orte/kuehlschrank'),
  leine: () => import('./orte/leine'),
  beton: () => import('./orte/beton'),
  nachtlicht: () => import('./orte/nachtlicht'),
};
