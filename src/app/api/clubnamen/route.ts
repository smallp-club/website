import { NextResponse } from 'next/server';
import { freeClubnames } from '@/lib/members/clubname';
import { fehlerKurz } from '@/lib/fehler';

export const dynamic = 'force-dynamic';

/**
 * Freie Clubnamen für den Würfel. Die Seiten selbst sind fertig gebaut und können
 * Wochen alt sein, deshalb holt der Würfel die Namen frisch. Verrät niemanden: Es
 * sind nur Wörter, die noch keiner trägt.
 */
export async function GET() {
  try {
    return NextResponse.json(
      { names: await freeClubnames() },
      { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } },
    );
  } catch (err) {
    console.error('[clubnamen] lookup failed:', fehlerKurz(err));
    return NextResponse.json(
      { names: [] },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
