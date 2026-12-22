import type { Stranger } from '../shared/types';

/** Three things he can say, and what the person says back to each. */
export interface Round {
  replies: [string, string, string];
  answers: [string, string, string];
}
/** A talk is three rounds. */
export interface Talk { rounds: [Round, Round, Round] }

/** Known ids and small numbers only. No text from the player ever reaches the model. */
export interface TalkRequest {
  id: string;
  day: number; // 1 to 99
  fear: number; // 0 to 100
  avoided: number; // people he walked around today, 0 to 8
  arrivals: number; // times he reached class, 0 to 99
  known: boolean; // he has met this person before
}

const BANNED = /\b(die|dies|died|dead|death|kill\w*|suicid\w*|ugly|fat|stupid|caste)\b|https?:|[<>{}]/i;

export function readRequest(v: unknown): TalkRequest | null {
  const o = v as TalkRequest | null;
  const whole = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || typeof o.known !== 'boolean') return null;
  if (!whole(o.day, 1, 99) || !whole(o.fear, 0, 100) || !whole(o.avoided, 0, 8) || !whole(o.arrivals, 0, 99)) return null;
  return { id: o.id, day: o.day, fear: o.fear, avoided: o.avoided, arrivals: o.arrivals, known: o.known };
}

/** The model's answer, or null when anything about it is wrong. */
export function readTalk(text: string): Talk | null {
  try {
    const o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Talk;
    const three = (list: unknown, max: number) => {
      if (!Array.isArray(list) || list.length !== 3) return null;
      const out = list.map((s) => (typeof s === 'string' ? s.trim() : ''));
      return out.every((s) => s && s.length <= max && !BANNED.test(s)) ? (out as Round['replies']) : null;
    };
    if (!Array.isArray(o.rounds) || o.rounds.length !== 3) return null;
    const rounds = o.rounds.map((r) => {
      const replies = three(r?.replies, 60), answers = three(r?.answers, 110);
      return replies && answers ? { replies, answers } : null;
    });
    return rounds.every((r) => r) ? { rounds: rounds as Talk['rounds'] } : null;
  } catch {
    return null;
  }
}

const SYSTEM = `You write spoken lines for "Everyone's Looking", a gentle game about social anxiety, set on a street in Nepal.
A shy student in a pink flower shirt walks to class. He hears friendly remarks as attacks. He has just stopped in front of one person.
Write a talk of three rounds. In each round give three things he could say, and what the person answers to each.
In round 1 he still hears the attack and answers that. In round 2 it starts to sound friendly. In round 3 he understands what was really said.
Give the person one small, real reason to talk: they need a thing, a fact, an opinion or company. All three rounds are about that one thing.
Every answer in rounds 1 and 2 first reacts to what he just said, then ends with a question. All three answers of a round end with the same question.
The three replies of the next round all answer that question directly. Never change the subject.
In round 3 something small gets settled: a plan, a favour, a joke they now share.
Example: "Is it that bad?" / "Bad? No! Where did you get it?" then "My aunt's shop." / "My sister marries on Saturday. Are there more?" then "I'll ask her." / "You just saved me from a grey suit." Do not copy the example.
Reply 1 is honest about being nervous. Reply 2 is light and a little funny. Reply 3 pushes the person away out of fear: cold, defensive or a small lie. It must be clear from the words that it is the bad choice.
After reply 3 the person sounds hurt or confused, never cruel, and in rounds 1 and 2 still asks the question.
Plain everyday English, like real people talk. Specific, warm, sometimes funny. No sayings, no life lessons, no advice, no therapy talk, no emojis, no quotation marks inside the lines.
Replies: at most 45 characters. Answers: at most 90 characters.
Never mention body, religion, caste, gender, self-harm, violence or death. A rude person stays mildly rude, never cruel.
Return only JSON: {"rounds":[{"replies":["","",""],"answers":["","",""]},{"replies":["","",""],"answers":["","",""]},{"replies":["","",""],"answers":["","",""]}]}`;

export function buildMessages(who: Stranger, q: TalkRequest): { role: 'system' | 'user'; content: string }[] {
  const where = { lane: 'in the park', teaShop: 'at the tea yard', college: 'at the college' }[who.place];
  const nature = who.id === 'sita' ? 'the classmate who keeps a seat for him' : who.kind === 'rude' ? 'busy and a bit rude' : 'friendly';
  const facts = [
    `Person: ${who.name}, ${where}, ${nature}.`,
    `He heard: "${who.lines[0]}" What was really said: "${who.lines[3]}"`,
    `It is day ${q.day}. His fear right now is ${q.fear} of 100.`,
    q.known ? 'They have talked on an earlier day, and the person remembers him.' : 'They have never talked before.',
    q.avoided ? `He walked around ${q.avoided} other people today before he stopped for this one.` : 'He has not avoided anybody today.',
  ];
  return [{ role: 'system', content: SYSTEM }, { role: 'user', content: facts.join('\n') }];
}
