import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ghostFace, hideFeatures, scaredFace } from './face';
import { ghostMaterial, markShirt, shirtMaterial } from './materials';

const PERSON_HEIGHT = 1.75;

interface Props {
  model: string; // file name in public/models/people, without .glb
  look?: 'plain' | 'shirt' | 'ghost'; // 'shirt' is the hero
  clip?: 'idle' | 'walk' | 'holding-both';
  time?: number; // pose within the clip, in seconds
  x: number;
  z: number;
  heading: number; // radians around Y, 0 faces the camera. Confirm with role 1.
  size?: number;
}

export function Person({ model, look = 'plain', clip = 'idle', time = 0, x, z, heading, size = 1 }: Props) {
  const { scene, animations } = useGLTF(`/models/people/${model}.glb`);

  const { object, scale, ghost } = useMemo(() => {
    const object = clone(scene);
    const box = new THREE.Box3().setFromObject(scene);
    const height = box.max.y - box.min.y;
    const ghost = look === 'ghost' ? ghostMaterial(height) : null;
    object.traverse((child) => {
      if (!(child instanceof THREE.SkinnedMesh)) return;
      child.frustumCulled = false;
      if (child.name === 'head-mesh') {
        if (look === 'ghost') child.geometry = hideFeatures(child.geometry, 0.37, 0.545);
        if (look === 'shirt') child.geometry = hideFeatures(child.geometry, 0.37, 0.45);
      }
      if (ghost) {
        child.material = ghost;
      } else if (look === 'shirt' && child.name === 'body-mesh') {
        child.geometry = markShirt(child.geometry);
        child.material = shirtMaterial(child.material as THREE.Material);
      }
    });
    const head = object.getObjectByName('head');
    if (head && look !== 'plain') {
      // Pin the face while the model is still in its rest pose.
      const face = look === 'ghost' ? ghostFace() : scaredFace();
      object.add(face);
      object.updateMatrixWorld(true);
      head.attach(face);
    }
    const animation = animations.find((a) => a.name === clip);
    if (animation) {
      const mixer = new THREE.AnimationMixer(object);
      mixer.clipAction(animation).play();
      mixer.setTime(time);
    }
    // Chin up, so the faces read from the high camera.
    if (head && look !== 'plain') head.rotation.x -= 0.22;
    return { object, scale: PERSON_HEIGHT / height, ghost };
  }, [scene, animations, look, clip, time]);

  // The ghost shivers, unless the player asked for reduced motion.
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame(({ clock }) => {
    if (ghost && !still) ghost.uniforms.uTime.value = clock.elapsedTime;
  });

  // A ghost is stretched tall and looms forward. He leans away.
  const stretch = look === 'ghost' ? 1.35 : 1;
  const lean = look === 'ghost' ? 0.2 : look === 'shirt' ? -0.1 : 0;

  return (
    <group position={[x, 0, z]} rotation={[lean, heading, 0, 'YXZ']} scale={[scale * size, scale * size * stretch, scale * size]}>
      <primitive object={object} />
    </group>
  );
}
