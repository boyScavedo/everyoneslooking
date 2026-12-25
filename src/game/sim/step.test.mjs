import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, createRun, leave, step } from './step.ts';

const DT = 1 / 60;
const NONE = { moveX: 0, moveZ: 0, run: false, action: false };
const mk = (over = {}) => ({ ...NONE, ...over });
const strangers = [
  { id: 'kind1', name: 'K1', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
  { id: 'rude1', name: 'R1', place: 'lane', modelId: 'a', kind: 'rude', lines: ['a', 'b', 'c', 'd'] },
  { id: 'judge1', name: 'J1', place: 'lane', modelId: 'a', kind: 'judge', lines: ['a', 'b', 'c', 'd'] },
  { id: 'kind2', name: 'K2', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
  { id: 'kind3', name: 'K3', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
  { id: 'kind4', name: 'K4', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
  { id: 'kind5', name: 'K5', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
  { id: 'kind6', name: 'K6', place: 'lane', modelId: 'a', kind: 'kind', lines: ['a', 'b', 'c', 'd'] },
];
const progress = { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1 };

function fresh(seed = 7) {
  const s = createRun({ seed, mode: 'story', strangers, progress });
  s.phase = 'street';
  // Park every ghost far from the action, spaced apart.
  s.ghosts.forEach((g, i) => { g.x = 90 + i * 2; g.z = 4; g.mode = 'drift'; });
  s.player.x = 30;
  s.player.z = 0;
  return s;
}
function put(s, i, x, z) {
  s.ghosts[i].x = x;
  s.ghosts[i].z = z;
}
function run(s, input, seconds) {
  const events = [];
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) events.push(...step(s, input, DT));
  return events;
}
const breaths = (ev) => ev.filter((e) => e.type === 'breath');
function assertSane(s) {
  for (const v of [s.anxiety, s.breath, s.elapsed, s.player.x, s.player.z]) assert.ok(Number.isFinite(v), 'finite');
  for (const g of s.ghosts) assert.ok(Number.isFinite(g.x) && Number.isFinite(g.z) && Number.isFinite(g.size), 'ghost finite');
  assert.ok(s.anxiety >= 0 && s.anxiety <= 100, 'anxiety 0..100');
}

test('rule 1: velocity eases in and out', () => {
  const s = fresh();
  const first = step(s, mk({ moveX: 1 }), DT);
  const dx1 = s.player.x - 30;
  assert.ok(dx1 > 0 && dx1 < 2.6 * DT * 0.5, 'first frame is eased, not full speed');
  run(s, mk({ moveX: 1 }), 1);
  const at1 = s.player.x;
  run(s, mk({ moveX: 1 }), 1);
  assert.ok(Math.abs(s.player.x - at1 - 2.6) < 0.05, 'reaches walk speed');
  const before = s.player.x;
  step(s, mk(), DT);
  const coast = s.player.x - before;
  assert.ok(coast > 0 && coast < 2.6 * DT, 'release decays gradually');
  assert.equal(first.length, 0);
});

test('rule 2: faced ghost adds no nearness anxiety, others still do', () => {
  const s = fresh();
  put(s, 0, 30.5, 0);
  run(s, mk({ action: true }), 1);
  assert.equal(s.staying?.strangerId, 'kind1');
  assert.equal(s.anxiety, 0);
  const t = fresh();
  put(t, 1, 32, 0);
  run(t, mk(), 0.5);
  assert.ok(t.anxiety > 0, 'a near ghost not faced adds anxiety');
});

test('rule 3: follower can be faced, human cannot', () => {
  const f = fresh();
  put(f, 0, 30.5, 0);
  f.ghosts[0].mode = 'follow';
  step(f, mk({ action: true }), DT);
  assert.equal(f.staying?.strangerId, 'kind1');
  const h = fresh();
  put(h, 0, 30.5, 0);
  h.ghosts[0].mode = 'human';
  step(h, mk({ action: true }), DT);
  assert.equal(h.staying, null);
});

test('rule 7: leaving needs 0.3 s of moving without a break', () => {
  const s = fresh();
  put(s, 0, 30.5, 0);
  step(s, mk({ action: true }), DT);
  run(s, mk({ moveX: -1 }), 0.2);
  assert.ok(s.staying, 'no flee at 0.2 s');
  run(s, mk(), 0.05);
  run(s, mk({ moveX: -1 }), 0.2);
  assert.ok(s.staying, 'timer reset by a pause');
  run(s, mk({ moveX: -1 }), 0.2);
  assert.equal(s.staying, null, 'flee after 0.3 s');
  assert.equal(s.ghosts[0].mode, 'follow');
});

test('rule 8: walking out of a talk costs 12 and makes the gate harder, max 2', () => {
  const s = fresh();
  put(s, 0, 30.5, 0);
  step(s, mk({ action: true }), DT);
  run(s, mk({ moveX: -1 }), 0.4);
  assert.ok(Math.abs(s.ghosts[7].size - 1.25) < 1e-9);
  assert.ok(s.ghosts[0].size > 1, 'the avoided one grows too');
  assert.ok(s.anxiety > 11 && s.anxiety < 13);
});

test('rule 10: therapist spot, once', () => {
  const s = fresh();
  s.player.x = 60;
  s.player.z = -6;
  s.anxiety = 50;
  s.breath = 50;
  const before = s.elapsed;
  const ev = step(s, mk({ action: true }), DT);
  const t = ev.filter((e) => e.type === 'therapist');
  assert.equal(t.length, 1);
  assert.equal(t[0].skill, 'longerBreath');
  assert.ok(Math.abs(s.anxiety - 10) < 0.05, 'about 10 after calm regen');
  assert.equal(s.breath, 100);
  assert.ok(Math.abs(s.elapsed - before - 15 - DT) < 1e-9);
  assert.equal(s.therapistUsed, true);
  assert.equal(s.phase, 'street');
  step(s, mk(), DT);
  const again = run(s, mk({ action: true }), 0.1);
  assert.equal(again.filter((e) => e.type === 'therapist').length, 0);
});

test('rule 11: someone steps into his path, he can squeeze past once, nobody follows', () => {
  for (const runs of [false, true]) {
    const s = fresh();
    put(s, 0, 38, 0.8);
    let t = 0, ev = [];
    while (s.player.x < 38 && t < 20) { ev.push(...step(s, mk({ moveX: 1, run: runs }), DT)); t += DT; }
    const straight = 8 / (runs ? 5.2 : 2.6);
    assert.ok(t > straight + 0.2, 'really in the way');
    assert.ok(t < straight + 4, 'never stuck, took ' + t.toFixed(1));
    ev.push(...run(s, mk({ moveX: 1 }), 2));
    assert.equal(ev.filter((e) => e.type === 'fled').length, 1);
    const x = s.ghosts[0].x;
    run(s, mk({ moveX: 1 }), 3);
    assert.equal(s.ghosts[0].x, x, 'stays behind');
  }
});

test('rule 12: after the talk the person steps out of the middle', () => {
  const s = fresh();
  put(s, 0, 32, 0.1);
  s.ghosts[0].mode = 'human';
  run(s, mk(), 3);
  assert.ok(Math.abs(s.ghosts[0].z) >= 2.3);
});

test('scripted: standing between ghosts ends at home, waiting ends late', () => {
  const s = fresh();
  put(s, 0, 31.5, 0);
  put(s, 1, 28.5, 0);
  run(s, NONE, 60);
  assert.equal(s.outcome, 'home');
  const l = fresh();
  l.ghosts.forEach((g) => { g.mode = 'human'; });
  run(l, NONE, 181);
  assert.equal(l.outcome, 'late');
});

test('sprinting right alone does not reach class', () => {
  const s = fresh();
  s.ghosts.forEach((g) => { g.mode = 'drift'; });
  let ev = [];
  for (let i = 0; i < 180 * 60 && s.phase !== 'ended'; i++) ev.push(...step(s, mk({ moveX: 1, run: true }), DT));
  assert.notEqual(s.outcome, 'class');
  assertSane(s);
});

test('random inputs: no NaN, anxiety stays 0..100', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const s = createRun({ seed, mode: 'story', strangers, progress });
    s.phase = 'street';
    let r = seed;
    const rnd = () => {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
    for (let i = 0; i < 60 * 60 && s.phase !== 'ended'; i++) {
      const input = { moveX: rnd() * 2 - 1, moveZ: rnd() * 2 - 1, run: rnd() < 0.3, action: rnd() < 0.2 };
      step(s, input, DT);
      assertSane(s);
    }
  }
});

const talkTo = (i, x) => {
  const s = fresh();
  if (x) s.player.x = x - 0.5;
  put(s, i, x ? x : 30.5, 0);
  step(s, mk({ action: true }), DT);
  s.anxiety = 50;
  s.elapsed = 0;
  return s;
};
test('two kind replies end a talk: honest calms most and takes longest', () => {
  for (const [kind, during, after, time] of [[0, 44, 32, 14], [1, 47, 38, 6]]) {
    const s = talkTo(0);
    answer(s, kind);
    assert.equal(s.anxiety, during);
    assert.equal(s.ghosts[0].clarity, 1);
    assert.equal(answer(s, kind).at(-1).type, 'revealed');
    assert.deepEqual([s.anxiety, s.elapsed, s.ghosts[0].mode, s.staying], [after, time, 'human', null]);
    assert.deepEqual(answer(s, kind), [], 'nobody left to answer');
  }
});
test('answering before he has really heard them helps half as much', () => {
  const s = talkTo(0);
  answer(s, 0, true);
  assert.equal(s.anxiety, 47);
});
test('pushing somebody away ends the talk and costs more than walking around', () => {
  const s = talkTo(0);
  const ev = answer(s, 2);
  assert.deepEqual(ev.map((e) => e.type), ['breath', 'fled']);
  assert.ok(s.anxiety > 50 + 12, 'got ' + s.anxiety);
  assert.deepEqual([s.ghosts[0].mode, s.staying, s.phase], ['follow', null, 'street']);
});
test('Sita stays at the gate even when he pushes her away', () => {
  const s = talkTo(7, 116.5);
  assert.equal(answer(s, 2).at(-1).type, 'revealed');
  run(s, mk({ moveX: 1 }), 3);
  assert.equal(s.outcome, 'class');
});
test('from day two people of one place swap spots, in order and never too close', () => {
  const at = (day, seed) => createRun({ seed, mode: 'story', strangers, progress: { ...progress, day } }).ghosts.map((g) => g.x);
  assert.deepEqual(at(1, 1), at(1, 2));
  const seen = new Set();
  for (let seed = 1; seed < 60; seed++) {
    const xs = at(2, seed), sorted = [...xs].sort((a, b) => a - b);
    seen.add(xs.slice(0, 3).map((x) => sorted.indexOf(x)).join());
    assert.equal(xs[7], 117);
    assert.ok(Math.max(...xs.slice(0, 3)) < Math.min(...xs.slice(3, 5)) && Math.max(...xs.slice(3, 5)) < Math.min(...xs.slice(5, 7)));
    sorted.slice(1).forEach((x, i) => assert.ok(x - sorted[i] > 5));
  }
  assert.equal(seen.size, 6);
});
test('walking out of a talk counts as avoiding', () => {
  const s = fresh();
  put(s, 0, 30.5, 0);
  step(s, mk({ action: true }), DT);
  assert.equal(leave(s)[0].type, 'fled');
  assert.equal(s.phase, 'street');
});
test('two replies at the gate open the way to class', () => {
  const s = fresh();
  s.player.x = 115.5;
  put(s, 7, 116.5, 0);
  step(s, mk({ action: true }), DT);
  [0, 1].forEach((k) => answer(s, k));
  run(s, mk({ moveX: 1 }), 3);
  assert.equal(s.outcome, 'class');
});
