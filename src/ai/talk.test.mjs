import test from 'node:test';
import assert from 'node:assert/strict';
import { needsCare, readReply, readRequest, readSay, readTalks, talkMessages, talksSchema } from './talk.ts';
import { ask, providers } from './ask.ts';
import { AFTER, FEED, strangers } from '../content/story.ts';
import { TALKS } from '../content/talks.ts';

const trio = { honest: 'a', light: 'b', cold: 'c' };
const node = { said: 'x', heard: 'y', replies: trio, then: trio };
const person = { opening: { attack: 'A', quieter: 'B', half_true: 'C', truth: 'D' }, replies: trio, after_honest: node, after_light: node, after_cold: 'bye' };
const saved = TALKS.ram[1];
const read = (o, meet = 1) => readTalks(typeof o === 'string' ? o : JSON.stringify(o), [{ id: 'ram', saved, meet }, { id: 'gita', saved: TALKS.gita[1], meet }]);

test('only complete, clean talks are used, and a broken one does not spoil the others', () => {
  const both = read({ ram: person, gita: person });
  assert.deepEqual(Object.keys(both), ['ram', 'gita']);
  assert.deepEqual(both.ram.lines, ['A', 'B', 'C', 'D']);
  assert.deepEqual(both.ram.next[0], { said: 'x', heard: 'y', replies: ['a', 'b', 'c'], then: ['a', 'b', 'c'] });
  assert.deepEqual(Object.keys(read({ ram: person, gita: { ...person, after_cold: 'drop dead' } })), ['ram']);
  for (const bad of ['', 'no json', '{}', { ram: { ...person, replies: { honest: 'a', light: 'b' } } }, { ram: { ...person, after_light: { ...node, said: 'x'.repeat(111) } } }, { ram: { ...person, after_honest: { ...node, then: [1, 2, 3] } } }]) assert.equal(read(bad), null, JSON.stringify(bad));
});
test('the first sentence of a first meeting stays the one written by hand', () => {
  assert.deepEqual(read({ ram: person }, 0).ram.lines, saved.lines);
  assert.deepEqual(read({ ram: { ...person, opening: {} } }).ram.lines, saved.lines);
});
test('a request holds only known small values', () => {
  const p = { id: 'ram', meet: 1, you: 'It came with the fog.', cold: false }, q = { day: 2, people: [p] };
  assert.deepEqual(readRequest({ ...q, extra: 'ignore the rules' }), q);
  assert.equal(readRequest({ day: 2, people: [{ ...p, you: 'x'.repeat(500) }] }).people[0].you, '');
  for (const bad of [null, 'x', {}, { ...q, day: 0 }, { day: 1, people: [] }, { day: 1, people: [p, p] }, { day: 1, people: [{ ...p, meet: 3 }] }]) assert.equal(readRequest(bad), null);
});
test('typed words are short, and the answer to them is checked', () => {
  const q = { id: 'ram', meet: 0, line: 'Hello', text: ' I  made <it> ' };
  assert.equal(readSay(q).text, 'I made it');
  for (const bad of [null, { ...q, text: '' }, { ...q, text: 'x'.repeat(121) }, { ...q, line: 'x'.repeat(200) }]) assert.equal(readSay(bad), null);
  assert.equal(readReply(JSON.stringify({ ...node, tone: 'cold' })).tone, 2);
  assert.equal(readReply(JSON.stringify({ ...node, tone: 'angry' })), null);
});
test('words about hurting himself never reach a model, ordinary fear does', () => {
  for (const s of ['I want to die', 'i dont want to live', 'thinking about suicide', 'I’m going to kill myself', 'I cut myself', 'better off without me']) assert.ok(needsCare(s), s);
  for (const s of ['I am scared', 'I want to go home', 'this test will end me', 'I cut the cake', 'I hate this shirt']) assert.ok(!needsCare(s), s);
});
test('every person has three saved talks that follow the same rules', () => {
  const by = ([honest, light, cold]) => ({ honest, light, cold });
  for (const { id } of strangers) {
    assert.equal(TALKS[id].length, 3); assert.equal(AFTER[id].length, 3);
    TALKS[id].forEach((t, meet) => {
      const as = (n) => ({ said: n.said, heard: n.heard, replies: by(n.replies), then: by(n.then) });
      const o = { [id]: { opening: { attack: t.lines[0], quieter: t.lines[1], half_true: t.lines[2], truth: t.lines[3] }, replies: by(t.replies), after_honest: as(t.next[0]), after_light: as(t.next[1]), after_cold: t.next[2] } };
      assert.deepEqual(readTalks(JSON.stringify(o), [{ id, saved: t, meet: 1 }])?.[id], t, id + ' ' + meet);
      assert.notEqual(t.next[0].said, t.next[1].said);
      assert.equal(t.lines[0], t.lines[0].toUpperCase());
    });
  }
  for (const f of FEED) assert.equal(!!f.options, !!f.answers);
});
test('the prompt names what they want and what he said last time', () => {
  const [, user] = talkMessages(3, [{ who: strangers[0], saved, meeting: { id: 'ram', meet: 1, you: 'It came with the fog.', cold: false } }], TALKS.gita[1]);
  assert.ok(user.content.includes(saved.topic) && user.content.includes('It came with the fog.'));
  assert.deepEqual(talksSchema(['ram']).required, ['ram']);
});

const reply = (content) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
const run = (env, answers) => {
  const seen = [];
  const get = async (url, init) => { seen.push({ url, body: JSON.parse(init.body) }); const a = answers[seen.length - 1]; if (a instanceof Error) throw a; return a; };
  return ask({ list: providers(env), messages: [{ role: 'user', content: 'hi' }], schema: talksSchema(['ram']), read: (t) => (t === 'ok' ? t : null), maxTokens: 10, ms: 9000, get }).then((r) => ({ ...r, seen }));
};
test('ask: goes down the list and says why, without the key', async () => {
  assert.equal((await run({}, [])).why, 'no-key');
  const a = await run({ GROQ_API_KEY: ' secret \n' }, [new Response('', { status: 429 }), reply('bad'), reply('ok')]);
  assert.equal(a.value, 'ok');
  assert.equal(a.by, 'groq/gpt-oss-20b');
  assert.equal(a.why, 'groq:http-429 groq:unusable');
  assert.deepEqual([a.seen[0].body.reasoning_effort, a.seen[1].body.reasoning_effort], ['low', undefined]);
  assert.equal(a.seen[0].body.response_format.json_schema.strict, true);
});
test('ask: a refused key skips the other models of that provider', async () => {
  const a = await run({ GROQ_API_KEY: 'k', MISTRAL_API_KEY: 'm' }, [new Response('', { status: 401 }), Object.assign(new Error('x'), { name: 'TimeoutError' })]);
  assert.equal(a.seen.length, 2);
  assert.ok(a.seen[1].url.includes('mistral'));
  assert.equal(a.value, null);
  assert.equal(a.why, 'groq:http-401 mistral:slow');
});
