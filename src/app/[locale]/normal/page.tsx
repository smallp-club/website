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
import { Haus } from '@/components/v2/Haus';
import { Hilfe } from '@/components/v2/Hilfe';
import {
  Chapter,
  Faq,
  Margin,
  Nacht,
  Note,
  Page,
  PageHead,
  Pair,
  Wide,
  pageStyles,
} from '@/components/v2/Page';
import { Snapshot } from '@/components/v2/Snapshot';
import { Weitergeben } from '@/components/v2/Weitergeben';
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
        frage="bin ich normal?"
        title="fast immer ja."
        place="nachtlicht"
        lead={
          <>
            159 männer gingen zum arzt, weil sie sich für zu klein hielten. nach dem messen galt in
            beiden studien keiner von ihnen als zu klein. die größen liegen weit auseinander, und
            das ist normal. bist du <a href="#unter-18">unter 18</a> oder wurdest du{' '}
            <a href="#nach-op">an penis oder prostata operiert</a>, gilt das nicht ohne weiteres.
            für dich steht weiter unten mehr, genauso wenn du{' '}
            <a href="#fuer-andere">für jemand anderen</a> fragst.
          </>
        }
      />
      <Nacht>
        <Chapter
          title="leg das lineal weg."
          aside={
            <div>
              <Snapshot
                src="/imagery/normal/tassen.webp"
                alt="zwei weiße regalbretter voller tassen in vielen größen und formen. eine ist türkis."
                ratio="4/5"
                tilt={1.4}
                sizes="(max-width: 960px) 92vw, 28rem"
              />
              <Note>
                <strong>keine wie die andere. kaffee schmeckt aus jeder.</strong>
              </Note>
              <Note>
                die fotos auf dieser seite hat eine ki gemacht. das haus weiter unten haben wir am
                rechner gebaut.
              </Note>
            </div>
          }
        >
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
                      das haus mit den fenstern weiter unten zeigt eine umfrage von 2006. 55 prozent
                      der männer waren zufrieden mit ihrer penisgröße, 85 prozent der frauen mit der
                      ihres partners. die umfrage lief online, unter heterosexuellen männern und
                      frauen. repräsentativ war sie nicht.
                    </p>
                    <div className={pageStyles.quellen}>
                      {QUELLEN.map((q) => (
                        <Source key={q.doi} {...q} />
                      ))}
                    </div>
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
              stellen ärzte trotzdem nur sehr selten fest. klären lässt sich das in einer
              urologischen praxis, eine zahl aus dem netz reicht dafür nicht.
            </p>
            <p>
              und der sex?{' '}
              <Link href="/mythen/was-guten-sex-macht">ob guter sex an der größe liegt</Link>, weiß
              bis heute keiner sicher. paare mit gutem sex reden auch mehr drüber.
            </p>
          </Chapter>
          <Chapter id="nach-op" title="und wenn er mal länger war?">
            <p>
              nach manchen krankheiten und operationen kann ein penis kürzer werden, zum beispiel
              wenn die prostata entfernt wurde. manchmal wird das mit den jahren wieder besser. die
              spanne passt dann nicht zu dir. frag in einer urologischen praxis, was bei dir möglich
              ist, auch wenn die operation schon länger her ist.
            </p>
          </Chapter>
        </Pair>
        <Pair>
          <Chapter id="unter-18" title="und wenn ich noch keine 18 bin?">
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
            <Hilfe anlass="willst du erst mal nur mit jemandem reden" jung="zuerst" />
          </Chapter>
          <div>
            <Snapshot
              src="/imagery/normal/wartezimmer.webp"
              alt="ein helles wartezimmer: jacken, ein kapuzenpulli und ein fahrradhelm hängen an runden haken, ein haken ist noch frei. auf der bank liegt ein türkises kissen."
              ratio="4/5"
              tilt={-1.2}
              sizes="(max-width: 960px) 92vw, 28rem"
            />
            <Chapter title="und was passiert beim arzt?">
              <p>
                du brauchst keine schmerzen, um hinzugehen. dieser satz reicht: „ich mache mir
                sorgen um meine penisgröße.“ dann wirst du gefragt, untersucht und oft auch
                gemessen.
              </p>
              <p>
                denkst du ständig daran oder gehst du deshalb leuten aus dem weg, kann auch eine
                psychotherapeutische praxis helfen.
              </p>
            </Chapter>
          </div>
        </Pair>
        <Chapter
          id="fuer-andere"
          title="und wenn es gar nicht um mich geht?"
          aside={
            <div className={pageStyles.prose}>
              <p>
                du kannst ihm diese seite schicken. in der vorschau stehen nur unser name und unser
                spruch.
              </p>
              <Weitergeben pfad="/normal" label="seite weitergeben" />
            </div>
          }
        >
          <p>
            dein freund, dein sohn oder ein kumpel macht sich sorgen um seine größe? „ist doch egal“
            ist lieb gemeint, beendet das gespräch aber schnell. fang lieber so an: „mir ist
            aufgefallen, dass dich was beschäftigt. magst du erzählen?“ und dann hör erst mal zu.
          </p>
          <p>
            du musst ihm nichts ausreden. magst du ihn so, wie er ist, sag ihm genau das. will er
            nicht reden, dräng ihn nicht.
          </p>
          <p>
            sagt er, dass er nicht mehr leben will, warte nicht ab. wen du sofort anrufen kannst,
            steht unter <Link href="/hilfe">hilfe</Link>. dort kannst du auch anrufen, wenn es dir
            selbst zu viel wird.
          </p>
          <p>
            zieht er sich zurück oder denkt er ständig daran, kann eine psychotherapeutische praxis
            helfen. ist dein kind noch keine 18, lies auch den{' '}
            <a href="#unter-18">abschnitt für unter 18</a>.
          </p>
        </Chapter>
        <Chapter
          title="du bist nicht allein damit."
          aside={
            <Margin label="daher kommen die 45 und die 85">
              „Does Size Matter?“, Lever, Frederick & Peplau, Psychology of Men & Masculinity, 2006
            </Margin>
          }
        >
          <p>
            unten siehst du 100 fenster, hinter jedem ein mann. wo licht brennt, ist er nicht
            zufrieden mit seiner penisgröße. in einer online-umfrage ging das 45 von 100 männern so.
            nicht zufrieden heißt noch lange nicht zu klein. eins der hellen fenster ist vielleicht
            deins.
          </p>
          <p>
            in derselben umfrage waren 85 von 100 frauen zufrieden mit der penisgröße ihres
            partners. mitgemacht haben über 52.000 heterosexuelle männer und frauen.
          </p>
          <p>
            und die studie, aus der die spanne stammt, heißt „am i normal?“. auf deutsch: bin ich
            normal?
          </p>
        </Chapter>
        <Haus
          alt="ein wohnhaus bei nacht mit 100 fenstern. in 45 brennt licht, in einem sitzt eine katze."
          legende="licht an heißt: nicht zufrieden mit der größe. 45&nbsp;von&nbsp;100&nbsp;männern."
        />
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
