import * as THREE from 'three';
import { bush, dice } from './plants';
import type { Ground } from './plants';

/* Houses of the old towns: brick, dark carved windows with wide sills, a deep tiled roof on struts. Built from a few rules, so no two are the same. */
type V3 = [number, number, number];
export interface Site extends Ground {
  box(at: V3, size: V3, colour: string, rot?: V3): void;
  glow(at: V3, size: [number, number], colour: string): void;
}
const WALLS = ['#B5654A', '#E2CFA8', '#A85842', '#C47A58', '#D8B48C', '#B5654A'];
const CLOTHS = ['#D9573F', '#2F8D79', '#E0A63F', '#3E6BB5'];
const GOODS = ['#FF9A3D', '#D8433B', '#F2C230', '#7CB856', '#F2545B'];
const DARK = '#4A3020', LATTICE = '#2E1C14';
const FRUIT = new THREE.IcosahedronGeometry(1, 0);

/** A carved window: the sill and the lintel reach far past the frame. */
function window(b: Site, x: number, y: number, z: number, w: number, h: number, lit: boolean) {
  b.box([x, y, z + 0.05], [w + 0.26, h + 0.26, 0.16], DARK);
  if (lit) b.glow([x, y, z + 0.137], [w, h], '#E39A48');
  b.box([x, y, z + (lit ? 0.15 : 0.12)], lit ? [0.07, h, 0.05] : [w, h, 0.08], lit ? DARK : LATTICE);
  if (lit) b.box([x, y, z + 0.15], [w, 0.07, 0.05], DARK);
  b.box([x, y - h / 2 - 0.16, z + 0.13], [w + 0.85, 0.1, 0.34], DARK);
  b.box([x, y + h / 2 + 0.17, z + 0.11], [w + 0.7, 0.13, 0.28], DARK);
}

/** One house with its front at z. */
export function house(b: Site, x: number, z: number, w: number, floors: number, seed: number, shop: boolean) {
  const roll = dice(seed), wall = WALLS[seed % WALLS.length], up = 2.45, ground = 2.75, H = ground + floors * up;
  b.box([x, H / 2, z - 2], [w, H, 4], wall);
  b.box([x, 0.2, z + 0.08], [w + 0.06, 0.4, 0.3], '#A99A7F');
  b.box([x, ground, z + 0.06], [w + 0.1, 0.22, 0.24], DARK);
  if (shop) {
    // An open front between wooden posts, with the shelves of the shop behind it.
    const ow = w * 0.74;
    b.box([x, 1.42, z + 0.03], [ow, 2.1, 0.08], '#1B1512');
    b.glow([x, 2.2, z + 0.085], [ow - 0.5, 0.42], '#8A5A28');
    for (let i = 0; i <= 3; i++) b.box([x - ow / 2 + (ow * i) / 3, 1.42, z + 0.16], [0.15, 2.2, 0.2], DARK);
    for (const y of [0.95, 1.55]) {
      b.box([x, y, z + 0.14], [ow - 0.3, 0.06, 0.24], '#A8703F');
      for (let i = 0; i < 9; i++) b.box([x - ow / 2 + 0.45 + (i * (ow - 0.9)) / 8, y + 0.15, z + 0.14], [0.2 + roll() * 0.12, 0.16 + roll() * 0.14, 0.18], GOODS[Math.floor(roll() * 5)]);
    }
    b.box([x, 2.52, z + 0.72], [ow + 0.5, 0.05, 1.5], CLOTHS[seed % 4], [0.36, 0, 0]);
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), '#39424C', [x + s * (ow / 2 + 0.1), 2.35, z + 0.65], [1.2, 0, 0]);
    for (let k = 0; k < 2; k++) { // baskets of fruit at the door
      const cx = x - ow / 2 + 0.5 + k * 0.85, colour = GOODS[(seed + k) % 5];
      b.add(new THREE.CylinderGeometry(0.36, 0.27, 0.34, 10), '#A8703F', [cx, 0.17, z + 0.62]);
      for (let i = 0; i < 9; i++) b.add(FRUIT, colour, [cx + Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.4 + (i < 4 ? 0.07 : 0), z + 0.62 + Math.sin(i * 2.4) * 0.09 * Math.sqrt(i)], [i, i, 0], [0.085, 0.085, 0.085]);
    }
  } else {
    b.box([x - w * 0.2, 1.2, z + 0.06], [1.2, 2.3, 0.14], DARK);
    b.box([x - w * 0.2, 1.15, z + 0.12], [0.9, 2.05, 0.08], LATTICE);
    window(b, x + w * 0.22, 1.6, z, 1.1, 1, roll() > 0.6);
  }
  for (let f = 0; f < floors; f++) {
    const y = ground + f * up + 1.25, n = f === 1 ? 1 : 2 + (seed % 2), ww = f === 1 ? w * 0.42 : 0.85;
    for (let i = 0; i < n; i++) window(b, x + (i - (n - 1) / 2) * (w / n) * 0.92, y, z, ww, 1.2, roll() > 0.72);
    b.box([x, ground + (f + 1) * up, z + 0.05], [w + 0.08, 0.14, 0.2], DARK);
  }
  if (seed % 2) for (const s of [-1, 1]) { // pots on the sill
    b.box([x + s * w * 0.3, ground + 0.24, z + 0.3], [0.7, 0.2, 0.26], '#8C5A41');
    bush(b, x + s * w * 0.3, ground + 0.46, z + 0.32, 0.27, ['#5E9B45', '#7CB856'], seed + 3 + s, 9);
  }
  // The roof leans out over the street.
  b.box([x, H + 0.12, z + 0.05], [w + 1.1, 0.14, 2.6], '#8E4B3A', [0.5, 0, 0]);
  b.box([x, H + 1.0, z - 2.7], [w + 1.1, 0.14, 3.4], '#8E4B3A', [-0.4, 0, 0]);
  for (let i = 0; i < 5; i++) b.box([x - w / 2 + 0.3 + (i * (w - 0.6)) / 4, H - 0.75, z + 0.42], [0.1, 1.2, 0.1], DARK, [0.62, 0, 0]);
}

/** A temple with three roofs, far behind the park. */
export function temple(b: Site, x: number, z: number, s: number) {
  for (let i = 0; i < 4; i++) b.box([x, (0.25 + i * 0.5) * s, z], [(9 - i * 1.3) * s, 0.5 * s, (9 - i * 1.3) * s], '#A99A7F');
  let y = 2 * s;
  for (let i = 0; i < 3; i++) {
    const w = (4 - i * 0.95) * s, h = (2.3 - i * 0.35) * s;
    b.box([x, y + h / 2, z], [w, h, w], '#B5654A');
    b.box([x, y + h * 0.42, z + w / 2 + 0.04], [w * 0.4, h * 0.7, 0.12], DARK);
    for (const d of [-0.33, 0.33]) b.box([x + d * w, y + h * 0.45, z + w / 2 + 0.03], [w * 0.17, h * 0.42, 0.1], LATTICE);
    y += h;
    b.add(new THREE.CylinderGeometry(0.5, 1, 1, 4, 1), '#8E4B3A', [x, y + 0.45 * s, z], [0, Math.PI / 4, 0], [w * 1.12, 1.1 * s, w * 1.12]);
    b.box([x, y - 0.06 * s, z], [w * 1.6, 0.1 * s, w * 1.6], DARK);
    y += 0.75 * s;
  }
  b.add(new THREE.ConeGeometry(0.28 * s, 1.7 * s, 8), '#E0B040', [x, y + 0.9 * s, z]);
}
