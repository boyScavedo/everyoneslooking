import * as THREE from 'three';
// Colour is earned: everything is cold grey except inside the circles (x, z, radius) around people he faced.
export const circles = { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) };
export function chill(material: THREE.Material): THREE.Material {
  const m = material.clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uCircles = circles;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uCircles[8];').replace('#include <map_fragment>', `#include <map_fragment>
      float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); float k = 0.0;
      for (int i = 0; i < 8; i++) k = max(k, 1.0 - smoothstep(uCircles[i].z * 0.7, uCircles[i].z + 0.001, distance(vWp.xz, uCircles[i].xy)));
      diffuseColor.rgb = mix(vec3(0.62, 0.72, 0.84) * (g * 0.75 + 0.06), diffuseColor.rgb, k);`);
  };
  return m;
}
