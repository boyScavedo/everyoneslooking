import test from 'node:test';
import assert from 'node:assert/strict';
import { pickMoments, writeChat } from './replay.ts';
import { createRun, step } from '../sim/step.ts';

const strangers = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, name: id.toUpperCase(), place: 'lane', modelId: '', kind: i ? 'rude' : 'kind', lines: ['', '', '', 'hi'] }));
const frames = Array.from({ length: 600 }, (_, i) => ({ t: i / 10, player: { x: i / 10, z: 0, heading: 0, running: false }, ghosts: [{ strangerId: 'd', x: 60, z: 0, heading: 0 }, { strangerId: 'c', x: 5, z: 0, heading: 0 }] }));

test('one moment for everybody he met, a talk before a walk around, in time order', () => {
  const ev = [
    { t: 5, type: 'revealed', strangerId: 'b' }, { t: 20, type: 'fled', strangerId: 'a' }, { t: 21, type: 'fled', strangerId: 'c' },
    { t: 35, type: 'fled', strangerId: 'b' }, { t: 59.9, type: 'ended', outcome: 'home' },
  ];
  const m = pickMoments(frames, ev, strangers);
  assert.deepEqual(m.map((x) => [x.reason, x.strangerId]), [['revealed', 'b'], ['fled', 'a'], ['fled', 'c'], ['home', 'd']]);
  for (let i = 1; i < m.length; i++) assert.ok(m[i].from >= m[i - 1].from);
});
test('the same seed and inputs give the same moments', () => {
  const people = Array.from({ length: 8 }, (_, i) => ({ ...strangers[0], id: 's' + i }));
  const play = () => {
    const s = createRun({ seed: 5, mode: 'story', strangers: people, progress: { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1 } });
    s.phase = 'street';
    const rec = [], ev = [];
    for (let i = 0; i < 10800 && s.phase !== 'ended'; i++) {
      ev.push(...step(s, { moveX: 1, moveZ: 0, run: true, action: false }, 1 / 60));
      if (i % 6 === 0) rec.push({ t: s.elapsed, player: { ...s.player }, ghosts: s.ghosts.map((g) => ({ ...g })) });
    }
    return pickMoments(rec, ev, people);
  };
  assert.ok(play().length > 0);
  assert.deepEqual(play(), play());
});
test('no frames or no events gives no moments', () => {
  assert.deepEqual(pickMoments([], [], strangers), []);
  assert.deepEqual(pickMoments(frames, [], strangers), []);
});
test('chat has 4 to 6 messages for every outcome', () => {
  const many = strangers.flatMap((s) => [{ t: 1, type: 'fled', strangerId: s.id }, { t: 2, type: 'revealed', strangerId: s.id }]);
  const eight = [...strangers, ...['e', 'f', 'g', 'h'].map((id) => ({ ...strangers[0], id, name: id.toUpperCase() }))];
  for (const o of ['class', 'home', 'late']) for (const e of [[], many]) {
    const n = writeChat(e, eight, o).length;
    assert.ok(n >= 4 && n <= 6, String(n));
  }
});
