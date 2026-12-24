import type { ReactNode } from "react";

/**
 * Übersicht /mythen mit Overlay-Platz. Ein Klick auf „mehr dazu“ öffnet die
 * Mythos-Seite im Slot `modal` über der Wand (abgefangene Route
 * `@modal/(.)[slug]`). Die Einzelseite /mythen/[slug] liegt außerhalb dieser
 * Gruppe, deshalb öffnen Links zwischen Einzelseiten normal und ohne Overlay.
 */
export default function MythenListeLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
