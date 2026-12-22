'use client';

import { game, replay, view, onGameEvent } from '../game/run';

const MASTER = 0.7;
const WALK = 2.6;
const SEE = 10;
const WHISPER_GAP = 2.5;
const FILES = [
  'fog-wind-loop.mp3',
  'street-night-traffic.mp3',
  'footsteps-stone.mp3',
  'therapist-door-chime.mp3',
  'ui-click.mp3',
  'reveal-confirm.ogg',
  'replay-birds.mp3',
  'whisper-1.ogg',
  'whisper-2.ogg',
  'whisper-3.ogg',
  'whisper-4.ogg',
];
const GOOD_NOTES = [392, 494, 587];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Native Web Audio. Starts on the first key or pointer press; missing files stay silent. Returns cleanup. */
export function startSound(): () => void {
  const AC = typeof window === 'undefined' ? undefined : window.AudioContext;
  if (!AC) return () => {};

  let ctx: AudioContext | null = null;
  let out: {
    master: GainNode;
    bus: GainNode; // wind, traffic, whispers, heartbeat: ducked on reveal
    sfx: GainNode;
    foot: GainNode;
    footSrc: AudioBufferSourceNode | null;
    birds: GainNode;
    air: GainNode; // everything the fear makes louder, quiet by daylight
  } | null = null;
  const buffers = new Map<string, AudioBuffer>();
  const near = new Set<number>();
  const unsubs: (() => void)[] = [];
  let raf = 0;
  let muted = false;
  let closed = false;
  let lastWhisper = -Infinity;
  let lastPhase = game.phase;
  let lastClip = 0;
  let goods = 0;
  let nextBeat = 0;

  const load = async (c: AudioContext, name: string) => {
    try {
      const res = await fetch(`/sounds/${name}`);
      if (!res.ok) return;
      buffers.set(name, await c.decodeAudioData(await res.arrayBuffer()));
    } catch {
      // Missing or undecodable: this file stays silent.
    }
  };

  const play = (name: string, gain: number, to: AudioNode, pan = 0) => {
    const buf = buffers.get(name);
    if (!ctx || !buf) return;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    g.gain.value = gain;
    src.connect(g);
    if (pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      p.connect(to);
    } else {
      g.connect(to);
    }
    src.start();
  };

  const loop = (name: string, gain: number, to: AudioNode) => {
    const buf = buffers.get(name);
    if (!ctx || !buf) return null;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    g.gain.value = gain;
    src.connect(g);
    g.connect(to);
    src.start();
    return { src, g };
  };

  // Soft synth note at an absolute audio time.
  const tone = (freq: number, dur: number, gain: number, to: AudioNode, t: number) => {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  const duck = () => {
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const b = out.bus.gain;
    b.cancelScheduledValues(t);
    b.setValueAtTime(b.value, t);
    b.linearRampToValueAtTime(0.2, t + 0.15);
    b.setValueAtTime(0.2, t + 1.2);
    b.linearRampToValueAtTime(1, t + 2);
  };

  const frame = () => {
    if (closed) return;
    raf = requestAnimationFrame(frame);
    const p = view.player;
    const ph = game.phase;
    const day = ph === 'replay' || ph === 'results';
    if (day && out && (ph !== lastPhase || replay.index !== lastClip)) play('ui-click.mp3', 0.4, out.sfx);
    lastClip = replay.index;
    if (ph === 'street' && lastPhase !== 'street' && lastPhase !== 'stay' && lastPhase !== 'therapist') {
      goods = 0;
      if (out) play('ui-click.mp3', 0.5, out.sfx);
    }
    lastPhase = ph;
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    out.birds.gain.setTargetAtTime(day ? 0.5 : 0, now, 0.15);
    out.air.gain.setTargetAtTime(day ? 0.1 : 1, now, 0.08);

    const footTarget = ph === 'street' || ph === 'replay' ? clamp(p.speed / WALK, 0, 1) * 0.5 : 0;
    out.foot.gain.setTargetAtTime(footTarget, now, 0.05);
    if (out.footSrc) out.footSrc.playbackRate.value = game.player.running ? 1.6 : 1;

    for (let i = 0; i < game.ghosts.length; i++) {
      const g = game.ghosts[i];
      const d = Math.hypot(g.x - game.player.x, g.z - game.player.z);
      if (d > SEE * 1.5) near.delete(i);
      else if (d < SEE && !near.has(i) && g.mode !== 'human') {
        near.add(i);
        if (now - lastWhisper >= WHISPER_GAP) {
          lastWhisper = now;
          const n = 1 + Math.floor(Math.random() * 4);
          play(`whisper-${n}.ogg`, 0.5, out.bus, (g.x - game.player.x) / SEE);
        }
      }
    }

    if (day || game.anxiety < 30) {
      nextBeat = now;
    } else if (now >= nextBeat) {
      const bpm = 60 + ((game.anxiety - 30) / 70) * 80;
      tone(55, 0.12, 0.5, out.bus, now);
      tone(55, 0.1, 0.35, out.bus, now + 0.16);
      nextBeat = now + 60 / bpm;
    }
  };

  const start = async () => {
    const c = new AC();
    ctx = c;
    const master = c.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(c.destination);
    const bus = c.createGain();
    const air = c.createGain();
    bus.connect(air);
    air.connect(master);
    const sfx = c.createGain();
    sfx.connect(master);
    await Promise.all(FILES.map((f) => load(c, f)));
    if (closed) return;
    loop('fog-wind-loop.mp3', 0.25, bus);
    loop('street-night-traffic.mp3', 0.12, bus);
    const birds = loop('replay-birds.mp3', 0, sfx);
    const foot = loop('footsteps-stone.mp3', 0, sfx);
    out = { master, bus, sfx, foot: foot?.g ?? c.createGain(), footSrc: foot?.src ?? null, birds: birds?.g ?? c.createGain(), air };
    raf = requestAnimationFrame(frame);
  };

  const onGesture = () => {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    void start();
  };

  const onKey = (e: KeyboardEvent) => {
    onGesture();
    if (e.code !== 'KeyM' || e.repeat) return;
    muted = !muted;
    if (ctx && out) out.master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.05);
  };

  unsubs.push(
    onGameEvent((e) => {
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      if (e.type === 'breath') {
        if (e.good) {
          goods += 1;
          tone(GOOD_NOTES[Math.min(goods, 3) - 1], 0.6, 0.12, out.sfx, t);
        } else {
          tone(110, 0.5, 0.1, out.sfx, t);
        }
      }
      if (e.type === 'revealed') {
        goods = 0;
        duck();
        play('reveal-confirm.ogg', 0.6, out.sfx);
      }
      if (e.type === 'therapist') play('therapist-door-chime.mp3', 0.6, out.sfx);
    }),
  );

  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onGesture);

  return () => {
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', onGesture);
    unsubs.forEach((f) => f());
    ctx?.close().catch(() => {});
    ctx = null;
    out = null;
  };
}
