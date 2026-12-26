import * as THREE from 'three';
import { FARBE, mesh, drehen, druck, metall } from '../bau';
import { nadel } from '../nadel';

/** Gemalt wird in CSS-Pixeln am Rechner, so sind Schriftgrößen sofort lesbar. Ein Meter sind 380 davon. */
const M = 380;
/** So viele Bildpunkte bekommt ein gemalter CSS-Pixel. */
const FEIN = 3;

type G = CanvasRenderingContext2D;
type Halter = 'nadel' | 'zwei' | 'zwecke' | 'klebe' | 'selbst';

interface Zettel {
  w: number;
  h: number;
  halt: Halter;
  /** Abstand der Nadel vom oberen Rand, wenn sie sonst in der Schrift steckte. */
  oben?: number;
  /** Farbe der Nadel. */
  pin?: number;
  /** Wie sich das Papier von der Wand löst. */
  form: 'unten' | 'rolle' | 'ecke' | 'flach';
  /** Gerissene Kanten, Löcher und runde Formen: Was nicht bemalt ist, gibt es nicht. */
  aus?: boolean;
  rund?: boolean;
  /** Folie statt Papier: glänzt und klebt von selbst. */
  folie?: boolean;
  male(g: G, w: number, h: number): void;
}

/** Kleiner Zufall mit Gedächtnis: Derselbe Zettel sieht immer gleich aus. */
const wuerfel = (s: number) => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};

const TINTE = '#23407c';
const FILZ = '#1b1b1b';
const ROT = '#c4402c';
const WEISS = '#fbfaf5';

/**
 * Die Zettel im Hausflur. Jeder ist ein eigenes Ding mit eigener Größe, eigenem Papier und
 * eigener Befestigung. Es sind mehr, als an die Wand passen: So hängt nie einer doppelt.
 */
function sorten(druckSchrift: string, hand: string): Zettel[] {
  const r = wuerfel(4711);

  /** Papier mit Fasern und einem Hauch Alterung zum Rand. */
  const papier = (g: G, w: number, h: number, farbe: string, form?: () => void) => {
    g.save();
    if (form) {
      g.beginPath();
      form();
      g.clip();
    }
    g.fillStyle = farbe;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 26; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(70,50,30,.055)';
      g.fillRect(r() * w, r() * h, 0.4 + r() * 1.6, 0.4);
    }
    const rand = g.createLinearGradient(0, 0, w, h);
    rand.addColorStop(0, 'rgba(255,255,255,.1)');
    rand.addColorStop(1, 'rgba(90,60,30,.1)');
    g.fillStyle = rand;
    g.fillRect(0, 0, w, h);
    g.restore();
  };
  /** War einmal gefaltet: eine helle und eine dunkle Seite am Knick. */
  const knick = (g: G, x0: number, y0: number, x1: number, y1: number) => {
    for (const [d, f] of [
      [0, 'rgba(60,45,30,.16)'],
      [0.8, 'rgba(255,255,255,.5)'],
    ] as const) {
      g.strokeStyle = f;
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x0 + d, y0 + d);
      g.lineTo(x1 + d, y1 + d);
      g.stroke();
    }
  };
  /** Größte Schrift bis `gr`, mit der alle Zeilen rechts noch Luft zum Rand haben. */
  const passend = (g: G, zeilen: string[], gr: number, breite: number, stil: string) => {
    g.font = stil.replace('$', String(gr));
    const weit = Math.max(...zeilen.map((z) => g.measureText(z).width));
    return Math.min(gr, (gr * breite) / weit);
  };
  /** Breite des Zettels, auf den gerade gemalt wird. */
  const breit = (g: G) => g.canvas.width / FEIN;
  /** Von Hand geschrieben: Jede Zeile tanzt ein wenig. */
  const schreib = (
    g: G,
    zeilen: string[],
    x: number,
    y: number,
    gr: number,
    farbe = TINTE,
    abstand = 0.86,
    schief = -0.02,
    luft = 11,
  ) => {
    gr = passend(g, zeilen, gr, breit(g) - x - luft, `600 $px ${hand}`);
    g.fillStyle = farbe;
    zeilen.forEach((z, i) => {
      g.save();
      g.translate(x + (r() - 0.4) * 3, y + i * gr * abstand);
      g.rotate(schief + (r() - 0.5) * 0.035);
      g.font = `600 ${gr}px ${hand}`;
      g.fillText(z, 0, 0);
      g.restore();
    });
  };
  const setz = (
    g: G,
    text: string,
    x: number,
    y: number,
    gr: number,
    farbe = FILZ,
    mitte = false,
    dick = 700,
  ) => {
    const platz = mitte ? breit(g) - 14 : breit(g) - x - 8;
    gr = passend(g, [text], gr, platz, `${dick} $px ${druckSchrift}`);
    g.fillStyle = farbe;
    g.font = `${dick} ${gr}px ${druckSchrift}`;
    g.textAlign = mitte ? 'center' : 'left';
    g.fillText(text, x, y);
    g.textAlign = 'left';
  };
  const linie = (g: G, x0: number, y0: number, x1: number, y1: number, f: string, b = 0.7) => {
    g.strokeStyle = f;
    g.lineWidth = b;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  /** Mit dem Stift durchgestrichen, nie ganz gerade. */
  const streich = (g: G, x: number, y: number, w: number) => {
    g.strokeStyle = TINTE;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x - 2, y + 1.5);
    g.quadraticCurveTo(x + w / 2, y - 3, x + w + 3, y - 0.5);
    g.stroke();
  };
  /** Abgerissene Kante von (x0, y) nach (x1, y). */
  const riss = (g: G, x0: number, x1: number, y: number, tief = 2.4) => {
    const n = Math.max(4, Math.round(Math.abs(x1 - x0) / 2.6));
    for (let i = 1; i <= n; i++) g.lineTo(x0 + ((x1 - x0) * i) / n, y + (r() - 0.5) * tief);
  };
  /** Haftnotiz: oben, wo der Kleber sitzt, eine Spur dunkler. */
  const haft = (farbe: string) => (g: G, w: number, h: number) => {
    papier(g, w, h, farbe);
    const v = g.createLinearGradient(0, 0, 0, h * 0.24);
    v.addColorStop(0, 'rgba(80,50,10,.13)');
    v.addColorStop(1, 'rgba(80,50,10,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h * 0.24);
  };
  const jetzt = new Date();

  return [
    {
      // Der hängt immer zuerst, siehe `kork.ts`.
      w: 202,
      h: 110,
      halt: 'selbst',
      form: 'flach',
      aus: true,
      folie: true,
      male(g, w, h) {
        const feld = (rand: number, rund: number, farbe: string) => {
          g.fillStyle = farbe;
          g.beginPath();
          g.roundRect(rand, rand, w - rand * 2, h - rand * 2, rund);
          g.fill();
        };
        feld(0.5, 11, '#fdfcf8');
        feld(4.5, 7.5, '#f5c83c');
        setz(g, 'schön hier,', 18, 39, 26);
        setz(g, 'aber waren sie schon mal', 18, 58.5, 12.8, FILZ, false, 600);
        setz(g, 'im ruhrgebiet?', 18, 87, 22);
      },
    },
    {
      w: 100,
      h: 98,
      halt: 'nadel',
      pin: FARBE.petrol,
      form: 'unten',
      male(g, w, h) {
        haft('#f8de72')(g, w, h);
        schreib(g, ['impressum', 'gelesen.', 'freiwillig.'], 12, 44, 23);
      },
    },
    {
      w: 118,
      h: 156,
      halt: 'klebe',
      form: 'unten',
      aus: true,
      male(g, w, h) {
        const s = w / 7;
        const oben = h - 48;
        const weg = [1, 4];
        papier(g, w, h, WEISS, () => {
          g.moveTo(0, 0);
          g.lineTo(w, 0);
          g.lineTo(w, h);
          for (let i = 6; i >= 0; i--) {
            const [a, b] = [(i + 1) * s, i * s];
            if (weg.includes(i)) {
              g.lineTo(a, oben + 3);
              riss(g, a, b, oben + 3, 4);
            } else {
              g.lineTo(a - 0.5, h);
              g.lineTo(b + 0.5, h);
            }
            g.lineTo(b, oben + 2);
          }
          g.lineTo(0, 0);
        });
        setz(g, 'suche nichts.', 10, 40, 14.6);
        setz(g, 'biete nichts.', 10, 57, 14.6);
        setz(g, 'schönen tag', 10, 79, 12.4, '#444', false, 500);
        setz(g, 'noch.', 10, 93, 12.4, '#444', false, 500);
        for (let i = 0; i < 7; i++) {
          if (weg.includes(i)) continue;
          linie(g, i * s, oben, i * s, h, 'rgba(0,0,0,.28)', 0.6);
          g.save();
          g.translate(i * s + s / 2 + 2.6, h - 4);
          g.rotate(-Math.PI / 2);
          setz(g, 'ebenso', 0, 0, 11.4, FILZ, false, 600);
          g.restore();
        }
        linie(g, 0, oben, w, oben, 'rgba(0,0,0,.28)', 0.6);
      },
    },
    {
      w: 84,
      h: 162,
      halt: 'nadel',
      pin: FARBE.koralle,
      form: 'rolle',
      aus: true,
      male(g, w, h) {
        papier(g, w, h, '#fdfdfb', () => {
          g.moveTo(0, 2);
          for (let x = 0; x <= w; x += 3) g.lineTo(x, x % 6 ? 0.5 : 3);
          g.lineTo(w, h - 2);
          for (let x = w; x >= 0; x -= 3) g.lineTo(x, x % 6 ? h - 3 : h - 0.5);
        });
        setz(g, 'small p club', w / 2, 36, 11, FILZ, true);
        const zeile = (l: string, p: string, y: number, d = 500) => {
          setz(g, l, 6, y, 9.8, FILZ, false, d);
          g.textAlign = 'right';
          g.fillText(p, w - 6, y);
          g.textAlign = 'left';
        };
        g.setLineDash([2, 2]);
        linie(g, 6, 44, w - 6, 44, '#777');
        zeile('vergleich', '0,00', 60);
        linie(g, 6, 69, w - 6, 69, '#777');
        g.setLineDash([]);
        zeile('summe', '0,00', 84, 700);
        setz(g, 'danke,', w / 2, 108, 11.6, FILZ, true);
        setz(g, 'stimmt so.', w / 2, 122, 11.6, FILZ, true);
        for (let x = 12; x < w - 12; ) {
          const b = 0.6 + r() * 1.7;
          g.fillStyle = '#222';
          g.fillRect(x, 136, b, 14);
          x += b + 0.7 + r() * 1.6;
        }
      },
    },
    {
      w: 92,
      h: 124,
      halt: 'zwecke',
      oben: 11,
      form: 'ecke',
      aus: true,
      male(g, w, h) {
        papier(g, w, h, WEISS, () => {
          g.moveTo(0, 3);
          riss(g, 0, w, 3, 4);
          g.lineTo(w, h);
          g.lineTo(0, h);
        });
        g.save();
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = ROT;
        g.fillRect(0, 0, w, 37);
        g.restore();
        setz(
          g,
          jetzt.toLocaleDateString('de-DE', { month: 'long' }).toLowerCase(),
          w / 2,
          30,
          11,
          '#fff',
          true,
        );
        setz(g, String(jetzt.getDate()), w / 2, 83, 50, FILZ, true);
        setz(g, 'heute:', w / 2, 99, 11, ROT, true);
        setz(g, 'nichts beweisen.', w / 2, 113, 11, FILZ, true);
      },
    },
    {
      w: 116,
      h: 90,
      halt: 'nadel',
      pin: FARBE.mint,
      form: 'ecke',
      male(g, w, h) {
        haft('#f6b09a')(g, w, h);
        schreib(g, ['hier war', 'noch platz.'], 14, 46, 27, FILZ, 0.86, -0.02, 17);
      },
    },
    {
      w: 102,
      h: 142,
      halt: 'nadel',
      pin: FARBE.gelb,
      form: 'unten',
      aus: true,
      male(g, w, h) {
        // Aus dem Spiralblock gerissen: Oben fehlen die Löcher samt Rand.
        papier(g, w, h, '#fbfbf6', () => {
          g.moveTo(0, 6);
          for (let x = 3; x < w - 3; x += 8) {
            g.lineTo(x, 5 + r() * 1.5);
            g.lineTo(x + 1.4, 10);
            g.lineTo(x + 4.6, 10);
            g.lineTo(x + 5.4, 3 + r() * 2);
          }
          g.lineTo(w, 6);
          g.lineTo(w, h);
          g.lineTo(0, h);
        });
        g.save();
        g.globalCompositeOperation = 'source-atop';
        for (let x = 5; x < w; x += 8) linie(g, x, 0, x, h, 'rgba(70,120,170,.26)', 0.5);
        for (let y = 5; y < h; y += 8) linie(g, 0, y, w, y, 'rgba(70,120,170,.26)', 0.5);
        g.restore();
        schreib(g, ['milch', 'brot', 'kekse', 'mehr ruhe'], 16, 54, 24, TINTE, 0.92);
        streich(g, 15, 49, 40);
        streich(g, 15, 70, 34);
      },
    },
    {
      w: 146,
      h: 98,
      halt: 'zwei',
      pin: FARBE.weiss,
      form: 'flach',
      male(g, w, h) {
        // Postkarte: Himmel, Berge, Meer, weißer Rand.
        papier(g, w, h, '#fdfaf0');
        g.save();
        g.beginPath();
        g.rect(6, 6, w - 12, h - 12);
        g.clip();
        const himmel = g.createLinearGradient(0, 6, 0, 62);
        himmel.addColorStop(0, '#f2c14e');
        himmel.addColorStop(1, '#f6b09a');
        g.fillStyle = himmel;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fdfaf0';
        g.beginPath();
        g.arc(108, 36, 11, 0, 7);
        g.fill();
        const berg = (f: string, p: number[]) => {
          g.fillStyle = f;
          g.beginPath();
          g.moveTo(0, h);
          for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
          g.lineTo(w, h);
          g.fill();
        };
        berg('#2f7d78', [0, 52, 26, 32, 44, 48, 66, 28, 96, 58, 122, 46, 146, 56]);
        berg('#1d5556', [0, 62, 34, 50, 60, 64, 100, 56, 146, 66]);
        g.fillStyle = '#7bdcb5';
        g.fillRect(0, 66, w, h);
        for (let i = 0; i < 12; i++) {
          const x = r() * w;
          const y = 69 + r() * 20;
          linie(g, x, y, x + 6 + r() * 12, y, 'rgba(255,255,255,.55)', 0.8);
        }
        g.restore();
        setz(g, 'schöne grüße.', 13, 77, 14, '#0f2b26');
        setz(g, 'hier misst auch keiner.', 13, 88.5, 10.8, '#0f2b26');
      },
    },
    {
      w: 124,
      h: 138,
      halt: 'klebe',
      form: 'unten',
      male(g, w, h) {
        papier(g, w, h, WEISS);
        knick(g, 0, h / 2, w, h / 2 + 1);
        setz(g, 'putzplan', 11, 33, 17);
        setz(g, 'treppe', 11, 47, 11.6, '#444', false, 500);
        const y0 = 54;
        ['mo', 'mi', 'fr'].forEach((t, i) => {
          const y = y0 + i * 24;
          linie(g, 10, y, w - 10, y, 'rgba(0,0,0,.45)');
          setz(g, t, 14, y + 16, 11.5);
        });
        linie(g, 10, y0 + 72, w - 10, y0 + 72, 'rgba(0,0,0,.45)');
        for (const x of [10, 36, w - 10]) linie(g, x, y0, x, y0 + 72, 'rgba(0,0,0,.45)');
        ['bindeglied', 'stammglied', 'mal sehen'].forEach((z, i) =>
          schreib(g, [z], 42, y0 + 17 + i * 24, 18, TINTE, 1, -0.03, 14),
        );
      },
    },
    {
      w: 98,
      h: 98,
      halt: 'nadel',
      pin: FARBE.gelb,
      form: 'flach',
      oben: 14,
      rund: true,
      aus: true,
      male(g, w, h) {
        // Bierdeckel: dicke Pappe mit Kranz und einem Glasrand.
        papier(g, w, h, '#efe6d2', () => g.arc(w / 2, h / 2, w / 2 - 0.5, 0, 7));
        g.strokeStyle = '#1d5556';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(w / 2, h / 2, 43, 0, 7);
        g.stroke();
        g.lineWidth = 0.8;
        g.beginPath();
        g.arc(w / 2, h / 2, 39, 0, 7);
        g.stroke();
        g.strokeStyle = 'rgba(120,80,30,.2)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(w / 2 + 9, h / 2 + 8, 33, 0.4, 4.9);
        g.stroke();
        schreib(g, ['geht auf', 'mich.'], 23, 52, 25, FILZ, 0.84, -0.06, 24);
      },
    },
    {
      w: 124,
      h: 150,
      halt: 'zwecke',
      form: 'ecke',
      aus: true,
      male(g, w, h) {
        // Zeitungsausschnitt, mit der Schere nicht ganz gerade.
        papier(g, w, h, '#e9e4d6', () => {
          g.moveTo(2, 4);
          g.lineTo(w * 0.55, 1);
          g.lineTo(w - 1, 5);
          g.lineTo(w - 4, h * 0.6);
          g.lineTo(w - 1, h - 3);
          g.lineTo(w * 0.4, h - 1);
          g.lineTo(3, h - 5);
          g.lineTo(0, h * 0.45);
        });
        setz(g, 'aus dem viertel', 10, 28, 9.6, '#444', false, 500);
        linie(g, 10, 32, w - 12, 32, '#333', 0.8);
        ['mann vergleicht', 'sich nicht.', 'nachbarn', 'ahnungslos.'].forEach((z, i) =>
          setz(g, z, 10, 47 + i * 14.5, 13.6),
        );
        for (let s = 0; s < 3; s++)
          for (let y = 102; y < h - 11; y += 4) {
            g.fillStyle = 'rgba(40,40,40,.42)';
            g.fillRect(10 + s * 34, y, y > h - 17 && s === 2 ? 14 : 27 + r() * 3, 1.5);
          }
      },
    },
    {
      w: 138,
      h: 88,
      halt: 'nadel',
      pin: FARBE.koralle,
      form: 'ecke',
      male(g, w, h) {
        // Karteikarte mit roter Kopflinie.
        papier(g, w, h, '#fcfbf4');
        linie(g, 0, 24, w, 24, 'rgba(200,60,50,.65)', 0.9);
        for (let y = 35; y < h; y += 11) linie(g, 0, y, w, y, 'rgba(70,120,170,.35)', 0.6);
        schreib(g, ['ablage: sonstiges.', 'wie alles hier.'], 11, 45, 22, FILZ, 1);
      },
    },
    {
      w: 84,
      h: 132,
      halt: 'nadel',
      pin: FARBE.weiss,
      form: 'flach',
      aus: true,
      male(g, w, h) {
        // Garderobenmarke: feste Pappe, Loch, gelochte Abrisslinie.
        papier(g, w, h, '#7bdcb5', () => {
          const e = 6;
          g.moveTo(e, 0);
          g.lineTo(w - e, 0);
          g.quadraticCurveTo(w, 0, w, e);
          g.lineTo(w, h * 0.68 - 5);
          g.arc(w, h * 0.68, 5, -Math.PI / 2, Math.PI / 2, true);
          g.lineTo(w, h - e);
          g.quadraticCurveTo(w, h, w - e, h);
          g.lineTo(e, h);
          g.quadraticCurveTo(0, h, 0, h - e);
          g.lineTo(0, h * 0.68 + 5);
          g.arc(0, h * 0.68, 5, Math.PI / 2, -Math.PI / 2, true);
          g.lineTo(0, e);
          g.quadraticCurveTo(0, 0, e, 0);
        });
        setz(g, 'garderobe', w / 2, 38, 12, '#0f2b26', true);
        setz(g, '07', w / 2, 79, 42, '#0f2b26', true);
        g.setLineDash([2.5, 2.5]);
        linie(g, 7, h * 0.68, w - 7, h * 0.68, 'rgba(15,43,38,.7)', 1);
        g.setLineDash([]);
        setz(g, '1 jacke', w / 2, h * 0.68 + 18, 12, '#0f2b26', true);
        setz(g, '1 x druck', w / 2, h * 0.68 + 32, 12, '#0f2b26', true);
      },
    },
    {
      w: 104,
      h: 100,
      halt: 'klebe',
      form: 'ecke',
      male(g, w, h) {
        haft('#86dfbb')(g, w, h);
        schreib(g, ['das hier hing', 'schon, als', 'ich kam.'], 12, 45, 22, FILZ);
      },
    },
    {
      w: 128,
      h: 112,
      halt: 'zwei',
      pin: FARBE.petrol,
      form: 'unten',
      male(g, w, h) {
        // Fundzettel, mit dickem Stift auf Packpapier.
        papier(g, w, h, '#d9b98a');
        for (let y = 2; y < h; y += 3.4) linie(g, 0, y, w, y, 'rgba(120,80,30,.09)', 0.8);
        schreib(g, ['gefunden:', '1 lineal.'], 14, 42, 29, FILZ, 0.85);
        schreib(g, ['vermisst hier keiner.'], 14, 92, 18, FILZ);
      },
    },
    {
      w: 140,
      h: 82,
      halt: 'nadel',
      oben: 10,
      pin: FARBE.petrol,
      form: 'ecke',
      male(g, w, h) {
        // Paketzettel.
        papier(g, w, h, '#f6d34f');
        g.fillStyle = FILZ;
        g.fillRect(0, h - 20, w, 20);
        setz(g, 'paket liegt beim', 11, 38, 12.6);
        setz(g, 'nachbarn. wie immer.', 11, 52, 12.6);
        for (let x = 11; x < 70; ) {
          const b = 0.6 + r() * 1.6;
          g.fillStyle = '#f6d34f';
          g.fillRect(x, h - 15, b, 10);
          x += b + 0.8 + r() * 1.5;
        }
      },
    },
    {
      w: 126,
      h: 82,
      halt: 'zwecke',
      form: 'flach',
      male(g, w, h) {
        papier(g, w, h, '#1d5556');
        setz(g, 'small p club', 12, 42, 17, '#f7f6f2');
        setz(g, 'no measure,', 12, 58, 11.4, '#9beccb', false, 600);
        setz(g, 'no pressure.', 12, 70.5, 11.4, '#9beccb', false, 600);
      },
    },
    {
      w: 122,
      h: 158,
      halt: 'zwei',
      pin: FARBE.koralle,
      form: 'unten',
      male(g, w, h) {
        // Protokoll, war zweimal gefaltet.
        papier(g, w, h, '#fbfaf4');
        knick(g, 0, h * 0.36, w, h * 0.36);
        knick(g, 0, h * 0.7, w, h * 0.69);
        setz(g, 'protokoll', 12, 42, 19);
        linie(g, 12, 49, w - 12, 49, '#333', 0.9);
        setz(g, 'thema:', 12, 66, 10.5, '#555', false, 500);
        setz(g, 'penisse.', 12, 80, 14);
        setz(g, 'beschluss:', 12, 102, 10.5, '#555', false, 500);
        setz(g, 'mehr kekse.', 12, 116, 14);
        schreib(g, ['dafür'], 66, 143, 24, TINTE, 1, -0.1);
      },
    },
    {
      w: 88,
      h: 150,
      halt: 'klebe',
      form: 'rolle',
      male(g, w, h) {
        // Strafzettel mit Kästchen zum Ankreuzen.
        papier(g, w, h, '#f3d9d2');
        setz(g, 'verwarnung', 9, 36, 13, ROT);
        linie(g, 9, 42, w - 9, 42, ROT, 1);
        const kreuz = (y: number, an: boolean) => {
          g.strokeStyle = '#333';
          g.lineWidth = 0.8;
          g.strokeRect(9, y - 8, 8, 8);
          if (!an) return;
          linie(g, 8, y - 9.5, 19, y + 1, TINTE, 1.5);
          linie(g, 18, y - 10, 8.5, y + 1, TINTE, 1.5);
        };
        kreuz(62, true);
        setz(g, 'falsch', 22, 62, 11.4);
        setz(g, 'geparkt.', 22, 74, 11.4);
        kreuz(95, true);
        setz(g, 'sonst alles', 22, 95, 11.4);
        setz(g, 'richtig.', 22, 107, 11.4);
        schreib(g, ['die einfahrt'], 14, 134, 21, TINTE, 1, -0.09);
        linie(g, 11, 139, w - 9, 138, 'rgba(0,0,0,.35)', 0.6);
      },
    },
    {
      w: 112,
      h: 112,
      halt: 'nadel',
      pin: FARBE.schwarz,
      form: 'unten',
      male(g, w, h) {
        papier(g, w, h, '#fdfcf7');
        knick(g, w / 2, 0, w / 2 + 1, h);
        knick(g, 0, h / 2, w, h / 2 - 1);
        schreib(g, ['wer das liest,', 'liest wirklich', 'alles.'], 13, 49, 24);
      },
    },
  ];
}

const REISS = 0.0135;
/** Reißzwecke: flacher Kopf aus Messing. */
const zwecke = () =>
  drehen(
    [
      [0.0001, 0.0062],
      [REISS * 0.6, 0.0056],
      [REISS * 0.94, 0.0034],
      [REISS, 0.0012],
      [REISS * 0.9, 0],
    ],
    metall(0xd9b45c, 0.26),
    28,
  );

/** Streifen Klebeband, matt und halb durchsichtig. */
const klebe = () => {
  const o = mesh(
    new THREE.PlaneGeometry(0.115, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xf6efda,
      roughness: 0.38,
      transparent: true,
      opacity: 0.66,
    }),
  );
  o.castShadow = false;
  return o;
};

export interface Fertig {
  o: THREE.Object3D;
  /** Halbe Breite und Höhe in Metern. */
  hw: number;
  hh: number;
  /** Wo Nadeln stecken: Darüber passt kein zweiter Zettel. */
  halt: [number, number][];
  /** So weit steht das Papier höchstens ab. */
  hub: number;
  /** Aufgeklebt: Er fällt nie ab. */
  fest: boolean;
}

export function macheZettel(
  druckSchrift: string,
  hand: string,
  gross: number,
  keep: <X extends THREE.Texture>(t: X) => X,
): Fertig[] {
  return sorten(druckSchrift, hand).map((z, nr) => {
    const w = (z.w / M) * gross;
    const h = (z.h / M) * gross;
    const o = new THREE.Group();
    const geo = new THREE.PlaneGeometry(w, h, 10, 14);
    const p = geo.getAttribute('position');
    const seite = nr % 2 ? 1 : -1;
    let hub = 0;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / w) * 2 * seite;
      const d = 0.5 - p.getY(i) / h;
      const ecke = Math.max(0, u * 0.5 + d - 0.62);
      const hoch = {
        unten: d * d * 0.022 + ecke * ecke * 0.03,
        rolle: d * d * 0.012 + Math.max(0, d - 0.55) ** 2 * 0.2,
        ecke: d * d * 0.006 + ecke * ecke * 0.075,
        flach: d * d * 0.003,
      }[z.form];
      hub = Math.max(hub, hoch);
      p.setZ(i, 0.003 + hoch);
    }
    geo.computeVertexNormals();
    const map = keep(
      druck(Math.round(z.w * FEIN), Math.round(z.h * FEIN), (g) => {
        g.scale(FEIN, FEIN);
        z.male(g, z.w, z.h);
      }),
    );
    const blatt = mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map,
        roughness: z.folie ? 0.3 : 0.86,
        side: THREE.DoubleSide,
        ...(z.aus && { alphaTest: 0.6 }),
      }),
    );
    o.add(blatt);
    if (z.rund) {
      // Pappe hat eine Kante.
      blatt.position.z = 0.004;
      o.add(
        drehen(
          [
            [w / 2 - 0.001, 0.0065],
            [w / 2 - 0.001, 0],
          ],
          new THREE.MeshStandardMaterial({
            color: 0xcbb68f,
            roughness: 0.9,
            side: THREE.DoubleSide,
          }),
          48,
        ),
      );
    }
    const rand = z.oben
      ? z.oben / M
      : { klebe: 0.006, zwei: 0.026, zwecke: 0.032, nadel: 0.034, selbst: 0 }[z.halt];
    const oben = h / 2 - rand * gross;
    const stellen: [number, number][] =
      z.halt === 'selbst'
        ? []
        : z.halt === 'zwei'
          ? [
              [-w / 2 + 0.03 * gross, oben],
              [w / 2 - 0.03 * gross, oben],
            ]
          : [[0, oben]];
    for (const [x, y] of stellen) {
      const t = z.halt === 'zwecke' ? zwecke() : z.halt === 'klebe' ? klebe() : nadel(z.pin!);
      t.name = 'halt';
      t.scale.setScalar(z.halt === 'klebe' ? gross : 1);
      t.position.set(x, y, 0);
      t.userData.fuss = z.halt === 'klebe' ? 0.0065 : z.rund ? 0.006 : 0.003;
      t.userData.dreh = z.halt === 'klebe' ? 0.05 * seite : 0;
      t.userData.kippt = z.halt === 'nadel' || z.halt === 'zwei';
      o.add(t);
    }
    return {
      o,
      hw: w / 2,
      hh: h / 2,
      halt: z.halt === 'klebe' ? [] : stellen,
      hub,
      fest: !!z.folie,
    };
  });
}
