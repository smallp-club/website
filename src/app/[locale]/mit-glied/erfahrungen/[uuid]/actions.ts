'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentMember } from '@/lib/members/auth';
import { SCHREIBEN_OFFEN, SCHREIBEN_ZU } from '@/lib/members/schreiben';
import {
  angabenAus,
  neueZustimmung,
  pruefeAngaben,
  vermerk,
  zustimmungAn,
} from '@/lib/members/zustimmung';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { EigenerBerichtState } from './eigener-types';

/**
 * Was jemand mit einem eigenen Bericht tun kann: zurückziehen und nachträglich zustimmen.
 *
 * Beides läuft über die Service-Role. Der Filter auf `user_id` aus der Session ist deshalb die
 * Zugriffskontrolle, die Kennung aus dem Formular kann jeder schicken.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUSGELOGGT = 'du bist nicht mehr eingeloggt. hol dir unter mit-glied einen neuen link.';
/** Für fremde, falsche und schon gelöschte Berichte gleich, damit niemand herumprobieren kann. */
const NICHT_DA = 'diesen bericht gibt es bei dir nicht mehr. lad die seite neu.';
const VERSUCHE = 3;

function berichte() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createSupabaseServiceClient().from('stories') as any;
}

/**
 * Löscht den eigenen Bericht in jedem Stand. Reaktionen, Kommentare, Meldungen und Prüfwerte
 * dazu gehen über die Fremdschlüssel mit. Geht immer, auch wenn Schreiben zu ist (Art. 7 Abs. 3).
 */
export async function zurueckziehenAction(
  _prev: EigenerBerichtState,
  formData: FormData,
): Promise<EigenerBerichtState> {
  const session = await getCurrentMember();
  if (!session) return { status: 'error', message: AUSGELOGGT };
  const id = String(formData.get('story_id') ?? '');
  if (!UUID_RE.test(id)) return { status: 'error', message: NICHT_DA };

  const { data, error } = await berichte()
    .delete()
    .eq('id', id)
    .eq('user_id', session.user.id)
    .select('id');
  if (error) {
    console.error('[story-withdraw]', error.code, error.message);
    return {
      status: 'error',
      message:
        'das hat nicht geklappt, dein bericht ist noch da. probier es nochmal oder schreib uns an hello@smallp.club, dann löschen wir ihn.',
    };
  }
  if (!data?.length) return { status: 'error', message: NICHT_DA };

  // Er stand vielleicht auch auf der Startseite.
  revalidatePath('/', 'layout');
  redirect('/mit-glied/erfahrungen?zurueckgezogen=1');
}

/** Zustimmung für einen Bericht, der schon wartet und von vor der Frage stammt. */
export async function zustimmenAction(
  _prev: EigenerBerichtState,
  formData: FormData,
): Promise<EigenerBerichtState> {
  if (!SCHREIBEN_OFFEN) return { status: 'error', message: SCHREIBEN_ZU };
  const session = await getCurrentMember();
  if (!session) return { status: 'error', message: AUSGELOGGT };
  const id = String(formData.get('story_id') ?? '');
  if (!UUID_RE.test(id)) return { status: 'error', message: NICHT_DA };

  const zustimmung = pruefeAngaben('bericht', angabenAus(formData), 'nachtrag');
  if (zustimmung) return { status: 'error', zustimmung };

  const neu = vermerk(neueZustimmung('bericht'));
  for (let i = 0; i < VERSUCHE; i++) {
    const { data, error } = await berichte()
      .select('flags')
      .eq('id', id)
      .eq('user_id', session.user.id)
      .eq('status', 'pending')
      .maybeSingle();
    if (error) return klapptNicht(error);
    if (!data) return { status: 'error', message: NICHT_DA };

    const flags: string[] = data.flags ?? [];
    // Schon zugestimmt, zum Beispiel per Doppelklick: Die erste Zeit bleibt.
    if (zustimmungAn('bericht', flags)) return fertig();

    // Nur schreiben, wenn die Vermerke noch dieselben sind. Sonst ginge einer verloren, den die
    // Moderation gerade dazugeschrieben hat.
    const { data: geschrieben, error: schreibFehler } = await berichte()
      .update({ flags: [...flags, neu] })
      .eq('id', id)
      .eq('user_id', session.user.id)
      .eq('status', 'pending')
      .contains('flags', flags)
      .containedBy('flags', flags)
      .select('id');
    if (schreibFehler) return klapptNicht(schreibFehler);
    if (geschrieben?.length) return fertig();
  }
  return klapptNicht();
}

function fertig(): EigenerBerichtState {
  revalidatePath('/mit-glied/admin/inbox');
  revalidatePath('/mit-glied/erfahrungen', 'layout');
  return { status: 'success' };
}

function klapptNicht(error?: { code?: string; message?: string }): EigenerBerichtState {
  console.error('[story-consent]', error?.code, error?.message);
  return {
    status: 'error',
    message: 'das hat gerade nicht geklappt, dein ja ist noch nicht gespeichert. probier es gleich nochmal.',
  };
}
