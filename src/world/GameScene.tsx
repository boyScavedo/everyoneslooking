'use client';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { fx, game, found, replay, talk, tick, view } from '../game/run';
import { LiveWorldHud } from '../ui/LiveHud';
import { useLive } from '../ui/useLive';
import { hero, warmth } from './cold';
import { COLOURS } from './look';
import Town from './Town';
import People from './People';
import Extras from './Extras';
import Effects from './Effects';
const DIR = new THREE.Vector3(0, 5, 9).normalize();
// The world of fear and the same street by daylight, for the replay.
const FEAR = { sky: new THREE.Color(COLOURS.fog), sun: new THREE.Color('#E4F0FF'), power: 1.5, above: new THREE.Color('#DCEBF7'), below: new THREE.Color('#3A4450'), fill: 1.7 };
const DAY = { sky: new THREE.Color('#8CD0F5'), sun: new THREE.Color('#FFF1D6'), power: 2.8, above: new THREE.Color('#FFFFFF'), below: new THREE.Color('#B9A98C'), fill: 1.6 };
const WALK = 2.6; // walk speed, as WALK in src/game/sim/step.ts
const SPAN = 36; // shadow camera width in metres (left to right)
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
  const s = useMemo(() => ({ at: new THREE.Vector3(2, 1.2, 0), want: new THREE.Vector3(), look: new THREE.Vector3(), leadX: 0, leadZ: 0, dist: 12, fov: 40, title: 1, time: 0, day: null as boolean | null }), []);
  const moon = useMemo(() => { const l = new THREE.DirectionalLight('#CFE3F2', 1.9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = 0.05; Object.assign(l.shadow.camera, { left: -SPAN / 2, right: SPAN / 2, top: 16, bottom: -12, far: 60 }); return l; }, []);
  const sky = useMemo(() => new THREE.HemisphereLight(), []);
  const { composer, bloom } = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }));
    const b = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.6, 0.85);
    [new RenderPass(scene, camera), b, new OutputPass()].forEach((p) => c.addPass(p));
    return { composer: c, bloom: b };
  }, [gl, scene, camera]);
  useEffect(() => { gl.info.autoReset = false; }, [gl]);
  useEffect(() => { composer.setPixelRatio(gl.getPixelRatio()); composer.setSize(size.width, size.height); }, [composer, gl, size]);
  // Level 2 turns off the costly parts.
  useEffect(() => {
    gl.shadowMap.enabled = level < 2;
    moon.castShadow = level < 2;
    bloom.enabled = level < 2;
  }, [gl, moon, bloom, level]);
  useEffect(() => () => {
    composer.passes.forEach((p) => (p as { dispose?: () => void }).dispose?.());
    composer.dispose();
    moon.dispose();
  }, [composer, moon]);
  useFrame((_, dt) => {
    const t = (s.time += dt);
    const day = game.phase === 'replay' || game.phase === 'results';
    if (day !== s.day) {
      s.day = day;
      const look = day ? DAY : FEAR;
      (scene.background as THREE.Color).copy(look.sky);
      (scene.fog as THREE.Fog).color.copy(look.sky);
      moon.color.copy(look.sun);
      moon.intensity = look.power;
      sky.color.copy(look.above);
      sky.groundColor.copy(look.below);
      sky.intensity = look.fill;
    }
    // Every ending he finds gives the whole world more of its colour back for good.
    warmth.value = day ? 1 : Math.min(1, 0.06 + 0.075 * found.length);
    hero.value.set(view.player.x, 1, view.player.z);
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
    s.want.set(mx + s.leadX, pair ? 0.1 : 1.2, // in a talk both stand above the talk box
      mz * 0.9 + s.leadZ);
    if (Math.abs(s.at.x - s.want.x) > 20) s.at.copy(s.want); // a new day, not a camera ride
    s.at.lerp(s.want, k);
    s.title += ((game.phase === 'title' ? 1 : 0) - s.title) * (1 - Math.exp(-2 * dt));
    let dist = 12 - 6.5 * fear;
    if (staying) dist = 8.5;
    dist -= 1.5 * s.title + 0.8 * fx.kick;
    if (ended) dist = 13;
    s.dist += (dist - s.dist) * (1 - Math.exp(-4 * dt));
    camera.position.copy(s.at).addScaledVector(DIR, s.dist);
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
    if (day) {
      // A still camera on a pole that turns after him.
      camera.position.set(replay.midX, 11, 15);
      s.at.set(replay.midX + (view.player.x - replay.midX) * 0.6, 1, view.player.z * 0.6);
      camera.lookAt(s.at);
    }
    s.fov = day ? 34 : s.fov + ((game.player.running ? 44 : 40) - s.fov) * (1 - Math.exp(-4 * dt));
    if (Math.abs(s.fov - cam.fov) > 0.01) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
    // Snap the moon target to shadow texels so shadow edges do not swim.
    const tx = SPAN / moon.shadow.mapSize.x;
    const sx = Math.round(s.at.x / tx) * tx, sz = Math.round(s.at.z / tx) * tx;
    moon.target.position.set(sx, s.at.y, sz);
    moon.position.set(sx + 9, 18, sz + 10);
    moon.target.updateMatrixWorld();
    const fog = scene.fog as THREE.Fog;
    fog.near = day ? 60 : s.dist * 0.9;
    fog.far = day ? 220 : 50 - 34 * fear + s.dist * 0.5;
    composer.render(dt);
    (window as unknown as { __stats: { calls: number; triangles: number } }).__stats = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
  }, 1);
  return <><primitive object={moon} /><primitive object={sky} /></>;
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
  const covered = useLive(() => game.phase === 'title' || game.phase === 'results', 30);
  return (
    <Canvas flat frameloop={covered && warm ? 'never' : 'always'} shadows="percentage" dpr={level ? 1 : [1, 1.5]} camera={{ position: [2, 7, 10.5], fov: 40, far: 160 }}>
      <Clock />
      <PerformanceMonitor onDecline={() => setLevel((l) => Math.min(2, l + 1))} />
      <color attach="background" args={[COLOURS.fog]} /><fog attach="fog" args={[COLOURS.fog, 11, 48]} />
      <Suspense fallback={null}><Town /><People /><Extras /><Effects /><Warm done={done} /></Suspense><LiveWorldHud /><Rig level={level} />
    </Canvas>
  );
}
