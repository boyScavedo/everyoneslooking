'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { game, strangers, view, onGameEvent } from '../game/run';
import { circles } from './cold';
import { hideFeatures } from './face';
import { markShirt, shirtMaterial } from './materials';

const SCALE = 3;
function useClone(modelId: string) {
  const gltf = useGLTF('/models/people/' + modelId + '.glb');
  const scene = useMemo(() => {
    const s = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    s.scale.setScalar(SCALE);
    s.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
        o.frustumCulled = false;
        o.castShadow = true;
      }
    });
    return s;
  }, [gltf]);
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  const actions = useMemo(() => {
    const map: Record<string, THREE.AnimationAction> = {};
    for (const c of gltf.animations) map[c.name] = mixer.clipAction(c, scene);
    return map;
  }, [gltf, mixer, scene]);
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);
  const play = (name: string, rate = 1, once = false) => {
    const next = actions[name];
    if (!next) return;
    if (once) {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
    }
    if (once || !next.isRunning() || next.getEffectiveWeight() < 0.99) {
      for (const k in actions) if (k !== name) actions[k].fadeOut(0.18);
      next.reset().fadeIn(0.18).play();
    }
    next.setEffectiveTimeScale(rate);
  };  return { scene, mixer, play };
}

function faceTexture(level: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#fff';
  const eyeR = level >= 70 ? 34 : 24;
  for (const x of [90, 166]) {
    g.beginPath(); g.arc(x, 110, eyeR, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(x, 112, eyeR * 0.45, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff';
  }
  g.strokeStyle = '#111'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath();
  if (level < 35) { g.moveTo(68, 80); g.lineTo(112, 84); g.moveTo(144, 84); g.lineTo(188, 80); }
  else { g.moveTo(68, 70); g.lineTo(112, 88); g.moveTo(144, 88); g.lineTo(188, 70); }
  g.stroke();
  g.strokeStyle = '#6A5ACD'; g.lineWidth = 3;
  g.beginPath(); g.arc(90, 110, 30, 0, Math.PI * 2); g.arc(166, 110, 30, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#300'; g.beginPath();
  const mouthR = level < 35 ? 10 : level < 70 ? 16 : 26;
  g.arc(128, 180, mouthR, 0, Math.PI * 2); g.fill();
  if (level >= 70) { g.fillStyle = '#E0303A'; g.beginPath(); g.arc(128, 190, 9, 0, Math.PI); g.fill(); g.fillStyle = '#5BC8FF'; g.beginPath(); g.ellipse(210, 120, 6, 12, 0, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;

  return t;
}

const REDUCED = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clampRate = (v: number) => Math.min(1.3, Math.max(0.6, v));
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function Hero() {
  const { scene, mixer, play } = useClone('character-male-a');
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Object3D | null>(null);
  const band = useRef(-1);
  const turn = useRef(0);
  const prevSpeed = useRef(0);
  const accel = useRef(0);
  const squash = useRef(0);
  const wasSprint = useRef(false);
  const faceMaps = useMemo(() => [0, 50, 80].map((l) => faceTexture(l)), []);
  const faceMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: faceMaps[0], color: '#C9CED6' }), [faceMaps]);
  const faceMesh = useMemo(() => new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), faceMat), [faceMat]);

  useEffect(() => {
    const made: { dispose(): void }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m === faceMesh) return;
      if (m.name === 'body-mesh' && !Array.isArray(m.material)) {
        const geo = markShirt(m.geometry);
        const hm = shirtMaterial(m.material);
        made.push(geo, hm);
        m.geometry = geo;
        m.material = hm;
      }
      if (m.name === 'head-mesh') m.castShadow = true;
      if ((o as THREE.Bone).isBone && o.name === 'head') head.current = o;
    });
    faceMesh.position.set(0, 0.13, 0.182);
    head.current?.add(faceMesh);
    return () => {
      made.forEach((m) => m.dispose());
      faceMesh.geometry.dispose();
      faceMat.dispose();
      faceMaps.forEach((t) => t.dispose());
    };
  }, [scene, faceMesh, faceMat, faceMaps]);

  useFrame((state, dt) => {
    const h = Math.min(dt, 1 / 30);
    const t = state.clock.elapsedTime;
    const p = view.player;
    const lvl = game.anxiety;
    const b = lvl < 35 ? 0 : lvl < 70 ? 1 : 2;
    if (b !== band.current) {
      band.current = b;
      faceMat.map = faceMaps[b];
      faceMat.needsUpdate = true;
    }
    // Speed picks the clip. Speed changes lean him; a stop from a sprint squashes him.
    const moving = p.speed > 0.15;
    const sprinting = moving && game.player.running;
    accel.current += ((p.speed - prevSpeed.current) / Math.max(dt, 1e-4) - accel.current) * (1 - Math.exp(-8 * h));
    prevSpeed.current = p.speed;
    if (wasSprint.current && !moving) squash.current = 0.2;
    wasSprint.current = sprinting;
    squash.current = Math.max(0, squash.current - h);
    const sq = squash.current / 0.2;
    // In a stay he turns to the ghost. Otherwise he faces his heading, at 0.55 so his face stays visible.
    const st = game.staying;
    const idx = st ? strangers.findIndex((s) => s.id === st.strangerId) : -1;
    const want = idx >= 0 ? Math.atan2(view.ghosts[idx].x - p.x, view.ghosts[idx].z - p.z) : game.player.heading * 0.55;
    turn.current += wrap(want - turn.current) * (1 - Math.exp(-12 * h));
    if (group.current) {
      group.current.position.set(p.x, 0, p.z);
      group.current.rotation.y = turn.current;
      // Anxiety 70 and up: a small tremble from layered sines.
      if (!REDUCED && lvl >= 70) group.current.position.x += ((lvl - 70) / 30) * 0.02 * (Math.sin(t * 31) * 0.6 + Math.sin(t * 47) * 0.4);
    }
    if (body.current) {
      const bp = !REDUCED && st ? st.cycle.progress : 0;
      const lean = REDUCED ? 0 : Math.max(-0.12, Math.min(0.12, accel.current * 0.03));
      body.current.rotation.x = lean;
      const breath = 1 + 0.04 * bp;
      const sx = (1 + 0.06 * sq) * breath;
      body.current.scale.set(sx, (1 - 0.08 * sq) * breath, sx);
    }
    if (st || !moving) play('idle');
    else if (game.player.running) play('sprint', clampRate(p.speed / 5.2));
    else play('walk', clampRate(p.speed / 2.6));
    mixer.update(dt);
  });

  return (
    <group ref={group}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
    </group>
  );
}


function drawGhostFace(mesh: THREE.Mesh, clarity: number) {
  const map = (mesh.material as THREE.MeshBasicMaterial).map!, cv = map.image as HTMLCanvasElement, c = cv.getContext('2d')!;
  cv.width = cv.height = 256;
  const calm = clarity / 3, eye = 62 - 40 * calm;
  c.fillStyle = '#05070B';
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(128 + s * 100, 30 + 40 * calm); c.lineTo(128 + s * 24, 30 + eye); c.lineTo(128 + s * 40, 112); c.lineTo(128 + s * 92, 104); c.fill();
  }
  c.beginPath(); c.moveTo(50, 150);
  for (let i = 1; i <= 8; i++) c.lineTo(50 + i * 19.5, i % 2 ? 172 - 18 * calm : 150);
  for (let i = 8; i >= 0; i--) c.lineTo(50 + i * 19.5, i % 2 ? 236 - 66 * calm : 200 - 38 * calm);
  c.fill();
  c.fillStyle = '#fff';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(128 + s * 56, 88, 7, 0, 7); c.fill(); }
  map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
}

// One body material per stranger, so each can fade alone. Disposed when the stranger unmounts.
function ghostMaterial(): THREE.MeshStandardMaterial {
  const g = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, depthWrite: true });
  g.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <opaque_fragment>', `float f = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 1.6);
        outgoingLight = mix(vec3(0.30, 0.40, 0.50), vec3(0.85, 0.93, 1.0), f);
        diffuseColor.a = (0.55 + 0.45 * f) * smoothstep(0.05, 0.75, vWp.y) * opacity;
        #include <opaque_fragment>`);
  };
  return g;
}

// Reveal height: squash to 0.85 by 0.15 s, stretch to 1.15 at 0.2 s (the material swap), settle by 0.9 s.
function revealHeight(s: number): number {
  if (s < 0.15) return 1 - 0.15 * easeOut(s / 0.15);
  if (s < 0.2) return 0.85 + 0.3 * easeOut((s - 0.15) / 0.05);
  if (s < 0.9) return 1.15 - 0.15 * easeOut((s - 0.2) / 0.7);
  return 1;
}

function Stranger({ index }: { index: number }) {
  const s = strangers[index];
  const { scene, mixer, play } = useClone(s.modelId);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const label = useRef<HTMLDivElement>(null);
  const face = useRef<THREE.Mesh | null>(null);
  const ready = useRef(false);
  const greeting = useRef(false);
  const greeted = useRef(false);
  const original = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
  const phase = useRef<'ghost' | 'reveal' | 'human'>('ghost');
  const sinceT = useRef(0); // seconds since the reveal began
  const visualHuman = useRef<boolean | null>(null);
  const drawnClarity = useRef(-1);
  const lastText = useRef('');
  const growT = useRef(0);
  const growV = useRef(0);
  const turnT = useRef(0);
  const tiltAmt = useRef(0);
  const swayAmt = useRef(0);
  const flinchT = useRef(0);
  const popT = useRef(0);
  const nearAmt = useRef(0);
  const shownAmt = useRef(0);
  const alpha = useRef(1);
  const headOriginal = useRef<THREE.BufferGeometry | null>(null);
  const headGhost = useRef<THREE.BufferGeometry | null>(null);
  const ghostMat = useMemo(() => ghostMaterial(), []);
  useEffect(() => () => ghostMat.dispose(), [ghostMat]);

  const applyMaterials = (human: boolean) => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m === face.current) return;
      m.material = human ? original.current.get(m)! : ghostMat;
      if (m.name === 'head-mesh' && headGhost.current) m.geometry = human ? headOriginal.current! : headGhost.current;
    });
    if (face.current) face.current.visible = !human;
  };

  useEffect(() => {
    scene.traverse((o) => {
      if (o.name === 'head' && !face.current) {
        face.current = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.34), new THREE.MeshBasicMaterial({ transparent: true, map: new THREE.CanvasTexture(document.createElement('canvas')) }));
        face.current.position.set(0, 0.14, 0.182);
        drawGhostFace(face.current, 0);
      }
      const m = o as THREE.Mesh;
      if (!m.isMesh || m === face.current) return;
      original.current.set(m, m.material);
      if (m.name === 'head-mesh') {
        headOriginal.current = m.geometry;
        headGhost.current = hideFeatures(m.geometry, 0.37, 0.545);
      }
    });
    if (face.current) scene.getObjectByName('head')?.add(face.current);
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
      const f = face.current;
      if (f) {
        const fm = f.material as THREE.MeshBasicMaterial;
        f.geometry.dispose();
        fm.map?.dispose();
        fm.dispose();
      }
    };
  }, [scene, s.id]);

  useFrame((state, dt) => {
    const gh = game.ghosts[index];
    const vg = view.ghosts[index];
    const g = group.current;
    const b = body.current;
    const el = label.current;
    if (!gh || !vg || !ready.current || !g || !b || !el) return; // the first frame can run before the effect made the materials
    const h = Math.min(dt, 1 / 30);
    const t = state.clock.elapsedTime;
    const p = view.player;
    const dist = Math.hypot(vg.x - p.x, vg.z - p.z);
    const human = gh.mode === 'human';
    const st = game.staying;
    const ended = game.phase === 'ended';
    // A ghost running past the hero dims so it does not cover him. The one being faced stays clear.
    const near = !human && st?.strangerId !== s.id && Math.abs(vg.x - p.x) < 1.4 && vg.z > p.z;
    const alphaTo = !human && (ended || near) ? 0.3 : 1;
    alpha.current += (alphaTo - alpha.current) * (1 - Math.exp(-8 * h));
    ghostMat.opacity = alpha.current;
    if (face.current) (face.current.material as THREE.MeshBasicMaterial).opacity = alpha.current;

    // A restart puts everyone back to a ghost at once.
    if (!human && phase.current !== 'ghost') {
      phase.current = 'ghost';
      sinceT.current = 0;
      flinchT.current = 0;
      lastText.current = '';
      greeted.current = false;
      greeting.current = false;
    }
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
    if (face.current && gh.clarity !== drawnClarity.current) {
      drawGhostFace(face.current, gh.clarity);
      drawnClarity.current = gh.clarity;
    }

    // Turn to the hero once revealed, otherwise to his heading.
    const want = onGround ? Math.atan2(p.x - vg.x, p.z - vg.z) : gh.heading * 0.55;
    turnT.current += wrap(want - turnT.current) * (1 - Math.exp(-6 * h));
    g.position.set(vg.x, 0, vg.z);
    g.rotation.y = turnT.current;

    // Size eases with a small overshoot: a spring, about 0.3 s.
    const size = ended ? Math.min(gh.size, 1) : gh.size;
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
    b.scale.set(sx, reveal * flinch, sx);
    b.rotation.x = tiltAmt.current;
    b.rotation.z = Math.sin(t * 0.9 + index) * 0.08 * swayAmt.current;

    // The sentence: caps as a ghost (CSS), warm white and normal case once human.
    const text = human ? s.lines[3] : s.lines[gh.clarity];
    if (text !== lastText.current) {
      lastText.current = text;
      el.textContent = text;
      el.style.textTransform = human ? 'none' : 'uppercase';
      el.style.color = human ? '#FFF1DC' : '#EAF3FA';
      popT.current = 0.25;
    }
    popT.current = Math.max(0, popT.current - h);
    const q = popT.current / 0.25;
    const inRange = dist <= 9;
    nearAmt.current += ((inRange ? 1 : 0) - nearAmt.current) * (1 - Math.exp(-(inRange ? 12 : 20) * h));
    const labelTo = !ended && inRange && (!human || sinceT.current < 4) ? 1 : 0; // a human's line leaves 4 s after the reveal
    shownAmt.current += (labelTo - shownAmt.current) * (1 - Math.exp(-(labelTo ? 12 : 20) * h));
    el.style.opacity = String(shownAmt.current);
    el.style.transform = 'scale(' + ((0.8 + 0.2 * nearAmt.current) * (1 + 0.25 * q * (2 - q))).toFixed(3) + ')';

    if (phase.current === 'human' && !greeted.current) {
      greeted.current = true;
      greeting.current = true;
      play('emote-yes', 1, true);
    }
    if (!greeting.current) play(onGround ? 'idle' : 'walk', onGround ? 1 : 0.5);
    if (dist <= 30) mixer.update(dt); // far strangers do not need their clips
  });

  return (
    <group ref={group}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
      <Html center position={[0, 2.6, 0]} zIndexRange={[10, 0]}>
        <div
          ref={label}
          style={{
            fontFamily: 'var(--font-baloo), system-ui, sans-serif',
            fontWeight: 800,
            fontSize: 20,
            color: '#EAF3FA',
            textTransform: 'uppercase',
            textShadow: '0 1px 3px #000',
            whiteSpace: 'nowrap',
            opacity: 0,
          }}
        />
      </Html>
    </group>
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
