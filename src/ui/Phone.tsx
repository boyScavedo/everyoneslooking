import type { ReactNode } from 'react';
import { LOOKS } from '../content/looks';
import { Head } from './Art';
import './phone.css';

export interface Message { from: string; text: string }
const SKIN: Record<string, string> = { Sita: '#c2517a', Maya: '#7a63b8', Hari: '#b4622d', Suman: '#2f7d6b', Gita: '#3f73b0', Ram: '#8a7420', Bishnu: '#5d6b78', Anita: '#a8483f' };
const Face = ({ name }: { name: string }) => <i className="ph-face" style={{ background: SKIN[name] ?? '#5d6b78' }}>{LOOKS[name.toLowerCase()] ? <Head who={name.toLowerCase()} /> : name[0]}</i>;

/** The clock on the phone. Class starts at ten. */
export function wallClock(elapsed: number): string {
  const m = 50 + Math.floor(Math.min(180, Math.max(0, elapsed)) / 18);
  return m >= 60 ? '10:00' : '9:' + m;
}

function Status({ time }: { time: string }) {
  return (
    <div className="ph-status">
      <b>{time}</b>
      <svg width="46" height="12" viewBox="0 0 46 12" aria-hidden="true" fill="currentColor">
        <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2" width="3" height="10" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" opacity="0.3" />
        <rect x="23.5" y="0.5" width="19" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.5" /><rect x="25" y="2" width="7" height="8" rx="1.5" /><rect x="44" y="4" width="2" height="4" rx="1" opacity="0.5" />
      </svg>
    </div>
  );
}

interface Props {
  title: string;
  sub: string;
  time: string;
  messages: Message[];
  typing?: string;
  footer?: ReactNode;
  stagger?: boolean; // messages arrive one after another
}
/** One chat on his phone. Used in the morning, on the street and after class. */
export function Chat({ title, sub, time, messages, typing, footer, stagger }: Props) {
  return (
    <div className="ph-app">
      <Status time={time} />
      <header className="ph-head"><Face name={title === 'Sita' ? 'Sita' : 'Class'} /><span><b>{title}</b><small>{sub}</small></span></header>
      <div className="ph-chat">
        {messages.map((m, i) => {
          const me = m.from === 'You', first = messages[i - 1]?.from !== m.from, last = messages[i + 1]?.from !== m.from;
          return (
            <div key={i} className={'ph-row' + (me ? ' ph-me' : '') + (last ? ' ph-last' : '')} style={stagger ? { animationDelay: 0.3 + i * 0.55 + 's' } : undefined}>
              {!me && (last ? <Face name={m.from} /> : <i className="ph-face ph-gap" />)}
              <p>{first && !me && title !== 'Sita' && <b style={{ color: SKIN[m.from] }}>{m.from}</b>}{m.text}</p>
            </div>
          );
        })}
        {typing && <div className="ph-row ph-last"><Face name={typing} /><p className="ph-dots" aria-label={typing + ' is typing'}><i /><i /><i /></p></div>}
      </div>
      {footer}
      <div className="ph-bar" />
    </div>
  );
}
