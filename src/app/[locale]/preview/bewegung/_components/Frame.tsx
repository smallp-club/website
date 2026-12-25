import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { Page, PageHead } from '@/components/v2/Page';
import { anton } from '@/components/v2/Plakat/fonts';
import styles from './Frame.module.css';

const WAYS = [
  { href: '/preview/bewegung/ueberkleben', key: 'a', label: 'überkleben' },
  { href: '/preview/bewegung/abreissen', key: 'b', label: 'abreißen' },
  { href: '/preview/bewegung/kamera', key: 'c', label: 'unterführung' },
] as const;

/** Gleicher Kopf und gleicher Umschalter für alle drei Richtungen. */
export function Frame({ active, children }: { active: 'a' | 'b' | 'c'; children: ReactNode }) {
  return (
    <Page>
      <PageHead
        eyebrow="club"
        title="ein club ohne maßband."
        lead="small p club ist eine bewegung gegen den stillen vergleich, den männer seit der umkleide mit sich herumtragen. hier musst du nichts beweisen."
      />
      <div className={anton.variable}>{children}</div>
      <nav className={styles.switch} aria-label="richtungen vergleichen">
        {WAYS.map((w) => (
          <Link key={w.key} href={w.href} data-page-swap="off" aria-current={w.key === active ? 'page' : undefined}>
            {w.key.toUpperCase()}
            <span className={styles.label}> {w.label}</span>
          </Link>
        ))}
      </nav>
    </Page>
  );
}
