/**
 * /mit-glied — Pre-Login-Page (V2).
 *
 * Doktrin-Änderung V2 (entscheidungen.md #7): Das ThresholdGate („verstanden,
 * weiter") ist ersetzt durch die H1 „mit-glied. auch ohne-glied." direkt über
 * dem Formular. Das Brand-Statement bleibt als Selbst-Selektion (MEMBER_SECURITY
 * §3 Linie 2), nur der Klick fällt. Plan B: `ThresholdGate` liegt weiter in
 * `_components/` und kann wieder um den Inhalt gelegt werden.
 *
 * Eingeloggte Member werden wie bisher weitergeleitet.
 */

import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentMember } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN } from '@/lib/members/schreiben';
import { Chapter, Faq, Notice, Note, Page, Pair, Points } from '@/components/v2/Page';
import { Beitritt } from '@/components/v2/Beitritt';
import { KarteFilm } from '@/components/v2/Karte';
import { Mail } from '@/components/v2/Mail';
import { pageMetadata } from '@/lib/seo';
import { MACHER } from '@/content/macher';

export const metadata = pageMetadata({
  path: '/mit-glied',
  title: 'mit-glied.',
  description: 'mit-glied. auch ohne-glied. kostenlos, kein abo, kein passwort.',
  indexable: false, // mitglieder-bereich bleibt draußen (IA §5)
});

interface MitGliedPageProps {
  searchParams: Promise<{ deleted?: string; berichte?: string; error?: string }>;
}

const ERROR_VOICE: Record<string, { heading: string; body: ReactNode }> = {
  invalid_link: {
    heading: 'dieser link geht nicht.',
    body: 'fordere unten einen neuen an. der frische funktioniert.',
  },
  expired_link: {
    heading: 'der link ist abgelaufen.',
    body: 'jeder link gilt eine stunde. unten bekommst du einen neuen.',
  },
  profile_create: {
    heading: 'beim einrichten hat es gehakt.',
    body: (
      <>
        probier es nochmal. wenn es wieder nicht klappt, schreib an <Mail an="hello" />.
      </>
    ),
  },
  not_signed_in: {
    heading: 'du bist gerade nicht drin.',
    body: 'mail eingeben, link kommt, einmal klicken.',
  },
};

export default async function MitGliedPage({ searchParams }: MitGliedPageProps) {
  const { deleted, berichte, error } = await searchParams;
  const errorVoice = error ? ERROR_VOICE[error] : undefined;

  // Eingeloggte User landen direkt im Mitgliederbereich. Ausnahmen: nach
  // Account-Löschung und bei Fehler-Redirects, da ist die Session meist weg.
  if (!deleted && !error) {
    const session = await getCurrentMember();
    if (session) {
      redirect(
        session.profile.onboarding_completed_at ? '/mit-glied/eingang' : '/mit-glied/willkommen',
      );
    }
  }

  const status =
    deleted === '1'
      ? {
          eyebrow: 'gelöscht',
          heading: 'dein konto ist weg.',
          body:
            berichte === 'bleiben'
              ? 'deine mail auch. deine erschienenen berichte stehen unter geändertem namen weiter da. wenn du wiederkommst, fängst du neu an.'
              : 'deine mail und deine berichte auch. wenn du wiederkommst, fängst du neu an.',
        }
      : errorVoice
        ? { eyebrow: undefined, ...errorVoice }
        : null;

  return (
    <Page>
      <Beitritt
        kopf
        drinnen={false}
        lead="ein club für alle, die beim längenvergleich nicht mehr mitmachen. kostet nichts, eine mail reicht."
        hinweis={
          status && (
            <Notice eyebrow={status.eyebrow} title={status.heading}>
              {status.body}
            </Notice>
          )
        }
      />

      <Chapter
        title="was es heute schon gibt."
        aside={
          <KarteFilm alt="eine mit-glied-karte im hochformat. auf dem plakat steht „mit-glied. auch ohne-glied.“, darauf kleben der clubname schiefer-schwengel und „seit 24. juni 2026“, oben steht @smallp.club." />
        }
      >
        <Points
          items={[
            {
              lead: 'post von uns.',
              text: 'nur wenn du sie anhakst. bisher haben wir noch keine verschickt. abbestellen geht jederzeit.',
            },
            {
              lead: 'einen clubnamen.',
              text: 'gewürfelt aus 230 wörtern für penis in 19 sprachen. du würfelst, bis einer passt, dann bleibt er.',
            },
            SCHREIBEN_OFFEN
              ? {
                  lead: 'deine eigenen berichte.',
                  text: `ab dem zweiten tag kannst du aufschreiben, was du erlebt hast. ${MACHER} vom club liest den text. erst dann erscheint er unter stimmen, mit deinem clubnamen. nicht jeder kommt durch. kennt ein anderes mit-glied, was du beschreibst, kann es einen zettel an deinen bericht kleben.`,
                }
              : {
                  lead: 'die stimmen.',
                  text: 'bisher ein bericht, vom club selbst geschrieben. schreiben, kommentieren und reagieren geht gerade nicht.',
                },
            {
              lead: 'die mit-glied-karte.',
              text: 'als bild und video für story und status, und in a6 zum ausdrucken. darauf dein clubname und der tag, an dem du dazugekommen bist.',
            },
            {
              lead: 'der quellen-keller.',
              text: 'die studien hinter unseren fakten, sortiert und in zwei sätzen eingeordnet.',
            },
          ]}
        />
        <Note>
          werkstatt, post-archiv und shop findest du auch schon. da ist aber noch nichts drin.
        </Note>
      </Chapter>

      <Pair>
        <Chapter title="was wir über dich wissen.">
          <Points
            items={[
              {
                lead: 'was wir speichern:',
                text: 'deine mail, deinen clubnamen, den tag deines beitritts, ob du post von uns willst, und was du schreibst: berichte, kommentare, reaktionen. dazu, wann du dem zugestimmt hast, und deine altersgruppe, wenn du sie bei einem bericht angibst.',
              },
              {
                lead: 'was wir nicht speichern:',
                text: 'deinen echten namen, wo du wohnst, was du hier liest.',
              },
              {
                lead: 'wer es sieht:',
                text: 'deine mail und deine altersgruppe sieht kein anderes mit-glied, nur wir und die anbieter, die sie für uns speichern oder verschicken. erschienene berichte liest jeder, kommentare nur mit-glieder. darunter steht dein clubname. reagierst du nur, sehen andere mit-glieder, dass jemand reagiert hat, aber nicht, wer.',
              },
              {
                lead: 'wie du gehst:',
                text: 'im mit-glied-bereich auf „konto löschen“. das gilt sofort.',
              },
              {
                lead: 'was bleibt:',
                text: 'ist ein bericht von dir erschienen, fragen wir beim löschen, ob er mitgeht oder unter geändertem namen stehen bleibt. haben wir mal was von dir nicht freigegeben oder heruntergenommen, bleibt der grund in unserem protokoll. einzelne berichte ziehst du jederzeit zurück.',
              },
            ]}
          />
        </Chapter>
        <div>
          <Chapter title="kein abo. auch später nicht.">
            <p>
              keine premium-stufe, keine paywall, keine bezahlte version. mit-glied kostet nichts.
            </p>
            <p>
              die seite soll sich mal über sticker und kleidung tragen. deine daten verkaufen wir an
              niemanden.
            </p>
            <p>
              es gibt hier kein forum, keine profile und keine nachrichten zwischen mit-gliedern.{' '}
              {SCHREIBEN_OFFEN
                ? 'unter berichten kannst du reagieren und kommentieren, wenn du willst.'
                : 'auch reagieren und kommentieren geht gerade nicht.'}
            </p>
          </Chapter>
          <Chapter title="vier fragen, kurz beantwortet.">
            <Faq
              items={[
                {
                  q: 'muss ich einen kleinen penis haben?',
                  a: 'nein. mit-glied heißt, du findest die haltung richtig. wie groß deiner ist, fragt hier keiner.',
                },
                {
                  q: 'sieht jemand, dass ich hier bin?',
                  a: 'in deinem postfach landet eine mail mit dem betreff „ohne passwort. ein klick.“ ein öffentliches profil gibt es nicht, eine liste der mit-glieder auch nicht.',
                },
                {
                  q: 'muss ich etwas schreiben?',
                  a: SCHREIBEN_OFFEN
                    ? 'nein. lesen reicht. wer schreiben will, kann das ab dem zweiten tag, und wer es nie tut, ist genauso dabei.'
                    : 'nein. lesen reicht, und wer nie schreibt, ist genauso dabei. gerade geht schreiben sowieso nicht.',
                },
                {
                  q: 'was kostet das?',
                  a: 'nichts. die seite soll sich mal über sticker und kleidung tragen, nicht über dich.',
                },
              ]}
            />
          </Chapter>
        </div>
      </Pair>
    </Page>
  );
}
