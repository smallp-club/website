"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Tape } from '@/components/v2/Tape';
import styles from "./MythOverlay.module.css";

/**
 * MythOverlay — die Mythos-Seite als Papier über der Plakatwand (/mythen).
 * Ein Zettel mit Klebeband, der an die Wand geklatscht wird. Verworfene
 * Varianten: _archive/v2-mythen-overlay.
 *
 * Wird über eine abgefangene Route geöffnet: Die Adresse zeigt /mythen/[slug],
 * Zurück, Esc, „schließen“ und ein Klick neben das Blatt führen zur Wand
 * zurück. Neu laden oder Link teilen ergibt die normale Einzelseite.
 *
 * Natives <dialog> mit showModal(): Fokus bleibt im Blatt, der Rest der Seite
 * ist für Tastatur und Screenreader gesperrt. Beim Schließen springt der
 * Fokus zurück auf den Knopf, der das Blatt geöffnet hat.
 */
export function MythOverlay({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    // showModal() und der Fokus scrollen die Wand sonst nach oben.
    const y = window.scrollY;
    if (!dialog.open) dialog.showModal();
    // Fokus auf „schließen“: Screenreader hören Titel + Ausweg.
    closeRef.current?.focus({ preventScroll: true });
    if (window.scrollY !== y) window.scrollTo(0, y);
    return () => opener?.focus({ preventScroll: true });
  }, []);

  const close = () => router.back();

  return (
    <dialog
      ref={ref}
      className={styles.overlay}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={styles.sheet}>
        <div className={styles.closeBar}>
          <button
            type="button"
            className={styles.close}
            onClick={close}
            ref={closeRef}
          >
            schließen
            <span className={styles.mark} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
      {/* Außerhalb des Blatts, weil das Blatt scrollt: Der Streifen hält es oben an der Wand. */}
      <Tape seed="overlay" className={styles.tape} />
    </dialog>
  );
}
