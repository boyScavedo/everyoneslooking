'use client';
import { getTalk } from '../ai/client';
import type { Talk } from '../ai/talk';
import { AFTER, FEED, GATE_LINES, TALKS, quiet, strangers } from '../content/story';
import { createRun, step } from './sim/step';
import { CLIP, pickMoments, writeChat } from './replay/replay';
import type { ChatMessage, GameEvent, GameInput, GameState, Outcome, Progress, ReplayFrame, ReplayMoment } from '../shared/types';

export { strangers };

/** last is how yesterday ended. Sita asks about it in the morning. */
export const progress: Progress & { last: Outcome | null } = { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1, last: null };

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
export const replay = { outcome: 'home' as Outcome, met: 0, faces: 0, quiet: '', finale: false, moments: [] as ReplayMoment[], index: 0, time: 0, midX: 0, chat: [] as ChatMessage[] };
let frames: ReplayFrame[] = [];
let events: GameEvent[] = [];
let sinceFrame = 0;
let endT = 0; // seconds since the run ended
const END_HOLD = 3;
/** The morning at his door: open while he picks a thought. thought is the last pick. */
export const door = { open: false, thought: 2 };

/** The talk after three breaths. The street waits while it is open. pick is -1 until he has said something. */
export const talk = { id: null as string | null, lines: TALKS.ram as Talk, live: false, pick: -1, time: 0 };
let written = new Map<string, Talk>(); // talks the AI made during this run
let asked = '';
/** Asked for when the breathing starts, so the words are ready when it ends. */
function askTalk(id: string): void {
  if (asked === id || written.has(id)) return;
  asked = id;
  const run = written;
  const avoided = game.ghosts.filter((g) => g.mode === 'follow').length;
  void getTalk({ id, day: Math.min(99, progress.day), fear: Math.round(game.anxiety), avoided, arrivals: Math.min(99, progress.classArrivals), known: progress.facesMet.includes(id) })
    .then((t) => { if (t) run.set(id, t); else if (asked === id) asked = ''; });
}
function openTalk(id: string): void {
  const made = written.get(id);
  Object.assign(talk, { id, lines: made ?? TALKS[id], live: !!made, pick: -1, time: 0 });
  view.player.speed = 0;
}
export function say(pick: number): void {
  if (!talk.id || talk.pick >= 0 || talk.time < 0.4) return;
  talk.pick = pick;
  talk.time = 0;
}
export function endTalk(): void {
  if (talk.pick < 0 || talk.time < 0.5) return;
  talk.id = null;
  keys.clear(); // the key that closed the talk must not start the next one
}

/** The class group on his phone. ask is the message in FEED he can still answer, or -1. */
export const phone = { messages: [] as ChatMessage[], ask: -1 };
let feedAt = 0;
let later: (ChatMessage & { t: number }) | null = null;
const post = (from: string, text: string) => { phone.messages.push({ from, text }); };
/** Answering takes his mind off the street a little. */
export function text(pick: number): void {
  const note = FEED[phone.ask];
  if (!note?.options || !note.answers) return;
  post('You', note.options[pick]);
  later = { from: note.from, text: note.answers[pick], t: 1.4 };
  phone.ask = -1;
  game.anxiety = Math.max(0, game.anxiety - 8);
}
function buzz(dt: number, now: GameEvent[]): void {
  if (later && (later.t -= dt) <= 0) { post(later.from, later.text); later = null; }
  while (feedAt < FEED.length && game.player.x >= FEED[feedAt].x) {
    post(FEED[feedAt].from, FEED[feedAt].text);
    if (FEED[feedAt].options) phone.ask = feedAt;
    feedAt += 1;
  }
  for (const e of now) {
    if (e.type !== 'revealed' && e.type !== 'fled') continue;
    const who = strangers.find((s) => s.id === e.strangerId);
    if (who) post(who.name, e.type === 'revealed' ? AFTER[who.id] : `I said "${who.lines[3]}" and he walked right around me`);
  }
}

function record(): void {
  const p = game.player;
  frames.push({
    t: game.elapsed,
    player: { x: p.x, z: p.z, heading: p.heading, running: p.running },
    ghosts: game.ghosts.map(({ strangerId, x, z, heading }) => ({ strangerId, x, z, heading })),
  });
}

const SAVE = 'everyoneslooking:v1';
function saveProgress(): void {
  const met = game.ghosts.filter((g) => g.mode === 'human').map((g) => g.strangerId);
  const helped = game.therapistUsed;
  const nameOf = (id: string) => strangers.find((s) => s.id === id)?.name ?? '';
  const back = met.find((id) => progress.fledLastRun.includes(id));
  const x = game.player.x;
  replay.quiet = quiet({ outcome: game.outcome ?? 'home', met: met.map(nameOf), back: back && nameOf(back), helped, place: x < 40 ? 'lane' : x < 80 ? 'teaShop' : 'college' });
  progress.facesMet = [...new Set([...progress.facesMet, ...met])];
  progress.fledLastRun = game.ghosts.filter((g) => g.mode === 'follow').map((g) => g.strangerId);
  if (game.outcome === 'class') progress.classArrivals += 1;
  replay.finale = game.outcome === 'class' && progress.classArrivals === 3;
  progress.last = game.outcome;
  if (helped && !progress.skills.includes('longerBreath')) progress.skills.push('longerBreath');
  progress.day += 1;
  try { localStorage.setItem(SAVE, JSON.stringify(progress)); } catch { /* private window: this day is not kept */ }
}
function loadProgress(): void {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Progress | null;
    if (p?.version === 1 && Array.isArray(p.facesMet) && Array.isArray(p.fledLastRun) && Array.isArray(p.skills)) Object.assign(progress, p);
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
  game.ghosts.forEach((g) => { g.mode = 'human'; g.clarity = 3; g.size = 1; }); // by daylight everybody is a person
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
  replay.midX = (frames[start].player.x + frames[Math.min(last, start + CLIP)].player.x) / 2;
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
    __game?: { state: GameState; advance: (ms: number) => void; restart: () => void; progress: Progress };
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
  if (game.phase === 'title' || game.phase === 'results') return;
  if (game.phase === 'replay') return playReplay(dt);
  if (game.phase === 'ended' && (endT += dt) > END_HOLD) return startReplay();
  if (talk.id) { talk.time += dt; return; }
  acc += dt;
  while (acc >= STEP) {
    prev = spots();
    const live = game.phase !== 'ended';
    const now = step(game, readInput(), STEP);
    const over = live && (game.phase as string) === 'ended';
    if (live && ((sinceFrame += STEP) >= 0.0999 || over)) { sinceFrame = 0; record(); }
    events.push(...now);
    now.forEach(emit);
    if (over) saveProgress();
    acc -= STEP;
    buzz(STEP, now);
    if (game.staying) askTalk(game.staying.strangerId);
    const met = now.find((e) => e.type === 'revealed');
    if (met && !over) { openTalk(met.strangerId); acc = 0; prev = spots(); }
  }
  blend(acc / STEP, dt);
}

/** A new day at his door. With no thought given he keeps the last one and walks at once. */
export function restart(thought = door.thought): void {
  door.thought = thought;
  door.open = false;
  newDay();
  game.phase = 'street';
}

function newDay(): void {
  strangers[strangers.length - 1].lines = GATE_LINES[Math.min(progress.classArrivals, GATE_LINES.length - 1)];
  Object.assign(game, createRun({ seed: Math.floor(Math.random() * 1e9), mode: game.mode, strangers, progress, thought: door.thought }));
  frames = [];
  events = [];
  talk.id = null;
  Object.assign(phone, { messages: [], ask: -1 });
  feedAt = 0;
  later = null;
  written = new Map();
  asked = '';
  sinceFrame = endT = 0;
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
  const go = e.code === 'Enter' || e.code === 'Space';
  const pick = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code.replace('Numpad', 'Digit'));
  if (game.phase === 'title') {
    if (door.open && pick >= 0) restart(pick);
    else if (go) door.open = true;
  } else if (talk.id) {
    if (talk.pick < 0) { if (pick >= 0) say(pick); }
    else if (go) endTalk();
  } else if (game.phase === 'results') {
    if (go) { newDay(); door.open = true; } // next morning
    else if (e.code === 'KeyR') restart();
  } else if (game.phase === 'replay') {
    if (e.code === 'Space') showResults();
    else if (e.code === 'KeyR') restart();
  } else if (game.phase === 'ended') {
    if (e.code === 'KeyR') restart();
    else if (go && endT > 0.8) startReplay();
  } else if (pick >= 0) text(pick);
}

export function listen(): () => void {
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };
  const onBlur = () => keys.clear();
  loadProgress();
  if (game.phase === 'title') newDay();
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
    restart: () => restart(),
    progress,
  };
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
}
