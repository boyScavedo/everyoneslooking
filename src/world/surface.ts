import * as THREE from 'three';
import { DOOR, SOLIDS } from '../game/sim/map';

/*
 * What things are made of. The town is boxes in plain colours; the shader draws the bricks, slabs, grain and wear
 * on them from the world position, so nothing has to be unwrapped or downloaded.
 */
const ID = { plain: 0, pave: 1, bricks: 2, grass: 3, stone: 4, wall: 5, wood: 6, plaster: 7, roof: 8, asphalt: 9, lattice: 10, water: 11, hedge: 12, cloth: 13 };
/** The colour in Town.tsx says the material too. */
const SURFACE: Record<string, number> = {
  '#CDBB98': ID.pave, '#A99A7F': ID.stone, '#B9BDBF': ID.stone, '#D9D2C2': ID.stone, '#C98D6B': ID.bricks, '#6E8F4B': ID.grass, '#5B7F3A': ID.grass,
  '#4A535E': ID.asphalt, '#4F7A3A': ID.hedge, '#C9705A': ID.wall, '#8C5A41': ID.wall, '#B5654A': ID.wall, '#A85842': ID.wall, '#C47A58': ID.wall,
  '#A8703F': ID.wood, '#6B4A35': ID.wood, '#4B3328': ID.wood, '#4A3020': ID.wood, '#B98A56': ID.wood, '#5A4532': ID.wood,
  '#D9A066': ID.plaster, '#8A6F8F': ID.plaster, '#E2CFA8': ID.plaster, '#D8B48C': ID.plaster, '#9A8573': ID.plaster, '#EFE8D8': ID.plaster,
  '#8E4B3A': ID.roof, '#5C4860': ID.roof, '#2E1C14': ID.lattice, '#5F93A8': ID.water, '#D9573F': ID.cloth, '#3E6BB5': ID.cloth, '#2F8D79': ID.cloth, '#E0A63F': ID.cloth,
};
export const surfaceOf = (colour: string) => SURFACE[colour.toUpperCase()] ?? ID.plain;

/** Four tileable noises in one small texture: wide, fine, very soft, white. */
function noise(): THREE.DataTexture {
  const N = 256, data = new Uint8Array(N * N * 4);
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layer = (start: number, octaves: number) => {
    const out = new Float32Array(N * N);
    for (let o = 0, cells = start, gain = 1; o < octaves; o++, cells *= 2, gain *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, roll), step = cells / N;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x * step, v = y * step, i = Math.floor(u), j = Math.floor(v), i1 = (i + 1) % cells, j1 = ((j + 1) % cells) * cells;
        const a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), j0 = j * cells;
        out[y * N + x] += gain * ((grid[j0 + i] * (1 - s) + grid[j0 + i1] * s) * (1 - t) + (grid[j1 + i] * (1 - s) + grid[j1 + i1] * s) * t);
      }
    }
    let lo = Infinity, hi = -Infinity;
    for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return out.map((v) => (v - lo) / (hi - lo));
  };
  [layer(4, 5), layer(32, 3), layer(3, 2), layer(256, 1)].forEach((l, c) => l.forEach((v, i) => { data[i * 4 + c] = v * 255; }));
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 2;
  t.needsUpdate = true;
  return t;
}

const MAP = { x: -14, z: -9.5, w: 140, d: 19 };
/** Soft shade on the ground beside everything that stands on it, drawn once from the same list the walking uses. */
function shade(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), S = 10;
  c.width = MAP.w * S; c.height = MAP.d * S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(S, 0, 0, S, -MAP.x * S, -MAP.z * S);
  const strip = (x: number, z: number, w: number, d: number, dx: number, dz: number, dark: number) => {
    const f = g.createLinearGradient(dx < 0 ? x + w : x, dz < 0 ? z + d : z, dx > 0 ? x + w : x, dz > 0 ? z + d : z);
    f.addColorStop(0, 'rgba(24,30,44,' + dark + ')');
    f.addColorStop(1, 'rgba(24,30,44,0)');
    g.fillStyle = f;
    g.fillRect(x, z, w, d);
  };
  strip(40, -8.7, 78, 1.9, 0, 1, 0.75); // foot of the houses and the college
  strip(40, 7.4, 78, 1, 0, -1, 0.5);
  strip(-2, -7.8, 42, 0.7, 0, 1, 0.6);
  for (const s of [-1, 1]) strip(-2, s * 3.2 - (s < 0 ? 0 : 0.45), 42, 0.45, 0, -s, 0.4);
  strip(116.3, -9, 1.4, 18, -1, 0, 0.5);
  strip(-1.7, -6, 1, 5, 1, 0, 0.6);
  for (const o of SOLIDS) {
    const R = o.r * 1.35 + 0.45, f = g.createRadialGradient(o.x, o.z, 0, o.x, o.z, R);
    f.addColorStop(0, 'rgba(24,30,44,0.8)');
    f.addColorStop(Math.min(0.8, o.r / R), 'rgba(24,30,44,0.55)');
    f.addColorStop(1, 'rgba(24,30,44,0)');
    g.fillStyle = f;
    g.fillRect(o.x - R, o.z - R, R * 2, R * 2);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = '#fff'; // the edge pixels repeat outside the map
  g.lineWidth = 4;
  g.strokeRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  return t;
}

let made: { uNoise: { value: THREE.Texture }; uShade: { value: THREE.Texture } } | undefined;
export const textures = () => (made ??= { uNoise: { value: noise() }, uShade: { value: shade() } });

export const SURFACE_PARS = /* glsl */ `
varying float vMat;
uniform sampler2D uNoise, uShade;
uniform float uTime;
float hash21(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/** x: 1 in the joint, y: a random tone for each piece. Joints fade out before they are thinner than a pixel. */
vec2 laid(vec2 uv, vec2 size, float bond, float gap, vec2 px) {
  vec2 p = uv / size;
  p.x += bond * floor(p.y);
  vec2 c = floor(p), f = (p - c) * size, d = min(f, size - f);
  vec2 j = (1.0 - smoothstep(vec2(gap) - px * 0.5, vec2(gap) + px, d)) * (1.0 - 0.85 * smoothstep(gap * 1.5, gap * 9.0, px));
  return vec2(max(j.x, j.y), hash21(c));
}
`;

/** Runs after the plain colour is known. Leaves sH (height in metres) and sWet for the lighting. */
export const SURFACE_COLOUR = /* glsl */ `
float sH = 0.0, sWet = 0.0;
{
  int id = int(vMat + 0.5);
  vec3 face = abs(normalize(cross(dFdx(vWp), dFdy(vWp))));
  bool flatUp = face.y > 0.6;
  vec2 uv = flatUp ? vWp.xz : face.x > face.z ? vWp.zy : vWp.xy;
  vec2 px = max(fwidth(uv), vec2(0.0005));
  vec4 wide = texture2D(uNoise, uv * 0.11), fine = texture2D(uNoise, uv * 0.9);
  vec3 c = diffuseColor.rgb;
  if (id == 1) {
    vec2 t = laid(uv, vec2(1.15, 0.78), 0.5, 0.016, px);
    c *= (0.74 + 0.36 * t.y) * (0.7 + 0.6 * wide.r) * (0.9 + 0.2 * fine.g);
    c = mix(c, vec3(0.09, 0.12, 0.045) * (0.6 + wide.b), t.x * 0.85);
    sH = (1.0 - t.x) * 0.014 + fine.g * 0.006 + t.y * 0.004;
    sWet = smoothstep(0.6, 0.72, texture2D(uNoise, uv * 0.031 + 0.37).b);
  } else if (id == 2) {
    vec2 t = laid(uv, vec2(0.46, 0.23), 0.5, 0.011, px);
    c *= (0.62 + 0.62 * t.y) * (0.72 + 0.56 * wide.r);
    c = mix(c, vec3(0.2, 0.15, 0.12), t.x * 0.75);
    sH = (1.0 - t.x) * 0.011 + fine.g * 0.004 + t.y * 0.005;
    sWet = smoothstep(0.62, 0.72, texture2D(uNoise, uv * 0.034 + 0.11).b);
  } else if (id == 3) {
    c = mix(c * vec3(0.55, 0.62, 0.5), c * vec3(1.3, 1.16, 0.72), smoothstep(0.25, 0.75, wide.r)) * (0.62 + 0.76 * fine.g);
    sH = fine.g * 0.03;
  } else if (id == 4) {
    vec2 t = laid(uv, flatUp ? vec2(1.9, 1.25) : vec2(0.9, 0.45), 0.5, 0.012, px);
    c *= (0.82 + 0.26 * t.y) * (0.76 + 0.46 * wide.r) * (0.93 + 0.14 * fine.r);
    c = mix(c, vec3(0.22, 0.21, 0.18), t.x * 0.7);
    sH = (1.0 - t.x) * 0.01 + fine.r * 0.004;
    sWet = flatUp ? smoothstep(0.62, 0.72, texture2D(uNoise, uv * 0.029 + 0.73).b) : 0.0;
  } else if (id == 5) {
    vec2 t = laid(uv, vec2(0.34, 0.115), 0.5, 0.009, px);
    c *= (0.6 + 0.7 * t.y) * (0.7 + 0.6 * wide.r);
    c = mix(c, vec3(0.42, 0.36, 0.3), t.x * 0.6);
    sH = (1.0 - t.x) * 0.01 + t.y * 0.004;
  } else if (id == 6) {
    float grain = texture2D(uNoise, uv * vec2(0.35, 5.0)).r;
    c *= 0.55 + 0.85 * grain;
    sH = grain * 0.008;
  } else if (id == 7) {
    float drip = texture2D(uNoise, uv * vec2(0.7, 0.07)).r;
    c *= (0.66 + 0.5 * wide.r) * (0.76 + 0.42 * drip) * (0.95 + 0.1 * fine.g);
    sH = fine.r * 0.006;
  } else if (id == 8) {
    vec2 r = vec2(uv.x, face.y > 0.6 ? vWp.z : vWp.y * 1.4);
    vec2 t = laid(r, vec2(0.24, 0.3), 0.5, 0.014, max(fwidth(r), vec2(0.0005)));
    c *= (0.55 + 0.8 * t.y) * (0.75 + 0.5 * wide.r) * (1.0 - 0.6 * t.x);
    sH = (1.0 - t.x) * 0.02 + abs(fract(r.x / 0.24) - 0.5) * 0.03;
  } else if (id == 9) {
    c *= (0.6 + 0.7 * wide.r) * (0.75 + 0.5 * fine.g);
    sH = fine.g * 0.006;
    sWet = smoothstep(0.5, 0.68, texture2D(uNoise, uv * 0.04).b);
  } else if (id == 10) {
    vec2 q = abs(fract(vec2(uv.x + uv.y, uv.x - uv.y) * 5.5) - 0.5), w = fwidth(uv) * 11.0;
    float bar = 1.0 - smoothstep(0.13, 0.13 + max(w.x, 0.02), min(q.x, q.y));
    c = mix(vec3(0.018, 0.012, 0.01), c * 3.2, bar);
    sH = bar * 0.02;
  } else if (id == 11) {
    float r1 = texture2D(uNoise, uv * 0.55 + vec2(uTime * 0.05, uTime * 0.035)).g, r2 = texture2D(uNoise, uv * 0.8 - vec2(uTime * 0.045, -uTime * 0.03)).g;
    sH = (r1 + r2) * 0.03;
    sWet = 1.0;
  } else if (id == 12) {
    c *= (0.35 + 1.0 * fine.g) * (0.7 + 0.6 * wide.r);
    sH = fine.g * 0.06;
  } else if (id == 13) {
    c = mix(c, vec3(0.86, 0.8, 0.68), step(0.5, fract(uv.x * 1.6)) * 0.85) * (0.85 + 0.3 * wide.r);
  } else {
    c *= 0.88 + 0.24 * wide.r;
  }
  // Dirt climbs walls from the ground, and what stands on the ground shades it.
  if (!flatUp && id != 11) c *= mix(0.5, 1.0, smoothstep(0.0, 1.3, vWp.y + 0.35 * wide.r));
  if (vWp.y < 0.25 && flatUp) c *= texture2D(uShade, (vWp.xz - vec2(${MAP.x.toFixed(1)}, ${MAP.z.toFixed(1)})) / vec2(${MAP.w.toFixed(1)}, ${MAP.d.toFixed(1)})).rgb;
  if (!flatUp && id != 11) sWet = 0.0;
  c *= 1.0 - 0.5 * sWet;
  if (id != 11) sH *= 1.0 - sWet;
  diffuseColor.rgb = c;
}
`;

/** Bumps from the height, as three's own bump map does it. */
export const SURFACE_NORMAL = /* glsl */ `
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (clamp(dFdx(sH), -0.02, 0.02) * r1 + clamp(dFdy(sH), -0.02, 0.02) * r2));
}
`;
/** Wet ground gives the sky back, most of all at a low angle. The lit window of the last house warms what is near it. */
export const SURFACE_GLOW = /* glsl */ `
totalEmissiveRadiance += uSky * sWet * (0.07 + 0.75 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0));
vec3 lamp = vWp - vec3(${(DOOR.x + 1.3).toFixed(1)}, 1.6, ${(DOOR.z + 0.6).toFixed(1)});
totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.26) * 2.2 * pow(saturate(1.0 - dot(lamp, lamp) / 42.0), 2.0);
`;
/** The sun in the puddles. There is one sun, so directLight still holds it, shadow and all. */
export const SURFACE_SUN = /* glsl */ `
if (sWet > 0.0) reflectedLight.directDiffuse += directLight.color * sWet * 0.9 * pow(saturate(dot(normal, normalize(directLight.direction + geometryViewDir))), 160.0);
`;
