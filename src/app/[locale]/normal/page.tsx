/**
 * /normal: die Antwort auf „bin ich normal?“, für jemanden, der nachts sucht.
 * Reihenfolge nach vier Runden mit Testlesern: erst die Antwort, dann die Zahlen offen,
 * dann die Fälle, nach denen sie sonst woanders gesucht hätten.
 * Bewusst ohne Eingabefeld, Lineal und Skala: Hier misst niemand nach.
 * Der Seitentitel nennt das Thema nicht, er steht im Browserverlauf.
 * Zahlen und Einschränkungen: entscheidungen.md, P04, Einwände B1 bis B7.
 * „ungefähr die hälfte liegt darunter“ folgt aus demselben Rechenmodell (Glockenkurve) wie die Spanne.
 * „eher etwas breiter“ ist unsere Rechnung, nicht die der Autoren: ida.md, eigener Fund zur Streuung.
 * Die Spanne nie als Grenze hinstellen.
 * „fast immer“ gilt für die meisten, nicht für jeden: Einschränkung für unter 18 und nach OP im Vorspann lassen.
 */

import { Source } from '@/components/primitives/Source';
import { Feierabend } from '@/components/v2/Feierabend';
import { Hilfe } from '@/components/v2/Hilfe';
import { Chapter, Faq, Margin, Nacht, Page, PageHead, Pair, Wide } from '@/components/v2/Page';
import { Link } from '@/i18n/navigation';
import { jsonLd, pageMetadata, webPageNode } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/normal',
  title: 'was ist normal?',
  description:
    'fast immer ja. steif sind es bei erwachsenen männern im schnitt rund 13 bis 14 zentimeter penislänge, und die spanne ist breit. mit quellen, ohne rechner.',
});

const QUELLEN = [
  {
    author: 'Veale et al.',
    publication: 'BJU International',
    year: 2015,
    n: 692,
    doi: '10.1111/bju.13010',
  },
  {
    author: 'Belladelli et al.',
    publication: "World Journal of Men's Health",
    year: 2023,
    n: 18481,
    doi: '10.5534/wjmh.220203',
  },
  {
    author: 'Mostafaei et al.',
    publication: 'Urology Research and Practice',
    year: 2025,
    n: 5669,
    doi: '10.5152/tud.2025.24038',
  },
  {
    author: 'Lever, Frederick & Peplau',
    publication: 'Psychology of Men & Masculinity',
    year: 2006,
    n: 52031,
    doi: '10.1037/1524-9220.7.3.129',
  },
  {
    author: 'Mondaini et al.',
    publication: 'International Journal of Impotence Research',
    year: 2002,
    n: 67,
    doi: '10.1038/sj.ijir.3900887',
  },
  {
    author: 'Shamloul',
    publication: 'Urology',
    year: 2005,
    n: 92,
    doi: '10.1016/j.urology.2004.12.066',
  },
];

export default function NormalPage() {
  return (
    <Page>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            ...webPageNode('/normal', 'was ist normal?'),
          }),
        }}
      />
      <PageHead
        eyebrow="bin ich normal?"
        title="fast immer ja."
        place="nachtlicht"
        lead="159 männer gingen zum arzt, weil sie sich für zu klein hielten. gemessen galt in den studien keiner als zu klein. die größen liegen weit auseinander, und das ist normal. bist du unter 18 oder wurdest du operiert, gilt das nicht ohne weiteres. für dich steht weiter unten mehr."
      />
      <Nacht>
        <Chapter title="leg das lineal weg.">
          <p>
            bei erwachsenen männern sind es steif im schnitt rund 13 bis 14 zentimeter. das ist die
            mitte und kein mindestmaß, ungefähr die hälfte liegt darunter. rechnerisch liegen
            ungefähr 95 von 100 männern zwischen knapp 10 und gut 16 zentimetern. drunter und drüber
            kommt seltener vor. eine grenze, ab der etwas nicht stimmt, ist das nicht.
          </p>
          <p>
            für die spanne hat fachpersonal nach festem verfahren gemessen. was du zu hause mit dem
            lineal misst, lässt sich damit nicht vergleichen. deshalb gibt es hier kein feld für
            deine zahl.
          </p>
          <Faq
            items={[
              {
                q: 'der steife teil: alle zahlen und studien.',
                a: (
                  <>
                    <p>
                      drei übersichtsarbeiten haben viele einzelne studien zusammengefasst. im
                      schnitt kamen sie bei erektion auf 13,12 zentimeter (2015, laut studie 692
                      männer), 13,93 zentimeter (2023, 18.481 männer) und 13,84 zentimeter (2025,
                      5.669 männer).
                    </p>
                    <p>
                      die spanne stammt aus der arbeit von 2015. sie ist gerechnet, nachgezählt hat
                      es in der arbeit niemand. nach unserer rechnung ist die spanne eher etwas
                      breiter.{' '}
                    </p>{' '}
                    <p>
                      {' '}
                      männer mit bekannten veränderungen am penis oder nach einer operation an penis
                      oder prostata sollten laut studie nicht mitgemessen werden.
                    </p>
                    <p>
                      die 692 männer kamen aus vier ländern: indien, der türkei, deutschland und den
                      usa. für alle männer der welt steht die spanne deshalb nicht.
                    </p>
                    <p>
                      in einem punkt sind sich die arbeiten nicht einig: ob sich der schnitt
                      zwischen weltregionen unterscheidet. über einen einzelnen mann sagt das
                      nichts.
                    </p>
                    <p>
                      die 159 männer stammen aus zwei studien (2002 und 2005). bei ihnen wurde
                      schlaff und gestreckt gemessen, nicht steif. der jüngste in der studie von
                      2002 war 16.{' '}
                    </p>{' '}
                    <p>
                      {' '}
                      weiter unten geht es um eine umfrage mit 55 und 85 prozent. sie lief online,
                      unter heterosexuellen männern und frauen. repräsentativ war sie nicht.
                    </p>
                    {QUELLEN.map((q) => (
                      <Source key={q.doi} {...q} />
                    ))}
                  </>
                ),
              },
            ]}
          />
        </Chapter>
        <Pair>
          <Chapter title="und wenn meiner kleiner ist?">
            <p>
              hier bist du richtig, egal wie groß er ist. nach zentimetern fragen wir niemanden.
            </p>
            <p>
              kleiner als die spanne kommt seltener vor. dass ein penis von geburt an zu klein ist,
              stellen ärzte trotzdem nur sehr selten fest. klären lässt sich das mit einer
              untersuchung, nicht mit einer zahl aus dem netz.
            </p>
            <p>
              und der sex?{' '}
              <Link href="/mythen/was-guten-sex-macht">ob guter sex an der größe liegt</Link>, weiß
              bis heute keiner sicher. paare mit gutem sex reden auch mehr drüber.
            </p>
          </Chapter>
          <Chapter title="und wenn er mal länger war?">
            <p>
              nach manchen krankheiten und operationen kann ein penis kürzer werden, zum beispiel
              wenn die prostata entfernt wurde. manchmal wird das mit den jahren wieder besser. die
              spanne passt dann nicht zu dir. frag in einer urologischen praxis, was bei dir möglich
              ist, auch wenn die operation schon länger her ist.
            </p>
          </Chapter>
        </Pair>
        <Pair>
          <Chapter title="und wenn ich noch keine 18 bin?">
            <p>
              dann gelten die zahlen nicht für dich. die spanne kommt von männern ab 18, und du
              wächst vielleicht noch. am stärksten wächst der penis ungefähr zwischen 12 und 16, bei
              jedem in seinem tempo. auch danach kann noch was kommen.
            </p>
            <p>
              du vergleichst dich{' '}
              <Link href="/mythen/der-blick-in-der-umkleide">in der umkleide</Link>? schlaff verrät
              ein penis nur grob, wie lang er steif wird.
            </p>
            <p>
              machst du dir sorgen, ist eine urologische praxis auch für jugendliche da. bist du
              jünger als 13, geh am besten zuerst in die kinderarztpraxis.
            </p>
          </Chapter>
          <Chapter title="und was passiert beim arzt?">
            <p>
              du brauchst keine schmerzen, um hinzugehen. dieser satz reicht: „ich mache mir sorgen
              um meine penisgröße.“ dann wirst du gefragt, untersucht und oft auch gemessen.
            </p>
            <p>
              denkst du ständig daran oder gehst du deshalb leuten aus dem weg, kann auch eine
              psychotherapeutische praxis helfen.
            </p>
          </Chapter>
        </Pair>
        <Chapter
          title="du bist nicht allein damit."
          aside={
            <Margin label="hier steht die frage im titel">
              „Am I normal?“, Veale et al., BJU International, 2015
            </Margin>
          }
        >
          <p>
            bei einer online-umfrage mit über 52.000 leuten waren nur 55 prozent der männer mit
            ihrer penisgröße zufrieden. von den frauen waren 85 prozent mit der ihres partners
            zufrieden.
          </p>
          <p>
            und die studie, aus der die spanne stammt, heißt „am i normal?“. auf deutsch: bin ich
            normal?
          </p>
        </Chapter>
        <Wide>
          <Hilfe anlass="wenn du mit jemandem reden willst, egal wie alt du bist" jung />
        </Wide>
        <Feierabend
          links={[
            { href: '/mythen/was-die-kamera-zeigt', label: 'was in pornos anders ist' },
            { href: '/mythen/was-der-andere-sagt', label: 'was frauen zur größe sagen' },
          ]}
        />
      </Nacht>
    </Page>
  );
}
