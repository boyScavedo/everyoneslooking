import { DOOR, GATE_HALF, GATE_X, HALF, pushOut } from './map.ts';
import type { BreathCycle, GameEvent, GameInput, GameState, Ghost, Mode, Outcome, Progress, Skill, Stranger } from '../../shared/types';

const GHOST_X = [12, 24, 36, 50, 68, 82, 98, 117];
const GATE = 7;
const WALK = 2.6;
const RUN = 5.2;
const FOLLOW = 2.9;
const APPROACH = 2;
const DRIFT = 0.3;
const STOP = 1.4;
const NEAR = 5;
const SEE = 10;
const FAR = 7;
const STAY_REACH = 2.2;
const SPACE = 1.3;
const BODY = 0.35;
const WINDOW = 0.35; // seconds around the full ring that count as a good breath

interface Hidden {
  exhausted: boolean; // breath hit 0: no running until 20
  prevAction: boolean;
  close: Set<string>; // ghosts that came within 5 m
  full: number; // seconds held at full progress
  started: boolean; // first breath in has begun
  vx: number; // velocity, eased toward the wanted one
  vz: number;
  leave: number; // seconds moving away without a break while staying
  rude: Set<string>; // ids of rude strangers, set by createRun
  window: number;
  drain: number; // breath per second while running
  see: number;
  skills: Skill[];
}

// One run at a time: reset by createRun.
let h: Hidden = { exhausted: false, prevAction: false, close: new Set(), full: 0, started: false, vx: 0, vz: 0, leave: 0, rude: new Set(), window: WINDOW, drain: 20, see: SEE, skills: [] };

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
  h = {
    exhausted: false,
    prevAction: false,
    close: new Set(),
    full: 0,
    started: false,
    vx: 0,
    vz: 0,
    leave: 0,
    rude: new Set(opts.strangers.filter((s) => s.kind === 'rude').map((s) => s.id)),
    window: WINDOW + (progress.skills.includes('longerBreath') ? 0.15 : 0) + (thought === 1 ? -0.1 : thought === 2 ? 0.15 : 0),
    drain: thought === 0 ? 14 : 20,
    see: thought === 1 ? 7.5 : SEE,
    skills: progress.skills,
  };
  const ghosts: Ghost[] = GHOST_X.map((x, i): Ghost => {
    const { id } = opts.strangers[i];
    const ran = progress.fledLastRun.includes(id);
    // Someone he has met is a smaller ghost, and the first part of the sentence is already true.
    const known = i !== GATE && !ran && progress.facesMet.includes(id);
    return {
      strangerId: id,
      x,
      z: i === GATE ? 0 : rand() * 9 - 4.5,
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

function fleeGhost(state: GameState, g: Ghost, events: GameEvent[]): void {
  bump(state, -15);
  g.size = Math.min(2, g.size + 0.35);
  const gate = state.ghosts[GATE];
  if (gate.strangerId !== g.strangerId) gate.size = Math.min(2, gate.size + 0.25);
  g.mode = 'follow';
  if (state.staying?.strangerId === g.strangerId) {
    state.staying = null;
    state.phase = 'street';
  }
  h.close.delete(g.strangerId);
  events.push({ t: state.elapsed, type: 'fled', strangerId: g.strangerId });
}

function resolve(state: GameState, g: Ghost, cyc: BreathCycle, good: boolean, events: GameEvent[]): void {
  if (good) {
    g.clarity = Math.min(3, g.clarity + 1) as Ghost['clarity'];
    cyc.good += 1;
    bump(state, 4 * g.size);
  } else {
    bump(state, 12 * g.size);
  }
  events.push({ t: state.elapsed, type: 'breath', strangerId: g.strangerId, good });
  h.started = false;
  h.full = 0;
  if (cyc.good >= 3) {
    g.mode = 'human';
    g.clarity = 3;
    bump(state, h.rude.has(g.strangerId) ? -10 : -25);
    state.staying = null;
    state.phase = 'street';
    events.push({ t: state.elapsed, type: 'revealed', strangerId: g.strangerId });
    return;
  }
  cyc.step = 'out';
}

function moveToward(g: Ghost, tx: number, tz: number, speed: number, dt: number, stop: number): void {
  const dx = tx - g.x;
  const dz = tz - g.z;
  const d = Math.hypot(dx, dz);
  g.heading = Math.atan2(dx, dz);
  if (d <= stop) return;
  const s = Math.min(speed * dt, d - stop);
  g.x += (dx / d) * s;
  g.z += (dz / d) * s;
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

  // Moving while staying without a break = flee, after 0.3 s.
  if (state.staying && moving && !input.action) {
    h.leave += dt;
    if (h.leave >= 0.3) {
      const id = state.staying.strangerId;
      const g = state.ghosts.find((x) => x.strangerId === id);
      if (g) fleeGhost(state, g, events);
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
  const offX = p.x - hitX, offZ = p.z - hitZ, off = Math.hypot(offX, offZ);
  if (off > 1e-9 && moving && !still) {
    // Walking into something round leads him around it, at 70 % speed or more, so he never sticks to it.
    let tx = -offZ / off, tz = offX / off;
    let along = h.vx * tx + h.vz * tz;
    if (Math.abs(along) < 0.05 ? tx * 0.5 - tz * Math.sign(p.z) < 0 : along < 0) { tx = -tx; tz = -tz; along = -along; }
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
      if (skill) h.window += 0.15;
      bump(state, -40);
      state.breath = 100;
      state.elapsed += 15;
      state.therapistUsed = true;
      events.push({ t: state.elapsed, type: 'therapist', skill });
    } else if (best && state.breath >= 30) {
      best.mode = 'stay';
      state.staying = { strangerId: best.strangerId, cycle: { step: 'in', progress: 0, good: Math.min(2, best.clarity) } };
      state.phase = 'stay';
      h.full = 0;
      h.started = false;
    }
  }

  // Breath cycle.
  const st = state.staying;
  if (st) {
    const g = state.ghosts.find((x) => x.strangerId === st.strangerId);
    const cyc = st.cycle;
    if (g && cyc.step === 'in') {
      if (input.action) {
        h.started = true;
        cyc.progress = Math.min(1, cyc.progress + dt / 2);
        if (cyc.progress >= 1) h.full += dt;
        if (h.full > h.window) resolve(state, g, cyc, false, events);
      } else if (h.started) {
        if (cyc.progress < 0.15) {
          // A tap: no breath, no anxiety.
          cyc.progress = 0;
          h.started = false;
          h.full = 0;
        } else {
          resolve(state, g, cyc, cyc.progress >= 1 - h.window / 2 - 1e-9 && h.full <= h.window, events);
        }
      }
    } else if (g) {
      cyc.progress = Math.max(0, cyc.progress - dt / 2);
      if (cyc.progress === 0) cyc.step = 'in';
    }
  }

  // Ghosts.
  let anyNear = false;
  for (let i = 0; i < state.ghosts.length; i++) {
    const g = state.ghosts[i];
    if (g.mode === 'human') continue;
    const d = Math.hypot(g.x - p.x, g.z - p.z);
    if (d < NEAR) {
      h.close.add(g.strangerId);
      anyNear = true;
      // The ghost being faced adds no nearness anxiety.
      if (state.staying?.strangerId !== g.strangerId) bump(state, 6 * g.size * ((NEAR - d) / NEAR) * dt);
    }
    if (d > FAR && running && h.close.has(g.strangerId) && g.mode !== 'follow') fleeGhost(state, g, events);
    if (g.mode === 'follow') {
      moveToward(g, p.x, p.z, FOLLOW, dt, STOP);
    } else if (state.staying?.strangerId === g.strangerId) {
      g.mode = 'stay';
    } else if (d < h.see) {
      g.mode = 'approach';
      moveToward(g, p.x, p.z, APPROACH, dt, STOP);
    } else {
      g.mode = 'drift';
      if (i === GATE) continue; // she waits at the gate
      g.heading += Math.sin(state.elapsed + i) * 0.5 * dt;
      g.x += Math.sin(g.heading) * DRIFT * dt;
      g.z += Math.cos(g.heading) * DRIFT * dt;
    }
    pushOut(g, BODY);
    g.x = clamp(g.x, 0, 120);
    g.z = clamp(g.z, -HALF, HALF);
  }
  if (!anyNear) bump(state, -1.5 * dt);

  // Ghosts keep SPACE apart. The one being faced stays where it is.
  for (let i = 0; i < state.ghosts.length; i++) {
    for (let j = i + 1; j < state.ghosts.length; j++) {
      const a = state.ghosts[i];
      const b = state.ghosts[j];
      if (a.mode === 'human' || b.mode === 'human') continue;
      let dx = b.x - a.x;
      let dz = b.z - a.z;
      let d = Math.hypot(dx, dz);
      if (d >= SPACE) continue;
      if (d < 1e-6) {
        dx = 1;
        dz = 0;
        d = 1;
      }
      const push = SPACE - d;
      const nx = dx / d;
      const nz = dz / d;
      const faced = state.staying?.strangerId;
      const wa = a.strangerId === faced ? 0 : b.strangerId === faced ? 1 : 0.5;
      const wb = 1 - wa;
      a.x = clamp(a.x - nx * push * wa, 0, 120);
      a.z = clamp(a.z - nz * push * wa, -HALF, HALF);
      b.x = clamp(b.x + nx * push * wb, 0, 120);
      b.z = clamp(b.z + nz * push * wb, -HALF, HALF);
    }
  }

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
