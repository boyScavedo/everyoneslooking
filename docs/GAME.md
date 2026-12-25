# Game design

This file holds the rules of Everyone's Looking. Role 1 (gameplay lead) owns it. Other files link here instead of repeating rules.

The numbers in this file are the ones in the code: `src/game/sim/step.ts` for the rules and `src/game/sim/map.ts` for the map. Change both together. Parts that are planned but not built are marked **not built yet**.

## Pitch

You have ten minutes to get to class. Everyone on the street is a ghost, and one of them is trying to tell you something.

## Problem

Social anxiety. A stranger's friendly remark is heard as an attack.

## Player promise

You feel the fear, then you learn that three honest sentences are enough.

## Core loop

The player walks to class while anxiety and the clock press on him.

- Walking around someone is possible, but anxiety jumps and the gate gets harder.
- Stopping costs time. The two talk, and the ghost is a person for good.

## View and controls

- View: 2.5D. A real 3D street, with a camera at a fixed angle that follows him. The player never controls the camera.
- Controls while walking: WASD or arrow keys to walk, Shift to run, Space to talk. Space also knocks at the therapist's door.
- Around the walk: Enter or Space starts the morning, 1, 2 or 3 picks a thought, Space skips the replay, Enter opens the next morning, R walks again at once, M mutes the sound.
- On a touch screen: drag on the left side to walk, pull further to run, and tap the round button to talk. The phone and the pause button are tapped.
- One run takes about 3 minutes. The clock shows ten minutes and runs for 180 real seconds.

## Street

The way to class runs along +X. It is a walking street with no cars: 120 m long and 14.8 m wide (z from -7.4 to 7.4). Cars drive on a road behind the park.

| Part | `Place` in code | From x | To x | What stands there |
|---|---|---|---|---|
| The park | `lane` | 0 | 40 | Trees, a fountain, benches |
| The tea yard | `teaShop` | 40 | 80 | Tables with parasols, a tea cart, string lights |
| The college | `college` | 80 | 120 | Trees, benches, a notice board, the hall |

- Nobody walks through trees, tables, benches or the fountain. The list is `SOLIDS` in `map.ts`. The middle of the way is always free.
- Things on the camera side are low, so nothing hides him.
- The college wall has one opening, 4.6 m wide. The gate stranger stands in it at x = 117, and class is at x = 118.
- The therapist's door is at x = 60, z = -7.6. A warm lit window is visible through the fog.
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

Speed eases in and out, so he never starts or stops with a jerk.

## People

Nobody chases him. There are two kinds of people on the street.

- **Extras**: about 30 grey people without a face, 15 walking and 9 pairs talking. They never look at him, he cannot talk to them, and they give way. They are only drawn (`src/world/Extras.tsx`), so they are not part of the rules. By daylight they have colours and faces.
- **The 8 people of the story**: one at a time, 12 m or more apart, with a yellow ring on the ground.

Modes in `GhostMode`:

- `drift`: waits at their place.
- `approach`: within 10 m, steps sideways into his path at 1.2 m/s. Never comes toward him.
- `stay`: they are talking.
- `follow`: he avoided them. The name is old: they stay where they are and say nothing more.
- `human`: they talked. The person steps out of the middle of the way.

| Rule | Number |
|---|---|
| Anxiety from a person within 5 m | Up to 6 per second, more when nearer, times their size |
| Anxiety with nobody within 5 m | Falls by 1.5 per second |
| Size at the start | 1. Avoided yesterday 1.35, met before 0.85 |
| Avoiding | He gets 0.9 m past someone, or walks out of a talk |
| Anxiety when he avoids someone | +12 at once |
| Growth of the avoided one | 0.35, max size 2 |
| Growth of Sita at the gate | 0.25 for each person avoided, max size 2 |

Sita stands in the gate and cannot be avoided. Running past everybody ends at home.

## The talk

Space near a ghost opens a talk and the street stops. A talk has two rounds. In each he picks one of three things to say with 1, 2 or 3, in mixed order, and the person answers. The first choice decides where the talk goes. A cold reply ends it. When the AI is available, 4 lets the player type their own words. Esc walks out, which counts as avoiding.

When anxiety is high he hears the answer the way fear hears it. Holding Space makes him listen until the real words come through. Answering before that helps half as much.

Typed words about self-harm open a page with helplines instead, and are not sent anywhere.

The replies and answers are written by the AI ahead of time, for the next people on his way. If no answer is ready in time, a saved talk is used (`TALKS` in `story.ts`). See [AI.md](AI.md).

## The phone

The phone shows the time left and the class group. Most messages have nothing to do with him. Three times someone asks him something, and he can answer with 1, 2 or 3 while walking: anxiety -8. People he talked to or walked around write about it. The messages are `FEED` and `AFTER` in `story.ts`.

## Staying

- Press Space within 2.2 m of a ghost. Movement stops, the talk opens and the street waits.
- Every reply costs 4 s of the clock and makes one more part of the sentence true.
- Mostly honest, mostly light or mostly cold replies (60 %) lead to their own endings.

| Reply | Effect |
|---|---|
| Honest | Anxiety -4 |
| Light | Anxiety -2 |
| Cold | Anxiety +12 times ghost size. After any third reply the ghost is a person for good: anxiety -6 (rude -3), or no relief after two cold replies. Colour returns in a 10 m circle. |

- Walking out in the middle of a talk counts as avoiding.
- The ghost he is facing adds no anxiety by being near. The others do.
- 2 of the 8 strangers are really rude. Facing them still counts: anxiety -10 instead of -25, and his thought is "That was it? I'm still here." The game never promises that everyone is nice.

## Therapist (the life boost)

- The therapist is the only person who is never a ghost.
- One visit per run: anxiety -40, breath full. The visit costs 15 s of the clock.
- The first visit teaches Longer breath. The other two skills are **not built yet**. The planned order:
  1. Longer breath: running drains 30 % less breath.
  2. Steady heart: anxiety from nearby ghosts is multiplied by 0.8.
  3. Clear ears: the first part of the sentence is already true.
- Skills never remove a ghost. The player still has to face it.
- Tone: calm, practical, short lines. Never a miracle cure and never medical claims. Written with they/them.

## Ends of a run

| Outcome | What happens |
|---|---|
| `class` | He faces Sita at the gate and walks in. |
| `home` | Anxiety reaches 100. He goes home. The words die, dead and death are never used in the game. |
| `late` | The clock runs out. |

All three ends lead to the reality replay. Restart takes under 2 seconds.

## Reality replay (never cut)

- The run is recorded at 10 samples per second.
- Afterwards the game shows one moment for everybody the player met, in the order it happened. It lasts 5 seconds, plus 1 second for every line of a talk, and shows what both really said. Space goes to the next one, Escape skips all. If one person has several moments, the best score wins:

| Moment | Score |
|---|---|
| Home meltdown | 5 |
| Flee from a kind stranger | 4 |
| Flee from any other stranger | 3 |
| Reveal | 2 |

- Each moment is shown twice from the same positions: "In your head" (fog, ghost, what he heard), then "For real" (daylight, the person, what was really said). The picture fades slowly through mist between the two. It must never jump in brightness, because that hurts the eyes.
- Escape on the street opens the pause menu, and the whole street waits.
- The hero's face shows the moment: a smile when calm or after a talk, a gasp near a ghost, a sad mouth after walking around somebody, panic at high anxiety.
- The street starts in fog under a low sun. The air clears with every day and every ending found, and the colours come back with every ending.
- A person the player talks to on several days looks less like a ghost each time, until the face is friendly.
- After the moments, the results screen shows how the day ended, one quiet achievement, the faces met and the witnesses' group chat with 4 to 6 messages. Today saved lines are filled in from what really happened. AI writing them is **not built yet**, for example "bro jumped a bench because I said hi".

## Coming back

- Faces met: 8 people on the street. 24 regulars are **not built yet**. Someone he has met is a ghost again in the morning, but a smaller one, and the first part of the sentence is already true.
- Every face met makes the whole street a little less grey from the start.
- Yesterday's ghosts: anyone he fled from starts at size 1.35 the next day.
- Story: the third time he reaches class is the ending.
- Progress is saved in the browser only, under `everyoneslooking:v1`.
- Daily mode, **not built yet**: one street a day, the same for everybody, seeded by the UTC date. Daily uses saved lines only, so everybody really gets the same street. AI writes only the group chat.

## Ending

On the third arrival Sita says "IS THAT YOUR PROJECT?!" at the gate. After three replies it is "That's your project! So, what did you make?" The results screen then ends the story: "You turn the laptop around. It shows this game. Nobody was looking. One person was waiting." The hackathon table and the camera at eye level are **not built yet**.

## The story

He has not been to class since the first day. Sita sat in front of him that day, and she keeps a seat for him. All words are in `src/content/story.ts`.

- **Morning.** Each day starts at his door with messages from Sita. She remembers how yesterday ended, whom he ran from and whom he met.
- **Inner voice.** At the door he picks one of three thoughts. None is the right one:

| Key | Thought | Helps | Costs |
|---|---|---|---|
| 1 | "Everyone will stare." | Running drains 14 breath per second, not 20 | Starts at anxiety 20 |
| 2 | "Head down. Don't look up." | Ghosts notice him at 7.5 m, not 10 m | Honest replies calm him by 2, not 4 |
| 3 | "I'm scared. I'm going anyway." | Honest replies calm him by 6, not 4 | Starts at anxiety 10 |

- **The gate.** The gate stranger is always Sita. The person he fears most is the one who waits for him. Her line changes with the number of times he reached class.
- **Quiet achievements.** The results screen shows one small true line and never a score, for example "You went back to someone you ran from." or "You also went outside today."

## Scope

Must have:

- Street, run or stay, talks, anxiety, breath, clock.
- Three ends, reality replay, therapist.
- AI lines with saved fallback, group chat, faces met, Daily.

Cut order when late:

1. Judge ending.
2. Skills after the first.
3. College props.
4. Tea shop props.
5. Daily.

Never cut: reality replay, talks, saved fallback lines.

Will not have: accounts, database, player typing, camera control, combat, inventory, multiplayer. Phone support is limited to "it opens and says best on a laptop".

## Storyboard

Seven beats. Each one lists what the player sees, what the player does, and what the game answers.

| Beat | Player sees | Player does | Game answers |
|---|---|---|---|
| 1. First 10 seconds | Blue-grey fog, the pink shirt, the clock | Walks from the start | The street is grey, and his shirt is the only colour. The clock runs. |
| 2. First person | A figure with a yellow ring steps into his path | Notices it, keeps walking | Anxiety rises. The sentence appears above the figure. |
| 3. First avoid | The way around, a breath bar at his feet when he runs | Squeezes past | Anxiety jumps by 12, and Sita at the gate grows. Nobody follows. |
| 4. First stay | The ghost in front and three things to say | Stands within 2.2 m and presses Space | The street stops. Each reply makes one more part of the sentence true. |
| 5. Therapist | A warm lit window and a door at x = 60 | Walks to the door and presses Space | Anxiety -40, breath full, 15 s of the clock is used. The first visit teaches Longer breath. |
| 6. Going home | Anxiety near 100, the street closing in | Keeps running or stands still | At 100 he goes home. The run ends and the replay starts. |
| 7. Replay | Daylight, a high camera, one moment for everybody he met | Watches, or presses Space for the next one | Subtitles show the true sentences. The group chat shows what the witnesses said. Restart is under 2 seconds. |

## Phase states

The `Phase` value in `GameState` moves between these states. The transitions are the planned ones.

```mermaid
stateDiagram-v2
  [*] --> title
  title --> street: morning at the door, pick a thought
  street --> stay: Space near ghost
  stay --> street: third reply or walking out
  street --> ended: outcome reached
  stay --> ended: outcome reached
  ended --> replay: run recorded
  replay --> results: moments shown
  results --> street: R walks again
  results --> title: next morning
```

## Menu, introduction and endings

- The menu has Play, Endings and Settings. The grey students look at the pointer. Pointing at or tapping one shows what fear hears, then what that person really says, in colour. M mutes all sound.
- The first day opens with four short introduction lines. Later days go straight to Sita's messages.
- Seven endings, chosen by `endingOf()` in `src/content/story.ts`: the outcome, how many people he talked to, how often he reached class and how far he got. Five secrets. Found ones are kept in the browser.

## Rising pressure and quiet corners

- Walking raises anxiety by 0.6 a second at home and up to 4 a second at the gate. Standing still on the street changes nothing.
- Three quiet corners (`QUIET` in `src/game/sim/map.ts`) take away 9 a second, 40 in total each per walk.

## The group chat

- Tab or P opens and closes the phone. He can answer a question with 1, 2 or 3 while the phone is open, but never writes first.
- An answer takes away 8 anxiety. A question left open until the next message adds 4.
- At 101 metres Sita tells everyone to put phones away and the group stops until class.

## People in the background

- Friends walk in groups of one to three and stop at each end, others stand in circles and take turns talking, some wait alone. They step around him, each other and every solid thing.
- E says hi to the nearest one. That person turns to him, answers, keeps their own colours, and it takes away 3 anxiety once.

## From anxiety to pride

- Every day opens with a drawn morning. The first day tells the story; later days change with the day number, yesterday's ending and the people you know.
- On the street, high anxiety darkens the edges, brings watching eyes and shows "Everyone's looking."
- Each person you turn human makes the walk 10% calmer. From day 4, after three people in one walk, the words become a question. From day 5 they become an exclamation and the eyes smile.
- The menu changes with pride: every person you know adds 1 and every arrival adds 2, out of 10. It cannot pass the question before day 5. The crowd gets its colour back and the title ends in "?" and then "!".
- The player can type to the class group at any time, but Send never works: a thought such as "I can't do it." appears and the words delete themselves. Only answers to a question are sent.
- Every ending or secret found gives the whole street more of its colour back for good, from almost grey to full colour at 13 of 15.
- Street sounds play only on the street and, quietly, in the replay. The menu, the morning and the results keep the music only.
