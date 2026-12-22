/** The people in the background. Extras.tsx moves them and writes at; the keyboard greets the nearest one. */
export const crowd = { at: [] as { x: number; z: number }[], near: -1, talking: -1, text: '', time: 0, greeted: new Set<number>() };

/** Says hi to the person beside him. True the first time for each person. */
export function greet(lines: readonly string[]): boolean {
  if (crowd.near < 0 || crowd.time > 0) return false;
  const who = crowd.near, first = !crowd.greeted.has(who);
  Object.assign(crowd, { talking: who, text: lines[(who * 7 + (first ? 0 : 3)) % lines.length], time: 3 });
  crowd.greeted.add(who);
  return first;
}
export function crowdTick(dt: number, p: { x: number; z: number }): void {
  if (crowd.time > 0 && (crowd.time -= dt) <= 0) crowd.talking = -1;
  let best = 1.9;
  crowd.near = -1;
  crowd.at.forEach((o, i) => { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < best) { best = d; crowd.near = i; } });
}
export function crowdReset(): void { Object.assign(crowd, { near: -1, talking: -1, text: '', time: 0 }); crowd.greeted.clear(); }
