import * as THREE from 'three';

/* Everything made of small cards: leaves, grass, flowers, cloth flags. All of them share one texture and one material. */
export const CELL = { leaf: 0, grass: 1, flower: 2, cloth: 3 };
type V3 = [number, number, number];
export interface Card { at: V3; w: number; h: number; cell: number; colour: THREE.Color; rot: V3; wind: [top: number, foot: number]; normal?: THREE.Vector3 }
/** What the town builder gives to the plants. */
export interface Ground {
  add(geo: THREE.BufferGeometry, colour: string, at: V3, rot?: V3, scale?: V3): void;
  card(c: Card): void;
}

/** White pictures on nothing. The colour comes from each card. */
export function cardTexture(): THREE.CanvasTexture {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S * 2;
  const g = c.getContext('2d')!, roll = dice(5);
  for (let i = 0; i < 46; i++) { // a sprig of leaves
    const a = roll() * 6.28, r = Math.sqrt(roll()) * 92, light = 150 + (i / 46) * 105;
    g.save();
    g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(a + (roll() - 0.5) * 1.6);
    g.fillStyle = 'rgb(' + [light, light, light].map(Math.round).join() + ')';
    g.beginPath();
    g.moveTo(-25, 0); g.quadraticCurveTo(0, -17, 28, 0); g.quadraticCurveTo(0, 17, -25, 0);
    g.fill();
    g.restore();
  }
  for (let i = 0; i < 15; i++) { // blades of grass
    const x = S + 40 + roll() * 176, lean = (roll() - 0.5) * 110, top = 12 + roll() * 120, w = 7 + roll() * 5;
    const f = g.createLinearGradient(0, S, 0, top);
    f.addColorStop(0, '#6a6a6a'); f.addColorStop(1, '#ffffff');
    g.fillStyle = f;
    g.beginPath();
    g.moveTo(x - w, S); g.quadraticCurveTo(x - w * 0.5, (S + top) / 2, x + lean, top); g.quadraticCurveTo(x + w, (S + top) / 2, x + w, S);
    g.fill();
  }
  g.translate(128, S + 128); // a flower with five petals
  for (let i = 0; i < 5; i++) { g.rotate((Math.PI * 2) / 5); g.fillStyle = i % 2 ? '#ffffff' : '#ececec'; g.beginPath(); g.ellipse(0, -62, 40, 58, 0, 0, 7); g.fill(); }
  g.fillStyle = '#c99a2e'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(S + 4, S + 4, S - 8, S - 8); // cloth
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// The same town on every run: a small repeatable random.
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const shaded = (colour: string, roll: () => number, spread = 0.35) => new THREE.Color(colour).multiplyScalar(1 - spread / 2 + roll() * spread);

const LIMB = new THREE.CylinderGeometry(0.62, 1, 1, 6);
const UP = new THREE.Vector3(0, 1, 0);
function limb(b: Ground, from: THREE.Vector3, dir: THREE.Vector3, long: number, thick: number): THREE.Vector3 {
  const to = from.clone().addScaledVector(dir, long), mid = from.clone().lerp(to, 0.5);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir));
  b.add(LIMB, '#6B4A35', mid.toArray() as V3, [e.x, e.y, e.z], [thick, long * 1.06, thick]);
  return to;
}

/** A crown of leaf cards. Their normals point out of the middle, so the crown is lit as one round thing. */
function crown(b: Ground, at: THREE.Vector3, middle: THREE.Vector3, r: number, n: number, colours: string[], roll: () => number, wind = 0.6) {
  for (let i = 0; i < n; i++) {
    const p = new THREE.Vector3(roll() - 0.5, (roll() - 0.45) * 0.75, roll() - 0.5).multiplyScalar(2 * r).add(at);
    const out = p.clone().sub(middle).normalize().addScaledVector(UP, 0.35).normalize(), size = r * (0.95 + roll() * 0.5);
    // Lower and inner leaves are darker, which reads as depth.
    const depth = 0.55 + 0.6 * THREE.MathUtils.smoothstep(out.y, -0.5, 0.9);
    b.card({ at: p.toArray() as V3, w: size, h: size, cell: CELL.leaf, colour: shaded(colours[Math.floor(roll() * colours.length)], roll).multiplyScalar(depth), rot: [(roll() - 0.5) * 1.5, roll() * 6.28, roll() * 6.28], wind: [wind, wind], normal: out });
  }
}

/** Trunk, boughs and twigs, each one thinner than the last, with leaves at the ends. */
export function tree(b: Ground, x: number, z: number, size: number, colours: string[], seed: number) {
  const roll = dice(seed), middle = new THREE.Vector3(x, 3.1 * size, z);
  const top = limb(b, new THREE.Vector3(x, -0.05, z), new THREE.Vector3((roll() - 0.5) * 0.22, 1, (roll() - 0.5) * 0.12).normalize(), 1.75 * size, 0.17 * size);
  const boughs = 5;
  for (let i = 0; i < boughs; i++) {
    const a = (i / boughs) * 6.28 + roll(), lift = 0.7 + roll() * 0.7;
    const elbow = limb(b, top, new THREE.Vector3(Math.cos(a), lift, Math.sin(a) * 0.9).normalize(), (0.75 + roll() * 0.3) * size, 0.085 * size);
    for (let j = 0; j < 2; j++) {
      const c = a + (j ? 0.65 : -0.65) + (roll() - 0.5) * 0.5;
      const tip = limb(b, elbow, new THREE.Vector3(Math.cos(c), 0.35 + roll() * 0.8, Math.sin(c)).normalize(), (0.55 + roll() * 0.3) * size, 0.045 * size);
      crown(b, tip, middle, 0.62 * size, 13, colours, roll);
    }
  }
  crown(b, middle.clone().setY(3.5 * size), middle, 0.85 * size, 18, colours, roll);
}
export function bush(b: Ground, x: number, y: number, z: number, r: number, colours: string[], seed: number, n = 26) {
  const at = new THREE.Vector3(x, y, z);
  crown(b, at, at.clone().setY(y - r * 0.4), r, n, colours, dice(seed), 0.3);
}
/** Loose leaves on top of a clipped hedge. */
export function hedgeTop(b: Ground, x0: number, x1: number, y: number, z: number, d: number, seed: number) {
  const roll = dice(seed);
  for (let x = x0; x < x1; x += 0.16) {
    const size = 0.42 + roll() * 0.3, side = roll();
    b.card({ at: [x, y - (side > 0.6 ? roll() * y * 0.8 : 0), z + (side > 0.6 ? d / 2 : (roll() - 0.5) * d)], w: size, h: size, cell: CELL.leaf, colour: shaded(roll() > 0.4 ? '#5E8C40' : '#7FA850', roll, 0.5), rot: [-0.9 + roll() * 0.8, (roll() - 0.5) * 1.6, roll() * 6.28], wind: [0.15, 0.15], normal: new THREE.Vector3((roll() - 0.5) * 0.6, 1, 0.4).normalize() });
  }
}
/** Tufts between two corners, left out where something else covers the ground. */
export function grass(b: Ground, x0: number, x1: number, z0: number, z1: number, per: number, free: (x: number, z: number) => boolean, seed: number) {
  const roll = dice(seed), n = Math.round((x1 - x0) * (z1 - z0) * per);
  for (let i = 0; i < n; i++) {
    const x = x0 + roll() * (x1 - x0), z = z0 + roll() * (z1 - z0);
    if (!free(x, z)) continue;
    const h = 0.16 + roll() * 0.2, colour = shaded(roll() > 0.3 ? '#7DA04A' : '#A9B65A', roll, 0.4);
    b.card({ at: [x, h / 2 - 0.02, z], w: 0.42, h, cell: CELL.grass, colour, rot: [-0.15, (roll() - 0.5) * 1.8, 0], wind: [0.7, 0], normal: UP });
  }
}
export function flowers(b: Ground, x: number, z: number, w: number, d: number, seed: number) {
  const roll = dice(seed), colours = ['#F2545B', '#FFD15C', '#FFFFFF', '#B579E8', '#FF9A3D'];
  grass(b, x - w / 2, x + w / 2, z - d / 2, z + d / 2, 16, () => true, seed + 1);
  for (let i = 0, n = Math.round(w * d * 16); i < n; i++) {
    const size = 0.17 + roll() * 0.1;
    b.card({ at: [x + (roll() - 0.5) * w, 0.2 + roll() * 0.16, z + (roll() - 0.5) * d], w: size, h: size, cell: CELL.flower, colour: new THREE.Color(colours[Math.floor(roll() * 5)]), rot: [-0.95 + roll() * 0.5, (roll() - 0.5) * 0.8, roll() * 6], wind: [0.5, 0.5], normal: UP });
  }
}
/** Petals that already came down. */
export function fallen(b: Ground, x: number, z: number, r: number, colours: string[], n: number, seed: number) {
  const roll = dice(seed);
  for (let i = 0; i < n; i++) {
    const a = roll() * 6.28, d = Math.sqrt(roll()) * r, size = 0.07 + roll() * 0.07;
    b.card({ at: [x + Math.cos(a) * d, 0.022 + roll() * 0.006, z + Math.sin(a) * d], w: size, h: size, cell: CELL.flower, colour: shaded(colours[Math.floor(roll() * colours.length)], roll), rot: [-Math.PI / 2, 0, roll() * 6], wind: [0, 0], normal: UP });
  }
}
const PRAYER = ['#3E6BB5', '#F4F1E8', '#D8433B', '#3F8F55', '#F2C230'];
/** A line of prayer flags that hangs between two poles. Blue, white, red, green, yellow, always in that order. */
export function flagLine(b: Ground, x0: number, x1: number, y: number, z: number, sag: number) {
  const n = Math.round((x1 - x0) / 0.42);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    b.card({ at: [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * sag - 0.17, z], w: 0.36, h: 0.34, cell: CELL.cloth, colour: new THREE.Color(PRAYER[i % 5]), rot: [0, 0, Math.cos(t * Math.PI) * -0.12], wind: [0, 1.1], normal: new THREE.Vector3(0.3, 0.4, 0.87) });
  }
}
