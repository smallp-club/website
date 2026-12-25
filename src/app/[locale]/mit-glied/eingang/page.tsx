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
 *   1. Ankunft — moin + Status-Zeile
 *   2. Karte — freier Hero, kein Card-Wrap
 *   3. Berichte — Editorial-Liste mit Hairlines
 *   4. Lese-Räume — Strip mit Hairlines, kein Card-Grid
 *   5. Einladung — Aushang mit Abreißzetteln
 *   6. Konto — Hairline-Sektion mit Read-only-Daten + Newsletter-Toggle
 */

import { requireMember } from '@/lib/members/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { ShellWrap } from '../_components/MemberShell';
import { MemberPage } from '../_components/MemberPage';
import { toggleNewsletterAction } from './actions';
import { EingangContent, type StoryPreview } from './EingangContent';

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

const STORIES_PREVIEW_LIMIT = 4;

async function loadOwnStories(userId: string): Promise<{
  preview: StoryPreview[];
  total: number;
}> {
  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stories = service.from('stories') as any;
  const { data, count, error } = await stories
    .select('id, prompt_key, status, created_at', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(STORIES_PREVIEW_LIMIT);

  if (error) {
    console.error('[eingang] own stories failed:', error);
    return { preview: [], total: 0 };
  }
  return {
    preview: (data as StoryPreview[] | null) ?? [],
    total: count ?? 0,
  };
}

export default async function EingangPage() {
  const session = await requireMember();
  const { user, profile } = session;
  const joinedDate = BERLIN_DATE.format(new Date(profile.created_at));
  const { preview: stories, total: storyCount } = await loadOwnStories(user.id);

  return (
    <ShellWrap session={session} pageLabel="übersicht">
      <MemberPage>
        <EingangContent
          pseudonym={profile.pseudonym}
          joinedDate={joinedDate}
          stories={stories}
          storyCount={storyCount}
          newsletterOptIn={profile.newsletter_opt_in ?? false}
          newsletterAction={toggleNewsletterAction}
        />
      </MemberPage>
    </ShellWrap>
  );
}
