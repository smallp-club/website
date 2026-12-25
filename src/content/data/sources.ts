/**
 * Quellen-Keller (/mit-glied/keller): jede Studie, auf die sich small p club
 * stützt, mit zwei Sätzen Einordnung (was sie zeigt, wo ihre Grenze liegt).
 *
 * Grundlage: docs/content/RESEARCH.md und die Quellen in myths.ts.
 * Nur Angaben, die dort belegt sind. Keine Zahl ohne Primärquelle
 * (die 91-%-Zahl fehlt deshalb bewusst).
 *
 * 2026-12-23 gegen PubMed und RESEARCH.md korrigiert. Bewusst entfernt, weil
 * die Primärquelle fehlt: 5. Männergesundheitsbericht (n=3.000) und die 46 %
 * aus Uro-News 2022 (Fachpresse-Meldung, keine eigene Studie).
 */

export interface KellerSource {
  /** Autor:innen wie zitiert, z. B. „Veale et al.“ */
  author: string;
  /** Journal, Institution oder Bericht */
  publication: string;
  year: number;
  /** Stichprobe, wenn bekannt */
  n?: number;
  doi?: string;
  /** Was die Studie zeigt, ein Satz, lowercase peer-voice */
  shows: string;
  /** Wo ihre Grenze liegt, ein Satz */
  limit: string;
}

export interface KellerGroup {
  id: string;
  label: string;
  sources: KellerSource[];
}

export const KELLER_GROUPS: readonly KellerGroup[] = [
  {
    id: 'anatomie',
    label: 'anatomie',
    sources: [
      {
        author: 'Veale et al.',
        publication: 'BJU International',
        year: 2015,
        n: 15521,
        doi: '10.1111/bju.13010',
        shows:
          'im schnitt 13,12 cm erigiert, gemessen von fachpersonal. neuere auswertungen kommen auf 13,8 bis 13,9 cm. rechnerisch liegen 95 von 100 männern in einem bereich, der über sechs zentimeter breit ist.',
        limit: 'die erigierte länge beruht auf 692 männern, nicht auf allen 15.521. sie beschreibt maße, nicht zufriedenheit oder sex.',
      },
      {
        author: 'Mostafaei et al.',
        publication: 'Urology Research and Practice',
        year: 2025,
        n: 36883,
        doi: '10.5152/tud.2025.24038',
        shows:
          '33 studien zusammengefasst, im schnitt 13,84 cm erigiert. bei der erigierten länge kein belastbarer unterschied zwischen den weltregionen. eine auswertung von 2023 fand welche.',
        limit: 'der erigierte wert beruht auf 5.669 messungen. verglichen werden who-regionen, keine einzelnen länder.',
      },
      {
        author: 'Shah & Christopher',
        publication: 'BJU International',
        year: 2002,
        n: 104,
        doi: '10.1046/j.1464-410x.2002.02974.x',
        shows: 'zwischen schuhgröße und penislänge gibt es keinen statistisch belastbaren zusammenhang.',
        limit: 'kleine stichprobe. eine neuere studie mit 1.160 männern kam bei der länge zum selben ergebnis, beim umfang fand sie einen schwachen zusammenhang.',
      },
      {
        author: 'Reece et al.',
        publication: 'Sexually Transmitted Infections (BMJ)',
        year: 2007,
        n: 178,
        doi: '10.1136/sti.2007.026484',
        shows: 'den meisten passten kondome im allgemeinen. 21 % fanden sie zu eng, 18 % zu kurz, 10 % zu locker, 7 % zu lang.',
        limit: 'befragt wurden 178 schwarze männer in atlanta, die sex mit männern haben. für andere männer können die zahlen anders aussehen.',
      },
      {
        author: 'Reece, Herbenick & Dodge',
        publication: 'Sexually Transmitted Infections (BMJ)',
        year: 2009,
        n: 1661,
        doi: '10.1136/sti.2008.033050',
        shows: 'männer aus allen us-bundesstaaten: probleme mit der passform gibt es in alle richtungen, und viele hatten gar keine.',
        limit: 'gefragt wurde nach dem gefühl beim tragen, gemessen haben die männer selbst.',
      },
    ],
  },
  {
    id: 'psychologie',
    label: 'psychologie',
    sources: [
      {
        author: 'Lever, Frederick & Peplau',
        publication: 'Psychology of Men & Masculinity',
        year: 2006,
        n: 52031,
        doi: '10.1037/1524-9220.7.3.129',
        shows:
          '85 % der frauen waren mit der penisgröße ihres partners zufrieden, von den männern 55 % mit ihrer eigenen.',
        limit: 'online-befragung mit selbstauskunft, also keine repräsentative stichprobe.',
      },
      {
        author: 'Wyatt & de Jong',
        publication: 'Archives of Sexual Behavior',
        year: 2020,
        n: 858,
        shows:
          'männer, die sich um das aussehen ihres penis sorgen, beobachten sich beim sex öfter selbst („spectatoring“). das wiederum hängt mit problemen bei erektion und orgasmus zusammen.',
        limit: 'zeigt einen zusammenhang, keine ursache. kein experiment.',
      },
      {
        author: 'Veale et al.',
        publication: 'Sexual Medicine',
        year: 2015,
        n: 90,
        shows:
          '21 von 57 männern mit sorge um ihre größe hatten versucht, an größe oder form etwas zu ändern. der erfolg war nach eigener aussage gering.',
        limit: 'kleine stichprobe mit selbstauskunft, kein test einzelner methoden.',
      },
      {
        author: 'Sonbahar',
        publication: 'The Aging Male',
        year: 2024,
        n: 75,
        shows: 'bei 75 patienten einer männerklinik ging ein schlechtes bild vom eigenen genital mit mehr depression und angst einher.',
        limit: 'kleine stichprobe, und ein zusammenhang ist noch keine ursache.',
      },
      {
        author: 'Lamarche et al.',
        publication: "American Journal of Men's Health",
        year: 2017,
        n: 66,
        doi: '10.1177/1557988317723406',
        shows: 'wurde der körper von männern bewertet, stiegen körperscham und das stresshormon cortisol stärker als in der vergleichsgruppe. in einer zweiten studie war das nach 30 minuten ruhe wieder weg.',
        limit: 'laborsituation, nur studenten. es geht um den körper allgemein, nicht um penisgröße.',
      },
      {
        author: 'Martin et al.',
        publication: 'Journal of Research in Personality',
        year: 2003,
        doi: '10.1016/S0092-6566(02)00534-2',
        shows:
          'wer oft witze auf eigene kosten macht („self-defeating humor“), hat im schnitt weniger selbstwert und ist öfter niedergeschlagen. dass der witz ein schutzschild sein kann, ist unsere lesart.',
        limit: 'ein fragebogen zu humorstilen allgemein, nicht speziell zum körper.',
      },
    ],
  },
  {
    id: 'sex',
    label: 'sex und medien',
    sources: [
      {
        author: 'Loos et al.',
        publication: 'International Journal of Impotence Research',
        year: 2023,
        doi: '10.1038/s41443-022-00636-7',
        shows: 'die studien zu größe und zufriedenheit der partner sind zu klein und zu lückenhaft, um etwas sicher zu sagen, in keine richtung.',
        limit: 'eine kurze übersicht, keine metaanalyse. sie sagt selbst, dass die studienlage schwach ist.',
      },
      {
        author: 'Frederick et al.',
        publication: 'Journal of Sex Research',
        year: 2017,
        n: 38747,
        doi: '10.1080/00224499.2015.1137854',
        shows: 'wer mit dem sex zufrieden ist, redet darüber, schafft stimmung und probiert abwechslung.',
        limit: 'online-umfrage in den usa unter menschen, die seit mindestens drei jahren zusammen sind. zeigt zusammenhänge, keine ursachen.',
      },
      {
        author: 'Skoda & Pedersen',
        publication: 'SAGE Open',
        year: 2019,
        doi: '10.1177/2158244019857341',
        shows:
          'nach dem betrachten von porno-bildern war das körper- und genital-selbstwertgefühl von männern messbar niedriger. ein zweites experiment aus demselben jahr, mit einem video und anderen teilnehmern, fand keinen effekt.',
        limit: 'kurzzeiteffekt im experiment. eine niederländische studie über längere zeit fand mehr unzufriedenheit mit dem körper, aber nicht mit der penisgröße.',
      },
      {
        author: 'Sharp & Oates',
        publication: 'Aesthetic Surgery Journal',
        year: 2019,
        n: 6,
        doi: '10.1093/asj/sjz154',
        shows:
          'keiner der sechs befragten männer hatte je einen direkten negativen kommentar zu seiner größe bekommen. den spott kannten sie aus den medien. in einer größeren studie war das anders: dort berichteten männer mit dieser sorge öfter von hänseleien.',
        limit: 'sechs interviews, alle mit männern, die schon eine vergrößerung hatten.',
      },
    ],
  },
  {
    id: 'dach',
    label: 'deutschsprachiger raum',
    sources: [
      {
        author: 'forsa / hkk Krankenkasse',
        publication: 'Befragung zur psychischen Gesundheit von Männern',
        year: 2025,
        n: 1003,
        shows:
          '44 % der männer fällt es schwer, über probleme und gefühle zu sprechen. 53 % sagen, weniger druck, stark sein zu müssen, würde männern helfen, sich zu öffnen.',
        limit: 'auftragsbefragung einer krankenkasse, keine fachstudie. es geht um psychische gesundheit, nicht um körpermaße.',
      },
    ],
  },
];

export const KELLER_COUNT = KELLER_GROUPS.reduce((sum, g) => sum + g.sources.length, 0);
