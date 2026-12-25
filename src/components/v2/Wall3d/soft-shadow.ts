import * as THREE from 'three';

/**
 * Three.js nimmt je Pixel 5 Schattenproben und verdreht sie mit einem Rauschen,
 * das am Bildschirm klebt. Auf Papierkanten sieht man das als Schraffur, die
 * beim Scrollen flimmert. Hier: feste Proben ohne Rauschen.
 *
 * Zwei Arten:
 * - Radius bis 8: überall gleich weich, für viele Lampen auf einmal.
 * - Radius ab 8 (`softSun`): wie echtes Fensterlicht. Was anliegt, wirft einen feinen
 *   Schatten; je weiter etwas absteht, desto breiter und zarter läuft er aus.
 */
const TAPS = 16;

/** Nah- und Fernpunkt der Schattenkamera, der Filter rechnet damit Tiefe in Meter um. */
const NEAR = 1;
const FAR = 14;
/** So weit reicht die Unschärfe höchstens, in Metern. */
const REACH = 0.08;

/** Weiches Licht für eine einzelne Sonne. `span`: Breite, die sie ausleuchtet, in Metern. */
export function softSun(light: THREE.SpotLight, span: number, size: number) {
  const { shadow } = light;
  shadow.mapSize.setScalar(size);
  shadow.camera.near = NEAR;
  shadow.camera.far = FAR;
  shadow.bias = -0.00022;
  shadow.normalBias = 0.006;
  shadow.radius = Math.max(8.5, (REACH / span) * size);
}

export function calmShadows() {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes('CALM_TAPS')) return;
  const k = (FAR / (FAR - NEAR)).toFixed(6);
  const b = ((FAR * NEAR) / (FAR - NEAR)).toFixed(6);
  const next = chunk
    .replace(
      /(float getShadow\( sampler2DShadow shadowMap[^{]*\{\s*float shadow = 1\.0;\s*shadowCoord\.xyz \/= shadowCoord\.w;)/,
      `$1
       // Neigung der Fläche zum Licht: Weite Proben sollen sich nicht selbst beschatten.
       vec3 sx = dFdx( shadowCoord.xyz ), sy = dFdy( shadowCoord.xyz );
       float det = sx.x * sy.y - sx.y * sy.x;
       vec2 lean = abs( det ) < 1e-12 ? vec2( 0. ) : clamp( vec2( sy.y * sx.z - sx.y * sy.z, sx.x * sy.z - sy.x * sx.z ) / det, -.6, .6 );`,
    )
    .replace(
      /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \(\s*texture\( shadowMap, vec3\([\s\S]*?\) \* 0\.2;/,
      `#define CALM_TAPS ${TAPS}
     #define CALM_AT( o ) texture( shadowMap, vec3( shadowCoord.xy + ( o ) * radius, shadowCoord.z ) )
     if ( shadowRadius > 8. ) {
       // Wie weit steht ab, was hier im Weg ist? Vier Tiefen statt einer.
       float perM = ( ${k} - shadowCoord.z ) * ( ${k} - shadowCoord.z ) / ${b};
       float hit = 0., gap = 0.;
       for ( int i = 0; i < 10; i++ ) {
         vec2 o = vogelDiskSample( i, 10, .6 ) * radius;
         vec3 at = vec3( shadowCoord.xy + o, shadowCoord.z + dot( o, lean ) );
         float near = 1. - texture( shadowMap, at );
         if ( near > 0. ) {
           hit += near;
           gap += near * .008
             + ( 1. - texture( shadowMap, at - vec3( 0., 0., .015 * perM ) ) ) * .02
             + ( 1. - texture( shadowMap, at - vec3( 0., 0., .045 * perM ) ) ) * .04
             + ( 1. - texture( shadowMap, at - vec3( 0., 0., .1 * perM ) ) ) * .08;
         }
       }
       shadow = 1.;
       if ( hit > 0. ) {
         float size = clamp( ( .004 + gap / hit * .6 ) / ${REACH}, .1, 1. );
         shadow = 0.;
         for ( int i = 0; i < 24; i++ ) {
           vec2 o = vogelDiskSample( i, 24, .6 ) * radius * size;
           shadow += texture( shadowMap, vec3( shadowCoord.xy + o, shadowCoord.z + dot( o, lean ) ) );
         }
         shadow /= 24.;
       }
     } else {
       shadow = ( CALM_AT( vec2( 1., 0. ) ) + CALM_AT( vec2( .309, .951 ) ) + CALM_AT( vec2( -.809, .588 ) )
         + CALM_AT( vec2( -.809, -.588 ) ) + CALM_AT( vec2( .309, -.951 ) ) ) * .2;
       if ( shadow > .001 && shadow < .999 ) {
         shadow = 0.;
         for ( int i = 0; i < CALM_TAPS; i++ ) shadow += CALM_AT( vogelDiskSample( i, CALM_TAPS, .6 ) );
         shadow /= float( CALM_TAPS );
       }
     }`,
    );
  // Ändert Three.js die Stelle, bleibt der Standardfilter aktiv.
  if (!next.includes('CALM_TAPS') || !next.includes('vec2 lean')) {
    console.warn('calmShadows: Schattenfilter nicht gefunden, Standard bleibt aktiv');
    return;
  }
  THREE.ShaderChunk.shadowmap_pars_fragment = next;
}
