/** Kapitel „konto“ im Eingang, getrennt vom Login, damit /preview es zeigen kann. */

import Link from 'next/link';
import { Chapter } from '@/components/v2/Page';
import styles from './eingang.module.css';
import { Clubname } from '@/components/v2/Clubname';
import { ZustimmungZeile, type ZustimmungZeileProps } from './ZustimmungZeile';

interface KontoChapterProps {
  pseudonym: string;
  joinedDate: string;
  newsletterOptIn: boolean;
  newsletterAction: (formData: FormData) => Promise<void>;
  zustimmung: ZustimmungZeileProps;
}

export function KontoChapter({
  pseudonym,
  joinedDate,
  newsletterOptIn,
  newsletterAction,
  zustimmung,
}: KontoChapterProps) {
  return (
    <Chapter id="konto" eyebrow="konto">
      <dl className={styles.kontoList}>
        <div className={styles.kontoRow}>
          <dt>clubname</dt>
          <dd>
            <Clubname name={pseudonym} />
          </dd>
        </div>
        <div className={styles.kontoRow}>
          <dt>beigetreten</dt>
          <dd>{joinedDate.toLowerCase()}</dd>
        </div>
        <div className={styles.kontoRow}>
          <dt>newsletter</dt>
          <dd>
            <span>{newsletterOptIn ? 'abonniert' : 'nicht abonniert, gibt es ab 16'}</span>
            <form action={newsletterAction} className={styles.inlineToggle}>
              {!newsletterOptIn && <input type="hidden" name="enable" value="on" />}
              <button type="submit" className={styles.toggleLink}>
                {newsletterOptIn ? 'abbestellen' : 'abonnieren'}
              </button>
            </form>
          </dd>
        </div>
        <ZustimmungZeile {...zustimmung} />
        <div className={styles.kontoRow}>
          <dt>austritt</dt>
          <dd>
            <Link href="/mit-glied/loeschen" className={styles.toggleLink}>
              konto löschen
            </Link>
          </dd>
        </div>
      </dl>
    </Chapter>
  );
}
