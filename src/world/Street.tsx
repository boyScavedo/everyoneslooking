import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { COLOURS } from './look';
import { drained } from './materials';

function Piece({ path, ...props }: { path: string } & React.ComponentProps<'group'>) {
  const { scene } = useGLTF(`/models/${path}.glb`);
  const object = useMemo(() => {
    const object = scene.clone(true);
    object.traverse((child) => {
      if (child instanceof THREE.Mesh) child.material = drained(child.material as THREE.Material);
    });
    return object;
  }, [scene]);
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

const Flat = ({ z, width, y, colour }: { z: number; width: number; y: number; colour: string }) => (
  <mesh rotation-x={-Math.PI / 2} position={[60, y, z]}>
    <planeGeometry args={[160, width]} />
    <meshStandardMaterial color={colour} roughness={1} />
  </mesh>
);

/** The therapist's door and lit window at x = 60, z = -4. It ignores fog so it reads from far away. */
export function TherapistDoor() {
  return (
    <group position={[60, 0, -4.35]}>
      <mesh position={[0, 1.8, -0.05]}>
        <boxGeometry args={[3.4, 3.6, 0.1]} />
        <meshStandardMaterial color="#46525E" roughness={1} />
      </mesh>
      <mesh position={[-0.75, 1.1, 0.02]}>
        <planeGeometry args={[0.95, 2.2]} />
        <meshStandardMaterial color="#1F262E" roughness={1} />
      </mesh>
      <mesh position={[0.65, 1.55, 0.02]}>
        <planeGeometry args={[1.3, 1.3]} />
        <meshBasicMaterial color={COLOURS.window} fog={false} toneMapped={false} />
      </mesh>
      {[[0.07, 1.3], [1.3, 0.07]].map(([w, h]) => (
        <mesh key={w} position={[0.65, 1.55, 0.03]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#5A4532" fog={false} />
        </mesh>
      ))}
      <pointLight position={[0.65, 1.6, 0.9]} color={COLOURS.window} intensity={7} distance={7} />
    </group>
  );
}

const FRONTS = ['a', 'd', 'b', 'f', 'h', 'c', 'g'];

export function Street() {
  return (
    <group>
      <Flat z={0} width={8} y={0} colour={COLOURS.asphalt} />
      <Flat z={-5.25} width={2.5} y={0.01} colour="#5D6975" />
      <Flat z={5.25} width={2.5} y={0.01} colour="#5D6975" />
      <Flat z={-20} width={27} y={-0.02} colour="#3D4752" />
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[24 + i * 3, 0.02, 0]}>
          <planeGeometry args={[1.4, 0.14]} />
          <meshStandardMaterial color="#7B8793" />
        </mesh>
      ))}
      {Array.from({ length: 17 }, (_, i) => {
        const x = 32 + i * 3.5;
        // Leave the therapist's lot free.
        if (Math.abs(x - 60) < 2.5) return null;
        return <Piece key={x} path={`buildings/building-${FRONTS[i % FRONTS.length]}`} position={[x, 0, -6.2]} scale={3.4} />;
      })}
      {Array.from({ length: 12 }, (_, i) => (
        <Piece key={i} path={`buildings/low-detail-building-${'abcdefg'[i % 7]}`} position={[30 + i * 5.3, 0, -13]} scale={4} />
      ))}
      {[48.5, 55.5, 64.5, 72].map((x) => (
        <Piece key={x} path="street/streetlight-single" position={[x, 0, -4.2]} scale={3.6} />
      ))}
      <TherapistDoor />
    </group>
  );
}
