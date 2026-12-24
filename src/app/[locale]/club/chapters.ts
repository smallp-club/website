import type { FourPosters } from '@/components/v2/Wall3d/types';

/** Kapitel 01 bis 04 von /club. Sie hängen als Plakate in der Unterführung. */
export const CHAPTERS: FourPosters = [
  {
    nr: '01',
    eyebrow: 'wie es anfing',
    title: 'drei freunde, ein abend.',
    text: [
      'kethe saß mit zwei freunden zusammen. irgendwann ging es um den eigenen körper, um die größe und um das schweigen darüber.',
      'keiner hatte das vorher laut gesagt. alle drei kannten das gefühl seit der schule: umkleide, schwimmbad, später das erste mal mit jemandem.',
    ],
    tone: 'paper',
    img: {
      src: '/imagery/plakat/club-tisch.webp',
      alt: 'drei männer am küchentisch, einer schenkt kaffee nach, zwischen den tassen liegt ein bogen sticker.',
    },
  },
  {
    nr: '02',
    eyebrow: 'was wir wollen',
    title: 'den druck rausnehmen.',
    text: [
      'männer messen sich, ohne dass jemand fragt. im kopf, im vergleich mit dem nachbarn in der dusche, im bildschirm.',
      'wir stellen fakten daneben, mit autor, jahr und stichprobe. die fakten sind rückendeckung. die haltung kommt vorher: du musst hier nichts beweisen.',
    ],
    tone: 'act',
  },
  {
    nr: '03',
    eyebrow: 'was wir nicht sind',
    title: 'keine therapie, keine methode.',
    text: [
      'wir sind keine praxis und keine selbsthilfegruppe. wer eine pille sucht, eine übung oder ein versprechen in zentimetern, findet hier nichts davon.',
      'wir korrigieren auch niemanden. wer hier liest, hat vorher nichts falsch gemacht. er hat die zahlen nur nie gesehen.',
    ],
    tone: 'old',
  },
  {
    nr: '04',
    eyebrow: 'wer dahinter steht',
    title: 'kethe. ruhrgebiet. bisher allein.',
    text: [
      'kethe theermann ist designer und hat small p club angefangen. er schreibt die texte, baut die seite und liest jeden eingereichten bericht selbst.',
      'wer dazukommt, steht hier mit vornamen und einem satz. bis dahin ist das ein ein-mann-club mit offener tür.',
    ],
    tone: 'paper',
    img: {
      src: '/imagery/plakat/club-schreibtisch.webp',
      alt: 'ein mann am schreibtisch, von hinten über die schulter, er streicht in einem ausgedruckten text einen satz durch.',
    },
  },
];
