'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DOOR, GATE_HALF, GATE_X, SOLIDS } from '../game/sim/map';
import { chill } from './cold';
import { surfaceOf } from './surface';
import { bush, cardTexture, fallen, flagLine, flowers, grass, hedgeTop, tree } from './plants';
import type { Card } from './plants';
import { house, temple } from './houses';

const M = {
  parasolA: '/models/buildings/detail-parasol-a.glb',
  parasolB: '/models/buildings/detail-parasol-b.glb',
  pot: '/models/tea-shop/pot.glb',
  cup: '/models/tea-shop/cup-tea.glb',
  mug: '/models/tea-shop/mug.glb',
  donut: '/models/tea-shop/donut.glb',
  lamp: '/models/street/streetlight-single.glb',
  bike: '/models/street/bicycle.glb',
  taxi: '/models/street/taxi.glb',
  bus: '/models/street/school-bus.glb',
};
const PATHS = Object.values(M);

type V3 = [number, number, number];
const NORTH = -8.6; // front line of the houses
const CHUNK = 30; // metres of street per merged mesh, so what is off screen is not drawn

/** Collects everything that never moves and merges it into a few meshes per stretch of street. */
class Builder {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  private maps = new Map<string, THREE.Material>();
  private cards = new Map<string, { position: number[]; normal: number[]; uv: number[]; color: number[]; aWind: number[]; index: number[] }>();
  constructor(private scene: (path: string) => THREE.Object3D) {}

  private push(kind: string, geo: THREE.BufferGeometry, x: number) {
    const key = kind + '|' + Math.floor(x / CHUNK);
    const list = this.parts.get(key);
    if (list) list.push(geo);
    else this.parts.set(key, [geo]);
  }

  /** A shape in one plain colour. */
  add(geo: THREE.BufferGeometry, colour: string, at: V3, rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], kind = 'flat') {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
    paint(g, new THREE.Color(colour), surfaceOf(colour));
    this.push(kind, g, at[0]);
  }
  /** One flat card out of the plants' picture. */
  card(c: Card) {
    // Grass and petals are too small for a shadow, so they stay out of the shadow pass.
    const key = (c.at[1] < 0.45 && c.h < 0.5 ? 'low|' : 'high|') + Math.floor(c.at[0] / CHUNK);
    let l = this.cards.get(key);
    if (!l) this.cards.set(key, (l = { position: [], normal: [], uv: [], color: [], aWind: [], index: [] }));
    const first = l.position.length / 3, u = (c.cell % 2) / 2, v = c.cell < 2 ? 0.5 : 0;
    TURN.set(c.rot[0], c.rot[1], c.rot[2], 'YXZ');
    for (const [x, y] of CORNERS) {
      SPOT.set((x - 0.5) * c.w, (y - 0.5) * c.h, 0).applyEuler(TURN);
      l.position.push(c.at[0] + SPOT.x, c.at[1] + SPOT.y, c.at[2] + SPOT.z);
      l.normal.push(c.normal?.x ?? 0, c.normal?.y ?? 1, c.normal?.z ?? 0);
      l.uv.push(u + x / 2, v + y / 2);
      l.color.push(c.colour.r, c.colour.g, c.colour.b);
      l.aWind.push(c.wind[y ? 0 : 1]);
    }
    l.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  box(at: V3, size: V3, colour: string, rot?: V3) {
    // Long slabs are cut, so each stretch of street owns its own piece.
    if (size[0] > CHUNK) {
      const n = Math.ceil(size[0] / CHUNK), w = size[0] / n;
      for (let i = 0; i < n; i++) this.add(BOX, colour, [at[0] - size[0] / 2 + w * (i + 0.5), at[1], at[2]], rot, [w, size[1], size[2]]);
    } else this.add(BOX, colour, at, rot, size);
  }
  /** Unlit: windows and bulbs. */
  glow(at: V3, size: [number, number], colour: string) {
    this.add(PLANE, colour, at, [0, 0, 0], [size[0], size[1], 1], 'glow');
  }

  /** A model, bottom on y, centred. front puts its front face at that z. */
  model(path: string, at: V3, o: { w?: number; h?: number; ry?: number; front?: boolean }) {
    const src = this.scene(path);
    src.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(src);
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const sx = o.w ? o.w / size.x : (o.h ?? 1) / size.y;
    const sy = o.h ? o.h / size.y : sx;
    const place = new THREE.Matrix4().makeTranslation(...at)
      .multiply(new THREE.Matrix4().makeRotationY(o.ry ?? 0))
      .multiply(new THREE.Matrix4().makeScale(sx, sy, sx))
      .multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, o.front ? -box.max.z : -mid.z));
    src.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as THREE.MeshStandardMaterial;
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(place, mesh.matrixWorld));
      if (material.map) {
        const kit = path.split('/')[2];
        if (!this.maps.has(kit)) this.maps.set(kit, material);
        strip(g, ['position', 'normal', 'uv']);
        this.push(kit, g, at[0]);
      } else {
        paint(g, material.color, 0);
        this.push('flat', g, at[0]);
      }
    });
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    const flat = chill(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), 'surface');
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const kits = new Map([...this.maps].map(([kit, m]) => {
      const cold = chill(m) as THREE.MeshStandardMaterial;
      cold.roughness = 1;
      cold.metalness = 0;
      return [kit, cold] as const;
    }));
    for (const [key, list] of this.parts) {
      const kind = key.split('|')[0];
      const geo = mergeGeometries(list);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(geo, kind === 'flat' ? flat : kind === 'glow' ? glow : kits.get(kind));
      mesh.castShadow = mesh.receiveShadow = kind !== 'glow';
      group.add(mesh);
    }
    if (this.cards.size) {
      const leaf = chill(new THREE.MeshLambertMaterial({ map: cardTexture(), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }), 'leaf');
      for (const [key, l] of this.cards) {
        const geo = new THREE.BufferGeometry();
        for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aWind', 1]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(l[name], size));
        geo.setIndex(l.index);
        const mesh = new THREE.Mesh(geo, leaf);
        mesh.castShadow = key.startsWith('high');
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    return group;
  }
}

function strip(g: THREE.BufferGeometry, keep: string[]) {
  for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
}
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
const TURN = new THREE.Euler(), SPOT = new THREE.Vector3();
function paint(g: THREE.BufferGeometry, c: THREE.Color, surface: number) {
  strip(g, ['position', 'normal']);
  const n = g.getAttribute('position').count, data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n).fill(surface), 1));
}

const BOX = new THREE.BoxGeometry(1, 1, 1);
const PLANE = new THREE.PlaneGeometry(1, 1);
const BALL = new THREE.IcosahedronGeometry(1, 1);
const POLE = new THREE.CylinderGeometry(1, 1, 1, 8);
const DISC = new THREE.CylinderGeometry(1, 1, 1, 24);

const GREENS = [['#5E9B45', '#7CB856', '#93BF5A'], ['#4F8B4C', '#6DAA57', '#86B04E'], ['#8E6BD8', '#A98BEA', '#C3A6F2']];

/** Two bowls and a basin. The water that falls between them is in Air.tsx. */
function fountain(b: Builder, x: number, z: number) {
  const turned = (points: [number, number][], n = 20) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
  b.add(turned([[1.95, 0], [1.95, 0.42], [2.02, 0.44], [2.02, 0.56], [1.62, 0.56], [1.62, 0.1]], 16), '#A99A7F', [x, 0, z]);
  b.add(DISC, '#5F93A8', [x, 0.4, z], [0, 0, 0], [1.64, 0.02, 1.64]);
  b.add(turned([[0.42, 0.1], [0.3, 0.5], [0.2, 0.8], [0.26, 1.1], [0.95, 1.3], [1, 1.4], [0.9, 1.4], [0.3, 1.24]]), '#A99A7F', [x, 0, z]);
  b.add(DISC, '#5F93A8', [x, 1.36, z], [0, 0, 0], [0.9, 0.02, 0.9]);
  b.add(turned([[0.14, 1.3], [0.12, 1.75], [0.44, 1.95], [0.46, 2.02], [0.1, 1.98], [0.09, 2.25], [0, 2.32]], 14), '#A99A7F', [x, 0, z]);
}
function bench(b: Builder, x: number, z: number, flip: boolean) {
  const back = flip ? 0.24 : -0.24;
  b.box([x, 0.45, z], [1.7, 0.08, 0.5], '#A8703F');
  b.box([x, 0.78, z + back], [1.7, 0.36, 0.07], '#A8703F');
  for (const s of [-0.65, 0.65]) b.box([x + s, 0.22, z], [0.08, 0.44, 0.46], '#39424C');
}
function build(b: Builder) {
  // Ground. The park is lawn with a paved way, the yard is brick, the courtyard is pale stone.
  b.box([42, -0.35, -12], [206, 0.5, 60], '#6E8F4B');
  b.box([19, -0.05, 0], [42, 0.1, 6.4], '#CDBB98');
  b.box([23, -0.045, -5], [9, 0.1, 6.6], '#CDBB98');
  b.box([60, -0.05, -0.4], [40, 0.1, 17.2], '#C98D6B');
  b.box([101, -0.05, -0.4], [42, 0.1, 17.2], '#D9D2C2');
  b.box([-6, -0.05, 0], [10, 0.1, 6.4], '#CDBB98');
  for (const z of [-3.2, 3.2]) b.box([19, 0.05, z], [42, 0.12, 0.18], '#A99A7F');

  // South edge, close to the camera: low only, so it never hides him.
  b.box([19, 0.35, 8.6], [44, 0.7, 0.8], '#4F7A3A');
  b.box([60, 0.25, 8.5], [40, 0.5, 0.35], '#8C5A41');
  b.box([101, 0.3, 8.6], [42, 0.6, 0.8], '#4F7A3A');
  hedgeTop(b, -3, 41, 0.7, 8.6, 0.8, 21);
  hedgeTop(b, 80, 122, 0.6, 8.6, 0.8, 23);
  // Lawn on both sides of the way, but not under the fountain square or the flowers.
  const lawn = (x: number, z: number) => !(x > 18.4 && x < 27.6 && z < 0) && !(x < -1.4 && z < 0);
  grass(b, -4, 40.6, 3.3, 8.3, 8, lawn, 31);
  grass(b, -4, 40.6, -7.8, -3.3, 9, lawn, 37);

  // Park: hedge, then the road he does not walk on, then houses across it.
  b.box([17, 0.45, -8.2], [46, 0.9, 0.7], '#4F7A3A');
  hedgeTop(b, -6, 40, 0.9, -8.2, 0.7, 27);
  b.box([-9, -0.04, -12.6], [104, 0.1, 6.4], '#4A535E');
  for (let x = -59; x < 41; x += 3.4) b.box([x, 0.02, -12.6], [1.6, 0.01, 0.14], '#E8E4D8');
  b.box([-10, 0.02, -9.1], [100, 0.16, 0.9], '#B9BDBF');
  b.box([-10, 0.02, -16.8], [100, 0.16, 2], '#B9BDBF');
  for (let i = -3; i < 8; i++) if (i !== 5) house(b, -13 + i * 7, -17.6, 6.5, 2, 40 + i, i % 3 === 0);
  temple(b, 22, -27, 1.25);
  // The road goes under the first tea house. Cars come and go through this opening.
  b.box([46.9, 2.3, -12.6], [12, 4.6, 7], '#9A8573');
  b.box([40.86, 1.75, -12.6], [0.08, 3.5, 6], '#1B2128');
  b.box([40.84, 3.65, -12.6], [0.3, 0.35, 6.6], '#EFE8D8');
  flowers(b, 6.5, 4.1, 3.4, 0.9, 3);
  flowers(b, 24, 4.1, 5, 0.9, 5);
  flowers(b, 33, -4.1, 4, 0.9, 7);
  flowers(b, 12, -4.1, 3.4, 0.9, 9);

  // His home, where the day starts.
  b.box([-4.2, 2.4, -3.6], [5, 4.8, 5], '#D9A066');
  b.add(new THREE.ConeGeometry(4.4, 2, 4), '#8E4B3A', [-4.2, 5.8, -3.6], [0, Math.PI / 4, 0]);
  b.box([-3.4, 1.15, -1.08], [1.1, 2.3, 0.08], '#3E6B8A');
  b.box([-5.4, 1.9, -1.08], [1.2, 1.1, 0.08], '#E8E4D8');

  // Tea yard: shop fronts with awnings. The therapist's door sits between them.
  for (let i = 0; i < 6; i++) {
    const x = 43.6 + i * 6.6;
    if (Math.abs(x - DOOR.x) < 4.2) continue;
    house(b, x, NORTH, 6.4, 2, 61 + i, true);
  }
  const wall = DOOR.z - 0.9;
  b.box([DOOR.x, 3, wall - 1.5], [7, 6, 3], '#8A6F8F');
  b.box([DOOR.x, 6.2, wall - 1.4], [7.5, 0.4, 3.5], '#5C4860');
  b.box([DOOR.x - 0.9, 1.2, wall + 0.03], [1.3, 2.4, 0.1], '#2E5D57');
  b.box([DOOR.x - 0.9, 2.55, wall + 0.3], [1.9, 0.12, 0.7], '#5C4860');
  b.box([DOOR.x - 0.9, 0.04, wall + 0.6], [1.7, 0.08, 1], '#E9E2D2');
  b.glow([DOOR.x + 1.3, 1.75, wall + 0.06], [1.7, 1.6], '#FFC46B');
  b.box([DOOR.x + 1.3, 1.75, wall + 0.08], [0.09, 1.6, 0.05], '#5A4532');
  b.box([DOOR.x + 1.3, 1.75, wall + 0.08], [1.7, 0.09, 0.05], '#5A4532');
  // String lights over the yard, from pole to pole.
  for (const z of [-7.3, 7.3]) {
    for (let x = 44; x <= 76; x += 8) {
      if (Math.abs(x - DOOR.x) < 2) continue;
      b.add(POLE, '#39424C', [x, 1.9, z], [0, 0, 0], [0.06, 3.8, 0.06]);
    }
  }
  for (let x = 44; x < 76; x += 0.9) {
    const t = ((x - 44) % 8) / 8, y = 3.75 - Math.sin(t * Math.PI) * 0.55;
    b.add(BALL, '#FFE3A8', [x, y, -7.3], [0, 0, 0], [0.085, 0.085, 0.085], 'glow');
  }

  // Prayer flags hang under them, and one more line across the front of the yard.
  for (const x of [44, 52, 60, 68]) flagLine(b, x, x + 8, 3.35, -7.25, 0.5);
  for (const x of [84, 92, 100, 108]) flagLine(b, x, x + 7, 4.6, -7.5, 0.7);

  // College: a long hall with columns, windows and a clock.
  b.box([99.5, 4, -12.4], [36, 8, 7], '#C9705A');
  b.box([99.5, 8.2, -12.4], [37, 0.5, 7.8], '#EFE8D8');
  b.box([99.5, 0.3, -8.7], [36.4, 0.6, 0.9], '#EFE8D8');
  for (let x = 83.5; x <= 115.5; x += 4) {
    if (Math.abs(x - 99.5) < 4.5) continue;
    for (const y of [2.4, 5.7]) {
      b.box([x, y, -8.88], [1.9, 1.9, 0.1], '#EFE8D8');
      b.box([x, y, -8.82], [1.5, 1.5, 0.1], '#6FA3C2');
    }
  }
  b.box([99.5, 5, -8.9], [9, 10, 1.2], '#EFE8D8');
  b.add(new THREE.CylinderGeometry(0, 1, 1, 4, 1), '#8E4B3A', [99.5, 11, -8.9], [0, Math.PI / 4, 0], [6.6, 2, 1.2]);
  for (const x of [96.2, 98.4, 100.6, 102.8]) b.add(POLE, '#FFFFFF', [x, 2.6, -7.95], [0, 0, 0], [0.28, 5.2, 0.28]);
  b.box([99.5, 1.5, -8.25], [2.6, 3, 0.1], '#4B3328');
  b.add(DISC, '#FFFFFF', [99.5, 7.6, -8.28], [Math.PI / 2, 0, 0], [0.95, 0.1, 0.95]);
  b.box([99.5, 7.85, -8.2], [0.1, 0.55, 0.04], '#22303C');
  b.box([99.75, 7.6, -8.2], [0.5, 0.1, 0.04], '#22303C');
  for (const x of [88, 111]) { // banners
    b.add(POLE, '#39424C', [x, 2.6, -7.2], [0, 0, 0], [0.06, 5.2, 0.06]);
    b.box([x + 0.55, 3.9, -7.2], [1, 2, 0.05], '#3E6BB5');
    b.box([x + 0.55, 3.9, -7.16], [0.5, 0.5, 0.05], '#FFD15C');
  }
  flowers(b, 90, 3.4, 5, 0.8, 13);
  flowers(b, 106, 3.4, 5, 0.8, 17);
  flowers(b, 98, -3.6, 5, 0.8, 19);

  // The gate: a wall across the courtyard with one opening.
  for (const s of [-1, 1]) {
    const inner = GATE_HALF + 0.3;
    b.box([GATE_X, 1, s * (inner + 3.1)], [0.6, 2, 6.2], '#C9705A');
    b.box([GATE_X, 2.1, s * (inner + 3.1)], [0.8, 0.2, 6.2], '#EFE8D8');
    b.box([GATE_X, 2.1, s * inner], [1, 4.2, 1], '#EFE8D8');
    b.add(BALL, '#FFD15C', [GATE_X, 4.5, s * inner], [0, 0, 0], [0.4, 0.4, 0.4]);
  }
  b.box([GATE_X, 4.1, 0], [0.5, 0.7, GATE_HALF * 2 + 1], '#3E6BB5');
  b.box([130, 4, 0], [10, 8, 16], '#C9705A');
  b.box([124.95, 1.5, 0], [0.1, 3, 2.6], '#4B3328');

  // Lamps along the north edge, bicycles and a far row of roofs.
  for (const x of [3, 14, 25, 36, 47, 73.5, 84.5, 95, 104.5, 115]) {
    b.model(M.lamp, [x, 0, -7.5], { h: 4.6 });
  }
  for (const [x, z] of [[41, -7], [84, -7.2], [84.9, -7.2], [85.8, -7.2]]) b.model(M.bike, [x, 0, z], { h: 1.05 });
  for (let i = 0; i < 14; i++) if (i !== 3 && i !== 4) house(b, -18 + i * 9.4, -30 - (i % 3), 8.6, 2 + (i % 2), 90 + i, false);

  let tables = 0;
  for (const s of SOLIDS) {
    if (s.kind === 'tree') {
      const colours = GREENS[s.x > 80 ? 2 : Math.round(s.x) % 2]; // jacaranda in the courtyard
      tree(b, s.x, s.z, 1.02 + (s.x % 3) * 0.08, colours, 100 + Math.round(s.x));
      fallen(b, s.x + 0.3, s.z + 1.2, 3, colours, s.x > 80 ? 110 : 30, 200 + Math.round(s.x));
      if (s.x > 80) b.box([s.x, 0.1, s.z], [1.5, 0.2, 1.5], '#A99A7F');
    } else if (s.kind === 'grove') for (const [dx, dz, r] of [[-0.75, 0.1, 0.7], [0.7, 0.25, 0.78], [0, -0.5, 0.95]]) bush(b, s.x + dx, r * 0.75, s.z + dz, r * (s.z > 0 ? 0.8 : 1.15), GREENS[Math.round(s.x) % 2], 300 + s.x + dx * 10, 40);
    else if (s.kind === 'fountain') fountain(b, s.x, s.z);
    else if (s.kind === 'bench') bench(b, s.x, s.z, s.z > 0);
    else if (s.kind === 'planter') {
      b.box([s.x, 0.3, s.z], [1.1, 0.6, 1.1], '#8C5A41');
      b.box([s.x, 0.58, s.z], [0.94, 0.06, 0.94], '#4B3328');
      bush(b, s.x, 0.95, s.z, 0.52, GREENS[Math.round(s.x) % 2], 400 + Math.round(s.x * 3 + s.z), 26);
    } else if (s.kind === 'table') {
      const i = tables++;
      b.add(DISC, '#F1E3C6', [s.x, 0.74, s.z], [0, 0, 0], [0.62, 0.07, 0.62]);
      b.add(POLE, '#39424C', [s.x, 0.37, s.z], [0, 0, 0], [0.05, 0.74, 0.05]);
      // Open parasols only at the back: in front they would cover him.
      if (s.z < 0) b.model(i % 2 ? M.parasolA : M.parasolB, [s.x, 0.7, s.z], { h: 1.9 });
      b.model(M.cup, [s.x + 0.3, 0.78, s.z + 0.2], { w: 0.28 });
      b.model(i % 2 ? M.pot : M.mug, [s.x - 0.28, 0.78, s.z + 0.12], { w: 0.34 });
      if (i % 3 === 0) b.model(M.donut, [s.x + 0.05, 0.78, s.z + 0.4], { w: 0.24 });
      for (const d of [-0.95, 0.95]) {
        b.add(DISC, '#C2574A', [s.x + d, 0.44, s.z], [0, 0, 0], [0.24, 0.08, 0.24]);
        b.add(POLE, '#39424C', [s.x + d, 0.22, s.z], [0, 0, 0], [0.04, 0.44, 0.04]);
      }
    } else if (s.kind === 'cart') {
      b.box([s.x, 0.65, s.z], [2.2, 0.8, 1], '#D9573F');
      b.box([s.x, 1.08, s.z], [2.4, 0.08, 1.2], '#F1E3C6');
      for (const d of [-0.7, 0.7]) b.add(DISC, '#39424C', [s.x + d, 0.28, s.z + 0.5], [Math.PI / 2, 0, 0], [0.28, 0.08, 0.28]);
      b.model(M.pot, [s.x - 0.5, 1.12, s.z], { w: 0.6 });
      for (const d of [0.2, 0.5, 0.8]) b.model(M.cup, [s.x + d, 1.12, s.z + 0.1], { w: 0.26 });
    } else if (s.kind === 'board') {
      for (const d of [-0.7, 0.7]) b.box([s.x + d, 0.8, s.z], [0.1, 1.6, 0.1], '#6B4A35');
      b.box([s.x, 1.45, s.z], [1.8, 1.1, 0.1], '#B98A56');
      const notes = ['#FFFFFF', '#FFD15C', '#9FD3E8', '#F7A8B8', '#FFFFFF'];
      notes.forEach((c, i) => b.box([s.x - 0.6 + i * 0.3, 1.45 + (i % 2 ? 0.2 : -0.12), s.z + 0.07], [0.24, 0.32, 0.02], c, [0, 0, (i - 2) * 0.06]));
    }
  }
}

/** Cars keep left, as in Nepal. dir 1 drives to the right, on the far lane. */
const CARS = [
  { path: M.taxi, dir: 1, at: 0 }, { path: M.bus, dir: 1, at: 52 },
  { path: M.taxi, dir: -1, at: 26 }, { path: M.taxi, dir: -1, at: 71 },
];
function blot(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, f = g.createRadialGradient(32, 32, 8, 32, 32, 32);
  f.addColorStop(0, 'rgba(12,16,26,0.85)');
  f.addColorStop(1, 'rgba(12,16,26,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const ROAD = { from: -52, to: 47 }; // both ends are out of sight: far left, and under the tea house
function Traffic({ scene }: { scene: (path: string) => THREE.Object3D }) {
  const cars = useRef<THREE.Group>(null);
  const models = useMemo(() => CARS.map(({ path, dir }) => {
    const b = new Builder(scene);
    b.model(path, [0, 0, 0], { h: path === M.bus ? 2.9 : 1.7, ry: path === M.bus ? ((dir + 1) * Math.PI) / 2 : (dir * Math.PI) / 2 }); // the bus model looks along -x, the taxi along +z
    const car = b.build(), size = new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3());
    // The dark under a car, or it seems to float.
    const under = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 1.25, size.z * 1.5), new THREE.MeshBasicMaterial({ map: blot(), transparent: true, depthWrite: false }));
    under.rotation.x = -Math.PI / 2;
    under.position.y = 0.04;
    car.add(under);
    return car;
  }), [scene]);
  useFrame(({ clock }) => {
    if (!cars.current) return;
    const t = clock.elapsedTime, length = ROAD.to - ROAD.from;
    cars.current.children.forEach((car, i) => {
      const { dir, at } = CARS[i];
      const gone = (t * (dir > 0 ? 6.5 : 7.5) + at) % length;
      car.position.x = dir > 0 ? ROAD.from + gone : ROAD.to - gone;
      car.position.y = 0.012 * Math.sin(t * 9 + i * 2); // soft springs
      car.rotation.z = 0.006 * Math.sin(t * 5.3 + i);
    });
  });
  return (
    <group ref={cars}>
      {models.map((m, i) => <group key={i} position={[0, 0, CARS[i].dir > 0 ? -14.1 : -11.1]}><primitive object={m} /></group>)}
    </group>
  );
}

export default function Town() {
  const gltfs = useGLTF(PATHS) as unknown as { scene: THREE.Group }[];
  const scene = useMemo(() => (path: string) => gltfs[PATHS.indexOf(path)].scene, [gltfs]);
  const town = useMemo(() => {
    const b = new Builder(scene);
    build(b);
    return b.build();
  }, [scene]);
  useEffect(() => () => {
    town.children.forEach((m) => (m as THREE.Mesh).geometry.dispose());
  }, [town]);
  return (
    <group>
      <primitive object={town} />
      <Traffic scene={scene} />
    </group>
  );
}
