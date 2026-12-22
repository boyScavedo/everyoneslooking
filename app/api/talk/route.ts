import { buildMessages, readRequest, readTalk } from '../../../src/ai/talk';
import { GATE_LINES, TALKS, strangers } from '../../../src/content/story';

export const maxDuration = 25;

/** Tried in this order. One without a key is skipped, one that fails or is slow hands over to the next, and the saved talk is always last. */
const chain = () => [
  { name: 'groq', url: 'https://api.groq.com/openai/v1', key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b' },
  { name: 'mistral', url: 'https://api.mistral.ai/v1', key: process.env.MISTRAL_API_KEY, model: process.env.MISTRAL_MODEL || 'mistral-small-latest' },
  { name: 'openrouter', url: 'https://openrouter.ai/api/v1', key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL || 'openrouter/free' },
].filter((p) => p.key);

// shortcut: counted per server instance, use a shared store if the game ever gets real traffic
const hits = new Map<string, { n: number; since: number }>();
function tooMany(address: string): boolean {
  const now = Date.now();
  const h = hits.get(address);
  if (h && now - h.since < 60_000) return ++h.n > 20;
  if (hits.size > 1000) hits.clear();
  hits.set(address, { n: 1, since: now });
  return false;
}

export async function POST(req: Request): Promise<Response> {
  const q = readRequest(await req.json().catch(() => null));
  const who = strangers.find((s) => s.id === q?.id);
  if (!q || !who) return Response.json({ error: 'bad request' }, { status: 400 });
  const saved = () => Response.json(TALKS[who.id], { headers: { 'x-source': 'saved' } });
  const providers = chain();
  if (!providers.length || tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local')) return saved();
  const person = who.id === 'sita' ? { ...who, lines: GATE_LINES[Math.min(q.arrivals, GATE_LINES.length - 1)] } : who;
  const messages = buildMessages(person, q);
  for (const p of providers) {
    try {
      const res = await fetch(p.url + '/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + p.key },
        body: JSON.stringify({ model: p.model, messages, temperature: 0.9, max_tokens: 2500 }),
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) throw new Error('answered ' + res.status);
      const talk = readTalk(((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? '');
      if (!talk) throw new Error('unusable answer');
      return Response.json(talk, { headers: { 'x-source': 'ai', 'x-provider': p.name } });
    } catch (e) {
      console.warn('talk:', p.name, e instanceof Error ? e.message : 'failed');
    }
  }
  return saved();
}
