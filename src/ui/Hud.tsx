import type { HudState } from './hudState';

const PANEL = 'rgba(12, 16, 22, 0.88)';
const FONT = 'system-ui, sans-serif';

/** Ten minutes on the phone run out in 180 real seconds. */
export function timeLeft(elapsed: number): string {
  const seconds = Math.ceil((Math.max(0, 180 - elapsed) * 600) / 180);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Screen HUD: the anxiety bar and the clock. Place over the canvas. */
export function Hud({ view }: { view: HudState }) {
  const anxiety = Math.round(Math.min(100, Math.max(0, view.anxiety)));
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: FONT, color: '#fff' }}>
      <div style={{ position: 'absolute', left: 24, top: 24, width: 320, padding: '12px 16px', borderRadius: 12, background: PANEL }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 600 }}>
          <span>Anxiety</span>
          <span>{anxiety}</span>
        </div>
        <div
          role="meter"
          aria-label="Anxiety"
          aria-valuenow={anxiety}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ marginTop: 8, height: 16, borderRadius: 8, background: '#3A4450', overflow: 'hidden' }}
        >
          <div style={{ width: `${anxiety}%`, height: '100%', background: '#E8EEF4' }} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute', right: 24, bottom: 24, width: 132, height: 200, borderRadius: 24,
          border: '4px solid #05070B', background: PANEL, textAlign: 'center',
        }}
      >
        <div style={{ width: 44, height: 12, borderRadius: 6, background: '#05070B', margin: '8px auto 28px' }} />
        <div style={{ fontSize: 44, fontWeight: 300, fontVariantNumeric: 'tabular-nums' }}>{timeLeft(view.elapsed)}</div>
        <div style={{ fontSize: 16 }}>until class</div>
      </div>
    </div>
  );
}
