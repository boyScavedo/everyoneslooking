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
| 8 | Three branch levels: `main`, `dev`, `feature/*`. | Asked for by the team lead. Squash into `dev`, merge commit into `main`, so `main` and `dev` keep a shared history. | Two branch levels. |
