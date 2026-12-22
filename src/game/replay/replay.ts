import type { ChatMessage, GameEvent, Outcome, ReplayFrame, ReplayMoment, Stranger } from '../../shared/types';

/** Length of one moment in frames, recorded at 10 per second. */
export const CLIP = 50;
const LEAD = 32; // frames shown before the event

/** The best moments of a run: at most 3, never overlapping, in the order they happened. */
export function pickMoments(frames: ReplayFrame[], events: GameEvent[], strangers: Stranger[]): ReplayMoment[] {
  if (!frames.length) return [];
  const last = frames.length - 1;
  const found: { score: number; from: number; to: number; reason: ReplayMoment['reason']; strangerId: string | null }[] = [];
  for (const e of events) {
    let score = 0;
    let reason: ReplayMoment['reason'] = 'fled';
    let strangerId: string | null = null;
    let at = frames.findIndex((f) => f.t >= e.t);
    if (at < 0) at = last;
    if (e.type === 'ended' && e.outcome === 'home') {
      score = 5;
      reason = 'home';
      const f = frames[last];
      const d = (g: { x: number; z: number }) => Math.hypot(g.x - f.player.x, g.z - f.player.z);
      strangerId = [...f.ghosts].sort((a, b) => d(a) - d(b))[0]?.strangerId ?? null;
    } else if (e.type === 'fled') {
      score = strangers.find((s) => s.id === e.strangerId)?.kind === 'kind' ? 4 : 3;
      strangerId = e.strangerId;
    } else if (e.type === 'revealed') {
      score = 2;
      reason = 'revealed';
      strangerId = e.strangerId;
    } else continue;
    const from = Math.max(0, Math.min(at - LEAD, last - CLIP));
    found.push({ score, from, to: Math.min(last, from + CLIP), reason, strangerId });
  }
  found.sort((a, b) => b.score - a.score || a.from - b.from);
  const picked: typeof found = [];
  for (const m of found) {
    if (picked.length < 3 && picked.every((p) => m.from >= p.to || m.to <= p.from)) picked.push(m);
  }
  return picked
    .sort((a, b) => a.from - b.from)
    .map((m) => ({ from: frames[m.from].t, to: frames[m.to].t, reason: m.reason, strangerId: m.strangerId }));
}

const FLED = [
  (line: string) => `I said "${line}" and bro just RAN`,
  (line: string) => `all I said was "${line}"`,
  () => 'is it my face? he went full sprint',
];
const STAYED = [
  () => 'he stopped, took three breaths, and we talked. nice kid',
  () => 'he was so nervous. he stayed anyway. respect',
  () => 'we said hi. that was it. it was nice',
];
const LAST: Record<Outcome, string> = {
  class: 'he made it to class, I saw him go in',
  home: 'he went home. someone save him a seat tomorrow',
  late: 'class started without him. tomorrow then',
};

/** Saved group chat, 4 to 6 messages from what really happened. Used when there is no AI answer. */
export function writeChat(events: GameEvent[], strangers: Stranger[], outcome: Outcome): ChatMessage[] {
  const by = (id: string) => strangers.find((s) => s.id === id);
  const out: ChatMessage[] = [];
  let fled = 0;
  let stayed = 0;
  for (const e of events) {
    if (e.type !== 'fled' && e.type !== 'revealed') continue;
    const s = by(e.strangerId);
    if (!s || out.some((m) => m.from === s.name)) continue;
    if (e.type === 'fled' && fled < 2) out.push({ from: s.name, text: FLED[fled++](s.lines[3]) });
    if (e.type === 'revealed' && stayed < 2) out.push({ from: s.name, text: STAYED[stayed++]() });
  }
  const rest = strangers.filter((s) => !out.some((m) => m.from === s.name)).map((s) => s.name);
  out.push({ from: rest[0] ?? 'Sita', text: 'wait, the one in the pink shirt?' });
  if (out.length < 5) out.push({ from: rest[1] ?? 'Gita', text: 'honestly? great shirt' });
  if (out.length < 3) out.push({ from: rest[3] ?? 'Hari', text: 'nobody was even looking at him' });
  out.push({ from: rest[2] ?? 'Maya', text: LAST[outcome] });
  return out;
}
