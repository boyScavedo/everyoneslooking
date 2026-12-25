export type Phase = 'title' | 'street' | 'stay' | 'therapist' | 'ended' | 'replay' | 'results';
export type Mode = 'story' | 'daily';
export type Place = 'lane' | 'teaShop' | 'college';
export type Outcome = 'class' | 'home' | 'late';
export type GhostMode = 'drift' | 'approach' | 'stay' | 'follow' | 'human';
export type Skill = 'longerBreath' | 'steadyHeart' | 'clearEars';

/** lines[0] is what fear hears, lines[3] is what was really said. */
export interface Stranger {
  id: string;
  name: string;
  place: Place;
  modelId: string;
  kind: 'kind' | 'rude' | 'judge';
  lines: [string, string, string, string];
}

type Three = [string, string, string];
/** What the person says back, how fear hears it, and the last pair of lines. */
export interface TalkNode {
  said: string;
  heard: string;
  replies: Three;
  then: Three;
}
/** Two choices deep. In every list 0 is honest, 1 is light, 2 pushes the person away. next[2] ends the talk at once. */
export interface Talk {
  lines: Stranger['lines'];
  topic: string;
  replies: Three;
  next: [TalkNode, TalkNode, string];
}

export interface Ghost {
  strangerId: string;
  x: number;
  z: number;
  heading: number;
  size: number;
  mode: GhostMode;
  clarity: 0 | 1 | 2 | 3;
}

export interface BreathCycle {
  step: 'in' | 'out';
  progress: number; // 0 to 1
  good: number; // good breaths so far
}

export interface GameState {
  phase: Phase;
  mode: Mode;
  seed: number;
  elapsed: number; // seconds of the 180
  player: { x: number; z: number; heading: number; running: boolean };
  anxiety: number; // 0 to 100
  breath: number; // 0 to 100
  ghosts: Ghost[];
  staying: { strangerId: string; cycle: BreathCycle } | null;
  therapistUsed: boolean;
  outcome: Outcome | null;
}

export interface GameInput {
  moveX: number; // -1 to 1
  moveZ: number; // -1 to 1
  run: boolean;
  action: boolean; // Space held
}

export type GameEvent = { t: number } & (
  | { type: 'fled'; strangerId: string }
  | { type: 'breath'; strangerId: string; good: boolean }
  | { type: 'revealed'; strangerId: string }
  | { type: 'therapist'; skill: Skill | null }
  | { type: 'ended'; outcome: Outcome }
);

export interface ReplayFrame {
  t: number;
  player: { x: number; z: number; heading: number; running: boolean };
  ghosts: { strangerId: string; x: number; z: number; heading: number }[];
}

export interface ReplayMoment {
  from: number;
  to: number;
  reason: 'home' | 'fled' | 'revealed';
  strangerId: string | null;
}

export interface Progress {
  version: 1;
  facesMet: string[];
  fledLastRun: string[];
  skills: Skill[];
  classArrivals: number;
  day: number;
}

export interface ChatMessage {
  from: string;
  text: string;
}

export interface StrangersRequest {
  day: number; // 1 to 99
  strangerIds: string[]; // 8 known ids
  fledIds: string[];
}

export interface ChatRequest {
  outcome: Outcome;
  moments: { type: 'fled' | 'revealed' | 'therapist'; strangerId: string | null; second: number }[]; // up to 6
}
