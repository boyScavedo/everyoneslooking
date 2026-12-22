import type { Talk, TalkRequest } from './talk';

/** Asks the server for a talk made for this moment. Null means: use the saved one. */
export async function getTalk(q: TalkRequest): Promise<Talk | null> {
  try {
    const res = await fetch('/api/talk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q), signal: AbortSignal.timeout(13000) });
    return res.ok && res.headers.get('x-source') === 'ai' ? ((await res.json()) as Talk) : null;
  } catch {
    return null;
  }
}
