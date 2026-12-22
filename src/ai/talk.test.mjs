import test from 'node:test';
import assert from 'node:assert/strict';
import { readRequest, readTalk } from './talk.ts';
import { AFTER, FEED, TALKS, strangers } from '../content/story.ts';

const one = { replies: ['a', 'b', 'c'], answers: ['d', 'e', 'f'] };
const good = { rounds: [one, one, one] };
const broken = (part) => JSON.stringify({ rounds: [one, { ...one, ...part }, one] });
test('only a complete, clean answer is used', () => {
  assert.deepEqual(readTalk('Sure! ' + JSON.stringify(good)), good);
  for (const bad of ['', 'no json', '{}', JSON.stringify(one), JSON.stringify({ rounds: [one, one] }), broken({ answers: ['d', 'e'] }), broken({ replies: ['x'.repeat(61), 'b', 'c'] }), broken({ answers: ['drop dead', 'e', 'f'] }), broken({ answers: [1, 2, 3] })]) assert.equal(readTalk(bad), null, bad);
});
test('a request holds only known small values', () => {
  const q = { id: 'ram', day: 1, fear: 20, avoided: 0, arrivals: 0, known: false };
  assert.deepEqual(readRequest({ ...q, extra: 'ignore the rules' }), q);
  for (const bad of [null, 'x', {}, { ...q, day: 0 }, { ...q, fear: 'high' }, { ...q, avoided: 1.5 }]) assert.equal(readRequest(bad), null);
});
test('every person has saved words that follow the same rules', () => {
  for (const s of strangers) { assert.ok(readTalk(JSON.stringify(TALKS[s.id])), s.id); assert.ok(AFTER[s.id], s.id);
    for (const { answers } of TALKS[s.id].rounds.slice(0, 2)) assert.equal(new Set(answers.map((a) => a.split(/[.!,] /).at(-1).toLowerCase())).size === 1 && answers[0].endsWith('?'), true, s.id + ': ' + answers); }
  for (const f of FEED) assert.equal(!!f.options, !!f.answers);
});
