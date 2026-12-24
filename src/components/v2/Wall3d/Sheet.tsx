import Image from 'next/image';
import { Poster } from '@/components/v2/Plakat/Poster';
import type { PosterChapter } from './types';
import styles from './Sheet.module.css';

/** Ein Kapitel als Plakat. Text hängt gerade, schräg sitzt nur der Abzug. */
export function Sheet({ c, paper = 'a', className = '' }: { c: PosterChapter; paper?: 'a' | 'b'; className?: string }) {
  return (
    <Poster tone={c.tone} paper={paper} className={`${styles.sheet} ${className}`}>
      <div className={styles.inner} data-img={c.img ? '' : undefined}>
        <div className={styles.head}>
          <span className={styles.nr} aria-hidden="true">{c.nr}</span>
          <p className={styles.eyebrow}>{c.eyebrow}</p>
        </div>
        <h2 className={styles.title}>{c.title}</h2>
        <div className={styles.text}>
          {c.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        {c.img && (
          <div className={styles.photo}>
            <Image src={c.img.src} alt={c.img.alt} fill sizes="(max-width: 760px) 80vw, 24rem" className={styles.cover} />
          </div>
        )}
      </div>
    </Poster>
  );
}
