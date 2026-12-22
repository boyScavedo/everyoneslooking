# Game design

This file holds the rules of Everyone's Looking. Role 1 (gameplay lead) owns it. Other files link here instead of repeating rules.

The numbers in this file are starting values, tuned at the 15:30 gate. Code reads them from `src/shared/constants.ts` once that file exists (after task R1-1).

## Pitch

You have ten minutes to get to class. Everyone on the street is a ghost, and one of them is trying to tell you something.

## Problem

Social anxiety. A stranger's friendly remark is heard as an attack.

## Player promise

You feel the fear, then you learn that staying three breaths is enough.

## Core loop

The player walks to class while anxiety and the clock press on him.

- Running gives relief now and makes the next part harder.
- Staying costs breath and time, and it turns a ghost into a person for good.

## View and controls

- View: 2.5D. A real 3D street, with a camera at a fixed angle that follows him. The player never controls the camera.
- Controls: WASD or arrow keys to walk, Shift to run, Space to stay and breathe. Space also enters the therapist's door. Nothing else.
- One run takes about 3 minutes. The clock shows ten minutes and runs for 180 real seconds.

## Street

The street runs straight along +X. It is 120 m long and 8 m wide (z from -4 to 4).

| Part | From x | To x |
|---|---|---|
| Lane | 0 | 40 |
| Tea shop | 40 | 80 |
| College | 80 | 120 |

- The class gate is at x = 118.
- The therapist's door is at x = 60, z = -4. A warm lit window is visible through the fog.
- There are 8 strangers per run: 7 on the street and 1 at the gate.

## Movement

| Value | Starting number |
|---|---|
| Walk speed | 2.6 m/s |
| Run speed | 5.2 m/s |
| Breath range | 0 to 100 |
| Breath drain while running | 20 per second |
| Breath restore while walking or standing | 10 per second |
| Running at 0 breath | Not allowed until breath is back to 20 |

## Ghosts

Ghost modes:

- `drift`: wanders.
- `approach`: within 9 m it comes to him at 1.6 m/s.
- `stay`: an encounter is running.
- `follow`: he fled from it.
- `human`: he faced it.

Anxiety and flee numbers:

| Rule | Starting number |
|---|---|
| Anxiety from a ghost within 5 m | Up to 6 per second, more when nearer, times the ghost's size |
| Ghost size at the start | 1 |
| Flee | He was within 5 m of a ghost and gets more than 7 m away while running |
| Anxiety drop on flee | 15 at once |
| Ghost growth on flee | 0.35 per flee, max size 2 |
| Follower speed | 2.9 m/s: faster than walking, slower than running |
| Memory of a flee | Kept for the next day |

Followers are faster than walking and slower than running. A flee makes the ghost a follower, and it stays one.

### Gate stranger

The gate stranger cannot be avoided. It starts at size 1 + 0.25 for each ghost fled this run, with a max of 2. This is why running all the way fails.

## Staying

- Press Space within 2.2 m of a ghost with breath 30 or more. Movement stops. Other ghosts keep moving.
- A breath cycle has three breaths. Hold Space for 2.0 s (the ring grows), then release for 2.0 s (the ring shrinks).
- A release within 0.35 s of the full ring is a good breath.

| Breath result | Effect |
|---|---|
| Good breath | Anxiety +4 times ghost size. One more part of the sentence becomes true. |
| Missed breath | Anxiety +12 times ghost size. Nothing clears. Try again. |
| Three good breaths | The true sentence is heard. The ghost becomes a person for good. Anxiety -25. Colour returns in a 10 m circle. |

- Walking away in the middle of a breath cycle counts as a flee.
- Followers within 5 m still raise anxiety while he stays.
- 2 of the 8 strangers are really rude. Facing them still counts: anxiety -10 instead of -25, and his thought is "That was it? I'm still here." The game never promises that everyone is nice.

## Therapist (the life boost)

- The therapist is the only person who is never a ghost.
- One visit per run: anxiety -40, breath full. The visit costs 15 s of the clock.
- The first three visits each teach one lasting skill, in this order:
  1. Longer breath: the good window grows from 0.35 s to 0.5 s.
  2. Steady heart: anxiety from nearby ghosts is multiplied by 0.8.
  3. Clear ears: the first part of the sentence is already true.
- Skills never remove a ghost. The player still has to face it.
- Tone: calm, practical, short lines. Never a miracle cure and never medical claims. Written with they/them.

## Ends of a run

| Outcome | What happens |
|---|---|
| `class` | He faces the gate stranger and walks in. |
| `home` | Anxiety reaches 100. He goes home. The words die, dead and death are never used in the game. |
| `late` | The clock runs out. |

All three ends lead to the reality replay. Restart takes under 2 seconds.

## Reality replay (never cut)

- The run is recorded at 10 samples per second.
- Afterwards the game shows at most 3 moments of 5 seconds each, chosen by score:

| Moment | Score |
|---|---|
| Home meltdown | 5 |
| Flee from a kind stranger | 4 |
| Flee from any other stranger | 3 |
| Reveal | 2 |

- If fewer moments exist, show fewer.
- Each moment uses the same positions, but in bright daylight, from a high security-camera angle. Everyone is human, and the true sentences appear as subtitles.
- Space skips the replay.
- After the moments, the witnesses' group chat shows 4 to 6 messages. AI writes them from what really happened, for example "bro jumped a bench because I said hi".

## Coming back

- Faces met: 24 regulars in total, shown as "Faces met 7/24". A face stays human and greets him on later days. Colour circles stay too.
- Yesterday's ghosts: anyone he fled from is on the street again next run, starting at size 1.35.
- Story mode: play days until he has reached class 3 times. The next gate stranger is the judge.
- Daily mode: one street a day, the same for everybody, seeded by the UTC date. Daily uses saved lines only, so everybody really gets the same street. AI writes only the group chat.

## Ending

The last ghost stands at a hackathon table and says "WHY ARE YOU EVEN HERE?" After three breaths it says "So, what did you make?" He turns his laptop around, and it shows this game's title screen. The camera comes down to eye level for the first time.

## Scope

Must have:

- Street, run or stay, breathing, anxiety, breath, clock.
- Three ends, reality replay, therapist.
- AI lines with saved fallback, group chat, faces met, Daily.

Cut order when late:

1. Judge ending.
2. Skills after the first.
3. College props.
4. Tea shop props.
5. Daily.

Never cut: reality replay, breathing, saved fallback lines.

Will not have: accounts, database, player typing, camera control, combat, inventory, multiplayer. Phone support is limited to "it opens and says best on a laptop".

## Storyboard

Seven beats. Each one lists what the player sees, what the player does, and what the game answers.

| Beat | Player sees | Player does | Game answers |
|---|---|---|---|
| 1. First 10 seconds | Blue-grey fog, the pink shirt, the clock | Walks from the start | The street is grey, and his shirt is the only colour. The clock runs. |
| 2. First ghost | A figure that comes toward him | Notices it, keeps walking | The ghost approaches within 9 m. Anxiety rises. The sentence appears above the ghost. |
| 3. First run | The ghost behind him, the breath ring | Holds Shift and runs | Breath drains. If he gets more than 7 m away, the flee counts: anxiety drops 15, and the ghost follows him. |
| 4. First stay | The ghost in front, the ring for Space | Stands within 2.2 m and presses Space | Movement stops. The ring fills and empties. A good breath makes one more part of the sentence true. |
| 5. Therapist | A warm lit window and a door at x = 60 | Walks to the door and presses Space | Anxiety -40, breath full, 15 s of the clock is used. The first visit teaches Longer breath. |
| 6. Going home | Anxiety near 100, the street closing in | Keeps running or stands still | At 100 he goes home. The run ends and the replay starts. |
| 7. Replay | Daylight, a high camera, the three best moments | Watches, or presses Space to skip | Subtitles show the true sentences. The group chat shows what the witnesses said. Restart is under 2 seconds. |

## Phase states

The `Phase` value in `GameState` moves between these states. The transitions are the planned ones.

```mermaid
stateDiagram-v2
  [*] --> title
  title --> street: start run
  street --> stay: Space near ghost, breath 30 or more
  stay --> street: breathing ends
  street --> therapist: Space at the therapist's door
  therapist --> street: visit ends
  street --> ended: outcome reached
  stay --> ended: outcome reached
  ended --> replay: run recorded
  replay --> results: moments shown
  results --> street: restart
  results --> title: back to menu
```

