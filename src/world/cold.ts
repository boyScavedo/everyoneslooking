import * as THREE from 'three';
import { BODY_COLOUR, BODY_PARS, BODY_VERTEX, BODY_VERTEX_PARS } from './detail';
import { SURFACE_COLOUR, SURFACE_GLOW, SURFACE_NORMAL, SURFACE_PARS, SURFACE_SUN, textures } from './surface';
/** How much colour the whole street has kept from earlier days, 0 to 1. */
export const warmth = { value: 0 };
// Colour is earned: everything is cold grey except inside the circles (x, z, radius) around people he faced.
export const circles = { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) };
/** Where he is. Whatever stands between him and the camera opens up around him. */
export const hero = { value: new THREE.Vector3() };
/** Seconds, for wind and water. Stands still with reduced motion. */
export const time = { value: 0 };
/** The colour of the air. Wet ground mirrors it. */
export const sky = { value: new THREE.Color() };

/** surface: bricks, slabs and grain by the aMat attribute. leaf: cards that move in the wind. person: skinned people of the street. plain: the small models and the cars. */
type Kind = 'surface' | 'leaf' | 'person' | 'plain';
/** Models with their own texture get dust from the ground up. Rest position, so a car keeps its dirt when it drives. */
const DUST = /* glsl */ `
  vec4 dust = texture2D(uNoise, vec2(vBind.x + vBind.y, vBind.z - vBind.y) * 0.21);
  diffuseColor.rgb *= 0.74 + 0.46 * dust.r;
  diffuseColor.rgb = mix(vec3(0.17, 0.145, 0.115), diffuseColor.rgb, mix(0.45, 1.0, smoothstep(-0.1, 0.75, vBind.y - 0.5 * dust.g + 0.1)));`;
const RIM = 'totalEmissiveRadiance += uSky * 0.4 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);';

const GREY = /* glsl */ `
  float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); float k = uWarm;
  for (int i = 0; i < 8; i++) if (uCircles[i].z > 0.0) k = max(k, 1.0 - smoothstep(uCircles[i].z * 0.7, uCircles[i].z + 0.001, distance(vWp.xz, uCircles[i].xy)));
  diffuseColor.rgb = mix(vec3(0.76, 0.83, 0.92) * (g * 0.86 + 0.02), diffuseColor.rgb, k);`;
const OPEN = /* glsl */ `
  vec3 toHero = uHero - cameraPosition; float along = dot(vWp - cameraPosition, toHero) / dot(toHero, toHero);
  float off = distance(vWp, cameraPosition + toHero * along), grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5);`;
const WIND = /* glsl */ `
  float gust = sin(uTime * 1.1 + position.x * 0.35 + position.z * 0.2) * 0.6 + sin(uTime * 2.7 + position.x * 1.7 + position.y) * 0.4;
  transformed.x += aWind * gust * 0.09;
  transformed.y += aWind * gust * 0.02;
  // Grass and flowers lean away from his feet.
  vec2 away = position.xz - uHero.xz; float feet = (1.0 - smoothstep(0.15, 0.95, length(away))) * step(position.y, 0.7) * aWind;
  transformed.xz += normalize(away + 0.001) * feet * 0.24;
  transformed.y *= 1.0 - 0.5 * feet;`;

export function chill(material: THREE.Material, kind: Kind = 'plain'): THREE.Material {
  const m = material.clone();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCircles: circles, uWarm: warmth, uHero: hero, uTime: time, uSky: sky });
    if (kind === 'surface') Object.assign(s.uniforms, textures());
    if (kind === 'person' || kind === 'plain') s.uniforms.uNoise = textures().uNoise;
    const V = kind === 'person' || kind === 'plain' ? BODY_VERTEX_PARS : kind === 'surface' ? 'attribute float aMat; varying float vMat;' : kind === 'leaf' ? 'attribute float aWind; uniform float uTime; uniform vec3 uHero;' : '';
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + V)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (kind === 'surface' ? 'vMat = aMat;' : kind === 'leaf' ? WIND : BODY_VERTEX))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const gone = kind === 'person'
      // People step out of the picture, not only their heads, and nobody stands right in front of the lens.
      ? 'if (along < 0.93 && off < 0.9 + 0.14 * grain || distance(vWp.xz, cameraPosition.xz) < 4.9 + 0.3 * grain) discard;'
      : 'if (vWp.y > 0.9 && along < 0.9 && off < 1.1 + 0.6 * grain) discard;';
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uCircles[8]; uniform float uWarm; uniform vec3 uHero, uSky;' + (kind === 'surface' ? SURFACE_PARS : kind === 'leaf' ? '' : BODY_PARS))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + OPEN + gone
        + (kind === 'surface' ? SURFACE_COLOUR : kind === 'leaf' ? 'diffuseColor.rgb /= max(sampledDiffuseColor.a, 0.05);' : kind === 'person' ? BODY_COLOUR : DUST) + GREY);
    if (kind === 'surface') s.fragmentShader = s.fragmentShader
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SURFACE_SUN)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURFACE_NORMAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SURFACE_GLOW);
    // Leaves are lit as one round crown, and some light always comes through them.
    if (kind === 'leaf') s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.22;');
    // A thin cold edge lifts people off the fog, and puts the sky on paint and glass.
    if (kind === 'person' || kind === 'plain') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RIM);
    if (kind === 'person') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURFACE_NORMAL);
  };
  m.customProgramCacheKey = () => 'chill-' + kind;
  return m;
}

const wornOf = new WeakMap<THREE.Material, THREE.Material>();
/** People who have their colours back: the same cloth and shade as the cold ones, without the grey. One material for each model. */
export function worn(material: THREE.Material): THREE.Material {
  let m = wornOf.get(material);
  if (!m) {
    m = material.clone();
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uSky: sky, uNoise: textures().uNoise });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BODY_VERTEX_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BODY_VERTEX);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSky;' + BODY_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + BODY_COLOUR)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURFACE_NORMAL)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RIM);
    };
    m.customProgramCacheKey = () => 'worn';
    wornOf.set(material, m);
  }
  return m;
}
