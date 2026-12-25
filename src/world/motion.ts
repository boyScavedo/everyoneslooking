import * as THREE from 'three';

/*
 * The clips give the steps. This layer gives the person: small gestures at uneven times, a way of walking and running for
 * everybody, and ghosts that move as if somebody forgot some of the frames. All of it is added on top of the clip.
 * Angles are radians. +x tips forward, +y turns to their left, +z tips to their right. An arm goes to a direction: out, up, forward.
 */
const NAMES = ['leg-left', 'leg-right', 'torso', 'arm-left', 'arm-right', 'head'] as const;
const add = { tx: 0, ty: 0, tz: 0, hx: 0, hy: 0, hz: 0, lx: 0, lz: 0, rx: 0, rz: 0, x: 0, y: 0 }; // torso, head, left leg, right leg, whole body
const hand = [new THREE.Vector3(), new THREE.Vector3()], held = [0, 0];
const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), SIDE = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0)], REST = new THREE.Quaternion();

/** Sends an arm somewhere: 0 left, 1 right. */
function arm(i: number, out: number, up: number, forward: number, w: number): void {
  if (w <= 0) return;
  v.set(i ? -out : out, up, forward).normalize();
  hand[i].addScaledVector(v, w);
  held[i] = Math.max(held[i], Math.min(1, w));
}
const both = (out: number, up: number, forward: number, w: number) => { arm(0, out, up, forward, w); arm(1, out, up, forward, w); };
const sin = Math.sin, bell = (k: number, a: number, b: number) => (k <= a || k >= b ? 0 : sin(((k - a) / (b - a)) * Math.PI) ** 0.7);
const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** Goes a little too far, then settles. */
const over = (k: number) => { const c = Math.min(1, Math.max(0, k)) - 1; return 1 + 2.4 * c * c * c + 1.4 * c * c; };

/** w how strong, k from 0 to 1, s seconds, d which side (1 or -1). */
type Draw = (w: number, k: number, s: number, d: number) => void;
const side = (d: number) => (d > 0 ? 0 : 1);
const G = {
  look: [2.8, (w, k, _s, d) => { const a = bell(k, 0, 0.5) - 0.8 * bell(k, 0.46, 1); add.hy += 0.8 * d * a * w; add.ty += 0.2 * d * (bell(k, 0.08, 0.56) - 0.8 * bell(k, 0.54, 1)) * w; add.hx -= 0.08 * w; }],
  shift: [3, (w, k, _s, d) => { add.tz += 0.09 * d * w; add.hz -= 0.12 * d * w; add.x -= 0.022 * d * w; add.lz -= 0.07 * d * w; add.rz -= 0.07 * d * w; add.hy += 0.25 * d * bell(k, 0.4, 0.8) * w; }],
  stretch: [2.8, (w, k, s) => { both(0.32 + 0.1 * sin(s * 3), 1, -0.1, w); add.tx -= 0.16 * w; add.hx -= 0.24 * w; add.y += 0.012 * bell(k, 0.3, 0.8); add.tz += 0.09 * sin(s * 2.4) * w; }],
  scratch: [2.1, (w, _k, s, d) => { arm(side(d), 0.22 + 0.09 * sin(s * 21), 1, -0.05, w); add.hz += 0.16 * d * w; add.hx += 0.14 * w; add.ty -= 0.1 * d * w; }],
  watch: [2.2, (w, k, s) => { arm(0, -0.32, 0.16, 0.95, w); add.hx += 0.3 * w; add.hy += 0.22 * w; add.ty -= 0.12 * w; add.rx -= 0.18 * Math.max(0, sin(s * 11)) * bell(k, 0.45, 0.95); }],
  phone: [5.4, (w, k, s, d) => { const up = bell(k, 0.55, 0.75); arm(side(d), -0.3, 0.1 + 0.02 * sin(s * 13), 0.95, w); add.hx += (0.36 - 0.42 * up) * w; add.hy += (0.12 * d + 0.4 * d * up) * w; add.tx += 0.05 * w; }],
  strap: [2.3, (w, k) => { both(-0.12, -0.1, 1, w); add.y += 0.012 * bell(k, 0.25, 0.6); add.tx -= 0.07 * bell(k, 0.25, 0.7) * w; add.hx += 0.08 * w; }],
  foot: [2.4, (w, _k, s, d) => { const up = Math.max(0, sin(s * 9)) * w; if (d > 0) add.lx -= 0.2 * up; else add.rx -= 0.2 * up; both(0.42, -0.72, -0.2, w * 0.7); add.hx += 0.05 * up; add.tz += 0.04 * d * w; }],
  hug: [3, (w, _k, s) => { both(-0.8, -0.12 + 0.04 * sin(s * 27), 0.62, w); add.tx += 0.14 * w; add.hx += 0.1 * w; add.tz += 0.014 * sin(s * 39) * w; }],
  yawn: [2.9, (w, k, _s, d) => { arm(side(d), -0.42, 0.46, 0.8, w); add.hx -= 0.3 * bell(k, 0.1, 0.8) * w; add.tx -= 0.1 * bell(k, 0.1, 0.8) * w; add.y += 0.006 * bell(k, 0.1, 0.7); }],
  kick: [2, (w, k, _s, d) => { const a = 0.4 * bell(k, 0.1, 0.42) - 0.75 * bell(k, 0.4, 0.75); if (d > 0) add.lx += a * w; else add.rx += a * w; add.hx += 0.3 * w; add.tx -= 0.08 * bell(k, 0.4, 0.75); }],
  bounce: [1.7, (w, k, s) => { const up = Math.abs(sin(s * 7.4)) * w; add.y += 0.04 * up * (1 - 0.5 * k); both(0.55, 0.1 + 0.4 * up, 0.5, w * 0.8); add.hx -= 0.1 * w; }],
  dance: [3.4, (w, _k, s) => { const a = sin(s * 6.2); add.tz += 0.15 * a * w; add.hz -= 0.2 * a * w; add.ty += 0.25 * sin(s * 3.1) * w; add.y += 0.014 * Math.abs(a) * w; arm(0, 0.45, 0.35 + 0.5 * a, 0.6, w); arm(1, 0.45, 0.35 - 0.5 * a, 0.6, w); }],
  wave: [2, (w, _k, s, d) => { arm(side(d), 0.45 + 0.3 * sin(s * 11), 0.95, 0.2, w); add.tz -= 0.07 * d * w; add.hz += 0.1 * d * w; add.y += 0.008 * w; }],
  sigh: [2.8, (w, k) => { const up = bell(k, 0, 0.4), down = bell(k, 0.32, 1); add.y += 0.008 * up; add.tx += (0.2 * down - 0.1 * up) * w; add.hx += (0.3 * down - 0.12 * up) * w; both(0.16, -1, 0.12, 0.8 * down * w); }],
  // In a talk
  explain: [2.5, (w, k, s, d) => { arm(side(d), 0.2 + 0.24 * sin(s * 5), 0.02 + 0.16 * sin(s * 7.5), 0.95, w); add.hx += 0.06 * sin(s * 7.5) * w; add.ty += 0.12 * d * w; add.hy -= 0.1 * d * w + 0.12 * d * bell(k, 0.5, 0.9); }],
  open: [2.3, (w, k, s) => { both(0.75, 0.02 + 0.08 * sin(s * 6), 0.7, w); add.hz += 0.12 * bell(k, 0.2, 0.9); add.tx -= 0.05 * w; }],
  point: [1.9, (w, k, _s, d) => { arm(side(d), 0.75, 0.22, 0.62, w); add.hy += 0.55 * d * bell(k, 0.05, 0.6); add.ty += 0.16 * d * w; }],
  laugh: [2.2, (w, _k, s, d) => { add.tx -= (0.12 + 0.045 * sin(s * 23)) * w; add.hx -= 0.2 * w; add.y += 0.006 * Math.abs(sin(s * 11.5)) * w; arm(side(d), -0.55, -0.35, 0.75, w); }],
  nod: [1.4, (w, _k, s) => { add.hx += 0.2 * sin(s * 9) * w; }],
  shake: [1.5, (w, _k, s) => { add.hy += 0.34 * sin(s * 10) * w; add.hx += 0.06 * w; }],
  shrug: [1.7, (w) => { both(0.85, -0.12, 0.5, w); add.hz += 0.18 * w; add.y += 0.01 * w; }],
  think: [2.8, (w, _k, _s, d) => { arm(side(d), -0.5, 0.36, 0.8, w); add.hz += 0.12 * d * w; add.hx -= 0.08 * w; add.hy += 0.3 * d * w; }],
  fold: [4.6, (w, _k, s, d) => { arm(0, -0.8, -0.05, 0.6, w); arm(1, -0.8, -0.2, 0.62, w); add.tx -= 0.05 * w; add.hz += 0.07 * d * sin(s * 1.6) * w; }],
  namaste: [2, (w, k) => { both(-0.5, 0.14, 0.85, w); add.tx += 0.17 * bell(k, 0.2, 0.85); add.hx += 0.2 * bell(k, 0.2, 0.85); }],
} satisfies Record<string, [number, Draw]>;
export type Gesture = keyof typeof G;

const NONE: Gesture[] = [];
/** What somebody does while standing, by mood or by what is going on. */
export const POOL: Record<string, Gesture[]> = {
  none: NONE,
  calm: ['look', 'shift', 'strap', 'stretch', 'scratch', 'yawn', 'foot', 'kick', 'watch'],
  afraid: ['hug', 'look', 'watch', 'strap', 'scratch', 'hug'],
  glad: ['bounce', 'dance', 'stretch', 'look', 'strap'],
  sad: ['sigh', 'kick', 'scratch', 'hug'],
  tells: ['explain', 'open', 'point', 'laugh', 'shrug', 'explain'],
  hears: ['nod', 'think', 'fold', 'laugh', 'nod', 'shift', 'strap'],
  answers: ['explain', 'nod', 'scratch', 'open', 'strap'],
  hurt: ['sigh', 'shake', 'fold'],
};
/** What each of them does while waiting, so nobody waits the same way. */
export const HABITS: Gesture[][] = [
  ['foot', 'watch', 'stretch', 'dance', 'look'], ['watch', 'foot', 'look', 'strap', 'sigh'], ['hug', 'look', 'strap', 'shift'], ['fold', 'stretch', 'look', 'laugh', 'shift'],
  ['scratch', 'think', 'look', 'yawn', 'kick'], ['phone', 'look', 'phone', 'dance', 'shift'], ['think', 'sigh', 'scratch', 'kick', 'yawn'], ['strap', 'bounce', 'look', 'phone', 'wave'],
];
export const GREETINGS: Gesture[] = ['wave', 'namaste', 'laugh', 'wave', 'open', 'bounce', 'namaste', 'wave'];

/** A way of walking. a is the swing of the legs from -1 to 1, up is 1 when they pass each other. legs shortens the step. */
interface Style { legs: number; draw: (w: number, a: number, up: number, t: number) => void }
export const WALKS: Style[] = [
  { legs: 1, draw: (w, a, up) => { add.tx += 0.09 * w; add.ty -= 0.12 * a * w; add.hy += 0.12 * a * w; add.y += 0.006 * up * w; } }, // brisk
  { legs: 0.78, draw: (w, a, up) => { both(-0.12, -0.1, 1, 0.9 * w); add.tx += 0.13 * w; add.hx += 0.16 * w; add.tz += 0.03 * a * w; add.y -= 0.006 * (1 - up) * w; } }, // shy, hands on the straps
  { legs: 0.95, draw: (w, a, up) => { add.tz += 0.1 * a * w; add.ty += 0.16 * a * w; add.hz -= 0.09 * a * w; add.tx -= 0.07 * w; add.y += 0.01 * up * w; } }, // swagger
  { legs: 0.9, draw: (w, a, up) => { add.y += 0.034 * up * w; add.hx -= 0.1 * up * w; both(0.6, -0.5 + 0.35 * up, 0.25, 0.6 * w); add.hz += 0.07 * a * w; } }, // bouncy
  { legs: 0.72, draw: (w, a, up) => { add.tx += 0.22 * w; add.hx += 0.16 * w; add.tz += 0.08 * a * w; both(0.12, -1, 0.42 + 0.1 * a, 0.85 * w); add.y -= 0.008 * up * w; } }, // tired
  { legs: 0.8, draw: (w, a, _u, t) => { const up = Math.max(0, sin(t * 0.9)) ** 6; arm(1, -0.3, 0.1, 0.95, w); add.hx += (0.36 - 0.4 * up) * w; add.hy -= (0.1 - 0.4 * up) * w; add.ty -= 0.05 * a * w; } }, // on the phone
  { legs: 0.88, draw: (w, a, _u, t) => { arm(0, -0.12, -0.1, 1, 0.9 * w); add.hy += 0.45 * sin(t * 0.8) * w; add.tx -= 0.04 * w; add.hz += 0.05 * a * w; } }, // one hand on the strap, looking around
  { legs: 0.98, draw: (w, a, up) => { add.y += 0.05 * up * w; arm(0, 0.35, -0.75, 0.75 * a, 0.9 * w); arm(1, 0.35, -0.75, -0.75 * a, 0.9 * w); add.tx -= 0.05 * w; add.hz += 0.08 * a * w; } }, // skips
];
export const RUNS: Style['draw'][] = [
  (w, a) => { arm(0, 0.06, -0.35, 0.9 - 0.9 * a, 0.9 * w); arm(1, 0.06, -0.35, 0.9 + 0.9 * a, 0.9 * w); add.tx += 0.06 * w; add.ty -= 0.14 * a * w; }, // arms tight, for the bus
  (w, a, _u, t) => { arm(0, 0.55 + 0.2 * sin(t * 17), 0.9, 0.3 + 0.4 * sin(t * 13), w); arm(1, 0.55 + 0.2 * sin(t * 15 + 1), 0.9, 0.3 + 0.4 * sin(t * 14 + 2), w); add.hx -= 0.14 * w; add.tz += 0.07 * a * w; }, // panic, arms in the air
  (w, a, _u, t) => { const back = Math.max(0, sin(t * 2.6)) ** 3; add.hy += 1.25 * back * w; add.ty += 0.35 * back * w; both(-0.12, -0.1, 1, 0.85 * w); add.tz += 0.05 * a * w; }, // looks over the shoulder, holding the bag
  (w, a, _u, t) => { const trip = Math.max(0, sin(t * 2.1 + 1)) ** 9; add.tx += (0.08 + 0.42 * trip) * w; add.hx -= 0.3 * trip * w; both(0.95, 0.2 + 0.4 * trip, 0.35, trip * w); add.y -= 0.022 * trip * w; add.ty -= 0.1 * a * w; }, // nearly falls over
  (w, a, up) => { both(1, 0.12 + 0.12 * a, -0.25, w); add.tz += 0.12 * a * w; add.y += 0.02 * up * w; add.tx -= 0.04 * w; add.hx -= 0.12 * w; }, // like a plane
];

export class Mover {
  private bones: THREE.Object3D[];
  private own: THREE.Quaternion[];
  private root?: THREE.Object3D;
  private at = new THREE.Vector3();
  private doing: Gesture | null = null;
  private last: Gesture | null = null;
  private t = 0; // seconds into the gesture
  private wait = 0.5 + Math.random() * 3;
  private side = 1;
  private pace = 1;
  private amp = 0;
  // Ghosts: the time they are held at, and how long still.
  private frozen = 0;
  private hold = 0;
  private twitch = 0;
  private jerk = [0, 0, 0];
  private due = 0;
  glitch = 0;

  constructor(scene: THREE.Object3D) {
    this.bones = NAMES.map((n) => scene.getObjectByName(n)!);
    this.own = this.bones.map((b) => b.quaternion.clone());
    this.root = scene.getObjectByName('root');
    if (this.root) this.at.copy(this.root.position);
  }
  /** The clip first. Its own pose is put back before, because the mixer skips bones that did not change. */
  start(mixer: THREE.AnimationMixer, dt: number, hop = 1): void {
    this.bones.forEach((b, i) => b.quaternion.copy(this.own[i]));
    this.root?.position.copy(this.at);
    mixer.update(dt);
    this.bones.forEach((b, i) => this.own[i].copy(b.quaternion));
    if (this.root) { this.at.copy(this.root.position); this.root.position.y *= hop; }
    for (const k in add) add[k as keyof typeof add] = 0;
    for (const i of [0, 1]) { hand[i].set(0, 0, 0); held[i] = 0; }
  }
  /** Then everything that was added since. legs under 1 takes shorter steps. */
  finish(up: boolean, legs = 1): void {
    const [legL, legR, torso, armL, armR, head] = this.bones;
    if (legs < 1) for (const i of [0, 1]) this.bones[i].quaternion.copy(REST).slerp(this.own[i], legs);
    const turn = (b: THREE.Object3D, x: number, y: number, z: number) => { if (x || y || z) b.quaternion.multiply(q.setFromEuler(e.set(x, y, z, 'YXZ'))); };
    turn(torso, add.tx, add.ty, add.tz);
    turn(head, add.hx - (up ? 0.22 : 0), add.hy, add.hz); // faces read from the high camera
    turn(legL, add.lx, 0, add.lz);
    turn(legR, add.rx, 0, add.rz);
    [armL, armR].forEach((b, i) => { if (held[i] > 0.001 && hand[i].lengthSq() > 1e-6) b.quaternion.slerp(q.setFromUnitVectors(SIDE[i], hand[i].normalize()), held[i]); });
    if (this.root) { this.root.position.x += add.x; this.root.position.y += add.y; }
  }
  /** Small things people do, one after another with uneven rests. A new pool lets the old gesture fade out. */
  act(pool: Gesture[], dt: number, rest = 2.2): void {
    if (this.doing) {
      const [length, draw] = G[this.doing] as [number, Draw];
      this.t += dt * this.pace;
      this.amp = pool.includes(this.doing) || this.amp > 1 ? this.amp : Math.max(0, this.amp - dt * 4);
      const k = this.t / length, w = over(this.t / 0.42) * ease((length - this.t) / 0.45) * Math.min(1, this.amp);
      if (k >= 1 || this.amp <= 0) { this.doing = null; this.wait = rest * (0.25 + Math.random() ** 2 * 2.2); } else draw(w, k, this.t, this.side);
    } else if (pool.length && (this.wait -= dt) <= 0) {
      let next = pool[Math.floor(Math.random() * pool.length)];
      if (next === this.last) next = pool[(pool.indexOf(next) + 1) % pool.length];
      this.now(next, 1);
    }
  }
  /** Do this one now. With amp over 1 it plays to the end whatever the pool says. */
  now(g: Gesture, amp = 2): void {
    this.doing = this.last = g;
    this.t = 0;
    this.amp = amp;
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.pace = 0.82 + Math.random() * 0.4;
  }
  get busy(): boolean { return this.doing !== null && this.amp > 1; }
  /** w how much of the style shows. t gives the slow parts their own clock. */
  gait(draw: Style['draw'], w: number, t: number): void {
    if (w < 0.01) return;
    const a = Math.max(-1, Math.min(1, this.own[0].x * 2));
    draw(w, a, 1 - Math.abs(a), t);
  }
  /** Seconds the clip of a ghost may move on now: nothing for a while, then all at once. */
  skip(dt: number, strength: number): number {
    this.due += dt;
    this.hold -= dt;
    if (this.hold > 0 && strength > 0.15) return 0;
    this.hold = strength * (Math.random() < 0.16 ? 0.24 + Math.random() * 0.3 : 0.05 + Math.random() * 0.07);
    this.frozen += this.due;
    const due = this.due;
    this.due = 0;
    // A burst of twitches, then nothing.
    if (this.twitch > 0) this.twitch--;
    else if (Math.random() < 0.05) this.twitch = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < 3; i++) this.jerk[i] = this.twitch ? (Math.random() - 0.5) * 2 : this.jerk[i] * 0.4;
    this.glitch = this.twitch === 1 ? (Math.random() - 0.5) * 0.22 * strength : 0;
    return due;
  }
  /** Four ways to be a ghost. The head never lets go of him. yaw is where he is, near 0 to 1, still 0 to 1 while they face each other. */
  haunt(kind: number, w: number, yaw: number, near: number, still: number): void {
    if (w < 0.01) return;
    const t = this.frozen + kind * 5, [j, l, m] = this.jerk, live = 1 - 0.85 * still, turn = Math.max(-1.5, Math.min(1.5, yaw)), grab = near * live;
    const lift = w * (1 - 0.8 * grab);
    if (kind === 0) { // hangs from the neck
      add.tx += (0.3 + 0.08 * sin(t * 1.1) * live) * w; add.tz += 0.1 * sin(t * 0.7) * live * w;
      arm(0, 0.1 + 0.1 * sin(t * 1.3), -1, 0.4 + 0.2 * sin(t * 0.9), lift); arm(1, 0.08, -1, 0.3 + 0.25 * sin(t * 1.1 + 2), lift);
      add.hz += (0.5 + 0.12 * sin(t * 0.6)) * w; add.lx += 0.16 * w; add.rx += (0.3 + 0.1 * sin(t)) * w;
    } else if (kind === 1) { // comes with the arms first
      add.tx += (0.42 + 0.1 * sin(t * 1.6) * live) * w; add.hx -= 0.42 * w;
      arm(0, 0.12, 0.3 + 0.24 * sin(t * 1.9), 1, lift); arm(1, 0.3, -0.12 + 0.2 * sin(t * 1.4 + 1), 1, lift);
      add.lx += 0.62 * w; add.rx += 0.4 * w; add.hz -= 0.24 * w;
    } else if (kind === 2) { // the body looks away, the face does not
      add.ty += (1.05 + 0.2 * sin(t * 0.8) * live) * w; add.hy -= 0.85 * w; add.tz -= 0.16 * w;
      arm(0, 0.3, -1, -0.5, lift); arm(1, 0.55, 0.85 + 0.12 * sin(t * 2.2), -0.45, lift);
      add.hz -= 0.36 * w; add.lx -= 0.12 * w; add.rx += 0.24 * w;
    } else { // on strings
      const pull = Math.floor(t * 1.7) % 4;
      arm(0, 0.8, pull === 1 ? 0.95 : 0.35, 0.1, lift); arm(1, 0.8, pull === 2 || pull === 1 ? 0.85 : -0.2, 0.15, lift);
      add.hx += (pull === 3 ? -0.3 : 0.4) * live * w; add.hz += (pull % 2 ? 0.3 : -0.3) * w; add.tz += (pull % 2 ? -0.1 : 0.12) * live * w;
      add.lx -= (pull === 0 ? 0.5 : 0.05) * live * w; add.rx -= (pull === 2 ? 0.45 : 0) * live * w; add.y += pull === 1 ? 0.03 * w : 0;
    }
    // Close to him the hands come up. Face to face everything stops, and only the head tips over, slowly.
    arm(0, -0.05 + 0.1 * j, 0.22 + 0.1 * l, 1, grab * w); arm(1, 0.02 + 0.1 * m, 0.1 - 0.1 * l, 1, grab * w);
    add.hy += (0.3 * turn + 0.5 * j * live) * w; // the face stays open to the camera
    add.hx += 0.26 * l * live * w;
    add.hz += (0.42 * m * live + (0.3 + 0.24 * sin(t * 0.35)) * still) * w;
    add.ty += 0.16 * m * live * w;
  }
  /** The way he carries himself: shoulders up and head down for fear, one long breath in a stay. */
  carry(fear: number, breath: number, standing: number): void {
    add.tx += 0.12 * fear * standing - 0.14 * breath;
    add.hx += 0.14 * fear * standing - 0.1 * breath;
    both(-0.3, -0.12, 0.95, 0.75 * Math.max(0, fear - 0.35) * standing);
    both(0.6, -0.8, 0.1, 0.7 * breath);
  }
}
