'use client';
import { getSay, getTalks } from '../ai/client';
import { TYPED, needsCare } from '../ai/talk';
import { AFTER, AFTER_COLD, FEED, HELLOS, endingOf, opening, quiet, strangers } from '../content/story';
import { TALKS } from '../content/talks';
import { answer, corner, createRun, leave, step } from './sim/step';
import type { Line } from '../content/story';
import { crowd, crowdReset, crowdTick, greet } from './crowd';
import { CLIP, pickMoments, writeChat } from './replay/replay';
import type { ChatMessage, GameEvent, GameInput, GameState, Outcome, Progress, ReplayFrame, ReplayMoment, Talk, TalkNode } from '../shared/types';

export { strangers };

/** last is how yesterday ended. Sita asks about it in the morning. notes is what he last said to each person. */
export const progress: Progress & { last: Outcome | null; talks: Record<string, number>; notes: Record<string, { you: string; cold: boolean }> } = { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1, last: null, talks: {}, notes: {} };
/** How well he knows somebody, 0 to 1: every day they talk makes the next ghost of them less scary. */
export const bond = (id: string): number => [0, 0.35, 0.6, 0.85, 1][Math.min(4, progress.talks[id] ?? 0)];

export const game: GameState = createRun({ seed: Math.floor(Math.random() * 1e9), mode: 'story', strangers, progress });

/** Smoothed positions for drawing. Visuals read positions here, everything else from game. */
export const view = { player: { x: 2, z: 0, speed: 0 }, ghosts: game.ghosts.map((g) => ({ x: g.x, z: g.z })) };
/** Feedback levels. trauma 0 to 1 shakes, kick 0 to 1 punches the zoom, freeze is hit-stop in seconds. */
export const fx = { trauma: 0, kick: 0, freeze: 0, shake: 1 };
const listeners = new Set<(e: GameEvent) => void>();
export function onGameEvent(fn: (e: GameEvent) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function emit(e: GameEvent): void {
  if (e.type === 'fled') fx.trauma = Math.min(1, fx.trauma + 0.35 * fx.shake);
  if (e.type === 'breath') { if (e.good) fx.kick = 0.35; else fx.trauma = Math.min(1, fx.trauma + 0.5 * fx.shake); }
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
export const replay = { outcome: 'home' as Outcome, met: 0, faces: 0, quiet: '', ending: 'home', fresh: [] as string[], finale: false, moments: [] as ReplayMoment[], index: 0, time: 0, midX: 0, chat: [] as ChatMessage[], felt: true, mist: 0 };
/** Bright day: the results, and the half of a replay that shows what was really said. */
export const daylight = () => game.phase === 'results' || (game.phase === 'replay' && !replay.felt);
let frames: ReplayFrame[] = [];
let events: GameEvent[] = [];
let sinceFrame = 0;
let endT = 0; // seconds since the run ended
const END_HOLD = 7;
/** The morning at his door: open while he picks a thought. thought is the last pick. */
export const door = { open: false, thought: 2, intro: -1, lines: [] as Line[], page: '' as '' | 'book' | 'settings' };
/** Play on the menu. The first morning starts with the introduction. */
export function begin(): void {
  door.page = '';
  const { day, last, classArrivals: arrivals, facesMet } = progress;
  door.lines = opening({ day, last, arrivals, met: facesMet.map((id) => strangers.find((s) => s.id === id)?.name ?? 'Somebody'), pride: pride() });
  door.intro = 0;
  writeAhead(); // the words are ready by the time he is dressed
}
/** How far "everyone's looking" has turned from a fear into something he likes, 0 to 1. Grows with everybody he knows and every arrival. */
export function pride(): number {
  const known = new Set([...progress.facesMet, ...game.ghosts.filter((g) => game.phase !== 'replay' && game.phase !== 'results' && g.mode === 'human').map((g) => g.strangerId)]);
  // It takes days: a question from day 4, something to be proud of from day 5.
  return Math.min(progress.day >= 5 ? 1 : progress.day === 4 ? 0.6 : 0.3, (known.size + progress.classArrivals * 2) / 10);
}
export function nextIntro(): void {
  if (++door.intro >= door.lines.length) { door.intro = -1; door.open = true; }
}
/** The Esc menu. The whole street waits behind it. */
export const pause = { on: false };
export function toMenu(): void { newDay(); door.open = false; }
export function nextMorning(): void { newDay(); begin(); }

/** Endings and secrets he has found, kept between visits. */
export const found: string[] = [];
const FOUND = 'everyoneslooking:found:v1';
function discover(id: string): void {
  if (found.includes(id)) return;
  found.push(id);
  replay.fresh.push(id);
  try { localStorage.setItem(FOUND, JSON.stringify(found)); } catch { /* private window */ }
}

const NEW_TALK = { live: false, round: 0, you: '', kind: 0, half: false, line: '', twisted: '', calm: 0, hold: false, node: null as TalkNode | null, over: false, order: [0, 1, 2], time: 0, typed: '' as '' | 'open' | 'wait' | 'none', care: false };
/**
 * An open talk, two choices deep. The street waits. line is what the person said, twisted is what fear made of it until he listens.
 * order mixes the replies, so he has to read them. half: his last reply went to his fear and not to the person.
 */
export const talk = { ...NEW_TALK, id: null as string | null, tree: TALKS.ram[0] as Talk };
/** What he said in this run: honest, light, cold. */
let said = [0, 0, 0];
/** What he and each person said to each other in this run. */
export const spoken: Record<string, { you: string; heard: string }[]> = {};
const mix = () => [0, 1, 2].sort(() => Math.random() - 0.5);

/** Which of the three saved talks fits. Sita counts the days he reached class. */
const meetOf = (id: string) => Math.min(2, (id === 'sita' ? progress.classArrivals : progress.talks[id]) ?? 0) as 0 | 1 | 2;
/** ok once the AI has answered, only then he can type his own words. */
export const ai = { ok: false };
let written: Record<string, Talk> = {}; // talks the AI wrote for this day
let writtenOn = 0;
let trees: Record<string, Talk> = {}; // the ones in use on this walk
const asked = new Set<string>();
/** Asks for the next three people in one call, long before he gets to them. About three calls a day. */
function writeAhead(): void {
  const line = [...game.ghosts].sort((a, b) => a.x - b.x);
  const from = line.findIndex((g) => g.x > game.player.x && !asked.has(g.strangerId));
  if (from < 0 || line[from].x - game.player.x > 30) return;
  const ids = line.slice(from, from + 3).map((g) => g.strangerId).filter((id) => !asked.has(id)), day = progress.day;
  ids.forEach((id) => asked.add(id));
  void getTalks({ day: Math.min(99, day), people: ids.map((id) => ({ id, meet: meetOf(id), you: progress.notes[id]?.you ?? '', cold: !!progress.notes[id]?.cold })) }).then((made) => {
    if (!made) return;
    ai.ok = true;
    if (writtenOn !== day) return;
    Object.assign(written, made);
    useWritten();
  });
}
/** New words only for people he cannot hear yet, never in front of his eyes. */
function useWritten(): void {
  if (game.phase !== 'title' && game.phase !== 'street' && game.phase !== 'stay') return;
  for (const g of game.ghosts) {
    const id = g.strangerId, who = strangers.find((s) => s.id === id);
    if (!written[id] || trees[id] || !who || g.mode === 'human' || g.mode === 'follow' || (game.phase !== 'title' && Math.abs(g.x - game.player.x) < 12)) continue;
    trees[id] = written[id];
    who.lines = written[id].lines;
  }
}
function openTalk(id: string): void {
  const tree = trees[id] ?? TALKS[id][meetOf(id)];
  Object.assign(talk, NEW_TALK, { id, tree, live: !!trees[id], order: mix() });
  view.player.speed = 0;
  keys.clear();
}
function happened(now: GameEvent[]): void {
  events.push(...now);
  now.forEach(emit);
  buzz(0, now);
}
const TWIST = 40; // above this fear he hears the wrong words
const LISTEN = 1.3; // seconds of holding still until the real ones come through
/** He holds still and listens: word by word the real sentence comes through. */
function listening(dt: number): void {
  talk.time += dt;
  if (!talk.twisted) return;
  talk.calm = Math.max(0, Math.min(1, talk.calm + (talk.hold || keys.has('Space') ? dt / LISTEN : -dt)));
  if (talk.calm < 1) return;
  talk.twisted = '';
  game.anxiety = Math.max(0, game.anxiety - 4);
  emit({ t: game.elapsed, type: 'breath', strangerId: talk.id!, good: true });
}
/** He said something. node is what follows, null ends the talk. */
function react(you: string, kind: number, line: string, node: TalkNode | null): void {
  const id = talk.id!, half = !!talk.twisted && kind !== 2, over = !node || kind === 2;
  const now = answer(game, kind, half);
  Object.assign(talk, { you, kind, half, line, node, over, round: talk.round + 1, twisted: !over && game.anxiety > TWIST ? node.heard : '', calm: 0, hold: false, order: mix(), time: 0, typed: '' });
  said[kind] += 1;
  (spoken[id] ??= []).push({ you, heard: line });
  progress.notes[id] = { you, cold: kind === 2 };
  happened(now);
}
export function say(pick: number): void {
  if (!talk.id || talk.over || talk.care || talk.time < 0.35) return;
  const kind = talk.order[pick], { node, tree } = talk;
  if (node) return react(node.replies[kind], kind, node.then[kind], null);
  const next = tree.next[kind];
  react(tree.replies[kind], kind, typeof next === 'string' ? next : next.said, typeof next === 'string' ? null : next);
}
/** Words he typed himself. Without an answer from the AI nothing comes out, and the three replies are still there. */
export function sayOwn(words: string): void {
  const text = words.replace(/\s+/g, ' ').trim().slice(0, TYPED), { id, round, node, tree } = talk;
  if (!id || talk.over || talk.typed === 'wait' || !text) return;
  if (needsCare(text)) { talk.care = true; talk.typed = ''; return; } // these words stay here
  talk.typed = 'wait';
  void getSay({ id, meet: meetOf(id), line: node ? node.said : tree.lines[3], text }).then((a) => {
    if (talk.id !== id || talk.round !== round || talk.over || talk.typed !== 'wait') return; // he went on without it
    if (!a) { talk.typed = 'none'; return; }
    talk.live = true;
    react(text, a.tone, a.said, node ? null : a);
  });
}
/** Closes a finished talk, or walks out of an open one. */
export function endTalk(): void {
  if (!talk.id || talk.time < 0.35) return;
  if (!talk.over) happened(leave(game));
  talk.id = null;
  acc = 0;
  prev = spots();
  keys.clear(); // the key that closed the talk must not start the next one
}

/** The class group on his phone. ask is the message in FEED he can still answer, or -1. */
export const phone = { messages: [] as ChatMessage[], ask: -1, open: false, unread: 0, typing: '', closed: false, answered: 0 };
export function togglePhone(): void { phone.open = !phone.open; if (phone.open) phone.unread = 0; }
let feedAt = 0;
let later: (ChatMessage & { t: number }) | null = null;
const post = (from: string, text: string) => { phone.messages.push({ from, text }); if (!phone.open) phone.unread += 1; };
/** Answering takes his mind off the street a little. */
export function text(pick: number): void {
  const note = FEED[phone.ask];
  if (!note?.options || !note.answers || !phone.open) return;
  phone.answered += 1;
  post('You', note.options[pick]);
  later = { from: note.from, text: note.answers[pick], t: 1.4 };
  phone.ask = -1;
  game.anxiety = Math.max(0, game.anxiety - 8);
}
function buzz(dt: number, now: GameEvent[]): void {
  if (later && (later.t -= dt) <= 0) { post(later.from, later.text); later = null; }
  phone.typing = later?.from ?? '';
  while (feedAt < FEED.length && game.player.x >= FEED[feedAt].x) {
    if (FEED[feedAt].last && later) { post(later.from, later.text); later = null; } // nobody writes after "phones away"
    post(FEED[feedAt].from, FEED[feedAt].text);
    if (phone.ask >= 0) { phone.ask = -1; game.anxiety = Math.min(99, game.anxiety + 4); } // left on read, and he knows it
    if (FEED[feedAt].options) phone.ask = feedAt;
    if (FEED[feedAt].last) phone.closed = true;
    feedAt += 1;
  }
  for (const e of phone.closed ? [] : now) {
    if (e.type !== 'revealed' && e.type !== 'fled') continue;
    const who = strangers.find((s) => s.id === e.strangerId);
    if (who) post(who.name, e.type === 'revealed' ? AFTER[who.id][meetOf(who.id)] : talk.id && talk.over ? AFTER_COLD : `I said "${who.lines[3]}" and he walked right around me`);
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

const corners = new Set<number>();
const SAVE = 'everyoneslooking:v1';
function saveProgress(): void {
  const met = game.ghosts.filter((g) => g.mode === 'human').map((g) => g.strangerId);
  const helped = game.therapistUsed;
  const nameOf = (id: string) => strangers.find((s) => s.id === id)?.name ?? '';
  const back = met.find((id) => progress.fledLastRun.includes(id));
  const x = game.player.x;
  replay.quiet = quiet({ outcome: game.outcome ?? 'home', met: met.map(nameOf), back: back && nameOf(back), helped, place: x < 40 ? 'lane' : x < 80 ? 'teaShop' : 'college' });
  progress.facesMet = [...new Set([...progress.facesMet, ...met])];
  for (const id of met) progress.talks[id] = (progress.talks[id] ?? 0) + 1;
  progress.fledLastRun = game.ghosts.filter((g) => g.mode === 'follow').map((g) => g.strangerId);
  if (game.outcome === 'class') progress.classArrivals += 1;
  replay.finale = game.outcome === 'class' && progress.classArrivals === 3;
  replay.fresh = [];
  replay.ending = endingOf({ outcome: game.outcome ?? 'home', met: met.length, arrivals: progress.classArrivals, x, said });
  discover(replay.ending);
  if (helped) discover('door');
  if (crowd.greeted.size >= 5) discover('strangers');
  if (phone.answered === FEED.filter((n) => n.options).length) discover('replies');
  if (corners.size === corner.left.length) discover('corners');
  if (back) discover('again');
  progress.last = game.outcome;
  if (helped && !progress.skills.includes('longerBreath')) progress.skills.push('longerBreath');
  progress.day += 1;
  try { localStorage.setItem(SAVE, JSON.stringify(progress)); } catch { /* private window: this day is not kept */ }
}
function loadProgress(): void {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Progress | null;
    if (p?.version === 1 && Array.isArray(p.facesMet) && Array.isArray(p.fledLastRun) && Array.isArray(p.skills)) {
      Object.assign(progress, p);
      if (!progress.talks || typeof progress.talks !== 'object') progress.talks = {};
      if (!progress.notes || typeof progress.notes !== 'object') progress.notes = {};
      for (const id of progress.facesMet) progress.talks[id] ||= 1; // saves from before talks were counted
    }
    const f = JSON.parse(localStorage.getItem(FOUND) ?? '[]') as string[];
    if (Array.isArray(f)) found.splice(0, found.length, ...f);
  } catch { /* unreadable save: start fresh */ }
}

export function startReplay(): void {
  replay.outcome = game.outcome ?? 'home';
  replay.met = game.ghosts.filter((g) => g.mode === 'human').length;
  replay.faces = progress.facesMet.length;
  replay.moments = pickMoments(frames, events, strangers);
  replay.chat = writeChat(events, strangers, replay.outcome);
  replay.index = 0;
  replay.midX = game.player.x;
  game.staying = null;
  fx.trauma = fx.kick = fx.freeze = 0;
  if (!replay.moments.length) return showResults();
  game.phase = 'replay';
  after = null;
  replay.mist = 1;
  half(true);
}
/** Mist comes before a change and clears after it, so the picture never jumps and never flashes. */
let after: (() => void) | null = null;
export const beat = (felt: boolean): void => { after = () => half(felt); };
export const nextMoment = (): void => { after = onward; };
/** Every moment plays twice: how it felt, with ghosts in the grey, then how it was, with people by daylight. */
function half(felt: boolean): void {
  replay.felt = felt;
  replay.time = 0;
  game.ghosts.forEach((g) => Object.assign(g, felt ? { mode: 'approach', clarity: 0, size: 1.15 } : { mode: 'human', clarity: 3, size: 1 }));
  pose(0);
}
export function showResults(): void {
  game.phase = 'results';
  game.anxiety = 0;
  game.player.running = false;
  view.player.speed = 0;
}
const FROM = 14; // the first frame shown, just before the two meet
/** Seconds for each half. The second one has more to read. */
export const BEAT = { felt: 2.8, real: 4.4 };
/** Puts everyone where the recording had them. Plays by frame, because the therapist makes the clock jump. */
function pose(dt: number): void {
  const m = replay.moments[replay.index], last = frames.length - 1;
  const start = frames.findIndex((x) => x.t >= m.from);
  const f = Math.min(last, start + Math.min(CLIP, FROM + replay.time * 10));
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
  game.anxiety = replay.felt ? 80 : m.reason === 'revealed' ? 20 : 60; // his face still shows the fear
}
function playReplay(dt: number): void {
  replay.time += dt;
  pose(dt);
  if (after) {
    replay.mist = Math.min(1, replay.mist + dt / 0.4);
    if (replay.mist < 1) return;
    const go = after;
    after = null;
    return go();
  }
  replay.mist = Math.max(0, replay.mist - dt / 0.9);
  if (replay.time > (replay.felt ? BEAT.felt : BEAT.real)) nextMoment();
}
function onward(): void {
  if (replay.felt) return half(false);
  if (replay.index + 1 >= replay.moments.length) return showResults();
  replay.index += 1;
  half(true);
}

const STEP = 1 / 60;
const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
const keys = new Set<string>();
let acc = 0;
let tapped = false; // a quick tap of Space between two frames still counts

declare global {
  interface Window {
    __game?: { state: GameState; advance: (ms: number) => void; restart: () => void; progress: Progress };
  }
}

/** The thumb on a phone, read together with the keys. x and z go from -1 to 1. */
export const touch = { x: 0, z: 0, run: false };
/** The same as one press of Space or E on the street. */
export function knock(): void { tapped = true; }
export function sayHi(): void { if (!game.staying && greet(HELLOS)) game.anxiety = Math.max(0, game.anxiety - 3); }

function readInput(): GameInput {
  const held = (a: string, b: string) => keys.has(a) || keys.has(b);
  return {
    moveX: (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0) + touch.x,
    moveZ: (held('KeyS', 'ArrowDown') ? 1 : 0) - (held('KeyW', 'ArrowUp') ? 1 : 0) + touch.z,
    run: held('ShiftLeft', 'ShiftRight') || touch.run,
    action: keys.has('Space') || tapped,
  };
}

export function tick(dt: number): void {
  if (pause.on) return;
  dt = Math.min(dt, 0.1);
  fx.trauma = Math.max(0, fx.trauma - dt * 1.4);
  fx.kick *= Math.exp(-6 * dt);
  if (fx.freeze > 0) { fx.freeze -= dt; return; }
  if (game.phase === 'title' || game.phase === 'results') return;
  if (game.phase === 'replay') return playReplay(dt);
  if (game.phase === 'ended' && (endT += dt) > END_HOLD) return startReplay();
  if (talk.id) return listening(dt);
  acc += dt;
  while (acc >= STEP) {
    prev = spots();
    const live = game.phase !== 'ended';
    const now = step(game, readInput(), STEP);
    tapped = false;
    const over = live && (game.phase as string) === 'ended';
    if (live && ((sinceFrame += STEP) >= 0.0999 || over)) { sinceFrame = 0; record(); }
    events.push(...now);
    now.forEach(emit);
    if (over) saveProgress();
    acc -= STEP;
    buzz(STEP, now);
    writeAhead();
    if (game.staying) { openTalk(game.staying.strangerId); acc = 0; prev = spots(); }
  }
  if (corner.at >= 0) corners.add(corner.at);
  crowdTick(dt, game.player);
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
  for (const s of strangers) s.lines = TALKS[s.id][meetOf(s.id)].lines;
  trees = {};
  Object.assign(game, createRun({ seed: Math.floor(Math.random() * 1e9), mode: game.mode, strangers, progress, thought: door.thought }));
  frames = [];
  events = [];
  pause.on = false;
  talk.id = null;
  Object.assign(phone, { messages: [], ask: -1, open: false, unread: 0, typing: '', closed: false, answered: 0 });
  crowdReset();
  corners.clear();
  said = [0, 0, 0];
  for (const id of Object.keys(spoken)) delete spoken[id];
  feedAt = 0;
  later = null;
  if (writtenOn !== progress.day) { writtenOn = progress.day; written = {}; asked.clear(); }
  useWritten();
  sinceFrame = endT = 0;
  acc = 0;
  prev = spots();
  fx.trauma = 0;
  fx.kick = 0;
  fx.freeze = 0;
  blend(1, 0);
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.target instanceof HTMLInputElement && e.target.type === 'text') return; // he is typing
  if (game.phase === 'title' && door.intro >= 0 && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); if (!e.repeat) nextIntro(); return; }
  if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof HTMLButtonElement) return; // the button answers
  if (PREVENT.has(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  const go = e.code === 'Enter' || e.code === 'Space';
  const pick = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code.replace('Numpad', 'Digit'));
  if (pause.on) {
    if (e.code === 'Escape' && door.page) door.page = '';
    else if (e.code === 'Escape' || (go && !door.page)) { pause.on = false; keys.clear(); }
  } else if (game.phase === 'title') {
    if (e.code === 'Escape') { door.page = ''; door.open = false; door.intro = -1; }
    else if (door.open) { if (pick >= 0) restart(pick); }
    else if (door.intro >= 0) { if (go) nextIntro(); }
    else if (go && !door.page) begin();
  } else if (talk.id) {
    if (e.code === 'Escape') endTalk();
    else if (!talk.over) { if (pick >= 0) say(pick); else if (/^(Digit|Numpad)4$/.test(e.code) && ai.ok) { e.preventDefault(); talk.typed = 'open'; } }
    else if (go) endTalk();
  } else if (game.phase === 'results') {
    if (go) nextMorning();
    else if (e.code === 'KeyR') restart();
    else if (e.code === 'Escape') toMenu();
  } else if (game.phase === 'replay') {
    if (go) nextMoment();
    else if (e.code === 'Escape') showResults();
    else if (e.code === 'KeyR') restart();
  } else if (game.phase === 'ended') {
    if (e.code === 'KeyR') restart();
    else if (go && endT > 0.8) startReplay();
  } else if (e.code === 'Escape') { pause.on = true; door.page = ''; keys.clear(); }
  else if (e.code === 'Space') knock();
  else if (e.code === 'Tab' || e.code === 'KeyP') togglePhone();
  else if (e.code === 'KeyE') sayHi();
  else if (pick >= 0) text(pick);
}

/** Settings, erase everything: back to the first morning. */
export function forget(): void {
  try { localStorage.removeItem(SAVE); localStorage.removeItem(FOUND); } catch { /* private window */ }
  Object.assign(progress, { facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1, last: null, talks: {}, notes: {} });
  written = {};
  asked.clear();
  found.length = 0;
  newDay();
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
