import { ask, providers, tooMany } from '../../../src/ai/ask';
import { needsCare, readReply, readSay, sayMessages, saySchema } from '../../../src/ai/talk';
import { strangers } from '../../../src/content/story';
import { TALKS } from '../../../src/content/talks';

export const maxDuration = 15;

/** Answers what the player typed. Without an answer the game goes on with its three replies. */
export async function POST(req: Request): Promise<Response> {
  const q = readSay(await req.json().catch(() => null)), who = strangers.find((s) => s.id === q?.id);
  if (!q || !who || needsCare(q.text)) return Response.json({ error: 'bad request' }, { status: 400 });
  const none = (why: string) => Response.json({}, { headers: { 'x-source': 'saved', 'x-why': why } });
  if (tooMany(req, 20)) return none('limit');
  const { value, by, why } = await ask({ list: providers(process.env), messages: sayMessages(q, who, TALKS[who.id][q.meet]), schema: saySchema, read: readReply, maxTokens: 1200, ms: 10000 });
  if (!value) { console.warn('say: no answer,', why); return none(why); }
  return Response.json(value, { headers: { 'x-source': 'ai', 'x-provider': by } });
}
