'use client';

/**
 * SiteNav — globale Top-Navigation (Sticky-Komposition).
 *
 * Architektur:
 * - .navShell ist sticky am Viewport-Top, enthält Bar + Member-Pille als
 *   Geschwister-Komposition. Pille bleibt rund + kompakt — kein Form-Morph
 *   zur Full-Bleed-Bar.
 * - Beim Andocken bleibt die Form gleich; nur das Material wird ruhiger
 *   (Glas dichter, Schatten weicher).
 * - Member-Pille lebt AUSSERHALB der Bar als Geschwister, volle Bar-Höhe
 *   (Touch-Target ≥AAA). Sie ist das „Türschloss" aus IA.md Sektion 1.
 *
 * Modes via `heroMode` Prop:
 * - heroMode=false (default): Komposition sitzt direkt am Page-Top mit
 *   `--sticky-top` Atem. Logo zeigt Bildmarke. Für alle Inhalts-Pages.
 * - heroMode=true: Komposition schwebt initial am Hero-Bottom (negative
 *   margin-top), scrollt mit hoch und dockt am Viewport-Top an. Logo zeigt
 *   im Hero-State die Wordmark, switcht beim Pin zur Bildmarke. Für die
 *   Landing-Page oder vergleichbare Pages mit eigenem Hero.
 *
 * Mobile (≤768 px):
 * - Bar + Member-Pille wandern als schwebende Leiste an den unteren Rand
 *   (Daumenreichweite). In der Bar stehen Bildmarke und „menü“.
 * - Tippen lässt die Bar nach oben zum Blatt wachsen, mit allen Räumen.
 *   Ein natives <dialog>: Fokusfalle, Escape und die Zurück-Geste bringt es mit.
 * - Bar und Pille liegen im Blatt noch einmal an derselben Stelle, deshalb
 *   dieselben Elemente (`logo`, `pille`) statt einer zweiten Fassung.
 *
 * Polish:
 * - Glas-Refraction: radial-Highlight folgt dem Cursor über der Bar
 *   (--mx / --my via Pointer-Event).
 * - Die Member-Pille hat dieselben Zustände wie jeder andere Knopf.
 *
 * Logo:
 * - >480 px: Wordmark (Hero-State) → Bildmarke (Pinned-State), hard switch.
 * - <480 px: immer Bildmarke (Platz-Optimierung).
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Link, usePathname } from '@/i18n/navigation';
import { breite } from '@/components/v2/Clubname';
import { MenueZeichen } from '@/components/v2/MenueZeichen';
import { setUnderlineOrigin } from '@/lib/hover';
import styles from './SiteNav.module.css';
import menue from './Menue.module.css';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const NAV_ITEMS = [
  { href: '/club', label: 'club' },
  { href: '/mythen', label: 'mythen' },
  { href: '/normal', label: 'bin ich normal?' },
  { href: '/stimmen', label: 'stimmen' },
] as const satisfies ReadonlyArray<{ href: string; label: string }>;

/**
 * Steht im Menü am Handy klein darunter. Unterstützen bleibt im Fuß
 * (FUNDING_CONCEPT §4), das Magazin auch, bis der erste Text fertig ist.
 */
const NEBENAN = [
  { href: '/partner', label: 'für organisationen' },
  { href: '/shop', label: 'shop' },
  { href: '/kontakt', label: 'kontakt' },
] as const satisfies ReadonlyArray<{ href: string; label: string }>;

const MEMBER_GUEST = { href: '/mit-glied', label: 'mit-glied' } as const;
const MEMBER_LOGGED_IN_HREF = '/mit-glied/eingang';

export interface SiteNavProps {
  /**
   * Aktiviert die Hero-Bottom-Schwebe-Mechanik: Bar startet als Pille
   * im Hero, scrollt mit hoch, dockt am Viewport-Top an.
   * Default false (Inhalts-Pages: direkt gepinnt).
   */
  heroMode?: boolean;
  /**
   * Wenn gesetzt: User ist eingeloggt, Pille zeigt das Pseudonym und linkt
   * direkt zum Eingang. Default undefined = Guest-Modus mit „mit-glied"-Label.
   * Wird vom SiteNavContainer aus dem Member-Auth-Helper befüllt.
   */
  memberPseudonym?: string;
}

function MenueKnopf({
  offen = false,
  ...rest
}: { offen?: boolean } & React.ComponentProps<'button'>) {
  return (
    <button type="button" className={menue.knopf} data-offen={offen || undefined} {...rest}>
      <span className={menue.wort}>
        <span aria-hidden={offen}>menü</span>
        <span aria-hidden={!offen}>schließen</span>
      </span>
      <MenueZeichen offen={offen} />
    </button>
  );
}

export function SiteNav({ heroMode = false, memberPseudonym }: SiteNavProps = {}) {
  const memberItem = memberPseudonym
    ? { href: MEMBER_LOGGED_IN_HREF, label: memberPseudonym }
    : MEMBER_GUEST;
  const pathname = usePathname();
  const [pinned, setPinned] = useState(!heroMode);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [offen, setOffen] = useState(false);
  const blattRef = useRef<HTMLDialogElement | null>(null);
  const wisch = useRef(0);

  /** FOUC-Fix: synchron echten Scroll-Stand auslesen vor erstem Paint. */
  useIsomorphicLayoutEffect(() => {
    if (!heroMode) {
      setPinned(true);
      return;
    }
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    setPinned(sentinel.getBoundingClientRect().top < 0);
  }, [heroMode]);

  /** Live-Pin-Detection nur in heroMode (default ist immer pinned). */
  useEffect(() => {
    if (!heroMode) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setPinned(!entry.isIntersecting);
      },
      { rootMargin: '-1px 0px 0px 0px', threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [heroMode]);

  /** Glas-Refraction: Pointer-Position als CSS-Vars auf die Bar setzen. */
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const target = navRef.current;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
    target.style.setProperty('--my', `${((e.clientY - rect.top) / rect.height) * 100}%`);
  };

  const oeffne = () => {
    const blatt = blattRef.current;
    const nav = navRef.current;
    if (!blatt || !nav) return;
    if (!blatt.open) {
      const rechts = nav.parentElement!.getBoundingClientRect().right;
      blatt.style.setProperty('--rechts', `${rechts - nav.getBoundingClientRect().right}px`);
      blatt.showModal();
      blatt.querySelector('button')?.focus();
      blatt.getBoundingClientRect(); // Startbild festhalten, sonst springt es auf
    }
    setOffen(true);
  };

  /** Erst zurück in die Leiste schrumpfen, dann schließen. Wer unterwegs wieder
      auf „menü“ tippt, dreht die Bewegung um. */
  useEffect(() => {
    const blatt = blattRef.current;
    if (!blatt?.open) return;
    if (offen) {
      const breit = window.matchMedia('(min-width: 769px)');
      const zu = () => blatt.close();
      breit.addEventListener('change', zu);
      return () => breit.removeEventListener('change', zu);
    }
    let gilt = true;
    const laufend = blatt.getAnimations({ subtree: true }).map((a) => a.finished);
    Promise.allSettled(laufend).then(() => gilt && blatt.close());
    return () => {
      gilt = false;
    };
  }, [offen]);

  /** Neue Seite: ohne Bewegung weg, die Seite wird schon darüber gekleistert. */
  useIsomorphicLayoutEffect(() => {
    blattRef.current?.close();
  }, [pathname]);

  // next-intl usePathname liefert den Pfad bereits ohne Locale-Prefix.
  const isCurrent = (href: string): boolean => {
    if (!pathname) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const logo = (
    <Link className={styles.lockup} href="/" aria-label="small p club Startseite">
      <span className={styles.logoStack} data-member={memberPseudonym ? 'true' : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element --
            SVG: next/image würde Optimizer-Routes triggern, was für
            SVG keinen Benefit hat. SiteFooter-Pattern. */}
        <img
          src="/brand/smallpclub-wordmark-deep.svg"
          alt="small p club"
          width={148}
          height={28}
          className={`${styles.logoLayer} ${styles.layerWordmark}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/smallpclub-mark-deep.svg"
          alt=""
          aria-hidden="true"
          width={28}
          height={28}
          className={`${styles.logoLayer} ${styles.layerMark}`}
        />
        {/* Bildmarken-Ring: subtiler Member-Indikator. Nur sichtbar
            wenn der User eingeloggt ist UND die Bildmarke gezeigt
            wird (pinned-state oder non-hero-mode). */}
        {memberPseudonym && (
          <span className={styles.memberRing} aria-hidden="true" />
        )}
      </span>
    </Link>
  );

  const pille = (
    <Link
      href={memberItem.href}
      className={styles.memberPill}
      data-name={memberPseudonym ? '' : undefined}
      style={
        memberPseudonym
          ? ({ '--breite': breite(memberPseudonym) } as React.CSSProperties)
          : undefined
      }
      title={memberPseudonym}
      aria-current={isCurrent(memberItem.href) ? 'page' : undefined}
    >
      {memberItem.label}
    </Link>
  );

  return (
    <>
      {/* Sentinel — 1px-Trigger für Pin-Detection im heroMode. */}
      {heroMode && (
        <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />
      )}

      <div
        className={styles.navShell}
        data-site-nav
        data-pinned={pinned ? 'true' : 'false'}
        data-hero-mode={heroMode ? 'true' : 'false'}
      >
        <nav
          ref={navRef}
          className={styles.nav}
          aria-label="Hauptnavigation"
          onPointerMove={handlePointerMove}
        >
          <div className={styles.navInner}>
            {logo}

            <ul className={styles.items} role="list">
              {NAV_ITEMS.map((item) => (
                <li key={item.href} className={styles.item}>
                  <Link
                    href={item.href}
                    className={styles.link}
                    onMouseEnter={setUnderlineOrigin}
                    onMouseLeave={setUnderlineOrigin}
                    aria-current={isCurrent(item.href) ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <MenueKnopf aria-haspopup="dialog" onClick={oeffne} />
          </div>
        </nav>

        {pille}
      </div>

      <dialog
        ref={blattRef}
        className={menue.dialog}
        data-offen={offen || undefined}
        aria-label="menü"
        onCancel={(e) => {
          e.preventDefault();
          setOffen(false);
        }}
        onClose={() => setOffen(false)}
        onClick={(e) => {
          const link = (e.target as Element).closest('a');
          const hier = link?.pathname === window.location.pathname;
          if (hier || e.target === e.currentTarget) setOffen(false);
        }}
        onTouchStart={(e) => {
          wisch.current = e.touches[0]?.clientY ?? 0;
        }}
        onTouchEnd={(e) => {
          const y = e.changedTouches[0]?.clientY ?? 0;
          if (y - wisch.current > 56) setOffen(false);
        }}
      >
        <div className={menue.huelle}>
          <div className={menue.blatt} />
          <div className={menue.leiste}>
            <div className={menue.bar}>
              {logo}
              <MenueKnopf offen={offen} onClick={offen ? () => setOffen(false) : oeffne} />
            </div>
            {pille}
          </div>
          <div className={menue.inhalt}>
            <ul className={menue.raeume} role="list">
              {NAV_ITEMS.map((item, i) => (
                <li key={item.href} style={{ '--i': NAV_ITEMS.length - i } as React.CSSProperties}>
                  <Link
                    href={item.href}
                    className={menue.raum}
                    aria-current={isCurrent(item.href) ? 'page' : undefined}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul className={menue.nebenan} role="list">
              {NEBENAN.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={menue.neben}
                    aria-current={isCurrent(item.href) ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
}
