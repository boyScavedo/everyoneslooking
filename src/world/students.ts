import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Look } from '../content/looks';
import { hideFeatures } from './face';
import { BONE, KIND, wear, type Add } from './heroExtras';

/*
 * Every student is character-male-a, the hero's own model, in other clothes and hair: big round eyes, dark hair and one
 * strong top like the drawings, plus what says "student": a school bag, a card on a ribbon, sometimes a book.
 * All colours sit in the vertices, so one material dresses everybody.
 */
const WHITE = '#f3ead9', CARD = '#ffffff', SOLE = '#efe9dd';
const { torso, armL, armR, head } = BONE, { cloth, smooth } = KIND;

function clothes(add: Add, look: Look) {
  const { top, bag, wear: w } = look, dark = '#' + new THREE.Color(bag).multiplyScalar(0.55).getHexString();
  // School bag and its straps.
  add(torso, cloth, bag, [0.21, 0.17, 0.09], [0, 0.246, -0.186], undefined, 0.024);
  add(torso, cloth, dark, [0.22, 0.045, 0.1], [0, 0.32, -0.186], undefined, 0.026);
  add(torso, cloth, dark, [0.15, 0.07, 0.034], [0, 0.208, -0.24]);
  // The college card on its ribbon.
  add(torso, smooth, CARD, [0.052, 0.062, 0.008], [0, 0.214, 0.108], [-0.24, 0, 0], 0.006);
  add(torso, smooth, look.top === '#3a78b5' ? '#c4513f' : '#3a78b5', [0.052, 0.014, 0.01], [0, 0.236, 0.1035], [-0.24, 0, 0], 0.003);
  add(torso, smooth, look.skin, [0.02, 0.022, 0.01], [0, 0.212, 0.1095], [-0.24, 0, 0], 0.004);
  // Waist band, so the top ends where his does.
  if (w === 'kurta') {
    add(torso, cloth, top, [0.318, 0.075, 0.276], [0, 0.158, -0.029], undefined, 0.036);
    add(torso, cloth, WHITE, [0.322, 0.01, 0.28], [0, 0.126, -0.029], undefined, 0.036);
    add(torso, cloth, WHITE, [0.03, 0.1, 0.008], [0, 0.292, 0.0835], undefined, 0.004);
  } else add(torso, cloth, top, [0.31, 0.014, 0.276], [0, 0.181, -0.029], undefined, 0.026);
  if (w === 'hoodie') {
    add(torso, cloth, top, [0.25, 0.06, 0.1], [0, 0.335, -0.115], [0.3, 0, 0], 0.03);
    for (const s of [-1, 1]) add(torso, smooth, WHITE, [0.008, 0.055, 0.008], [s * 0.05, 0.285, 0.088], [0, 0, s * 0.08], 0.003);
  }
  if (w === 'shirt') for (const y of [0.3, 0.27]) add(torso, smooth, WHITE, [0.013, 0.013, 0.008], [0, y, 0.084], undefined, 0.004);
  if (w === 'tee') add(torso, cloth, WHITE, [0.06, 0.06, 0.008], [0.0, 0.283, 0.0835], [0, 0, 0.785], 0.004);
  for (const s of [-1, 1]) {
    const arm = s > 0 ? armL : armR;
    add(torso, smooth, '#22303c', [0.009, 0.098, 0.008], [s * 0.026, 0.286, 0.0885], [-0.1, 0, s * -0.5], 0.003);
    add(torso, cloth, dark, [0.034, 0.1, 0.016], [s * 0.094, 0.296, 0.082], undefined, 0.006);
    add(torso, cloth, dark, [0.034, 0.054, 0.016], [s * 0.096, 0.234, 0.0945], [-0.58, 0, 0], 0.006);
    add(torso, cloth, dark, [0.034, 0.036, 0.016], [s * 0.098, 0.2, 0.106], undefined, 0.006);
    if (w === 'shirt' || w === 'vest') add(torso, cloth, WHITE, [0.032, 0.094, 0.016], [s * 0.04, 0.314, 0.086], [0, 0, s * -0.756], 0.006);
    // Long sleeves with a cuff. The arm of the model points a little forward.
    if (w !== 'tee') {
      const sleeve = w === 'vest' ? WHITE : top;
      add(arm, cloth, sleeve, [0.1, 0.13, 0.132], [s * 0.262, 0.288, 0.014], [0, s * -0.445, 0], 0.03);
      if (w !== 'kurta') add(arm, cloth, w === 'hoodie' ? top : WHITE, [0.022, 0.138, 0.14], [s * 0.306, 0.288, 0.035], [0, s * -0.445, 0], 0.03);
    }
  }
  if (look.book) {
    add(armR, smooth, look.book, [0.12, 0.034, 0.15], [-0.352, 0.216, 0.062], [0, 0.445, 0], 0.006);
    add(armR, smooth, CARD, [0.112, 0.024, 0.152], [-0.356, 0.216, 0.064], [0, 0.445, 0], 0.004);
  }
}

function hairdo(add: Add, look: Look) {
  const hair = (size: V3, at: V3, rot: V3 = [0, 0, 0], cut = 0.012) => add(head, KIND.hair, look.ink, size, at, rot, cut);
  const parted = () => { for (const s of [-1, 1]) { hair([0.17, 0.064, 0.026], [s * 0.088, 0.606, 0.162], [-0.06, 0, s * -0.3]); hair([0.05, 0.13, 0.03], [s * 0.152, 0.552, 0.156], [0, 0, s * 0.06]); } };
  const swept = (dir: number) => { for (const [x, y, w, h, tilt] of [[-0.112, 0.592, 0.074, 0.066, 0.2], [-0.04, 0.6, 0.08, 0.062, 0.26], [0.036, 0.604, 0.08, 0.06, 0.2], [0.108, 0.602, 0.072, 0.06, 0.1]]) hair([w, h, 0.024], [x * dir, y, 0.162], [-0.06, 0, tilt * dir]); };
  switch (look.hair) {
    case 'short': swept(-1); hair([0.3, 0.03, 0.28], [0.01, 0.672, -0.01], [0, 0, 0.04], 0.05); break;
    case 'quiff': swept(1); hair([0.3, 0.07, 0.24], [0, 0.69, -0.02], [-0.1, 0, 0.05], 0.05); hair([0.25, 0.075, 0.12], [0.01, 0.706, 0.1], [-0.45, 0, 0.1], 0.03); break;
    case 'curly':
      for (let i = 0; i < 17; i++) {
        const ring = i < 9 ? 0 : i < 15 ? 1 : 2, n = [9, 6, 2][ring], a = ((i - [0, 9, 15][ring]) / n) * Math.PI * 2 + ring * 0.5, r = [0.158, 0.1, 0.03][ring];
        hair([0.1, 0.09, 0.1], [Math.sin(a) * r, 0.634 + ring * 0.048, Math.cos(a) * r], [a * 1.3, a * 2.1, a * 0.7], 0.024);
      }
      break;
    case 'topi':
      swept(1);
      add(head, cloth, '#2f8f83', [0.362, 0.1, 0.362], [0, 0.682, 0], [0, 0, 0], 0.06);
      add(head, cloth, '#2f8f83', [0.32, 0.05, 0.3], [0, 0.742, -0.005], [0.06, 0, 0.03], 0.06);
      add(head, cloth, '#1f6a61', [0.368, 0.022, 0.368], [0, 0.638, 0], [0, 0, 0], 0.06);
      for (let i = -3; i <= 3; i++) add(head, cloth, i % 2 ? '#d9a43c' : '#c4513f', [0.026, 0.026, 0.008], [i * 0.043, 0.69, 0.181], [0, 0, 0.785], 0.004);
      break;
    case 'bun': parted(); hair([0.17, 0.14, 0.17], [0, 0.752, -0.05], [0.15, 0, 0], 0.055); add(head, cloth, look.top, [0.12, 0.03, 0.12], [0, 0.683, -0.04], [0.15, 0, 0], 0.04); break;
    case 'pony':
      swept(1);
      hair([0.12, 0.1, 0.09], [0, 0.61, -0.205], [0.5, 0, 0], 0.03); add(head, cloth, look.top, [0.13, 0.05, 0.05], [0, 0.6, -0.18], [0.2, 0, 0], 0.02);
      hair([0.115, 0.17, 0.085], [0, 0.505, -0.245], [0.12, 0, 0], 0.03); hair([0.08, 0.1, 0.065], [0, 0.405, -0.248], [-0.1, 0, 0], 0.026);
      break;
    case 'braids':
      parted();
      for (const s of [-1, 1]) {
        for (const [y, w] of [[0.42, 0.078], [0.362, 0.074], [0.306, 0.066]]) hair([w, 0.066, w], [s * (0.2 + (0.42 - y) * 0.12), y, -0.075], [0, 0.785, s * 0.12], 0.02);
        add(head, cloth, look.top, [0.085, 0.026, 0.05], [s * 0.216, 0.262, -0.075], [0, 0, s * 0.2], 0.01);
        hair([0.044, 0.045, 0.044], [s * 0.219, 0.23, -0.075], [0, 0.4, 0], 0.012);
      }
      break;
    case 'long':
      parted();
      hair([0.38, 0.36, 0.075], [0, 0.45, -0.168], [0.04, 0, 0], 0.03);
      for (const s of [-1, 1]) { hair([0.062, 0.33, 0.2], [s * 0.198, 0.462, -0.082], [0, 0, s * 0.05], 0.022); hair([0.05, 0.24, 0.06], [s * 0.192, 0.43, 0.04], [0, 0, s * 0.03], 0.018); }
      break;
  }
}
type V3 = [number, number, number];

/** Turns the painted model into plain colours of this student. */
function paint(g: THREE.BufferGeometry, look: Look): THREE.BufferGeometry {
  const uv = g.getAttribute('uv'), joints = g.getAttribute('skinIndex'), own = g.getAttribute('aPaint'), position = g.getAttribute('position');
  const colour = new Float32Array(uv.count * 3), c = new THREE.Color(), near = (u: number, at: number) => Math.abs(u - at) < 0.03;
  for (let i = 0; i < uv.count; i++) {
    if (own.getW(i) > 0) { colour.set([own.getX(i), own.getY(i), own.getZ(i)], i * 3); continue; }
    const u = uv.getX(i), v = uv.getY(i), joint = joints.getX(i);
    let is = look.skin;
    if (joint === head) {
      if (near(u, 0.469)) is = look.ink;
      else if (!near(u, 0.219)) position.setXYZ(i, 0, 0.5, 0); // the glasses of the model fold away inside the head
    } else if (joint >= torso) {
      if (near(u, 0.594)) is = look.wear === 'vest' && joint !== torso ? WHITE : look.top;
      else if (near(u, 0.094)) is = look.top;
    } else if (near(u, 0.094)) is = v < 0.5 ? look.legs : '#d8cdb8';
    else if (near(u, 0.969)) is = SOLE;
    c.set(is).multiplyScalar(1.12 - 1.1 * ((v - 0.02) % 0.25)); // the soft top to bottom shade of the model's own texture
    colour.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.deleteAttribute('aPaint');
  return g;
}

/** The drawn face, standing still: one mesh with the head, for the people nobody looks at closely. */
function drawFace(add: Add, put: (bone: number, kind: number, colour: string, g: THREE.BufferGeometry) => void) {
  const oval = (colour: string, x: number, y: number, z: number, w: number, h: number, tilt = 0) => put(head, smooth, colour, new THREE.CircleGeometry(0.5, 14).scale(w, h, 1).rotateZ(tilt).translate(x, y, z).toNonIndexed());
  for (const s of [-1, 1]) {
    oval('#ffffff', s * 0.064, 0.484, 0.1665, 0.086, 0.098);
    oval('#14161c', s * 0.064, 0.48, 0.17, 0.038, 0.044);
    oval('#14161c', s * 0.066, 0.553, 0.168, 0.07, 0.014, s * -0.12);
  }
  put(head, smooth, '#14161c', new THREE.RingGeometry(0.036, 0.05, 12, 1, Math.PI * 1.12, Math.PI * 0.76).translate(0, 0.432, 0.168).toNonIndexed());
}

export const STUDENT_MODEL = 'character-male-a';
const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
export const studentMaterial = plain;
export interface Student { body: THREE.BufferGeometry; head: THREE.BufferGeometry }
const made = new Map<Look, Student>(), whole = new Map<Look, { faced: THREE.BufferGeometry; blank: THREE.BufferGeometry }>();

/** Body and head apart, without a face: the people of the story wear a face that moves. Built once for each look and kept. */
export function studentOf(look: Look, body: THREE.BufferGeometry, top: THREE.BufferGeometry): Student {
  let s = made.get(look);
  if (!s) {
    const bare = hideFeatures(top, 0.37, 0.545);
    made.set(look, (s = { body: paint(wear(body, (add) => clothes(add, look)), look), head: paint(wear(bare, (add) => hairdo(add, look)), look) }));
    bare.dispose();
  }
  return s;
}
/** One mesh for a passer-by, with and without a face, so each costs one draw. */
export function passerOf(look: Look, body: THREE.BufferGeometry, top: THREE.BufferGeometry) {
  let w = whole.get(look);
  if (!w) {
    const s = studentOf(look, body, top), bare = hideFeatures(top, 0.37, 0.545);
    const faced = paint(wear(bare, (add, put) => { hairdo(add, look); drawFace(add, put); }), look);
    whole.set(look, (w = { faced: mergeGeometries([s.body, faced]), blank: mergeGeometries([s.body, s.head]) }));
    bare.dispose(); faced.dispose();
  }
  return w;
}
