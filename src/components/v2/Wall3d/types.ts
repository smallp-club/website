/** Ein Kapitel, das als Plakat an der Wand hängt. */
export interface PosterChapter {
  nr: string;
  eyebrow: string;
  title: string;
  text: readonly string[];
  tone: 'paper' | 'act' | 'old';
  img?: { src: string; alt: string };
}

/** Der Scrollplan im Tunnel ist auf vier Plakate gebaut: links, rechts, links, rechts. */
export type FourPosters = readonly [PosterChapter, PosterChapter, PosterChapter, PosterChapter];
