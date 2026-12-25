import { MYTHS } from '@/content/data/myths';
import { Beitritt } from '../Beitritt';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PROMPT_OPTIONS } from '@/app/[locale]/mit-glied/erfahrungen/neu/story-types';
import { Gap } from './Gap';
import { Hero } from './Hero';
import { MythPaste } from './MythPaste';
import { OpenCards } from './OpenCards';
import { PartnerWall } from './PartnerWall';
import { Voices, type VoiceNote } from './Voices';
import { Who } from './Who';
import styles from './Plakat.module.css';

const NOTE_COUNT = 6;
const MAX_NOTE_CHARS = 150;

/** Kürzt an einer Wortgrenze, damit ein Zettel ein Zettel bleibt. */
function trim(body: string): string {
  const t = body.trim().replace(/\s+/g, ' ');
  if (t.length <= MAX_NOTE_CHARS) return t;
  const cut = t.slice(0, MAX_NOTE_CHARS);
  return `${cut.slice(0, cut.lastIndexOf(' '))} …`;
}

/** Freigegebene Berichte plus ein freier Zettel. Nie erfunden. */
async function loadNotes(): Promise<VoiceNote[]> {
  const notes: VoiceNote[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = supabase.from('stories') as any;
    const { data } = await table
      .select('id, pseudonym, body')
      .eq('status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(NOTE_COUNT);
    for (const r of (data as { id: string; pseudonym: string; body: string }[] | null) ?? []) {
      notes.push({ kind: 'story', id: r.id, body: trim(r.body), pseudonym: r.pseudonym });
    }
  } catch {
    // Ohne Supabase-Config rendert die Wand nur Prompt-Zettel.
  }
  // Genau ein freier Zettel als Einladung. Mehrere sahen im Blindtest
  // aus wie ein Ladefehler.
  const invite = PROMPT_OPTIONS[0];
  if (invite) notes.push({ kind: 'prompt', id: invite.key, prompt: invite.label });
  return notes;
}

/**
 * Plakatnacht — Startseite V2 (Branch v2-redesign).
 *
 * Eine Kampagne an der Wand, in der Reihenfolge der Fragen eines Fremden:
 * worum geht es, wer seid ihr, bin ich normal, stimmt das, was sagen andere, kann ich euch
 * trauen, wie mache ich mit. Organisationen finden ihre Wand danach, damit
 * nichts zwischen den offenen Karten und dem Formular steht.
 * Entscheidungsprotokoll: ~/.claude/team/projekte/smallp-v2/.
 */
export async function Plakatnacht() {
  const myth = MYTHS[0]!;
  const notes = await loadNotes();

  return (
    <main id="main-content" className={styles.page}>
      <Hero />
      <Who />
      <Gap />
      <MythPaste myth={myth.myth} fact={myth.fact} source={myth.sourceShort} href="/mythen" />
      <Voices notes={notes} />
      <OpenCards />
      <Beitritt lead="wir finden: den druck macht der vergleich, nicht dein penis. wenn du das auch so siehst, gehörst du dazu." />
      <PartnerWall />
    </main>
  );
}
