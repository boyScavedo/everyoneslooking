# Testing

This file lists what is tested and how. Role 1 owns the simulation tests. Each role adds the tests for its own folder.

## Unit tests

`pnpm check` runs the typecheck and then `node --test` on every `src/game/**/*.test.mjs`. Files that a test loads need `.ts` at the end of their imports. The list comes from the "Done when" lines of the tasks.

| Task | What the tests cover |
|---|---|
| R1-3 | Movement, breath and street limits. He walks from x 0 to 118. |
| R1-4 | Flee, growth and the gate size. |
| R1-5 | Good breath, missed breath, and three good breaths. |
| R1-6 | Scripted runs reach class, home and late. A run that only sprints does not reach class. |
| R1-7 | The same seed and inputs give the same moments from `pickMoments`. |
| R1-8 | The Daily seed and the story day count. |
| R2-1 | Six people and the street pieces load in a test scene. |
| R2-4 | Up to 24 colour circles work inside the budget. |
| R3-1 | The 24 regulars have 4 saved lines each. There are 8 per place and 6 rude. The judge exists. |
| R3-3 | `/api/strangers` covers a good answer, a bad answer, a slow answer and no key. |
| R3-4 | `/api/chat` follows the same rules. |

## Scripted runs through window.__game

`window.__game` gives:

- `state`: the current `GameState`.
- `progress`: the saved progress.
- `advance(ms)`: moves the simulation forward.
- `restart()`: starts a new run with the last thought.

Scripted runs use these calls to reach each end: `class`, `home` and `late`.

## Manual check before a promote to main

Run the game from start to restart in a normal browser, and check these:

- The game starts from the title screen and reaches an end.
- Restart takes under 2 seconds.
- The replay shows its moments and the group chat.
- Reduced motion turns off shake and pulse.
- The fallback works with no AI key.

## Playtest questions

These questions are asked of two people outside the team at 15:30 and 16:30. The answers are written in `docs/PLAYTEST.md`.

1. What were you trying to do?
2. Where were you stuck?
3. Do you want another go?
