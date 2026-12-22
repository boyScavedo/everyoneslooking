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
| pnpm | package manager |
| Node.js | 20.9 or newer |

Not installed: zustand, vitest and zod. The state is a plain module, `node --test` runs the tests, and zod 4.6.7 comes with the AI routes.

Versions were checked on npm on 2026-12-22. Pin exact versions. Fiber 9.8 needs React below 19.4, so do not upgrade React.

Other choices:

- No database. Progress is saved in localStorage under the key `everyoneslooking:v1`.
- Hosting on Vercel. Production builds come from `main`, preview builds from `dev`.
- No physics engine. Each body is a circle, clamped to the street and pushed out of the round solids in `src/game/sim/map.ts`.

## Data flow

```mermaid
flowchart LR
  input[Keyboard input] --> sim[src/game/sim step at 60 Hz]
  sim --> run[src/game/run.ts: game, progress, replay]
  sim --> events[onGameEvent: fled, breath, revealed, ended]
  run --> view[view: smoothed positions]
  view --> world[src/world, read in useFrame]
  run --> ui[src/ui, useLive at 10 Hz]
  events --> world
  events --> ui
  run --> rec[Recording at 10 samples per second]
  rec --> replay[pickMoments, writeChat, replay look]
  content[Story and lines in src/content] --> run
  run -. not built yet .-> api[src/ai client and app/api routes]
```

## Simulation

- The simulation is plain TypeScript in `src/game/sim`. It has one function, `step(state, input, dt)`, which runs at a fixed 60 Hz.
- It does not import React or three.
- All randomness comes from one seeded generator. The same seed and the same inputs give the same run. Tests, Daily and the replay depend on this.

## State rule

- `src/game/run.ts` holds the one running game: `game` (the state), `view` (smoothed positions for drawing), `progress` (the save) and `replay`. World and UI read them and never write them.
- Per-frame values are read inside `useFrame`.
- React sees slow values only, through `useLive`, which looks 10 times a second.
- One-off moments, for example a reveal, come through `onGameEvent`.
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
    sim/               step.ts: the rules. map.ts: street, solids, gate, door (role 1)
    replay/            pickMoments and the saved group chat (role 1)
    run.ts             running game, keyboard, days, save, replay playback (role 1)
  world/               street, people, ghost shader, lights, camera rig, replay look (role 2)
  ui/                  HUD, menus, results, sound (role 2)
  ai/                  prompts, schemas, provider client, fallback (role 3)
  content/             story.ts: strangers, mornings, thoughts, endings (role 3)
  shared/              types.ts (all three roles)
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

- `src/world` and `src/ui` may import from `src/shared`, and may read `src/game/run.ts` and `src/content`. `src/world` may also read `src/game/sim/map.ts`, so the picture and the collision use the same map.
- `src/ai` and `src/content` may import only from `src/shared`.
- `src/game` may import only from `src/shared` and `src/content`. The one exception is `src/game/run.ts` (never `src/game/sim`), which may also import `getStrangers` and `getGroupChat` from `src/ai`.
- Nothing imports from `app/`.

## Test hooks

- `node --test` runs the unit tests. The list of what is tested is in [TESTING.md](TESTING.md).
- `window.__game` exposes `state`, `progress`, `advance(ms)` and `restart()`. It is used for scripted runs.
- `pnpm check` runs the typecheck and the unit tests.
