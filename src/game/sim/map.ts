/** The way to class, in metres. The simulation and the drawing both read this file. */
export const HALF = 7.4; // he can walk from z -HALF to HALF
export const GATE_X = 118;
export const GATE_HALF = 2.3; // half width of the opening in the college wall
export const DOOR = { x: 60, z: -7.6 }; // the therapist's door

/** Corners away from the crowd. Standing in one brings the fear down, until he has had enough of it. */
export const QUIET = [
  { name: 'Behind the fountain', x: 23, z: -6.9, r: 1.7 },
  { name: 'Behind the tea cart', x: 65.2, z: 6.9, r: 1.7 },
  { name: 'Under the last tree', x: 108.2, z: -6.4, r: 1.7 },
];

export type SolidKind = 'tree' | 'grove' | 'fountain' | 'bench' | 'table' | 'planter' | 'cart' | 'board';
export interface Solid { kind: SolidKind; x: number; z: number; r: number }

const all = (kind: SolidKind, r: number, spots: [number, number][]): Solid[] => spots.map(([x, z]) => ({ kind, x, z, r }));

/** Things nobody walks through. The middle of the way stays free. */
export const SOLIDS: Solid[] = [
  // Park, x 0 to 40
  ...all('grove', 1.5, [[9, 6.2], [20, 6.4], [34, 6.2], [37, -6]]),
  ...all('tree', 0.45, [[7, -5.6], [14, -6.2], [31, -5.4]]),
  ...all('planter', 0.6, [[15, 5], [28, 5.4]]),
  ...all('fountain', 2.1, [[23, -4]]),
  ...all('bench', 0.8, [[18.5, -6.6], [27.5, -6.6], [11, -6.7]]),
  // Tea yard, x 40 to 80
  ...all('table', 0.95, [[46, -5], [51.5, -3.6], [55, -6], [66, -5.4], [71, -3.8], [75.5, -6], [49, 5.4], [57.5, 4.6], [67, 5.6], [74, 4.8]]),
  ...all('cart', 1.3, [[62.5, 6]]),
  ...all('planter', 0.6, [[43, -6.8], [43, 6.6], [79, -6.8], [79, 6.6]]),
  // College courtyard, x 80 to 120
  ...all('tree', 0.45, [[86, -4.6], [94, -4.6], [102, -4.6], [110, -4.6]]),
  ...all('planter', 0.6, [[86, 4.6], [94, 4.6], [102, 4.6], [110, 4.6]]), // low on the camera side, so nothing hides him
  ...all('bench', 0.8, [[90, -5.6], [98, 5.6], [106, -5.6]]),
  ...all('board', 0.9, [[82.5, -5.4]]),
];

/** Moves a body of radius pad out of every solid. */
export function pushOut(o: { x: number; z: number }, pad: number): void {
  for (const s of SOLIDS) {
    const dx = o.x - s.x;
    const dz = o.z - s.z;
    const min = s.r + pad;
    const d = Math.hypot(dx, dz);
    if (d >= min) continue;
    if (d < 1e-6) { o.z = s.z + min; continue; }
    o.x = s.x + (dx / d) * min;
    o.z = s.z + (dz / d) * min;
  }
}
