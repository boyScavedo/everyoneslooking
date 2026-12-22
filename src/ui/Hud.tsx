import type { HudState } from './hudState';
import './phone.css';

const PANEL = 'rgba(12, 16, 22, 0.88)';
const FONT = 'system-ui, sans-serif';

/** Ten minutes on the phone run out in 180 real seconds. */
export function timeLeft(elapsed: number): string {
  const seconds = Math.ceil((Math.max(0, 180 - elapsed) * 600) / 180);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

interface Props {
  view: HudState;
  messages?: { key: number; from: string; text: string }[];
  options?: readonly string[];
  onPick?: (i: number) => void;
}

/** Screen HUD: the anxiety bar and the phone with the clock and the class group. Place over the canvas. */
export function Hud({ view, messages = [], options, onPick }: Props) {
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
      <div className="ph">
        <div className="ph-notch" />
        <div className="ph-time"><b>{timeLeft(view.elapsed)}</b><span>until class</span></div>
        <div className="ph-group">Class group</div>
        <div className="ph-chat">
          {messages.map((m) => (
            <p key={m.key} className={m.from === 'You' ? 'ph-me' : undefined}>{m.from !== 'You' && <b>{m.from}</b>}{m.text}</p>
          ))}
        </div>
        {options && (
          <div className="ph-options">
            {options.map((text, i) => <button key={text} type="button" onClick={() => onPick?.(i)}><kbd>{i + 1}</kbd>{text}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}
