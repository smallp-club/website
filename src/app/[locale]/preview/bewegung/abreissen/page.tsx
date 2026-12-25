import { Frame } from '../_components/Frame';
import { TearWall } from './TearWall';

export const metadata = { title: 'bewegung: abreißen (Preview)', robots: { index: false, follow: false } };

export default function Preview() {
  return (
    <Frame active="b">
      <TearWall />
    </Frame>
  );
}
