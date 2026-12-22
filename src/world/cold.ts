import * as THREE from 'three';
/** How much colour the whole street has kept from earlier days, 0 to 1. */
export const warmth = { value: 0 };
// Colour is earned: everything is cold grey except inside the circles (x, z, radius) around people he faced.
export const circles = { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) };
/** Where he is. Whatever stands between him and the camera opens up around him. */
export const hero = { value: new THREE.Vector3() };
export function chill(material: THREE.Material): THREE.Material {
  const m = material.clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uCircles = circles;
    s.uniforms.uWarm = warmth;
    s.uniforms.uHero = hero;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uCircles[8]; uniform float uWarm; uniform vec3 uHero;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 toHero = uHero - cameraPosition; float along = dot(vWp - cameraPosition, toHero) / dot(toHero, toHero);
      float off = distance(vWp, cameraPosition + toHero * along);
      if (vWp.y > 0.9 && along < 0.9 && off < 1.1 + 0.6 * fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5)) discard;
      float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); float k = uWarm;
      for (int i = 0; i < 8; i++) k = max(k, 1.0 - smoothstep(uCircles[i].z * 0.7, uCircles[i].z + 0.001, distance(vWp.xz, uCircles[i].xy)));
      diffuseColor.rgb = mix(vec3(0.62, 0.72, 0.84) * (g * 0.75 + 0.06), diffuseColor.rgb, k);`);
  };
  return m;
}
