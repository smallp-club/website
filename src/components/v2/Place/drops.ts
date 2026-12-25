import * as THREE from 'three';

interface Drop {
  o: THREE.Object3D;
  born: number;
  n: number;
}

/**
 * Dinge, die man mit einem Tipp an die Wand bringt: Zettel, Buchstaben, Blumen.
 * Von jeder Sorte steht eins hinter der Wand, so lädt beim ersten Tipp nichts nach.
 */
export function makeDrops(
  kinds: THREE.Object3D[],
  { max = 24, time = 0.42 }: { max?: number; time?: number },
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
  let count = 0;
  return {
    group,
    get count() {
      return count;
    },
    add(x: number, y: number, now: number, kind = count % kinds.length) {
      const old = live.length >= max ? live.shift() : undefined;
      if (old) group.remove(old.o);
      const o = kinds[kind]!.clone();
      o.position.set(x, y, 0);
      group.add(o);
      live.push({ o, born: now, n: count });
      pose(o, 0, count++);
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
      return busy;
    },
  };
}
