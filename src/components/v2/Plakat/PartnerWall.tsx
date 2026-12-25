import { Link } from '@/i18n/navigation';
import { Aushang } from '../Papier';
import { caveat } from './fonts';
import { Poster } from './Poster';
import styles from './Plakat.module.css';

/**
 * Freie Plätze nach Art der Arbeit. Hier steht nie ein Name ohne schriftliche
 * Zusage, auch nicht die Organisationen von /unterstuetzen.
 * Sagt jemand zu, ersetzt eine türkise Bahn mit Logo und einem Satz den Platz.
 */
const PLACES = [
  { kind: 'jungenarbeit', tone: 'paper', tilt: -0.8 },
  { kind: 'männerarbeit', tone: 'old', tilt: 0.6 },
  { kind: 'beratung', tone: 'paper', tilt: -0.4 },
  { kind: 'bildung', tone: 'old', tilt: 0.9 },
] as const;

/** Section 8 — Platz für Organisationen, offen gesagt: noch hängt keine. */
export function PartnerWall() {
  return (
    <section className={`${styles.partner} ${caveat.variable}`} aria-labelledby="plakat-partner">
      <div className={styles.partnerInner}>
        <h2 id="plakat-partner" className={styles.h2}>
          hier ist noch platz.
        </h2>
        <p className={styles.partnerText}>
          für alle, die mit jungen und männern arbeiten: vereine, beratungen, schulen, praxen. noch
          klebt hier niemand. wer zusagt, hängt hier mit logo und einem satz. flyer fürs wartezimmer sind geplant.
        </p>
        <Aushang className={styles.placesWall} shade={0.16}>
        <ul className={styles.places} role="list">
          {PLACES.map((p, i) => (
            <li key={p.kind} className={styles.placeCell}>
              <Poster
                tone={p.tone}
                tilt={p.tilt}
                seed={63 + i}
                className={styles.place}
                ersatz={p.kind}
              >
                <span className={styles.placeKind}>{p.kind}</span>
                <span className={styles.placeFree}>noch frei</span>
              </Poster>
            </li>
          ))}
        </ul>
        </Aushang>
        <div className={styles.partnerFoot}>
          <p className={styles.partnerRule}>
            geld nehmen wir dafür keins. pharmafirmen und anbieter von vergrößerung bleiben draußen.
          </p>
          <Link href="/partner" className={`${styles.pillAct} ${styles.partnerCta}`}>
            als organisation mitkleben
          </Link>
        </div>
      </div>
    </section>
  );
}
