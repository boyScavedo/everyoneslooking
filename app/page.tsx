'use client';
import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { listen } from '../src/game/run';
import { startSound } from '../src/ui/sound';

const GameScene = dynamic(() => import('../src/world/GameScene'), { ssr: false });
const Hud = dynamic(() => import('../src/ui/LiveHud').then((m) => m.LiveHud), { ssr: false });
const Story = dynamic(() => import('../src/ui/Story'), { ssr: false });

export default function Page() {
  useEffect(() => listen(), []);
  useEffect(() => startSound(), []);
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#8FA0AE', overflow: 'hidden' }}>
      {/* isolate keeps the sentence boxes inside the scene under the story screens */}
      <div style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}><GameScene /></div>
      <Hud />
      <Story />
    </main>
  );
}
