import { pageStyles } from '@/components/v2/Page';
import { PaperSkin } from '@/components/v2/PaperSkin';
import { Karte } from '@/components/v2/Karte';
import { MitGliedKarte } from '../_components/MitGliedKarte';
import { PrintTrigger } from './_components/PrintTrigger';
import styles from './karte.module.css';

const WOHIN = ['an den kühlschrank.', 'hinters handy-cover.', 'in die schublade. zählt auch.'];

/** Inhalt ohne Shell, damit /preview/mitglied ihn ohne Login zeigen kann. */
export function KarteContent({ pseudonym, joinedDate }: { pseudonym: string; joinedDate: string }) {
  return (
    <>
      <Karte
        titel="deine karte."
        text="dein clubname und der tag, seit dem du dabei bist. kein ausweis, keine nummer."
        name={pseudonym}
        seit={joinedDate}
      />

      <section className={styles.druck}>
        <div className={styles.blatt}>
          <MitGliedKarte pseudonym={pseudonym} joinedDate={joinedDate} />
        </div>
        <div className={styles.worte}>
          <h2 className={styles.titel}>oder auf papier.</h2>
          <p>
            a6 quer. im druckdialog die ränder auf null stellen. „als pdf sichern“ geht da auch.
          </p>
          <PrintTrigger />
          <p className={styles.wohin}>wohin damit?</p>
          <ul className={styles.notes}>
            {WOHIN.map((w, i) => (
              <li key={w} className={[styles.note, pageStyles.fine].join(' ')}>
                {w}
                <PaperSkin seed={141 + i} sheen={false} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
