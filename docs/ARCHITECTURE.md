# Architecture

This file explains how the code is laid out and who owns each part. The types are in [CONTRACT.md](CONTRACT.md). The rules of the game are in [GAME.md](GAME.md).

## Stack

| Tool | Version |
|---|---|
| Next.js (App Router) | 16.5.3 |
| React | 19.3.1 |
| TypeScript | strict mode |
| three | 0.188.0 |
| @react-three/fiber | 9.8.2 |
| @react-three/drei | 10.7.9 |
| zustand | 5.1.1 |
| zod | 4.6.7 |
| vitest | 5.1.2 |
| pnpm | package manager |
| Node.js | 20.9 or newer |

Versions were checked on npm on 2026-12-22. Pin exact versions. Fiber 9.8 needs React below 19.4, so do not upgrade React.

Other choices:

- No database. Progress is saved in localStorage under the key `everyoneslooking:v1`.
- Hosting on Vercel. Production builds come from `main`, preview builds from `dev`.
- No physics engine. Each body is a circle, clamped to the street and to simple boxes.

## Data flow

```mermaid
flowchart LR
  input[Keyboard input] --> sim[src/game/sim step at 60 Hz]
  sim --> store[zustand store, slow values]
  sim --> refs[Refs for per-frame values]
  refs --> world[src/world, read in useFrame]
  store --> ui[src/ui, HUD at 10 Hz]
  sim --> rec[Recording at 10 samples per second]
  rec --> replay[pickMoments and replay look]
  store --> api[src/ai client]
  api --> routes[app/api routes]
  routes --> content[Saved lines in src/content]
```

## Simulation

- The simulation is plain TypeScript in `src/game/sim`. It has one function, `step(state, input, dt)`, which runs at a fixed 60 Hz.
- It does not import React or three.
- All randomness comes from one seeded generator. The same seed and the same inputs give the same run. Tests, Daily and the replay depend on this.

## Store rule

- Per-frame values are read through refs inside `useFrame`.
- The zustand store is for slow values only: the phase, and the HUD values, which update at 10 Hz.
- Never call `setState` every frame.
- Canvas is a client component loaded without server rendering.

## Folder tree

```text
app/
  api/                 AI routes (role 3)
  layout.tsx           (role 1)
  page.tsx             (role 1)
src/
  game/
    sim/               simulation, fixed step (role 1)
    replay/            recording and pickMoments (role 1)
    input/             keyboard input (role 1)
    store.ts           zustand store (role 1)
  world/               street, people, ghost shader, lights, camera rig, replay look (role 2)
  ui/                  HUD, menus, results, sound (role 2)
  ai/                  prompts, schemas, provider client, fallback (role 3)
  content/             24 regulars, saved lines, therapist lines, thoughts, ending (role 3)
  shared/              types.ts, constants.ts, events.ts (all three roles)
public/                models, textures, sound files (role 2)
docs/                  design docs, each role edits its own file
.github/               workflows (role 1)
```

## Owners

| Role | Owns |
|---|---|
| Role 1, gameplay lead | `src/game/`, `app/page.tsx`, `app/layout.tsx`, config files, `.github/`, `docs/GAME.md` |
| Role 2, visuals and polish lead | `src/world/`, `src/ui/`, `public/`, `docs/LOOK.md` |
| Role 3, AI, story and submission lead | `src/ai/`, `src/content/`, `app/api/`, `docs/AI.md` |
| Everyone together | `src/shared/`. A change needs a yes from all three. |

## Import rules

- `src/world` and `src/ui` may import from `src/shared`, and may read the store of `src/game`.
- `src/ai` and `src/content` may import only from `src/shared`.
- `src/game` may import only from `src/shared` and `src/content`. The one exception is `src/game/store.ts` (never `src/game/sim`), which may also import `getStrangers` and `getGroupChat` from `src/ai`.
- Nothing imports from `app/`.

## Test hooks

- Vitest runs the unit tests. The list of what is tested is in [TESTING.md](TESTING.md).
- In development, `window.__game` exposes `state()`, `advance(ms)` and `restart(seed)`. It is used for scripted runs.
- `pnpm check` runs typecheck, lint and vitest. It is added with the app skeleton in task R1-1.
