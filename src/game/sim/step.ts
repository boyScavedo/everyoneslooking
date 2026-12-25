import { DOOR, GATE_HALF, GATE_X, HALF, QUIET, pushOut } from './map.ts';
import type { GameEvent, GameInput, GameState, Ghost, Mode, Outcome, Progress, Skill, Stranger } from '../../shared/types';

const GHOST_X = [12, 24, 36, 50, 68, 82, 98, 117];
const GATE = 7;
const WALK = 2.6;
const RUN = 5.2;
const SIDESTEP = 1.2; // how fast someone steps into his path
const PASSED = 0.9; // metres behind him that count as avoided
const AVOID_COST = 12;
const ASIDE = 2.4; // a person he talked to clears the middle of the way
const NEAR = 5;
const SEE = 10;
const STAY_REACH = 2.2;
const BODY = 0.35;
const BLOCK = 1.15; // nobody walks through the person in his path
const REPLY_TIME = [7, 3, 3]; // seconds of the morning: the truth takes longer to say than a joke

const CALM = 40; // anxiety one quiet corner can take away
/** at is the quiet corner he stands in, or -1. left is what each one can still take away. */
export const corner = { at: -1, left: QUIET.map(() => CALM) };

interface Hidden {
  exhausted: boolean; // breath hit 0: no running until 20
  prevAction: boolean;
  vx: number; // velocity, eased toward the wanted one
  vz: number;
  side: number; // which way he last went around something, and when
  sideAt: number;
  leave: number; // seconds moving away without a break while staying
  rude: Set<string>; // ids of rude strangers, set by createRun
  honest: number; // anxiety an honest reply takes away
  drain: number; // breath per second while running
  see: number;
  skills: Skill[];
}

// One run at a time: reset by createRun.
let h: Hidden = { exhausted: false, prevAction: false, vx: 0, vz: 0, side: 0, sideAt: -1, leave: 0, rude: new Set(), honest: 6, drain: 20, see: SEE, skills: [] };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Anxiety changes always stay within 0 to 100.
function bump(state: GameState, v: number): void {
  state.anxiety = clamp(state.anxiety + v, 0, 100);
}

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** thought is the inner voice he left home with: an index into THOUGHTS in src/content/story.ts. */
export function createRun(opts: { seed: number; mode: Mode; strangers: Stranger[]; progress: Progress; thought?: number }): GameState {
  const rand = mulberry32(opts.seed);
  const { progress, thought } = opts;
  corner.at = -1;
  corner.left = QUIET.map(() => CALM);
  h = {
    exhausted: false,
    prevAction: false,
    vx: 0,
    vz: 0,
    side: 0,
    sideAt: -1,
    leave: 0,
    rude: new Set(opts.strangers.filter((s) => s.kind === 'rude').map((s) => s.id)),
    honest: thought === 1 ? 4 : thought === 2 ? 9 : 6,
    drain: (thought === 0 ? 14 : 20) * (progress.skills.includes('longerBreath') ? 0.7 : 1),
    see: thought === 1 ? 7.5 : SEE,
    skills: progress.skills,
  };
  // The first day is always the same. Later people of one place swap spots, so no two mornings look alike.
  const xs = [...GHOST_X];
  if (progress.day > 1) for (const spots of [[0, 1, 2], [3, 4], [5, 6]]) {
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [xs[spots[i]], xs[spots[j]]] = [xs[spots[j]], xs[spots[i]]];
    }
    for (const i of spots) xs[i] += rand() * 6 - 3;
  }
  const ghosts: Ghost[] = xs.map((x, i): Ghost => {
    const { id } = opts.strangers[i];
    const ran = progress.fledLastRun.includes(id);
    // Someone he has met is a smaller ghost, and the first part of the sentence is already true.
    const known = i !== GATE && !ran && progress.facesMet.includes(id);
    return {
      strangerId: id,
      x,
      z: i === GATE ? 0 : rand() * 3 - 1.5,
      heading: rand() * Math.PI * 2,
      size: ran ? 1.35 : known ? 0.85 : 1,
      mode: 'drift',
      clarity: known ? 1 : 0,
    };
  });
  ghosts.forEach((g) => pushOut(g, BODY));
  return {
    phase: 'title',
    mode: opts.mode,
    seed: opts.seed,
    elapsed: 0,
    player: { x: 2, z: 0, heading: 0, running: false },
    anxiety: thought === 0 ? 20 : thought === 2 ? 10 : 0,
    breath: 100,
    ghosts,
    staying: null,
    therapistUsed: false,
    outcome: null,
  };
}

/** He got around someone, or walked out of a talk. They stay where they are, but it grows in his head. */
function avoid(state: GameState, g: Ghost, events: GameEvent[]): void {
  bump(state, AVOID_COST);
  g.size = Math.min(2, g.size + 0.35);
  const gate = state.ghosts[GATE];
  if (gate.strangerId !== g.strangerId) gate.size = Math.min(2, gate.size + 0.25);
  g.mode = 'follow';
  if (state.staying?.strangerId === g.strangerId) {
    state.staying = null;
    state.phase = 'street';
  }
  events.push({ t: state.elapsed, type: 'fled', strangerId: g.strangerId });
}

/**
 * He says something: 0 honest, 1 light, 2 pushes the person away. Honest calms him most and takes longest.
 * Two replies finish a talk. Pushing away ends it at once and costs more than walking around, only Sita stays at her gate.
 * unheard means he answered his fear and not the person: it helps half as much.
 */
export function answer(state: GameState, kind: number, unheard = false): GameEvent[] {
  const st = state.staying, g = state.ghosts.find((x) => x.strangerId === st?.strangerId);
  if (!st || !g) return [];
  const bad = kind === 2, gate = g === state.ghosts[GATE];
  st.cycle.good += 1;
  state.elapsed += REPLY_TIME[kind];
  const events: GameEvent[] = [{ t: state.elapsed, type: 'breath', strangerId: g.strangerId, good: !bad }];
  if (bad) {
    bump(state, 12 * g.size - 8);
    if (!gate) { avoid(state, g, events); return events; }
  } else {
    bump(state, -[h.honest, 3][kind] * (unheard ? 0.5 : 1));
    g.clarity = Math.min(3, g.clarity + 1) as Ghost['clarity'];
    if (st.cycle.good < 2) return events;
    bump(state, h.rude.has(g.strangerId) ? -3 : -6);
  }
  g.mode = 'human';
  g.clarity = 3;
  state.staying = null;
  state.phase = 'street';
  events.push({ t: state.elapsed, type: 'revealed', strangerId: g.strangerId });
  return events;
}
/** He walks out in the middle of a talk. */
export function leave(state: GameState): GameEvent[] {
  const events: GameEvent[] = [], g = state.ghosts.find((x) => x.strangerId === state.staying?.strangerId);
  if (g) avoid(state, g, events);
  return events;
}

export function step(state: GameState, input: GameInput, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (state.phase === 'title' || state.phase === 'ended') return events;
  state.elapsed += dt;
  const p = state.player;
  const len = Math.hypot(input.moveX, input.moveZ);
  const scale = len > 1 ? 1 / len : 1;
  const mx = input.moveX * scale;
  const mz = input.moveZ * scale;
  const moving = len > 0;
  const rising = input.action && !h.prevAction;
  h.prevAction = input.action;

  // Moving while staying without a break = walking out, after 0.3 s.
  if (state.staying && moving && !input.action) {
    h.leave += dt;
    if (h.leave >= 0.3) {
      const id = state.staying.strangerId;
      const g = state.ghosts.find((x) => x.strangerId === id);
      if (g) avoid(state, g, events);
    }
  } else {
    h.leave = 0;
  }

  // Movement and breath.
  const still = state.staying !== null;
  const running = input.run && moving && !still && !h.exhausted;
  const speed = running ? RUN : WALK;
  const wantX = still ? 0 : mx * speed;
  const wantZ = still ? 0 : mz * speed;
  const ease = 1 - Math.exp(-(moving ? 14 : 18) * dt);
  h.vx += (wantX - h.vx) * ease;
  h.vz += (wantZ - h.vz) * ease;
  p.x += h.vx * dt;
  p.z += h.vz * dt;
  if (!still && moving) p.heading = Math.atan2(mx, mz);
  p.running = running;
  state.breath = clamp(state.breath + (running ? -h.drain : 10) * dt, 0, 100);
  if (state.breath <= 0) h.exhausted = true;
  if (state.breath >= 20) h.exhausted = false;
  const gate = state.ghosts[GATE];
  const hitX = p.x, hitZ = p.z;
  pushOut(p, BODY);
  for (const g of still ? [] : state.ghosts) {
    if (g.mode === 'human' || g.mode === 'follow') continue;
    const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
    if (d >= BLOCK || d < 1e-6) continue;
    p.x = g.x + (dx / d) * BLOCK;
    p.z = g.z + (dz / d) * BLOCK;
  }
  const offX = p.x - hitX, offZ = p.z - hitZ, off = Math.hypot(offX, offZ);
  if (off > 1e-9 && moving && !still) {
    // Walking into something round leads him around it, at 70 % speed or more, so he never sticks to it.
    let tx = -offZ / off, tz = offX / off;
    let along = h.vx * tx + h.vz * tz;
    // Head-on there is no better side, so he keeps the one he chose, or he would sway in front of a person for ever.
    const kept = state.elapsed - h.sideAt < 0.3 ? h.side : 0;
    let turn = 1;
    if (Math.abs(along) < 0.05 ? (kept ? kept < 0 : tx * 0.5 - tz * Math.sign(p.z) < 0) : along < 0) { turn = -1; tx = -tx; tz = -tz; along = -along; }
    h.side = turn;
    h.sideAt = state.elapsed;
    const more = Math.max(0, 0.7 * speed - along) * dt;
    p.x += tx * more;
    p.z += tz * more;
  }
  p.z = clamp(p.z, -HALF, HALF);
  // The college wall has one opening, and Sita stands in it.
  const open = gate.mode === 'human' && Math.abs(p.z) <= GATE_HALF;
  p.x = clamp(p.x, 0, open ? 120 : 116);

  // Start staying on a rising action press near a ghost. With no ghost in reach, the therapist spot.
  if (!state.staying && rising) {
    let best: Ghost | null = null;
    let bestD = STAY_REACH;
    for (const g of state.ghosts) {
      if (g.mode === 'human') continue;
      const d = Math.hypot(g.x - p.x, g.z - p.z);
      if (d <= bestD) {
        best = g;
        bestD = d;
      }
    }
    if (!best && !state.therapistUsed && Math.abs(p.x - DOOR.x) < 1.8 && p.z < DOOR.z + 2) {
      const skill = h.skills.includes('longerBreath') ? null : 'longerBreath';
      if (skill) h.drain *= 0.7;
      bump(state, -40);
      state.breath = 100;
      state.elapsed += 15;
      state.therapistUsed = true;
      events.push({ t: state.elapsed, type: 'therapist', skill });
    } else if (best) {
      best.mode = 'stay';
      state.staying = { strangerId: best.strangerId, cycle: { step: 'in', progress: 0, good: 0 } };
      state.phase = 'stay';
    }
  }

  // The people of the story. Nobody chases: each one waits at their place and steps into his path.
  let anyNear = false;
  for (let i = 0; i < state.ghosts.length; i++) {
    const g = state.ghosts[i];
    const reach = i === GATE ? 1.5 : ASIDE;
    if (g.mode === 'human') {
      if (Math.abs(g.z) < reach) g.z = clamp(g.z + (g.z >= p.z ? SIDESTEP : -SIDESTEP) * dt, -reach, reach);
      pushOut(g, BODY);
      continue;
    }
    if (g.mode === 'follow') continue; // he avoided them, and they went on with their day
    const faced = state.staying?.strangerId === g.strangerId;
    const d = Math.hypot(g.x - p.x, g.z - p.z);
    if (d < NEAR) {
      anyNear = true;
      // The one being faced adds no nearness anxiety.
      if (!faced) bump(state, 6 * g.size * ((NEAR - d) / NEAR) * dt);
    }
    if (faced) continue;
    if (i !== GATE && p.x > g.x + PASSED) {
      avoid(state, g, events);
      continue;
    }
    g.mode = d < h.see ? 'approach' : 'drift';
    if (g.mode === 'drift') continue;
    g.heading = Math.atan2(p.x - g.x, p.z - g.z);
    const side = i === GATE ? reach : HALF;
    g.z += clamp(clamp(p.z, -side, side) - g.z, -SIDESTEP * dt, SIDESTEP * dt);
    pushOut(g, BODY);
  }
  corner.at = QUIET.findIndex((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r);
  if (corner.at >= 0 && corner.left[corner.at] > 0) {
    const ease = Math.min(state.anxiety, 9 * dt, corner.left[corner.at]);
    corner.left[corner.at] -= ease;
    bump(state, -ease);
  } else if (p.x > 6) {
    // The closer to class, the harder each step gets. Standing still on the street does not help, only a quiet corner does.
    if (moving && !state.staying) bump(state, (0.6 + 3.4 * (p.x / GATE_X)) * (1 - 0.1 * state.ghosts.filter((g) => g.mode === 'human').length) * dt); // everybody who knows him makes the street easier
  } else if (!anyNear) bump(state, -1.5 * dt);

  // Outcomes.
  state.anxiety = clamp(state.anxiety, 0, 100);
  let outcome: Outcome | null = null;
  if (state.anxiety >= 100) outcome = 'home';
  else if (state.elapsed >= 180) outcome = 'late';
  else if (p.x >= GATE_X && gate.mode === 'human') outcome = 'class';
  if (outcome) {
    state.phase = 'ended';
    state.outcome = outcome;
    events.push({ t: state.elapsed, type: 'ended', outcome });
  }
  return events;
}
