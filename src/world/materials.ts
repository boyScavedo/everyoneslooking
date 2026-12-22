import * as THREE from 'three';
import { COLOURS } from './look';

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
 * The hibiscus shirt. On the Kenney mini characters, joints 3 to 5 are torso and arms,
 * and the shirt uses the texture swatch at u = 0.59 (checked on character-male-a only).
 */
export function markShirt(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const marked = geometry.clone();
  const uv = marked.getAttribute('uv');
  const joints = marked.getAttribute('skinIndex');
  const shirt = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) {
    const joint = joints.getX(i);
    shirt[i] = joint >= 3 && joint <= 5 && Math.abs(uv.getX(i) - 0.59) < 0.03 ? 1 : 0;
  }
  marked.setAttribute('aShirt', new THREE.BufferAttribute(shirt, 1));
  return marked;
}

/** Swaps the model's brown swatches for his own skin colour and keeps their shading. No other swatch is this red. */
const LIGHTER = 'if (diffuseColor.r > 0.1 && diffuseColor.r > diffuseColor.g * 2.2) diffuseColor.rgb = uSkin * mix(0.82, 1.0, smoothstep(0.2, 0.42, diffuseColor.r));';
export function skinMaterial(source: THREE.Material): THREE.Material {
  const material = source.clone();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSkin = { value: new THREE.Color(COLOURS.skin) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkin;').replace('#include <color_fragment>', '#include <color_fragment>\n' + LIGHTER);
  };
  material.customProgramCacheKey = () => 'skin';
  return material;
}

export function shirtMaterial(source: THREE.Material): THREE.Material {
  const material = source.clone() as THREE.MeshStandardMaterial;
  material.roughness = 1;
  material.metalness = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSkin = { value: new THREE.Color(COLOURS.skin) };
    shader.uniforms.uShirt = { value: new THREE.Color(COLOURS.shirt) };
    shader.uniforms.uFlower = { value: new THREE.Color(COLOURS.flower) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aShirt;\nvarying float vShirt;\nvarying vec3 vBind;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShirt = aShirt;\nvBind = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSkin;
        uniform vec3 uShirt;
        uniform vec3 uFlower;
        varying float vShirt;
        varying vec3 vBind;
        // Five-petal flowers on a staggered grid.
        float flowers(vec2 p) {
          p *= 13.0;
          p.x += step(1.0, mod(p.y, 2.0)) * 0.5;
          vec2 q = fract(p) - 0.5;
          float r = 0.27 + 0.11 * cos(5.0 * atan(q.y, q.x));
          return step(length(q), r) * step(0.07, length(q));
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${LIGHTER}
        if (vShirt > 0.5) diffuseColor.rgb = mix(uShirt, uFlower, flowers(vec2(vBind.x + vBind.z, vBind.y)));`,
      )
      // A little self-light so the pink does not turn muddy in the cold light.
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nif (vShirt > 0.5) totalEmissiveRadiance += diffuseColor.rgb * 0.3;',
      );
  };
  material.customProgramCacheKey = () => 'shirt';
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
