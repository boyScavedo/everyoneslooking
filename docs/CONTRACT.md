# Contract

This file holds the shared types and the function signatures that the three roles rely on. The code of these types lives in `src/shared/types.ts`, which is created by task R1-1. This file must match that code exactly.

```ts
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
```

## What the types mean

- `Phase`: the screen or state the game is in. The moves between them are drawn in [GAME.md](GAME.md).
- `Mode`: `story` is the long run-by-run story. `daily` is the one street per UTC date.
- `Place`: where a stranger stands: `lane`, `teaShop` or `college`.
- `Outcome`: how a run ends: `class`, `home` or `late`.
- `GhostMode`: the state of a ghost. See the ghost table in GAME.md.
- `Skill`: a lasting skill taught by the therapist.
- `Stranger`: one of the 24 regulars. `lines` are four lines that turn from a fear reading into the true sentence. `kind` is `kind`, `rude` or `judge`.
- `Ghost`: one stranger on the street during a run. `clarity` counts the true parts of the sentence, from 0 to 3.
- `BreathCycle`: the in and out phases of the breathing window, with the number of good breaths so far.
- `GameState`: everything one run needs. `step` changes it in place.
- `GameInput`: what the player pressed this tick.
- `GameEvent`: something that happened in a step. It has a time `t`.
- `ReplayFrame` and `ReplayMoment`: the 10-per-second recording, and the 5-second moments chosen from it.
- `Progress`: the save data kept in localStorage.
- `ChatMessage`: one line of the witnesses' group chat.
- `StrangersRequest`: the body of POST /api/strangers. `day` is the story day, `strangerIds` are the 8 known ids and `fledIds` are the ids that fled.
- `ChatRequest`: the body of POST /api/chat. `outcome` is how the run ended and `moments` holds up to 6 moments that the chat reacts to.

## Function signatures

| Owner | Signature |
|---|---|
| game | `step(state: GameState, input: GameInput, dt: number): GameEvent[]` changes `state` in place |
| game | `createRun(options: { seed: number; mode: Mode; strangers: Stranger[]; progress: Progress; thought?: number }): GameState`. `thought` is the inner voice picked at the door: an index into `THOUGHTS` in `src/content/story.ts` |
| game | `pickMoments(frames: ReplayFrame[], events: GameEvent[], strangers: Stranger[]): ReplayMoment[]` |
| ai | `getStrangers(request: StrangersRequest): Promise<Stranger[]>` never rejects. It falls back to saved lines. |
| ai | `getGroupChat(request: ChatRequest): Promise<ChatMessage[]>` never rejects |

The two `ai` functions are not built yet. `writeChat` in `src/game/replay/replay.ts` fills the group chat with saved lines until then.

`StrangersRequest` and `ChatRequest` are the request shapes of the two AI routes. They are described in [AI.md](AI.md).

## How a change is agreed

1. Open a pull request that changes `src/shared/types.ts` and this file in the same commit.
2. Write the reason in the pull request. Name the other roles who depend on the change.
3. All three roles must say yes. This is the rule for `src/shared/` in [ARCHITECTURE.md](ARCHITECTURE.md).
4. Role 1 merges once all three have approved.
5. Update the code and this file together. Never change one without the other.
