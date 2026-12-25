import * as THREE from 'three';
import { sky } from './cold';
import { BODY_COLOUR, BODY_PARS, BODY_VERTEX, BODY_VERTEX_PARS } from './detail';
import { hideFeatures } from './face';
import { KIND, dressBody, dressHead } from './heroExtras';
import { COLOURS } from './look';
import { SURFACE_NORMAL, textures } from './surface';

/** World colormaps are drained to a cold grey so the shirt stays the only strong colour. */
export function drained(source: THREE.Material): THREE.Material {
  const material = source.clone() as THREE.MeshStandardMaterial;
  material.roughness = 1;
  material.metalness = 0;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float grey = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      diffuseColor.rgb = mix(vec3(grey) * vec3(0.82, 0.94, 1.1), diffuseColor.rgb, 0.08);`,
    );
  };
  material.customProgramCacheKey = () => 'drained';
  return material;
}

/**
 * The hibiscus shirt. On the Kenney mini characters, joints 3 to 5 are torso and arms, and the shirt uses the texture
 * swatch at u = 0.59 (checked on character-male-a only). The band at the waist is shirt too, so it does not end too high.
 */
function markShirt(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const uv = geometry.getAttribute('uv'), joints = geometry.getAttribute('skinIndex'), paint = geometry.getAttribute('aPaint'), position = geometry.getAttribute('position');
  const shirt = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) {
    const joint = joints.getX(i), u = uv.getX(i);
    // The model wears glasses, the boy in the drawings does not: the frame (0.34) and the lenses (0.97) fold away inside the head.
    if (joint === 6 && paint.getW(i) === 0 && (Math.abs(u - 0.34) < 0.03 || Math.abs(u - 0.97) < 0.02)) position.setXYZ(i, 0, 0.5, 0);
    if (joint === 6 && paint.getW(i) === 0 && Math.abs(u - 0.47) < 0.03) paint.setW(i, KIND.hair); // the cap is hair like the fringe
    shirt[i] = paint.getW(i) === 0 && ((joint >= 3 && joint <= 5 && Math.abs(u - 0.59) < 0.03) || (joint === 3 && Math.abs(u - 0.09) < 0.03)) ? 1 : 0;
  }
  geometry.setAttribute('aShirt', new THREE.BufferAttribute(shirt, 1));
  return geometry;
}

/** Puts him in his own clothes. Returns what has to be disposed. */
export function dressHero(root: THREE.Object3D): { dispose(): void }[] {
  const made: { dispose(): void }[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh, head = m.name === 'head-mesh';
    if (!head && m.name !== 'body-mesh') return;
    const plain = head ? hideFeatures(m.geometry, 0.37, 0.45) : m.geometry;
    m.geometry = markShirt(head ? dressHead(plain) : dressBody(plain));
    if (head) plain.dispose();
    m.material = heroMaterial(m.material as THREE.Material);
    made.push(m.geometry, m.material);
  });
  return made;
}

const HERO_PARS = /* glsl */ `
uniform vec3 uSkin, uShirt, uFlower, uSky;
varying float vShirt;
varying vec4 vPaint;
/** Hibiscus: five wide petals, every flower turned its own way. x is the petal, y the dark heart. */
vec2 flowers(vec2 p) {
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 c = floor(p), q = fract(p) - 0.5;
  float turn = fract(sin(dot(c, vec2(12.9, 78.2))) * 4375.5), a = atan(q.y, q.x) + turn * 6.28, r = length(q), e = fwidth(r) + 0.01;
  return vec2(1.0 - smoothstep(-e, e, r - 0.31 - 0.1 * cos(5.0 * a)), 1.0 - smoothstep(0.06, 0.13, r));
}
`;
const HERO_COLOUR = /* glsl */ `
bool skin = vPaint.a < 0.5 && diffuseColor.r > 0.1 && diffuseColor.r > diffuseColor.g * 2.2; // no other swatch is this red
bool hair = vPaint.a > 2.5;
float own = 0.0;
if (vPaint.a > 0.5) diffuseColor.rgb = vPaint.rgb;
if (skin) diffuseColor.rgb = uSkin * mix(0.82, 1.0, smoothstep(0.2, 0.42, diffuseColor.r));
if (vShirt > 0.5) {
  skin = false;
  vec3 side = abs(vBn);
  vec2 cloth = side.y > max(side.x, side.z) ? vBind.xz : side.x > side.z ? vBind.zy : vBind.xy, f = flowers(cloth * 13.0);
  vec3 petal = mix(uFlower, vec3(1.0, 0.92, 0.8), step(0.5, fract(floor(cloth.y * 13.0) * 0.5)));
  diffuseColor.rgb = mix(mix(uShirt, petal, f.x), vec3(0.6, 0.04, 0.12), f.x * f.y);
  own = 0.3;
}
`;
/** After the wear: strands, threads, and warm blood under the skin. */
const HERO_WEAR = /* glsl */ `
if (hair) {
  float strand = texture2D(uNoise, vec2((abs(vBn.x) > 0.6 ? vBind.z : vBind.x) * 4.0, (abs(vBn.y) > 0.6 ? vBind.z : vBind.y) * 0.5)).g;
  diffuseColor.rgb = mix(vec3(0.014, 0.011, 0.012), vec3(0.052, 0.036, 0.03), strand) * (0.6 + 0.8 * bodyWide.r);
  sH = strand * 0.006;
} else if (skin) {
  float red = smoothstep(0.17, 0.21, abs(vBind.x)) * step(0.36, vBind.y) + 0.8 * smoothstep(0.33, 0.38, abs(vBind.x));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.08, 0.8, 0.74), min(red, 1.0) * 0.6);
  if (vBind.y > 0.44 && vBind.z > 0.1) diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.53, 0.58, vBind.y); // shade of the fringe
  sH *= 0.35;
} else if (vShirt > 0.5 || vPaint.a > 0.5 && vPaint.a < 1.5) {
  vec2 thread = sin(bodyUv * 900.0), thin = fwidth(bodyUv) * 900.0;
  float weave = thread.x * thread.y * (1.0 - smoothstep(0.8, 2.4, max(thin.x, thin.y)));
  diffuseColor.rgb *= 1.0 + 0.16 * weave;
  sH += weave * 0.0008;
}
`;
const HERO_LIGHT = /* glsl */ `
{
  float edge = 1.0 - saturate(dot(normal, geometryViewDir)), ndl = dot(normal, directLight.direction);
  if (skin) reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * vec3(0.12, 0.05, 0.035) * smoothstep(-0.4, 0.05, ndl) * (1.0 - smoothstep(0.05, 0.55, ndl));
  if (hair) reflectedLight.directSpecular += directLight.color * 0.1 * pow(saturate(dot(normal, normalize(directLight.direction + geometryViewDir))), 14.0) * (0.4 + sH * 100.0);
  if (vPaint.a > 1.5 && vPaint.a < 2.5) reflectedLight.directSpecular += directLight.color * 0.12 * pow(saturate(dot(normal, normalize(directLight.direction + geometryViewDir))), 30.0);
  reflectedLight.indirectDiffuse += uSky * 0.28 * pow(edge, 3.0) + diffuseColor.rgb * own; // the pink keeps a little light of its own
}
`;
function heroMaterial(source: THREE.Material): THREE.Material {
  const material = source.clone() as THREE.MeshStandardMaterial;
  material.roughness = 1;
  material.metalness = 0;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uSkin: { value: new THREE.Color(COLOURS.skin) }, uShirt: { value: new THREE.Color(COLOURS.shirt) }, uFlower: { value: new THREE.Color(COLOURS.flower) },
      uNoise: textures().uNoise, uSky: sky,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShirt; attribute vec4 aPaint; varying float vShirt; varying vec4 vPaint;' + BODY_VERTEX_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShirt = aShirt; vPaint = aPaint;' + BODY_VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + BODY_PARS + HERO_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + HERO_COLOUR + BODY_COLOUR + HERO_WEAR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SURFACE_NORMAL)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + HERO_LIGHT);
  };
  material.customProgramCacheKey = () => 'hero';
  return material;
}

/** Translucent rim light with feet that fade out. `height` is the model height in its own units. */
export function ghostMaterial(height: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uRim: { value: new THREE.Color(COLOURS.ghostRim) }, uHeight: { value: height }, uTime: { value: 0 } },
    ]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      uniform float uHeight;
      uniform float uTime;
      varying vec3 vBind;
      varying vec3 vNormalView;
      varying vec3 vView;
      varying float vUp;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vBind = position;
        // Shiver from the neck down. The face stays put.
        float loose = 1.0 - smoothstep(0.55, 0.85, position.y / uHeight);
        transformed.x += sin(position.y * 38.0 + uTime * 7.0) * 0.016 * loose;
        #include <project_vertex>
        vNormalView = normalize(transformedNormal);
        vView = -mvPosition.xyz;
        vUp = transformed.y / uHeight;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 uRim;
      varying vec3 vBind;
      varying vec3 vNormalView;
      varying vec3 vView;
      varying float vUp;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vView))), 1.6);
        // A ragged lower edge instead of a soft one.
        float tear = 0.07 * sin(vBind.x * 70.0) + 0.05 * sin(vBind.x * 31.0 + vBind.z * 47.0);
        float feet = smoothstep(0.06, 0.34, vUp + tear);
        // Dark inside, cold bright edge.
        vec3 colour = mix(vec3(0.07, 0.1, 0.15), uRim * 1.2, rim);
        gl_FragColor = vec4(colour, (0.72 + 0.28 * rim) * feet);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
