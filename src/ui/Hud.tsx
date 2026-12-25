import type { CSSProperties } from 'react';
import type { HudState } from './hudState';
import { Portrait, type Mood } from './Art';
import { Compose } from './Compose';
import { Chat, wallClock, type Message } from './Phone';

/** Ten minutes on the phone run out in 180 real seconds. */
export function timeLeft(elapsed: number): string {
  const seconds = Math.ceil((Math.max(0, 180 - elapsed) * 600) / 180);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
// Up to this much: the colour of the bar and his face.
const MOODS: [number, string, Mood][] = [[25, '#3fc48a', 'hopeful'], [50, '#ffc22e', 'shy'], [75, '#ff8126', 'worried'], [101, '#f5264f', 'scared']];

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
  const [, colour, face] = MOODS.find(([top]) => anxiety < top)!;
  const time = wallClock(view.elapsed), newest = messages[messages.length - 1];
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', overflow: 'hidden' }}>
      <div className={'hd-fear' + (anxiety >= 75 ? ' hd-loud' : '')} role="meter" aria-label="Anxiety" aria-valuenow={anxiety} aria-valuemin={0} aria-valuemax={100} style={{ '--fear': anxiety + '%', '--had': anxiety + '%', '--tint': colour } as CSSProperties}>
        <div className="hd-face"><Portrait mood={proud && anxiety < 50 ? 'proud' : face} /></div>
        <div><b>Anxiety</b><div className="hd-bar"><s /><i /></div></div>
      </div>
      {/* The newest message, for a moment, beside the phone in the corner */}
      {!open && <div className="ph-side">
        {newest && newest.from !== 'You' && <p key={messages.length} className="ph-toast"><b>{newest.from}</b> {newest.text}</p>}
        <span className={options ? 'ph-ask' : undefined}><kbd className="st-key">Tab</kbd>{options && 'answer'}</span>
      </div>}
      <div className={'ph-dock ' + (open ? 'ph-open' : 'ph-shut')}>
        <button type="button" className="ph-tab" onClick={(e) => { e.currentTarget.blur(); onToggle?.(); }}>
          {open ? <><kbd className="st-key">Tab</kbd>Put it away</> : <span>Open the class group</span>}{!open && unread > 0 && <b>{unread}</b>}
        </button>
        <div className="ph">
          <div className="ph-lock" aria-hidden={open}>
            <div className="ph-status" />
            <p className="ph-big">{time}</p>
            <p className="ph-left">{timeLeft(view.elapsed)} left</p>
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
