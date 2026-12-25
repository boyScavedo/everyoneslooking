import { useEffect, useRef, type PointerEvent } from 'react';
import { CAPTIONS } from '../content/story';
import { game, knock, pause, progress, sayHi, talk, touch } from '../game/run';
import { crowd } from '../game/crowd';
import { DOOR } from '../game/sim/map';
import { corner } from '../game/sim/step';
import { useLive } from './useLive';

const RING = 46; // how far the thumb pulls for a full step, in interface pixels
const RUN = 74; // past this he runs

/** What he can do right here: a key and a word for the keyboard, one button for the thumb. */
export function offer(): { act: '' | 'talk' | 'hi' | 'knock'; key: string; text: string } {
  const p = game.player, none = (text = '') => ({ act: '' as const, key: '', text });
  if (game.phase !== 'street' || talk.id) return none();
  if (game.ghosts.some((g) => g.mode !== 'human' && Math.hypot(g.x - p.x, g.z - p.z) < 2.2)) return { act: 'talk', key: 'Space', text: 'Talk' };
  if (corner.at >= 0) return none(corner.left[corner.at] > 1 ? 'Stay a moment. Nobody can see you here.' : CAPTIONS.quietDone);
  if (crowd.near >= 0 && crowd.time <= 0 && !crowd.greeted.has(crowd.near)) return { act: 'hi', key: 'E', text: 'Say hi' };
  if (!game.therapistUsed && Math.abs(p.x - DOOR.x) < 1.8 && p.z < -5.6) return { act: 'knock', key: 'Space', text: 'Knock' };
  if (progress.day === 1 && game.elapsed < 9) return none('touch' in document.documentElement.dataset ? 'Drag to walk. Pull further to run.' : 'WASD to walk, Shift to run');
  return none();
}

/** Walking with a thumb: put it down anywhere, pull, and pull further to run. Shown only on a touch screen. */
export function Touch() {
  const { act, text, on } = useLive(() => ({ ...offer(), on: !talk.id && !pause.on }), 60);
  const stick = useRef<HTMLDivElement>(null);
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const rest = () => {
    from.current = null;
    Object.assign(touch, { x: 0, z: 0, run: false });
    stick.current?.removeAttribute('style');
    stick.current?.classList.remove('tc-held', 'tc-run');
  };
  useEffect(() => { if (!on) rest(); return rest; }, [on]);
  if (!on) return null;

  const down = (e: PointerEvent) => {
    if (from.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const ui = Number(document.documentElement.style.getPropertyValue('--ui')) || 1;
    Object.assign(stick.current!.style, { left: e.clientX / ui + 'px', top: e.clientY / ui + 'px' });
    stick.current!.classList.add('tc-held');
  };
  const move = (e: PointerEvent) => {
    if (from.current?.id !== e.pointerId) return;
    const ui = Number(document.documentElement.style.getPropertyValue('--ui')) || 1;
    const x = (e.clientX - from.current.x) / ui, y = (e.clientY - from.current.y) / ui, far = Math.hypot(x, y), k = 1 / Math.max(far, RING);
    const still = far < 9; // a resting thumb is not a step
    Object.assign(touch, { x: still ? 0 : x * k, z: still ? 0 : y * k, run: far > RUN });
    stick.current!.style.setProperty('--dx', x * k * RING + 'px');
    stick.current!.style.setProperty('--dy', y * k * RING + 'px');
    stick.current!.classList.toggle('tc-run', touch.run);
  };
  const up = (e: PointerEvent) => { if (from.current?.id === e.pointerId) rest(); };
  return (
    <div className="tc">
      <div className="tc-pad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><div ref={stick} className="tc-stick"><i /></div></div>
      <button type="button" className="tc-pause" aria-label="Pause" onClick={(e) => { e.currentTarget.blur(); pause.on = true; }} />
      {act && <button key={act} type="button" className={'tc-act tc-' + act} onPointerDown={() => { if (act === 'hi') sayHi(); else knock(); }}>{text}</button>}
    </div>
  );
}
