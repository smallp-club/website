/**
 * /mit-glied/eingang — Heimat im Mit-Glied-Bereich.
 *
 * V2 (2026-11): Wand-Kopf compact, Karte als volle Rasterbreite, danach
 * Kapitel im Satzspiegel. Shell (Sidebar) bleibt unverändert.
 *
 * Brand-Reset (Session 17 nach Kevin-Feedback): „Member-Atelier"-Position.
 * Nicht SaaS-Card-Grid, nicht Editorial-Magazin. Inhalte fließen als
 * Sektionen mit Hairline-Trennern, getragen durch Whitespace und
 * Typographie statt Card-Container.
 *
 * Reihenfolge:
 *   1. Ankunft — moin + Status-Zeile, für Admins der Zettel „zu tun“
 *   2. Karte — freier Hero, kein Card-Wrap
 *   3. Berichte — Blatt mit den Zetteln der anderen, darunter die Liste
 *   4. Lese-Räume — Strip mit Hairlines, kein Card-Grid
 *   5. Einladung — Aushang mit Abreißzetteln
 *   6. Konto — Hairline-Sektion mit Read-only-Daten + Newsletter-Toggle
 */

import { loadAufgaben } from '@/lib/members/aufgaben';
import { requireMember } from '@/lib/members/auth';
import { loadEcho } from '@/lib/members/resonance';
import { loadOwnStories } from '@/lib/members/stories';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';
import { zustimmungAmKonto } from '@/lib/members/zustimmung';
import { zaehleResonanz } from '@/lib/members/zustimmung-konto';
import { toggleNewsletterAction, zustimmungZuruecknehmenAction } from './actions';
import { EingangContent } from './EingangContent';

export const metadata = {
  title: 'übersicht.',
  description: 'dein platz im club.',
  robots: { index: false, follow: false },
};

const BERLIN_DATE = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

export default async function EingangPage() {
  const session = await requireMember();
  const { user, profile } = session;
  const joinedDate = BERLIN_DATE.format(new Date(profile.created_at));
  const zustimmung = zustimmungAmKonto(user.app_metadata);
  const [stories, aufgaben, resonanz] = await Promise.all([
    loadOwnStories(user.id),
    loadAufgaben(session),
    zaehleResonanz(user.id),
  ]);
  const erschienen = stories?.filter((s) => s.status === 'approved').map((s) => s.id) ?? [];
  const echo = await loadEcho(session, erschienen);

  return (
    <ShellWrap session={session} pageLabel="übersicht">
      <MemberPage>
        <EingangContent
          pseudonym={profile.pseudonym}
          joinedDate={joinedDate}
          stories={stories}
          echo={echo}
          newsletterOptIn={profile.newsletter_opt_in ?? false}
          newsletterAction={toggleNewsletterAction}
          zustimmung={{
            seit: zustimmung && BERLIN_DATE.format(new Date(zustimmung.am)).toLowerCase(),
            anzahl: resonanz,
            action: zustimmungZuruecknehmenAction,
          }}
          aufgaben={aufgaben}
        />
      </MemberPage>
    </ShellWrap>
  );
}
