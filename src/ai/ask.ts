import type { Message } from './talk';

export interface Provider { name: string; url: string; key: string; model: string; format: 'schema' | 'json' | 'none' }

/** Tried in this order. Groq counts its limits per model, so its three models are three chances. One without a key is left out. */
export function providers(env: Record<string, string | undefined>): Provider[] {
  const groq = (model: string): Provider => ({ name: 'groq', url: 'https://api.groq.com/openai/v1', key: env.GROQ_API_KEY ?? '', model, format: 'schema' });
  return [
    ...new Set([env.GROQ_MODEL || 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']),
  ].map(groq).concat(
    { name: 'mistral', url: 'https://api.mistral.ai/v1', key: env.MISTRAL_API_KEY ?? '', model: env.MISTRAL_MODEL || 'mistral-small-latest', format: 'json' },
    { name: 'openrouter', url: 'https://openrouter.ai/api/v1', key: env.OPENROUTER_API_KEY ?? '', model: env.OPENROUTER_MODEL || 'openrouter/free', format: 'none' },
  ).map((p) => ({ ...p, key: p.key.trim() })).filter((p) => p.key);
}

export interface Answer<T> { value: T | null; by: string; why: string }

/**
 * Asks one provider after the other until read() accepts an answer. ms is the time for all of them together.
 * why says what went wrong on the way, in fixed words only, so it can be sent to the browser.
 */
export async function ask<T>(o: {
  list: Provider[]; messages: Message[]; schema: object; read: (text: string) => T | null; maxTokens: number; ms: number; get?: typeof fetch;
}): Promise<Answer<T>> {
  const why: string[] = [], refused = new Set<string>(), end = Date.now() + o.ms;
  if (!o.list.length) return { value: null, by: '', why: 'no-key' };
  for (const p of o.list) {
    const left = end - Date.now();
    if (left < 1500) { why.push('out-of-time'); break; }
    if (refused.has(p.name)) continue;
    const note = (what: string) => { why.push(p.name + ':' + what); };
    try {
      const oss = p.model.startsWith('openai/gpt-oss') && p.name === 'groq';
      const res = await (o.get ?? fetch)(p.url + '/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key },
        body: JSON.stringify({
          model: p.model,
          messages: p.format === 'schema' ? o.messages : [...o.messages, { role: 'user', content: 'Return only JSON that fits this schema: ' + JSON.stringify(o.schema) }],
          temperature: 0.9,
          max_tokens: o.maxTokens,
          ...(oss ? { reasoning_effort: 'low', include_reasoning: false } : {}),
          ...(p.format === 'schema' ? { response_format: { type: 'json_schema', json_schema: { name: 'lines', strict: true, schema: o.schema } } } : p.format === 'json' ? { response_format: { type: 'json_object' } } : {}),
        }),
        signal: AbortSignal.timeout(Math.min(left, o.ms * 0.6)),
      });
      if (!res.ok) {
        note('http-' + res.status);
        if (res.status === 401 || res.status === 403) refused.add(p.name); // the key is the same for the next model
        continue;
      }
      const value = o.read(((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? '');
      if (value) return { value, by: p.name + '/' + p.model.split('/').at(-1), why: why.join(' ') };
      note('unusable');
    } catch (e) {
      note(e instanceof Error && e.name === 'TimeoutError' ? 'slow' : 'failed');
    }
  }
  return { value: null, by: '', why: why.join(' ') };
}

// shortcut: counted per server instance, use a shared store if the game ever gets real traffic
const hits = new Map<string, { n: number; since: number }>();
export function tooMany(req: Request, max: number): boolean {
  const address = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local', now = Date.now(), h = hits.get(address);
  if (h && now - h.since < 60_000) return ++h.n > max;
  if (hits.size > 1000) hits.clear();
  hits.set(address, { n: 1, since: now });
  return false;
}
