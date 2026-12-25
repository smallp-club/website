'use client';

import { useRef } from 'react';
import { Button } from '@/components/primitives/Button';
import { Link } from '@/i18n/navigation';
import { Spuren } from '../Spuren';
import styles from './Feierabend.module.css';

/**
 * Seitenende, das niemanden festhält: Der Besuch darf hier aufhören. „licht aus“
 * macht den ganzen Bildschirm dunkel, bis jemand das Licht wieder anknipst.
 * Ein echtes `<dialog>`: Escape, Fokus und Vorlesen erledigt der Browser.
 */
export function Feierabend({ links }: { links: { href: string; label: string }[] }) {
  const nacht = useRef<HTMLDialogElement>(null);
  return (
    <section className={styles.feierabend} aria-labelledby="feierabend">
      <h2 id="feierabend" className={styles.satz}>
        das war’s. du kannst das handy weglegen.
      </h2>
      <Button variant="ghost" onClick={() => nacht.current?.showModal()}>
        licht aus
      </Button>
      <p className={styles.wach}>
        noch wach?{' '}
        {links.map((l, i) => (
          <span key={l.href}>
            {i > 0 && ' oder '}
            <Link href={l.href}>{l.label}</Link>
          </span>
        ))}
      </p>
      <Spuren className={styles.wach} />
      <dialog
        ref={nacht}
        className={styles.nacht}
        aria-labelledby="gute-nacht"
        onClick={() => nacht.current?.close()}
      >
        <p id="gute-nacht" className={styles.satz}>
          gute nacht.
        </p>
        <Button variant="ghost">licht wieder an</Button>
      </dialog>
    </section>
  );
}
