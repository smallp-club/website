import type { FourPosters } from '@/components/v2/Wall3d/types';
import { BINDEGLIED, MACHER, STAMMGLIED } from '@/content/macher';

/** Kapitel 01 bis 04 von /club. Sie hängen als Plakate in der Unterführung. */
export const CHAPTERS: FourPosters = [
  {
    nr: '01',
    eyebrow: 'wie es anfing',
    title: 'drei freunde, ein abend.',
    text: [
      `die drei freunde heißen hier ${MACHER}, ${BINDEGLIED} und ${STAMMGLIED}. an dem abend saßen sie zusammen, und irgendwann ging es um penisse, um die größe und darum, dass nie einer drüber redet.`,
      'keiner hatte das vorher laut gesagt. alle drei kannten das gefühl seit der schule: umkleide, schwimmbad, später das erste mal mit jemandem.',
    ],
    tone: 'paper',
    img: {
      src: '/imagery/plakat/kuechentisch.webp',
      alt: 'drei männer nach dem essen am küchentisch, einer erzählt, einer schenkt wasser nach. neben der pizza liegt eine türkise serviette.',
    },
  },
  {
    nr: '02',
    eyebrow: 'was wir wollen',
    title: 'den druck rausnehmen.',
    text: [
      'männer messen sich, ohne dass jemand fragt. im kopf, unter der dusche neben dem nachbarn, vor dem bildschirm.',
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
    title: 'drei glieder. ein club.',
    text: [
      `${MACHER} ist designer im ruhrgebiet, schreibt die texte, baut die seite und liest jeden eingereichten bericht selbst. ${BINDEGLIED} und ${STAMMGLIED} helfen mit.`,
      'das sind clubnamen, so einen bekommt hier jeder. die tür steht offen.',
    ],
    tone: 'paper',
    img: {
      src: '/imagery/plakat/schreibtisch.webp',
      alt: 'ein mann am hellen schreibtisch, zu sehen sind nur seine arme. er streicht in einem ausgedruckten text einen satz durch.',
    },
  },
];
