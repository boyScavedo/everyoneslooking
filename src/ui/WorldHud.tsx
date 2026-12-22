import { Html } from '@react-three/drei';
import type { HudState } from './hudState';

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
        <Html position={[speaker.x, 3.1, speaker.z]} center style={{ pointerEvents: 'none' }} zIndexRange={[20, 11]}>
          <div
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
