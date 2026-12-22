import { Html } from '@react-three/drei';
import type { HudState } from './hudState';

/** The ring grows while he holds Space and shrinks on release. Outside a stay it shows breath left. */
function BreathRing({ view }: { view: HudState }) {
  const cycle = view.staying?.cycle;
  if (!cycle && view.breath >= 100) return null;
  const full = 100;
  const radius = cycle ? 58 + (full - 58) * (cycle.step === 'in' ? cycle.progress : 1 - cycle.progress) : full;
  const length = 2 * Math.PI * radius;
  const share = cycle ? 1 : view.breath / 100;
  return (
    <svg width="220" height="250" viewBox="-110 -110 220 250" aria-label={cycle ? `Breathe ${cycle.step}` : 'Breath'}>
      {/* The dashed circle marks the full size to release at. */}
      {cycle && <circle r={full} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 6" />}
      <circle
        r={radius}
        fill="none"
        stroke="#0C1016"
        strokeWidth="11"
        strokeDasharray={`${length * share} ${length}`}
        transform="rotate(-90)"
      />
      <circle r={radius} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray={`${length * share} ${length}`} transform="rotate(-90)" />
      {cycle &&
        [0, 1, 2].map((i) => (
          <circle key={i} cx={(i - 1) * 24} cy={full + 22} r="8" fill={i < cycle.good ? '#fff' : '#0C1016'} stroke="#fff" strokeWidth="3" />
        ))}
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
              width: 'max-content', maxWidth: 420, padding: '10px 18px', borderRadius: 14, textAlign: 'center',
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
