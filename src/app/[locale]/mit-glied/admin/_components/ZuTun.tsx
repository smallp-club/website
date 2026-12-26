import Link from 'next/link';
import type { Aufgabe } from '@/lib/members/aufgaben';
import { pageStyles } from '@/components/v2/Page';
import ui from './adminUi.module.css';

const SATZ: Record<Aufgabe['art'], [einer: string, viele: string]> = {
  krise: ['ein text mit krisenwort', 'texte mit krisenwort'],
  gemeldet: ['ein bericht ist gemeldet', 'berichte sind gemeldet'],
  berichte: ['ein bericht wartet', 'berichte warten'],
  kommentare: ['ein kommentar wartet', 'kommentare warten'],
};

function seit(iso: string): string {
  const stunden = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (stunden < 1) return 'gerade eben';
  if (stunden < 24) return stunden === 1 ? 'seit einer stunde' : `seit ${stunden} stunden`;
  const tage = Math.floor(stunden / 24);
  return tage === 1 ? 'seit einem tag' : `seit ${tage} tagen`;
}

/** Ob ein Zettel hängen muss. Sonst reicht `NichtsZuTun` im Kopf. */
export function hatZettel(aufgaben: Aufgabe[] | null | undefined): aufgaben is Aufgabe[] | null {
  return aufgaben === null || (aufgaben?.length ?? 0) > 0;
}

/** Mit Weg zur Inbox: Solange Schreiben zu ist, können dort noch Texte warten. */
export function NichtsZuTun() {
  return (
    <>
      gerade ist nichts zu tun. was noch wartet, steht in der{' '}
      <Link href="/mit-glied/admin/inbox" prefetch={false} className={pageStyles.link}>
        inbox
      </Link>
      .
    </>
  );
}

/**
 * „zu tun“ auf dem Bogen im Seitenkopf, gleich in der Übersicht nach dem Login und im Admin.
 * Nur Anzahl und Alter, nie Text, Clubname oder Kennung. Ein Tipp führt dorthin, wo entschieden
 * wird, über `admin/zu-tun`.
 */
export function ZuTun({ aufgaben }: { aufgaben: Aufgabe[] | null }) {
  if (!aufgaben) {
    return (
      <p className={ui.notice} role="alert">
        was zu tun ist, lädt gerade nicht. schau gleich nochmal rein.
      </p>
    );
  }
  return (
    <nav aria-labelledby="zu-tun">
      <h2 id="zu-tun" className={ui.blockTitle}>
        zu tun
      </h2>
      <ul className={ui.rows} role="list">
        {aufgaben.map(({ art, anzahl, seit: beginn }) => (
          <li key={art} className={ui.row} data-flag={art === 'krise' ? 'high' : undefined}>
            <Link
              href={`/mit-glied/admin/zu-tun/${art}`}
              prefetch={false}
              className={[ui.rowLink, ui.aufgabe].join(' ')}
            >
              <span className={ui.rowTitle}>
                {anzahl === 1 ? SATZ[art][0] : `${anzahl} ${SATZ[art][1]}`}
              </span>
              <span className={ui.time}>{seit(beginn)}</span>
              <span className={ui.aufgabePfeil} aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
