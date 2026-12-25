import { fx } from '../game/run';

/** What the player set on the settings page, kept in this browser. */
export const settings = { music: 0.7, sound: 1, size: 1, shake: 1 };
const KEY = 'everyoneslooking:settings:v1';
/** The interface grows with the window, so it stays readable at any browser zoom. */
function fit(): void {
  // A phone held upright, a phone on its side, or everything else.
  const shape = innerHeight > innerWidth ? 'tall' : innerHeight < 500 ? 'short' : 'wide', root = document.documentElement, s = root.style;
  const ui = (shape === 'tall' ? Math.min(innerWidth / 430, innerHeight / 760) : shape === 'short' ? innerHeight / 440 : Math.max(0.6, Math.min(innerWidth / 1180, innerHeight / 620))) * settings.size;
  root.dataset.shape = shape;
  s.setProperty('--ui', ui.toFixed(3));
  s.setProperty('--vw', innerWidth / 100 / ui + 'px');
  s.setProperty('--vh', innerHeight / 100 / ui + 'px');
  fx.shake = settings.shake;
}
export function change(part: Partial<typeof settings>): void {
  Object.assign(settings, part);
  fit();
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private window */ }
}
export function startSettings(): () => void {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    for (const k of Object.keys(settings) as (keyof typeof settings)[]) {
      const v = saved[k];
      if (typeof v === 'number' && v >= 0 && v <= 1.3) settings[k] = v;
    }
    settings.size = Math.max(0.8, settings.size);
  } catch { /* damaged or blocked, keep the defaults */ }
  fit();
  // The thumb controls show up on a touch screen, or with the first touch on a laptop that has one.
  const touched = (e?: PointerEvent) => { if (!e || e.pointerType === 'touch') document.documentElement.dataset.touch = ''; };
  if (matchMedia('(pointer: coarse)').matches) touched();
  addEventListener('resize', fit);
  addEventListener('pointerdown', touched);
  return () => { removeEventListener('resize', fit); removeEventListener('pointerdown', touched); };
}
