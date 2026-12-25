import * as THREE from 'three';

interface Drop {
  o: THREE.Object3D;
  born: number;
  n: number;
}
/** So lange fällt etwas, das keinen Platz mehr hat, in Sekunden. */
const FALL = 0.75;

/**
 * Dinge, die man mit einem Tipp an die Wand bringt: Zettel, Buchstaben, Moos.
 * Von jeder Sorte steht eins hinter der Wand, so lädt beim ersten Tipp nichts nach.
 */
export function makeDrops(
  kinds: THREE.Object3D[],
  { max = 24, time = 0.42, faellt = false }: { max?: number; time?: number; faellt?: boolean },
  /** t: 0 bis 1 seit dem Tipp. n: laufende Nummer. */
  pose: (o: THREE.Object3D, t: number, n: number) => void,
) {
  const group = new THREE.Group();
  for (const k of kinds) {
    k.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
      }
    });
    const spare = k.clone();
    spare.position.z = -0.6;
    group.add(spare);
  }
  const live: Drop[] = [];
  const weg: Drop[] = [];
  let count = 0;
  /** Nimmt eins ab. Mit `faellt` löst es sich und fällt, sonst ist es sofort weg. */
  const ab = (d: Drop, now: number) => {
    if (!faellt) return void group.remove(d.o);
    d.o.userData.von = d.o.position.clone();
    d.o.userData.dreh = d.o.rotation.z;
    d.born = now;
    weg.push(d);
  };
  return {
    group,
    get count() {
      return count;
    },
    add(x: number, y: number, now: number, kind = count % kinds.length) {
      if (live.length >= max) {
        // Was klebt, bleibt. Es fällt der älteste, der nur steckt.
        const alt = live.findIndex((d) => !d.o.userData.fest);
        if (alt >= 0) ab(live.splice(alt, 1)[0]!, now);
      }
      const o = kinds[kind]!.clone();
      o.position.set(x, y, 0);
      group.add(o);
      live.push({ o, born: now, n: count });
      pose(o, 0, count++);
      return o;
    },
    hat: (o: THREE.Object3D) => live.some((d) => d.o === o),
    /** Dieses Teil muss Platz machen. */
    weg(o: THREE.Object3D, now: number) {
      const i = live.findIndex((d) => d.o === o);
      if (i >= 0) ab(live.splice(i, 1)[0]!, now);
    },
    /** true, solange noch eins in Bewegung ist. */
    update(now: number) {
      let busy = false;
      for (const d of live) {
        const t = Math.min(1, Math.max(0, (now - d.born) / time));
        if (d.o.userData.still) continue;
        pose(d.o, t, d.n);
        if (t < 1) busy = true;
        else d.o.userData.still = true;
      }
      for (let i = weg.length - 1; i >= 0; i--) {
        const d = weg[i]!;
        const t = Math.max(0, now - d.born);
        const von = d.o.userData.von as THREE.Vector3;
        d.o.position.set(
          von.x + Math.sin(t * 5 + d.n) * 0.05 * t,
          von.y - 2.6 * t * t,
          von.z + 0.12 * Math.min(1, t * 4),
        );
        d.o.rotation.z = (d.o.userData.dreh as number) + (d.n % 2 ? 1 : -1) * t * 1.1;
        busy = true;
        if (t < FALL) continue;
        group.remove(d.o);
        weg.splice(i, 1);
      }
      return busy;
    },
  };
}
