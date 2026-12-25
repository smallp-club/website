import { Chapter, Page, PageHead } from '@/components/v2/Page';

export const metadata = {
  title: 'agb.',
  description: 'allgemeine geschäftsbedingungen. gelten ab dem shop.',
};

/**
 * /agb, offline: Der Unterstrich im Ordnernamen nimmt die Seite aus dem Netz, bis es den
 * Shop gibt. Zum Einschalten den Ordner in `agb` umbenennen.
 * Platzhalter bis zum Shop-Launch. Wortlaut unverändert, nur das Layout ist neu.
 */
export default function AgbPage() {
  return (
    <Page>
      <PageHead
        eyebrow="service · agb"
        title="agb."
        lead="agb brauchen wir erst, wenn der shop aufmacht. bis dahin verkaufen wir nichts. unten steht schon, was drinstehen wird."
        place="tafel"
      >
        <p>der text geht erst raus, wenn die anwältin durch ist.</p>
      </PageHead>

      <Chapter title="wer wir sind, wofür diese agb gelten.">
        <p>kontext zu impressum, was die seite ist, was nicht.</p>
      </Chapter>

      <Chapter title="wie kommt ein kaufvertrag zustande.">
        <p>
          print-on-demand-pfad erklärt: bestellung → wir leiten weiter → pod-anbieter produziert +
          verschickt direkt.
        </p>
      </Chapter>

      <Chapter title="transparent, ehrlich.">
        <p>endpreise inklusive mwst., versandkosten pro region, lieferzeit nach pod-anbieter.</p>
      </Chapter>

      <Chapter title="14 tage, eu-musterformular.">
        <p>
          klarer text, kein juristen-deutsch. ausnahmen (personalisierte produkte) sichtbar markiert.
        </p>
      </Chapter>

      <Chapter title="erlaubte zahlmittel.">
        <p>
          shopify payments plus klassiker (kreditkarte, sepa, paypal). keine kryptos, kein bnpl.
        </p>
      </Chapter>

      <Chapter title="was bei mängeln passiert.">
        <p>
          bei mängeln schreib uns, wir kümmern uns. konkret: 2 jahre
          gewährleistung nach eu-recht.
        </p>
      </Chapter>

      <Chapter title="querverweis auf /datenschutz.">
        <p>
          kurzer hinweis: was wir an pod-anbieter weitergeben, was nicht. volle details auf
          /datenschutz.
        </p>
      </Chapter>
    </Page>
  );
}
