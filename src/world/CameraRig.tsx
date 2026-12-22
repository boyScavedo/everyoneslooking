import { PerspectiveCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { ViewState } from './fakeState';
import { anxietyView, CAMERA, COLOURS } from './look';

const DIRECTION = new THREE.Vector3(...CAMERA.direction).normalize();

/** The real game camera and fog. Reads the state ref every frame, never through React state. */
export function CameraRig({ state }: { state: RefObject<ViewState> }) {
  const camera = useRef<THREE.PerspectiveCamera>(null);
  const fog = useRef<THREE.Fog>(null);
  const target = useRef(new THREE.Vector3());

  useFrame(() => {
    if (!camera.current || !fog.current) return;
    const { anxiety, player } = state.current;
    const { distance, fogFar } = anxietyView(anxiety);
    target.current.set(player.x, 1, player.z);
    camera.current.position.copy(DIRECTION).multiplyScalar(distance).add(target.current);
    camera.current.lookAt(target.current);
    // LOOK.md sets the far plane only. The near plane starts well short of him so the fog shows.
    fog.current.near = distance * 0.7;
    fog.current.far = fogFar;
  });

  return (
    <>
      <PerspectiveCamera ref={camera} makeDefault fov={CAMERA.fov} />
      <fog ref={fog} attach="fog" args={[COLOURS.fog, 10, CAMERA.calmFogFar]} />
      <color attach="background" args={[COLOURS.fog]} />
    </>
  );
}
