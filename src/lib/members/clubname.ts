/**
 * Clubnamen: Welche sind frei, und wem gehört einer, bis das Konto steht?
 *
 * Endgültig entscheidet die Datenbank, dort ist jeder Name nur einmal möglich.
 * Zwischen „link schicken“ und dem ersten Login gibt es aber noch kein Konto.
 * So lange liegt der gewürfelte Name in Upstash und verfällt von selbst.
 *
 * Er gehört dem Browser, der ihn gewürfelt hat, nie der Mail. Eine Mail kann jeder
 * eintragen: Hinge der Name daran, könnte jemand einer Person einen Namen unterschieben
 * und sie später drinnen daran erkennen. In Upstash steht deshalb nur ein Zufallswert,
 * den allein dieser Browser kennt.
 *
 * Ist Upstash nicht erreichbar, wird nichts versprochen und nichts blockiert.
 */

import 'server-only';

import { randomBytes, randomInt } from 'node:crypto';
import { Redis } from '@upstash/redis';
import { getUpstashCredentials } from '@/lib/rate-limit';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import { isValidPseudonym } from './pseudonym';
import { ADJECTIVES, getGender, SYNONYM_WORDS } from './pseudonym-pool';
import { fehlerKurz } from '@/lib/fehler';

/** `frei`: liegt jetzt bereit. `weg`: hat schon jemand. `offen`: lässt sich gerade nicht sagen. */
export type Wish = 'frei' | 'weg' | 'offen';

/** Der Link gilt eine Stunde. Etwas länger, damit ein Klick in letzter Minute noch zählt. */
const HOLD_SECONDS = 70 * 60;
/** Nur damit zwischen „ist frei“ und dem Eintragen niemand dazwischenkommt. */
const TAKE_SECONDS = 30;

export const CLUBNAME_COOKIE = 'spc_clubname';
export const clubnameCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: HOLD_SECONDS,
};

const nameKey = (name: string) => `spc:cn:${name}`;
const wishKey = (owner: string) => `spc:cw:${owner}`;

/** Der Zufallswert aus dem Cookie. Alles andere gilt nicht, der Wert kommt von außen. */
export const readOwner = (cookie: string | undefined) =>
  cookie && /^[\w-]{22}$/.test(cookie) ? cookie : null;
export const newOwner = () => randomBytes(16).toString('base64url');

let client: Redis | null = null;
/**
 * Eigene Verbindung mit kurzer Geduld. Der Name ist eine Zugabe, für ihn darf weder
 * das Absenden noch der Login hängen: ein Versuch, eine Sekunde.
 */
function store(): Redis | null {
  const creds = getUpstashCredentials();
  if (!creds) return null;
  client ??= new Redis({ ...creds, retry: false, signal: () => AbortSignal.timeout(1000) });
  return client;
}

async function isTaken(name: string): Promise<boolean> {
  const { data, error } = await createSupabaseServiceClient()
    .from('profiles')
    .select('user_id')
    .eq('pseudonym', name)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

/** `false`: Gerade hält ihn jemand anderes. */
async function hold(redis: Redis, name: string, owner: string, seconds: number) {
  const key = nameKey(name);
  if ((await redis.set(key, owner, { nx: true, ex: seconds })) === 'OK') return true;
  if ((await redis.get<string>(key)) !== owner) return false;
  await redis.expire(key, seconds);
  return true;
}

async function letGo(redis: Redis, name: string, owner: string) {
  if ((await redis.get<string>(nameKey(name))) === owner) await redis.del(nameKey(name));
}

/** Direkt vor dem Eintragen. `false`: Jemand hat ihn draußen gewürfelt und wartet auf den Link. */
export async function takeClubname(name: string, userId: string): Promise<boolean> {
  try {
    const redis = store();
    return !redis || (await hold(redis, name, `u:${userId}`, TAKE_SECONDS));
  } catch (err) {
    console.error('[clubname] take failed:', fehlerKurz(err));
    return true;
  }
}

/**
 * Für Vorschläge: trägt ihn niemand, und liegt er für niemanden bereit? Klappt eine
 * Abfrage nicht, gilt er als frei. Einen doppelten Namen verhindert die Datenbank.
 */
export async function isClubnameFree(name: string): Promise<boolean> {
  const [taken, holder] = await Promise.allSettled([
    isTaken(name),
    store()?.get<string>(nameKey(name)),
  ]);
  for (const r of [taken, holder])
    if (r.status === 'rejected') console.error('[clubname] lookup failed:', fehlerKurz(r.reason));
  return !(
    (taken.status === 'fulfilled' && taken.value) ||
    (holder.status === 'fulfilled' && holder.value)
  );
}

/** Beim Anfordern des Links: den gewürfelten Namen zurücklegen. Je Browser liegt höchstens einer. */
export async function wishClubname(name: string, owner: string): Promise<Wish> {
  try {
    const redis = store();
    if (!redis) return 'offen';
    const before = await redis.get<string>(wishKey(owner));
    if (!(await hold(redis, name, owner, HOLD_SECONDS))) return 'weg';
    const taken = await isTaken(name).catch((err) => {
      console.error('[clubname] lookup failed:', fehlerKurz(err));
      return null;
    });
    if (taken !== false) {
      await letGo(redis, name, owner);
      return taken ? 'weg' : 'offen';
    }
    await redis.set(wishKey(owner), name, { ex: HOLD_SECONDS });
    if (before && before !== name) await letGo(redis, before, owner);
    return 'frei';
  } catch (err) {
    console.error('[clubname] wish failed:', fehlerKurz(err));
    return 'offen';
  }
}

/** Beim ersten Login: der Name, der für diesen Browser bereitliegt. */
export async function wishedClubname(owner: string): Promise<string | null> {
  try {
    const redis = store();
    const name = await redis?.get<string>(wishKey(owner));
    if (!redis || !name || !isValidPseudonym(name)) return null;
    return (await redis.get<string>(nameKey(name))) === owner ? name : null;
  } catch (err) {
    console.error('[clubname] wish lookup failed:', fehlerKurz(err));
    return null;
  }
}

/** Nach dem Login braucht den Merker niemand mehr: Der Name steht im Profil oder ist wieder frei. */
export async function forgetWish(owner: string): Promise<void> {
  try {
    const redis = store();
    const name = await redis?.get<string>(wishKey(owner));
    if (!redis || !name) return;
    await letGo(redis, name, owner);
    await redis.del(wishKey(owner));
  } catch (err) {
    console.error('[clubname] forget failed:', fehlerKurz(err));
  }
}

/**
 * Was auf dem Plakat gewürfelt wird: nur Wörter, die auch ohne Vorwissen als
 * Augenzwinkern lesbar sind. Derbe und unbekannte warten drinnen. Fliegt eins aus
 * dem Pool, verschwindet es auch hier.
 */
export const CLUBNAME_WORDS: readonly string[] = [
  'schniedelwutz',
  'pillermann',
  'zipfel',
  'rüssel',
  'piepmatz',
  'zauberstab',
  'wunderhorn',
  'spargel',
  'gurke',
  'banane',
  'nudel',
  'lurch',
  'lümmel',
  'pisello',
  'zizi',
  'dödel',
  'salami',
  'lörres',
].filter((word) => SYNONYM_WORDS.has(word));

/** So viele Namen gehen an den Würfel. Sind weniger Wörter frei, bekommen sie Eigenschaften. */
const DICE = 18;
const ENOUGH = 10;
/** Länger passt nicht auf den Streifen. */
const STRIP = 13;

const PAIRS = CLUBNAME_WORDS.flatMap((word) => {
  const gender = getGender(word);
  return gender ? ADJECTIVES.map((adjective) => `${adjective[gender]}-${word}`) : [];
}).filter((name) => name.length <= STRIP);

function shuffled<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

async function lookUpFree(): Promise<string[]> {
  const pool = [...CLUBNAME_WORDS, ...shuffled(PAIRS).slice(0, 2 * DICE)];
  const [{ data, error }, holders] = await Promise.all([
    createSupabaseServiceClient().from('profiles').select('pseudonym').in('pseudonym', pool),
    store()?.mget<(string | null)[]>(...pool.map(nameKey)),
  ]);
  if (error) throw error;
  const gone = new Set((data as { pseudonym: string }[]).map((row) => row.pseudonym));
  const free = pool.filter((name, i) => !gone.has(name) && !holders?.[i]);
  const words = free.filter((name) => !name.includes('-'));
  return shuffled(
    words.length >= ENOUGH
      ? words
      : [...words, ...free.filter((n) => n.includes('-'))].slice(0, DICE),
  );
}

const FRESH_MS = 30_000;
let recent: { at: number; names: Promise<string[]> } | null = null;

/**
 * Namen für den Würfel auf den offenen Seiten, höchstens eine halbe Minute alt. Wer
 * gleichzeitig fragt, teilt sich eine Abfrage. Auch ein Fehler gilt so lange, damit
 * ein Ausfall nicht mit jedem Besuch neue Abfragen auslöst.
 */
export function freeClubnames(): Promise<string[]> {
  if (!recent || Date.now() - recent.at >= FRESH_MS)
    recent = { at: Date.now(), names: lookUpFree() };
  return recent.names;
}
