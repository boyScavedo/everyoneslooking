'use client';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { daylight, fx, game, found, pause, progress, replay, talk, tick, view } from '../game/run';
import { LiveWorldHud } from '../ui/LiveHud';
import { useLive } from '../ui/useLive';
import { hero, sky as air, time, warmth } from './cold';
import { gradePass } from './grade';
import { COLOURS } from './look';
import Town from './Town';
import People from './People';
import Extras from './Extras';
import Effects from './Effects';
import Air from './Air';
// Calm he sees the street from above. Fear brings the camera down between the people, and a talk is at eye level.
const HIGH = new THREE.Vector3(0, 4.2, 9).normalize(), LOW = new THREE.Vector3(0, 2.5, 9).normalize(), FACES = new THREE.Vector3(0, 1.9, 9).normalize(), ABOVE = new THREE.Vector3(0, 3.1, 9).normalize();
// The world of fear and the same street by daylight, for the replay.
const FEAR = { sky: new THREE.Color(COLOURS.fog).lerp(new THREE.Color('#C3CEDA'), 0.45), sun: new THREE.Color('#FFDDB0'), power: 2.5, above: new THREE.Color('#BFD6F0'), below: new THREE.Color('#3A4458'), fill: 1.15 };
const DAY = { sky: new THREE.Color('#8CD0F5'), sun: new THREE.Color('#FFF1D6'), power: 2.8, above: new THREE.Color('#FFFFFF'), below: new THREE.Color('#B9A98C'), fill: 1.6 };
const WALK = 2.6; // walk speed, as WALK in src/game/sim/step.ts
const SPAN = 36; // shadow camera width in metres (left to right)
const MIST = 7; // soft banks of mist that drift over the street
/** 0 on the first morning, 1 when the air is clear. Every day and every ending helps. */
const clearing = () => Math.min(1, 0.06 * (progress.day - 1) + 0.07 * found.length);
function mistBanks() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!, soft = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.45, 'rgba(255,255,255,0.45)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = soft; g.fillRect(0, 0, 128, 128);
  const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: '#DCE6EF', transparent: true, depthWrite: false, fog: false });
  const group = new THREE.Group();
  for (let i = 0; i < MIST; i++) {
    const m = new THREE.Sprite(material);
    m.scale.set(13 + (i % 4) * 2, 2.6 + (i % 3) * 0.7, 1);
    m.position.set(0, 1.1 + (i % 3) * 0.25, -3 - ((i * 5) % MIST) * 1.1);
    group.add(m);
  }
  return { group, material };
}
/** A phone draws the same street without the glow and with a smaller shadow picture. */
const phone = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Runs first, so the camera and people read the same tick.
function Clock() {
  const { gl } = useThree();
  useFrame((_, dt) => { gl.info.reset(); tick(dt); }, -1);
  return null;
}
function Rig({ level }: { level: number }) {
  const { gl, scene, camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const s = useMemo(() => ({ at: new THREE.Vector3(2, 1.2, 0), want: new THREE.Vector3(), look: new THREE.Vector3(), leadX: 0, leadZ: 0, dist: 12, fov: 40, dir: HIGH.clone(), toward: new THREE.Vector3(), title: 1, time: 0, day: NaN, light: 0, truth: 0, clip: -1, lift: 0 }), []);
  const moon = useMemo(() => { const l = new THREE.DirectionalLight('#CFE3F2', 1.9); l.castShadow = true; l.shadow.mapSize.setScalar(phone ? 512 : 1024); l.shadow.normalBias = 0.05; Object.assign(l.shadow.camera, { left: -SPAN / 2, right: SPAN / 2, top: 16, bottom: -12, far: 60 }); return l; }, []);
  const sky = useMemo(() => new THREE.HemisphereLight(), []);
  const mist = useMemo(mistBanks, []);
  useEffect(() => () => { mist.material.map?.dispose(); mist.material.dispose(); }, [mist]);
  const { composer, bloom, grade } = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
    const b = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.6, 0.85);
    const g = gradePass();
    [new RenderPass(scene, camera), b, g].forEach((p) => c.addPass(p));
    return { composer: c, bloom: b, grade: g };
  }, [gl, scene, camera]);
  useEffect(() => { gl.info.autoReset = false; }, [gl]);
  useEffect(() => { composer.setPixelRatio(gl.getPixelRatio()); composer.setSize(size.width, size.height); }, [composer, gl, size]);
  // Level 2 turns off the costly parts.
  useEffect(() => {
    gl.shadowMap.enabled = level < 2;
    moon.castShadow = level < 2;
    bloom.enabled = level < 2 && !phone;
  }, [gl, moon, bloom, level]);
  useEffect(() => () => {
    composer.passes.forEach((p) => (p as { dispose?: () => void }).dispose?.());
    composer.dispose();
    moon.dispose();
  }, [composer, moon]);
  useFrame((_, dt) => {
    const t = (s.time += dt);
    const day = daylight(), again = game.phase === 'replay';
    // Light changes slowly in both directions. A sudden bright picture hurts.
    s.light = Math.min(1, Math.max(0, s.light + (day ? dt : -dt) / 1.4));
    s.truth = s.light * s.light * (3 - 2 * s.light);
    const clear = clearing();
    // The light warms up with the air, up to four fifths of real daylight.
    const bright = (again ? 0 : 0.8 * clear) * (1 - s.truth) + s.truth;
    if (Math.abs(bright - s.day) > 0.002 || Number.isNaN(s.day)) {
      s.day = bright;
      const look = FEAR, k = bright;
      (scene.background as THREE.Color).copy(look.sky);
      (scene.fog as THREE.Fog).color.copy(look.sky);
      moon.color.copy(look.sun);
      moon.intensity = look.power;
      sky.color.copy(look.above);
      sky.groundColor.copy(look.below);
      sky.intensity = look.fill;
      (scene.background as THREE.Color).lerp(DAY.sky, k);
      (scene.fog as THREE.Fog).color.lerp(DAY.sky, k);
      moon.color.lerp(DAY.sun, k);
      moon.intensity += (DAY.power - look.power) * k;
      sky.color.lerp(DAY.above, k);
      sky.groundColor.lerp(DAY.below, k);
      sky.intensity += (DAY.fill - look.fill) * k;
    }
    // Every ending he finds gives the whole world more of its colour back for good.
    warmth.value = again || day ? s.truth : Math.min(1, 0.14 + 0.07 * found.length);
    hero.value.set(view.player.x, 1, view.player.z);
    air.value.copy((scene.fog as THREE.Fog).color);
    if (!reduced) time.value = t;
    const fear = game.anxiety / 100;
    const staying = game.phase === 'stay' || game.phase === 'therapist' || talk.id !== null;
    const ended = game.phase === 'ended';
    const k = 1 - Math.exp(-6 * dt);
    // Look ahead in the walking direction, scaled by speed. Zero while staying, ended or on the title.
    const moving = staying || ended || game.phase === 'title' ? 0 : 1.6 * Math.min(1, view.player.speed / WALK);
    // Eased as a direction, so a turn swings the camera slowly instead of throwing it across.
    const h = game.player.heading, slow = 1 - Math.exp(-1.8 * dt);
    s.leadX += (Math.sin(h) * moving - s.leadX) * slow;
    s.leadZ += (Math.cos(h) * moving * 0.5 - s.leadZ) * slow;
    // In a stay, aim between the hero and the ghost being faced.
    const who = game.staying?.strangerId ?? talk.id;
    const gi = who ? game.ghosts.findIndex((g) => g.strangerId === who) : -1;
    const pair = staying && gi >= 0;
    const gx = pair ? view.ghosts[gi].x : view.player.x, gz = pair ? view.ghosts[gi].z : view.player.z;
    const mx = (view.player.x + gx) / 2, mz = (view.player.z + gz) / 2;
    // In a talk both stand in the left part of the picture, beside the words.
    const beside = pair && talk.id && size.width > size.height ? 1.75 : 0;
    s.want.set(mx + s.leadX + beside, pair ? 1.05 : 1.35, mz * (pair ? 1 : 0.9) + s.leadZ);
    if (Math.abs(s.at.x - s.want.x) > 20) s.at.copy(s.want); // a new day, not a camera ride
    s.at.lerp(s.want, k);
    s.title += ((game.phase === 'title' ? 1 : 0) - s.title) * (1 - Math.exp(-2 * dt));
    let dist = 12 - 6.5 * fear;
    if (staying) dist = 7.6;
    dist -= 1.5 * s.title + 0.8 * fx.kick;
    if (ended) dist = 13;
    s.dist += (dist - s.dist) * (1 - Math.exp(-4 * dt));
    s.toward.lerpVectors(HIGH, LOW, fear * fear);
    s.dir.lerp(staying ? FACES : s.toward, 1 - Math.exp(-3 * dt)).normalize();
    camera.position.copy(s.at).addScaledVector(s.dir, s.dist);
    // Title drift slides the camera and its look target together, so no roll.
    const drift = Math.sin(t * 0.3) * 0.6 * s.title;
    camera.position.x += drift;
    s.look.copy(s.at);
    s.look.x += drift;
    s.look.y += 0.9 * s.title;
    camera.lookAt(s.look);
    // Shake: layered sines under a squared trauma value.
    const tr = reduced || ended ? 0 : fx.trauma * fx.trauma;
    if (tr > 0) {
      camera.position.x += (tr * 0.35 * (Math.sin(t * 17) + 0.5 * Math.sin(t * 31 + 1))) / 1.5;
      camera.position.y += (tr * 0.35 * (Math.sin(t * 13 + 2) + 0.5 * Math.sin(t * 27))) / 1.5;
      camera.rotateZ(tr * 0.02 * Math.sin(t * 23));
    }
    if (again) {
      // Close on the two of them, low while it is fear and from a little higher by daylight.
      const other = view.ghosts[game.ghosts.findIndex((g) => g.strangerId === replay.moments[replay.index]?.strangerId)] ?? view.player;
      const gap = Math.min(8, Math.hypot(other.x - view.player.x, other.z - view.player.z)), far = Math.min(1, 8 / Math.max(8, gap));
      s.want.set(view.player.x + ((other.x - view.player.x) / 2) * far, 1.35, view.player.z + ((other.z - view.player.z) / 2) * far);
      const clip = replay.index * 2 + (replay.felt ? 0 : 1);
      if (clip !== s.clip) s.at.copy(s.want); // a cut
      s.clip = clip;
      s.at.lerp(s.want, 1 - Math.exp(-3 * dt));
      s.dist = 7.6 + gap * 0.55 - replay.time * 0.22; // a slow push in
      camera.position.copy(s.at).addScaledVector(replay.felt ? LOW : ABOVE, s.dist);
      camera.lookAt(s.at);
    } else s.clip = -1;
    // A narrow screen sees less to the sides, so the lens gets wider. A talk or a replay moves up, over the words.
    const tall = cam.aspect < 1;
    const narrow = (2 * Math.atan(Math.tan(((pair ? 25 : 33) * Math.PI) / 360) / cam.aspect) * 180) / Math.PI;
    s.lift += ((tall ? (pair && talk.id ? 0.24 : again ? 0.08 : 0) : again ? 0.07 : 0) - s.lift) * k;
    if (s.lift > 0.002) cam.setViewOffset(size.width, size.height, 0, s.lift * size.height, size.width, size.height);
    else if (cam.view?.enabled) cam.clearViewOffset();
    s.fov = again ? 36 : s.fov + ((game.player.running ? 44 : 40) - s.fov) * (1 - Math.exp(-4 * dt));
    const fov = Math.max(s.fov, Math.min(66, narrow));
    if (Math.abs(fov - cam.fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // Snap the moon target to shadow texels so shadow edges do not swim.
    const tx = SPAN / moon.shadow.mapSize.x;
    const sx = Math.round(s.at.x / tx) * tx, sz = Math.round(s.at.z / tx) * tx;
    moon.target.position.set(sx, s.at.y, sz);
    moon.position.set(sx + 14, 11, sz + 5); // a low morning sun from the side: long shadows, and every brick shows
    moon.target.updateMatrixWorld();
    const fog = scene.fog as THREE.Fog;
    fog.near = THREE.MathUtils.lerp(s.dist * 1.1, 60, s.truth);
    fog.far = THREE.MathUtils.lerp(Math.max(18, 36 + 38 * clear - 18 * fear) + s.dist * 0.5, 220, s.truth);
    mist.group.visible = !day && clear < 1 && level < 2;
    mist.material.opacity = 0.34 * (1 - clear);
    mist.group.children.forEach((m, i) => { m.position.x = s.at.x + ((((i * 7.3 + (reduced ? 0 : t * (0.25 + (i % 3) * 0.12)) - s.at.x) % 44) + 44) % 44) - 22; });
    grade.uniforms.uFear.value = fear * (1 - s.truth);
    grade.uniforms.uTime.value = t;
    grade.uniforms.uMist.value = again ? 0.94 * replay.mist * replay.mist * (3 - 2 * replay.mist) : 0;
    // The page at the end of a walk covers everything.
    if (!ended) composer.render(dt);
    (window as unknown as { __stats: { calls: number; triangles: number } }).__stats = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
  }, 1);
  return <><primitive object={moon} /><primitive object={sky} /><primitive object={mist.group} /></>;
}
/** Tells the scene that every model has loaded and had two seconds to compile its shaders. */
function Warm({ done }: { done: () => void }) {
  useEffect(() => { const id = setTimeout(done, 2000); return () => clearTimeout(id); }, [done]);
  return null;
}
export default function GameScene() {
  const [level, setLevel] = useState(0);
  const [warm, setWarm] = useState(false);
  const done = useCallback(() => setWarm(true), []);
  // The menu, the morning and the results cover the street, so it rests behind them.
  const covered = useLive(() => game.phase === 'title' || game.phase === 'results' || pause.on, 30);
  return (
    <Canvas flat frameloop={covered && warm ? 'never' : 'always'} shadows="percentage" dpr={level ? 1 : [1, 1.5]} camera={{ position: [2, 7, 10.5], fov: 40, far: 160 }}>
      <Clock />
      <PerformanceMonitor onDecline={() => setLevel((l) => Math.min(2, l + 1))} />
      <color attach="background" args={[COLOURS.fog]} /><fog attach="fog" args={[COLOURS.fog, 11, 48]} />
      <Suspense fallback={null}><Town /><People /><Extras /><Effects /><Air /><Warm done={done} /></Suspense><LiveWorldHud /><Rig level={level} />
    </Canvas>
  );
}
