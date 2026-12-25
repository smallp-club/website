import * as THREE from 'three';
import { smooth, span } from '../../Wall3d/stage';
import { drehen, FARBE, lack, mesh, metall, schnur } from '../bau';
import { hangFree } from '../halt/pendel';
import { makeGround } from '../ground';
import type { Build } from '../types';

/** Foldback-Klammer am Nagel, wie im Kinderzimmer. Nullpunkt ist die Oberkante des Bogens. */
function klammer(schwarz: THREE.Material, stahl: THREE.Material) {
  const o = new THREE.Group();
  const s = new THREE.Shape();
  // Von der Seite gesehen ein spitzes Dach: unten breit, oben schmal.
  s.moveTo(-0.0085, -0.02);
  s.lineTo(0.0085, -0.02);
  s.lineTo(0.004, 0.008);
  s.lineTo(-0.004, 0.008);
  const leib = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelSize: 0.0015,
    bevelThickness: 0.0015,
    bevelSegments: 2,
  });
  leib.translate(0, 0, -0.025);
  leib.rotateY(Math.PI / 2);
  o.add(mesh(leib, schwarz));
  const buegel = new THREE.CatmullRomCurve3(
    [
      [-0.013, 0.004],
      [-0.012, 0.024],
      [-0.0065, 0.042],
      [0, 0.047],
      [0.0065, 0.042],
      [0.012, 0.024],
      [0.013, 0.004],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0.002)),
  );
  o.add(mesh(new THREE.TubeGeometry(buegel, 28, 0.0016, 6), stahl));
  const nagel = drehen(
    [
      [0.0001, 0.017],
      [0.005, 0.016],
      [0.0065, 0.013],
      [0.0022, 0.012],
      [0.0022, -0.012],
    ],
    stahl,
    16,
  );
  nagel.position.y = 0.042;
  o.add(nagel);
  return o;
}

/** Wand bei Nacht. Die Lampe neben dem Plakat ist erst aus. Einmal zieht die Schnur von selbst,
 *  dann ist Licht. Danach gehört sie allen. */
export const build: Build = async (c) => {
  const ground = await makeGround(c, 'putz', {
    tint: 0x4f7f80,
    tile: new THREE.Vector2(1.7, 1.7),
    bump: 1,
  });
  const p = c.hang({ ...ground, press: 0, contact: 0.8, pins: 2 });
  hangFree(p, 0.9, 0.12);
  if (p.rest) hangFree(p.rest, 0.9, 0.12);
  const schwarz = lack(0x1b1f20, 0.42);
  const stahl = metall(0xd5d9da, 0.26);
  for (const s of [-1, 1]) {
    const k = klammer(schwarz, stahl);
    k.position.set(s * p.w * 0.34, p.h / 2 + 0.002, 0.006);
    k.rotation.z = s * -0.03;
    k.scale.setScalar(c.phone ? 0.85 : 1.15);
    p.g.add(k);
  }

  // Pendelleuchte. Der Aufhänger sitzt über dem Bild, so schwingt sie am langen Kabel.
  const { spot } = c;
  const G = c.phone ? 0.72 : 1.28;
  const vorn = c.phone ? 0.2 : 0.26;
  const lang = 1.1;
  const lampe = new THREE.Group();
  lampe.position.set(spot.x, spot.y + lang, vorn);
  const haengt = new THREE.Group();
  haengt.position.y = -lang;
  haengt.scale.setScalar(G);
  lampe.add(haengt);
  // Die Lampe hängt am Bildrand, von der Seite gesehen sähe der Schirm schief aus.
  // Deshalb rückt alles mit der Tiefe nach innen, dann steht er gerade unter dem Kabel.
  const AUGE = 3.4;
  const gerade = new THREE.Group();
  gerade.matrixAutoUpdate = false;
  gerade.matrix.elements[8] = -spot.x / (AUGE - vorn);
  haengt.add(gerade);
  const kabel = mesh(new THREE.CylinderGeometry(0.0032, 0.0032, lang, 8), lack(0x15191a, 0.7));
  kabel.position.y = -lang / 2 + 0.15 * G;
  lampe.add(kabel);
  const profil = [
    [0.02, 0.15],
    [0.034, 0.147],
    [0.042, 0.128],
    [0.07, 0.104],
    [0.112, 0.062],
    [0.138, 0.012],
    [0.143, 0],
  ].map(([r, y]) => new THREE.Vector2(r!, y!));
  // Von unten nach oben, dann zeigt der Schirm seine Außenseite.
  const kurve = new THREE.SplineCurve(profil).getPoints(36).reverse();
  const schirm = new THREE.LatheGeometry(kurve, 56);
  const innen = new THREE.MeshStandardMaterial({
    color: 0xfff6e4,
    roughness: 0.6,
    side: THREE.DoubleSide,
    emissive: 0xffd59a,
  });
  const aussen = new THREE.MeshStandardMaterial({ color: FARBE.mint, roughness: 0.16 });
  const rand = mesh(new THREE.TorusGeometry(0.143, 0.0035, 8, 56), aussen);
  rand.rotation.x = Math.PI / 2;
  const huelle = mesh(schirm, aussen);
  const futter = mesh(schirm.clone().scale(0.975, 0.985, 0.975), innen);
  futter.castShadow = huelle.castShadow = false;
  const fassung = mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.036, 24), metall(0xd9b46a, 0.3));
  fassung.position.y = 0.162;
  const birneMat = new THREE.MeshBasicMaterial({ color: 0xffe2ad });
  const birne = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), birneMat);
  birne.position.y = 0.032;
  gerade.add(huelle, futter, rand, fassung, birne);

  // Zugschnur mit Holzkugel
  const faden = schnur(0.0022, lack(0xf3eee2, 0.8), 12);
  const kugel = mesh(new THREE.SphereGeometry(0.0145, 24, 18), lack(FARBE.koralle, 0.4));
  kugel.scale.y = 1.15;
  gerade.add(faden.mesh, kugel);
  const oben = new THREE.Vector3(0.085, 0.02, 0.05);
  const unten = new THREE.Vector3();
  const SCHNUR = c.phone ? 0.15 : 0.24;

  // Der Schirm hält das Licht oben ab: Der Kegel zeigt gerade nach unten, beginnt an der Kante
  // und schwingt mit der Lampe. Der Schein ist, was das Zimmer zurückwirft: überall gleich hell,
  // flach von der Lampenseite, damit das Papier seine Falten behält.
  const kegel = new THREE.SpotLight(0xffdfb0, 0, 0, 1.36, 0.3, 0.8);
  const schein = new THREE.DirectionalLight(0xffd09a, 0);
  // Die Wand liegt tiefer als die Lampe. Damit der Fleck im Bild unter dem Schirm sitzt, rückt er mit.
  const tiefe = vorn / (AUGE - vorn) / G;
  kegel.position.set(spot.x * tiefe, 0.032 + (spot.y + c.H / 2) * tiefe, 0);
  kegel.target.position.set(kegel.position.x, -1, 0);
  haengt.add(kegel, kegel.target);
  schein.position.set(1, 0.25, 0.42);
  c.scene.add(lampe, schein);

  // Bei weniger Bewegung gibt es nur ein Bild: Da brennt sie schon.
  let an = c.calm;
  let hell = an ? 1 : 0;
  /** Letzter Zug: Beginn und das Klicken im Schalter, in Sekunden der Szene. */
  let zug = -9;
  let klick = -9;
  let tief = 0;
  /** Ausschlag und Tempo: der Schirm am Kabel, die Kugel an der Schnur. Jeder Zug gibt neuen Schwung. */
  const pendel = { x: 0, v: 0 };
  const kordel = { x: 0, v: 0 };
  const schwingen = (o: { x: number; v: number }, takt: number, ruhe: number, dt: number) => {
    o.v -= (o.x * takt * takt + o.v * ruhe) * dt;
    o.x += o.v * dt;
  };
  /** Die Kugel geht bis zum Klicken nach unten, dann schnellt sie zurück und das Licht schaltet. */
  const ziehen = (now: number, dauer: number, weit: number) => {
    zug = now;
    klick = now + dauer;
    tief = weit;
    an = !an;
  };
  const stellen = (t: number) => {
    const s = Math.max(0, t - klick);
    const zieht =
      zug < 0 ? 0 : t < klick ? smooth(span(t, zug, klick)) : Math.exp(-s * 11) * Math.cos(s * 34);
    lampe.rotation.set(pendel.x * 0.35, 0, pendel.x);
    unten.set(oben.x + kordel.x, oben.y - SCHNUR - zieht * tief, oben.z);
    faden.set(oben, unten, 0, kordel.x * 0.4);
    kugel.position.set(unten.x, unten.y - 0.014, unten.z);
    kegel.intensity = hell * (c.phone ? 1.7 : 4.2);
    schein.intensity = hell * (c.phone ? 0.6 : 1.25);
    innen.emissiveIntensity = hell * 0.85;
    birneMat.color.setHex(0xffe2ad).multiplyScalar(0.12 + hell * 1.5);
  };
  stellen(0);
  return {
    halt: { done: 0.9, update() {} },
    light: { env: 0.2, sun: 0.75, gobo: 'fenster', farbe: 0xa9cfe0 },
    touch(x, y, now) {
      // Nur an der Lampe und ihrer Schnur, sonst geht beim Lesen aus Versehen das Licht aus.
      if (Math.abs(x - spot.x) < 0.24 * G && y < spot.y + 0.26 * G && y > spot.y - 0.36 * G)
        ziehen(now, 0.14, 0.05);
    },
    invite(_x, _y, now) {
      // Hat schon jemand gezogen, ist alles klar.
      if (klick < 0) ziehen(now, 0.55, 0.085);
    },
    update(t, dt) {
      const ist = t < klick !== an ? 1 : 0;
      if (klick > 0 && t - dt < klick && t >= klick) {
        pendel.v += 0.155;
        kordel.v += 0.14;
      }
      // Beim Durchspulen ist dt groß, da schwingt nichts.
      if (dt < 0.1) {
        schwingen(pendel, 3.1, 1.5, dt);
        schwingen(kordel, 4.6, 1.8, dt);
      }
      hell += (ist - hell) * (1 - Math.exp(-dt * 16));
      stellen(t);
      return (klick >= 0 && t - klick < 6) || Math.abs(ist - hell) > 0.01;
    },
  };
};
