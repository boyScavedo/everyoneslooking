# Role 1: Gameplay lead

Owner: to be filled in

## What you own and decide

- The simulation and the game rules. The rules live in [GAME.md](../GAME.md).
- The app skeleton, config files and the GitHub action.
- Merges: you merge pull requests into dev, and you promote dev into main at the checkpoints.
- New dependencies: you say yes or no.
- Changes to `src/shared` need a yes from all three roles.

## Folders

- `src/game/` (`sim/`, `replay/`, `input/`, `store.ts`)
- `app/page.tsx`, `app/layout.tsx`
- Config files and `.github/`

## Read first

1. [AGENTS.md](../../AGENTS.md)
2. [docs/GAME.md](../GAME.md)
3. [docs/CONTRACT.md](../CONTRACT.md)
4. [docs/ARCHITECTURE.md](../ARCHITECTURE.md)
5. [docs/WORKFLOW.md](../WORKFLOW.md)
6. [docs/SCHEDULE.md](../SCHEDULE.md)
7. [docs/TESTING.md](../TESTING.md)

## Start sentence for opencode

```text
Read AGENTS.md. I am role 1. Read my role file and start the next open task.
```

## Tasks

Tick a box only when the done-when check is met. One task per session.

- [ ] R1-1 App skeleton with pinned versions, folders, src/shared from the contract, pnpm check, GitHub action, env variable example. Done when: a fresh clone runs with pnpm install and pnpm dev, and pnpm check passes.
- [ ] R1-2 Vercel project: main is production, dev is preview. Done when: both links open.
- [ ] R1-3 Movement, breath, street limits, grey shapes, follow camera placeholder. Done when: he walks from x 0 to 118.
- [ ] R1-4 Ghost modes, anxiety, flee and followers. Done when: tests cover flee, growth and the gate size.
- [ ] R1-5 Staying and the breathing window. Done when: tests cover good, missed and three good breaths.
- [ ] R1-6 Three ends, restart, therapist, skills, Progress in localStorage. Done when: scripted runs reach class, home and late, and a run that only sprints does not reach class.
- [ ] R1-7 Recording and pickMoments. Done when: a test gets the same moments from the same seed and inputs.
- [ ] R1-8 Daily seed, story day count, judge at the gate. Done when: tests show the same UTC date gives the same Daily street, and the judge stands at the gate after 3 class arrivals.
