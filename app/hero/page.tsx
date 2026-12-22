'use client';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';

const HeroScene = dynamic(() => import('../../src/world/HeroScene').then((m) => m.HeroScene), { ssr: false });

export default function HeroPage() {
  return (
    <main style={{ position: 'fixed', inset: 0 }}>
      <Canvas flat>
        <HeroScene />
      </Canvas>
    </main>
  );
}
