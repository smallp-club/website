import { Frame } from '../_components/Frame';
import { CHAPTERS } from '../../../club/chapters';
import { Tunnel } from '@/components/v2/Wall3d';

export const metadata = { title: 'bewegung: unterführung (Preview)', robots: { index: false, follow: false } };

export default function Preview() {
  return (
    <Frame active="c">
      <Tunnel chapters={CHAPTERS} label="über den club" />
    </Frame>
  );
}
