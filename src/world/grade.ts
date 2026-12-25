import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** The last step of every picture: a film curve, cool shade and warm light, dark corners. Fear drains it and pulls the edges apart. */
export function gradePass(): ShaderPass {
  return new ShaderPass({
    name: 'Grade',
    uniforms: { tDiffuse: { value: null }, uFear: { value: 0 }, uTime: { value: 0 }, uMist: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uFear, uTime, uMist; varying vec2 vUv;
      void main() {
        vec2 d = vUv - 0.5; float r = dot(d, d);
        vec2 off = d * r * 0.022 * uFear;
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        if (uFear > 0.02) { c.r = texture2D(tDiffuse, vUv - off).r; c.b = texture2D(tDiffuse, vUv + off).b; }
        c = max(c, 0.0) * 0.74;
        c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c *= mix(vec3(0.93, 0.98, 1.1), vec3(1.05, 1.0, 0.93), smoothstep(0.05, 0.65, l));
        c = mix(vec3(l), c, 1.12 - 1.6 * uFear * r);
        c *= 1.0 - r * (0.55 + 0.75 * uFear);
        c = mix(c, vec3(0.2, 0.235, 0.275), uMist); // between two scenes
        c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012; // breaks up bands in the fog
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
