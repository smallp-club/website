import { SubmitButton } from '@/components/primitives/SubmitButton';
import { pageStyles } from '@/components/v2/Page';
import ui from '../../_components/adminUi.module.css';
import styles from './detail.module.css';
import { keepAction, readAction, restoreAction, takeDownAction } from '../actions';

export interface Ziel {
  art: 'story' | 'comment';
  id: string;
  storyId: string;
}

function Kennung({ art, id, storyId }: Ziel) {
  return (
    <>
      <input type="hidden" name="art" value={art} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="story_id" value={storyId} />
    </>
  );
}

/** Grund und Knopf. Mit `meldungen` dazu die zweite Antwort: „stehen lassen“. */
export function Herunternehmen({ meldungen = [], ...ziel }: Ziel & { meldungen?: string[] }) {
  const feld = `grund-${ziel.id}`;
  return (
    <form action={takeDownAction} className={styles.banForm}>
      <Kennung {...ziel} />
      {meldungen.map((id) => (
        <input key={id} type="hidden" name="meldung" value={id} />
      ))}
      <label className={ui.label} htmlFor={feld}>
        grund. ohne ihn geht herunternehmen nicht.
      </label>
      <p id={`${feld}-hinweis`} className={ui.hint}>
        {ziel.art === 'story'
          ? 'wer den bericht geschrieben hat, liest das genau so. sag, was im text das problem ist, zum beispiel: „im text steht ein name.“ schreib nichts rein, was verrät, wer gemeldet hat. der grund steht auch im protokoll.'
          : 'steht nur im protokoll.'}
      </p>
      <textarea
        id={feld}
        name="grund"
        required
        rows={2}
        maxLength={500}
        className={ui.textarea}
        aria-describedby={`${feld}-hinweis`}
      />
      <div className={ui.decide}>
        <SubmitButton variant="destructive">herunternehmen</SubmitButton>
        {meldungen.length > 0 && (
          <SubmitButton variant="accent" formAction={keepAction} formNoValidate>
            stehen lassen
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

/**
 * Hakt einen wartenden Text mit Krisenwort ab, ohne ihn ablehnen zu müssen. Die Nummer zeigt
 * `SuicideHelpStrip` nach dem Absenden, bei Berichten und bei Kommentaren. Dass die
 * Telefonseelsorge auch Angehörige und Freunde unterstützt, steht dort unter
 * telefonseelsorge.de/sorgen-themen/suizidpraevention, Punkt 10 (gelesen am 26.12.2026).
 */
export function Gelesen(ziel: Ziel) {
  return (
    <form action={readAction} className={styles.gelesen}>
      <Kennung {...ziel} />
      <p>
        hier steht ein wort, das nach suizid klingt. gleich nach dem absenden stand auf der seite
        die nummer der telefonseelsorge. macht dir der text sorgen, hol dir dort selbst rat:{' '}
        <a href="tel:08001110111" className={pageStyles.link}>
          0800 111 0 111
        </a>
        . die sind auch für leute da, die sich um andere sorgen.
      </p>
      <p>
        abhaken nimmt den text nur aus „zu tun“. er bleibt in der inbox, und niemand bekommt eine
        nachricht.
      </p>
      <SubmitButton variant="ghost">als gelesen abhaken</SubmitButton>
    </form>
  );
}

export function WiederZeigen(ziel: Ziel) {
  return (
    <form action={restoreAction}>
      <Kennung {...ziel} />
      <SubmitButton variant="ghost">wieder zeigen</SubmitButton>
    </form>
  );
}
