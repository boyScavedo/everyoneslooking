'use client';
import { createRun, step } from './sim/step';
import { CLIP, pickMoments, writeChat } from './replay/replay';
import type { ChatMessage, GameEvent, GameInput, GameState, Outcome, Progress, ReplayFrame, ReplayMoment, Stranger } from '../shared/types';

export const strangers: Stranger[] = [
  { id: 'sita', name: 'Sita', place: 'lane', modelId: 'character-female-a', kind: 'kind', lines: ['WHY ARE YOU HERE', 'why are you... here', 'you are here... early', "You're early, want tea?"] },
  { id: 'ram', name: 'Ram', place: 'lane', modelId: 'character-male-b', kind: 'rude', lines: ['GET OUT OF MY WAY', 'get out... of my way', 'you are... in my way', 'Sorry, go ahead, I am rushing'] },
  { id: 'bishnu', name: 'Bishnu', place: 'teaShop', modelId: 'character-male-c', kind: 'judge', lines: ['YOU LOOK WRONG', 'you look... wrong', 'you are... late', 'You look tired, sit down'] },
  { id: 'gita', name: 'Gita', place: 'teaShop', modelId: 'character-female-b', kind: 'kind', lines: ['STAY AWAY FROM US', 'stay away... from us', 'you are... alone', 'Come, the tea is hot'] },
  { id: 'hari', name: 'Hari', place: 'college', modelId: 'character-male-d', kind: 'rude', lines: ['NOBODY WANTS YOU', 'nobody... wants you', 'you are... not wanted', 'We saved you a seat'] },
  { id: 'maya', name: 'Maya', place: 'college', modelId: 'character-female-c', kind: 'judge', lines: ['EVERYONE IS WATCHING', 'everyone... is watching', 'you are... seen', 'Everyone is just as nervous'] },
  { id: 'suman', name: 'Suman', place: 'lane', modelId: 'character-male-e', kind: 'kind', lines: ['WHAT IS WRONG WITH YOU', 'what is... wrong', 'you are... fine', 'Take your time, we walk together'] },
  { id: 'anita', name: 'Anita', place: 'teaShop', modelId: 'character-female-d', kind: 'judge', lines: ['DO NOT TOUCH ME', 'do not... touch', 'you are... close', 'I was scared too, first day'] },
];

const progress: Progress = { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1 };

export const game: GameState = createRun({ seed: Math.floor(Math.random() * 1e9), mode: 'story', strangers, progress });

/** Smoothed positions for drawing. Visuals read positions here, everything else from game. */
export const view = { player: { x: 2, z: 0, speed: 0 }, ghosts: game.ghosts.map((g) => ({ x: g.x, z: g.z })) };
/** Feedback levels. trauma 0 to 1 shakes, kick 0 to 1 punches the zoom, freeze is hit-stop in seconds. */
export const fx = { trauma: 0, kick: 0, freeze: 0 };
const listeners = new Set<(e: GameEvent) => void>();
export function onGameEvent(fn: (e: GameEvent) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function emit(e: GameEvent): void {
  if (e.type === 'fled') fx.trauma = Math.min(1, fx.trauma + 0.35);
  if (e.type === 'breath') { if (e.good) fx.kick = 0.35; else fx.trauma = Math.min(1, fx.trauma + 0.5); }
  if (e.type === 'revealed') { fx.kick = 1; fx.freeze = 0.09; }
  listeners.forEach((fn) => fn(e));
}
const spots = () => [game.player, ...game.ghosts].map(({ x, z }) => ({ x, z }));
let prev = spots();
function blend(k: number, dt: number): void {
  const p = view.player, ox = p.x, oz = p.z;
  [p, ...view.ghosts].forEach((v, i) => {
    const to = i ? game.ghosts[i - 1] : game.player;
    v.x = prev[i].x + (to.x - prev[i].x) * k;
    v.z = prev[i].z + (to.z - prev[i].z) * k;
  });
  p.speed = dt > 0 ? Math.hypot(p.x - ox, p.z - oz) / dt : 0;
}

/** The reality replay after a run. The HUD, camera and sound read this. midX is the middle of his path in the clip. */
export const replay = { outcome: 'home' as Outcome, met: 0, faces: 0, moments: [] as ReplayMoment[], index: 0, time: 0, midX: 0, chat: [] as ChatMessage[] };
let frames: ReplayFrame[] = [];
let events: GameEvent[] = [];
let sinceFrame = 0;
let endT = 0; // seconds since the run ended
const END_HOLD = 3;

function record(): void {
  const p = game.player;
  frames.push({
    t: game.elapsed,
    player: { x: p.x, z: p.z, heading: p.heading, running: p.running },
    ghosts: game.ghosts.map(({ strangerId, x, z, heading }) => ({ strangerId, x, z, heading })),
  });
}

const SAVE = 'everyones-looking';
function saveProgress(): void {
  const met = game.ghosts.filter((g) => g.mode === 'human').map((g) => g.strangerId);
  progress.facesMet = [...new Set([...progress.facesMet, ...met])];
  progress.fledLastRun = game.ghosts.filter((g) => g.mode === 'follow').map((g) => g.strangerId);
  if (game.outcome === 'class') progress.classArrivals += 1;
  progress.day += 1;
  try { localStorage.setItem(SAVE, JSON.stringify(progress)); } catch { /* private window: this day is not kept */ }
}
function loadProgress(): void {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Progress | null;
    if (p?.version === 1 && Array.isArray(p.facesMet) && Array.isArray(p.fledLastRun)) Object.assign(progress, p);
  } catch { /* unreadable save: start fresh */ }
}

function startReplay(): void {
  replay.outcome = game.outcome ?? 'home';
  replay.met = game.ghosts.filter((g) => g.mode === 'human').length;
  replay.faces = progress.facesMet.length;
  replay.moments = pickMoments(frames, events, strangers);
  replay.chat = writeChat(events, strangers, replay.outcome);
  replay.index = 0;
  replay.time = 0;
  replay.midX = game.player.x;
  game.staying = null;
  game.ghosts.forEach((g) => { g.mode = 'human'; g.clarity = 3; g.size = 1; });
  fx.trauma = fx.kick = fx.freeze = 0;
  if (!replay.moments.length) return showResults();
  game.phase = 'replay';
  pose(0);
}
function showResults(): void {
  game.phase = 'results';
  game.anxiety = 0;
  game.player.running = false;
  view.player.speed = 0;
}
/** Puts everyone where the recording had them. Plays by frame, because the therapist makes the clock jump. */
function pose(dt: number): void {
  const m = replay.moments[replay.index], last = frames.length - 1;
  const start = frames.findIndex((x) => x.t >= m.from);
  const f = Math.min(last, start + replay.time * 10);
  const a = frames[Math.floor(f)], b = frames[Math.min(last, Math.floor(f) + 1)], k = f % 1;
  const v = view.player, ox = v.x, oz = v.z;
  Object.assign(game.player, a.player);
  v.x = a.player.x + (b.player.x - a.player.x) * k;
  v.z = a.player.z + (b.player.z - a.player.z) * k;
  v.speed = dt > 0 ? Math.hypot(v.x - ox, v.z - oz) / dt : 0;
  view.ghosts.forEach((g, i) => {
    g.x = a.ghosts[i].x + (b.ghosts[i].x - a.ghosts[i].x) * k;
    g.z = a.ghosts[i].z + (b.ghosts[i].z - a.ghosts[i].z) * k;
  });
  replay.midX = (a.player.x === v.x && dt > 0) ? replay.midX : (frames[start].player.x + frames[Math.min(last, start + CLIP)].player.x) / 2;
  game.anxiety = m.reason === 'revealed' ? 20 : 80; // his face still shows the fear
}
function playReplay(dt: number): void {
  replay.time += dt;
  if (replay.time * 10 < CLIP) return pose(dt);
  if (replay.index + 1 >= replay.moments.length) return showResults();
  replay.index += 1;
  replay.time = 0;
  pose(0);
}

const STEP = 1 / 60;
const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const keys = new Set<string>();
let acc = 0;

declare global {
  interface Window {
    __game?: { state: GameState; advance: (ms: number) => void; restart: () => void };
  }
}

function readInput(): GameInput {
  const held = (a: string, b: string) => keys.has(a) || keys.has(b);
  return {
    moveX: (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0),
    moveZ: (held('KeyS', 'ArrowDown') ? 1 : 0) - (held('KeyW', 'ArrowUp') ? 1 : 0),
    run: held('ShiftLeft', 'ShiftRight'),
    action: keys.has('Space'),
  };
}

export function tick(dt: number): void {
  dt = Math.min(dt, 0.1);
  fx.trauma = Math.max(0, fx.trauma - dt * 1.4);
  fx.kick *= Math.exp(-6 * dt);
  if (fx.freeze > 0) { fx.freeze -= dt; return; }
  if (game.phase === 'title') return;
  acc += dt;
  while (acc >= STEP) {
    prev = spots();
    step(game, readInput(), STEP).forEach(emit);
    acc -= STEP;
  }
  blend(acc / STEP, dt);
}

export function restart(): void {
  Object.assign(game, createRun({ seed: Math.floor(Math.random() * 1e9), mode: game.mode, strangers, progress }));
  game.phase = 'street';
  acc = 0;
  prev = spots();
  fx.trauma = 0;
  fx.kick = 0;
  fx.freeze = 0;
  blend(1, 0);
}

function onKeyDown(e: KeyboardEvent): void {
  if (PREVENT.has(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (game.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) game.phase = 'street';
  else if (game.phase === 'ended' && (e.code === 'KeyR' || e.code === 'Enter')) restart();
}

export function listen(): () => void {
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.__game = {
    state: game,
    advance: (ms: number) => {
      let left = ms / 1000;
      while (left > 0) {
        const d = Math.min(0.016, left);
        tick(d);
        left -= d;
      }
    },
    restart,
  };
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
}
