'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { chill } from './cold';

const BUILD = 'abcdefgh'.split('').map((c) => `/models/buildings/building-${c}.glb`);
const LOW = 'abcdefghijklmn'.split('').map((c) => `/models/buildings/low-detail-building-${c}.glb`);
const EXTRA = [
  '/models/street/streetlight-single.glb',
  '/models/nature/grass-trees-tall.glb',
  '/models/nature/grass-trees.glb',
  '/models/street/taxi.glb',
  '/models/street/traffic-cone.glb',
  '/models/street/sign-stop.glb',
  '/models/street/bicycle.glb',
  '/models/buildings/detail-parasol-a.glb',
];
const PATHS = [...BUILD, ...LOW, ...EXTRA];
const LAMP = EXTRA[0];
const TALL = EXTRA[1];
const GRASS = EXTRA[2];
const TAXI = EXTRA[3];
const CONE = EXTRA[4];
const STOP = EXTRA[5];
const BIKE = EXTRA[6];
const PARASOL = EXTRA[7];

// soft white radial falloff, built without a DOM canvas so it is SSR safe
function radialTex(): THREE.DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x / (n / 2) - 1, y / (n / 2) - 1);
      const i = (y * n + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(Math.max(0, 1 - d) ** 2 * 255);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}
const GLOW = radialTex();

// clone a scene, cold material, shadows, scale to size, bottom on y=0, front face on z=front
function prepare(src: THREE.Object3D, w?: number, h?: number, front?: number): THREE.Group {
  const root = src.clone(true);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.material = Array.isArray(o.material) ? o.material.map((m) => chill(m)) : chill(o.material);
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  root.updateMatrixWorld(true);
  const s = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const kx = w ? w / s.x : h ? h / s.y : 1;
  const ky = h ? h / s.y : kx;
  root.scale.set(kx, ky, w ? kx : ky);
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root);
  const c = b.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -b.min.y, front !== undefined ? front - b.max.z : -c.z);
  const wrap = new THREE.Group();
  wrap.add(root);
  return wrap;
}

function Model({ src, at, w, h, front }: { src: THREE.Object3D; at: [number, number, number]; w?: number; h?: number; front?: number }) {
  const obj = useMemo(() => prepare(src, w, h, front), [src, w, h, front]);
  return <primitive object={obj} position={at} />;
}

function Window({ x, y, z, w, h }: { x: number; y: number; z: number; w: number; h: number }) {
  return (
    <group>
      <mesh position={[x, y, z]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#FFC46B" toneMapped={false} />
      </mesh>
      <mesh position={[x, y, z + 0.01]}>
        <boxGeometry args={[w, 0.08, 0.03]} />
        <meshStandardMaterial color="#2A323B" />
      </mesh>
      <mesh position={[x, y, z + 0.01]}>
        <boxGeometry args={[0.08, h, 0.03]} />
        <meshStandardMaterial color="#2A323B" />
      </mesh>
    </group>
  );
}

function Box({ at, size, color }: { at: [number, number, number]; size: [number, number, number]; color: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

export default function Street() {
  const gltfs = useGLTF(PATHS) as unknown as { scene: THREE.Group }[];
  const S = (p: string) => gltfs[PATHS.indexOf(p)].scene;
  const mist = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (mist.current) mist.current.position.x = Math.sin(st.clock.elapsedTime * 0.05) * 3;
  });

  const dashes = useMemo(() => {
    const n = Math.floor(120 / 5.5) + 1;
    const im = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.6, 0.01, 0.12),
      new THREE.MeshStandardMaterial({ color: '#8496A6', roughness: 0.85 }),
      n,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation(i * 5.5, 0.005, 0));
    im.instanceMatrix.needsUpdate = true;
    return im;
  }, []);

  const houses: React.JSX.Element[] = [];
  for (let i = 0; i * 6.9 - 14 < 134; i++) {
    const cx = -14 + i * 6.9 + 3.25;
    if (Math.abs(cx - 60) < 4) continue;
    houses.push(<Model key={`h${i}`} src={S(BUILD[i % 8])} w={6.5} front={-6.4} at={[cx, 0, 0]} />);
  }
  const backRow: React.JSX.Element[] = [];
  for (let j = 0; j * 9.5 - 14 < 134; j++) {
    backRow.push(
      <Model key={`b${j}`} src={S(LOW[j % 14])} w={9} h={14 + (j % 4) * 2} front={-15} at={[-14 + j * 9.5 + 4.5, 0, 0]} />,
    );
  }
  const lamps: React.JSX.Element[] = [];
  for (let i = 0; i * 11 <= 120; i++) {
    const x = i * 11;
    lamps.push(
      <group key={`l${i}`}>
        <Model src={S(LAMP)} h={5.2} at={[x, 0, -4.5]} />
        <mesh position={[x, 5, -4.5]}>
          <sphereGeometry args={[0.25, 12, 12]} />
          <meshBasicMaterial color="#FFF1D0" toneMapped={false} />
        </mesh>
        <mesh position={[x, 0.02, -4.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.8, 4.8]} />
          <meshBasicMaterial map={GLOW} color="#FFD9A0" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {[1, 5, 9].includes(i) && <pointLight position={[x, 4.6, -4.5]} color="#FFD9A0" intensity={30} distance={14} />}
      </group>,
    );
  }
  const props: React.JSX.Element[] = [];
  for (let k = 0; 5 + k * 23 < 140; k++) {
    props.push(<Model key={`g${k}`} src={S(k % 2 ? GRASS : TALL)} h={2.6} at={[5 + k * 23, 0.12, -5.2]} />);
  }
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[60, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 8]} />
        <meshStandardMaterial color="#2B333C" roughness={0.85} />
      </mesh>
      <primitive object={dashes} />
      <Box at={[60, 0.01, -4.05]} size={[160, 0.02, 0.1]} color="#B8C4CE" />
      <Box at={[60, 0.06, -5.2]} size={[160, 0.12, 2.4]} color="#5F7282" />
      <Box at={[60, 0.06, 5.25]} size={[160, 0.12, 2.5]} color="#50616F" />
      {houses}
      {backRow}
      {lamps}
      {props}
      <Model src={S(TAXI)} w={5} at={[30, 0, -3.4]} />
      <Model src={S(CONE)} h={0.8} at={[44, 0, -3.8]} />
      <Model src={S(STOP)} h={2.4} at={[22, 0.12, -5.6]} />
      <Model src={S(BIKE)} w={1.8} at={[36, 0.12, -5.0]} />
      <Model src={S(PARASOL)} h={2.6} at={[48, 0.12, -5.6]} />
      <Model src={S(PARASOL)} h={2.6} at={[52, 0.12, -5.6]} />
      <Box at={[60, 3.25, -6.65]} size={[6, 6.5, 0.5]} color="#3B4650" />
      <Box at={[60, 1.5, -6.37]} size={[1.6, 3, 0.05]} color="#1B2128" />
      <Window x={60} y={4.2} z={-6.36} w={2.2} h={2} />
      <Window x={14} y={4} z={-6.36} w={1.6} h={1.4} />
      <pointLight position={[60, 3, -5.5]} color="#FFB45A" intensity={45} distance={13} />
      <Box at={[119, 2.5, -4]} size={[0.8, 5, 0.8]} color="#D9E2EA" />
      <Box at={[119, 2.5, 4]} size={[0.8, 5, 0.8]} color="#D9E2EA" />
      <Box at={[119, 5, 0]} size={[0.8, 0.8, 8.8]} color="#D9E2EA" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={`s${i}`} position={[10 + i * 20, 6, -5]} rotation={[0, 0, -0.5]}>
          <planeGeometry args={[3, 14]} />
          <meshBasicMaterial color="#DDE8F5" transparent opacity={0.07} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group ref={mist}>
        {[10, 50, 95].map((x) => (
          <mesh key={`m${x}`} position={[x, 1.2, -4.2]}>
            <planeGeometry args={[22, 5]} />
            <meshBasicMaterial map={GLOW} color="#B9C7D3" transparent opacity={0.16} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
