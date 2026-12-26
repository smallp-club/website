/**
 * Mails an den Club selbst. Sofort, wenn in einem Text ein Krisenwort steht, sonst höchstens eine
 * am Tag über alles, was neu und noch offen ist.
 *
 * Eine Mail steht auf dem Sperrbildschirm. Darin steht deshalb nur, wie viel und welche Art, nie
 * Text, Clubname, Kennung oder warum. Alles andere steht hinter dem zweiten Faktor.
 *
 * Läuft immer nach der Antwort (`after`). Klappt der Versand nicht, merkt die Person davon nichts.
 */

import 'server-only';
import { sendeMail } from '@/lib/brevo';
import { consumeRateLimit, getRedis } from '@/lib/rate-limit';
import { SITE_URL } from '@/lib/seo';
import { zahlwort } from '@/lib/zahlwort';
import { loadOffen } from './aufgaben';
import { fehlerKurz } from '@/lib/fehler';

const TAG_MS = 24 * 60 * 60 * 1000;
/** Bis wohin die letzte Tagesmail gezählt hat. */
const STAND = 'spc:clubmail:stand';

const GLEICH = 'small p club: bitte gleich reinschauen';
const LINK = `${process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL}/mit-glied/admin`;

type Art = 'bericht' | 'kommentar' | 'meldung';
const WORT: Record<Art, [eins: string, viele: string]> = {
  bericht: ['ein bericht', 'berichte'],
  kommentar: ['ein kommentar', 'kommentare'],
  meldung: ['eine meldung', 'meldungen'],
};

const UND = new Intl.ListFormat('de-DE', { type: 'conjunction' });

function aufzaehlung(anzahl: Partial<Record<Art, number>>): string {
  return UND.format(
    (Object.keys(WORT) as Art[]).flatMap((art) => {
      const n = anzahl[art] ?? 0;
      if (n === 0) return [];
      return n === 1 ? WORT[art][0] : `${zahlwort(n)} ${WORT[art][1]}`;
    }),
  );
}

/** Ein Text mit Krisenwort ist gerade eingegangen. */
export async function meldeKrise(art: 'bericht' | 'kommentar'): Promise<void> {
  try {
    const { success } = await consumeRateLimit('krise_mail', 'club');
    if (!success) {
      // Die Mails davor sagen dasselbe, und morgen früh steht er noch einmal in der Tagesmail.
      console.warn('[clubmail] grenze erreicht');
      return;
    }
    const mail = {
      betreff: GLEICH,
      text: `gerade ist ${WORT[art][0]} dazugekommen. bitte lies ihn gleich.\n\n${LINK}`,
    };
    if (!(await sendeMail(mail))) await sendeMail(mail);
  } catch (err) {
    console.error('[clubmail]', fehlerKurz(err));
  }
}

/**
 * Einmal am Tag aus `/api/keepalive`. `sicher`: Der Aufruf kam nachweislich vom Cron. Ohne das und
 * ohne Upstash könnte jeder von außen beliebig viele Mails auslösen, dann geht keine raus.
 */
export async function tagesmail(sicher: boolean): Promise<void> {
  const jetzt = Date.now();
  let seit = jetzt - TAG_MS;
  const redis = getRedis();
  const heute = `spc:clubmail:${new Date(jetzt).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })}`;
  try {
    if (!redis) throw new Error('upstash fehlt');
    if (!(await redis.set(heute, 1, { nx: true, ex: 2 * 24 * 60 * 60 }))) return;
    seit = Number(await redis.get(STAND)) || seit;
  } catch (err) {
    console.error('[clubmail] stand', fehlerKurz(err));
    if (!sicher) return;
  }

  try {
    const mail = await tagestext(seit, jetzt);
    if (mail === null || (mail && !(await sendeMail(mail)))) {
      // Beim nächsten Lauf nochmal, mit allem, was bis dahin dazukommt.
      await redis?.del(heute);
      return;
    }
    await redis?.set(STAND, jetzt);
  } catch (err) {
    console.error('[clubmail]', fehlerKurz(err));
  }
}

/** `undefined`: nichts zu sagen. `null`: Die Datenbank antwortet nicht. */
async function tagestext(
  seit: number,
  jetzt: number,
): Promise<{ betreff: string; text: string } | null | undefined> {
  const offen = await loadOffen();
  if (!offen) return null;

  const neu: Record<Art, number> = { bericht: 0, kommentar: 0, meldung: 0 };
  const zuerst: Record<Art, number> = { bericht: 0, kommentar: 0, meldung: 0 };
  for (const [art, zeilen] of offen) {
    for (const { zeiten, abschnitt } of zeilen) {
      const text = abschnitt === 'kommentare' ? 'kommentar' : 'bericht';
      if (art === 'krise') {
        zuerst[text] += 1;
        continue;
      }
      const dazu = zeiten.map((z) => Date.parse(z)).filter((z) => z >= seit && z < jetzt).length;
      neu[art === 'gemeldet' ? 'meldung' : text] += dazu;
    }
  }

  const dringend = aufzaehlung(zuerst);
  const rest = aufzaehlung(neu);
  if (!dringend && !rest) return undefined;
  return {
    betreff: dringend ? GLEICH : 'small p club: es gibt was zu lesen',
    text: [
      dringend && `bitte zuerst lesen: ${dringend}.`,
      rest && `seit der letzten mail neu: ${rest}.`,
      LINK,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}
