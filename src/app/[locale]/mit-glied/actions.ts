'use server';

import { randomInt } from 'node:crypto';
import { isValidEmail, isDisposableEmail } from '@/lib/email-validation';
import { hashEmail, hashIp } from '@/lib/hash';
import { getClientIp } from '@/lib/client-ip';
import { consumeRateLimit } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isBanned } from '@/lib/members/blocklist';
import {
  CLUBNAME_COOKIE,
  clubnameCookieOptions,
  newOwner,
  readOwner,
  wishClubname,
} from '@/lib/members/clubname';
import { isValidPseudonym } from '@/lib/members/pseudonym';
import { LOGIN_PENDING_COOKIE, loginPendingCookieOptions } from '@/lib/members/login-pending';
import { cookies } from 'next/headers';
import type { AuthFormState } from './auth-types';
import { fehlerKurz } from '@/lib/fehler';

/**
 * Pre-Auth-Pipeline für Magic-Link-Send.
 *
 * Reihenfolge (alle müssen passieren):
 *  1. Turnstile-Token verifizieren
 *  2. Email-Syntax + Disposable-Domain prüfen
 *  3. Blocklist-Check (email-hash + ip-hash)
 *  4. Rate-Limits (3/Email/h, 5/IP/24h)
 *  5. supabase.auth.signInWithOtp() rufen (gebannte Adressen: nur so tun)
 *  6. Gewürfelten Clubnamen zurücklegen, siehe lib/members/clubname.ts
 *
 * Fehler-Messages folgen MEMBER_SECURITY.md §8 (Brand-Voice).
 *
 * AuthFormState + initialAuthFormState liegen in auth-types.ts —
 * Next.js 16 'use server' erlaubt nur async function exports.
 */

// IP-Resolver lebt in src/lib/client-ip.ts — cf-connecting-ip zuerst,
// damit Client-Spoofs auf x-forwarded-for nicht durchgehen (Security H3).

export async function requestMagicLink(
  prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  // Ein Fehler in einem Dienst (Upstash, Turnstile, Supabase) darf nie die
  // ganze Seite in die Fehlerseite werfen. Lieber eine ruhige Meldung am Formular.
  try {
    return await requestMagicLinkInner(prev, formData);
  } catch (err) {
    console.error('[magic-link] unhandled:', fehlerKurz(err));
    return { status: 'error', message: 'klappt gerade nicht (fehler x). probier es später nochmal.' };
  }
}

async function requestMagicLinkInner(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const turnstileToken = String(formData.get('cf-turnstile-response') ?? '');
  const newsletterOptIn = formData.get('newsletter') === 'on';
  const rolled = String(formData.get('clubname') ?? '');
  const clubname = isValidPseudonym(rolled) ? rolled : null;

  // 1) Turnstile
  // Security-Audit M1: Ist in Supabase Auth die CAPTCHA-Pflicht an
  // (SUPABASE_AUTH_CAPTCHA=1), prüft Supabase das Token selbst. Dann schützt
  // es auch den direkten Weg über die Supabase-API. Ein Turnstile-Token gilt
  // nur einmal, deshalb prüfen wir es dann nicht zusätzlich hier.
  const ip = await getClientIp();
  const supabaseChecksCaptcha = process.env.SUPABASE_AUTH_CAPTCHA === '1';
  const captchaOk = supabaseChecksCaptcha
    ? turnstileToken.length > 0
    : await verifyTurnstileToken({ token: turnstileToken, ip: ip ?? undefined });
  if (!captchaOk) {
    return {
      status: 'error',
      message: 'der bot-check klemmt. lad die seite neu, dann nochmal.',
    };
  }

  // 2) Email-Form + Disposable
  if (!isValidEmail(email)) {
    return { status: 'error', message: 'da stimmt was nicht. eine mail-adresse sieht so aus: du@beispiel.de' };
  }
  if (isDisposableEmail(email)) {
    return { status: 'error', message: 'wegwerf-adressen gehen hier nicht. nimm eine, die du behältst.' };
  }

  // 3) Blocklist
  const emailHash = hashEmail(email);
  const ipHash = ip ? hashIp(ip) : null;
  // Security-Audit M3: gebannte Adressen gehen denselben Weg wie alle anderen,
  // mit Bremse, Merker und Clubname, nur ohne Mail (siehe `pretendToSend`). Sonst
  // verrät das Formular Dritten, wer hier gesperrt wurde.
  const banned = await isBanned(emailHash, ipHash);

  // 4) Rate-Limits — beide für localhost gebypasst, damit Dev-Testen nicht
  // durch das Cap blockiert wird (sonst hängen wir bei Iteration nach
  // Link-Expiry oder Re-Login schnell im Limit).
  // Security-Audit M4: bypass NUR in non-production aktiv — wenn Vercel
  // mal eine IP-loose-Region hat, bleibt der Limit in prod scharf.
  const isLocalhost =
    process.env.NODE_ENV !== 'production' &&
    (!ip || ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1');
  if (!isLocalhost) {
    if (ip) {
      const ipResult = await consumeRateLimit('magic_link_per_ip', ip).catch((err) => {
        console.error('[magic-link] rate-limit backend failed:', fehlerKurz(err));
        return null;
      });
      if (!ipResult) {
        return { status: 'error', message: 'klappt gerade nicht (fehler r). probier es später nochmal.' };
      }
      if (!ipResult.success) {
        return { status: 'error', message: 'zu viele anfragen. probier es später nochmal.' };
      }
    } else if (process.env.NODE_ENV === 'production') {
      // Keine IP ermittelbar → die IP-Bremse würde entfallen und ein
      // Angreifer könnte über rotierende Zieladressen unbegrenzt Mails
      // auslösen. In Production hart abbrechen (Security-Audit M2).
      console.error('[magic-link] no client ip in prod — abort');
      return { status: 'error', message: 'klappt gerade nicht (fehler i). probier es später nochmal.' };
    }
    const emailResult = await consumeRateLimit('magic_link_per_email', emailHash).catch((err) => {
      console.error('[magic-link] rate-limit backend failed:', fehlerKurz(err));
      return null;
    });
    if (!emailResult) {
      return { status: 'error', message: 'klappt gerade nicht (fehler r). probier es später nochmal.' };
    }
    if (!emailResult.success) {
      return {
        status: 'error',
        // Gleicher Text wie bei der IP-Bremse: verrät nicht, dass gerade
        // jemand mit dieser Adresse einloggt (Audit M3).
        message: 'zu viele anfragen. probier es später nochmal.',
      };
    }
  }

  // 5) Magic-Link senden
  const captchaToken = supabaseChecksCaptcha ? turnstileToken : null;
  const failed = banned
    ? await pretendToSend(emailHash, captchaToken, ip)
    : await sendMagicLink(email, newsletterOptIn, captchaToken);
  if (failed) return failed;

  const jar = await cookies();
  jar.set(LOGIN_PENDING_COOKIE, '1', loginPendingCookieOptions);
  if (!clubname) return { status: 'success', email };

  // 6) Erst wenn die Mail wirklich raus ist, liegt der Name bereit, und zwar für
  // diesen Browser. An der Mail darf er nicht hängen, die kann jeder eintragen.
  const owner = readOwner(jar.get(CLUBNAME_COOKIE)?.value) ?? newOwner();
  const stand = await wishClubname(clubname, owner);
  if (stand === 'frei') jar.set(CLUBNAME_COOKIE, owner, clubnameCookieOptions);
  return { status: 'success', email, clubname: { name: clubname, stand } };
}

/**
 * Gesperrte Adresse: antwortet wie `sendMagicLink`, ohne dass etwas rausgeht. Gleiche
 * Prüfung des Tokens, gleiche Pause zwischen zwei Links, ungefähr gleiche Dauer.
 */
async function pretendToSend(
  emailHash: string,
  captchaToken: string | null,
  ip: string | null
): Promise<AuthFormState | null> {
  const [captchaOk, gap] = await Promise.all([
    captchaToken ? verifyTurnstileToken({ token: captchaToken, ip: ip ?? undefined }) : true,
    consumeRateLimit('magic_link_gap', emailHash).catch(() => null),
    new Promise((done) => setTimeout(done, 500 + randomInt(700))),
  ]);
  if (!captchaOk) {
    return { status: 'error', message: 'der bot-check klemmt. lad die seite neu, dann nochmal.' };
  }
  return gap && !gap.success
    ? { status: 'error', message: 'zu viele anfragen. probier es später nochmal.' }
    : null;
}

/** Schickt den Link. Gibt nur im Fehlerfall etwas zurück. */
async function sendMagicLink(
  email: string,
  newsletterOptIn: boolean,
  captchaToken: string | null
): Promise<AuthFormState | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        ...(captchaToken ? { captchaToken } : {}),
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/verify`,
        data: {
          newsletter_opt_in: newsletterOptIn,
        },
      },
    });
    if (error) {
      console.error('[magic-link] supabase error:', error.status, error.code, error.message);
      if (error.code === 'captcha_failed') {
        return { status: 'error', message: 'der bot-check klemmt. lad die seite neu, dann nochmal.' };
      }
      // Supabase-eigenes Rate-Limit (2/Email/h default) brand-voice-konform übersetzen
      if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
        return {
          status: 'error',
          message: 'zu viele anfragen. probier es später nochmal.',
        };
      }
      return { status: 'error', message: 'klappt gerade nicht (fehler s). probier es später nochmal.' };
    }
  } catch (err) {
    console.error('[magic-link] unexpected throw:', fehlerKurz(err));
    return { status: 'error', message: 'klappt gerade nicht (fehler t). probier es später nochmal.' };
  }
  return null;
}
