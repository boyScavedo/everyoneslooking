// Stand-in until task R1-1 creates src/shared/types.ts and the game store.
// Field names copy docs/CONTRACT.md. The store should hand this over at 10 Hz.
export interface HudState {
  elapsed: number; // seconds of the 180
  anxiety: number; // 0 to 100
  breath: number; // 0 to 100
  staying: { cycle: { step: 'in' | 'out'; progress: number; good: number } } | null;
  player: { x: number; z: number };
  /** The one ghost whose sentence is on screen. `lines[clarity]` is shown. */
  speaker: { x: number; z: number; clarity: 0 | 1 | 2 | 3; lines: [string, string, string, string] } | null;
}

/** Placeholder words. The real lines belong to role 3. */
export const fakeHud: HudState = {
  elapsed: 62,
  anxiety: 64,
  breath: 70,
  staying: null,
  player: { x: 57.6, z: 0.8 },
  speaker: {
    x: 60.9,
    z: -0.2,
    clarity: 0,
    lines: ['What are you WEARING?', 'What are you wearing today?', 'That is a bright shirt.', 'I love your shirt!'],
  },
};
