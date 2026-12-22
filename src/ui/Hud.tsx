import type { HudState } from './hudState';
import { Compose } from './Compose';
import { Chat, wallClock, type Message } from './Phone';

/** Ten minutes on the phone run out in 180 real seconds. */
export function timeLeft(elapsed: number): string {
  const seconds = Math.ceil((Math.max(0, 180 - elapsed) * 600) / 180);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
const MOODS: [number, string, string][] = [[25, 'I am okay', '#8fe0c8'], [50, 'Shoulders up', '#ffd98a'], [75, 'Too loud', '#ff9e5e'], [101, 'I want to go home', '#ff5a6e']];

interface Props {
  view: HudState;
  messages?: Message[];
  options?: readonly string[];
  onPick?: (i: number) => void;
  open?: boolean;
  unread?: number;
  typing?: string;
  closed?: boolean;
  onToggle?: () => void;
  proud?: boolean;
}

/** Screen HUD: how afraid he is, and his phone. Place over the canvas. */
export function Hud({ view, messages = [], options, onPick, open = false, unread = 0, typing, closed, onToggle, proud }: Props) {
  const anxiety = Math.round(Math.min(100, Math.max(0, view.anxiety)));
  const [, mood, colour] = MOODS.find(([top]) => anxiety < top)!;
  const time = wallClock(view.elapsed), newest = messages[messages.length - 1];
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', overflow: 'hidden' }}>
      <div className="hd-fear">
        <p>Anxiety <span>{proud && anxiety < 50 ? 'Let them look' : mood}</span></p>
        <div className="hd-track" role="meter" aria-label="Anxiety" aria-valuenow={anxiety} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ transform: `scaleX(${anxiety / 100})`, background: colour }} />
        </div>
      </div>
      <div className={'ph-dock ' + (open ? 'ph-open' : 'ph-shut')}>
        <button type="button" className="ph-tab" onClick={(e) => { e.currentTarget.blur(); onToggle?.(); }}>
          {open ? 'Tab: put it away' : options ? 'Tab: answer them' : 'Tab: open the group'}{!open && unread > 0 && <b>{unread}</b>}
        </button>
        <div className="ph">
          <div className="ph-lock" aria-hidden={open}>
            <div className="ph-status" />
            <p className="ph-big">{time}</p>
            <p className="ph-left">class in {timeLeft(view.elapsed)}</p>
            {newest && <div key={messages.length} className="ph-note"><span><b>{newest.from}, class group</b>{newest.text}</span></div>}
          </div>
          <Chat
            title="Class group" sub={closed ? 'muted until class' : typing ? typing + ' is typing' : 'Sita, Maya, Hari and 6 more'} time={time} messages={messages.slice(-9)} typing={typing}
            footer={
              <div className="ph-foot">
                {options && !closed
                  ? options.map((text, i) => <button key={text} type="button" onClick={() => onPick?.(i)}><span>{i + 1}</span>{text}</button>)
                  : closed ? <p>Phones away. They want you to come in.</p> : <Compose open={open} />}
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
