import { Html } from '@react-three/drei';
import { Vector3, type Camera, type Object3D } from 'three';
import { game, phone, talk } from '../game/run';
import type { HudState } from './hudState';

const spot = new Vector3();
/** Above the speaker, but never cut off by the edge of the window. */
function inside(el: Object3D, camera: Camera, size: { width: number; height: number }): [number, number] {
  spot.setFromMatrixPosition(el.matrixWorld).project(camera);
  const x = (spot.x + 1) * size.width / 2, y = (1 - spot.y) * size.height / 2, tall = size.height > size.width;
  const ui = Number(document.documentElement.style.getPropertyValue('--ui')) || 1, half = Math.min(135 * ui, size.width * 0.4);
  const right = phone.open && !talk.id && !tall ? 335 * ui : 0; // keep clear of the open phone
  // High up on the left is his own face, so a bubble there moves over to the side.
  const up = tall || game.phase === 'replay' ? 0 : Math.min(1, Math.max(0, (120 * ui - y) / (50 * ui)));
  const top = Math.max((tall || game.phase === 'replay' ? 112 : 40) * ui, y);
  return [Math.max(half + 8 + up * 190 * ui, Math.min(size.width - right - half - 8, x)), top];
}

/** A small bar at his feet while he runs, never over his face. It turns orange when he is nearly out of breath. */
function Breath({ view }: { view: HudState }) {
  const low = view.breath < 35;
  return (
    <div role="meter" aria-label="Breath" aria-valuenow={Math.round(view.breath)} style={{ zoom: 'var(--ui, 1)', opacity: view.breath < 92 ? 1 : 0, transition: 'opacity 0.25s', width: 62, padding: 2, borderRadius: 7, background: 'rgba(12, 16, 22, 0.72)' }}>
      <div style={{ height: 5, borderRadius: 4, background: low ? '#ff9f5a' : '#fff6e0', transformOrigin: 'left', width: Math.max(7, view.breath) + '%', transition: 'width 0.15s linear, background 0.25s' }} />
    </div>
  );
}

/** HUD parts that sit in the street. Render inside the <Canvas>. */
export function WorldHud({ view }: { view: HudState }) {
  const { player, speaker } = view;
  return (
    <>
      <Html position={[player.x, 0, player.z + 0.75]} center style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
        <Breath view={view} />
      </Html>
      {speaker && (
        <Html position={[speaker.x, 3.1, speaker.z]} calculatePosition={inside} center style={{ pointerEvents: 'none' }} zIndexRange={[20, 11]}>
          <div
            key={speaker.clarity === 3 ? 'real' : 'heard'}
            className={'wh-say ' + (speaker.clarity === 3 ? 'wh-real' : 'wh-mind')}
          >
            {speaker.lines[speaker.clarity]}
          </div>
        </Html>
      )}
    </>
  );
}
