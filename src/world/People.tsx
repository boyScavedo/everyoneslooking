'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { bond, daylight, game, replay, strangers, talk, view, onGameEvent } from '../game/run';
import { crowd } from '../game/crowd';
import { circles, worn } from './cold';
import { LOOKS } from '../content/looks';
import { ghostFace, scaredFace } from './face';
import { dressHero, ghostMaterial } from './materials';
import { GREETINGS, HABITS, Mover, POOL, RUNS, WALKS } from './motion';
import { STUDENT_MODEL, studentMaterial, studentOf } from './students';

const PERSON_HEIGHT = 1.75; // same people as Person.tsx: size, faces and ghost look

export function useClone(modelId: string, makeFace: () => THREE.Group) {
  const gltf = useGLTF('/models/people/' + modelId + '.glb');
  const scene = useMemo(() => {
    const s = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const height = box.max.y - box.min.y;
    s.scale.setScalar(PERSON_HEIGHT / height);
    s.userData.height = height;
    s.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
        o.frustumCulled = false;
        o.castShadow = true;
      }
    });
    // Pin the face while the model is still in its rest pose.
    const face = makeFace(), head = s.getObjectByName('head');
    s.add(face);
    s.updateMatrixWorld(true);
    head?.attach(face);
    s.userData.face = face;
    return s;
  }, [gltf, makeFace]);
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  const actions = useMemo(() => {
    const map: Record<string, THREE.AnimationAction> = {};
    for (const c of gltf.animations) map[c.name] = mixer.clipAction(c, scene);
    return map;
  }, [gltf, mixer, scene]);
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);
  const current = useRef('');
  const play = (name: string, rate = 1, once = false) => {
    const next = actions[name];
    if (!next) return;
    if (once) {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
    }
    // Only on a change of clip: a fade that restarts every frame never gets past its first frame.
    if (once || current.current !== name) {
      if (actions[current.current]) actions[current.current].fadeOut(0.18);
      next.reset().fadeIn(current.current ? 0.18 : 0).play();
      current.current = name;
    }
    next.setEffectiveTimeScale(rate);
  };
  const mover = useMemo(() => new Mover(scene), [scene]);
  return { scene, mixer, actions, play, mover, face: scene.userData.face as THREE.Group };
}

/** What his face says: fear 0 to 1, joy and sadness 0 to 1, gasp for a mouth that opens, look -1 to 1 for the eyes. Child order comes from scaredFace. */
function setFace(face: THREE.Group, fear: number, joy: number, sad: number, gasp: number, look: number) {
  const [eyeL, browL, eyeR, browR, mouth, inner, sweat, smile, frown, cheekL, cheekR] = face.children;
  const glad = joy > 0.5, down = !glad && sad > 0.5;
  browL.rotation.z = 0.42 * (0.3 + 0.7 * Math.max(fear, sad)) * (1 - joy) - 0.12 * joy;
  browR.rotation.z = -browL.rotation.z;
  browL.position.y = browR.position.y = 0.54 + 0.014 * Math.max(joy, gasp);
  eyeL.position.x = -0.062 + 0.012 * look;
  eyeR.position.x = 0.062 + 0.012 * look;
  const wide = 1 - 0.35 * fear + 0.1 * joy; // small pupils for fear, big ones for joy
  eyeL.scale.set(0.037 * wide, 0.043 * wide, 1);
  eyeR.scale.copy(eyeL.scale);
  const open = Math.max(fear, gasp);
  mouth.visible = !glad && !down;
  mouth.scale.set(0.05 + 0.03 * open, 0.02 + 0.055 * open, 1);
  inner.visible = mouth.visible && open > 0.5;
  sweat.visible = fear > 0.6;
  smile.visible = cheekL.visible = cheekR.visible = glad;
  frown.visible = down;
}

const REDUCED = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clampRate = (v: number) => Math.min(1.3, Math.max(0.6, v));
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
// Metres he covers in one full cycle of each clip, from the leg swing of the model. Keeps the feet from sliding.
const WALK_STRIDE = 1.6;
const RUN_STRIDE = 2.7;
const OPEN = 0.68; // two who talk stand a little open to the camera, like on a stage, so both faces show
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function Hero() {
  const { scene, face, actions, mixer, mover } = useClone(STUDENT_MODEL, scaredFace);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const fear = useRef(0);
  const mood = useRef({ joy: 0, sad: 0, gasp: 0, look: 0, gladT: 0, sadT: 0 });
  useEffect(() => onGameEvent((e) => {
    if (e.type === 'revealed') { mood.current.gladT = 4; mood.current.sadT = 0; }
    if (e.type === 'fled') { mood.current.sadT = 3.5; mood.current.gladT = 0; }
  }), []);
  const turn = useRef(0);
  const prevSpeed = useRef(0);
  const accel = useRef(0);
  const squash = useRef(0);
  const wasSprint = useRef(false);
  const gait = useRef({ move: 0, run: 0, phase: 0, pitch: 0, pitchV: 0, bank: 0 });
  const way = useRef({ walk: 0, run: 0, next: 0, on: 0, legs: 1 }); // which walk and run he is in now

  useEffect(() => {
    const was: [THREE.Mesh, THREE.BufferGeometry, THREE.Material | THREE.Material[]][] = [];
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.name === 'body-mesh' || m.name === 'head-mesh') was.push([m, m.geometry, m.material]); });
    const made = dressHero(scene);
    return () => {
      made.forEach((m) => m.dispose());
      for (const [m, geometry, material] of was) Object.assign(m, { geometry, material }); // a second run starts from the model
    };
  }, [scene]);

  useFrame((state, dt) => {
    const h = Math.min(dt, 1 / 30);
    const t = state.clock.elapsedTime;
    const p = view.player;
    const lvl = game.anxiety;
    fear.current += (lvl / 100 - fear.current) * (1 - Math.exp(-5 * h));
    // Glad after a talk, a hello or while he is calm. Sad after he walked around somebody. A gasp when a ghost is close.
    const m = mood.current, ease = 1 - Math.exp(-9 * h);
    if (!talk.id) m.gladT -= h;
    m.sadT -= h;
    let close = -1, best = 5;
    game.ghosts.forEach((g, i) => { const d = Math.hypot(view.ghosts[i].x - p.x, view.ghosts[i].z - p.z); if (g.mode !== 'human' && d < best) { best = d; close = i; } });
    const again = game.phase === 'replay', seen = again && !replay.felt;
    const glad = talk.id ? talk.round > 0 && talk.kind !== 2 : seen ? lvl < 40 : lvl < 70 && m.sadT <= 0 && (m.gladT > 0 || crowd.time > 0 || (lvl < 15 && close < 0));
    m.joy += ((glad ? 1 : 0) - m.joy) * ease;
    m.sad += (((talk.id ? talk.round > 0 && talk.kind === 2 : m.sadT > 0 && lvl < 70) ? 1 : 0) - m.sad) * ease;
    m.gasp += ((talk.id ? 0.4 : seen ? 0 : close >= 0 ? 1 - best / 5 : game.player.running ? 0.45 : 0) - m.gasp) * ease;
    const eyes = close >= 0 ? Math.sin(Math.atan2(view.ghosts[close].x - p.x, view.ghosts[close].z - p.z) - turn.current) : 0;
    m.look += (eyes - m.look) * ease;
    setFace(face, fear.current, m.joy, m.sad, m.gasp, m.look);
    // Speed changes lean him; a stop from a sprint squashes him.
    const moving = p.speed > 0.15;
    const sprinting = moving && game.player.running;
    accel.current += ((p.speed - prevSpeed.current) / Math.max(dt, 1e-4) - accel.current) * (1 - Math.exp(-8 * h));
    prevSpeed.current = p.speed;
    if (wasSprint.current && !moving) squash.current = 0.2;
    wasSprint.current = sprinting;
    squash.current = Math.max(0, squash.current - h);
    const sq = squash.current / 0.2;
    // In a stay he turns to the ghost. Otherwise he faces where he goes, a little toward the camera on the sides.
    const st = game.staying;
    const facing = st?.strangerId ?? talk.id ?? (again && p.speed < 0.3 ? replay.moments[replay.index]?.strangerId : null);
    const idx = facing ? strangers.findIndex((s) => s.id === facing) : -1;
    const want = idx >= 0 ? OPEN * Math.atan2(view.ghosts[idx].x - p.x, view.ghosts[idx].z - p.z) : game.player.heading - 0.3 * Math.sin(game.player.heading);
    const turned = wrap(want - turn.current) * (1 - Math.exp(-13 * h));
    turn.current = wrap(turn.current + turned);
    // Legs: idle, walk and sprint blend by speed. The step moves on with the metres walked, so feet and ground agree.
    const go = gait.current;
    const k = 1 - Math.exp(-14 * h);
    if (go.move < 0.03 && moving) go.phase = 0;
    go.move += ((st || !moving ? 0 : smooth(0.1, 1.4, p.speed)) - go.move) * k;
    go.run += (smooth(2.8, 4.8, p.speed) - go.run) * k;
    go.phase = (go.phase + (p.speed * Math.min(dt, 0.1)) / (WALK_STRIDE * way.current.legs + (RUN_STRIDE - WALK_STRIDE * way.current.legs) * go.run)) % 1;
    for (const [name, weight] of [['idle', 1 - go.move], ['walk', go.move * (1 - go.run)], ['sprint', go.move * go.run]] as const) {
      const a = actions[name];
      if (!a.isRunning()) a.play().setEffectiveTimeScale(name === 'idle' ? 1 : 0);
      a.setEffectiveWeight(weight);
      if (name !== 'idle') a.time = go.phase * a.getClip().duration;
    }
    // The body follows late: it leans into a start, tips past upright on a stop, and banks into a turn.
    const pitch = REDUCED ? 0 : Math.max(-0.16, Math.min(0.16, accel.current * 0.02)) + 0.1 * go.run * go.move;
    go.pitchV += ((pitch - go.pitch) * 170 - 15 * go.pitchV) * h;
    go.pitch += go.pitchV * h;
    const bank = REDUCED ? 0 : Math.max(-0.2, Math.min(0.2, (-turned / Math.max(h, 1e-4)) * 0.035)) * go.move;
    go.bank += (bank - go.bank) * (1 - Math.exp(-9 * h));
    if (group.current) {
      group.current.position.set(p.x, 0, p.z);
      group.current.rotation.y = turn.current;
      // Anxiety 70 and up: a small tremble from layered sines.
      if (!REDUCED && lvl >= 70) group.current.position.x += ((lvl - 70) / 30) * 0.02 * (Math.sin(t * 31) * 0.6 + Math.sin(t * 47) * 0.4);
    }
    if (body.current) {
      const bp = !REDUCED && st ? st.cycle.progress : 0;
      body.current.rotation.x = go.pitch - 0.1 * fear.current * (1 - go.move); // standing, he leans away
      body.current.rotation.z = go.bank;
      const breath = 1 + 0.04 * bp;
      const sx = (1 + 0.06 * sq) * breath;
      body.current.scale.set(sx, (1 - 0.08 * sq) * breath, sx);
    }
    mover.start(mixer, dt, 1 - 0.6 * go.run * go.move); // the sprint clip hops half a metre, too much for a scared run
    if (!REDUCED) {
      // Every start and every few seconds he goes another way, picked by how he feels.
      const w = way.current, f = fear.current, run = go.run > 0.5;
      if (go.move > 0.05 && ((w.next -= h) <= 0 || run !== (w.run >= 0))) {
        const list = run ? (m.joy > 0.5 ? [4, 4, 0] : f > 0.6 ? [1, 2, 3, 1] : [0, 2, 0, 3]) : m.joy > 0.5 ? [3, 7, 2] : f > 0.6 ? [1, 1, 4] : m.sad > 0.4 ? [4] : [6, 0, 1, 5, 6];
        const pick = list[Math.floor(Math.random() * list.length)];
        if (run) w.run = pick; else { w.run = -1; w.walk = pick; }
        w.next = 5 + Math.random() * 7;
        w.on = 0; // the new way eases in
      }
      if (go.move <= 0.05) w.next = 0;
      w.on = Math.min(1, w.on + 2.6 * h);
      const on = go.move * w.on;
      w.legs += ((run ? 1 : 1 - (1 - WALKS[w.walk].legs) * w.on) - w.legs) * ease;
      if (w.run >= 0) mover.gait(RUNS[w.run], on * go.run, t);
      else mover.gait(WALKS[w.walk].draw, on * (1 - go.run), t);
      const alone = go.move < 0.25 && !st;
      mover.act(!alone ? POOL.none : talk.id ? POOL.answers : f > 0.6 ? POOL.afraid : m.joy > 0.5 ? POOL.glad : m.sad > 0.4 ? POOL.sad : POOL.calm, h, talk.id ? 1.6 : 1.3);
      mover.carry(f, st ? st.cycle.progress : 0, 1 - 0.7 * go.move);
    }
    mover.finish(true, way.current.legs);
  });

  return (
    <group ref={group}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
    </group>
  );
}


/** The mask softens with every good breath. Child order comes from ghostFace: socket, pupil, socket, pupil, mouth, then the friend. */
function setCalm(face: THREE.Group, calm: number, friend: boolean) {
  face.children.forEach((c, i) => { c.visible = i < 5 !== friend; });
  for (const i of [0, 2]) {
    face.children[i].scale.y = 1 - 0.45 * calm;
    face.children[i].position.y = 0.47 * 0.45 * calm;
    face.children[i + 1].scale.setScalar(0.015 + 0.02 * calm);
  }
  face.children[4].scale.y = 1 - 0.8 * calm;
  face.children[4].position.y = 0.385 * 0.8 * calm;
}
/** The drawn face, alive: it blinks, looks at him and laughs. look and up go from -1 to 1. */
function setFriend(face: THREE.Group, t: number, look: number, up: number, glad: boolean) {
  const f = face.children, blink = t % 3.7 < 0.13 || (t % 11.3 > 5 && t % 11.3 < 5.12) ? 0.08 : 1;
  for (const s of [0, 1]) {
    const [white, pupil, brow] = [f[5 + s * 4], f[6 + s * 4], f[7 + s * 4]], x = s ? 0.064 : -0.064;
    white.scale.y = 0.1 * blink;
    pupil.scale.y = 0.05 * blink;
    pupil.position.x = x + 0.016 * look;
    pupil.position.y = 0.481 + 0.012 * up;
    brow.position.y = glad ? 0.566 : 0.553;
  }
  f[13].visible = glad;
  f[14].visible = !glad;
}

/** Prachi's ghost material plus an opacity, so one ghost can step back alone. */
const TINTS = ['#c9705a', '#6f8f5a', '#e0a63f', '#c2517a', '#b4622d', '#7a63b8', '#2f8d79', '#d9608c'];
function fadingGhost(height: number, tint: string): THREE.ShaderMaterial {
  const m = ghostMaterial(height);
  m.uniforms.uOpacity = { value: 1 };
  m.uniforms.uKnown = { value: 0 }; // 0 cold glass, 1 nearly the person he knows
  m.uniforms.uTint = { value: new THREE.Color(tint) };
  m.fragmentShader = m.fragmentShader
    .replace('uniform vec3 uRim;', 'uniform vec3 uRim;\nuniform float uOpacity;\nuniform float uKnown;\nuniform vec3 uTint;')
    .replace('mix(vec3(0.07, 0.1, 0.15), uRim * 1.2, rim)', 'mix(mix(vec3(0.07, 0.1, 0.15), uTint * (0.7 + 0.3 * vUp), uKnown), uRim * 1.2, rim * (1.0 - 0.45 * uKnown))')
    .replace('(0.72 + 0.28 * rim) * feet)', 'mix(0.72 + 0.28 * rim, 0.96, uKnown) * max(feet, uKnown) * uOpacity)');
  return m;
}
const COLD_RIM = new THREE.Color('#CFE3F2'), WARM_RIM = new THREE.Color('#FFE0B0');

// Reveal height: squash to 0.85 by 0.15 s, stretch to 1.15 at 0.2 s (the material swap), settle by 0.9 s.
function revealHeight(s: number): number {
  if (s < 0.15) return 1 - 0.15 * easeOut(s / 0.15);
  if (s < 0.2) return 0.85 + 0.3 * easeOut((s - 0.15) / 0.05);
  if (s < 0.9) return 1.15 - 0.15 * easeOut((s - 0.2) / 0.7);
  return 1;
}

function Stranger({ index }: { index: number }) {
  const s = strangers[index];
  const { scene, face, mixer, play, mover } = useClone(STUDENT_MODEL, ghostFace);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const ready = useRef(false);
  const greeted = useRef(false);
  const phase = useRef<'ghost' | 'reveal' | 'human'>('ghost');
  const sinceT = useRef(0); // seconds since the reveal began
  const visualHuman = useRef<boolean | null>(null);
  const calm = useRef(0);
  const ownX = useRef(0);
  const ownZ = useRef(0);
  const growT = useRef(0);
  const growV = useRef(0);
  const turnT = useRef(0);
  const tiltAmt = useRef(0);
  const swayAmt = useRef(0);
  const flinchT = useRef(0);
  const style = WALKS[[0, 0, 1, 2, 4, 5, 1, 3][index]];
  const alpha = useRef(1);
  const mark = useRef<THREE.Mesh>(null);
  const ghostMat = useMemo(() => fadingGhost(scene.userData.height, TINTS[index % TINTS.length]), [scene, index]);
  useEffect(() => () => ghostMat.dispose(), [ghostMat]);

  // The hero's own model, dressed as this student. The clone keeps the shapes of the file, so they are swapped before the first frame.
  const meshes = useMemo(() => {
    const body = scene.getObjectByName('body-mesh') as THREE.SkinnedMesh, head = scene.getObjectByName('head-mesh') as THREE.SkinnedMesh;
    if (!scene.userData.dressed) {
      const look = studentOf(LOOKS[s.id], body.geometry, head.geometry);
      body.geometry = look.body;
      head.geometry = look.head;
      scene.userData.dressed = true;
    }
    return [body, head];
  }, [scene, s.id]);
  const applyMaterials = (human: boolean) => meshes.forEach((m) => { m.material = human ? worn(studentMaterial) : ghostMat; });

  useEffect(() => {
    ready.current = true;
    const unsubscribe = onGameEvent((e) => {
      if (e.type === 'breath' && e.good && e.strangerId === s.id) flinchT.current = 0.25;
    });
    return () => { unsubscribe(); ready.current = false; };
  }, [s.id]);

  useFrame((state, dt) => {
    const gh = game.ghosts[index];
    const vg = view.ghosts[index];
    const g = group.current;
    const b = body.current;
    if (!gh || !vg || !ready.current || !g || !b) return; // the first frame can run before the effect made the materials
    const h = Math.min(dt, 1 / 30);
    const t = state.clock.elapsedTime;
    const p = view.player;
    const dist = Math.hypot(vg.x - p.x, vg.z - p.z);
    const human = gh.mode === 'human';
    const day = daylight();
    const speed = Math.hypot(vg.x - ownX.current, vg.z - ownZ.current) / Math.max(dt, 1e-3);
    const goes = Math.atan2(vg.x - ownX.current, vg.z - ownZ.current);
    ownX.current = vg.x;
    ownZ.current = vg.z;
    const st = game.staying;
    const ended = game.phase === 'ended';
    // A ghost running past the hero dims so it does not cover him. The one being faced stays clear.
    const near = !human && st?.strangerId !== s.id && Math.abs(vg.x - p.x) < 1.4 && vg.z > p.z;
    const alphaTo = !human && (ended || near) ? 0.3 : 1;
    alpha.current += (alphaTo - alpha.current) * (1 - Math.exp(-8 * h));
    ghostMat.uniforms.uOpacity.value = alpha.current;
    if (!REDUCED) ghostMat.uniforms.uTime.value = t;
    face.children.forEach((c) => { ((c as THREE.Mesh).material as THREE.Material).opacity = alpha.current; });
    const known = game.phase === 'replay' ? 0 : bond(s.id);
    calm.current += (Math.max(gh.clarity / 3, known) - calm.current) * (1 - Math.exp(-5 * h));
    const friend = visualHuman.current === true || known >= 0.6;
    setCalm(face, calm.current, friend);
    ghostMat.uniforms.uKnown.value = known;
    ghostMat.uniforms.uRim.value.lerpColors(COLD_RIM, WARM_RIM, calm.current);

    // A restart puts everyone back to a ghost at once.
    if (!human && phase.current !== 'ghost') {
      phase.current = 'ghost';
      sinceT.current = 0;
      flinchT.current = 0;
      calm.current = 0;
      greeted.current = false;
    }
    // By daylight everybody is a person at once.
    if (day && phase.current === 'ghost') { phase.current = 'human'; sinceT.current = 10; greeted.current = game.phase !== 'replay'; }
    if (human && phase.current === 'ghost') phase.current = 'reveal';
    if (phase.current !== 'ghost') sinceT.current += dt;
    if (phase.current === 'reveal' && sinceT.current >= 0.9) phase.current = 'human';
    const onGround = phase.current !== 'ghost';
    if (onGround) circles.value[index].set(vg.x, vg.z, 10 * easeOut(sinceT.current / 1.2));
    else circles.value[index].z = 0;

    const showHuman = phase.current === 'human' || (phase.current === 'reveal' && sinceT.current >= 0.2);
    if (showHuman !== visualHuman.current) {
      visualHuman.current = showHuman;
      applyMaterials(showHuman);
    }
    // Turn to the hero once revealed, otherwise to his heading.
    const walks = (day || phase.current === 'human') && speed > 0.3 && speed < 12;
    const want = walks ? goes : onGround ? (talk.id || game.phase === 'replay' ? OPEN : 1) * Math.atan2(p.x - vg.x, p.z - vg.z) : gh.heading * 0.55;
    turnT.current += wrap(want - turnT.current) * (1 - Math.exp(-6 * h));
    g.position.set(vg.x, 0, vg.z);
    g.rotation.y = turnT.current;
    if (mark.current) {
      // The ring on the ground: this one is in his path and can be talked to.
      mark.current.visible = (gh.mode === 'drift' || gh.mode === 'approach') && game.phase === 'street';
      mark.current.position.set(vg.x, 0.05, vg.z);
      mark.current.scale.setScalar(REDUCED ? 1 : 1 + 0.08 * Math.sin(t * 4));
    }

    // Size eases with a small overshoot: a spring, about 0.3 s.
    const size = ended || talk.id === s.id ? Math.min(gh.size, 1) : gh.size;
    if (!growT.current) growT.current = size;
    growV.current += ((size - growT.current) * 324 - 23.4 * growV.current) * h;
    growT.current += growV.current * h;
    g.scale.setScalar(growT.current);

    // Hover with its own phase per index. Followers hover faster. The hover dies down during the reveal.
    const hoverAmt = onGround ? Math.max(0, 1 - sinceT.current / 0.45) : 1;
    g.position.y = Math.sin(t * (gh.mode === 'follow' ? 7 : 3.5) + index * 1.7) * 0.12 * hoverAmt;

    const tiltTo = REDUCED || onGround ? 0 : gh.mode === 'approach' ? 0.2 : gh.mode === 'stay' ? -(0.05 + 0.06 * gh.clarity) : 0;
    tiltAmt.current += (tiltTo - tiltAmt.current) * (1 - Math.exp(-6 * h));
    swayAmt.current += ((gh.mode === 'drift' && !onGround ? 1 : 0) - swayAmt.current) * (1 - Math.exp(-4 * h));
    flinchT.current = Math.max(0, flinchT.current - h);
    const reveal = onGround ? revealHeight(sinceT.current) : 1;
    const flinch = REDUCED ? 1 : 1 + 0.08 * (flinchT.current / 0.25);
    const sx = (onGround ? 2 - reveal : 1) * flinch;
    // A ghost is stretched tall and looms. Every good breath makes it more like a person.
    const loom = showHuman ? 0 : (1 - 0.7 * calm.current) * (1 - known);
    b.scale.set(sx, reveal * flinch * (1 + (talk.id === s.id ? 0.1 : 0.35) * loom), sx);
    b.rotation.x = tiltAmt.current + 0.2 * loom;
    b.rotation.z = Math.sin(t * 0.9 + index) * 0.08 * swayAmt.current;

    if (dist > 30) return; // far strangers do not need their clips
    const yaw = wrap(Math.atan2(p.x - vg.x, p.z - vg.z) - turnT.current);
    if (friend) setFriend(face, t + index * 1.3, Math.max(-1, Math.min(1, yaw * 1.4)), talk.id === s.id ? 0.4 : 0, dist < 9 && !(talk.id === s.id && talk.kind === 2));
    play(walks ? 'walk' : 'idle', walks ? clampRate(speed / (WALK_STRIDE * style.legs)) : 0.6 + (index % 3) * 0.15);
    // A ghost skips frames, so it never moves quite like a person.
    const eerie = REDUCED || showHuman ? 0 : (1 - 0.75 * calm.current) * (1 - known);
    mover.start(mixer, eerie > 0 ? mover.skip(dt, eerie) : dt);
    if (!REDUCED && showHuman) {
      if (!greeted.current && phase.current === 'human') { greeted.current = true; mover.now(GREETINGS[index]); }
      const mine = talk.id === s.id;
      mover.act(walks ? POOL.none : mine ? (talk.kind === 2 ? POOL.hurt : POOL.tells) : HABITS[index], h, mine ? 0.7 : 1.6);
      if (walks) mover.gait(style.draw, 1, t + index);
    } else if (eerie > 0) {
      mover.haunt(index % 4, eerie, yaw, 1 - smooth(2.5, 7.5, dist), gh.mode === 'stay' || talk.id === s.id ? 1 : 0);
      g.position.x += mover.glitch;
    }
    mover.finish(!showHuman, showHuman && walks ? style.legs : 1);
  });

  return (
    <>
      <mesh ref={mark} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.72, 0.88, 40]} />
        <meshBasicMaterial color="#ffc46b" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={group}>
        <group ref={body}>
          <primitive object={scene} />
        </group>
      </group>
    </>
  );
}

export default function People() {
  return (
    <>
      <Hero />
      {Array.from({ length: 8 }, (_, i) => (
        <Stranger key={i} index={i} />
      ))}
    </>
  );
}
