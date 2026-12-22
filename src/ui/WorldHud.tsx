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

/** Shown while he is short of breath from running. */
function BreathRing({ view }: { view: HudState }) {
  if (view.breath >= 60) return null;
  const length = 2 * Math.PI * 60 * (view.breath / 100);
  return (
    <svg width="150" height="150" viewBox="-75 -75 150 150" aria-label="Breath" style={{ zoom: 'var(--ui, 1)' }}>
      <circle r="60" fill="none" stroke="#0C1016" strokeWidth="9" strokeDasharray={`${length} 400`} transform="rotate(-90)" />
      <circle r="60" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray={`${length} 400`} transform="rotate(-90)" />
    </svg>
  );
}

/** HUD parts that sit in the street. Render inside the <Canvas>. */
export function WorldHud({ view }: { view: HudState }) {
  const { player, speaker } = view;
  return (
    <>
      <Html position={[player.x, 0.9, player.z]} center style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
        <BreathRing view={view} />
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
