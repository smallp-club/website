'use client';

import { WallStage } from './WallStage';
import type { FourPosters } from './types';

const load = () => import('./tunnel-scene');

/** Die Unterführung: flache Seite, dann geht das Licht an. Plakate links und rechts, umschauen erlaubt. */
export function Tunnel({ chapters, label }: { chapters: FourPosters; label: string }) {
  return <WallStage load={load} length="walk" chapters={chapters} label={label} />;
}
