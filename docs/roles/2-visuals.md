# Role 2: Visuals and polish lead

Owner: to be filled in

## What you own and decide

- The look, the camera, the HUD, the sound and the models. The rules live in [LOOK.md](../LOOK.md).
- The gate: one still frame in the real game camera is approved before art spreads to the whole street.
- Art and sound assets: CC0 or MIT only, each one listed in CREDITS.md.
- Work against a fake GameState until role 1 ships the simulation.

## Folders

- `src/world/` (street, people, ghost shader, lights, camera rig, replay look)
- `src/ui/` (HUD, menus, results, sound)
- `public/` (models, textures, sound files)

## Read first

1. [AGENTS.md](../../AGENTS.md)
2. [docs/GAME.md](../GAME.md)
3. [docs/CONTRACT.md](../CONTRACT.md)
4. [docs/ARCHITECTURE.md](../ARCHITECTURE.md)
5. [docs/WORKFLOW.md](../WORKFLOW.md)
6. [docs/SCHEDULE.md](../SCHEDULE.md)
7. [docs/LOOK.md](../LOOK.md)

## Start sentence for opencode

```text
Read AGENTS.md. I am role 2. Read my role file and start the next open task.
```

## Tasks

Tick a box only when the done-when check is met. One task per session.

- [ ] R2-1 Choose models and one street kit, write them in CREDITS.md. Done when: 6 people and the street pieces load in a test scene.
- [ ] R2-2 Hero frame: fog, shirt, one ghost, therapist window, real camera. Done when: all three like the screenshot.
- [ ] R2-3 Ghost shader and the change from ghost to person. Done when: one ghost turns into a person in the game when it is revealed, and a short screen recording is in the pull request.
- [ ] R2-4 Colour circles that stay. Done when: up to 24 circles work inside the budget.
- [ ] R2-5 HUD: anxiety bar, breath ring, clock, sentence. Done when: all 4 HUD elements follow a fake GameState and are readable in a 1280 x 720 screenshot.
- [ ] R2-6 Anxiety camera and fog. Done when: screenshots at anxiety 0, 50 and 100 show the camera and fog values of LOOK.md.
- [ ] R2-7 Replay look: daylight, high camera, subtitles. Done when: the 3 replay moment types play from a fake recording and Space skips them.
- [ ] R2-8 Title, results with group chat and faces met, pause, reduced motion. Done when: title, pause, replay, results and restart can be reached with the keyboard only.
- [ ] R2-9 Sound. Done when: heartbeat, whispers, reveal and replay sounds play, and a mute switch works.
- [ ] R2-10 Measure frame rate, draw calls and download size against the budget. Done when: a table with measured frame rate, draw calls, triangles and download size next to each budget in LOOK.md is in the pull request, and every row passes.
