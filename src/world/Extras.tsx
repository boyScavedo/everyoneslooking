'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { found, game, view } from '../game/run';
import { crowd } from '../game/crowd';
import { corner } from '../game/sim/step';
import { QUIET, pushOut } from '../game/sim/map';
import { chill, worn } from './cold';
import { hideFeatures } from './face';
import { useClone } from './People';

/** People busy with their own day: friends walking together, groups talking, someone waiting. Grey until he says hi. */
const MODELS = ['female-a', 'male-c', 'female-e', 'male-f', 'female-b', 'male-g', 'female-f', 'male-d', 'female-c', 'male-e'].map((m) => 'character-' + m);
const STRIDE = 1.6; // metres in one walk cycle, as WALK_STRIDE in People.tsx
const EDGE = { x0: 3, x1: 113, z: 6.7 }; // houses, hedge and college wall start behind this
// Friends out for a walk: from x, to x, z, metres a second, how many, seconds they wait at each end.
const WALKS: [number, number, number, number, number, number][] = [
  [4, 32, 2.6, 1.25, 2, 5], [30, 6, -1.9, 1.1, 3, 7], [12, 44, 3.9, 1.45, 1, 3], [38, 14, 1.4, 1.3, 2, 6],
  [34, 62, -1.7, 1.2, 3, 6], [64, 40, 2.4, 1.35, 2, 4], [48, 78, 1.2, 1.5, 1, 3], [80, 56, -2, 1.15, 2, 8],
  [72, 100, 2.7, 1.25, 3, 5], [108, 82, -2.2, 1.3, 2, 6], [88, 112, 1.5, 1.45, 1, 4], [111, 90, 3, 1.15, 2, 7],
];
// People standing together: x, z, how many. One alone is waiting for somebody.
const STANDS: [number, number, number][] = [[6, 4.4, 3], [13, -3.8, 1], [17.5, 3.4, 2], [31, -2.9, 3], [40, 5, 1], [45, 2.6, 2], [59, -4.6, 1], [61, 3.2, 3], [70, 2.8, 2], [77, -2.8, 1], [84, 3, 4], [91, -3, 2], [99, 3.1, 3], [105, -2.8, 1], [110, 3.4, 2]];

interface Body { x: number; z: number; vx: number; vz: number; turn: number; tx: number; tz: number; face: number; pace: number; gesture: number }
interface Plan { group: number; slot: number; size: number; walk: boolean }
const PLANS: Plan[] = [
  ...WALKS.flatMap((w, group) => Array.from({ length: w[4] }, (_, slot) => ({ group, slot, size: w[4], walk: true }))),
  ...STANDS.flatMap((s, group) => Array.from({ length: s[2] }, (_, slot) => ({ group, slot, size: s[2], walk: false }))),
];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bodies: Body[] = PLANS.map((p) => {
  const [x, z] = p.walk ? [WALKS[p.group][0], WALKS[p.group][2]] : STANDS[p.group];
  const b: Body = { x, z, vx: 0, vz: 0, turn: 0, tx: x, tz: z, face: 0, pace: 1.3, gesture: 0 };
  plan(b, p, 0);
  b.x = b.tx; b.z = b.tz; b.turn = b.face;
  return b;
});
crowd.at = bodies;

/** Where this person wants to be at time t. A group shares one path, side by side and a little out of line. */
function plan(b: Body, p: Plan, t: number): void {
  if (!p.walk) {
    const [x, z, n] = STANDS[p.group], a = (p.slot / n) * Math.PI * 2 + p.group * 1.3, ring = n === 1 ? 0 : 0.45 + n * 0.11;
    b.tx = x + Math.cos(a) * ring;
    b.tz = z + Math.sin(a) * ring;
    b.pace = 1.2;
    // In a circle they face the one who talks. Alone they look up and down the street.
    const speaker = Math.floor(t / 3.4 + p.group) % n, sa = (speaker / n) * Math.PI * 2 + p.group * 1.3;
    const inward = Math.atan2(x - b.tx, z - b.tz);
    b.face = n === 1 ? Math.sin(t * 0.45 + p.group) * 1.1 + 0.2 : speaker === p.slot ? inward : inward + 0.55 * wrap(Math.atan2(x + Math.cos(sa) * ring - b.tx, z + Math.sin(sa) * ring - b.tz) - inward);
    b.gesture = n > 1 && speaker === p.slot ? 1 : 0;
    return;
  }
  const [from, to, z, v, , wait] = WALKS[p.group];
  const go = Math.abs(to - from) / v, lap = 2 * (go + wait), s = (t + p.group * 9.7) % lap;
  const back = s >= go + wait, k = Math.min(1, (back ? s - go - wait : s) / go), dir = Math.sign(to - from) * (back ? -1 : 1);
  const resting = k >= 1;
  const row = (p.slot - (p.size - 1) / 2) * 0.95;
  b.tx = (back ? to + (from - to) * k : from + (to - from) * k) - dir * (p.slot % 2) * 0.35;
  b.tz = z + row;
  b.pace = v * 1.35;
  b.face = resting ? (p.size === 1 ? Math.sin(t * 0.6) * 0.9 : Math.atan2(0.4, -row)) : dir * (Math.PI / 2);
  b.gesture = resting && p.size > 1 && Math.floor(t / 2.6) % p.size === p.slot ? 1 : 0;
}

let clock = 0;
/** Moves everybody once a frame: toward their place, around him, around each other, never into a wall. */
function moveAll(dt: number): void {
  const h = Math.min(dt, 1 / 20), hero = view.player;
  clock += h;
  bodies.forEach((b, i) => {
    plan(b, PLANS[i], clock);
    if (crowd.talking === i) { b.tx = b.x; b.tz = b.z; b.gesture = 1; b.face = Math.atan2(hero.x - b.x, hero.z - b.z); }
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
    const speed = d < 0.12 ? 0 : Math.min(b.pace, d * 1.8);
    let wx = d > 0 ? (dx / d) * speed : 0, wz = d > 0 ? (dz / d) * speed : 0;
    // They see a person coming and step around, wider for him and for the people of the story.
    const dodge = (o: { x: number; z: number }, room: number) => {
      const ox = b.x - o.x, oz = b.z - o.z, od = Math.hypot(ox, oz);
      if (od >= room || od < 1e-4) return;
      const push = (1 - od / room) * 2.6;
      wx += (ox / od) * push * 0.6;
      wz += ((Math.abs(oz) < 0.15 ? (i % 2 ? 1 : -1) : oz / od)) * push;
    };
    if (crowd.talking !== i) {
      if (Math.abs(hero.x - b.x) < 2) dodge(hero, PLANS[i].walk ? 1.6 : 0.8);
      for (const g of view.ghosts) if (Math.abs(g.x - b.x) < 2) dodge(g, 1.5);
      for (let j = 0; j < bodies.length; j++) if (j !== i && Math.abs(bodies[j].x - b.x) < 1) dodge(bodies[j], PLANS[j].walk === PLANS[i].walk && PLANS[j].group === PLANS[i].group ? 0.6 : 0.95);
    }
    const k = 1 - Math.exp(-6 * h);
    b.vx += (wx - b.vx) * k;
    b.vz += (wz - b.vz) * k;
    const ox = b.x, oz = b.z;
    b.x += b.vx * h;
    b.z += b.vz * h;
    pushOut(b, 0.4);
    b.x = Math.min(EDGE.x1, Math.max(EDGE.x0, b.x));
    b.z = Math.min(EDGE.z, Math.max(-EDGE.z, b.z));
    b.vx = (b.x - ox) / h; // what a wall took away is not walked
    b.vz = (b.z - oz) / h;
    const want = Math.hypot(b.vx, b.vz) > 0.35 ? Math.atan2(b.vx, b.vz) : b.face;
    b.turn += wrap(want - b.turn) * (1 - Math.exp(-5 * h));
  });
}
const NO_FACE = () => new THREE.Group();
/** Body and head of one model as a single mesh, so a person costs one draw. With a face, and without one. */
const looks = new Map<string, { faced: THREE.BufferGeometry; blank: THREE.BufferGeometry; cold: THREE.Material; warm: THREE.Material }>();
function lookOf(model: string, body: THREE.SkinnedMesh, head: THREE.SkinnedMesh) {
  let look = looks.get(model);
  if (!look) {
    const join = (top: THREE.BufferGeometry) => mergeGeometries([body.geometry, top].map((g) => {
      const c = g.clone();
      for (const name of Object.keys(c.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(name)) c.deleteAttribute(name);
      return c;
    }));
    const cold = chill(body.material as THREE.Material, 'person');
    looks.set(model, (look = { faced: join(head.geometry), blank: join(hideFeatures(head.geometry, 0.37, 0.545)), cold, warm: worn(body.material as THREE.Material) }));
  }
  return look;
}

/** Drained by fear. In their own colours by daylight, or once he has said hi. */
function useExtra(index: number) {
  const id = MODELS[index % MODELS.length], model = useClone(id, NO_FACE);
  const paint = useMemo(() => {
    const body = model.scene.getObjectByName('body-mesh') as THREE.SkinnedMesh, head = model.scene.getObjectByName('head-mesh') as THREE.SkinnedMesh;
    const look = lookOf(id, body, head);
    head.visible = false;
    return (day: boolean) => { body.geometry = day ? look.faced : look.blank; body.material = day ? look.warm : look.cold; };
  }, [model.scene, id]);
  const wasDay = useRef<boolean | null>(null);
  return { ...model, dress: () => {
    const day = game.phase === 'replay' || game.phase === 'results' || crowd.greeted.has(index)
      || ((index * 7) % PLANS.length) / PLANS.length < (found.length - 2) / 12 // with every ending more of them keep their colours
      || view.ghosts.some((g, i) => game.ghosts[i].mode === 'human' && Math.hypot(g.x - bodies[index].x, g.z - bodies[index].z) < 8.5); // where the street has its colour back, so do they
    if (day !== wasDay.current) paint((wasDay.current = day));
  } };
}


function Someone({ index }: { index: number }) {
  const { scene, actions, play, pose, dress } = useExtra(index);
  const b = bodies[index];
  const wasWalking = useRef(false);
  useFrame(({ camera }, dt) => {
    // Nobody stands right in front of the lens when the camera comes close.
    scene.visible = Math.abs(b.x - view.player.x) < 21 && (b.z < view.player.z + 1 || Math.hypot(camera.position.x - b.x, camera.position.z - b.z) > 3.9);
    if (!scene.visible) return;
    dress();
    const speed = Math.hypot(b.vx, b.vz);
    // Two limits, so a slow person does not flicker between standing and walking.
    wasWalking.current = speed > (wasWalking.current ? 0.18 : 0.35);
    if (wasWalking.current) play('walk', Math.max(0.45, (speed * (actions.walk?.getClip().duration ?? 1)) / STRIDE));
    else if (b.gesture) play(index % 2 && actions['interact-right'] ? 'interact-right' : 'emote-yes', 0.55 + (index % 3) * 0.1);
    else play('idle', 0.75 + (index % 4) * 0.12);
    scene.position.set(b.x, 0, b.z);
    scene.rotation.y = b.turn;
    pose(dt, crowd.talking === index);
  });
  return <primitive object={scene} />;
}

/** A soft warm patch on the ground where he can rest. It fades as he uses it up. */
function Corner({ index }: { index: number }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#8fe0c8', transparent: true, depthWrite: false }), []);
  const q = QUIET[index];
  useFrame(({ clock: c }) => {
    const day = game.phase === 'replay' || game.phase === 'results';
    mat.opacity = day ? 0 : (0.1 + 0.4 * (corner.left[index] / 40)) * (0.85 + 0.15 * Math.sin(c.elapsedTime * 1.6));
  });
  return <mesh position={[q.x, 0.03, q.z]} rotation={[-Math.PI / 2, 0, 0]} material={mat}><ringGeometry args={[q.r - 0.22, q.r, 48]} /></mesh>;
}

export default function Extras() {
  useFrame((_, dt) => moveAll(dt));
  return <>{PLANS.map((_, i) => <Someone key={i} index={i} />)}{QUIET.map((_, i) => <Corner key={i} index={i} />)}</>;
}
