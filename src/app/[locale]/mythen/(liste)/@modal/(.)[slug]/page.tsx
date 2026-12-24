import { getMythBySlug } from "@/content/data/myths";
import { MythNote } from "../../../_components/MythNote";
import { MythOverlay } from "../../../_components/MythOverlay";

// Wie die Einzelseite: das Layout liest pro Anfrage Cookies und Header.
export const dynamic = "force-dynamic";

/** Mythos als Zettel über der Plakatwand von /mythen. */
export default async function MythOverlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const myth = getMythBySlug(slug);
  if (!myth) return null;

  return (
    <MythOverlay label={myth.myth}>
      <MythNote myth={myth} slug={slug} />
    </MythOverlay>
  );
}
