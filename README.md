# Everyone's Looking

Everyone's Looking is a browser game for Larpathon 2026-12-22. Theme: "Build a game people can't stop playing."

## Pitch

You have ten minutes to get to class. Everyone on the street is a ghost, and one of them is trying to tell you something.

## The problem

Social anxiety. A stranger's friendly remark is heard as an attack. The game shows what that feels like and how you face, handle or solve it.

## How it plays

1. Read what Sita wrote, pick the thought you leave home with, and walk to class through a foggy park, a tea yard and the college while anxiety and the clock press on you.
2. Running gives relief now and makes the next part harder.
3. Stay and breathe with a ghost. Three good breaths turn it into a person for good.
4. A therapist offers one visit per run and teaches a lasting skill. They never remove a ghost.
5. Reach class, go home or run out of time. The run replays in daylight with what really happened.
6. The next morning remembers: faces you met are easier, people you ran from are bigger.

Keys: WASD or arrows walk, Shift runs, Space breathes, M mutes.

## Status

Playable from the title to the next morning, on the `dev` branch. Not built yet: the AI lines and chat, Daily mode and the public link.

```sh
pnpm install
pnpm dev   # http://localhost:3456
pnpm check # typecheck and tests
```

## Doc map

- [AGENTS.md](AGENTS.md): the first file a coding agent or teammate reads.
- [docs/WORKFLOW.md](docs/WORKFLOW.md): branches, pull requests and the git commands for each step.
- [docs/SCHEDULE.md](docs/SCHEDULE.md): event rules, the timeline, cut order and the submission checklist.
- [docs/GAME.md](docs/GAME.md): the rules of the game.
- [docs/DESIGN-REPORT-V2.md](docs/DESIGN-REPORT-V2.md): the revised design report the story ideas come from.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is laid out and who owns each part.
- [docs/CONTRACT.md](docs/CONTRACT.md): shared types and function signatures.
- [docs/LOOK.md](docs/LOOK.md): how the game looks and sounds.
- [docs/AI.md](docs/AI.md): the AI part of the game: routes, rules and fallback.
- [docs/TESTING.md](docs/TESTING.md): what is tested and how.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisions made for the game, with the reasons.
- [docs/roles/1-gameplay.md](docs/roles/1-gameplay.md): role 1 tasks R1-1 to R1-8.
- [docs/roles/2-visuals.md](docs/roles/2-visuals.md): role 2 tasks R2-1 to R2-10.
- [docs/roles/3-ai-story.md](docs/roles/3-ai-story.md): role 3 tasks R3-1 to R3-9.
- [.github/pull_request_template.md](.github/pull_request_template.md): what every pull request must say.
- [CREDITS.md](CREDITS.md): every asset, its author, source and licence.
- [LICENSE](LICENSE): MIT licence.

## Roles

| Role | Name | Owns |
| --- | --- | --- |
| 1 Gameplay lead | to be filled in | Game rules and simulation, app skeleton, merges, workflow |
| 2 Visuals and polish lead | to be filled in | Look, HUD, camera, sound, models and textures |
| 3 AI, story and submission lead | to be filled in | AI routes, saved lines, story content, Devpost, video |

## Stack

- Next.js 16.5.3 (App Router)
- React 19.3.1
- TypeScript (strict)
- three 0.188.0
- @react-three/fiber 9.8.2
- @react-three/drei 10.7.9
- pnpm, Node 20.9 or newer

Versions were checked on npm on 2026-12-22. Versions are pinned exactly. Do not upgrade React, because fiber 9.8 needs React below 19.4.

Progress is saved in localStorage under `everyoneslooking:v1`. There is no database. Hosting is Vercel: main is production, dev is preview.

## Licence

MIT. See [LICENSE](LICENSE). Art and sound credits are in [CREDITS.md](CREDITS.md).
