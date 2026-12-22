# Decisions

This file records the decisions made for the game. Each row says what was decided, why, and what was rejected.

| No. | Decision | Why | Rejected |
|---|---|---|---|
| 1 | Idea: social anxiety. | The team decided on 2026-12-22. It was chosen over nine or more other ideas. | The other nine or more ideas. |
| 2 | 2.5D view. | Fog and depth carry the fear, and a fixed camera saves work. | 2D, and 3D with a free camera. |
| 3 | A full anxiety meter means he goes home, not that he dies. | It is true to the problem, and it leads to the replay. | Death as the ending. |
| 4 | Running helps now and hurts later. | Avoidance feeds anxiety, and it stops "always run" from winning. | Running with no cost. |
| 5 | AI runs outside of play, and saved fallback lines always exist. | Free tiers are slow or limited, and the game may never wait for them. | AI during play. |
| 6 | Daily uses saved lines. | Without a database, AI lines would differ for each player. | AI lines in Daily. |
| 7 | No physics engine and no database. | Nothing in the design needs them. | A physics engine, a database. |
| 8 | Three branch levels: `main`, `dev`, `feature/*`. | Asked for by the team lead. Rebase merge into `dev`, merge commit into `main`, so `main` and `dev` keep a shared history. | Two branch levels. |
| 9 | Keep our game (a three minute walk to class) and take single ideas from the design report v2. | The report describes a life simulation with days of 15 to 20 minutes. That cannot be built and tested before 18:15. | Rebuilding the game after the report. |
| 10 | A wide walking street, 14.8 m, with a park, a tea yard and a college courtyard. Cars drive on a separate road behind it. | The first map was a narrow road, and he walked where cars drive. | The straight 8 m street. |
| 11 | Keep the reality replay, but short: at most 3 clips of 5 seconds, and Space skips it. | It is the joke and the message of the game. The report warns that it can feel dismissive, so it never says "nobody was judging you", and rude strangers stay rude. | Cutting the replay. |
| 12 | The inner voice is a choice at the door, and no choice is the right one. | From the report: never force optimism. Each thought helps with one thing and costs another. | A "think positive" answer that wins. |
| 13 | One friend who remembers: Sita. | From the report: one person done well beats five shallow ones. | Schedules and moods for everybody. |
| 14 | A plain module holds the game state. No zustand, zod or vitest for now. | The simulation is one object, the HUD reads it 10 times a second, and Node runs the tests itself. | Three more dependencies. |

## Design report v2

The full text is in [DESIGN-REPORT-V2.md](DESIGN-REPORT-V2.md).

| Idea in the report | In the game | Where |
|---|---|---|
| Grey to colour | Yes | Each person he faces gives colour back around them, and every face met makes the next morning a little warmer. |
| Eyes of the World, with grounding as a core action | Yes | The ghosts, and the three breaths. |
| Inner voice | Yes | Three thoughts at the door. |
| One person who remembers | Yes | Sita writes every morning and knows how yesterday ended. |
| Quiet achievements | Yes | One line on the results screen. Never a score. |
| Reflection screen | Yes | The results screen, with the group chat. |
| Sticky grey instead of punishment | Partly | Going home is not a loss: faces met stay, and the next morning always comes. |
| Therapy | Partly | The door in the tea yard. It helps and is never a cure. |
| Growth points, energy, motivation, social energy | No | One anxiety bar and one breath ring are enough for three minutes. |
| Safe space, journal, memory garden, weather | No | Out of scope today. |

