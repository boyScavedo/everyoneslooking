'use client';
import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { listen } from '../src/game/run';
import { startSound } from '../src/ui/sound';

const GameScene = dynamic(() => import('../src/world/GameScene'), { ssr: false });
const Hud = dynamic(() => import('../src/ui/GameHud'), { ssr: false });

export default function Page() {
  useEffect(() => listen(), []);
  useEffect(() => startSound(), []);
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#71879A', overflow: 'hidden' }}>
      <GameScene />
      <Hud />
    </main>
  );
}
