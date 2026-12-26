import { Mail } from '@/components/v2/Mail';
import { Chapter, Margin, Page, PageHead, Pair, pageStyles, Points } from '@/components/v2/Page';
import { MACHER, MELDUNG_PER_MAIL } from '@/content/macher';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/hausregeln',
  title: 'hausregeln.',
  description:
    'was bei small p club nicht erscheint, wie wir berichte und kommentare prüfen und wie du widersprichst.',
});

/**
 * /hausregeln (V2, Plakat-Sprache). Sagt, wie moderiert wird (Art. 14 der Verordnung (EU)
 * 2022/2065). Ändert sich etwas an der Prüfung, muss es hier und im Datenschutz stehen.
 */
export default function HausregelnPage() {
  return (
    <Page>
      <PageHead
        eyebrow="berichte und kommentare"
        title="hausregeln"
        lead="was hier nicht erscheint, wer das entscheidet und was du tun kannst, wenn du es anders siehst."
        place="tafel"
      />

      <Chapter
        title="was hier nicht erscheint"
        aside={
          <Margin label="was geht">
            was dir selbst passiert ist oder was jemand zu dir gesagt hat, darfst du aufschreiben,
            auch wenn es hart klingt. manche wörter stoppt das programm trotzdem, auch in einem zitat.
            dann umschreib das wort.
          </Margin>
        }
      >
        <Points
          items={[
            {
              lead: 'beleidigungen, hass und drohungen.',
              text: 'egal, gegen wen.',
            },
            {
              lead: 'angaben, an denen man andere erkennt.',
              text: 'zum beispiel ein voller name, eine adresse oder eine handynummer.',
            },
            {
              lead: 'werbung.',
              text: 'auch nicht für mittel, die irgendwas größer machen sollen.',
            },
            {
              lead: 'sexuelle inhalte mit oder über minderjährige.',
              text: null,
            },
          ]}
        />
      </Chapter>

      <Pair>
        <Chapter title="wie wir prüfen">
          <p>
            zuerst sucht ein programm nach bestimmten wörtern und mustern. manche texte stoppt es
            sofort. das steht dann gleich am formular, und gespeichert ist nichts.
          </p>
          <p>
            jeden anderen bericht und jeden anderen kommentar liest {MACHER} vom club und entscheidet,
            ob er erscheint. erst dann können andere ihn lesen. das programm allein lässt nie etwas durch.
          </p>
        </Chapter>
        <Chapter title="wenn etwas nicht durchkommt">
          <p>
            dann steht an deinem text, warum. bei einem bericht findest du das im mit-glied-bereich
            unter „berichte“, bei einem kommentar direkt an der stelle, an der er stehen würde. steht der bericht nicht mehr da, schreib uns. andere mit-glieder sehen das nicht. nehmen wir später etwas herunter, läuft es genauso.
          </p>
          <p>
            schreibt jemand hass, flutet uns abgesprochen mit anderen oder verstößt immer wieder gegen
            die hausregeln, sperren wir das konto. sperren heißt: wir löschen es, mit allen berichten
            und kommentaren. nur den bericht, um den es ging, behalten wir, aber er steht nirgends
            mehr. den grund schicken wir per mail.
          </p>
        </Chapter>
      </Pair>

      <Pair>
        <Chapter id="widerspruch" title="wenn du es anders siehst">
          <p>
            schreib an{' '}
            <a href="mailto:hello@smallp.club" className={pageStyles.link}>
              <Mail an="hello" />
            </a>
            , um welchen text es geht und warum du es anders siehst. dann liest {MACHER} ihn nochmal
            selbst. wie schnell das geht, können wir nicht versprechen.
          </p>
          <p>du kannst auch vor gericht gehen, mit oder ohne mail an uns.</p>
        </Chapter>
        <Chapter id="melden" title="wenn dir etwas auffällt">
          <p>
            jeden bericht und jeden kommentar von anderen kannst du melden, direkt darunter. wer den
            text geschrieben hat, erfährt von uns nicht, dass du es warst.
          </p>
          {MELDUNG_PER_MAIL && (
            <p>
              willst du eine antwort, melde den text per mail. wie das geht, steht im{' '}
              <a href="/impressum#meldungen" className={pageStyles.link}>
                impressum
              </a>
              .
            </p>
          )}
        </Chapter>
      </Pair>
    </Page>
  );
}
