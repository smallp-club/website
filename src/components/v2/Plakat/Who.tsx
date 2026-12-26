import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import { PaperSkin } from '../PaperSkin';
import { Tape } from '../Tape';
import styles from './Plakat.module.css';
import { BINDEGLIED, MACHER, STAMMGLIED } from '@/content/macher';

/** Was der Club macht. Jeder Zettel ist als Ganzes der Link. */
const DOES = [
  {
    href: '/mythen',
    text: 'wir nehmen mythen auseinander.',
    more: 'mit studien',
    paper: 'noteKraft',
  },
  {
    href: '/stimmen',
    text: 'hier steht, was mit-glieder sonst keinem sagen.',
    more: 'zu den stimmen',
    paper: 'noteAct',
  },
  {
    href: '#beitritt',
    text: 'du kriegst einen clubnamen und eine karte.',
    more: 'was noch drin ist',
    paper: 'noteCream',
  },
] as const;

/**
 * Section 2 — wer wir sind, was wir machen.
 *
 * Die Geschichte kommt, bevor die Seite irgendetwas behauptet. Fakten dazu
 * stehen auf /club (drei freunde, ein abend, wer was macht, sticker).
 * Keine Bewegung: hier soll gelesen werden.
 */
export function Who() {
  return (
    <section id="wer" className={styles.who} aria-labelledby="plakat-wer">
      <div className={styles.whoFigure}>
        <div className={styles.whoFrame}>
          <Image
            src="/imagery/plakat/street-day.webp"
            alt="eine bauzaun-wand voller plakate „no measure, no pressure.“, ein mann mit kaffeebecher bleibt stehen und liest."
            fill
            sizes="(max-width: 900px) 1px, 55vw"
            className={styles.cover}
          />
        </div>
        <p className={styles.whoCaption}>
          das bild hat eine ki gemacht. der satz auf den plakaten ist von uns.
        </p>
      </div>

      <div className={styles.whoText}>
        <h2 id="plakat-wer" className={styles.h2}>
          wer wir sind.
        </h2>
        <p className={styles.whoBody}>
          angefangen hat es mit drei freunden an einem abend. irgendwann ging es um die größe und
          darum, dass nie einer drüber redet. alle drei kannten das seit der schulumkleide. danach
          gab es sticker, dann diesen club.
        </p>
        <p className={styles.whoBody}>
          einen clubnamen bekommt hier jeder. ich bin {MACHER}, die anderen beiden heißen {BINDEGLIED}{' '}
          und {STAMMGLIED}. ich habe die seite gebaut und lese selbst, was ihr uns schickt. die
          beiden helfen mit. die tür steht offen.
        </p>
      </div>

      <div className={styles.whoDoes}>
        <h3 className={styles.whoSub}>was wir machen.</h3>
        <ul className={styles.whoNotes} role="list">
          {DOES.map((d, i) => (
            <li key={d.href} className={`${styles.note} ${styles.whoNote} ${styles[d.paper]}`}>
              <Tape seed={i} />
              <Link href={d.href} className={styles.whoLink}>
                <span className={styles.whoLinkText}>{d.text}</span>
                <span className={styles.whoLinkMore}>
                  <span className={styles.whoLinkWord}>{d.more} </span>
                  <span className={styles.whoArrow} aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
              <PaperSkin seed={92 + i} sheen={false} />
            </li>
          ))}
        </ul>
        <p className={styles.whoAside}>
          du hast selbst keinen penis, aber jemand, den du magst, macht sich wegen seiner größe
          verrückt? dann bist du hier auch richtig.
        </p>
      </div>
    </section>
  );
}
