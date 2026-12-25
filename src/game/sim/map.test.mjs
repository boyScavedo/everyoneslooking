import test from 'node:test';
import assert from 'node:assert/strict';
import { DOOR, GATE_HALF, HALF, SOLIDS, pushOut } from './map.ts';
import { createRun, step } from './step.ts';
import { strangers } from '../../content/story.ts';
import { TALKS } from '../../content/talks.ts';

const progress = { version: 1, facesMet: [], fledLastRun: [], skills: [], classArrivals: 0, day: 1 };
const input = (over) => ({ moveX: 0, moveZ: 0, run: false, action: false, ...over });

test('the middle of the way, the gate and the door are free', () => {
  for (const s of SOLIDS) {
    assert.ok(Math.abs(s.z) - s.r > 1.3, s.kind + ' blocks the middle at x ' + s.x);
    assert.ok(Math.hypot(s.x - DOOR.x, s.z - DOOR.z) > s.r + 1.5, s.kind + ' blocks the door');
    assert.ok(Math.abs(s.z) <= HALF);
  }
});
test('nobody ends up inside a solid', () => {
  for (const s of SOLIDS) for (const o of [{ x: s.x, z: s.z }, { x: s.x + 0.1, z: s.z - 0.2 }]) {
    pushOut(o, 0.35);
    assert.ok(Math.hypot(o.x - s.x, o.z - s.z) >= s.r + 0.349);
  }
});
test('walking straight into something leads him around it', () => {
  for (const [x, z, moveX, moveZ] of [[19, -4, 1, 0], [23, -7, 0, 1], [27, -4, -1, 0]]) {
    const s = createRun({ seed: 1, mode: 'story', strangers, progress });
    s.phase = 'street';
    s.ghosts.forEach((g) => { g.mode = 'human'; });
    Object.assign(s.player, { x, z });
    for (let i = 0; i < 60 * 5; i++) step(s, { moveX, moveZ, run: false, action: false }, 1 / 60);
    const gone = moveX ? (s.player.x - x) * moveX : (s.player.z - z) * moveZ;
    assert.ok(gone > 6, `from ${x},${z} only ${gone.toFixed(1)} m`);
  }
});

test('the wall stops him beside the gate, also when Sita is human', () => {
  const s = createRun({ seed: 1, mode: 'story', strangers, progress });
  s.phase = 'street';
  s.ghosts.forEach((g) => { g.mode = 'human'; });
  Object.assign(s.player, { x: 115, z: GATE_HALF + 2 });
  for (let i = 0; i < 180; i++) step(s, input({ moveX: 1 }), 1 / 60);
  assert.ok(s.player.x <= 116 && s.outcome === null);
});
test('yesterday changes the ghosts, the inner voice changes the start', () => {
  const p = { ...progress, facesMet: ['ram', 'gita'], fledLastRun: ['gita'] };
  const s = createRun({ seed: 1, mode: 'story', strangers, progress: p, thought: 0 });
  assert.deepEqual(s.ghosts.slice(0, 3).map((g) => [g.size, g.clarity]), [[0.85, 1], [1, 0], [1.35, 0]]);
  assert.equal(s.anxiety, 20);
});
test('story lines are short and never say the forbidden words', () => {
  const all = strangers.flatMap((s) => TALKS[s.id].flatMap((t) => t.lines));
  for (const l of all) assert.ok(l.length <= 60 && !/\b(die|dead|death)\b/i.test(l), l);
  assert.equal(strangers.length, 8);
});
