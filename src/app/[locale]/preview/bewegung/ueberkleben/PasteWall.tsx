'use client';

import { WallStage } from '@/components/v2/Wall3d/WallStage';
import { CHAPTERS } from '../../../club/chapters';

const load = () => import('./paste-scene');

/** A, überkleben: Quast streicht Kleister, der nächste Bogen kommt von oben und wird angebürstet. */
export function PasteWall() {
  return <WallStage load={load} length="paste" chapters={CHAPTERS} label="über den club" />;
}
