// Stand-in until task R1-1 creates src/shared/types.ts. The shape copies docs/CONTRACT.md.
// TODO: import GameState from src/shared and keep only the sample values.
export interface ViewState {
  anxiety: number;
  player: { x: number; z: number; heading: number };
  ghosts: { strangerId: string; x: number; z: number; heading: number; size: number }[];
}

export const heroState: ViewState = {
  anxiety: 30,
  player: { x: 57.6, z: 0.8, heading: Math.PI * 0.17 },
  ghosts: [{ strangerId: 'sample', x: 60.9, z: -0.2, heading: -Math.PI * 0.22, size: 1 }],
};
