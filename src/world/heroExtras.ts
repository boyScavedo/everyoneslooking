import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
 * What he wears on top of character-male-a: school bag, collar, buttons, watch, laces, thick hair. Every piece is a block
 * with cut corners, like the model itself. Sizes are in the model's units (0.67 high) and in its rest pose, arms straight out.
 */
export const BONE = { legL: 1, legR: 2, torso: 3, armL: 4, armR: 5, head: 6 };
/** What a piece is made of. 0 is the model's own texture. */
export const KIND = { cloth: 1, smooth: 2, hair: 3 };
type V3 = [number, number, number];

/** A block with cut corners, seen from above, and a small cut on the top and bottom edges. */
function block(w: number, h: number, d: number, cut: number): THREE.BufferGeometry {
  const bevel = Math.min(h, w, d) * 0.22, x = w / 2 - bevel, y = d / 2 - bevel, c = Math.max(0.0005, Math.min(cut, x * 0.9, y * 0.9));
  const shape = new THREE.Shape(([[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]] as const).map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(h / 2 - bevel));
  g.rotateX(-Math.PI / 2);
  return g;
}

export type Add = (bone: number, kind: number, colour: string, size: V3, at: V3, rot?: V3, cut?: number) => void;
type Put = (bone: number, kind: number, colour: string, g: THREE.BufferGeometry) => void;
/** Joins the pieces to one mesh of the model. The model's own part gets kind 0. add makes a block, put takes any shape without an index. */
export function wear(base: THREE.BufferGeometry, list: (add: Add, put: Put) => void): THREE.BufferGeometry {
  const own = base.index ? base.toNonIndexed() : base.clone(), count = own.getAttribute('position').count, parts = [own];
  own.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(count * 4), 4));
  const names = Object.keys(own.attributes);
  const put: Put = (bone, kind, colour, g) => {
    const n = g.getAttribute('position').count, c = new THREE.Color(colour);
    for (const name of names) {
      if (['position', 'normal', 'uv'].includes(name)) continue;
      const like = own.getAttribute(name), Kind = like.array.constructor as Float32ArrayConstructor, data = new Kind(n * like.itemSize);
      if (name === 'aPaint') for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b, kind], i * 4);
      if (name === 'skinIndex') for (let i = 0; i < n; i++) data[i * like.itemSize] = bone;
      if (name === 'skinWeight') for (let i = 0; i < n; i++) data[i * like.itemSize] = like.normalized ? (like.array instanceof Uint8Array ? 255 : 65535) : 1;
      g.setAttribute(name, new THREE.BufferAttribute(data, like.itemSize, like.normalized));
    }
    g.clearGroups();
    parts.push(g);
  };
  list((bone, kind, colour, size, at, rot = [0, 0, 0], cut = 0.012) => {
    put(bone, kind, colour, block(...size, cut).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...at)));
  }, put);
  const whole = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return whole;
}

const PINK = '#C3125A', BAG = '#2C5963', DARK = '#1D3A43', SUN = '#D9932A', CREAM = '#F3E8D2', HAIR = '#1A1412';

export const dressBody = (base: THREE.BufferGeometry) => wear(base, (add) => {
  const { torso } = BONE, { cloth, smooth } = KIND;
  add(torso, cloth, PINK, [0.31, 0.014, 0.276], [0, 0.181, -0.029], undefined, 0.026);
  for (const [y, z] of [[0.256, 0.082], [0.229, 0.097], [0.2, 0.107]]) add(torso, smooth, CREAM, [0.014, 0.014, 0.008], [0, y, z]);
  // The bag on his back.
  add(torso, cloth, BAG, [0.21, 0.16, 0.09], [0, 0.248, -0.186], undefined, 0.024);
  add(torso, cloth, DARK, [0.22, 0.045, 0.1], [0, 0.318, -0.186], undefined, 0.026);
  add(torso, cloth, SUN, [0.15, 0.075, 0.034], [0, 0.212, -0.24]);
  add(torso, cloth, CREAM, [0.154, 0.012, 0.038], [0, 0.243, -0.24]);
  add(torso, smooth, PINK, [0.026, 0.034, 0.014], [0.088, 0.214, -0.238], [0, 0, 0.2]);
  for (const s of [-1, 1]) {
    const arm = s > 0 ? BONE.armL : BONE.armR, leg = s > 0 ? BONE.legL : BONE.legR;
    add(torso, cloth, PINK, [0.032, 0.094, 0.016], [s * 0.04, 0.314, 0.086], [0, 0, s * -0.756], 0.006);
    add(torso, cloth, DARK, [0.034, 0.1, 0.016], [s * 0.094, 0.296, 0.082], undefined, 0.006);
    add(torso, cloth, DARK, [0.034, 0.054, 0.016], [s * 0.096, 0.234, 0.0945], [-0.58, 0, 0], 0.006);
    add(torso, cloth, DARK, [0.034, 0.036, 0.016], [s * 0.098, 0.2, 0.106], undefined, 0.006);
    add(torso, smooth, CREAM, [0.04, 0.012, 0.02], [s * 0.094, 0.266, 0.084], undefined, 0.004);
    add(leg, cloth, '#6F8FC4', [0.14, 0.014, 0.19], [s * 0.083, 0.102, -0.028], undefined, 0.032);
    for (const k of [0, 1, 2]) add(leg, smooth, '#FFFFFF', [0.056 + k * 0.008, 0.008, 0.01], [s * 0.083, 0.077 - k * 0.0095, 0.06 + k * 0.0155], [0.57, 0, 0], 0.003);
    for (const k of [0, 1]) add(leg, smooth, CREAM, [0.008, 0.034, 0.012], [s * 0.15, 0.036, -0.012 - k * 0.024], [0.4, 0, 0], 0.003);
    if (s < 0) continue;
    // A watch, which he looks at too often. The arm of the model points a little forward.
    add(arm, cloth, DARK, [0.03, 0.12, 0.122], [0.296, 0.288, 0.03], [0, -0.445, 0], 0.01);
    add(arm, smooth, CREAM, [0.05, 0.016, 0.056], [0.296, 0.351, 0.03], [0, -0.445, 0], 0.014);
    add(arm, smooth, SUN, [0.032, 0.018, 0.038], [0.296, 0.353, 0.03], [0, -0.445, 0], 0.01);
  }
});

/** His own cap of hair stays. Only a few short pieces of fringe go on top. */
export const dressHead = (base: THREE.BufferGeometry) => wear(base, (add) => {
  const hair = (size: V3, at: V3, rot: V3) => add(BONE.head, KIND.hair, HAIR, size, at, rot, 0.012);
  for (const [x, y, w, h, tilt] of [[-0.112, 0.588, 0.074, 0.07, 0.24], [-0.04, 0.594, 0.08, 0.074, 0.3], [0.036, 0.592, 0.08, 0.078, 0.22], [0.108, 0.586, 0.072, 0.076, 0.12]]) hair([w, h, 0.024], [x, y, 0.162], [-0.06, 0, tilt]);
});
