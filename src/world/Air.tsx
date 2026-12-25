'use client';
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { crowd } from '../game/crowd';
import { daylight, found, game, view } from '../game/run';
import { SOLIDS } from '../game/sim/map';
import { hero, sky, time } from './cold';

/* What hangs between the camera and the street: far hills, light under the trees, leaves in the wind, falling water, and a soft shade under every pair of feet. */
const PLANE = new THREE.PlaneGeometry(1, 1);
const VUV = 'varying vec2 vUv;';
const NOISE = 'float n1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.7) * 4358.5), fract(sin((i + 1.0) * 91.7) * 4358.5), f); }';
const clear = { value: 0 };

/** Three lines of hills and, once the air clears, the snow behind them. */
function hills() {
  const m = new THREE.Mesh(PLANE, new THREE.ShaderMaterial({
    depthWrite: false, uniforms: { uSky: sky, uClear: clear, uAt: { value: 0 } },
    vertexShader: VUV + 'void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: VUV + 'uniform vec3 uSky; uniform float uClear, uAt;' + NOISE + `
      float ridge(float x) { return n1(x) * 0.6 + n1(x * 2.3) * 0.27 + n1(x * 5.1) * 0.1 + n1(x * 13.0) * 0.04; }
      void main() {
        float x = (vUv.x - 0.5) * 230.0, y = vUv.y * 60.0, soft = 0.12;
        vec3 c = mix(uSky, uSky * vec3(0.72, 0.86, 1.06), smoothstep(14.0, 55.0, y));
        float peak = 13.0 + 17.0 * pow(ridge((x + uAt * 0.86) * 0.05 + 3.0), 1.4), rock = n1((x + uAt * 0.86) * 0.9 + y * 0.35) * 0.6 + n1(x * 2.1 - y * 1.3) * 0.4;
        vec3 snow = mix(uSky * vec3(0.78, 0.84, 0.95), vec3(1.12, 1.04, 0.95), smoothstep(0.35, 0.65, rock + (y - 17.0) * 0.03));
        c = mix(c, mix(c, snow, 0.16 + 0.55 * uClear), smoothstep(peak + soft, peak - soft, y) * smoothstep(9.0, 17.0, y));
        float far = 9.0 + 8.0 * ridge((x + uAt * 0.7) * 0.045 + 40.0), near = 5.5 + 7.0 * ridge((x + uAt * 0.5) * 0.06 + 80.0);
        c = mix(c, mix(uSky, vec3(0.2, 0.33, 0.45), 0.3 + 0.1 * uClear), smoothstep(far + soft, far - soft, y) * smoothstep(2.0, 11.0, y));
        c = mix(c, mix(uSky, vec3(0.13, 0.27, 0.27), 0.42 + 0.12 * uClear), smoothstep(near + soft, near - soft, y) * smoothstep(0.0, 9.0, y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  m.scale.set(230, 60, 1);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/** Beams that fall through the crowns, from the side of the sun. */
function beams() {
  const spots = SOLIDS.filter((s) => s.kind === 'tree').map((s) => [s.x + 0.8, s.z + 1.2]);
  const m = new THREE.InstancedMesh(PLANE, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: time, uClear: clear },
    vertexShader: VUV + 'varying float vId; void main() { vUv = uv; vId = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: VUV + 'varying float vId; uniform float uTime, uClear;' + NOISE + `
      void main() {
        float side = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x), rays = 0.35 + 0.65 * n1(vUv.x * 7.0 + vId + uTime * 0.12);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * side * rays * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.6, vUv.y) * (0.13 + 0.1 * uClear), 1.0);
      }`,
  }), spots.length);
  const d = new THREE.Object3D();
  spots.forEach(([x, z], i) => { d.position.set(x, 2.5, z); d.rotation.set(0, 0, -0.62); d.scale.set(1.5 + (i % 3) * 0.5, 7, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.frustumCulled = false;
  return m;
}

const LEAVES = 110;
/** Leaves and jacaranda petals, moved by the graphics card alone. They wrap around him, so the air is never empty. */
function drift() {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = PLANE.index;
  geo.setAttribute('position', PLANE.getAttribute('position'));
  geo.instanceCount = LEAVES;
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LEAVES * 4 }, (_, i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1), 4));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uTime: time, uHero: hero, uSky: sky },
    vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec3 uHero; varying vec3 vC; varying vec2 vP; varying float vA;
      void main() {
        vec3 box = vec3(26.0, 5.0, 15.0), p = aSeed.xyz * box + vec3(-0.55, -0.42 - 0.25 * aSeed.w, 0.12) * uTime;
        p.x += sin(uTime * 0.9 + aSeed.w * 40.0) * 0.5; p.z += cos(uTime * 0.7 + aSeed.x * 40.0) * 0.35;
        vec3 mid = vec3(uHero.x, 2.5, uHero.z - 1.5);
        p = mod(p - mid + box * 0.5, box) - box * 0.5 + mid;
        float a = uTime * (1.2 + aSeed.x * 1.6) + aSeed.y * 6.0, b = uTime * (0.8 + aSeed.z) + aSeed.w * 6.0, s = 0.07 + 0.06 * aSeed.w;
        vec2 q = position.xy * s;
        vec3 o = vec3(q.x * cos(a) - q.y * sin(a) * sin(b), q.x * sin(a) + q.y * cos(a) * sin(b), q.y * cos(b));
        vC = p.x > 80.0 ? mix(vec3(0.36, 0.22, 0.72), vec3(0.6, 0.45, 0.95), aSeed.w) : p.x > 42.0 ? mix(vec3(0.9, 0.5, 0.12), vec3(0.95, 0.75, 0.3), aSeed.w) : mix(vec3(0.3, 0.45, 0.1), vec3(0.75, 0.6, 0.15), aSeed.w);
        vP = position.xy * 2.0; vA = smoothstep(0.0, 0.5, p.y) * smoothstep(5.0, 4.2, p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + o, 1.0);
      }`,
    fragmentShader: 'uniform vec3 uSky; varying vec3 vC; varying vec2 vP; varying float vA; void main() { if (abs(vP.y) > (1.0 - vP.x * vP.x) * 0.62) discard; gl_FragColor = vec4(mix(vC, uSky, 0.15), vA); }',
  }));
  m.frustumCulled = false;
  return m;
}

/** Thin curtains of water between the bowls of the fountain. */
function water() {
  const at = SOLIDS.find((s) => s.kind === 'fountain')!, group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time, uSky: sky },
    vertexShader: VUV + 'void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: VUV + 'uniform float uTime; uniform vec3 uSky;' + NOISE + 'void main() { float s = n1(vUv.x * 64.0) * 0.6 + n1(vUv.x * 150.0) * 0.4, f = n1(vUv.y * 6.0 + uTime * 5.0 + s * 9.0); gl_FragColor = vec4(uSky * 1.25 + 0.1, smoothstep(0.5, 0.95, s * 0.75 + f * 0.4) * 0.75); }',
  });
  for (const [r, top, foot] of [[0.98, 1.38, 0.4], [0.45, 2, 1.36]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.16, top - foot, 28, 1, true), mat);
    c.position.set(at.x, (top + foot) / 2, at.z);
    group.add(c);
  }
  return group;
}

const FEET = 80;
/** One soft dark spot for everybody on the street. Shadows from the sun fall far away; this one keeps people on the ground. */
function feet() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(14,18,28,0.75)'); f.addColorStop(0.5, 'rgba(14,18,28,0.35)'); f.addColorStop(1, 'rgba(14,18,28,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  const m = new THREE.InstancedMesh(PLANE.clone().rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), FEET);
  m.frustumCulled = false;
  return m;
}
const spot = new THREE.Matrix4();

export default function Air() {
  const parts = useMemo(() => ({ hills: hills(), beams: beams(), drift: drift(), water: water(), feet: feet() }), []);
  useEffect(() => () => Object.values(parts).forEach((p) => p.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.geometry !== PLANE) m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  })), [parts]);
  useFrame(({ camera }) => {
    clear.value = daylight() ? 1 : game.phase === 'replay' ? 0 : Math.min(1, 0.075 * found.length);
    parts.hills.position.set(camera.position.x, 12, camera.position.z - 78);
    (parts.hills.material as THREE.ShaderMaterial).uniforms.uAt.value = camera.position.x;
    let n = 0;
    const put = (x: number, z: number, s: number) => { if (n < FEET && Math.abs(x - view.player.x) < 21) parts.feet.setMatrixAt(n++, spot.makeScale(s, 1, s).setPosition(x, 0.034, z)); };
    put(view.player.x, view.player.z, 1.25);
    view.ghosts.forEach((g, i) => put(g.x, g.z, 1.2 * (game.ghosts[i]?.size ?? 1)));
    crowd.at.forEach((b) => put(b.x, b.z, 1.15));
    parts.feet.count = n;
    parts.feet.instanceMatrix.needsUpdate = true;
  });
  return <>{Object.entries(parts).map(([name, p]) => <primitive key={name} object={p} />)}</>;
}
