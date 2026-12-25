import type { Talk } from '../shared/types';
import type { Say, SayRequest, TalkRequest } from './talk';

async function post<T>(url: string, body: unknown, ms: number): Promise<T | null> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    if (res.ok && res.headers.get('x-source') === 'ai') return (await res.json()) as T;
    console.info('AI:', url, 'saved lines are used,', res.headers.get('x-why') ?? 'status ' + res.status);
  } catch { /* offline or too slow */ }
  return null;
}
/** Talks written for the next people on his way, by person. Null means: use the saved ones. */
export const getTalks = (q: TalkRequest) => post<Record<string, Talk>>('/api/talk', q, 28000);
/** The answer to something the player typed, or null. */
export const getSay = (q: SayRequest) => post<Say>('/api/say', q, 12000);
