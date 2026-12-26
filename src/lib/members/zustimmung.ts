/**
 * Die ausdrückliche Zustimmung zu Berichten, Kommentaren und Reaktionen (Art. 9 DSGVO), dazu
 * „mindestens 16“ (Art. 8). Formular und Nachweis lesen denselben Wortlaut von hier.
 *
 * Gespeichert wird nur Fassung und Zeit. Welcher Wortlaut das war, steht hier. Deshalb: einen
 * Text nie ändern, sobald er live war. Neue Fassung mit neuem Schlüssel anlegen, die alte stehen
 * lassen und `AKTUELL` umstellen. Wer nur der alten zugestimmt hat, wird dann neu gefragt.
 *
 * Wird auch im Browser gelesen, also nichts vom Server importieren.
 */

export type ZustimmungsArt = 'bericht' | 'resonanz';

interface Fassung {
  art: ZustimmungsArt;
  /** Je Eintrag eine Zeile. Die letzte endet mit „datenschutz.“, das Wort wird im Formular zum Link. */
  zustimmung: readonly string[];
  ab16: string;
}

export const FASSUNGEN: Readonly<Record<string, Fassung>> = {
  'bericht-1': {
    art: 'bericht',
    zustimmung: [
      'ich stimme ausdrücklich zu:',
      'der small p club darf meinen bericht speichern, lesen und unter meinem clubnamen auf der website zeigen. dort kann ihn jeder lesen.',
      'er darf ihn von einem programm prüfen lassen und das ergebnis dazu speichern.',
      'mir ist klar, dass der bericht etwas über meine gesundheit oder mein sexualleben verraten kann.',
      'ich kann das jederzeit für die zukunft zurücknehmen. mehr dazu im datenschutz.',
    ],
    ab16: 'ich bin mindestens 16.',
  },
  'resonanz-1': {
    art: 'resonanz',
    zustimmung: [
      'ich stimme ausdrücklich zu:',
      'der small p club darf meine kommentare und reaktionen speichern und lesen.',
      'er darf kommentare von einem programm prüfen lassen und das ergebnis dazu speichern.',
      'andere mit-glieder sehen freigegebene kommentare unter meinem clubnamen. bei reaktionen sehen sie keinen namen.',
      'mir ist klar, dass beides etwas über meine gesundheit oder mein sexualleben verraten kann.',
      'ich kann das jederzeit für die zukunft zurücknehmen. mehr dazu im datenschutz.',
    ],
    ab16: 'ich bin mindestens 16.',
  },
};

export const AKTUELL: Readonly<Record<ZustimmungsArt, string>> = {
  bericht: 'bericht-1',
  resonanz: 'resonanz-1',
};

/** Was die Kästchen schicken. Der Wert von `zustimmung` ist die Fassung, die zu lesen war. */
export interface Angaben {
  zustimmung: string | null;
  ab16: string | null;
}

/** Je Kästchen eine Meldung. Fehlt der Eintrag, stimmt das Kästchen. */
export type ZustimmungsFehler = Partial<Record<keyof Angaben, string>>;

/** `nachtrag`: Der Bericht liegt schon da, es fehlt nur noch das Ja. */
const FEHLT: Record<ZustimmungsArt | 'nachtrag', Required<ZustimmungsFehler>> = {
  bericht: {
    zustimmung:
      'ohne dieses häkchen dürfen wir deinen bericht nicht speichern. dein text steht noch im formular, bei uns gespeichert ist nichts.',
    ab16: 'berichte nehmen wir erst ab 16 an. bist du 16 oder älter, setz das häkchen. lesen darfst du hier in jedem alter.',
  },
  resonanz: {
    zustimmung: 'ohne dieses häkchen dürfen wir das nicht speichern. gespeichert ist noch nichts.',
    ab16: 'reagieren und kommentieren geht erst ab 16. bist du 16 oder älter, setz das häkchen. lesen darfst du hier in jedem alter.',
  },
  nachtrag: {
    zustimmung: 'ohne dieses häkchen darf er nicht erscheinen.',
    ab16: 'erscheinen darf er erst, wenn du mindestens 16 bist. bist du 16 oder älter, setz das häkchen.',
  },
};

const VERALTET =
  'der text an diesem häkchen hat sich inzwischen geändert. hast du was geschrieben, kopier es dir. dann lad die seite neu und lies ihn nochmal.';

export function angabenAus(formData: FormData): Angaben {
  const lies = (name: string) => {
    const wert = formData.get(name);
    return typeof wert === 'string' ? wert : null;
  };
  return { zustimmung: lies('zustimmung'), ab16: lies('ab16') };
}

/** `null`, wenn beides angekreuzt ist und der Text der aktuelle war. */
export function pruefeAngaben(
  art: ZustimmungsArt,
  angaben: Partial<Angaben> | null | undefined,
  anlass: keyof typeof FEHLT = art,
): ZustimmungsFehler | null {
  const fehler: ZustimmungsFehler = {};
  const fassung = angaben?.zustimmung;
  if (!fassung) fehler.zustimmung = FEHLT[anlass].zustimmung;
  else if (fassung !== AKTUELL[art]) fehler.zustimmung = VERALTET;
  if (angaben?.ab16 !== 'ja') fehler.ab16 = FEHLT[anlass].ab16;
  return Object.keys(fehler).length > 0 ? fehler : null;
}

export interface Zustimmung {
  fassung: string;
  /** ISO-Zeit. */
  am: string;
}

const VORSATZ = 'zustimmung:';
/** Damit fangen gemeldete Kommentare an, siehe `kommentar-meldung.ts`. */
export const GEMELDET = 'gemeldet';

/** Der Vermerk in `flags`, neben denen der Moderation. Nur der Server schreibt ihn. */
export function vermerk({ fassung, am }: Zustimmung): string {
  return `${VORSATZ}${fassung}:${am}`;
}

export function neueZustimmung(art: ZustimmungsArt): Zustimmung {
  return { fassung: AKTUELL[art], am: new Date().toISOString() };
}

function gueltig(art: ZustimmungsArt, z: Partial<Zustimmung> | null | undefined): z is Zustimmung {
  return (
    typeof z?.fassung === 'string' &&
    typeof z.am === 'string' &&
    Object.hasOwn(FASSUNGEN, z.fassung) &&
    FASSUNGEN[z.fassung]!.art === art &&
    !Number.isNaN(Date.parse(z.am))
  );
}

/** Die Zustimmung an einem Text. Unbekannte Fassungen und die der anderen Art zählen nicht. */
export function zustimmungAn(
  art: ZustimmungsArt,
  flags: ReadonlyArray<string> | null | undefined,
): Zustimmung | null {
  for (const flag of flags ?? []) {
    const [, fassung, am] = /^zustimmung:([^:]+):(.+)$/.exec(flag) ?? [];
    const z = { fassung, am };
    if (gueltig(art, z)) return z;
  }
  return null;
}

/** Nur die Vermerke der Moderation, ohne Zustimmung und Meldungen. Für alles, was `flags` anzeigt. */
export function ohneVermerk(flags: ReadonlyArray<string> | null | undefined): string[] {
  return (flags ?? []).filter((f) => !f.startsWith(VORSATZ) && !f.startsWith(GEMELDET));
}

/** Nur der Vermerk der Zustimmung. Mehr bleibt an einem Bericht nicht, wenn das Konto weg ist. */
export function nurVermerk(flags: ReadonlyArray<string> | null | undefined): string[] {
  return (flags ?? []).filter((f) => f.startsWith(VORSATZ));
}

/** Unter diesem Schlüssel steht die Zustimmung zu Kommentaren und Reaktionen in `app_metadata`. */
export const KONTO_SCHLUESSEL = 'zustimmung_resonanz';

/**
 * Zustimmung zu Kommentaren und Reaktionen am Konto. Gilt nur in der aktuellen Fassung.
 * `app_metadata` kann nur der Server schreiben, `user_metadata` auch das Mit-glied selbst.
 */
export function zustimmungAmKonto(
  appMetadata: Record<string, unknown> | null | undefined,
): Zustimmung | null {
  const z = appMetadata?.[KONTO_SCHLUESSEL] as Partial<Zustimmung> | null | undefined;
  return gueltig('resonanz', z) && z.fassung === AKTUELL.resonanz ? z : null;
}
