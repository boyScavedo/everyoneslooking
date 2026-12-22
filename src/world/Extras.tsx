'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game, view } from '../game/run';
import { pushOut } from '../game/sim/map';
import { hideFeatures } from './face';
import { useClone } from './People';

/** People like extras in a film: grey, no face, busy with their own day. They never look at him and he cannot talk to them. */
const MODELS = ['female-a', 'male-c', 'female-e', 'male-f', 'female-b', 'male-g', 'female-f', 'male-d', 'female-c', 'male-e'].map((m) => 'character-' + m);
const GREYS = ['#6f7c89', '#7f8c98', '#909ca7'].map((color) => new THREE.MeshLambertMaterial({ color }));
const HALF_SPAN = 17; // walkers stay this close to him and come back in on the other side
const LANES = [{ z: -1.5, v: -1.25 }, { z: 1.7, v: 1.4 }, { z: 3, v: -1.1 }];
const WALKERS = 15;
// Two people talking, away from the middle of the way: x, z.
const PAIRS: [number, number][] = [[5, 4], [16, 3.2], [30, -3.4], [44, 3.6], [59, -3.2], [71, 2.6], [84, 3], [100, -2.9], [109, 3.2]];
const NO_FACE = () => new THREE.Group();
const blank = new Map<string, THREE.BufferGeometry>(); // one head without features per model

/** Grey by fear, in their own colours by daylight. */
function useExtra(index: number) {
  const model = useClone(MODELS[index % MODELS.length], NO_FACE);
  const paint = useMemo(() => {
    const own: [THREE.Mesh, THREE.Material | THREE.Material[], THREE.BufferGeometry][] = [];
    model.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) own.push([m, m.material, m.geometry]); });
    return (day: boolean) => own.forEach(([m, material, geometry]) => {
      m.material = day ? material : GREYS[index % GREYS.length];
      if (m.name !== 'head-mesh') return;
      if (!blank.has(geometry.uuid)) blank.set(geometry.uuid, hideFeatures(geometry, 0.37, 0.545));
      m.geometry = day ? geometry : blank.get(geometry.uuid)!;
    });
  }, [model.scene, index]);
  const wasDay = useRef<boolean | null>(null);
  return { ...model, dress: () => {
    const day = game.phase === 'replay' || game.phase === 'results';
    if (day !== wasDay.current) paint((wasDay.current = day));
  } };
}

function Walker({ index }: { index: number }) {
  const { scene, play, pose, dress } = useExtra(index);
  const lane = LANES[index % LANES.length];
  const at = useMemo(() => {
    const step = (2 * HALF_SPAN) / (WALKERS / LANES.length);
    return { x: (Math.floor(index / LANES.length) + 0.5) * step - HALF_SPAN + Math.sin(index * 7.3) * 1.8, z: lane.z, turn: Math.sign(lane.v) * (Math.PI / 2) };
  }, [index, lane]);
  const home = lane.z + Math.sin(index * 3.7) * 0.25;
  useEffect(() => { play('walk', Math.abs(lane.v) / 1.35); });
  useFrame((_, dt) => {
    dress();
    const h = Math.min(dt, 1 / 20), p = view.player, oldZ = at.z;
    at.x += lane.v * h;
    if (at.x - p.x > HALF_SPAN) at.x -= 2 * HALF_SPAN * Math.ceil((at.x - p.x - HALF_SPAN) / (2 * HALF_SPAN));
    if (p.x - at.x > HALF_SPAN) at.x += 2 * HALF_SPAN * Math.ceil((p.x - at.x - HALF_SPAN) / (2 * HALF_SPAN));
    // They give way to him and to the people of the story, without a look.
    let want = home;
    for (const o of [p, ...view.ghosts]) {
      if (Math.abs(o.x - at.x) < 2.6 && Math.abs(o.z - want) < 1.2) want = o.z + (home >= o.z ? 1.25 : -1.25);
    }
    at.z += (want - at.z) * (1 - Math.exp(-3.5 * h));
    pushOut(at, 0.4);
    const heading = Math.atan2(lane.v, ((at.z - oldZ) / Math.max(h, 1e-4)) * 0.6);
    at.turn += Math.atan2(Math.sin(heading - at.turn), Math.cos(heading - at.turn)) * (1 - Math.exp(-6 * h));
    scene.position.set(at.x, 0, at.z);
    scene.rotation.y = at.turn;
    scene.visible = at.x > -14 && at.x < 115; // nobody walks through the college wall
    if (scene.visible) pose(dt, false);
  });
  return <primitive object={scene} />;
}

function Talker({ index }: { index: number }) {
  const { scene, play, pose, dress } = useExtra(index + 4);
  const [x, z] = PAIRS[index >> 1];
  const side = index % 2 ? 1 : -1;
  useEffect(() => {
    scene.position.set(x + side * 0.55, 0, z + side * 0.15);
    scene.rotation.y = -side * (Math.PI / 2);
    play('idle', 0.8 + (index % 3) * 0.15);
  });
  useFrame((_, dt) => {
    dress();
    scene.visible = Math.abs(x - view.player.x) < 20;
    if (scene.visible) pose(dt, false);
  });
  return <primitive object={scene} />;
}

export default function Extras() {
  return (
    <>
      {Array.from({ length: WALKERS }, (_, i) => <Walker key={i} index={i} />)}
      {Array.from({ length: PAIRS.length * 2 }, (_, i) => <Talker key={i} index={i} />)}
    </>
  );
}
