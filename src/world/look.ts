/** Values from docs/LOOK.md. Change them there first. */
export const COLOURS = {
  skin: '#E3AC82', // his, the same as in src/ui/Art.tsx
  fog: '#8FA0AE',
  asphalt: '#2B333C',
  ghostRim: '#CFE3F2',
  shirt: '#FF2E7E',
  flower: '#FFD93D',
  window: '#FFC46B',
} as const;

export const CAMERA = {
  direction: [0, 5, 9] as const,
  fov: 40,
  calmDistance: 12,
  panicDistance: 5.5,
  calmFogFar: 45,
  panicFogFar: 12,
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Camera distance and fog far plane share one shrink, driven by anxiety 0 to 100. */
export function anxietyView(anxiety: number) {
  const t = Math.min(1, Math.max(0, anxiety / 100));
  return {
    distance: mix(CAMERA.calmDistance, CAMERA.panicDistance, t),
    fogFar: mix(CAMERA.calmFogFar, CAMERA.panicFogFar, t),
  };
}
