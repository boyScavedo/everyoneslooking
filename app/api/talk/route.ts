import { ask, providers, tooMany } from '../../../src/ai/ask';
import { readRequest, readTalks, talkMessages, talksSchema } from '../../../src/ai/talk';
import { strangers } from '../../../src/content/story';
import { TALKS } from '../../../src/content/talks';

export const maxDuration = 30;

export async function POST(req: Request): Promise<Response> {
  const q = readRequest(await req.json().catch(() => null));
  const people = q?.people.map((meeting) => ({ meeting, who: strangers.find((s) => s.id === meeting.id)!, saved: TALKS[meeting.id]?.[meeting.meet] }));
  if (!q || !people || people.some((p) => !p.who || !p.saved)) return Response.json({ error: 'bad request' }, { status: 400 });
  const saved = (why: string) => Response.json({}, { headers: { 'x-source': 'saved', 'x-why': why } });
  if (tooMany(req, 20)) return saved('limit');
  // The example is somebody who is not in this list, so the model cannot copy it.
  const sample = TALKS[Object.keys(TALKS).find((id) => !q.people.some((p) => p.id === id))!][1];
  const ids = q.people.map((p) => p.id);
  const { value, by, why } = await ask({
    list: providers(process.env), messages: talkMessages(q.day, people, sample), schema: talksSchema(ids), maxTokens: 4000, ms: 25000,
    read: (text) => readTalks(text, people.map(({ meeting: { id, meet }, saved }) => ({ id, meet, saved }))),
  });
  if (!value) { console.warn('talk: saved lines,', why); return saved(why); }
  return Response.json(value, { headers: { 'x-source': 'ai', 'x-provider': by, 'x-why': why } });
}
