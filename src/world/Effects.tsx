'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { game, onGameEvent, replay, view } from '../game/run';

const PETALS = 160, PUFFS = 48, STREAKS = 10, BURST = 48, FLOAT = 6;
const PINK = new THREE.Color('#FF2E7E'), YELLOW = new THREE.Color('#FFD93D');
const dummy = new THREE.Object3D();
const eo = (x: number) => 1 - (1 - x) ** 3;

// Kinds: petals 0 hidden, 1 burst, 2 float, 3 ground. Puffs 1 live. Streaks 1 live, start in x/y/z, end in vx/vy/vz.
type Pool = { kind: Uint8Array; age: Float32Array; life: Float32Array; x: Float32Array; y: Float32Array; z: Float32Array; vx: Float32Array; vy: Float32Array; vz: Float32Array; ph: Float32Array; rad: Float32Array; next: number };
function pool(n: number): Pool {
  const f = () => new Float32Array(n);
  return { kind: new Uint8Array(n), age: f(), life: f(), x: f(), y: f(), z: f(), vx: f(), vy: f(), vz: f(), ph: f(), rad: f(), next: 0 };
}
function claim(P: Pool): number {
  const i = P.next;
  P.next = (i + 1) % P.kind.length;
  P.age[i] = 0;
  P.ph[i] = Math.random() * 6.28;
  return i;
}
function burst(P: Pool, cx: number, cz: number, reduced: boolean) {
  for (let n = 0; n < BURST; n++) {
    const i = claim(P), a = Math.random() * 6.28, sp = 1.5 + Math.random() * 2;
    if (reduced) {
      P.kind[i] = 3; P.x[i] = cx + Math.cos(a) * (0.6 + Math.random()); P.z[i] = cz + Math.sin(a) * (0.6 + Math.random()); P.y[i] = 0.012;
      continue;
    }
    P.kind[i] = 1; P.x[i] = cx; P.y[i] = 1.1; P.z[i] = cz;
    P.vx[i] = Math.cos(a) * sp; P.vz[i] = Math.sin(a) * sp; P.vy[i] = 2.5 + Math.random() * 2;
  }
}
function floats(P: Pool, x: number, z: number) {
  for (let n = 0; n < FLOAT; n++) {
    const i = claim(P);
    P.kind[i] = 2; P.life[i] = 2.6; P.x[i] = x + (Math.random() - 0.5) * 0.6; P.y[i] = 1; P.z[i] = z; P.vy[i] = 0.45 + Math.random() * 0.25;
  }
}
function streaks(S: Pool, from: { x: number; z: number }, to: { x: number; z: number }) {
  for (let n = 0; n < STREAKS; n++) {
    const i = claim(S), j = (Math.random() - 0.5) * 0.3;
    S.kind[i] = 1; S.life[i] = 0.5;
    S.x[i] = from.x + j; S.y[i] = 1.1; S.z[i] = from.z - j;
    S.vx[i] = to.x; S.vy[i] = 1.1; S.vz[i] = to.z;
  }
}

/** Petals from the shirt, good-breath floats, run dust and fled streaks. Pools are fixed size; nothing is allocated per frame. */
export default function Effects() {
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const parts = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, r = 0.06 * (0.6 + 0.4 * Math.abs(Math.cos(2.5 * a))); i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(r, 0); }
    const petalGeo = new THREE.ShapeGeometry(shape);
    const petalMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const petal = new THREE.InstancedMesh(petalGeo, petalMat, PETALS);
    for (let i = 0; i < PETALS; i++) petal.setColorAt(i, i % 2 ? PINK : YELLOW);
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    const puffMat = new THREE.MeshBasicMaterial({ color: '#D8E2EA', transparent: true, opacity: 0.18, depthWrite: false });
    const puff = new THREE.InstancedMesh(puffGeo, puffMat, PUFFS);
    const streakGeo = new THREE.BoxGeometry(0.02, 0.02, 1);
    const streakMat = new THREE.MeshBasicMaterial({ color: '#E8F1F8', transparent: true, opacity: 0.5, depthWrite: false });
    const streak = new THREE.InstancedMesh(streakGeo, streakMat, STREAKS);
    return { petal, puff, streak, geos: [petalGeo, puffGeo, streakGeo], mats: [petalMat, puffMat, streakMat], P: pool(PETALS), U: pool(PUFFS), S: pool(STREAKS) };
  }, []);
  const { petal, puff, streak, geos, mats, P, U, S } = parts;
  const last = useRef(0), dust = useRef(0);

  useEffect(() => {
    const unsub = onGameEvent((e) => {
      const idx = e.type === 'breath' || e.type === 'fled' || e.type === 'revealed' ? game.ghosts.findIndex((g) => g.strangerId === e.strangerId) : -1;
      if (e.type === 'revealed' && idx >= 0) burst(P, view.ghosts[idx].x, view.ghosts[idx].z, reduced);
      if (e.type === 'breath' && e.good && !reduced) floats(P, view.player.x, view.player.z);
      if (e.type === 'fled' && idx >= 0 && !reduced) streaks(S, view.ghosts[idx], view.player);
    });
    return () => {
      unsub();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    };
  }, [P, S, geos, mats, reduced]);

  useFrame((_, dt) => {
    if (game.elapsed < last.current || (game.phase === 'replay' && replay.felt && replay.mist > 0.9)) { P.kind.fill(0); U.kind.fill(0); S.kind.fill(0); }
    last.current = game.elapsed;
    if (dust.current > 0) dust.current -= dt;
    else if (!reduced && game.player.running && view.player.speed > 0.5) {
      dust.current = 0.18;
      const h = game.player.heading, bx = view.player.x - Math.sin(h) * 0.3, bz = view.player.z - Math.cos(h) * 0.3;
      for (let n = 0; n < 3; n++) {
        const i = claim(U);
        U.kind[i] = 1; U.life[i] = 0.4; U.rad[i] = 0.1 + Math.random() * 0.06;
        U.x[i] = bx + (Math.random() - 0.5) * 0.4; U.y[i] = 0.05; U.z[i] = bz + (Math.random() - 0.5) * 0.4;
      }
    }
    for (let i = 0; i < PETALS; i++) {
      const k = P.kind[i], a = (P.age[i] += dt);
      let sc = k === 3 ? 1 : 0;
      if (k === 1) {
        const d = Math.exp(-2 * dt);
        P.vx[i] *= d; P.vz[i] *= d; P.vy[i] = P.vy[i] * d - 4 * dt;
        P.x[i] += (P.vx[i] + Math.sin(a * 7 + P.ph[i]) * 0.5) * dt;
        P.z[i] += (P.vz[i] + Math.cos(a * 6 + P.ph[i]) * 0.5) * dt;
        P.y[i] += P.vy[i] * dt;
        if (P.y[i] <= 0.012) { P.kind[i] = 3; P.y[i] = 0.012; }
        sc = 0.8 + 0.2 * eo(Math.min(1, a / 0.3));
        dummy.rotation.set(a * 4 + P.ph[i], P.ph[i], a * 3);
      } else if (k === 2) {
        P.y[i] += P.vy[i] * dt;
        P.x[i] += Math.sin(a * 2.2 + P.ph[i]) * 0.2 * dt;
        if (a >= P.life[i]) P.kind[i] = 0;
        sc = Math.max(0, Math.min(1, (P.life[i] - a) / 0.2));
        dummy.rotation.set(0.3, P.ph[i], Math.sin(a + P.ph[i]) * 0.4);
      } else if (k === 3) {
        dummy.rotation.set(-Math.PI / 2, P.ph[i], 0);
      }
      dummy.position.set(P.x[i], P.y[i], P.z[i]);
      dummy.scale.setScalar(P.kind[i] ? sc : 0);
      dummy.updateMatrix();
      petal.setMatrixAt(i, dummy.matrix);
    }
    petal.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PUFFS; i++) {
      const a = (U.age[i] += dt);
      U.y[i] += 0.3 * dt;
      const sc = a < 0.15 ? 0.8 + 0.5 * eo(a / 0.15) : Math.max(0, 1.3 * (1 - (a - 0.15) / 0.25));
      if (U.kind[i] && a >= U.life[i]) U.kind[i] = 0;
      dummy.position.set(U.x[i], U.y[i], U.z[i]);
      dummy.rotation.set(0, 0, 0);
      const on = U.kind[i] ? sc * U.rad[i] : 0;
      dummy.scale.set(on, on * 0.6, on);
      dummy.updateMatrix();
      puff.setMatrixAt(i, dummy.matrix);
    }
    puff.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < STREAKS; i++) {
      const a = (S.age[i] += dt), t = Math.min(1, a / S.life[i]);
      if (S.kind[i] && t >= 1) S.kind[i] = 0;
      const e = t * t;
      dummy.position.set(S.x[i] + (S.vx[i] - S.x[i]) * e, S.y[i], S.z[i] + (S.vz[i] - S.z[i]) * e);
      dummy.lookAt(S.vx[i], S.vy[i], S.vz[i]);
      dummy.scale.set(S.kind[i] ? 1 : 0, 1, S.kind[i] ? 0.8 * (1 - t) : 0);
      dummy.updateMatrix();
      streak.setMatrixAt(i, dummy.matrix);
    }
    streak.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={petal} frustumCulled={false} />
      <primitive object={puff} frustumCulled={false} />
      <primitive object={streak} frustumCulled={false} />
    </>
  );
}
