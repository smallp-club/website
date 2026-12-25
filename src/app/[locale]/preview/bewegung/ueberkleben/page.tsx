import { Frame } from '../_components/Frame';
import { PasteWall } from './PasteWall';

export const metadata = { title: 'bewegung: überkleben (Preview)', robots: { index: false, follow: false } };

export default function Preview() {
  return (
    <Frame active="a">
      <PasteWall />
    </Frame>
  );
}
