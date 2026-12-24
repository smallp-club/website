import * as THREE from 'three';

/**
 * Three.js nimmt je Pixel 5 Schattenproben und verdreht sie mit einem Rauschen,
 * das am Bildschirm klebt. Auf Papierkanten sieht man das als Schraffur, die
 * beim Scrollen flimmert. Hier: feste Proben ohne Rauschen. Fünf am Rand
 * entscheiden, ob der Pixel an einer weichen Kante liegt; nur dort wird genauer gerechnet.
 */
const TAPS = 16;

export function calmShadows() {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes('CALM_TAPS')) return;
  const next = chunk.replace(
    /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \(\s*texture\( shadowMap, vec3\([\s\S]*?\) \* 0\.2;/,
    `#define CALM_TAPS ${TAPS}
     #define CALM_AT( o ) texture( shadowMap, vec3( shadowCoord.xy + ( o ) * radius, shadowCoord.z ) )
     shadow = ( CALM_AT( vec2( 1., 0. ) ) + CALM_AT( vec2( .309, .951 ) ) + CALM_AT( vec2( -.809, .588 ) )
       + CALM_AT( vec2( -.809, -.588 ) ) + CALM_AT( vec2( .309, -.951 ) ) ) * .2;
     if ( shadow > .001 && shadow < .999 ) {
       shadow = 0.;
       for ( int i = 0; i < CALM_TAPS; i++ ) shadow += CALM_AT( vogelDiskSample( i, CALM_TAPS, .6 ) );
       shadow /= float( CALM_TAPS );
     }`,
  );
  // Ändert Three.js die Stelle, bleibt der Standardfilter aktiv.
  if (next === chunk) console.warn('calmShadows: Schattenfilter nicht gefunden, Standard bleibt aktiv');
  THREE.ShaderChunk.shadowmap_pars_fragment = next;
}
