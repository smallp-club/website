/**
 * Mythen-Index + Volldaten für /mythen Listen-Page und /mythen/[slug] Detail-Pages.
 *
 * Single Source of Truth. Listen-Page nutzt nur die Index-Felder
 * (slug, category, myth, teaser); Detail-Page liest zusätzlich
 * fact, sourceShort, einordnung, zweiteLesart, sources, related.
 *
 * Slugs sind brand-neutral (Security-Doktrin aus IA §5):
 * URLs erscheinen in Browser-History, geteilten Links, Auto-Complete,
 * sie dürfen den Leser nicht outen.
 *
 * Quellen siehe docs/content/RESEARCH.md.
 */

export interface SourceData {
  author: string;
  /** Originaltitel der Studie (für Zitat und Schema). */
  title?: string;
  publication: string;
  year: number;
  n?: number;
  doi?: string;
}

/** Eine Schlagzeile aus der Presse, wörtlich und im Original geprüft
 *  (docs/content/MEDIENBILD.md, Verifikationspflicht). */
export interface MediaClip {
  medium: string;
  /** ISO-Datum der Veröffentlichung, wie auf der Seite angegeben. */
  date: string;
  /** Schlagzeile wörtlich, inkl. Original-Schreibweise. */
  headline: string;
  /** Nur setzen, wenn die Seite keine Affiliate- oder Produktwerbung trägt. */
  url?: string;
}

export interface MythIndexItem {
  /** brand-neutraler Slug, dient als id + URL-Segment */
  slug: string;
  /** Kategorie-Label, lowercase, ohne Tracking */
  category: string;
  /** Mythos-Aussage (peer-voice, Aussagesatz, Punkt am Ende) */
  myth: string;
  /** Fakt-Teaser für die Listen-Karte (ohne den vollen Reveal zu spoilern) */
  teaser: string;
}

export interface MythDetail extends MythIndexItem {
  /** Fakt-Statement für den Crossfade-Reveal (peer, Aussagesatz, ohne „wahr ist."-Präfix — das macht der Renderer) */
  fact: string;
  /** Kompakte Quellen-Zeile direkt unter dem Crossfade-Reveal */
  sourceShort: string;
  /** 2–3 kurze Absätze im Club-Ton. Studiendetails gehören nach `genau`. */
  einordnung: string[];
  /** „der steife teil“: Zahlen, Studien und Einschränkungen, auf der Seite aufklappbar. */
  genau: string[];
  /** 1 Absatz zweite Lesart, gesellschaftlicher Blick */
  zweiteLesart: string;
  /** Strukturierte Quellen für den Source-Block */
  sources: SourceData[];
  /** 2–3 verwandte Slugs für den CardFan unten */
  related: string[];
  /** Erstmals online, wenn später als MYTHS_PUBLISHED. ISO-Datum, beim Livegang setzen. */
  published?: string;
  /** Suchtitel für <title> (thematisch, Suchsprache, max. ~60 Zeichen). Fehlt er, gilt der Mythos. */
  seoTitle?: string;
  /** Meta-Description, 140–155 Zeichen: die Antwort in einem Satz plus Haltung. */
  seoDescription?: string;
  /** Themenspezifische Überschrift für Kapitel 01 (statt Template „was da dran ist.“). */
  einordnungTitel?: string;
  /** Kapitel „was das im alltag heißt.“: Situationen in Peer-Stimme, kein Rat. 1–3 Absätze. */
  alltag?: string[];
  /** Kapitel „was in der zeitung stand.“: echte Schlagzeilen plus Einordnung.
   *  Korrigiert wird die Zahl, nie der Leser. */
  medien?: { clips: MediaClip[]; einordnung: string[] };
}

/** Veröffentlicht (erste Fassung der Detailseiten) und zuletzt inhaltlich geprüft.
 *  Für Article-Schema und später das sichtbare „zuletzt geprüft". ISO-Datum. */
export const MYTHS_PUBLISHED = '2026-06-23';
export const MYTHS_REVIEWED = '2026-12-24';

/** Veale 2015 wird in mehreren Mythen zitiert. n=15.521 ist die Gesamtstichprobe;
 *  die erigierte Länge (13,12 cm) beruht auf n=692. */
const VEALE_2015: SourceData = {
  author: 'Veale et al.',
  title:
    'Am I normal? A systematic review and construction of nomograms for flaccid and erect penis length and circumference in up to 15,521 men',
  publication: 'BJU International',
  year: 2015,
  n: 15521,
  doi: '10.1111/bju.13010',
};

export const MYTHS: readonly MythDetail[] = [
  {
    slug: 'koerper-als-bauplan',
    category: 'hände',
    myth:
      'große hände, großer penis.',
    teaser:
      'ein bisschen was ist dran. zum ablesen reicht es nicht.',
    fact:
      'an deiner hand sieht keiner, was du in der hose hast.',
    sourceShort:
      'Shalaby et al., Andrologia, 2015, n=2.000 und Mehraban et al., International Journal of Impotence Research, 2007, n=1.500',
    einordnung: [
      'irgendwann hält am tresen immer einer die hand hoch und guckt in die runde. ganz erfunden ist der spruch nicht: misst man ein paar tausend männer durch, haben die mit den längeren fingern im schnitt auch einen etwas längeren penis.',
      'das gilt aber nur für die große masse. bei dem einen, der gerade neben dir sitzt, kannst du auf die finger gucken, solange du willst. schlauer bist du danach nicht.',
      'die schuhgröße kannst du gleich ganz vergessen, über die länge vom penis sagt sie nichts. und bei der körpergröße sind sich nicht mal die studien einig.',
    ],
    genau: [
      'mehrere studien finden einen zusammenhang zwischen fingerlänge und penislänge, eine davon mit 2.000 männern. er zeigt sich im schnitt, über sehr viele männer hinweg. an der hand eines einzelnen liest ihn niemand ab.',
      'zwei urologen haben 104 männer gemessen, und die schuhgröße sagte über die länge nichts belastbares aus. eine neuere studie mit 1.160 männern hat den fuß selbst gemessen und kam bei der länge zum gleichen ergebnis, beim umfang fand sie einen schwachen zusammenhang. auch mit der nase fand sie einen, aber einen winzigen. in einer kleineren studie mit 126 verstorbenen war er deutlicher.',
      'bei der körpergröße gehen die ergebnisse auseinander. manche studien finden gar keinen zusammenhang, andere einen spürbaren. auch dann hat der größte teil der unterschiede mit der körpergröße nichts zu tun.',
    ],
    zweiteLesart:
      'um hände geht\'s dabei selten. einer macht den spruch, alle lachen, und im stillen rechnet man kurz nach. kennen wir. du musst da nicht mitrechnen, und erklären musst du auch keinem was. egal, wie groß deiner ist.',
    sources: [
      VEALE_2015,
      {
        author: 'Shah & Christopher',
        title: 'Can shoe size predict penile length?',
        publication: 'BJU International',
        year: 2002,
        n: 104,
        doi: '10.1046/j.1464-410x.2002.02974.x',
      },
      {
        author: 'Shalaby et al.',
        title: 'Penile length-somatometric parameters relationship in healthy Egyptian men',
        publication: 'Andrologia',
        year: 2015,
        n: 2000,
        doi: '10.1111/and.12275',
      },
      {
        author: 'Mehraban et al.',
        title: 'Penile size and somatometric parameters among Iranian normal adult men',
        publication: 'International Journal of Impotence Research',
        year: 2007,
        n: 1500,
        doi: '10.1038/sj.ijir.3901532',
      },
      {
        author: 'Hong et al.',
        title: 'Penile length and circumference: are they related to nose size?',
        publication: 'Translational Andrology and Urology',
        year: 2023,
        n: 1160,
        doi: '10.21037/tau-22-869',
      },
      {
        author: 'Awwad et al.',
        title: 'Penile measurements in normal adult Jordanians and in patients with erectile dysfunction',
        publication: 'International Journal of Impotence Research',
        year: 2005,
        n: 271,
        doi: '10.1038/sj.ijir.3901272',
      },
      {
        author: 'Ponchietti et al.',
        title: 'Penile Length and Circumference: A Study on 3,300 Young Italian Males',
        publication: 'European Urology',
        year: 2001,
        n: 325,
        doi: '10.1159/000052434',
      },
      {
        author: 'Ikegaya et al.',
        title: 'Nose size indicates maximum penile length',
        publication: 'Basic and Clinical Andrology',
        year: 2021,
        n: 126,
        doi: '10.1186/s12610-021-00121-z',
      },
    ],
    related: ['was-herkunft-nicht-ist', 'was-die-kamera-zeigt'],
  },
  {
    slug: 'was-herkunft-nicht-ist',
    category: 'herkunft',
    myth:
      'sag mir, wo du herkommst, und ich sag dir, wie groß dein penis ist.',
    teaser:
      'über die weltkarte streiten sogar fachleute. und deinen penis kennt die karte sowieso nicht.',
    fact:
      'dein pass verrät nicht, wie groß dein penis ist.',
    sourceShort:
      'zu den weltregionen: Mostafaei et al., Urology Research and Practice, 2025, erigiert n=5.669 und Belladelli et al., World Journal of Men\'s Health, 2023, erigiert n=18.481',
    einordnung: [
      'eine weltkarte, auf jedem land eine zahl, und irgendwer schickt sie in die gruppe. da steht dann, wo die männer angeblich den längsten haben.',
      'die forschung ist sich da viel weniger sicher als die karte. zwei große auswertungen haben verglichen, wie lang steife penisse in den weltregionen sind. die eine fand keinen klaren unterschied, die andere schon.',
      'über dich sagt das so oder so wenig, denn auch innerhalb einer region gibt es kleine und große. und wenn die nächste karte kommt, frag mal, wer da gemessen hat: fachleute oder die männer selbst. gut möglich, dass es dann kurz still wird.',
    ],
    genau: [
      'ob sich die länge bei erektion zwischen den weltregionen unterscheidet, darüber streitet die forschung. eine auswertung von 2025 fand bei erektion, mit werten von 5.669 männern, keinen belastbaren unterschied, schlaff und gestreckt aber schon. eine von 2023 mit 18.481 männern fand auch bei erektion welche. die beiden haben verschiedene studien gesammelt und die welt verschieden eingeteilt.',
      'innerhalb einer region unterscheiden sich männer stark. die autoren von 2025 vermuten, dass diese unterschiede größer sind als die zwischen den regionen.',
    ],
    zweiteLesart:
      'harmlos finden wir den spruch nicht. er steckt leute in eine schublade, bevor sie hallo gesagt haben. dem einen dichtet man was an, dem anderen spricht man was ab. und vom ganzen menschen bleibt nur ein penis übrig. da machen wir nicht mit, auch nicht als witz.',
    sources: [
      {
        author: 'Mostafaei et al.',
        title:
          'A Systematic Review and Meta-Analysis of Penis Length and Circumference According to WHO Regions: Who has the Biggest One?',
        publication: 'Urology Research and Practice',
        year: 2025,
        n: 36883,
        doi: '10.5152/tud.2025.24038',
      },
      {
        author: 'Belladelli et al.',
        title: 'Worldwide Temporal Trends in Penile Length: A Systematic Review and Meta-Analysis',
        publication: 'World Journal of Men\'s Health',
        year: 2023,
        n: 55761,
        doi: '10.5534/wjmh.220203',
      },
    ],
    related: ['koerper-als-bauplan', 'was-die-kamera-zeigt'],
  },
  {
    slug: 'was-die-kamera-zeigt',
    category: 'pornos',
    myth:
      'so wie im porno sieht\'s bei den meisten aus.',
    teaser:
      'wer da mitspielt, wurde ausgesucht. als zollstock taugt das nicht.',
    fact:
      'ein porno ist ein casting. den durchschnitt findest du woanders.',
    sourceShort:
      'zum durchschnitt: Veale et al., BJU International, 2015, erigiert n=692',
    einordnung: [
      'wer in einem porno mitspielt, wurde vorher ausgesucht. und irgendwer hat sich überlegt, wo die kamera steht. ob die penisse da wirklich größer sind, hat unseres wissens nie jemand nachgemessen.',
      'in studien wurde gemessen, ganz ohne scheinwerfer. da ist ein steifer penis im schnitt rund 13 bis 14 zentimeter lang. ein mindestmaß ist das nicht. viele liegen drunter, viele drüber.',
      'ob pornos dein bild von dir selbst verbiegen, weiß keiner so genau. ein versuch spricht dafür, ein anderer dagegen. wenn du danach blöd an dir runterguckst, nimm das ernst. dafür brauchst du keine studie.',
    ],
    genau: [
      'ob darsteller größer sind als andere männer, hat niemand nachgemessen, soweit wir es finden konnten.',
      'wie es im schnitt aussieht, wissen studien, für die gemessen wurde. je nach auswertung sind es bei erektion rund 13 bis 14 zentimeter.',
      'was pornos mit dem blick auf dich selbst machen, ist noch offen. in einem experiment bewerteten männer ihr genital schlechter, nachdem sie porno-bilder gesehen hatten. in einem anderen mit 87 schwulen, bisexuellen und anderen nicht heterosexuellen männern änderte sich nichts. in einer kleinen studie erzählten sechs männer nach einer vergrößerung, pornos hätten ihr bild von normal verschoben.',
    ],
    zweiteLesart:
      'ein porno will unterhalten und geld verdienen. zum maßstab wird er erst, wenn sonst keiner erzählt, wie penisse eigentlich aussehen. also reden wir drüber. und?',
    sources: [
      {
        author: 'Skoda & Pedersen',
        title:
          'Size Matters After All: Experimental Evidence that SEM Consumption Influences Genital and Body Esteem in Men',
        publication: 'SAGE Open',
        year: 2019,
        doi: '10.1177/2158244019857341',
      },
      VEALE_2015,
      {
        author: 'Belladelli et al.',
        title: 'Worldwide Temporal Trends in Penile Length: A Systematic Review and Meta-Analysis',
        publication: 'World Journal of Men\'s Health',
        year: 2023,
        n: 55761,
        doi: '10.5534/wjmh.220203',
      },
      {
        author: 'Mostafaei et al.',
        title: 'A Systematic Review and Meta-Analysis of Penis Length and Circumference According to WHO Regions: Who has the Biggest One?',
        publication: 'Urology Research and Practice',
        year: 2025,
        n: 36883,
        doi: '10.5152/tud.2025.24038',
      },
      {
        author: 'Gleason & Sprankle',
        title: 'The effects of pornography on sexual minority men’s body image: an experimental study',
        publication: 'Psychology & Sexuality',
        year: 2019,
        n: 87,
        doi: '10.1080/19419899.2019.1637924',
      },
      {
        author: 'Sharp & Oates',
        title: 'Sociocultural Influences on Men’s Penis Size Perceptions and Decisions to Undergo Penile Augmentation: A Qualitative Study',
        publication: 'Aesthetic Surgery Journal',
        year: 2019,
        n: 6,
        doi: '10.1093/asj/sjz154',
      },
    ],
    related: ['was-der-andere-sagt', 'was-guten-sex-macht'],
  },
  {
    slug: 'die-falsche-passform',
    category: 'kondom',
    myth:
      'passt das kondom nicht, ist dein penis zu klein.',
    teaser:
      'zu eng, zu kurz, zu locker, zu lang: gibt\'s alles. und vielen passt es einfach.',
    fact:
      'wenn\'s kneift oder rutscht, ist das kondom falsch. du nicht.',
    sourceShort:
      'Reece, Herbenick & Dodge, Sexually Transmitted Infections (BMJ), 2009, n=1.661',
    einordnung: [
      'vielen passt das normale kondom einfach, fertig. und wo es nicht passt, hakt es bei jedem woanders: beim einen ist es zu eng, beim nächsten zu locker, beim dritten zu lang.',
      'die dinger gibt es in vielen breiten. ob dir eine andere besser sitzt, merkst du beim ausprobieren. am besten mal in ruhe, wenn keiner nebenan wartet.',
    ],
    genau: [
      'vielen männern passen kondome gut. wo es hakt, hakt es in alle richtungen: in einer befragung mit 1.661 männern waren kondome den einen zu eng oder zu kurz, den anderen zu locker oder zu lang.',
      'eine kleinere befragung in atlanta hat gezählt, wie oft was vorkommt. gefragt wurden 178 schwarze männer, die sex mit männern haben. 21 prozent fanden kondome zu eng, 18 prozent zu kurz, 10 prozent zu locker, 7 prozent zu lang. bei anderen männern können die zahlen anders aussehen, aber beide richtungen sind da.',
      'standardkondome halten bei den meisten, und daneben gibt es viele andere breiten.',
    ],
    zweiteLesart:
      'wenn ein schuh drückt, nimmst du den nächsten und denkst dir nichts dabei. beim kondom fragt man sich schnell, ob mit einem selbst was nicht stimmt, und sagt lieber nichts. dabei ist es dasselbe wie im schuhladen: das war halt nicht deins.',
    sources: [
      {
        author: 'Reece et al.',
        title: 'Experiences of condom fit and feel among African-American men who have sex with men',
        publication: 'Sexually Transmitted Infections (BMJ)',
        year: 2007,
        n: 178,
        doi: '10.1136/sti.2007.026484',
      },
      {
        author: 'Reece, Herbenick & Dodge',
        title: "Penile dimensions and men's perceptions of condom fit and feel",
        publication: 'Sexually Transmitted Infections (BMJ)',
        year: 2009,
        n: 1661,
        doi: '10.1136/sti.2008.033050',
      },
      {
        author: 'Siegler et al.',
        title: 'Levels of clinical condom failure for anal sex: A randomized cross-over trial',
        publication: 'EClinicalMedicine',
        year: 2019,
        n: 504,
        doi: '10.1016/j.eclinm.2019.10.012',
      },
      {
        author: 'Cecil et al.',
        title: 'Online purchases of an expanded range of condom sizes in comparison to current dimensional requirements allowable by US national standards',
        publication: 'Sexual Health',
        year: 2013,
        doi: '10.1071/sh13049',
      },
    ],
    related: ['was-der-andere-sagt', 'was-guten-sex-macht'],
  },
  {
    slug: 'was-der-andere-sagt',
    category: 'partnerinnen',
    myth:
      'den meisten frauen ist der penis ihres partners zu klein.',
    teaser:
      'am strengsten sind die männer selbst. und zwar deutlich.',
    fact:
      '85 prozent der frauen fanden den penis ihres partners groß genug. von den männern selbst nur 55.',
    sourceShort:
      'Lever, Frederick & Peplau, Psychology of Men & Masculinity, 2006, n=52.031',
    einordnung: [
      '52.000 leute haben bei einer umfrage mitgemacht. 85 prozent der frauen fanden den penis ihres partners groß genug. von den männern sagten das über ihren eigenen nur 55. am strengsten gucken also die männer selbst.',
      'und wenn er wirklich klein ist? das reden wir dir nicht schön. von den frauen, die den penis ihres partners klein fanden, war nur knapp jede dritte damit zufrieden. die anderen hätten ihn gern größer gehabt. das liest sich nicht leicht, wissen wir. gefragt wurde aber nach dem penis und nicht nach dem mann, zu dem er gehört. und du bist hier richtig, auch wenn deiner wirklich klein ist.',
      'ganz egal ist es nicht jeder frau. in einer anderen umfrage war die länge etwa jeder fünften wichtig, den meisten nicht. es gibt noch mehr solcher umfragen, und nicht alle sagen dasselbe.',
    ],
    genau: [
      'über 52.000 heterosexuelle männer und frauen haben bei einer online-umfrage mitgemacht. 85 prozent der frauen waren mit der größe ihres partners zufrieden. von den männern waren es mit ihrer eigenen 55 prozent. repräsentativ war die umfrage nicht.',
      '6 prozent der frauen fanden den ihres partners klein. von ihnen waren 32 prozent mit der größe zufrieden, 68 prozent wünschten ihn sich größer. von den männern, die sich selbst klein fanden, waren 8 prozent zufrieden. gefragt war beide male nach der größe, nicht nach dem mann.',
      'in derselben umfrage fanden sich nur 12 prozent der männer klein. mehr haben wollten 45 prozent. vielen fehlt also etwas, obwohl sie sich gar nicht klein finden. eine übersicht von 2026 beschreibt, woran das liegen könnte: männer halten überdurchschnittliche längen für üblich. dazu gibt es bisher nur wenige studien.',
      'in einer befragung in groningen fanden 21 prozent die länge wichtig, 77 prozent fanden sie unwichtig. den umfang fanden 32 prozent wichtig. andere studien kommen zu anderen ergebnissen.',
      'im labor fällt die wahl im schnitt auf größer als der durchschnitt. bei 75 frauen, die zwischen modellen wählen sollten, waren es rund 16 zentimeter.',
      'woher der druck kommt, haben sechs männer nach einer vergrößerung erzählt: aus pornos, aus der umkleide und aus witzen. abfällig gesagt hatte ihnen nie jemand etwas. in einer größeren studie berichteten männer mit sorge um ihre größe öfter von hänseleien.',
    ],
    zweiteLesart:
      'und wo kommt der druck dann her? männer erzählen von pornos, von der umkleide und von witzen. manchmal hat aber auch wirklich einer was gesagt. wenn dir das passiert ist: das war mies. und es sagt mehr über den menschen, der es gesagt hat, als über dich.',
    sources: [
      {
        author: 'Lever, Frederick & Peplau',
        title: "Does size matter? Men's and women's views on penis size across the lifespan",
        publication: 'Psychology of Men & Masculinity',
        year: 2006,
        n: 52031,
        doi: '10.1037/1524-9220.7.3.129',
      },
      {
        author: 'Prause et al.',
        title: "Women's Preferences for Penis Size: A New Research Method Using Selection among 3D Models",
        publication: 'PLoS One',
        year: 2015,
        n: 75,
        doi: '10.1371/journal.pone.0133079',
      },
      {
        author: 'Mautz et al.',
        title: 'Penis size interacts with body shape and height to influence male attractiveness',
        publication: 'PNAS',
        year: 2013,
        doi: '10.1073/pnas.1219361110',
      },
      {
        author: 'Faizal et al.',
        title: 'Are men aware of normal penile length and sexual function? A narrative review of the literature',
        publication: 'Asian Journal of Andrology',
        year: 2026,
        doi: '10.4103/aja202572',
      },
      {
        author: 'Francken et al.',
        title: 'What Importance Do Women Attribute to the Size of the Penis?',
        publication: 'European Urology',
        year: 2002,
        n: 170,
        doi: '10.1016/s0302-2838(02)00396-2',
      },
      {
        author: 'Sharp & Oates',
        title: 'Sociocultural Influences on Men’s Penis Size Perceptions and Decisions to Undergo Penile Augmentation: A Qualitative Study',
        publication: 'Aesthetic Surgery Journal',
        year: 2019,
        n: 6,
        doi: '10.1093/asj/sjz154',
      },
      {
        author: 'Veale et al.',
        title: 'Environmental and physical risk factors for men to develop body dysmorphic disorder concerning penis size compared to men anxious about their penis size and men with no concerns: A cohort study',
        publication: 'Journal of Obsessive-Compulsive and Related Disorders',
        year: 2015,
        n: 90,
        doi: '10.1016/j.jocrd.2015.06.001',
      },
    ],
    related: ['was-guten-sex-macht', 'die-falsche-passform'],
  },
  {
    slug: 'was-guten-sex-macht',
    category: 'sex',
    myth:
      'guter sex ist eine frage der größe.',
    teaser:
      'liegt\'s an der größe? weiß keiner sicher. übers reden weiß man mehr.',
    fact:
      'paare mit gutem sex reden auch mehr drüber. ob\'s an der größe liegt, weiß bis heute keiner sicher.',
    sourceShort:
      'Mallory, Journal of Family Psychology, 2022, 93 studien und Loos et al., International Journal of Impotence Research, 2023',
    einordnung: [
      'hat das mal jemand untersucht? ja, aber nur ein bisschen, mit kleinen studien und vielen lücken. wer dir sagt, die größe vom penis sei egal, weiß das genauso wenig wie einer, der sagt, sie sei alles.',
      'übers reden weiß man mehr. in 93 studien zusammen kam raus: wer mit dem sex zufrieden ist, redet mehr darüber. und gut reden zählt dabei mehr als viel reden. ob das reden den sex besser macht oder guter sex gesprächig, verraten die studien nicht. ausprobieren darfst du es trotzdem.',
    ],
    genau: [
      'eine übersichtsarbeit von 2023 hat gesammelt, was über größe und zufriedenheit beim sex bekannt ist. ihr ergebnis: die studien sind zu klein und zu lückenhaft, um etwas sicher zu sagen, in keine richtung. in einem versuch mit zwölf paaren verringerten ringe die tiefe. im schnitt empfanden die frauen dabei weniger lust, einzelne manchmal mehr. die forscher nennen das vorläufig und warnen vor dem umkehrschluss, dass länger besser wäre. eine befragung von 230 frauen in indien fand keinen belastbaren zusammenhang.',
      'beim reden ist das bild klarer. 93 studien zusammen zeigen: wer mit dem sex zufrieden ist, redet mehr darüber. dabei zählt mehr, wie gut ihr redet, als wie oft. was zuerst da war, das reden oder die zufriedenheit, bleibt offen.',
      'in einer us-umfrage mit fast 39.000 menschen in längeren beziehungen schafften die zufriedenen auch öfter stimmung und probierten abwechslung. sie hatten öfter sex, mehr oralsex und kamen verlässlicher zum orgasmus. über größe sagt das nichts.',
    ],
    zweiteLesart:
      'unsere meinung: wer hinguckt und nachfragt, ist schon ziemlich weit. das kann man lernen, egal wie groß der penis ist. blöd nur, dass man oft gar nicht erst fragt, wenn man sich für den eigenen körper schämt. dabei könnte genau da das gespräch anfangen.',
    sources: [
      {
        author: 'Loos et al.',
        title: 'The effect of penis size on partner sexual satisfaction: a literature review',
        publication: 'International Journal of Impotence Research',
        year: 2023,
        doi: '10.1038/s41443-022-00636-7',
      },
      {
        author: 'Frederick et al.',
        title: 'What Keeps Passion Alive? Sexual Satisfaction Is Associated With Sexual Communication, Mood Setting, Sexual Variety, Oral Sex, Orgasm, and Sex Frequency in a National U.S. Study',
        publication: 'Journal of Sex Research',
        year: 2017,
        n: 38747,
        doi: '10.1080/00224499.2015.1137854',
      },
      {
        author: 'Veale et al.',
        title: 'A preliminary investigation of a novel method to manipulate penis length to measure female sexual satisfaction: a single-case experimental design',
        publication: 'BJU International',
        year: 2021,
        n: 12,
        doi: '10.1111/bju.15416',
      },
      {
        author: 'Bhat & Shastry',
        title: 'Does Size Matter? Perceptions of Indian Women About the Size of the Penis',
        publication: 'Journal of Psychosexual Health',
        year: 2021,
        n: 230,
        doi: '10.1177/26318318211023938',
      },
      {
        author: 'Mallory',
        title: 'Dimensions of couples’ sexual communication, relationship satisfaction, and sexual satisfaction: A meta-analysis',
        publication: 'Journal of Family Psychology',
        year: 2022,
        n: 38499,
        doi: '10.1037/fam0000946',
      },
    ],
    related: ['was-der-andere-sagt', 'was-die-kamera-zeigt'],
  },
  {
    // Kethe-Freigabe 2026-11-14 (Medienbild, docs/content/MEDIENBILD.md).
    // Alle 90 Männer der Veale-Studie lagen schlaff gemessen im Normalbereich, Mikropenis war Ausschlusskriterium.
    slug: 'was-das-versprechen-haelt',
    category: 'vergrößern',
    myth:
      'mit dem richtigen trick wird dein penis größer.',
    teaser:
      'ein bisschen was geht. die frage ist, was es dich kostet.',
    fact:
      'ein bisschen was geht. aber nur langsam oder mit risiko.',
    sourceShort:
      'Marra et al., Sexual Medicine Reviews, 2020, 17 studien mit 1.192 männern',
    seoTitle:
      'penisvergrößerung: was studien zeigen',
    seoDescription:
      'ein bisschen was geht, aber nur langsam oder mit risiko. was studien zu streckgeräten, spritzen und implantaten zeigen. ohne werbung.',
    einordnungTitel:
      'was geht und was schiefgeht.',
    einordnung: [
      'wir könnten jetzt sagen, das ist alles quatsch. stimmt aber nicht ganz. mit streckgeräten kamen in kleinen studien im schnitt ein bis gut zwei zentimeter dazu. dafür hatten die männer das ding monatelang dran, mehrere stunden am tag.',
      'von pumpen wurde der penis laut einer übersicht nicht größer. spritzen und implantate verändern mehr, können aber auch schiefgehen: in einer großen auswertung hatte etwa jeder siebte hinterher komplikationen.',
      'wenn du drüber nachdenkst, sprich vorher in einer urologischen praxis darüber. das geht auch, wenn du gar nichts machen lassen willst und nur der kopf keine ruhe gibt.',
    ],
    genau: [
      'streckgeräte brachten in kleinen studien im schnitt ein bis gut zwei zentimeter, je nachdem, ob schlaff, gestreckt oder bei erektion gemessen wurde. die männer trugen sie dafür monatelang, mehrere stunden am tag. vakuumpumpen brachten laut einer übersicht von 2020 keinen zuwachs.',
      'spritzen brachten mehr umfang, implantate aus silikon auch mehr länge, gemessen im schlaffen zustand. in einer auswertung von 23 studien hatte etwa jeder siebte komplikationen. in einer studie zu silikonimplantaten drang das implantat bei 5 von 100 männern durch die haut.',
      'in einer weiteren studie hatten 21 von 57 männern mit sorge um ihre größe schon versucht, an größe oder form etwas zu ändern. die forscher nennen den erfolg, von dem die männer berichteten, gering. geprüft wurde dort keine methode, die männer haben nur erzählt.',
      'die „4,9 zentimeter“ aus einem vergrößerungs-„test“ in einem männermagazin stehen in einer anzeige.',
    ],
    // Im Original geprüft 2026-11-14. Beide ohne Link: Anzeige bzw. Produktnennung.
    medien: {
      clips: [
        { medium: "Men's Health", date: '2025-12-08', headline: 'PHALLOSAN forte im Test' },
        { medium: 'oe24', date: '2023-08-29', headline: 'Diese Tricks lassen den Penis des Mannes größer werden' },
      ],
      einordnung: [],
    },
    zweiteLesart:
      'mit der sorge lässt sich gutes geld verdienen. manche ratgeber verlinken gleich die passende pumpe, und mancher „test“ im netz ist einfach eine anzeige. deine sorge ist echt. genau davon lebt das geschäft.',
    sources: [
      {
        author: 'Veale et al.',
        title:
          'Sexual Functioning and Behavior of Men with Body Dysmorphic Disorder Concerning Penis Size Compared with Men Anxious about Penis Size and with Controls: A Cohort Study',
        publication: 'Sexual Medicine',
        year: 2015,
        n: 90,
        doi: '10.1002/sm2.63',
      },
      {
        author: 'Marra et al.',
        title: 'Systematic Review of Surgical and Nonsurgical Interventions in Normal Men Complaining of Small Penis Size',
        publication: 'Sexual Medicine Reviews',
        year: 2020,
        n: 1192,
        doi: '10.1016/j.sxmr.2019.01.004',
      },
      {
        author: 'Nowroozi et al.',
        title: 'Applying Extender Devices in Patients with Penile Dysmorphophobia: Assessment of Tolerability, Efficacy, and Impact on Erectile Function',
        publication: 'Journal of Sexual Medicine',
        year: 2015,
        n: 54,
        doi: '10.1111/jsm.12870',
      },
      {
        author: 'Gontero et al.',
        title: 'A pilot phase-II prospective study to test the ‘efficacy’ and tolerability of a penile-extender device in the treatment of ‘short penis’',
        publication: 'BJU International',
        year: 2009,
        n: 15,
        doi: '10.1111/j.1464-410X.2008.08083.x',
      },
      {
        author: 'Fonseca et al.',
        title: 'Penile augmentation procedures: a systematic review and meta-analysis of techniques, materials, and safety outcomes',
        publication: 'Sexual Health',
        year: 2026,
        n: 2620,
        doi: '10.1071/SH26112',
      },
      {
        author: 'Siegal et al.',
        title: 'A multi-institutional update on surgical outcomes after penile silicone sleeve implantation',
        publication: 'Therapeutic Advances in Urology',
        year: 2024,
        n: 299,
        doi: '10.1177/17562872241241858',
      },
    ],
    related: ['was-die-kamera-zeigt', 'was-der-andere-sagt'],
  },
  {
    // Piece 35. „Stulp, n=42.519, kein Napoleon-Effekt“ gibt es so nicht. Richardson ist ein Preprint.
    slug: 'was-das-auto-verraet',
    category: 'autos',
    published: '2026-12-25',
    myth: 'großes auto, kleiner penis.',
    teaser: 'den spruch kennt jeder. nachgeguckt hat noch keiner.',
    fact: 'auto und penis hat unseres wissens noch keiner zusammen nachgemessen.',
    sourceShort: 'Richardson et al., PsyArXiv, 2023, n=200, noch nicht von anderen fachleuten geprüft',
    seoTitle: 'großes auto, kleiner penis: ist da was dran?',
    seoDescription:
      'großes auto, kleiner penis: den spruch kennt jeder, belegt ist er nicht. was ein versuch aus london mit sportwagen zeigt und wen der witz wirklich trifft.',
    einordnungTitel: 'was unter der haube ist.',
    einordnung: [
      'einer lässt an der ampel den motor aufheulen, und irgendwer sagt den satz. gelacht wird immer. nachgeguckt hat keiner.',
      'forscher aus london haben es andersrum probiert. sie haben männern eine falsche zahl untergejubelt, damit denen ihr penis klein vorkommt, und ihnen dann sportwagen gezeigt. die über 30 wollten das auto danach lieber haben als männer, denen man das gegenteil erzählt hatte. gemessen wurde dabei kein einziger penis.',
      'wenn da was dran ist, dann höchstens das: wer sich klein fühlt, guckt vielleicht eher nach was großem. wie es in der hose vom fahrer aussieht, weißt du danach immer noch nicht.',
    ],
    genau: [
      'mitgemacht haben 200 männer, fünf wurden aussortiert, weil sie nicht aufgepasst hatten. der einen gruppe wurde erzählt, der durchschnittliche steife penis sei 18 zentimeter lang, der anderen eine viel kleinere zahl. danach sollten alle sagen, wie gern sie einen sportwagen hätten.',
      'bei männern über 30 war der unterschied deutlich, bei den jüngeren kaum da und über alle zusammen eher wackelig. die studie steht seit 2023 als vorabdruck im netz. dass andere fachleute sie geprüft hätten, haben wir nicht gefunden.',
      'eine studie, die autos und echte penislängen vergleicht, haben wir auch nicht gefunden. die forscher aus london schreiben selbst, dass so ein vergleich schwierig wäre, weil man selbst angegebenen längen nicht trauen kann.',
      'über kleine männer, also von der körpergröße her, gibt es den gleichen spruch. da hat eine studie aus amsterdam tatsächlich was gefunden: in einem spiel um münzen behielten kleinere männer mehr für sich. körperlich aggressiver wurden sie nicht. das war ein laborspiel, und um penisse ging es auch da nicht.',
    ],
    zweiteLesart:
      'der spruch soll den mit dem auto treffen. am tisch sitzt aber vielleicht einer mit einem kleinen penis, der fährt fahrrad und lacht mit. der hat dann wieder gelernt, dass „klein“ ein schimpfwort ist. wenn einer nervt, weil er rast, dann sag doch, dass er rast.',
    sources: [
      {
        author: 'Richardson et al.',
        title: 'Small Penises and Fast Cars: Evidence for a Psychological Link',
        publication: 'PsyArXiv (Vorabdruck)',
        year: 2023,
        n: 200,
        doi: '10.31234/osf.io/uy7ph',
      },
      {
        author: 'Knapen, Blaker & Van Vugt',
        title: 'The Napoleon Complex: When Shorter Men Take More',
        publication: 'Psychological Science',
        year: 2018,
        doi: '10.1177/0956797618772822',
      },
    ],
    related: ['koerper-als-bauplan', 'was-am-tresen-gemessen-wird', 'was-reden-bringt'],
  },
  {
    // Piece 45. Die „91 %“ aus dem Archiv sind falsch und fehlen hier mit Absicht.
    slug: 'was-am-tresen-gemessen-wird',
    category: 'angeben',
    published: '2026-12-25',
    myth: 'alle anderen haben achtzehn zentimeter.',
    teaser: 'gefragt wird viel. nachgemessen eher selten.',
    fact: 'gemessen sind es im schnitt 13 bis 14 zentimeter. beim erzählen werden es gern mehr.',
    sourceShort:
      'King, Journal of Sex & Marital Therapy, 2021, erigiert gemessen n=1.629 und King et al., ebenda, 2019, n=130',
    seoTitle: 'penislänge: was männer sagen und was gemessen wird',
    seoDescription:
      'am tresen haben alle achtzehn zentimeter. gemessen sind es im schnitt 13 bis 14. was studien übers schummeln wissen und warum du nicht mitrechnen musst.',
    einordnungTitel: 'was beim erzählen passiert.',
    einordnung: [
      'frag in die runde, und irgendwer sagt achtzehn. der nächste nickt. ein lineal holt keiner raus, und du sitzt daneben und sagst lieber nichts.',
      'studenten in den usa sollten ihre länge mal selbst angeben. im schnitt kam da einiges mehr raus als in studien, in denen jemand anders nachmisst. und wem es wichtig war, gut dazustehen, der gab eher noch mehr an.',
      'kann sein, dass in deiner runde wirklich einer achtzehn hat. gibt\'s. und wenn deiner kleiner ist als alles, was hier steht, bist du trotzdem richtig hier. am schnitt muss keiner vorbei, um reinzukommen.',
    ],
    genau: [
      '130 studenten mit sexueller erfahrung haben ihre länge bei erektion selbst angegeben. im schnitt kamen umgerechnet 16,8 zentimeter raus, und knapp 31 prozent gaben rund 18 zentimeter oder mehr an. nachgemessen hat in dieser studie niemand. dass geschummelt wurde, schließen die forscher aus dem vergleich mit gemessenen werten.',
      'einer der forscher hat danach zehn studien zusammengerechnet, in denen fachleute steife penisse selbst gemessen haben. bei 1.629 männern lag der schnitt bei 13,6 zentimetern. er vermutet, dass es eher noch etwas weniger ist, weil sich für so eine messung nicht jeder meldet.',
      'geschummelt wird nicht überall. 1.661 männer in den usa haben sich selbst gemessen, weil sie ein passendes kondom bekommen sollten. da lag der schnitt bei 14,2 zentimetern, also nah an den gemessenen werten.',
      'in peking wurde bei 342 männern nachgemessen. knapp 73 prozent hatten mehr angegeben, im schnitt aller männer war es knapp ein zentimeter. ganz sauber ist der vergleich nicht: gefragt war die länge bei erektion, gemessen wurde schlaff und langgezogen.',
      'in new york wurden 1.065 männer befragt, die sex mit männern haben. von denen, die ihren penis durchschnittlich fanden, hatten knapp 39 prozent bei der größe schon mal gelogen.',
    ],
    zweiteLesart:
      'einer sagt achtzehn, und ab da ist achtzehn die messlatte. der nächste kann schlecht mit dreizehn um die ecke kommen, also sagt er auch achtzehn oder gar nichts. so wird aus einem spruch eine zahl, an die am ende alle glauben. irgendwer müsste mal anfangen, das lineal wegzulegen.',
    sources: [
      {
        author: 'King et al.',
        title: 'Social Desirability and Young Men’s Self-Reports of Penis Size',
        publication: 'Journal of Sex & Marital Therapy',
        year: 2019,
        n: 130,
        doi: '10.1080/0092623X.2018.1533905',
      },
      {
        author: 'King',
        title: 'Average-Size Erect Penis: Fiction, Fact, and the Need for Counseling',
        publication: 'Journal of Sex & Marital Therapy',
        year: 2021,
        n: 1629,
        doi: '10.1080/0092623X.2020.1787279',
      },
      {
        author: 'Herbenick et al.',
        title: 'Erect Penile Length and Circumference Dimensions of 1,661 Sexually Active Men in the United States',
        publication: 'Journal of Sexual Medicine',
        year: 2014,
        n: 1661,
        doi: '10.1111/jsm.12244',
      },
      {
        author: 'Zheng et al.',
        title:
          'Visual illusion in male self-assessment of penile dimensions: a clinical study on penile length perception bias between flaccid and erect states',
        publication: 'Sexual Medicine',
        year: 2025,
        n: 342,
        doi: '10.1093/sexmed/qfaf068',
      },
      {
        author: 'Grov, Parsons & Bimbi',
        title: 'The Association Between Penis Size and Sexual Health Among Men Who Have Sex with Men',
        publication: 'Archives of Sexual Behavior',
        year: 2010,
        n: 1065,
        doi: '10.1007/s10508-008-9439-5',
      },
      {
        author: 'Belladelli et al.',
        title: 'Worldwide Temporal Trends in Penile Length: A Systematic Review and Meta-Analysis',
        publication: 'World Journal of Men\'s Health',
        year: 2023,
        n: 55761,
        doi: '10.5534/wjmh.220203',
      },
    ],
    related: ['was-die-kamera-zeigt', 'was-das-auto-verraet', 'was-der-andere-sagt'],
  },
  {
    // Piece 33. Zur Größe gibt es keine Studie, das steht so im Text.
    slug: 'wie-oft-zu-oft-ist',
    category: 'solo',
    published: '2026-12-25',
    myth: 'zu viel wichsen macht den penis kaputt.',
    teaser: 'der spruch ist älter als dein opa. gehalten hat er sich gut.',
    fact: 'wie oft einer wichst, sagt über seine erektion kaum etwas aus.',
    sourceShort: 'Rowland et al., International Journal of Impotence Research, 2023, n=3.586',
    seoTitle: 'zu viel selbstbefriedigung: schadet das dem penis?',
    seoDescription:
      'macht zu viel wichsen den penis kaputt? in einer studie mit 3.586 männern hing es mit der erektion kaum zusammen. was man weiß und was noch offen ist.',
    einordnungTitel: 'was die hand anrichtet.',
    einordnung: [
      'irgendwer hat dir das mal erzählt, mit ernstem gesicht. blind wirst du, krumm wird er, und irgendwann geht gar nichts mehr. und du lagst abends im bett und hast gerechnet.',
      'forscher haben tausende männer gefragt, wie oft sie es sich selbst machen und wie es um ihre erektion steht. das eine hatte mit dem anderen kaum was zu tun. ob er steif wird, hing viel eher am alter, an der gesundheit und daran, wie es einem im kopf geht.',
      'wenn du vor lauter wichsen zu nichts anderem mehr kommst oder es wehtut, ist das was anderes. und wenn er über längere zeit nicht mehr steif wird, lass das in einer praxis anschauen. dahinter kann was am herzen oder am zucker stecken, und das willst du wissen.',
    ],
    genau: [
      'ausgewertet wurden angaben von 3.586 männern, im schnitt knapp 41 jahre alt. wie oft sie sich selbst befriedigten, hing nur schwach und uneinheitlich mit der erektion zusammen. deutlicher waren alter, angst oder depression, chronische krankheiten, wenig lust und unzufriedenheit in der beziehung.',
      'ganz ohne haken ist es nicht. wer sich öfter selbst befriedigte, war mit sex und beziehung im schnitt etwas weniger zufrieden. was zuerst da war, sagt die studie nicht. die forscher schließen auch nicht aus, dass sehr häufiges wichsen zusammen mit viel porno einzelnen männern beim sex zu zweit in die quere kommt.',
      'in einer umfrage mit 1.976 männern aus chinesischen städten kamen männer, die sich öfter selbst befriedigten, auch eher zu früh. probleme mit der erektion hatten sie ebenfalls etwas öfter, der zusammenhang war aber schwach. auch da bleibt offen, was zuerst da war.',
      'dass der penis vom wichsen kleiner wird, dazu haben wir keine studie gefunden, weder dafür noch dagegen.',
      'und die prostata? knapp 32.000 männer in den usa wurden rund 18 jahre begleitet. wer mit 20 bis 29 oder mit 40 bis 49 mindestens 21 samenergüsse im monat hatte, bekam seltener die diagnose prostatakrebs als männer mit vier bis sieben. das lag vor allem an weniger gefährlichen formen. gezählt wurden samenergüsse, ums wichsen allein ging es also nicht. ein beweis, dass es schützt, ist das nicht.',
    ],
    zweiteLesart:
      'mit dem spruch hat man generationen von jungs das schlechte gewissen ins bett gelegt. übrig bleibt bei manchen das gefühl, mit dem eigenen penis was falsch gemacht zu haben. das kannst du da liegen lassen. und falls deiner klein ist: einen beleg, dass es am wichsen liegt, haben wir nirgends gefunden.',
    sources: [
      {
        author: 'Rowland et al.',
        title:
          'Do pornography use and masturbation play a role in erectile dysfunction and relationship satisfaction in men?',
        publication: 'International Journal of Impotence Research',
        year: 2023,
        n: 3586,
        doi: '10.1038/s41443-022-00596-y',
      },
      {
        author: 'Niu et al.',
        title: 'Premature ejaculation among Chinese urban men: prevalence and correlates',
        publication: 'Sexual Medicine',
        year: 2023,
        n: 1976,
        doi: '10.1093/sexmed/qfac015',
      },
      {
        author: 'Rider et al.',
        title:
          'Ejaculation Frequency and Risk of Prostate Cancer: Updated Results with an Additional Decade of Follow-up',
        publication: 'European Urology',
        year: 2016,
        n: 31925,
        doi: '10.1016/j.eururo.2016.03.027',
      },
      {
        author: 'Jackson',
        title: 'Prevention of cardiovascular disease by the early identification of erectile dysfunction',
        publication: 'International Journal of Impotence Research',
        year: 2008,
        doi: '10.1038/ijir.2008.47',
      },
      {
        author: 'Kouidrat et al.',
        title: 'High prevalence of erectile dysfunction in diabetes: a systematic review and meta-analysis of 145 studies',
        publication: 'Diabetic Medicine',
        year: 2017,
        n: 88577,
        doi: '10.1111/dme.13403',
      },
    ],
    related: ['was-die-kamera-zeigt', 'was-reden-bringt', 'was-das-versprechen-haelt'],
  },
  {
    // Piece 14 (grower/shower), nimmt den haltbaren Rest von Piece 13 mit.
    slug: 'der-blick-in-der-umkleide',
    category: 'umkleide',
    published: '2026-12-25',
    myth: 'in der umkleide siehst du, wer den längsten hat.',
    teaser: 'da hängen alle schlaff rum. das sagt weniger, als man denkt.',
    fact: 'schlaff verrät ein penis nur grob, wie lang er steif wird.',
    sourceShort:
      'Wessells et al., Journal of Urology, 1996, n=80 und Yafi et al., International Journal of Impotence Research, 2018, n=274',
    seoTitle: 'blutpenis oder fleischpenis: was schlaff verrät',
    seoDescription:
      'schlaff verrät ein penis nur grob, wie lang er steif wird. was studien zu blutpenis und fleischpenis zeigen und warum der blick nach nebenan wenig taugt.',
    einordnungTitel: 'was der blick nach nebenan verrät.',
    einordnung: [
      'handtuch, bank, kurzer blick nach nebenan. haben wir alle schon gemacht. nur guckst du da auf lauter schlaffe penisse, und jeder legt anders zu, wenn er steif wird.',
      'bei manchen kommt kaum was dazu, bei anderen richtig viel. ärzte haben das gemessen: zwischen einem und sieben zentimetern war alles dabei. die einen heißen blutpenis, die anderen fleischpenis, und viele liegen irgendwo dazwischen.',
      'ganz ahnungslos bist du nach dem blick auch nicht. wer schlaff mehr hat, hat im schnitt auch steif mehr. für den einen neben dir an der bank taugt das trotzdem nicht als vorhersage. und für dich auch nicht.',
    ],
    genau: [
      'ärzte haben 80 männer erst schlaff und dann steif gemessen. die schlaffe länge sagte die steife nicht genau voraus. besser klappte es, wenn der penis im schlaffen zustand langgezogen wurde.',
      'in einer klinik haben ärzte bei 274 männern nachgemessen, wie viel dazukommt. in der mitte lagen vier zentimeter, die spanne reichte von einem bis sieben. wer viel zulegte und wer wenig, war schlaff nicht zu unterscheiden. steif waren die mit viel zuwachs im schnitt länger. die männer waren wegen erektionsproblemen da, und die erektion kam von einer spritze. bei anderen männern können die zahlen anders aussehen.',
      'ganz ohne zusammenhang ist es nicht: bei 200 jungen männern in der türkei passten schlaffe und steife länge schon eher zusammen. aus der schlaffen länge ließ sich etwa die hälfte der unterschiede erklären. die andere hälfte eben nicht.',
      'eine studie mit 420 männern hat die gruppen vom computer sortieren lassen. heraus kamen drei: viel zuwachs, wenig zuwachs und eine große gruppe dazwischen. die grenzen zieht jede studie anders, auf den zentimeter solltest du die namen also nicht nehmen.',
    ],
    zweiteLesart:
      'der blick kommt oft von früher. von 67 männern, die sich den penis verlängern lassen wollten, erzählten 42, dass es in der kindheit anfing, beim vergleich mit den freunden. und manchmal blieb es nicht beim gucken: in einer us-umfrage hatte jeder zehnte student in der schulumkleide sprüche über seinen penis abbekommen. falls du das warst: die sprüche waren daneben. dein penis war es nicht.',
    sources: [
      {
        author: 'Wessells, Lue & McAninch',
        title: 'Penile Length in the Flaccid and Erect States: Guidelines for Penile Augmentation',
        publication: 'Journal of Urology',
        year: 1996,
        n: 80,
        doi: '10.1016/s0022-5347(01)65682-9',
      },
      {
        author: 'Yafi et al.',
        title: 'Grower or shower? Predictors of change in penile length from the flaccid to erect state',
        publication: 'International Journal of Impotence Research',
        year: 2018,
        n: 274,
        doi: '10.1038/s41443-018-0053-3',
      },
      {
        author: 'Sengezer, Oztürk & Deveci',
        title: 'Accurate Method for Determining Functional Penile Length in Turkish Young Men',
        publication: 'Annals of Plastic Surgery',
        year: 2002,
        n: 200,
        doi: '10.1097/00000637-200204000-00008',
      },
      {
        author: 'García-Gómez et al.',
        title:
          'Grower or Shower: Is It Even a Thing? Penile Growth Patterns and Erectile Dysfunction Aetiology in Growers and Showers',
        publication: 'Andrology',
        year: 2026,
        n: 420,
        doi: '10.1111/andr.70284',
      },
      {
        author: 'Mondaini et al.',
        title: 'Penile length is normal in most men seeking penile lengthening procedures',
        publication: 'International Journal of Impotence Research',
        year: 2002,
        n: 67,
        doi: '10.1038/sj.ijir.3900887',
      },
      {
        author: 'Alexander, Storm & Cooper',
        title: 'Teasing in School Locker Rooms Regarding Penile Appearance',
        publication: 'Journal of Urology',
        year: 2015,
        n: 290,
        doi: '10.1016/j.juro.2014.09.105',
      },
    ],
    related: ['koerper-als-bauplan', 'was-die-kamera-zeigt'],
  },
  {
    // Piece 41. Kellum/Davidson aus dem Archiv ersetzt durch den griechischen Text selbst.
    slug: 'was-im-museum-steht',
    category: 'statuen',
    published: '2026-12-25',
    myth: 'ein großer penis war schon immer das ideal.',
    teaser: 'im museum stehen die schönsten männer der antike. guck ruhig mal hin.',
    fact: 'bei den alten griechen hatte der schöne mann einen eher kleinen penis.',
    sourceShort:
      'Aristophanes, Die Wolken, Verse 1010 bis 1014 und Rempelakos et al., Archivos Españoles de Urología, 2013',
    seoTitle: 'warum griechische statuen kleine penisse haben',
    seoDescription:
      'groß war nicht immer das ideal. im alten griechenland gehörte zum schönen mann ein kleiner penis. was ein theaterstück und 160 gemälde darüber verraten.',
    einordnungTitel: 'was die griechen schön fanden.',
    einordnung: [
      'da stehen sie im museum, schultern wie ein kleiderschrank, stocksteif, nur am penis nicht. der ist klein. und zwar bei männern, die als besonders schön gelten sollten.',
      'in einem alten theaterstück aus athen wird es sogar vorgesagt: wer anständig lebt, bekommt breite schultern, einen großen hintern und einen kleinen penis. das war als lob gemeint. riesig waren die penisse auch, aber bei den waldgeistern, die dauernd betrunken hinter allem herrennen.',
      'heute malt man das anders. forscher haben auf aktbildern aus sieben jahrhunderten nachgemessen, und auf den neuesten bildern sind die penisse am größten. was als schön gilt, haben sich also immer leute ausgedacht. mal so rum, mal andersrum.',
    ],
    genau: [
      'das stück heißt „die wolken“ und ist von aristophanes. in den versen 1010 bis 1014 zählt eine figur auf, wie ein junger mann aussieht, der auf die alten sitten hört: glänzende brust, breite schultern, kleine zunge, großer hintern, kleiner penis. es ist eine komödie, und die figur schwärmt von früher. wie alle athener dachten, beweist das nicht.',
      'eine alte englische übersetzung machte aus dem kleinen penis lieber „little lewdness“, also wenig unanständigkeit. da war es wohl jemandem peinlich.',
      'griechische medizinhistoriker haben vasen und statuen durchgesehen. ihr ergebnis: das männliche schönheitsideal hatte einen penis von durchschnittlicher oder kleinerer größe. große und steife gehörten zu fruchtbarkeitsgöttern wie priapos und zu satyrn. die autoren halten es auch für möglich, dass das einfach eine übereinkunft war, um normale leute von diesen göttern zu unterscheiden.',
      'für die gemälde haben urologen 232 aktbilder aus dem 15. bis 21. jahrhundert gesammelt und 72 davon aussortiert, weil sie jugendliche oder erektionen zeigten. gemessen wurde der penis im verhältnis zu ohr oder nase. auf bildern aus dem 21. jahrhundert war er deutlich größer als auf älteren. die bilder kamen von kunstseiten im netz, eine zufällige auswahl ist das nicht.',
    ],
    zweiteLesart:
      'jede zeit hat ihr ideal und tut so, als wäre es ein naturgesetz. in der kunst galt ein mann mit kleinem penis mal als besonders gelungen, heute soll er sich schämen, und am körper hat sich dafür nichts geändert. den griechen glauben musst du deshalb auch nicht. ein ideal, an dem sich andere messen sollen, lässt immer wen draußen stehen.',
    sources: [
      {
        author: 'Aristophanes',
        title: 'Nubes (Die Wolken), griechischer Text, herausgegeben von F. W. Hall und W. M. Geldart',
        publication: 'Clarendon Press, Oxford',
        year: 1906,
      },
      {
        author: 'Rempelakos, Tsiamis & Poulakou-Rebelakou',
        title: 'Penile representations in ancient Greek art',
        publication: 'Archivos Españoles de Urología',
        year: 2013,
      },
      {
        author: 'Gül et al.',
        title: 'Depictions of penises in historical paintings reflect changing perceptions of the ideal penis size',
        publication: 'BJU International',
        year: 2023,
        n: 232,
        doi: '10.1111/bju.15926',
      },
    ],
    related: ['was-die-kamera-zeigt', 'frueher-und-heute', 'was-am-tresen-gemessen-wird'],
  },
  {
    // Piece 20 + 09. Der Größen-Dreh aus Piece 20 steht mit Gegenbefunden in `genau`.
    slug: 'wenn-es-mal-hakt',
    category: 'erektion',
    published: '2026-12-25',
    myth: 'ein richtiger mann kann immer.',
    teaser: 'was die anderen am tresen nicht erzählen, haben sie im fragebogen angekreuzt.',
    fact: 'ab und zu hakt es im bett bei den meisten. willkommen im club.',
    sourceShort: 'Christensen et al., Archives of Sexual Behavior, 2011, n=4.415 männer und frauen',
    seoTitle: 'erektion klappt nicht immer: wie normal ist das?',
    seoDescription:
      'ab und zu hakt es im bett bei den meisten männern. was eine große umfrage aus dänemark zeigt, was der kopf damit zu tun hat und wann ein termin sinn macht.',
    einordnungTitel: 'wer kann schon immer.',
    einordnung: [
      'am tresen kann jeder immer. im fragebogen sieht das anders aus: in einer großen umfrage aus dänemark hakte es bei rund zwei von drei männern ab und zu im bett. mal wird er nicht steif, mal geht es zu schnell, mal kommt man gar nicht.',
      'und dann gibt es noch den kommentator im kopf. der sitzt mit im bett und bewertet, wie dein penis gerade aussieht. männer, die sich darüber viele gedanken machen, haben auch öfter ärger mit der erektion. was zuerst da war, weiß keiner genau.',
      'ein schlapper abend ist ein schlapper abend. wenn er über monate nicht mehr richtig steif wird, geh damit in eine praxis. dahinter können auch herz, gefäße oder zucker stecken, und das willst du wissen.',
    ],
    genau: [
      'die dänische umfrage war teil einer landesweiten gesundheitsbefragung. ausgewertet wurden 4.415 menschen zwischen 16 und 95, die sex hatten. 68 prozent der männer berichteten von seltenen oder leichteren schwierigkeiten im letzten jahr. weitere 11 prozent hatten sie häufig und empfanden sie als problem, bei 5 prozent der männer ging es dabei um die erektion. in den 68 prozent steckt also mehr als nur die erektion.',
      'eine studie mit 858 männern hat gefragt, was beim sex im kopf passiert. wer sich sorgen um das aussehen seines penis machte, beobachtete sich beim sex mehr und berichtete öfter von problemen mit erektion und orgasmus. das ist ein zusammenhang aus einem fragebogen, eine ursache beweist er nicht.',
      'und die größe? in einer studie mit 689 männern hatten die, die sich für klein hielten, öfter erektionsprobleme. die gemessene länge spielte dort keine nennenswerte rolle. zwei andere studien haben anderes gefunden: dort war der langgezogene penis bei patienten mit erektionsproblemen im schnitt knapp zwei zentimeter kürzer als bei anderen männern. ob das eine zum anderen führt, sagt keine dieser studien.',
    ],
    zweiteLesart:
      'der spruch macht aus einem penis eine maschine. knopf drücken, läuft. und wenn er mal nicht läuft, denkt man gleich, man wäre der einzige. dabei hat der nebenmann am tresen vielleicht letzte woche genau das gleiche gedacht und auch nichts gesagt.',
    sources: [
      {
        author: 'Christensen et al.',
        title: 'Sexual Dysfunctions and Difficulties in Denmark: Prevalence and Associated Sociodemographic Factors',
        publication: 'Archives of Sexual Behavior',
        year: 2011,
        n: 4415,
        doi: '10.1007/s10508-010-9599-y',
      },
      {
        author: 'Wyatt & de Jong',
        title:
          'Anxiousness and Distractibility Strengthen Mediated Associations Between Men’s Penis Appearance Concerns, Spectatoring, and Sexual Difficulties: A Preregistered Study',
        publication: 'Archives of Sexual Behavior',
        year: 2020,
        n: 858,
        doi: '10.1007/s10508-020-01753-4',
      },
      {
        author: 'Sanches et al.',
        title: 'Does underestimated penile size impact erectile function in healthy men?',
        publication: 'International Journal of Impotence Research',
        year: 2018,
        n: 689,
        doi: '10.1038/s41443-018-0039-1',
      },
      {
        author: 'Kamel et al.',
        title: 'Comparing Penile Measurements in Normal and Erectile Dysfunction Subjects',
        publication: 'Journal of Sexual Medicine',
        year: 2009,
        n: 1027,
        doi: '10.1111/j.1743-6109.2009.01305.x',
      },
      {
        author: 'Awwad et al.',
        title: 'Penile measurements in normal adult Jordanians and in patients with erectile dysfunction',
        publication: 'International Journal of Impotence Research',
        year: 2005,
        n: 380,
        doi: '10.1038/sj.ijir.3901272',
      },
    ],
    related: ['was-guten-sex-macht', 'nach-dem-dritten-bier', 'was-der-andere-sagt'],
  },
  {
    // Piece 30
    slug: 'nach-dem-dritten-bier',
    category: 'alkohol',
    published: '2026-12-25',
    myth: 'nach ein paar bier läuft\'s im bett besser.',
    teaser: 'du wirst lockerer. dein penis leider auch.',
    fact: 'betrunken wird der penis eher etwas weniger steif. im labor war es nur ein bisschen.',
    sourceShort:
      'George et al., Experimental and Clinical Psychopharmacology, 2006 und George et al., American Journal of Men\'s Health, 2008, n=78',
    seoTitle: 'alkohol und erektion: was im labor passiert',
    seoDescription:
      'betrunken wird der penis eher etwas weniger steif. was versuche mit rund 0,8 promille zeigen, was über regelmäßiges trinken bekannt ist und was offen ist.',
    einordnungTitel: 'was das bier mit der erektion macht.',
    einordnung: [
      'das hat wirklich jemand getestet. männer haben im labor getrunken, dann gab es erotik zu sehen, und am penis saß ein messgerät. beruf forscher, muss man auch wollen.',
      'mit rund 0,8 promille wurde er bei denen, die sich richtig mühe geben sollten, weniger steif als bei den nüchternen. dabei haben sie sich nach eigener aussage sogar mehr angestrengt. der unterschied war aber klein.',
      'wenn\'s nach dem kneipenabend also mal schlapp bleibt, kann das einfach am bier liegen. schlaf drüber, trink ein wasser, und mach daraus kein urteil über dich.',
    ],
    genau: [
      'in einem versuch mit 78 heterosexuellen männern entschied das los, wer alkohol bekam und wer nicht. gemessen wurde, während der pegel von 0,8 promille wieder sank. wer sich erregen sollte und getrunken hatte, bekam weniger erektion als die nüchternen. kurios: betrunkene, die sich zurückhalten sollten, hatten mehr erektion als betrunkene, die sich mühe geben sollten. die forscher nennen die effekte bescheiden und sagen selbst, dass es keine einfache antwort gibt.',
      'in einem früheren versuch derselben gruppe war bei rund einem promille der höchste wert der erektion niedriger. im schnitt über die ganze messung und beim gefühl der erregung fand sich dort kein unterschied.',
      'auf dauer ist das bild unübersichtlich. eine auswertung von 46 studien fand bei menschen, die regelmäßig trinken, sogar etwas seltener erektionsprobleme. daraus folgt kein tipp: die studien zeigen nur, was zusammen vorkommt, und vielleicht trinkt einfach weniger, wer schon krank ist. in einer dänischen umfrage hatten männer mit mehr als 21 getränken in der woche öfter probleme beim sex.',
    ],
    zweiteLesart:
      'das bier soll ja oft was anderes erledigen: die aufregung vor dem moment, in dem die hose fällt. verstehen wir gut. vielleicht hilft es schon, wenn du weißt, dass die person gegenüber gerade vermutlich genauso aufgeregt ist.',
    sources: [
      {
        author: 'George et al.',
        title: 'Alcohol and erectile response: The effects of high dosage in the context of demands to maximize sexual arousal',
        publication: 'Experimental and Clinical Psychopharmacology',
        year: 2006,
        doi: '10.1037/1064-1297.14.4.461',
      },
      {
        author: 'George et al.',
        title: 'Later That Night: Descending Alcohol Intoxication and Men\'s Sexual Arousal',
        publication: 'American Journal of Men\'s Health',
        year: 2008,
        n: 78,
        doi: '10.1177/1557988307313549',
      },
      {
        author: 'Li et al.',
        title: 'A Meta-Analysis of Erectile Dysfunction and Alcohol Consumption',
        publication: 'Urologia Internationalis',
        year: 2021,
        n: 216461,
        doi: '10.1159/000508171',
      },
      {
        author: 'Christensen et al.',
        title: 'Associations of Unhealthy Lifestyle Factors with Sexual Inactivity and Sexual Dysfunctions in Denmark',
        publication: 'Journal of Sexual Medicine',
        year: 2011,
        n: 5552,
        doi: '10.1111/j.1743-6109.2011.02291.x',
      },
    ],
    related: ['wenn-es-mal-hakt', 'die-kippe-danach', 'was-guten-sex-macht'],
  },
  {
    // Piece 28. Die „1 cm je 10 kg“ aus dem Archiv sind nicht belegt und fehlen hier mit Absicht.
    slug: 'hinter-dem-bauch',
    category: 'bauch',
    published: '2026-12-25',
    myth: 'mit dem bauch schrumpft der penis.',
    teaser: 'es kommt drauf an, wo man das lineal anlegt.',
    fact: 'da schrumpft nichts. es liegt nur mehr davor.',
    sourceShort:
      'Habous et al., Journal of Sexual Medicine, 2015, n=778 und Nguyen et al., Journal of Sexual Medicine, 2025, n=290',
    seoTitle: 'bauch und penis: wird er wirklich kürzer?',
    seoDescription:
      'mit dem bauch schrumpft der penis nicht, es liegt nur mehr davor. was studien messen, wenn sie das lineal am knochen anlegen, und was noch offen ist.',
    einordnungTitel: 'wo das lineal anfängt.',
    einordnung: [
      'du guckst an dir runter und denkst: der war doch mal länger. was du siehst, stimmt sogar. über dem penis sitzt ein polster aus fett, und wenn das dicker wird, verschwindet ein stück vom schaft dahinter.',
      'ärzte haben bei 778 männern zweimal gemessen. einmal ab der haut: da kam bei schwereren männern im schnitt etwas weniger raus. einmal ab dem knochen, also mit weggedrücktem polster: da war der unterschied weg.',
      'der penis ist also noch da, er steht nur weiter hinten in der schlange. wenn du ihn kaum noch rausbekommst oder die haut dort wund wird, lass in einer urologischen praxis draufschauen. das kennen die.',
    ],
    genau: [
      'die 778 männer waren in saudi-arabien in urologischen praxen, gemessen wurde bei erektion nach einer spritze. ab der haut gab es einen schwachen zusammenhang mit dem gewicht: je schwerer, desto kürzer. ab dem knochen gab es keinen.',
      'eine studie aus vietnam mit 290 männern kommt zum gleichen schluss: übergewicht bei erwachsenen verändert vor allem, was man sieht. beide studien haben verschiedene männer verglichen und nicht dieselben vor und nach dem zunehmen. in einer türkischen studie mit 2.276 jungen männern hing der bmi mit der länge gar nicht zusammen.',
      'offen ist die kindheit. in der studie aus vietnam war der penis bei männern, die schon als kinder starkes übergewicht hatten, im schnitt kürzer. das kindergewicht wurde dort allerdings aus alten fotos geschätzt.',
      'ob beim abnehmen wieder mehr zu sehen ist, dazu haben wir keine gute messung gefunden. ein chirurg schreibt, dass nach sehr starkem abnehmen oft polster und haut bleiben. und die faustregel mit einem zentimeter je zehn kilo steht in keiner studie, die wir finden konnten.',
    ],
    zweiteLesart:
      'bauch und penis sind zwei stellen, über die man bei männern gern witze macht. wer beides mit sich rumträgt, kriegt es doppelt ab. dein bauch ist kein charakterfehler, und dein penis hat sich nicht vor dir versteckt, weil du was falsch gemacht hast.',
    sources: [
      {
        author: 'Habous et al.',
        title: 'Erect Penile Dimensions in a Cohort of 778 Middle Eastern Men: Establishment of a Nomogram',
        publication: 'Journal of Sexual Medicine',
        year: 2015,
        n: 778,
        doi: '10.1111/jsm.12894',
      },
      {
        author: 'Nguyen et al.',
        title:
          'Associations between obesity across the lifespan and adult penis dimensions: a retrospective observational study of Vietnamese men using 3D-modeled prepubertal BMI',
        publication: 'Journal of Sexual Medicine',
        year: 2025,
        n: 290,
        doi: '10.1093/jsxmed/qdaf184',
      },
      {
        author: 'Söylemez et al.',
        title: 'Relationship between penile size and somatometric parameters in 2276 healthy young men',
        publication: 'International Journal of Impotence Research',
        year: 2012,
        n: 2276,
        doi: '10.1038/ijir.2011.53',
      },
      {
        author: 'Alter',
        title: 'Pubic Contouring after Massive Weight Loss in Men and Women',
        publication: 'Plastic and Reconstructive Surgery',
        year: 2012,
        doi: '10.1097/PRS.0b013e318262f57d',
      },
    ],
    related: ['mit-den-jahren', 'koerper-als-bauplan', 'was-das-versprechen-haelt'],
  },
  {
    // Piece 23, nimmt den haltbaren Teil von Piece 25 (Sport) mit.
    slug: 'mit-den-jahren',
    category: 'alter',
    published: '2026-12-25',
    myth: 'im alter wird der penis immer kleiner.',
    teaser: 'mal kürzer, mal länger, mal gleich. die studien sind sich nicht einig.',
    fact: 'dass er mit den jahren immer kürzer wird, ist nicht belegt.',
    sourceShort:
      'Habous et al., Journal of Sexual Medicine, 2015, n=778 und Hussein et al., Arab Journal of Urology, 2017, n=223',
    seoTitle: 'wird der penis im alter kleiner? was studien zeigen',
    seoDescription:
      'dass der penis im alter immer kürzer wird, ist nicht belegt. was studien messen, was sich bei der erektion wirklich ändert und wann du zum arzt solltest.',
    einordnungTitel: 'was mit den jahren passiert.',
    einordnung: [
      'die haare werden weniger, die knie melden sich, und irgendwer sagt dann: untenrum schrumpft auch alles. beim penis geben die studien das so nicht her. in einer waren die älteren etwas kürzer, in einer anderen länger, in der nächsten gab es keinen unterschied.',
      'was sich eher ändert, ist die erektion. in einer großen europäischen studie berichtete knapp jeder dritte mann ab 40 von problemen damit, und mit dem alter wurden es mehr. steif sein ist also nicht mehr ganz so selbstverständlich wie früher. bewegung kann da ein bisschen helfen.',
      'eins solltest du aber wissen: wenn der penis auf einmal krumm wird, kürzer wirkt oder du einen knoten spürst, lass das in einer urologischen praxis anschauen. das kann eine krankheit sein, und die hat einen namen und eine behandlung.',
    ],
    genau: [
      'in saudi-arabien haben ärzte 778 männer zwischen 20 und 82 bei erektion gemessen. ältere waren etwas kürzer, der zusammenhang war aber schwach. in bagdad war es bei 223 männern umgekehrt: die gruppe zwischen 60 und 77 lag über allen jüngeren. auch in einer klinik in nigeria waren die über 50 im schnitt länger als die jüngeren. in einer studie aus jordanien machte es keinen unterschied, ob jemand über oder unter 40 war.',
      'alle diese studien vergleichen verschiedene männer zu einem zeitpunkt. dieselben männer über jahrzehnte zu messen, das hat unseres wissens noch niemand gemacht.',
      'bei der erektion ist es klarer. in acht europäischen städten wurden 3.369 männer zwischen 40 und 79 befragt. rund 30 prozent berichteten von erektionsproblemen, und die hingen eng mit alter und anderen krankheiten zusammen. von den betroffenen machte sich nur gut jeder dritte sorgen deswegen.',
      'elf studien mit losverfahren haben geprüft, ob ausdauersport hilft. im schnitt verbesserte sich die erektion um knapp drei punkte auf einer skala von 6 bis 30, bei stärkeren problemen etwas mehr. über die länge sagen diese studien nichts.',
      'es gibt gründe, aus denen ein penis wirklich kürzer wird. einer ist die peyronie-krankheit, bei der er sich verkrümmt. auch nach einer prostata-operation maßen ärzte nach zwei monaten im schnitt gut zwei millimeter weniger. nach sechs monaten war der unterschied insgesamt nicht mehr nachweisbar.',
    ],
    zweiteLesart:
      'übers alter wird bei männern gern so geredet, als liefe da eine uhr ab. mit 25 der held, mit 60 der witz. wir kennen keinen grund, warum man mit 60 weniger mann sein soll. und wer sagt eigentlich, dass guter sex so aussehen muss wie mit 25?',
    sources: [
      {
        author: 'Habous et al.',
        title: 'Erect Penile Dimensions in a Cohort of 778 Middle Eastern Men: Establishment of a Nomogram',
        publication: 'Journal of Sexual Medicine',
        year: 2015,
        n: 778,
        doi: '10.1111/jsm.12894',
      },
      {
        author: 'Hussein, Abid & Alnuaimi',
        title: 'Reference range of flaccid and stretched penile lengths of adult males in Baghdad: A cross-sectional study',
        publication: 'Arab Journal of Urology',
        year: 2017,
        n: 223,
        doi: '10.1016/j.aju.2017.01.001',
      },
      {
        author: 'Takure',
        title: 'Penile length of men attending urology outpatient clinic in Southwest Nigeria',
        publication: 'Pan African Medical Journal',
        year: 2021,
        n: 271,
        doi: '10.11604/pamj.2021.39.155.21733',
      },
      {
        author: 'Awwad et al.',
        title: 'Penile measurements in normal adult Jordanians and in patients with erectile dysfunction',
        publication: 'International Journal of Impotence Research',
        year: 2005,
        n: 380,
        doi: '10.1038/sj.ijir.3901272',
      },
      {
        author: 'Corona et al.',
        title:
          'Age-related changes in general and sexual health in middle-aged and older men: results from the European Male Ageing Study (EMAS)',
        publication: 'Journal of Sexual Medicine',
        year: 2010,
        n: 3369,
        doi: '10.1111/j.1743-6109.2009.01601.x',
      },
      {
        author: 'Khera, Bhattacharyya & Miller',
        title: 'Effect of aerobic exercise on erectile function: systematic review and meta-analysis of randomized controlled trials',
        publication: 'Journal of Sexual Medicine',
        year: 2023,
        doi: '10.1093/jsxmed/qdad130',
      },
      {
        author: 'Goldstein, Gelbard & Lipshultz',
        title:
          'Clinical Significance of Shortened Penile Length and Alterations in Penile Length Following Treatment for Peyronie\'s Disease',
        publication: 'Sexual Medicine Reviews',
        year: 2022,
        doi: '10.1016/j.sxmr.2021.12.005',
      },
      {
        author: 'Berookhim et al.',
        title: 'Prospective analysis of penile length changes after radical prostatectomy',
        publication: 'BJU International',
        year: 2014,
        n: 118,
        doi: '10.1111/bju.12443',
      },
    ],
    related: ['wenn-es-mal-hakt', 'hinter-dem-bauch', 'die-kippe-danach'],
  },
  {
    // Piece 29
    slug: 'die-kippe-danach',
    category: 'rauchen',
    published: '2026-12-25',
    myth: 'rauchen geht auf die lunge, nicht auf den penis.',
    teaser: 'der penis raucht mit. die gute nachricht kommt beim aufhören.',
    fact: 'raucher haben öfter probleme mit der erektion. aufhören kann helfen.',
    sourceShort:
      'Cao et al., PLoS ONE, 2013, 8 studien, n=28.586 und Pourmand et al., BJU International, 2004, n=281',
    seoTitle: 'rauchen und erektion: was studien zeigen',
    seoDescription:
      'raucher haben öfter probleme mit der erektion, und aufhören kann helfen. was studien dazu wirklich gemessen haben und wo sie dünn sind. ohne zeigefinger.',
    einordnungTitel: 'was die kippe mit der erektion macht.',
    einordnung: [
      'die kippe danach kennt jeder aus filmen. über die kippe davor redet keiner. dabei braucht eine erektion vor allem eins: blut, das gut durchkommt. und genau da macht rauchen gern ärger.',
      'wer raucht, bekommt öfter probleme damit, dass er steif wird. das heißt nicht, dass es dich trifft. es heißt nur, dass die chancen schlechter stehen.',
      'und jetzt die gute nachricht. von rauchern mit erektionsproblemen, die aufgehört haben, ging es nach einem jahr mindestens jedem vierten besser. bei denen, die weitergeraucht haben, keinem.',
    ],
    genau: [
      'eine auswertung hat acht studien mit 28.586 teilnehmern zusammengefasst. in den vier studien, die männer über jahre begleitet haben, lag die chance auf erektionsprobleme bei rauchern etwa um die hälfte höher als bei nichtrauchern. bei ehemaligen rauchern war sie auch noch erhöht, aber weniger. solche studien zeigen einen zusammenhang, beweisen können sie die ursache nicht.',
      'zum aufhören gibt es eine studie mit 281 rauchern, die alle erektionsprobleme hatten. 118 hörten auf, 163 rauchten weiter. nach einem jahr war es bei mindestens 25 prozent der aufhörer besser geworden, bei den anderen bei niemandem. bei älteren und bei stärkeren problemen half es weniger. wer aufhört und wer nicht, wurde nicht ausgelost.',
      'eine kleinere studie mit 65 rauchern hat im labor gemessen. bei den 20, die es geschafft hatten, war die erektion danach stärker als bei den 45 anderen. im fragebogen zum eigenen sexleben unterschieden sich die gruppen nicht. und bei 20 starken rauchern mit erektionsproblemen waren die werte für den blutfluss im penis schon ein bis zwei tage nach der letzten zigarette zum teil besser, gemessen per ultraschall.',
      'dass rauchen den penis kürzer macht, liest man auch oft. eine studie, die das sauber zeigt, haben wir nicht gefunden.',
    ],
    zweiteLesart:
      'du kennst die bilder auf der packung, da müssen wir nicht auch noch anfangen. rauch oder rauch nicht, das ist deine sache. wir finden nur, dass man es wissen darf. und wenn du eh gerade aufhören willst, hast du jetzt einen grund mehr, der nicht nach arztpraxis klingt.',
    sources: [
      {
        author: 'Cao et al.',
        title: 'Smoking and Risk of Erectile Dysfunction: Systematic Review of Observational Studies with Meta-Analysis',
        publication: 'PLoS ONE',
        year: 2013,
        n: 28586,
        doi: '10.1371/journal.pone.0060443',
      },
      {
        author: 'Pourmand et al.',
        title: 'Do cigarette smokers with erectile dysfunction benefit from stopping?: a prospective study',
        publication: 'BJU International',
        year: 2004,
        n: 281,
        doi: '10.1111/j.1464-410X.2004.05162.x',
      },
      {
        author: 'Harte & Meston',
        title: 'Association between smoking cessation and sexual health in men',
        publication: 'BJU International',
        year: 2012,
        n: 65,
        doi: '10.1111/j.1464-410X.2011.10503.x',
      },
      {
        author: 'Sighinolfi et al.',
        title: 'Immediate improvement in penile hemodynamics after cessation of smoking: previous results',
        publication: 'Urology',
        year: 2007,
        n: 20,
        doi: '10.1016/j.urology.2006.09.026',
      },
    ],
    related: ['wenn-es-mal-hakt', 'nach-dem-dritten-bier', 'mit-den-jahren'],
  },
  {
    // Piece 37. „Schwache Korrelation mit Zufriedenheit“ aus dem Archiv ist nicht belegt und fehlt hier.
    slug: 'was-unter-maennern-zaehlt',
    category: 'schwul',
    published: '2026-12-25',
    myth: 'unter schwulen zählt nur die größe.',
    teaser: 'druck gibt es da reichlich. wer seinen penis groß fand, hatte trotzdem nicht mehr sexpartner.',
    fact: 'wer seinen penis groß fand, hatte laut einer umfrage nicht mehr sexpartner.',
    sourceShort: 'Grov, Parsons & Bimbi, Archives of Sexual Behavior, 2010, n=1.065',
    seoTitle: 'schwule männer und penisgröße: was dran ist',
    seoDescription:
      'zählt unter schwulen nur die größe? in einer umfrage hatten männer, die ihren penis groß fanden, nicht mehr sexpartner. den druck gibt es trotzdem, und er tut weh.',
    einordnungTitel: 'was in der umfrage stand.',
    einordnung: [
      'in manchen profilen steht die länge noch vor dem namen. da kann man schon denken, ohne großen penis brauchst du gar nicht erst aufzutauchen.',
      'in new york wurden mal über tausend männer gefragt, die sex mit männern haben. wer seinen penis überdurchschnittlich fand, hatte nicht mehr sexpartner als die anderen.',
      'egal war die größe trotzdem nicht. den männern, die sich klein fanden, ging es im schnitt schlechter, und sie waren mit ihrem leben als schwuler oder bisexueller mann weniger zufrieden. das reden wir nicht klein. es zeigt, wie schwer so ein ideal wiegt.',
    ],
    genau: [
      'gefragt wurden 1.065 männer auf großen schwulen und lesbischen veranstaltungen in new york. rund 7 prozent fanden ihren penis unterdurchschnittlich, 54 prozent durchschnittlich, 36 prozent überdurchschnittlich. gemessen wurde nicht. für alle schwulen und bisexuellen männer steht die umfrage nicht.',
      'bei der zahl der sexpartner ging es um die letzten 90 tage und um partner außerhalb einer festen beziehung. mit der größe hing sie nicht zusammen.',
      'zusammenhänge gab es woanders. männer, die sich klein fanden, waren öfter lieber passiv, männer, die sich groß fanden, öfter aktiv. ob das an vorlieben liegt oder an erwartungen, lässt die studie offen. herpes und feigwarzen hatten im letzten jahr öfter die, die sich groß fanden. das waren aber wenige fälle, und übers ganze leben gab es keinen unterschied.',
      'von den männern, die sich klein fanden, wünschten sich 79 prozent mehr. bei denen, die sich durchschnittlich fanden, waren es knapp 41 prozent. was die männer an anderen anziehend finden, wurde nicht gefragt. dass die größe da für niemanden zählt, können wir also nicht sagen.',
    ],
    zweiteLesart:
      'wer schwul ist, hat oft schon mal gehört, er wäre falsch. dann kommst du endlich da an, wo du richtig bist, und da liegt auch wieder ein lineal. das ist bitter. bei uns ist platz, egal mit wem du ins bett gehst und wie groß dein penis dabei ist.',
    sources: [
      {
        author: 'Grov, Parsons & Bimbi',
        title: 'The Association Between Penis Size and Sexual Health Among Men Who Have Sex with Men',
        publication: 'Archives of Sexual Behavior',
        year: 2010,
        n: 1065,
        doi: '10.1007/s10508-008-9439-5',
      },
    ],
    related: ['was-der-andere-sagt', 'was-guten-sex-macht', 'was-am-tresen-gemessen-wird'],
  },
  {
    // Piece 43. Das Archiv behauptet, es gebe keine Vergleichsdaten. Das stimmt nicht.
    slug: 'frueher-und-heute',
    category: 'früher',
    published: '2026-12-25',
    myth: 'von dem ganzen plastik werden unsere penisse kleiner.',
    teaser: 'plastik steckt überall, auch da. beim schrumpfen wird es kompliziert.',
    fact: 'bei erwachsenen zeigen messungen kein schrumpfen. bei jungs ist die frage offen.',
    sourceShort:
      'Belladelli et al., World Journal of Men\'s Health, 2023, n=55.761 und Negri et al., BJU International, 2026, n=31.915 jungen',
    seoTitle: 'werden penisse kleiner? was messungen zeigen',
    seoDescription:
      'macht plastik unsere penisse kleiner? bei erwachsenen zeigen messungen kein schrumpfen, bei jungs ist es offen. was studien dazu wissen und was noch nicht.',
    einordnungTitel: 'was über die jahre passiert ist.',
    einordnung: [
      'die geschichte macht immer mal wieder die runde: chemie im wasser, plastik im blut, und bald ist vom penis nichts mehr übrig. klingt nach stammtisch, ist aber eine echte frage.',
      'bei erwachsenen männern sieht man davon bisher nichts. eine große auswertung fand über rund 30 jahre bei steifen penissen sogar mehr länge, schlaff und langgezogen blieb alles beim alten. so richtig erklären können das die forscher selbst nicht.',
      'bei kleinen jungs sieht es anders aus. da deuten neuere messungen auf kürzere penisse hin, und manche schadstoffe stehen im verdacht. sicher ist das nicht. quatsch ist es aber auch nicht.',
    ],
    genau: [
      'für die auswertung von 2023 kamen 75 studien aus den jahren 1942 bis 2021 mit 55.761 männern zusammen. die länge bei erektion nahm über 29 jahre rechnerisch um 24 prozent zu. schlaff und gestreckt fand sich kein trend. die autoren spekulieren, dass die pubertät heute früher anfängt. ein teil könnte auch daran liegen, wie und bei wem gemessen wurde, auch wenn die autoren das für unwahrscheinlich halten.',
      'zum teil dieselben forscher haben 2026 messungen von 31.915 jungen vor der pubertät ausgewertet. die gestreckte länge war in den 2020er jahren je nach alter 16 bis 26 prozent kürzer als in den 2000ern. sie sprechen vorsichtig von einem möglichen rückgang. warum das so ist und ob es bis ins erwachsenenalter bleibt, zeigt die auswertung nicht.',
      'zu schadstoffen gibt es einzelne studien. in einer gegend in norditalien, die stark mit sogenannten ewigkeitschemikalien verschmutzt ist, hatten junge männer mit mehr davon im blut im schnitt kürzere penisse. in mexiko hing bei 73 neugeborenen mehr weichmacher in der schwangerschaft mit einem etwas kürzeren penis zusammen. beides zeigt einen zusammenhang, die ursache ist damit nicht bewiesen.',
      'mikroplastik wurde im penis tatsächlich gefunden, in 80 prozent der gewebeproben von sechs operierten männern. was es dort anrichtet, wurde nicht untersucht.',
    ],
    zweiteLesart:
      'mit der angst ums schrumpfen kriegt man jeden zum klicken. dabei wäre dreck im wasser auch dann ein problem, wenn alle penisse gleich lang blieben. und falls sie wirklich mal kürzer werden: ein mann mit kürzerem penis ist kein umweltschaden.',
    sources: [
      {
        author: 'Belladelli et al.',
        title: 'Worldwide Temporal Trends in Penile Length: A Systematic Review and Meta-Analysis',
        publication: 'World Journal of Men\'s Health',
        year: 2023,
        n: 55761,
        doi: '10.5534/wjmh.220203',
      },
      {
        author: 'Negri et al.',
        title: 'Paediatric penile length: a systematic review and meta-analysis',
        publication: 'BJU International',
        year: 2026,
        n: 31915,
        doi: '10.1111/bju.70356',
      },
      {
        author: 'Di Nisio et al.',
        title:
          'Endocrine Disruption of Androgenic Activity by Perfluoroalkyl Substances: Clinical and Experimental Evidence',
        publication: 'Journal of Clinical Endocrinology & Metabolism',
        year: 2019,
        n: 383,
        doi: '10.1210/jc.2018-01855',
      },
      {
        author: 'Bustamante-Montes et al.',
        title:
          'Prenatal exposure to phthalates is associated with decreased anogenital distance and penile size in male newborns',
        publication: 'Journal of Developmental Origins of Health and Disease',
        year: 2013,
        n: 73,
        doi: '10.1017/S2040174413000172',
      },
      {
        author: 'Codrington et al.',
        title: 'Detection of microplastics in the human penis',
        publication: 'International Journal of Impotence Research',
        year: 2025,
        n: 6,
        doi: '10.1038/s41443-024-00930-6',
      },
    ],
    related: ['was-im-museum-steht', 'was-herkunft-nicht-ist', 'was-das-versprechen-haelt'],
  },
  {
    // Piece 21, neu gedreht: statt Hilfesuch-Zahlen das, was ein Gespräch beim Arzt bewirkt hat.
    slug: 'was-reden-bringt',
    category: 'reden',
    published: '2026-12-25',
    myth: 'drüber reden macht ihn auch nicht größer.',
    teaser: 'stimmt. aber für viele war danach was anderes kleiner.',
    fact: 'nach einem gespräch beim arzt wollten 241 von 250 männern keine operation.',
    sourceShort:
      'Ghanem et al., Journal of Sexual Medicine, 2007, n=250 und Marra et al., Sexual Medicine Reviews, 2020, 17 studien',
    seoTitle: 'penis zu klein? was ein gespräch beim arzt bringt',
    seoDescription:
      'drüber reden macht den penis nicht größer. trotzdem wollten nach einem gespräch beim arzt 241 von 250 männern keine operation. was man darüber weiß.',
    einordnungTitel: 'was so ein gespräch kann.',
    einordnung: [
      'da ist was dran. vom reden wächst nichts. deshalb sagen viele lieber gar nichts und schleppen das thema jahrelang alleine rum.',
      'in kairo kamen 250 männer in eine klinik, weil sie ihren penis zu klein fanden. die ärzte haben mit ihnen gesprochen und erklärt, was sache ist. operieren lassen wollten sich danach noch neun, obwohl es umsonst gewesen wäre.',
      'zwei von den neun hatten wirklich einen sehr kleinen penis. ein gespräch redet so was nicht weg, und das soll es auch nicht. wenn dich das thema nicht loslässt, ist eine urologische praxis ein guter ort dafür. die haben schon mehr penisse gesehen als du ausreden hast.',
    ],
    genau: [
      'die klinik hatte für das gespräch einen festen ablauf. von den neun männern, die danach weiter eine operation wollten, hatten zwei einen mikropenis, zwei einen verdeckten penis und fünf eine übliche größe.',
      'eine vergleichsgruppe ohne gespräch gab es nicht. gezählt wurde, wer operiert werden wollte. ob es den anderen danach besser ging, steht nicht in der zusammenfassung, und den ganzen text konnten wir nicht lesen. es war auch nur eine klinik.',
      'eine übersicht von 2020 über 17 studien kommt zum gleichen schluss. wo beraten wurde, verstanden die meisten männer, dass ihr penis eine übliche größe hatte, und wollten keine weitere behandlung. die autoren nennen die studien insgesamt schwach und empfehlen das gespräch trotzdem immer. männer mit körperlichen befunden waren dort nicht dabei.',
      'ob es genauso hilft, mit freunden drüber zu reden, hat in diesen studien niemand untersucht.',
    ],
    zweiteLesart:
      'über knie reden männer stundenlang, über den rücken auch. beim penis wird\'s still, oder es kommt ein witz. und wenn alle still sind, denkt jeder, er wäre der einzige. genau deshalb gibt\'s diesen laden hier. ja, wir reden darüber. und?',
    sources: [
      {
        author: 'Ghanem et al.',
        title: 'Structured management and counseling for patients with a complaint of a small penis',
        publication: 'Journal of Sexual Medicine',
        year: 2007,
        n: 250,
        doi: '10.1111/j.1743-6109.2007.00463.x',
      },
      {
        author: 'Marra et al.',
        title:
          'Systematic Review of Surgical and Nonsurgical Interventions in Normal Men Complaining of Small Penis Size',
        publication: 'Sexual Medicine Reviews',
        year: 2020,
        n: 1192,
        doi: '10.1016/j.sxmr.2019.01.004',
      },
    ],
    related: ['was-das-versprechen-haelt', 'was-guten-sex-macht', 'was-am-tresen-gemessen-wird'],
  },
] as const;

const COUNT_WORDS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];

/** Anzahl der Mythen als Wort („sieben“), für Titel und Links, die mitwachsen. */
export const MYTH_COUNT_WORD = COUNT_WORDS[MYTHS.length] ?? String(MYTHS.length);

/** Liefert einen Mythos by Slug, oder undefined wenn unbekannt. */
export function getMythBySlug(slug: string): MythDetail | undefined {
  return MYTHS.find((m) => m.slug === slug);
}

/** Liefert die verwandten Mythen-Objekte für einen Slug (filtert weg, was nicht existiert). */
export function getRelatedMyths(slug: string): MythDetail[] {
  const myth = getMythBySlug(slug);
  if (!myth) return [];
  return myth.related
    .map((relSlug) => getMythBySlug(relSlug))
    .filter((m): m is MythDetail => m !== undefined);
}

/** Alle Slugs für generateStaticParams. */
export function getAllMythSlugs(): string[] {
  return MYTHS.map((m) => m.slug);
}
