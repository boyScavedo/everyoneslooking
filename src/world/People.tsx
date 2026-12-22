'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { bond, game, strangers, talk, view, onGameEvent } from '../game/run';
import { crowd } from '../game/crowd';
import { circles } from './cold';
import { ghostFace, hideFeatures, scaredFace } from './face';
import { ghostMaterial, markShirt, shirtMaterial, skinMaterial } from './materials';

const PERSON_HEIGHT = 1.75; // same people as Person.tsx: size, faces and ghost look
const CHIN_UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.22); // faces read from the high camera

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
  // The chin comes up on top of the clip. The clip's own pose is put back first, because the mixer skips still bones.
  const pose = useMemo(() => {
    const head = scene.getObjectByName('head'), own = head?.quaternion.clone();
    const root = scene.getObjectByName('root');
    let rootY = root?.position.y ?? 0;
    // hop scales how high the clip throws the body up at each step.
    return (dt: number, up: boolean, hop = 1) => {
      if (head && own) head.quaternion.copy(own);
      if (root) root.position.y = rootY;
      mixer.update(dt);
      if (root) { rootY = root.position.y; root.position.y = rootY * hop; }
      if (!head || !own) return;
      own.copy(head.quaternion);
      if (up) head.quaternion.multiply(CHIN_UP);
    };
  }, [scene, mixer]);
  return { scene, mixer, actions, play, pose, face: scene.userData.face as THREE.Group };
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
  const wide = 1 - 0.25 * fear + 0.25 * joy; // small pupils for fear, big ones for joy
  eyeL.scale.set(0.024 * wide, 0.03 * wide, 1);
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
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function Hero() {
  const { scene, face, actions, pose } = useClone('character-male-a', scaredFace);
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

  useEffect(() => {
    const made: { dispose(): void }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.name === 'body-mesh' && !Array.isArray(m.material)) {
        const geo = markShirt(m.geometry);
        const hm = shirtMaterial(m.material);
        made.push(geo, hm);
        m.geometry = geo;
        m.material = hm;
      }
      if (m.name === 'head-mesh' && !Array.isArray(m.material)) made.push((m.geometry = hideFeatures(m.geometry, 0.37, 0.45)), (m.material = skinMaterial(m.material)));
    });
    return () => made.forEach((m) => m.dispose());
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
    const glad = talk.id ? talk.round > 0 && talk.kind !== 2 : lvl < 70 && m.sadT <= 0 && (m.gladT > 0 || crowd.time > 0 || (lvl < 15 && close < 0));
    m.joy += ((glad ? 1 : 0) - m.joy) * ease;
    m.sad += (((talk.id ? talk.round > 0 && talk.kind === 2 : m.sadT > 0 && lvl < 70) ? 1 : 0) - m.sad) * ease;
    m.gasp += ((talk.id ? 0.4 : close >= 0 ? 1 - best / 5 : game.player.running ? 0.45 : 0) - m.gasp) * ease;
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
    const facing = st?.strangerId ?? talk.id;
    const idx = facing ? strangers.findIndex((s) => s.id === facing) : -1;
    const want = idx >= 0 ? Math.atan2(view.ghosts[idx].x - p.x, view.ghosts[idx].z - p.z) : game.player.heading - 0.3 * Math.sin(game.player.heading);
    const turned = wrap(want - turn.current) * (1 - Math.exp(-13 * h));
    turn.current = wrap(turn.current + turned);
    // Legs: idle, walk and sprint blend by speed. The step moves on with the metres walked, so feet and ground agree.
    const go = gait.current;
    const k = 1 - Math.exp(-14 * h);
    if (go.move < 0.03 && moving) go.phase = 0;
    go.move += ((st || !moving ? 0 : smooth(0.1, 1.4, p.speed)) - go.move) * k;
    go.run += (smooth(2.8, 4.8, p.speed) - go.run) * k;
    go.phase = (go.phase + (p.speed * Math.min(dt, 0.1)) / (WALK_STRIDE + (RUN_STRIDE - WALK_STRIDE) * go.run)) % 1;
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
    pose(dt, true, 1 - 0.6 * go.run * go.move); // the sprint clip hops half a metre, too much for a scared run
  });

  return (
    <group ref={group}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
    </group>
  );
}


/** The mask softens with every good breath. Child order comes from ghostFace: socket, pupil, socket, pupil, mouth. */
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
  const { scene, face, mixer, play, pose } = useClone(s.modelId, ghostFace);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const ready = useRef(false);
  const greeting = useRef(false);
  const greeted = useRef(false);
  const original = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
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
  const alpha = useRef(1);
  const mark = useRef<THREE.Mesh>(null);
  const headOriginal = useRef<THREE.BufferGeometry | null>(null);
  const headGhost = useRef<THREE.BufferGeometry | null>(null);
  const ghostMat = useMemo(() => fadingGhost(scene.userData.height, TINTS[index % TINTS.length]), [scene, index]);
  useEffect(() => () => ghostMat.dispose(), [ghostMat]);

  const applyMaterials = (human: boolean) => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.parent === face) return;
      m.material = human ? original.current.get(m)! : ghostMat;
      if (m.name === 'head-mesh' && headGhost.current) m.geometry = human ? headOriginal.current! : headGhost.current;
    });
    face.visible = !human;
  };

  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.parent === face) return;
      original.current.set(m, m.material);
      if (m.name === 'head-mesh') {
        headOriginal.current = m.geometry;
        headGhost.current = hideFeatures(m.geometry, 0.37, 0.545);
      }
    });
    ready.current = true;
    const unsubscribe = onGameEvent((e) => {
      if (e.type === 'breath' && e.good && e.strangerId === s.id) flinchT.current = 0.25;
    });
    const onFinished = (e: { action: THREE.AnimationAction }) => {
      if (e.action.getClip().name !== 'emote-yes') return;
      greeting.current = false;
      play('idle');
    };
    mixer.addEventListener('finished', onFinished);
    return () => {
      unsubscribe();
      mixer.removeEventListener('finished', onFinished);
      ready.current = false;
      headGhost.current?.dispose();
      headGhost.current = null;
    };
  }, [scene, s.id]);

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
    const day = game.phase === 'replay' || game.phase === 'results';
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
    const known = bond(s.id);
    calm.current += (Math.max(gh.clarity / 3, known) - calm.current) * (1 - Math.exp(-5 * h));
    setCalm(face, calm.current, known >= 0.6);
    ghostMat.uniforms.uKnown.value = known;
    ghostMat.uniforms.uRim.value.lerpColors(COLD_RIM, WARM_RIM, calm.current);

    // A restart puts everyone back to a ghost at once.
    if (!human && phase.current !== 'ghost') {
      phase.current = 'ghost';
      sinceT.current = 0;
      flinchT.current = 0;
      calm.current = 0;
      greeted.current = false;
      greeting.current = false;
    }
    // By daylight everybody is a person at once.
    if (day && phase.current === 'ghost') { phase.current = 'human'; sinceT.current = 10; greeted.current = true; }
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
    const want = walks ? goes : onGround ? Math.atan2(p.x - vg.x, p.z - vg.z) : gh.heading * 0.55;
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

    if (phase.current === 'human' && !greeted.current) {
      greeted.current = true;
      greeting.current = true;
      play('emote-yes', 1, true);
    }
    if (!greeting.current || walks) {
      if (walks) play('walk', clampRate(speed / 1.6));
      else play('idle');
    }
    if (dist <= 30) pose(dt, !showHuman); // far strangers do not need their clips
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
