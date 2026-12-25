# Look

This file describes how the game looks and sounds. Role 2 (visuals and polish lead) owns it. The rules of the game are in [GAME.md](GAME.md).

## The one idea

Colour is earned. The world starts as cold blue-grey fog, and his loud shirt is the only saturated thing in it. Every ghost he faces gives 10 m of street its colour back.

In the game: a reveal brings colour back in a circle around that person, every face met makes the whole street a little warmer on the next day, and the replay is in full daylight colour. Things on the camera side of the street stay low, and anything that still gets between the camera and him is dithered away (`src/world/cold.ts`).

## Shirt

Hibiscus pink with yellow flowers. Nothing else in the fog may be as saturated.

## Colours

| Use | Name | Hex |
|---|---|---|
| Fog | Fog | #8FA0AE |
| Night asphalt | Night asphalt | #2B333C |
| Ghost rim light | Ghost rim | #CFE3F2 |
| Shirt | Shirt pink | #FF2E7E |
| Therapist window | Warm window | #FFC46B |
| Replay sky | Daylight sky | #8CD0F5 |

## Ghosts

- Ghosts use the same models as the people.
- A translucent rim-light shader makes them look like ghosts.
- The feet fade out.
- There is no separate ghost model.

## People

Everybody is a student. The looks (hair, skin, clothes, bag) are one table, `src/content/looks.ts`, read by the drawings and by the 3D people, so both always match. The blocky model stays and details are added on top (`src/world/students.ts`). Gestures, walks and ghost movement are in `src/world/motion.ts`.

## Camera

- The camera sits in the direction (0, 5, 9) from him and always looks at him. Field of view 40. Its distance along that direction shrinks from 12 m when calm to 5.5 m at anxiety 100.
- The fog far plane goes from 45 m to 12 m, following the same shrink as the distance.
- Replay camera: 14 m up, field of view 30, no fog.

## Hero frame

The hero frame is one still image from the real game camera. It is the image the team approves before any art is spread over the whole street. Build it with:

1. Fog, with the fog colour.
2. The shirt, in its pink with yellow flowers.
3. One ghost, with the rim-light shader and fading feet.
4. The therapist's warm window, visible through the fog.
5. The real game camera, at the position above.

Check it against the list above. The task is R2-2 in [roles/2-visuals.md](roles/2-visuals.md).

## HUD

The HUD has at most 4 elements on screen:

- Anxiety: his face and one bar, from green to red, like a health bar.
- Breath: a small bar at his feet.
- Clock: a phone lock screen.
- Sentence: large text above the ghost.

## Sound

- Heartbeat follows anxiety.
- Whispers play near ghosts.
- On a reveal, everything drops to one clear voice tone.
- In the replay, birds and traffic play.

## Accessibility

- No jump in brightness over the whole screen. Changes of light take a second or more.
- Reduced motion turns off camera shake and pulse.
- No information is given by colour alone.
- Text contrast is at least 4.5:1.
- A "relaxed breathing" switch doubles the good window.

## Budget

- 45 frames per second or more on a normal laptop.
- At most 200 draw calls.
- At most 500k triangles.
- At most 25 MB total download.

## Gate

One beautiful still frame in the real game camera is approved before art spreads to the whole street. This happens before the 15:30 gate in [SCHEDULE.md](SCHEDULE.md).

## Assets

- Licences: CC0 or MIT only.
- Each asset is listed in `CREDITS.md` with its source and licence when it is added.
- First choice of sources: Kenney, KayKit and Quaternius.
- Role 1 has a collected library on their machine and shares the picked files.
- The Kenney, KayKit and Quaternius packs can also be downloaded from their own sites.
