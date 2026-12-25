'use client';
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { Hud } from './Hud';
import { WorldHud } from './WorldHud';
import type { HudState } from './hudState';
import { FEED } from '../content/story';
import { game, phone, pride, replay, strangers, talk, text, togglePhone, view, pause } from '../game/run';
import { useLive } from './useLive';

// Prachi's HUD, fed by the real game.
const NONE: HudState = { elapsed: 0, anxiety: 0, breath: 100, staying: null, player: { x: 0, z: 0 }, speaker: null };
const walking = () => !pause.on && (game.phase === 'street' || game.phase === 'stay' || game.phase === 'therapist');

/** Anxiety and the phone. Place over the canvas. */
export function LiveHud() {
  const live = useLive(() => walking() && { ...NONE, elapsed: Math.floor(game.elapsed * 3.34) / 3.34, anxiety: Math.round(game.anxiety) });
  const chat = useLive(() => ({ all: phone.messages.slice(), ask: talk.id ? -1 : phone.ask, open: phone.open && !talk.id, unread: phone.unread, typing: phone.typing, closed: phone.closed, proud: pride() >= 0.7 }));
  return live ? <Hud view={live} messages={chat.all} options={FEED[chat.ask]?.options} onPick={text} open={chat.open} unread={chat.unread} typing={chat.typing} closed={chat.closed} onToggle={togglePhone} proud={chat.proud} /> : null;
}

const HEAR = 9; // metres
const LINGER = 4; // seconds a person's real sentence stays

/** The breath bar at his feet and the one sentence he hears. Render inside the Canvas. */
export function LiveWorldHud() {
  const ringAt = useRef<Group>(null);
  const wordsAt = useRef<Group>(null);
  const [ring, setRing] = useState<HudState>(NONE);
  const [speaker, setSpeaker] = useState<{ i: number; clarity: 0 | 1 | 2 | 3 } | null>(null);
  const since = useRef<number[]>([]); // when each stranger turned human, in game seconds
  const wait = useRef(0);

  useFrame((_, dt) => {
    const p = view.player;
    ringAt.current?.position.set(p.x, 0, p.z);
    if (speaker) {
      const g = view.ghosts[speaker.i], size = game.ghosts[speaker.i].size;
      wordsAt.current?.position.set(g.x, Math.max(0, (size - 1) * 2.3), g.z);
    }
    const on = walking(), stay = on ? game.staying : null;
    wait.current -= dt;
    if (stay || wait.current <= 0) {
      const breath = on && !talk.id ? Math.round(game.breath) : 100;
      if (stay || ring.staying || ring.breath !== breath) setRing({ ...NONE, breath, staying: stay && { cycle: { ...stay.cycle } } });
    }
    if (wait.current > 0) return;
    wait.current = 0.1;

    let best = -1, near = HEAR;
    if (game.phase === 'replay') best = game.ghosts.findIndex((g) => g.strangerId === replay.moments[replay.index]?.strangerId);
    game.ghosts.forEach((g, i) => {
      const human = g.mode === 'human';
      if (!human) since.current[i] = -1;
      else if (!(since.current[i] >= 0)) since.current[i] = game.elapsed;
      if (!on || talk.id) return; // the talk box shows the words
      if (stay) { if (g.strangerId === stay.strangerId) best = i; return; }
      const fresh = human && game.elapsed - since.current[i] < LINGER;
      if ((human && !fresh) || g.mode === 'follow') return; // someone he avoided says nothing more
      const d = fresh ? 0 : Math.hypot(g.x - p.x, g.z - p.z);
      if (d < near) { near = d; best = i; }
    });
    const clarity = best < 0 ? 0 : game.ghosts[best].mode === 'human' ? 3 : game.ghosts[best].clarity;
    if ((speaker?.i ?? -1) !== best || (speaker && speaker.clarity !== clarity)) setSpeaker(best < 0 ? null : { i: best, clarity });
  });

  return (
    <>
      {/* Mounted only while needed: an <Html> made before the canvas is attached loses its content. */}
      <group ref={ringAt}>{(ring.staying || ring.breath < 100) && <WorldHud view={ring} />}</group>
      <group ref={wordsAt}>
        {speaker && <WorldHud view={{ ...NONE, speaker: { x: 0, z: 0, clarity: speaker.clarity, lines: strangers[speaker.i].lines } }} />}
      </group>
    </>
  );
}
