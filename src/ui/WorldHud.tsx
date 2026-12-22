import { Html } from '@react-three/drei';
import { Vector3, type Camera, type Object3D } from 'three';
import { phone, talk } from '../game/run';
import type { HudState } from './hudState';

const spot = new Vector3();
/** Above the speaker, but never cut off by the edge of the window. */
function inside(el: Object3D, camera: Camera, size: { width: number; height: number }): [number, number] {
  spot.setFromMatrixPosition(el.matrixWorld).project(camera);
  const x = (spot.x + 1) * size.width / 2, y = (1 - spot.y) * size.height / 2, edge = size.width * 0.19;
  const ui = Number(document.documentElement.style.getPropertyValue('--ui')) || 1, right = phone.open && !talk.id ? 335 * ui : 0; // keep clear of the open phone
  return [Math.min(size.width - right - edge, Math.max(edge, x)), Math.max(size.height * 0.1, y)];
}

/** A small bar at his feet while he runs, never over his face. It turns orange when he is nearly out of breath. */
function Breath({ view }: { view: HudState }) {
  const low = view.breath < 35;
  return (
    <div role="meter" aria-label="Breath" aria-valuenow={Math.round(view.breath)} style={{ zoom: 'var(--ui, 1)', opacity: view.breath < 92 ? 1 : 0, transition: 'opacity 0.25s', width: 92, padding: 3, borderRadius: 9, background: 'rgba(12, 16, 22, 0.72)' }}>
      <div style={{ height: 7, borderRadius: 5, background: low ? '#ff9f5a' : '#fff6e0', transformOrigin: 'left', width: Math.max(7, view.breath) + '%', transition: 'width 0.15s linear, background 0.25s' }} />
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
            className="wh-say"
            style={{
              zoom: 'var(--ui, 1)', width: 'max-content', maxWidth: 420, padding: '10px 18px', borderRadius: 14, textAlign: 'center',
              background: 'rgba(12, 16, 22, 0.88)', color: '#fff', font: '700 30px/1.25 system-ui, sans-serif',
            }}
          >
            {speaker.lines[speaker.clarity]}
          </div>
        </Html>
      )}
    </>
  );
}
