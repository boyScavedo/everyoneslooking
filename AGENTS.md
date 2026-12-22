# AGENTS.md

Everyone's Looking is a browser game built with Next.js, React Three Fiber and three.js in a 2.5D view. You walk to class down a foggy street while anxiety and the clock press on you. Staying to breathe with a ghost turns it into a person for good. The plain TypeScript simulation in `src/game/sim` is the source of truth, and the visuals read from it.

## Reading order

1. This file: rules, folder owners and definition of done.
2. [docs/GAME.md](docs/GAME.md): the rules of the game. The older [design report](docs/DESIGN-REPORT-V2.md) is background only.
3. [docs/CONTRACT.md](docs/CONTRACT.md): shared types and function signatures.
4. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): folders, owners and data flow.
5. [docs/WORKFLOW.md](docs/WORKFLOW.md): branches and pull requests.
6. [docs/SCHEDULE.md](docs/SCHEDULE.md): timeline and cut order.
7. Your role file in [docs/roles](docs/roles).

## Hard rules

- Only edit your own folders. Need something elsewhere? Ask the owner. Do not patch it.
- Never edit `src/shared` after task R1-1 creates it, unless all three roles said yes.
- Never edit `main` or `dev` directly. Nobody commits directly to main or dev.
- Never add a dependency without the role 1 lead's yes.
- Never print, commit or paste a key. Keys are never in the repo, never named `NEXT_PUBLIC_` and never in a chat.
- Read the code of an installed package or its official docs instead of guessing an API. These versions are new.
- Stop and ask when a rule in GAME.md is unclear. Do not invent one.
- Never use the words die, dead or death in the game.
- One task per session.
- No AI tool is listed as an author: no Co-Authored-By line in commits and no 'Generated with' line in pull requests.

## Folder owners

| Folder or file | Owner | Notes |
| --- | --- | --- |
| `src/game/` (`sim/`, `replay/`, `run.ts`) | Role 1 | Simulation, replay, keyboard, running game |
| `app/page.tsx`, `app/layout.tsx` | Role 1 | App entry points |
| Config files, `.github/` | Role 1 | Build, lint, test and CI setup |
| `src/world/` | Role 2 | Street, people, ghost shader, lights, camera rig, replay look |
| `src/ui/` | Role 2 | HUD, menus, results, sound |
| `public/` | Role 2 | Models, textures, sound files |
| `src/ai/` | Role 3 | Prompts, schemas, provider client, fallback |
| `src/content/` | Role 3 | Regulars, saved lines, therapist lines, thoughts, ending |
| `app/api/` | Role 3 | API routes |
| `src/shared/` | Everyone | `types.ts`. Needs a yes from all three |
| `docs/GAME.md` | Role 1 | Game rules |
| `docs/LOOK.md` | Role 2 | Look rules |
| `docs/AI.md` | Role 3 | AI provider and prompt rules |

## Import rules

- `src/world` and `src/ui` may import from `src/shared` and `src/content`, and read `src/game/run.ts`. `src/world` may also read `src/game/sim/map.ts`.
- `src/ai` and `src/content` may import only from `src/shared`.
- `src/game` may import only from `src/shared` and `src/content`.
- `src/game/run.ts` (never `src/game/sim`) may also import `getStrangers` and `getGroupChat` from `src/ai`.
- Nothing imports from `app`.

## Branches in short

- `main`: stable and always playable. Only role 1 promotes dev into main.
- `dev`: integration branch and default branch until submission. New pull requests target dev.
- `feature/<role>-<short-name>` or `fix/<role>-<short-name>`: one task each. Start from dev, rebase merge into dev, then delete.
- Branches live at most 60 minutes. Commits follow Conventional Commits, for example `feat(game): add breathing window`.

Full steps and commands are in [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Commands

- `pnpm install`: install pinned dependencies.
- `pnpm dev`: run the app at http://localhost:3456.
- `pnpm build`: production build.
- `pnpm check`: typecheck and unit tests. Run it before every pull request.

## Definition of done

A task is done when all of these are true:

1. `pnpm check` passes on your branch after rebasing on `origin/dev`.
2. The task's done-when check in your role file is met.
3. You changed only your own folders, or the owner said yes.
4. No key or secret is in the diff.
5. You ticked the task's box in your role file.
6. A pull request into dev is open, with the template filled in.

## When unsure

Stop. Ask the role owner in the team channel. Write down the question and the file you were in. Do not guess a rule, a number or an API.
