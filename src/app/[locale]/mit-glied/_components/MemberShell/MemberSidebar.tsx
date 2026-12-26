'use client';

/**
 * MemberSidebar — persistent Navigation für den Mit-Glied-Bereich.
 *
 * Plakat-Sprache wie die Website: Nacht-Wand als Grund, das Pseudonym als
 * gekleistertes Namensplakat, die aktive Seite als türkiser Zettel.
 * Keine Icons, keine Bildmarke (die Wörter tragen, das Logo steht im Kopf).
 * Rechtslinks unten, damit Impressum und Datenschutz überall erreichbar sind.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MEMBER_NAV,
  ADMIN_NAV,
  isNavItemActive,
  type MemberNavItem,
} from './nav-items';
import { logoutAction } from '../../eingang/actions';
import { PaperSkin } from '@/components/v2/PaperSkin';
import { Tape } from '@/components/v2/Tape';
import styles from './MemberSidebar.module.css';
import { Clubname } from '@/components/v2/Clubname';

interface MemberSidebarProps {
  pseudonym: string;
  joinedDate: string;
  isAdmin: boolean;
  /** Mobile-Drawer-State, vom Shell verwaltet. Desktop ignoriert das. */
  open: boolean;
  /** Close-Handler, Mobile-only. */
  onClose: () => void;
}

export function MemberSidebar({
  pseudonym,
  joinedDate,
  isAdmin,
  open,
  onClose,
}: MemberSidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={styles.backdrop}
        data-open={open || undefined}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="member-sidebar"
        className={styles.sidebar}
        data-open={open || undefined}
        aria-label="mit-glied bereich"
      >
        {/* Account-Header — typographisch, ohne Avatar-Kreis.
            Doktrin MEMBER_SECURITY §7: Owner ist Member, Admin-Status erscheint
            kontextuell im NavBlock-Label, nicht im Identitäts-Header. */}
        <header className={styles.account}>
          <Tape seed={"schild"} />
          <span className={styles.accountEyebrow}>mit-glied</span>
          <span className={styles.accountName}>
            <Clubname name={pseudonym} />
          </span>
          <span className={styles.accountDate}>
            seit {joinedDate.toLowerCase()}
          </span>
          <PaperSkin seed={"schild"} sheen={false} />
        </header>

        <div className={styles.scroller}>
          <NavBlock
            label="dein bereich"
            hideLabel
            items={MEMBER_NAV}
            pathname={pathname}
            onItemClick={onClose}
          />

          {isAdmin && (
            <NavBlock
              label="admin"
              items={ADMIN_NAV}
              pathname={pathname}
              onItemClick={onClose}
            />
          )}
        </div>

        <footer className={styles.foot}>
          <div className={styles.kontoZeile}>
            <Link href="/mit-glied/eingang#konto" className={styles.fussLink} onClick={onClose}>
              konto
            </Link>
            <form action={logoutAction} className={styles.logoutForm}>
              <button type="submit" className={styles.fussLink}>
                ausloggen
              </button>
            </form>
          </div>
          <nav className={styles.serviceLinks} aria-label="rechtliches">
            <Link href="/impressum" onClick={onClose}>impressum</Link>
            <span aria-hidden="true">·</span>
            <Link href="/datenschutz" onClick={onClose}>datenschutz</Link>
            <span aria-hidden="true">·</span>
            <Link href="/kontakt" onClick={onClose}>kontakt</Link>
          </nav>
        </footer>
      </aside>
    </>
  );
}

interface NavBlockProps {
  label: string;
  items: MemberNavItem[];
  pathname: string;
  onItemClick: () => void;
  /** Label nur für Screenreader (der Member-Block braucht keine sichtbare Überschrift). */
  hideLabel?: boolean;
}

function NavBlock({ label, items, pathname, onItemClick, hideLabel }: NavBlockProps) {
  return (
    <nav className={styles.block} aria-label={label}>
      {!hideLabel && <p className={styles.blockLabel}>{label}</p>}
      <ul className={styles.list} role="list">
        {items.map(({ href, label, caption }) => {
          const active = isNavItemActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={styles.item}
                data-active={active || undefined}
                aria-current={active ? 'page' : undefined}
                onClick={onItemClick}
              >
                <span className={styles.itemText}>
                  <span className={styles.itemLabel}>{label}</span>
                  {caption && <span className={styles.itemCaption}>{caption}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
